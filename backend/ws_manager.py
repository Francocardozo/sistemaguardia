import json
from datetime import datetime, timezone
from typing import Any
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    @property
    def count(self) -> int:
        return len(self.active_connections)

    async def broadcast(self, event_type: str, payload: Any = None) -> None:
        if not self.active_connections:
            return
        message = json.dumps(
            {"type": event_type, "timestamp": datetime.now(timezone.utc).isoformat(), "payload": payload},
            default=str,
        )
        disconnected: list[WebSocket] = []
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception:
                disconnected.append(connection)

        for conn in disconnected:
            self.disconnect(conn)


manager = ConnectionManager()
