#!/usr/bin/env python3
"""Резерв чата завода: ответ DeepSeek, если Antigravity упёрся в квоту.

Ключ берётся из n8n credential «Deepseek» в момент вызова. В вывод ключ не пишется.
Модель та же, что в воркфлоу «Завод — Мозг с резервом»: deepseek-chat.
"""
import base64
import hashlib
import json
import sqlite3
import sys
import urllib.error
import urllib.request

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

CRED_NAME = "Deepseek"
MODEL = "deepseek-chat"
URL = "https://api.deepseek.com/chat/completions"


def decrypt(data_b64: str, key: str) -> str:
    raw = base64.b64decode(data_b64)
    if raw[:8] != b"Salted__":
        raise SystemExit("DeepSeek fallback: неизвестный формат credential")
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
        raise SystemExit("DeepSeek fallback: credential не расшифровался")
    return plain[:-pad].decode("utf-8")


def deepseek_auth() -> tuple[str, str]:
    con = sqlite3.connect("/root/.n8n/database.sqlite")
    row = con.execute(
        "SELECT data FROM credentials_entity WHERE name=?",
        (CRED_NAME,),
    ).fetchone()
    if not row:
        raise SystemExit("DeepSeek fallback: credential Deepseek не найден")
    enc = json.load(open("/root/.n8n/config"))["encryptionKey"]
    obj = json.loads(decrypt(row[0], enc))
    name = str(obj.get("name") or "Authorization")
    value = str(obj.get("value") or "")
    if not value:
        raise SystemExit("DeepSeek fallback: пустой ключ Deepseek")
    return name, value


def main() -> int:
    prompt = sys.stdin.read()
    if not prompt.strip():
        print("DeepSeek fallback: пустой промпт", file=sys.stderr)
        return 2
    header, token = deepseek_auth()
    body = {
        "model": MODEL,
        "messages": [
            {
                "role": "system",
                "content": (
                    "Ты резервная модель чата завода. Отвечай по-русски, коротко и по делу. "
                    "Квота Antigravity сейчас недоступна, поэтому ты не управляешь n8n и не запускаешь ролики. "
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
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            payload = json.loads(resp.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as exc:
        err = exc.read().decode("utf-8", "replace")[:300]
        print(f"DeepSeek fallback: HTTP {exc.code} {err}", file=sys.stderr)
        return 1
    except Exception as exc:
        print(f"DeepSeek fallback: {type(exc).__name__}", file=sys.stderr)
        return 1
    try:
        text = payload["choices"][0]["message"]["content"]
    except Exception:
        print("DeepSeek fallback: пустой ответ", file=sys.stderr)
        return 1
    text = (text or "").strip()
    if not text:
        print("DeepSeek fallback: пустой текст", file=sys.stderr)
        return 1
    print("[чат завода: резерв DeepSeek, модель deepseek-chat]")
    print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
