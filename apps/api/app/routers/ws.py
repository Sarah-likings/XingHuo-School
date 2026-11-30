"""WebSocket 路由：私聊实时通道（接收推送）。"""

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_token
from app.core.ws import manager
from app.models.chat_session import ChatSession

router = APIRouter()


@router.websocket("/ws/chat/{session_id}")
async def chat_ws(websocket: WebSocket, session_id: int, db: Session = Depends(get_db)) -> None:
    # 鉴权：从 Cookie 读 JWT
    token = websocket.cookies.get("access_token")
    if not token:
        await websocket.close(code=4001)
        return
    try:
        payload = decode_token(token)
    except Exception:  # noqa: BLE001 —— 令牌无效直接断开
        await websocket.close(code=4001)
        return
    user_id = int(payload.get("sub", 0))

    # 校验会话归属（非成员 403 断开）
    session = db.get(ChatSession, session_id)
    if session is None or user_id not in (session.employer_id, session.taker_id):
        await websocket.close(code=4003)
        return

    await manager.connect(session_id, user_id, websocket)
    try:
        while True:
            await websocket.receive_text()  # 仅接收（心跳），消息发送走 REST
    except WebSocketDisconnect:
        manager.disconnect(session_id, user_id)
