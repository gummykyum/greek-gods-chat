"""A tiny web server for the Greek Gods AI chat.

It does two jobs:
1. Serves the frontend files from public/
2. Handles POST /api/chat by calling the Claude API

The API key stays on this server (loaded from .env) and is never sent
to the browser.
"""

import json
import os
import sys
from http.server import HTTPServer, SimpleHTTPRequestHandler

import anthropic

from gods import GODS

PORT = int(os.environ.get("PORT", "8000"))
MODEL = "claude-opus-5"


def load_env(path=".env"):
    """Load KEY=VALUE lines from a .env file into the environment."""
    if not os.path.exists(path):
        return
    with open(path) as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, _, value = line.partition("=")
                os.environ.setdefault(key.strip(), value.strip())


load_env()

if not os.environ.get("ANTHROPIC_API_KEY"):
    sys.exit(
        "Missing API key.\n"
        "Copy .env.example to a file named .env and paste your Anthropic "
        "API key into it, then start the server again."
    )

client = anthropic.Anthropic()


class ChatHandler(SimpleHTTPRequestHandler):
    """Serves static files from public/ plus one JSON API endpoint."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory="public", **kwargs)

    def end_headers(self):
        # Dev server: tell the browser never to cache, so code edits
        # always show up on a plain reload.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        # The frontend asks this endpoint which gods are available,
        # so adding a god only requires editing gods.py.
        if self.path == "/api/gods":
            roster = [
                {"id": god_id, "name": g["name"], "title": g["title"],
                 "emoji": g["emoji"]}
                for god_id, g in GODS.items()
            ]
            self.send_json(200, {"gods": roster})
            return
        super().do_GET()

    def do_POST(self):
        if self.path != "/api/chat":
            self.send_error(404)
            return

        length = int(self.headers.get("Content-Length", 0))
        data = json.loads(self.rfile.read(length))

        god = GODS.get(data.get("god"))
        if god is None:
            self.send_json(400, {"error": "Unknown god."})
            return

        try:
            response = client.messages.create(
                model=MODEL,
                max_tokens=8192,
                system=god["system_prompt"],
                messages=data["messages"],
            )
            reply = "".join(
                block.text for block in response.content if block.type == "text"
            )
            self.send_json(200, {"reply": reply})
        except anthropic.APIError as e:
            self.send_json(500, {"error": f"The oracle failed: {e}"})

    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    print(f"⚡ Mount Olympus is open at http://localhost:{PORT}")
    print("Press Ctrl+C to close the gates.")
    HTTPServer(("127.0.0.1", PORT), ChatHandler).serve_forever()
