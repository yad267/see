#!/usr/bin/env python3
"""Zavod auto-repair — Marina/factory-chat playbooks for Short/Long FAILs.

Flow: monitor enqueues fail exec → this script classifies → patch if needed
→ retry via POST /api/v1/executions/{id}/retry {loadWorkflow:true} (fire-and-forget)
→ poll new exec → report JSON.

n8n node «Авто-починка» stays OFF; smart repair lives here.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import socket
import ssl
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
QUEUE_PATH = ROOT / ".zavod-repair-queue.json"
REPAIR_PATH = ROOT / ".zavod-auto-repair-state.json"
ENV_CANDIDATES = [
    Path.home() / "Downloads/Kolya-Agent/.env",
    Path.home() / "see/n8n-cursor-bridge/.env",
]
SHORT_ID = "t3ZzwZgiyYcF5SCh"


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
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
        break


def api(method: str, path: str, body=None, timeout: float = 90):
    base = os.environ["N8N_BASE_URL"].rstrip("/")
    key = os.environ["N8N_API_KEY"]
    ctx = ssl.create_default_context()
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        base + path,
        data=data,
        method=method,
        headers={
            "X-N8N-API-KEY": key,
            "Accept": "application/json",
            "Content-Type": "application/json",
            "User-Agent": "zavod-auto-repair",
        },
    )
    with urllib.request.urlopen(req, context=ctx, timeout=timeout) as resp:
        raw = resp.read().decode()
        return json.loads(raw) if raw else {}


def load_json(path: Path, default):
    if path.is_file():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            pass
    return default


def save_json(path: Path, obj) -> None:
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")


def classify(message: str, node: str | None) -> str:
    blob = f"{message} {node or ''}".lower()
    if "не json" in blob or "мозг шорта" in blob or "разбор мозга" in blob:
        return "brain_json_parse"
    if "task runner" in blob or "max_old_space" in blob or "node execution failed" in blob:
        return "task_runner_oom"
    if "radar history" in blob or "unable to parse range" in blob:
        return "sheets_range"
    if "верификац" in blob or "вне сюжета" in blob or "fail кадры" in blob:
        return "visual_verify"
    if "bad request" in blob:
        return "bad_request"
    return "unknown"


def exec_detail(eid: str) -> dict:
    full = api("GET", f"/api/v1/executions/{eid}?includeData=true")
    rd = (full.get("data") or {}).get("resultData") or {}
    err = rd.get("error") or {}
    run = rd.get("runData") or {}
    msg = err.get("message") or ""
    desc = err.get("description") or ""
    node_err = None
    for name, runs in run.items():
        for rr in runs or []:
            if rr.get("error"):
                node_err = name
                e = rr["error"]
                msg = msg or e.get("message") or ""
                desc = desc or e.get("description") or ""
    tema = None
    for n in ("Параметры генерации", "Разбор мозга шорта", "Вход", "Верификация FAIL"):
        tries = run.get(n) or []
        if not tries or tries[0].get("error"):
            continue
        mains = ((tries[0].get("data") or {}).get("main")) or []
        for br in mains:
            if not br:
                continue
            j = (br[0] or {}).get("json") or {}
            tema = j.get("tema") or j.get("Тема") or j.get("тема")
            if tema:
                break
        if tema:
            break
    return {
        "id": str(eid),
        "workflowId": full.get("workflowId"),
        "status": full.get("status"),
        "node": node_err,
        "message": (msg or "")[:400],
        "description": (desc or "")[:400],
        "tema": tema,
        "playbook": classify(f"{msg} {desc}", node_err),
    }


def ensure_brain_v2() -> dict:
    w = api("GET", f"/api/v1/workflows/{SHORT_ID}")
    node = next((n for n in w["nodes"] if n["name"] == "Разбор мозга шорта"), None)
    if not node:
        return {"ok": False, "error": "Разбор мозга missing"}
    code = (node.get("parameters") or {}).get("jsCode") or ""
    if "ZAVOD_BRAIN_PARSE_V2" in code:
        return {"ok": True, "marker": "ZAVOD_BRAIN_PARSE_V2"}
    return {"ok": False, "error": "need agent re-apply ZAVOD_BRAIN_PARSE_V2"}


def fire_retry(eid: str) -> dict:
    """POST retry with loadWorkflow; do not wait for full run (proxy 524)."""
    base = os.environ["N8N_BASE_URL"].rstrip("/")
    key = os.environ["N8N_API_KEY"]
    ctx = ssl.create_default_context()
    data = json.dumps({"loadWorkflow": True}).encode()
    req = urllib.request.Request(
        base + f"/api/v1/executions/{eid}/retry",
        data=data,
        method="POST",
        headers={
            "X-N8N-API-KEY": key,
            "Accept": "application/json",
            "Content-Type": "application/json",
            "User-Agent": "zavod-auto-repair",
        },
    )
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=8) as resp:
            body = json.loads(resp.read().decode() or "{}")
            return {"ok": True, "started_id": body.get("id"), "body_status": body.get("status")}
    except socket.timeout:
        return {"ok": True, "pending": True, "note": "timeout — likely started"}
    except urllib.error.HTTPError as e:
        # 524/502 while n8n still accepted retry
        if e.code in (502, 504, 524):
            return {"ok": True, "pending": True, "http": e.code}
        return {"ok": False, "http": e.code, "error": e.read()[:200].decode(errors="ignore")}
    except Exception as e:
        return {"ok": False, "error": str(e)}


def wait_retry_child(parent_eid: str, after_id: int, timeout_sec: int = 420) -> dict | None:
    deadline = time.time() + timeout_sec
    parent = str(parent_eid)
    while time.time() < deadline:
        items = (api("GET", f"/api/v1/executions?workflowId={SHORT_ID}&limit=10").get("data") or [])
        for x in items:
            try:
                xid = int(x["id"])
            except Exception:
                continue
            if xid <= after_id:
                continue
            if str(x.get("retryOf")) == parent or x.get("status") in ("running", "waiting"):
                # wait terminal
                eid = str(x["id"])
                while time.time() < deadline:
                    e = api("GET", f"/api/v1/executions/{eid}")
                    if e.get("stoppedAt") and e.get("status") in ("success", "error", "canceled", "crashed"):
                        return {
                            "id": eid,
                            "status": e.get("status"),
                            "retryOf": e.get("retryOf"),
                            "startedAt": e.get("startedAt"),
                            "stoppedAt": e.get("stoppedAt"),
                        }
                    time.sleep(4)
                return {"id": eid, "status": "timeout_waiting"}
        time.sleep(2)
    return None


def max_short_exec_id() -> int:
    items = (api("GET", f"/api/v1/executions?workflowId={SHORT_ID}&limit=3").get("data") or [])
    ids = [int(x["id"]) for x in items if str(x.get("id")).isdigit()]
    return max(ids) if ids else 0


def summarize_child(eid: str) -> dict:
    full = api("GET", f"/api/v1/executions/{eid}?includeData=true")
    rd = (full.get("data") or {}).get("resultData") or {}
    run = rd.get("runData") or {}
    err = rd.get("error") or {}
    drive = None
    for dn in ("Drive Upload ODD history", "Upload Short"):
        tries = run.get(dn) or []
        if not tries:
            continue
        mains = ((tries[0].get("data") or {}).get("main")) or []
        for br in mains:
            if not br:
                continue
            j = (br[0] or {}).get("json") or {}
            drive = j.get("webViewLink") or drive
    return {
        "id": eid,
        "status": full.get("status"),
        "brain_ok": "Разбор мозга шорта" in run and not (run.get("Разбор мозга шорта") or [{}])[0].get("error"),
        "tg_ready": "Telegram — шорт готов" in run or "Telegram — шорт готов (без кнопки)" in run,
        "verify_fail": "Верификация FAIL" in run,
        "drive_link": drive,
        "error_node": next(
            (n for n, rs in run.items() for rr in (rs or []) if rr.get("error")),
            None,
        ),
        "error": (err.get("description") or err.get("message") or "")[:240],
    }


def tema_key(tema: str | None) -> str:
    return re.sub(r"\s+", " ", str(tema or "").strip().lower())[:120]


def recent_success_same_tema(tema: str | None, within_sec: int = 7200) -> dict | None:
    """Block retry storms: if same tema already delivered OK recently, skip."""
    key = tema_key(tema)
    if not key:
        return None
    try:
        items = (api("GET", f"/api/v1/executions?workflowId={SHORT_ID}&limit=15").get("data") or [])
    except Exception:
        return None
    now = time.time()
    for x in items:
        if x.get("status") != "success":
            continue
        # cheap: check startedAt window; tema from detail only if needed
        started = x.get("startedAt") or ""
        try:
            from datetime import datetime

            ts = datetime.fromisoformat(started.replace("Z", "+00:00")).timestamp()
        except Exception:
            continue
        if now - ts > within_sec:
            continue
        try:
            d = exec_detail(str(x["id"]))
        except Exception:
            continue
        if tema_key(d.get("tema")) == key and d.get("status") == "success":
            # confirm TG/Drive via summarize
            try:
                s = summarize_child(str(x["id"]))
                if s.get("tg_ready") or s.get("drive_link"):
                    return {"id": str(x["id"]), "drive_link": s.get("drive_link"), "tema": d.get("tema")}
            except Exception:
                return {"id": str(x["id"]), "tema": d.get("tema")}
    return None


def repair_one(eid: str, do_retry: bool = False) -> dict:
    st = load_json(REPAIR_PATH, {"done": {}})
    prev = (st.get("done") or {}).get(str(eid))
    # allow second attempt for oom once
    attempts = int((prev or {}).get("attempts") or 0)
    if prev and prev.get("ok") and attempts >= 1 and prev.get("playbook") != "task_runner_oom":
        return {"ok": True, "skipped": True, "id": eid, "reason": "already repaired"}
    if attempts >= 2:
        return {"ok": False, "skipped": True, "id": eid, "reason": "max 2 auto-retries"}

    detail = exec_detail(eid)
    playbook = detail["playbook"]
    actions = []
    result = {
        "ok": False,
        "id": str(eid),
        "playbook": playbook,
        "tema": detail.get("tema"),
        "node": detail.get("node"),
        "message": detail.get("message"),
        "actions": actions,
        "child": None,
    }
    # ODDS_REPAIR_TEMA_DEDUP_V1 — не плодить 4 одинаковых шорта
    same = recent_success_same_tema(detail.get("tema"))
    if same:
        actions.append({"skip_same_tema_success": same})
        result["ok"] = True
        result["skipped"] = True
        result["reason"] = "same tema already OK — no retry"
        st.setdefault("done", {})[str(eid)] = {
            "ts": int(time.time()),
            "playbook": playbook,
            "ok": True,
            "attempts": max(attempts, 2),
            "skipped_tema_dedup": same.get("id"),
        }
        save_json(REPAIR_PATH, st)
        return result

    if playbook == "brain_json_parse":
        chk = ensure_brain_v2()
        actions.append({"ensure_brain_v2": chk})
        if not chk.get("ok"):
            result["need_agent"] = "re-apply ZAVOD_BRAIN_PARSE_V2 to Разбор мозга шорта"
            return result
    elif playbook == "sheets_range":
        result["need_agent"] = "FAIL sheets must target Short History"
        return result
    elif playbook == "visual_verify":
        # one retry only — often transient asset set
        actions.append({"note": "visual FAIL → one loadWorkflow retry"})
    elif playbook == "task_runner_oom":
        actions.append({"note": "Asset Resolve runner OOM/disconnect → one retry"})
    elif playbook == "unknown":
        result["need_agent"] = f"unknown fail on {detail.get('node')}"
        if not do_retry:
            return result

    # ZAVOD_NO_AUTO_RENDER_V1 — Дима запретил самостоятельный рендер
    if not do_retry:
        result["ok"] = True
        result["actions"] = actions
        result["need_agent"] = result.get("need_agent") or "патч/диагноз без рендера (нужно явное «да» Димы на ретрай)"
        result["no_auto_render"] = True
        st.setdefault("done", {})[str(eid)] = {
            "ts": int(time.time()),
            "playbook": playbook,
            "ok": True,
            "attempts": attempts,
            "no_render": True,
        }
        save_json(REPAIR_PATH, st)
        return result

    before = max_short_exec_id()
    fired = fire_retry(eid)
    actions.append({"fire_retry": fired})
    if not fired.get("ok"):
        result["need_agent"] = "retry API failed"
        result["actions"] = actions
        return result

    child = wait_retry_child(eid, after_id=before, timeout_sec=480)
    if not child:
        result["need_agent"] = "retry fired but child exec not found"
        result["actions"] = actions
        return result

    summary = summarize_child(child["id"])
    result["child"] = summary
    actions.append({"child": summary})
    ok = summary.get("status") == "success" and (
        summary.get("tg_ready") or summary.get("drive_link")
    ) and not summary.get("verify_fail")
    # soft success: brain fixed and progressed past parse even if later fail
    result["ok"] = bool(ok)
    result["progress"] = bool(summary.get("brain_ok"))
    if not ok and summary.get("error_node"):
        result["need_agent"] = f"child failed at {summary.get('error_node')}: {summary.get('error')}"

    st.setdefault("done", {})[str(eid)] = {
        "ts": int(time.time()),
        "playbook": playbook,
        "ok": result["ok"],
        "attempts": attempts + 1,
        "child": child.get("id"),
    }
    cut = int(time.time()) - 7 * 86400
    st["done"] = {k: v for k, v in st["done"].items() if int(v.get("ts") or 0) >= cut}
    save_json(REPAIR_PATH, st)
    return result


def main() -> None:
    load_env()
    ap = argparse.ArgumentParser()
    ap.add_argument("--exec", dest="exec_id")
    ap.add_argument("--enqueue")
    ap.add_argument("--no-retry", action="store_true")
    ap.add_argument("--force-retry", action="store_true", help="only with explicit Dima OK")
    ap.add_argument("--drain", action="store_true", help="repair all queued ids")
    args = ap.parse_args()

    if args.enqueue:
        q = load_json(QUEUE_PATH, {"ids": []})
        if args.enqueue not in q["ids"]:
            q["ids"].append(str(args.enqueue))
        save_json(QUEUE_PATH, q)
        print(json.dumps({"ok": True, "queued": args.enqueue, "ids": q["ids"]}, ensure_ascii=False, indent=2))
        return

    ids = []
    if args.exec_id:
        ids = [str(args.exec_id)]
    elif args.drain:
        ids = list(load_json(QUEUE_PATH, {"ids": []}).get("ids") or [])

    if not ids:
        print(json.dumps({"ok": True, "quiet": True, "repairs": [], "hint": "очередь пуста"}, ensure_ascii=False, indent=2))
        return

    repairs = [repair_one(eid, do_retry=bool(args.force_retry) and not args.no_retry) for eid in ids]
    q = load_json(QUEUE_PATH, {"ids": []})
    done = {r["id"] for r in repairs}
    q["ids"] = [i for i in (q.get("ids") or []) if i not in done]
    save_json(QUEUE_PATH, q)

    print(
        json.dumps(
            {
                "ok": True,
                "quiet": False,
                "repairs": repairs,
                "hint": "Диме: playbook + child status + Drive/FAIL",
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
