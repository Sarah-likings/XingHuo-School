"""WebSocket 连接管理器（单机内存版）。

维护 `session_id → {user_id: websocket}` 的活跃连接，消息落库后按会话广播。
Redis 在线状态与心跳后续接入（本次内存简化）。
"""

from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        self._connections: dict[int, dict[int, WebSocket]] = {}

    async def connect(self, session_id: int, user_id: int, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections.setdefault(session_id, {})[user_id] = websocket

    def disconnect(self, session_id: int, user_id: int) -> None:
        conns = self._connections.get(session_id)
        if conns:
            conns.pop(user_id, None)
            if not conns:
                self._connections.pop(session_id, None)

    def is_online(self, session_id: int, user_id: int) -> bool:
        return user_id in self._connections.get(session_id, {})

    async def send_to_session(self, session_id: int, data: dict) -> None:
        for ws in list(self._connections.get(session_id, {}).values()):
            await ws.send_json(data)


manager = ConnectionManager()
