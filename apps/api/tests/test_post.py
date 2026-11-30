"""生活帖接口测试。"""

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


def test_create_post_success(client: TestClient, db_session: Session) -> None:
    _create_user(db_session, "13800138000")
    cookies = _login(client, "13800138000")
    resp = client.post("/api/posts", json={"content": "转让一本二手高数教材"}, cookies=cookies)
    assert resp.status_code == 201
    assert resp.json()["data"]["audit_status"] == "PENDING"


def test_create_post_sensitive_word(client: TestClient, db_session: Session) -> None:
    _create_user(db_session, "13800138000")
    cookies = _login(client, "13800138000")
    resp = client.post("/api/posts", json={"content": "帮人代考"}, cookies=cookies)
    assert resp.status_code == 422


def test_create_post_transaction(client: TestClient, db_session: Session) -> None:
    _create_user(db_session, "13800138000")
    cookies = _login(client, "13800138000")
    resp = client.post("/api/posts", json={"content": "接单跑腿，有偿服务"}, cookies=cookies)
    assert resp.status_code == 422


def test_post_audit_approve(client: TestClient, db_session: Session) -> None:
    _create_user(db_session, "13800138000")
    cookies = _login(client, "13800138000")
    post_id = client.post("/api/posts", json={"content": "转让二手教材"}, cookies=cookies).json()[
        "data"
    ]["id"]

    _create_user(db_session, "admin001", role="admin")
    admin_cookies = _login(client, "admin001")
    resp = client.post(
        f"/api/admin/posts/{post_id}/audit", json={"approve": True}, cookies=admin_cookies
    )
    assert resp.status_code == 200
    assert resp.json()["data"]["audit_status"] == "APPROVED"

    # 列表可见
    list_resp = client.get("/api/posts")
    assert list_resp.json()["data"]["total"] == 1


def test_post_audit_reject(client: TestClient, db_session: Session) -> None:
    _create_user(db_session, "13800138000")
    cookies = _login(client, "13800138000")
    post_id = client.post("/api/posts", json={"content": "转让二手教材"}, cookies=cookies).json()[
        "data"
    ]["id"]

    _create_user(db_session, "admin001", role="admin")
    admin_cookies = _login(client, "admin001")
    resp = client.post(
        f"/api/admin/posts/{post_id}/audit",
        json={"approve": False, "reject_reason": "含广告"},
        cookies=admin_cookies,
    )
    assert resp.status_code == 200
    assert resp.json()["data"]["audit_status"] == "REJECTED"

    # 列表不可见
    list_resp = client.get("/api/posts")
    assert list_resp.json()["data"]["total"] == 0
