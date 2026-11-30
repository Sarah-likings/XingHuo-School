"""50 并发抢单测试（门禁 G4）。需 PostgreSQL 环境（Docker 数据层）。"""

import threading
from decimal import Decimal

import pytest
from sqlalchemy import create_engine, select, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool

from app.core.database import Base
from app.core.exceptions import TaskTakenError
from app.models.order import Order
from app.models.task import Task
from app.models.user import User
from app.models.wallet import Wallet
from app.services.order_service import OrderService

pytestmark = pytest.mark.concurrency

_TEST_DB = "xinghuo_test"
_NUM_THREADS = 50


def _url(db: str) -> str:
    from app.core.config import settings

    return (
        f"postgresql+psycopg://{settings.postgres_user}:{settings.postgres_password}"
        f"@{settings.postgres_host}:{settings.postgres_port}/{db}"
    )


def _ensure_test_db() -> None:
    engine = create_engine(_url("postgres"), isolation_level="AUTOCOMMIT")
    with engine.connect() as conn:
        exists = conn.execute(
            text(f"SELECT 1 FROM pg_database WHERE datname = '{_TEST_DB}'")
        ).scalar()
        if not exists:
            conn.execute(text(f'CREATE DATABASE "{_TEST_DB}"'))
    engine.dispose()


def test_50_concurrent_assign() -> None:
    _ensure_test_db()
    # NullPool：每个线程独立连接，避免默认连接池（15 连接）在 50 并发下死锁
    engine = create_engine(_url(_TEST_DB), poolclass=NullPool)
    Base.metadata.drop_all(engine)  # 清理上次残留
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    # 准备数据：雇主（余额 100）+ 任务（悬赏 20）+ 一条 OPEN 申请行
    session = factory()
    employer = User(
        account="13800138000",
        nickname="雇主",
        password_hash="x",
        role="student",
        verified=True,
        credit_score=60,
    )
    taker = User(
        account="13900139000",
        nickname="接单者",
        password_hash="x",
        role="student",
        verified=True,
        credit_score=60,
    )
    session.add_all([employer, taker])
    session.flush()
    session.add(
        Wallet(
            user_id=employer.id,
            available=Decimal("100.00"),
            frozen=Decimal("0.00"),
            total_income=Decimal("0.00"),
        )
    )
    task = Task(
        publisher_id=employer.id,
        category="EXPRESS",
        title="帮忙取快递",
        description="帮我在学校快递点取一个快递，谢谢",
        reward=Decimal("20.00"),
        place="东门快递点",
        status="OPEN",
        apply_count=1,
        ai_draft=False,
    )
    session.add(task)
    session.flush()
    order = Order(task_id=task.id, employer_id=employer.id, taker_id=taker.id, status="OPEN")
    session.add(order)
    session.commit()
    employer_id = employer.id
    order_id = order.id
    session.close()

    # 50 线程并发（barrier 同步后同时 assign）
    results: list[str] = []
    lock = threading.Lock()
    barrier = threading.Barrier(_NUM_THREADS)

    def worker() -> None:
        s = factory()
        try:
            emp = s.get(User, employer_id)
            barrier.wait()  # 同步：50 线程同时开始选定
            OrderService(s).assign(emp, order_id)
            s.commit()
            with lock:
                results.append("success")
        except TaskTakenError:
            s.rollback()
            with lock:
                results.append("taken")
        except Exception as exc:  # noqa: BLE001
            s.rollback()
            with lock:
                results.append(f"error:{exc}")
        finally:
            s.close()

    threads = [threading.Thread(target=worker) for _ in range(_NUM_THREADS)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()

    # 门禁断言：恰好 1 单成功，其余 taken
    assert results.count("success") == 1, f"成功数 {results.count('success')}，分布: {results}"
    assert results.count("taken") == _NUM_THREADS - 1

    # 抽查资金：雇主 available 100→80、frozen 0→20
    session = factory()
    wallet = session.scalar(select(Wallet).where(Wallet.user_id == employer_id))
    assert wallet is not None
    assert wallet.available == Decimal("80.00")
    assert wallet.frozen == Decimal("20.00")
    session.close()

    Base.metadata.drop_all(engine)
    engine.dispose()
