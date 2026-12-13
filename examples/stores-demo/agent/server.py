"""
Svelte 5 stores demo A2UI agent.

Pushes an order status that advances on its own every 30 seconds (or
immediately on a "refresh" userAction), to give the stores demo real
agent-pushed updates to react to rather than only client-initiated
ones.

Usage:
    pip install websockets
    python server.py
"""

import asyncio
import json

import websockets

SURFACE_ID = "order-status"
STATUSES = ["preparing", "out for delivery", "delivered"]
ETAS = ["25 min", "10 min", "Delivered!"]


def build_create_surface_message(status_index: int) -> dict:
    return {
        "type": "createSurface",
        "surfaceId": SURFACE_ID,
        "components": [
            {"id": "status-text", "type": "text", "properties": {"value": "/order/status"}},
            {"id": "eta-text", "type": "text", "properties": {"value": "/order/eta"}},
            {
                "id": "refresh-button",
                "type": "button",
                "properties": {"label": "Refresh status", "action": "refresh"},
            },
        ],
        "dataModel": {"order": {"status": STATUSES[status_index], "eta": ETAS[status_index]}},
    }


def build_update_data_model_message(status_index: int) -> dict:
    return {
        "type": "updateDataModel",
        "surfaceId": SURFACE_ID,
        "updates": [
            {"path": "/order/status", "operation": "set", "value": STATUSES[status_index]},
            {"path": "/order/eta", "operation": "set", "value": ETAS[status_index]},
        ],
    }


async def auto_advance(websocket, state: dict):
    try:
        while state["status_index"] < len(STATUSES) - 1:
            await asyncio.sleep(30)
            state["status_index"] += 1
            await websocket.send(json.dumps(build_update_data_model_message(state["status_index"])))
    except asyncio.CancelledError:
        pass


async def handle_connection(websocket):
    state = {"status_index": 0}
    await websocket.send(json.dumps(build_create_surface_message(state["status_index"])))

    advance_task = asyncio.create_task(auto_advance(websocket, state))

    try:
        async for raw_message in websocket:
            message = json.loads(raw_message)
            if message.get("type") != "userAction" or message.get("action") != "refresh":
                continue

            if state["status_index"] < len(STATUSES) - 1:
                state["status_index"] += 1
                await websocket.send(
                    json.dumps(build_update_data_model_message(state["status_index"]))
                )
    finally:
        advance_task.cancel()


async def main():
    async with websockets.serve(handle_connection, "localhost", 8771):
        print("Stores demo agent listening on ws://localhost:8771")
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
