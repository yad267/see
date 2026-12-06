#!/usr/bin/env python3
"""Zavod run monitor — detect Short/Long start, watch until Drive/TG ready or FAIL.

Reads N8N_BASE_URL + N8N_API_KEY from env (or Kolya-Agent .env).
State: n8n-cursor-bridge/.zavod-run-monitor-state.json

Exit 0 always. Prints one JSON object to stdout for the agent.
"""
from __future__ import annotations

import json
import os
import ssl
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STATE_PATH = ROOT / ".zavod-run-monitor-state.json"
QUEUE_PATH = ROOT / ".zavod-repair-queue.json"
ENV_CANDIDATES = [
    Path.home() / "Downloads/Kolya-Agent/.env",
    Path.home() / "see/n8n-cursor-bridge/.env",
]

WATCH = {
    "t3ZzwZgiyYcF5SCh": {"label": "History Short", "kind": "short"},
    "qqKll9yYAQ6kY6i2": {"label": "History Long", "kind": "long"},
}

OK_NODES = (
    "Telegram — шорт готов",
    "Telegram — шорт готов (без кнопки)",
    "TG — канал",
)
DRIVE_NODES = (
    "Drive Upload ODD history",
    "Upload Short",
)
FAIL_NODES = (
    "Верификация FAIL",
    "Сценарий FAIL",
    "Telegram — ошибка шорта",
    "Текст ошибки TG",
    "Telegram — авто-ретрай",
)


def load_env() -> None:
    if os.environ.get("N8N_BASE_URL") and os.environ.get("N8N_API_KEY"):
        return
    for p in ENV_CANDIDATES:
        if not p.is_file():
            continue
        for line in p.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k, v = k.strip(), v.strip().strip('"').strip("'")
            if k and k not in os.environ:
                os.environ[k] = v
        break


def api(path: str):
    base = os.environ["N8N_BASE_URL"].rstrip("/")
    key = os.environ["N8N_API_KEY"]
    ctx = ssl.create_default_context()
    req = urllib.request.Request(
        base + path,
        headers={
            "X-N8N-API-KEY": key,
            "Accept": "application/json",
            "User-Agent": "zavod-run-monitor",
        },
    )
    with urllib.request.urlopen(req, context=ctx, timeout=90) as resp:
        raw = resp.read().decode()
        return json.loads(raw) if raw else {}


def load_state() -> dict:
    if STATE_PATH.is_file():
        try:
            return json.loads(STATE_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"watched": {}, "reported": {}, "last_scan_ts": 0}


def save_state(st: dict) -> None:
    st["last_scan_ts"] = int(time.time())
    STATE_PATH.write_text(json.dumps(st, ensure_ascii=False, indent=2), encoding="utf-8")


def node_ran(run: dict, name: str) -> bool:
    return bool(run.get(name))


def first_json(run: dict, name: str) -> dict:
    tries = run.get(name) or []
    if not tries:
        return {}
    mains = ((tries[0].get("data") or {}).get("main")) or []
    for branch in mains:
        if branch:
            return (branch[0] or {}).get("json") or {}
    return {}


def classify(exec_meta: dict, full: dict | None) -> dict:
    """Return phase: running|ok|fail|unknown + details."""
    status = exec_meta.get("status") or ""
    wid = exec_meta.get("workflowId")
    meta = WATCH.get(wid, {"label": wid, "kind": "?"})
    out = {
        "id": str(exec_meta.get("id")),
        "workflowId": wid,
        "label": meta["label"],
        "kind": meta["kind"],
        "status": status,
        "startedAt": exec_meta.get("startedAt"),
        "stoppedAt": exec_meta.get("stoppedAt"),
        "phase": "unknown",
        "drive_link": None,
        "tema": None,
        "reason": None,
    }
    if status in ("running", "waiting", "new"):
        out["phase"] = "running"
        return out
    if status in ("canceled", "crashed"):
        out["phase"] = "fail"
        out["reason"] = status
        return out

    run = ((full or {}).get("data") or {}).get("resultData") or {}
    run_data = run.get("runData") or {}
    top_err = run.get("error") or {}

    # tema from any rich node
    for n in ("Клипы после Drive", "Верификация FAIL", "Текст для ТГ", "Asset Resolve", "Вход"):
        j = first_json(run_data, n)
        if j.get("tema") or j.get("Тема"):
            out["tema"] = j.get("tema") or j.get("Тема")
            break

    for dn in DRIVE_NODES:
        j = first_json(run_data, dn)
        link = j.get("webViewLink") or j.get("url")
        if link:
            out["drive_link"] = link
            break
        # nested
        if isinstance(j.get("json"), dict) and j["json"].get("webViewLink"):
            out["drive_link"] = j["json"]["webViewLink"]
            break

    fail_hit = None
    for fn in FAIL_NODES:
        if node_ran(run_data, fn):
            j = first_json(run_data, fn)
            fail_hit = fn
            out["reason"] = (
                j.get("проверка")
                or (j.get("movie") or {}).get("message")
                or j.get("telegram_text")
                or j.get("error")
                or fn
            )
            break

    ok_tg = any(node_ran(run_data, n) for n in OK_NODES)

    if status == "error" or top_err:
        out["phase"] = "fail"
        out["reason"] = out["reason"] or (top_err.get("message") if top_err else status)
        return out

    if fail_hit and not ok_tg:
        out["phase"] = "fail"
        return out

    if ok_tg or (out["drive_link"] and not fail_hit and status == "success"):
        out["phase"] = "ok"
        if not out["reason"]:
            out["reason"] = "Drive/TG ready"
        return out

    if status == "success" and fail_hit:
        out["phase"] = "fail"
        return out

    if status == "success":
        # finished without clear TG ready — treat as soft-unknown/fail
        out["phase"] = "fail"
        out["reason"] = out["reason"] or "finished without TG ready / Drive unclear"
        return out

    out["phase"] = "running" if status not in ("success", "error") else "unknown"
    return out


def list_recent(wid: str, limit: int = 6) -> list:
    data = api(f"/api/v1/executions?workflowId={wid}&limit={limit}")
    return data.get("data") or []


def main() -> None:
    load_env()
    st = load_state()
    watched: dict = st.setdefault("watched", {})
    reported: dict = st.setdefault("reported", {})
    events = []
    active = []

    last_scan = int(st.get("last_scan_ts") or 0)
    # catch runs that started after previous scan (even if already finished)
    lookback_sec = 20 * 60

    def started_ts(ex: dict) -> int:
        s = ex.get("startedAt") or ""
        # 2026-12-06T21:15:46.777Z
        try:
            from datetime import datetime, timezone

            return int(datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp())
        except Exception:
            return 0

    for wid in WATCH:
        try:
            items = list_recent(wid, 8)
        except Exception as e:
            events.append({"type": "monitor_error", "workflowId": wid, "error": str(e)[:200]})
            continue
        for ex in items:
            eid = str(ex.get("id"))
            status = ex.get("status") or ""
            st_ts = started_ts(ex)
            recent_enough = st_ts >= max(last_scan - 30, int(time.time()) - lookback_sec) if st_ts else False
            # pick up running, already watched, or finished since last scan
            if status in ("running", "waiting", "new") or eid in watched or (
                recent_enough and f"{eid}:done" not in reported
            ):
                info = {
                    "id": eid,
                    "workflowId": wid,
                    "status": status,
                    "startedAt": ex.get("startedAt"),
                    "stoppedAt": ex.get("stoppedAt"),
                }
                if eid not in watched:
                    watched[eid] = {
                        "workflowId": wid,
                        "startedAt": ex.get("startedAt"),
                        "label": WATCH[wid]["label"],
                        "kind": WATCH[wid]["kind"],
                        "seen_running": status in ("running", "waiting", "new"),
                    }
                    if f"{eid}:start" not in reported:
                        events.append(
                            {
                                "type": "started",
                                "id": eid,
                                "label": WATCH[wid]["label"],
                                "kind": WATCH[wid]["kind"],
                                "startedAt": ex.get("startedAt"),
                            }
                        )
                        reported[f"{eid}:start"] = int(time.time())

                if status in ("running", "waiting", "new"):
                    active.append(info)
                    continue

                # terminal — classify once
                if f"{eid}:done" in reported:
                    # already reported; drop from watched
                    watched.pop(eid, None)
                    continue
                try:
                    full = api(f"/api/v1/executions/{eid}?includeData=true")
                except Exception as e:
                    events.append({"type": "monitor_error", "id": eid, "error": str(e)[:200]})
                    continue
                result = classify(ex, full)
                events.append({"type": "finished", **result})
                reported[f"{eid}:done"] = int(time.time())
                watched.pop(eid, None)
                # enqueue FAIL for auto-repair (skip if already repaired / max attempts)
                if result.get("phase") == "fail":
                    try:
                        repair_done = {}
                        rp = ROOT / ".zavod-auto-repair-state.json"
                        if rp.is_file():
                            repair_done = (json.loads(rp.read_text(encoding="utf-8")).get("done") or {})
                        prev = repair_done.get(eid) or {}
                        if int(prev.get("attempts") or 0) >= 2 or prev.get("ok"):
                            pass  # already handled
                        else:
                            q = {"ids": []}
                            if QUEUE_PATH.is_file():
                                q = json.loads(QUEUE_PATH.read_text(encoding="utf-8"))
                            ids = list(q.get("ids") or [])
                            if eid not in ids:
                                ids.append(eid)
                            QUEUE_PATH.write_text(
                                json.dumps({"ids": ids}, ensure_ascii=False, indent=2),
                                encoding="utf-8",
                            )
                            events.append({"type": "queued_repair", "id": eid, "playbook_hint": result.get("reason")})
                    except Exception:
                        pass

    # also: brand-new running not yet in watched handled above
    # prune reported keys older than 7d
    cutoff = int(time.time()) - 7 * 86400
    st["reported"] = {k: v for k, v in reported.items() if int(v) >= cutoff}
    st["watched"] = watched
    save_state(st)

    quiet = not events and not active
    print(
        json.dumps(
            {
                "ok": True,
                "quiet": quiet,
                "active": active,
                "events": events,
                "watched_count": len(watched),
                "hint": (
                    "молчать"
                    if quiet
                    else "сообщить Диме по events; если active — сказать что ещё бежит"
                ),
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
