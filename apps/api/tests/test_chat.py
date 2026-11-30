"""私聊接口测试：会话、消息、WebSocket。"""

from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.chat_session import ChatSession
from app.models.order import Order
from app.models.task import Task
from app.models.user import User
from app.models.wallet import Wallet


def _create_user(db_session: Session, account: str) -> User:
    user = User(
        account=account,
        nickname="张三",
        password_hash=hash_password("abc12345"),
        role="student",
        verified=True,
        credit_score=60,
    )
    db_session.add(user)
    db_session.flush()
    db_session.add(Wallet(user_id=user.id, available=Decimal("0.00"), frozen=Decimal("0.00")))
    db_session.commit()
    db_session.refresh(user)
    return user


def _login(client: TestClient, account: str) -> dict[str, str]:
    resp = client.post("/api/auth/login", json={"account": account, "password": "abc12345"})
    return dict(resp.cookies)


def _create_task_with_apply(db_session: Session, employer_id: int, taker_id: int) -> Task:
    task = Task(
        publisher_id=employer_id,
        category="EXPRESS",
        title="帮忙取快递",
        description="帮我在学校快递点取一个快递，谢谢",
        reward=Decimal("20.00"),
        place="东门快递点",
        status="OPEN",
        apply_count=1,
        ai_draft=False,
    )
    db_session.add(task)
    db_session.flush()
    db_session.add(
        Order(task_id=task.id, employer_id=employer_id, taker_id=taker_id, status="OPEN")
    )
    db_session.commit()
    db_session.refresh(task)
    return task


def test_create_session_success(client: TestClient, db_session: Session) -> None:
    employer = _create_user(db_session, "13800138000")
    taker = _create_user(db_session, "13900139000")
    task = _create_task_with_apply(db_session, employer.id, taker.id)

    cookies = _login(client, "13900139000")
    resp = client.post("/api/chat/sessions", json={"task_id": task.id}, cookies=cookies)
    assert resp.status_code == 201
    assert resp.json()["data"]["task_id"] == task.id


def test_create_session_duplicate(client: TestClient, db_session: Session) -> None:
    employer = _create_user(db_session, "13800138000")
    taker = _create_user(db_session, "13900139000")
    task = _create_task_with_apply(db_session, employer.id, taker.id)

    cookies = _login(client, "13900139000")
    first = client.post("/api/chat/sessions", json={"task_id": task.id}, cookies=cookies)
    second = client.post("/api/chat/sessions", json={"task_id": task.id}, cookies=cookies)
    assert first.json()["data"]["id"] == second.json()["data"]["id"]


def test_create_session_not_applicant(client: TestClient, db_session: Session) -> None:
    employer = _create_user(db_session, "13800138000")
    taker = _create_user(db_session, "13900139000")
    _create_user(db_session, "13700137000")
    task = _create_task_with_apply(db_session, employer.id, taker.id)

    cookies = _login(client, "13700137000")
    resp = client.post("/api/chat/sessions", json={"task_id": task.id}, cookies=cookies)
    assert resp.status_code == 403


def test_send_message_success(client: TestClient, db_session: Session) -> None:
    employer = _create_user(db_session, "13800138000")
    taker = _create_user(db_session, "13900139000")
    task = _create_task_with_apply(db_session, employer.id, taker.id)

    taker_cookies = _login(client, "13900139000")
    session_id = client.post(
        "/api/chat/sessions", json={"task_id": task.id}, cookies=taker_cookies
    ).json()["data"]["id"]

    resp = client.post(
        f"/api/chat/sessions/{session_id}/messages",
        json={"content": "你好，我想接这个任务"},
        cookies=taker_cookies,
    )
    assert resp.status_code == 201

    # 消息列表
    list_resp = client.get(f"/api/chat/sessions/{session_id}/messages", cookies=taker_cookies)
    assert list_resp.status_code == 200
    assert list_resp.json()["data"]["total"] == 1


def test_send_message_not_member(client: TestClient, db_session: Session) -> None:
    employer = _create_user(db_session, "13800138000")
    taker = _create_user(db_session, "13900139000")
    _create_user(db_session, "13700137000")
    task = _create_task_with_apply(db_session, employer.id, taker.id)

    taker_cookies = _login(client, "13900139000")
    session_id = client.post(
        "/api/chat/sessions", json={"task_id": task.id}, cookies=taker_cookies
    ).json()["data"]["id"]

    other_cookies = _login(client, "13700137000")
    resp = client.post(
        f"/api/chat/sessions/{session_id}/messages",
        json={"content": "你好"},
        cookies=other_cookies,
    )
    assert resp.status_code == 403


def test_unread_counter(client: TestClient, db_session: Session) -> None:
    employer = _create_user(db_session, "13800138000")
    taker = _create_user(db_session, "13900139000")
    task = _create_task_with_apply(db_session, employer.id, taker.id)

    taker_cookies = _login(client, "13900139000")
    session_id = client.post(
        "/api/chat/sessions", json={"task_id": task.id}, cookies=taker_cookies
    ).json()["data"]["id"]

    # 申请者发消息（雇主不在线）→ 雇主未读 +1
    client.post(
        f"/api/chat/sessions/{session_id}/messages",
        json={"content": "你好"},
        cookies=taker_cookies,
    )
    session = db_session.get(ChatSession, session_id)
    assert session is not None
    assert session.unread_employer == 1

    # 雇主拉取消息 → 未读清 0
    employer_cookies = _login(client, "13800138000")
    client.get(f"/api/chat/sessions/{session_id}/messages", cookies=employer_cookies)
    db_session.refresh(session)
    assert session.unread_employer == 0


def test_ws_member_connect(client: TestClient, db_session: Session) -> None:
    employer = _create_user(db_session, "13800138000")
    taker = _create_user(db_session, "13900139000")
    task = _create_task_with_apply(db_session, employer.id, taker.id)

    taker_cookies = _login(client, "13900139000")
    session_id = client.post(
        "/api/chat/sessions", json={"task_id": task.id}, cookies=taker_cookies
    ).json()["data"]["id"]

    with client.websocket_connect(f"/ws/chat/{session_id}", cookies=taker_cookies):
        # 成员建连成功（不抛异常即通过）
        pass
