"""
SvelteKit blog A2UI agent.

Generates a comment form and comment list for a blog post, where the
agent owns the comment data and pushes updateComponents/
updateDataModel for every change - the client has no CRUD logic of
its own, only A2UI rendering (via A2UIRenderer).

Usage:
    pip install websockets
    python server.py
"""

import asyncio
import json
import uuid

import websockets

SURFACE_ID = "blog-comments"


def comment_list_component(comments: list[dict]) -> dict:
    return {
        "id": "comment-list",
        "type": "list",
        "properties": {
            "items": [
                {"id": c["id"], "label": c["author"], "description": c["body"]}
                for c in comments
            ],
            "clickable": False,
            "dividers": True,
        },
    }


def build_create_surface_message(comments: list[dict]) -> dict:
    return {
        "type": "createSurface",
        "surfaceId": SURFACE_ID,
        "components": [
            {"id": "heading-1", "type": "heading", "properties": {"level": 2, "value": "Comments"}},
            comment_list_component(comments),
            {"id": "divider-1", "type": "divider", "properties": {}},
            {
                "id": "name-field",
                "type": "textfield",
                "properties": {"label": "Name", "value": "/form/author"},
            },
            {
                "id": "body-field",
                "type": "textfield",
                "properties": {"label": "Comment", "value": "/form/body"},
            },
            {
                "id": "submit-button",
                "type": "button",
                "properties": {"label": "Post comment", "action": "submit-comment"},
            },
            {"id": "status-text", "type": "text", "properties": {"value": "/form/status"}},
        ],
        "dataModel": {
            "form": {"author": "", "body": "", "status": f"{len(comments)} comment(s)"}
        },
    }


async def handle_connection(websocket):
    comments: list[dict] = [
        {"id": "c1", "author": "Ada Lovelace", "body": "Great write-up on A2UI!"},
    ]

    await websocket.send(json.dumps(build_create_surface_message(comments)))

    async for raw_message in websocket:
        message = json.loads(raw_message)
        if message.get("type") != "userAction":
            continue

        if message.get("action") != "submit-comment":
            continue

        data_model = message.get("dataModel") or {}
        form = data_model.get("form", {}) or {}
        author = (form.get("author") or "").strip()
        body = (form.get("body") or "").strip()

        if not author or not body:
            await websocket.send(
                json.dumps(
                    {
                        "type": "updateDataModel",
                        "surfaceId": SURFACE_ID,
                        "updates": [
                            {
                                "path": "/form/status",
                                "operation": "set",
                                "value": "Name and comment are both required",
                            }
                        ],
                    }
                )
            )
            continue

        comments.append({"id": f"c{uuid.uuid4().hex[:6]}", "author": author, "body": body})

        await websocket.send(
            json.dumps(
                {
                    "type": "updateComponents",
                    "surfaceId": SURFACE_ID,
                    "updates": [
                        {
                            "id": "comment-list",
                            "operation": "update",
                            "component": comment_list_component(comments),
                        }
                    ],
                }
            )
        )
        await websocket.send(
            json.dumps(
                {
                    "type": "updateDataModel",
                    "surfaceId": SURFACE_ID,
                    "updates": [
                        {"path": "/form/author", "operation": "set", "value": ""},
                        {"path": "/form/body", "operation": "set", "value": ""},
                        {
                            "path": "/form/status",
                            "operation": "set",
                            "value": f"{len(comments)} comment(s)",
                        },
                    ],
                }
            )
        )


async def main():
    async with websockets.serve(handle_connection, "localhost", 8770):
        print("Blog comments agent listening on ws://localhost:8770")
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
