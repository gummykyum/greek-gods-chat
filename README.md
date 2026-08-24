# ⛰️ Mount Olympus Chat

An AI chat app where you talk to the twelve Olympian gods, each with their
own personality — powered by the Claude API.

This project doubles as a **git & GitHub learning exercise**: every god is
added on its own feature branch, merged through a pull request.

## Setup

1. Create the virtual environment and install dependencies:

   ```bash
   python3 -m venv venv
   venv/bin/pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and paste your Anthropic API key into it.
   (`.env` is git-ignored — your key is never committed.)

3. Start the server:

   ```bash
   venv/bin/python server.py
   ```

4. Open http://localhost:8000 and speak with the gods.

## Roster

- ⚡ Zeus — King of the Gods
- _11 more Olympians arriving via feature branches..._
