#!/usr/bin/env python3
"""Резерв чата завода: текстовый ответ через OpenRouter.

Ключ берётся из n8n credential «OpenRouter Header» в момент вызова.
В вывод ключ не пишется. Модели пробуются по очереди.
"""
import base64
import hashlib
import json
import sqlite3
import sys
import urllib.error
import urllib.request

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

CRED_NAME = "OpenRouter Header"
URL = "https://openrouter.ai/api/v1/chat/completions"
MODELS = (
    "deepseek/deepseek-chat",
    "google/gemini-4-hydrogen",
)


def decrypt(data_b64: str, key: str) -> str:
    raw = base64.b64decode(data_b64)
    if raw[:8] != b"Salted__":
        raise SystemExit("OpenRouter fallback: неизвестный формат credential")
    salt = raw[8:16]
    password = key.encode("latin-1") + salt
    h1 = hashlib.md5(password).digest()
    h2 = hashlib.md5(h1 + password).digest()
    iv = hashlib.md5(h2 + password).digest()
    derived = h1 + h2
    dec = Cipher(algorithms.AES(derived), modes.CBC(iv)).decryptor()
    plain = dec.update(raw[16:]) + dec.finalize()
    pad = plain[-1]
    if pad < 1 or pad > 16:
        raise SystemExit("OpenRouter fallback: credential не расшифровался")
    return plain[:-pad].decode("utf-8")


def openrouter_auth() -> tuple[str, str]:
    con = sqlite3.connect("/root/.n8n/database.sqlite")
    row = con.execute(
        "SELECT data FROM credentials_entity WHERE name=?",
        (CRED_NAME,),
    ).fetchone()
    if not row:
        raise SystemExit("OpenRouter fallback: credential OpenRouter Header не найден")
    enc = json.load(open("/root/.n8n/config"))["encryptionKey"]
    obj = json.loads(decrypt(row[0], enc))
    name = str(obj.get("name") or "Authorization")
    value = str(obj.get("value") or "")
    if not value:
        raise SystemExit("OpenRouter fallback: пустой ключ OpenRouter Header")
    return name, value


def ask(model: str, prompt: str, header: str, token: str) -> str:
    body = {
        "model": model,
        "messages": [
            {
                "role": "system",
                "content": (
                    "Ты резервная модель чата завода. Отвечай по-русски, коротко и по делу. "
                    "Antigravity сейчас не ответил, поэтому ты не управляешь n8n и не запускаешь ролики. "
                    "Если просят действие в n8n, прямо скажи, что сейчас можешь только ответить текстом."
                ),
            },
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.3,
        "max_tokens": 1200,
    }
    req = urllib.request.Request(
        URL,
        data=json.dumps(body).encode(),
        method="POST",
        headers={
            header: token,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        payload = json.loads(resp.read().decode("utf-8", "replace"))
    text = payload["choices"][0]["message"]["content"]
    return (text or "").strip()


def main() -> int:
    prompt = sys.stdin.read()
    if not prompt.strip():
        print("OpenRouter fallback: пустой промпт", file=sys.stderr)
        return 2
    try:
        header, token = openrouter_auth()
    except SystemExit as exc:
        print(str(exc), file=sys.stderr)
        return 1
    errors = []
    for model in MODELS:
        try:
            text = ask(model, prompt, header, token)
        except urllib.error.HTTPError as exc:
            err = exc.read().decode("utf-8", "replace")[:180]
            errors.append(f"{model}: HTTP {exc.code} {err}")
            continue
        except Exception as exc:
            errors.append(f"{model}: {type(exc).__name__}")
            continue
        if not text:
            errors.append(f"{model}: пустой текст")
            continue
        print(f"[чат завода: резерв OpenRouter, модель {model}]")
        print(text)
        return 0
    for line in errors:
        print(f"OpenRouter fallback: {line}", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
