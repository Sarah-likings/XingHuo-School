"""举报接口测试。"""

from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User
from app.models.wallet import Wallet


def _create_user(db_session: Session, account: str, role: str = "student") -> User:
    user = User(
        account=account,
        nickname="张三",
        password_hash=hash_password("abc12345"),
        role=role,
        verified=True,
        credit_score=60,
    )
    db_session.add(user)
    db_session.flush()
    db_session.add(Wallet(user_id=user.id, available=Decimal("0.00"), frozen=Decimal("0.00")))
    db_session.commit()
    db_session.refresh(user)
    return user


def _login(client: TestClient, account: str, password: str = "abc12345") -> dict[str, str]:
    resp = client.post("/api/auth/login", json={"account": account, "password": password})
    return dict(resp.cookies)


def test_create_report_success(client: TestClient, db_session: Session) -> None:
    _create_user(db_session, "13800138000")
    cookies = _login(client, "13800138000")
    resp = client.post(
        "/api/reports",
        json={"target_type": "POST", "target_id": 1, "type": "spam", "detail": "这条帖子是广告"},
        cookies=cookies,
    )
    assert resp.status_code == 201
    assert resp.json()["data"]["status"] == "PENDING"


def test_handle_report_decided(client: TestClient, db_session: Session) -> None:
    _create_user(db_session, "13800138000")
    cookies = _login(client, "13800138000")
    report_id = client.post(
        "/api/reports",
        json={"target_type": "POST", "target_id": 1, "type": "spam", "detail": "广告"},
        cookies=cookies,
    ).json()["data"]["id"]

    _create_user(db_session, "admin001", role="admin")
    admin_cookies = _login(client, "admin001")
    resp = client.post(
        f"/api/admin/reports/{report_id}/handle",
        json={"approve": True, "decision": "DELETE"},
        cookies=admin_cookies,
    )
    assert resp.status_code == 200
    assert resp.json()["data"]["status"] == "DECIDED"


def test_handle_report_not_admin(client: TestClient, db_session: Session) -> None:
    _create_user(db_session, "13800138000")
    cookies = _login(client, "13800138000")
    report_id = client.post(
        "/api/reports",
        json={"target_type": "POST", "target_id": 1, "type": "spam", "detail": "广告"},
        cookies=cookies,
    ).json()["data"]["id"]

    resp = client.post(
        f"/api/admin/reports/{report_id}/handle",
        json={"approve": True},
        cookies=cookies,
    )
    assert resp.status_code == 403
