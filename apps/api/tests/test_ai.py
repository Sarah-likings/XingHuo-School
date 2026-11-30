"""AI 草稿接口测试。"""

from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User
from app.models.wallet import Wallet


def _create_user(db_session: Session, account: str = "13800138000", verified: bool = True) -> None:
    user = User(
        account=account,
        nickname="张三",
        password_hash=hash_password("abc12345"),
        role="student",
        verified=verified,
        credit_score=60,
    )
    db_session.add(user)
    db_session.flush()
    db_session.add(Wallet(user_id=user.id, available=Decimal("0.00"), frozen=Decimal("0.00")))
    db_session.commit()


def _login(client: TestClient, account: str = "13800138000") -> dict[str, str]:
    resp = client.post("/api/auth/login", json={"account": account, "password": "abc12345"})
    return dict(resp.cookies)


def test_ai_draft_express(client: TestClient, db_session: Session) -> None:
    _create_user(db_session)
    cookies = _login(client)
    resp = client.post(
        "/api/tasks/ai-draft", json={"text": "帮我去东门快递点取个快递，5块钱"}, cookies=cookies
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["category"] == "EXPRESS"
    assert Decimal(data["reward"]) == Decimal("5")
    assert data["place"] == "东门"


def test_ai_draft_tutoring(client: TestClient, db_session: Session) -> None:
    _create_user(db_session)
    cookies = _login(client)
    resp = client.post(
        "/api/tasks/ai-draft", json={"text": "找个人辅导高数，20元一小时"}, cookies=cookies
    )
    assert resp.status_code == 200
    assert resp.json()["data"]["category"] == "TUTOR"


def test_ai_draft_other(client: TestClient, db_session: Session) -> None:
    _create_user(db_session)
    cookies = _login(client)
    resp = client.post("/api/tasks/ai-draft", json={"text": "随便帮个忙"}, cookies=cookies)
    assert resp.status_code == 200
    assert resp.json()["data"]["category"] == "OTHER"


def test_ai_draft_requires_verified(client: TestClient, db_session: Session) -> None:
    _create_user(db_session, verified=False)
    cookies = _login(client)
    resp = client.post("/api/tasks/ai-draft", json={"text": "帮我取快递"}, cookies=cookies)
    assert resp.status_code == 403
    assert resp.json()["code"] == "NOT_VERIFIED"
