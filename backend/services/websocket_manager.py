import json
from typing import Any

from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self.active: dict[str, set[WebSocket]] = {}

    async def connect(self, task_id: str, websocket: WebSocket):
        await websocket.accept()
        self.active.setdefault(task_id, set()).add(websocket)

    def disconnect(self, task_id: str, websocket: WebSocket):
        if task_id in self.active:
            self.active[task_id].discard(websocket)
            if not self.active[task_id]:
                del self.active[task_id]

    async def broadcast(self, task_id: str, data: dict[str, Any]):
        if task_id not in self.active:
            return
        dead = []
        for ws in self.active[task_id]:
            try:
                await ws.send_json(data)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(task_id, ws)

    async def broadcast_all(self, data: dict[str, Any]):
        for task_id in list(self.active.keys()):
            await self.broadcast(task_id, data)


ws_manager = ConnectionManager()
