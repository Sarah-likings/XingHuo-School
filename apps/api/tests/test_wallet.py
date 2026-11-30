"""钱包接口测试。"""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User


def _create_user(db_session: Session, account: str) -> None:
    user = User(
        account=account,
        nickname="张三",
        password_hash=hash_password("abc12345"),
        role="student",
        verified=False,
        credit_score=60,
    )
    db_session.add(user)
    db_session.commit()


def _login(client: TestClient, account: str) -> dict[str, str]:
    resp = client.post("/api/auth/login", json={"account": account, "password": "abc12345"})
    return dict(resp.cookies)


def test_wallet_requires_auth(client: TestClient) -> None:
    resp = client.get("/api/wallet")
    assert resp.status_code == 401


def test_wallet_summary(client: TestClient, db_session: Session) -> None:
    _create_user(db_session, "13800138000")
    cookies = _login(client, "13800138000")
    resp = client.get("/api/wallet", cookies=cookies)
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["available"] == "0.00"
    assert data["frozen"] == "0.00"
    assert data["total_income"] == "0.00"


def test_reconcile(db_session: Session) -> None:
    from decimal import Decimal

    from app.core.enums import FundFlowType
    from app.models.wallet import Wallet
    from app.repositories.fund_flow_repository import FundFlowRepository
    from app.services.wallet_service import WalletService

    # 充值 100：钱包 available=100，写 RECHARGE 流水
    user = User(
        account="13800138000",
        nickname="张三",
        password_hash="x",
        role="student",
        verified=True,
        credit_score=60,
    )
    db_session.add(user)
    db_session.flush()
    db_session.add(
        Wallet(
            user_id=user.id,
            available=Decimal("100.00"),
            frozen=Decimal("0.00"),
            total_income=Decimal("0.00"),
        )
    )
    FundFlowRepository(db_session).insert(
        user.id, None, FundFlowType.RECHARGE.value, Decimal("100.00"), Decimal("100.00")
    )
    db_session.commit()

    result = WalletService(db_session).reconcile()
    assert result["status"] == "OK"
    assert result["diff"] == "0.00"
