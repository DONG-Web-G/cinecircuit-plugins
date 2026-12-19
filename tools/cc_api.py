#!/usr/bin/env python3
"""Install a plugin zip into CineCircuit via its HTTP API using a temporary auth session."""
import hashlib
import json
import secrets
import sqlite3
import subprocess
import sys
import time
from datetime import datetime, timedelta

DB = "/vol2/1000/Docker/cinecircuit/config/cc.db"
BASE = "http://127.0.0.1:8000"


def create_token():
    token = "tmp-" + secrets.token_hex(24)
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    now = datetime.now()
    expires = now + timedelta(minutes=20)
    conn = sqlite3.connect(DB)
    conn.execute(
        "INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, 1, ?, ?)",
        (token_hash, expires.strftime("%Y-%m-%d %H:%M:%S.%f"), now.strftime("%Y-%m-%d %H:%M:%S.%f")),
    )
    conn.commit()
    conn.close()
    return token


def revoke_token(token):
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    conn = sqlite3.connect(DB)
    conn.execute("DELETE FROM auth_sessions WHERE token_hash = ?", (token_hash,))
    conn.commit()
    conn.close()


def call(method, path, token, body=None, zip_path=None):
    cmd = ["curl", "-sS", "-m", "180", "-X", method, BASE + path, "-H", "Authorization: Bearer " + token]
    if zip_path:
        cmd += ["-H", "Content-Type: application/zip", "-H", "X-Plugin-Trust-Acknowledged: true",
                "-H", "X-Plugin-Filename: " + zip_path.split("/")[-1], "--data-binary", "@" + zip_path]
    elif body is not None:
        cmd += ["-H", "Content-Type: application/json", "--data-binary", json.dumps(body)]
    out = subprocess.run(cmd, capture_output=True, text=True)
    return out.stdout + out.stderr


def main():
    args = sys.argv[1:]
    if not args:
        print("usage: cc_install.py install <zip> | get <path> | post <path> <json> | patch <path> <json>")
        return 1
    action = args[0]
    token = create_token()
    try:
        if action == "install":
            print(call("POST", "/plugins/install/zip", token, zip_path=args[1]))
        elif action == "get":
            print(call("GET", args[1], token))
        elif action == "post":
            print(call("POST", args[1], token, body=json.loads(args[2]) if len(args) > 2 else {}))
        elif action == "patch":
            print(call("PATCH", args[1], token, body=json.loads(args[2]) if len(args) > 2 else {}))
        elif action == "delete":
            print(call("DELETE", args[1], token))
        else:
            print("unknown action")
            return 1
    finally:
        revoke_token(token)
    return 0


if __name__ == "__main__":
    sys.exit(main())
