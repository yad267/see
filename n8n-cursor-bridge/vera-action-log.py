#!/usr/bin/env python3
"""Journal of VERA sheet actions.

Reads n8n sqlite only. Does not start workflows and does not write the sheet.
Each line starts with Dublin time.

Sources:
  Коля, банк картинок, кнопки Да/Нет, Тест Vera.
A status change that appears between two sheet reads, with no workflow write
in between, is recorded as an outside edit.
"""
from __future__ import annotations

import argparse
import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

DUBLIN = ZoneInfo("Europe/Dublin")
WORKFLOWS = {
    "Q002rt3gtKj0Th2h": "Коля",
    "N9NF3WPo2FCmDTSE": "банк",
    "ByxhVfEIEHmfphnK": "кнопки",
    "aVcB5dj3bsuuOOSJ": "Тест-Vera",
}
WRITE_OPS = {"append", "update", "upsert", "appendOrUpdate", "delete", "clear"}
SHEET_READ_NODES = {"Get Quotes", "Get Quotes 2", "2HS Get sheet", "Read VERA"}


def resolve_val(arr, val, depth):
    if depth > 60:
        return None
    if isinstance(val, dict):
        return {k: resolve(arr, v, depth + 1) for k, v in val.items()}
    if isinstance(val, list):
        return [resolve(arr, v, depth + 1) for v in val]
    return val


def resolve(arr, idx, depth=0):
    if isinstance(idx, str) and idx.isdigit():
        i = int(idx)
        if i >= len(arr) or depth > 60:
            return None
        return resolve_val(arr, arr[i], depth + 1)
    return resolve_val(arr, idx, depth)


def load_execution(raw):
    parsed = json.loads(raw)
    if isinstance(parsed, list) and parsed:
        return resolve_val(parsed, parsed[0], 0)
    return parsed


def parse_db_time(value):
    if value in (None, ""):
        return None
    text = str(value).replace("T", " ").replace("Z", "")
    for fmt in ("%Y-%m-%d %H:%M:%S.%f", "%Y-%m-%d %H:%M:%S"):
        try:
            return datetime.strptime(text[:26], fmt).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def stamp(dt):
    if dt is None:
        return "unknown-time"
    return dt.astimezone(DUBLIN).strftime("%Y-%m-%d %H:%M:%S")


def item_jsons(runitem):
    out = []
    for branch in ((runitem.get("data") or {}).get("main") or []):
        for item in branch or []:
            js = (item or {}).get("json")
            if isinstance(js, dict):
                out.append(js)
    return out


def short(text, limit=180):
    return " ".join(str(text or "").split())[:limit]


def tg_in(js):
    msg = js.get("message") if isinstance(js.get("message"), dict) else None
    if msg and msg.get("text"):
        return str(msg.get("text"))
    cb = js.get("callback_query") if isinstance(js.get("callback_query"), dict) else None
    if cb:
        data = cb.get("data") or ""
        text = ((cb.get("message") or {}).get("text") or "")
        return f"кнопка {data} | {text}".strip(" |")
    if js.get("text") and not js.get("telegram_text"):
        return str(js.get("text"))
    return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default="/root/.n8n/database.sqlite")
    ap.add_argument("--out", default="/var/log/vera-actions")
    ap.add_argument("--since", default="2026-12-22")
    ap.add_argument("--row", default="")
    args = ap.parse_args()

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(args.db)

    sheet_ops = {}
    for wid in WORKFLOWS:
        row = con.execute("select nodes from workflow_entity where id=?", (wid,)).fetchone()
        if not row:
            continue
        for node in json.loads(row[0]):
            if node.get("type") == "n8n-nodes-base.googleSheets":
                params = node.get("parameters") or {}
                sheet_ops[(wid, node.get("name"))] = str(params.get("operation") or "read")

    placeholders = ",".join("?" for _ in WORKFLOWS)
    rows = con.execute(
        f"""
        select e.id, e.workflowId, e.status, e.startedAt, d.data
        from execution_entity e
        join execution_data d on d.executionId = e.id
        where e.workflowId in ({placeholders})
          and e.startedAt >= ?
        order by e.startedAt, e.id
        """,
        (*WORKFLOWS.keys(), args.since),
    ).fetchall()

    events = []
    snapshots = []

    for eid, wid, status, started, raw in rows:
        start_dt = parse_db_time(started)
        src = WORKFLOWS.get(wid, wid)
        if isinstance(raw, bytes):
            raw = raw.decode()
        try:
            root = load_execution(raw)
        except Exception as exc:
            events.append((start_dt, f"{stamp(start_dt)} [VERA-ACT] src={src} exec={eid} kind=parse-error msg={type(exc).__name__}"))
            continue
        run = ((root or {}).get("resultData") or {}).get("runData") or {}
        err = ((root or {}).get("resultData") or {}).get("error") or {}
        seen_in = set()
        seen_out = set()

        for nname, runs in run.items():
            for runitem in runs or []:
                items = item_jsons(runitem)
                if runitem.get("error"):
                    em = runitem.get("error") or {}
                    msg = str(em.get("message") or em)[:180] if isinstance(em, dict) else str(em)[:180]
                    events.append((start_dt, f"{stamp(start_dt)} [VERA-ACT] src={src} exec={eid} kind=error node={nname} msg={short(msg)}"))
                for js in items:
                    incoming = tg_in(js)
                    if incoming and incoming not in seen_in and nname in ("Telegram Триггер", "Текст из сообщения", "1 Роутер ру/англ"):
                        seen_in.add(incoming)
                        events.append((start_dt, f"{stamp(start_dt)} [VERA-ACT] src={src} exec={eid} kind=in text={short(incoming)}"))
                    reply = js.get("telegram_text")
                    if reply and str(reply) not in seen_out:
                        seen_out.add(str(reply))
                        row = js.get("only_row") or js.get("row_number") or ""
                        events.append((start_dt, f"{stamp(start_dt)} [VERA-ACT] src={src} exec={eid} kind=out row={row or '-'} text={short(reply)}"))
                    rn = js.get("row_number")
                    st = js.get("статус") or js.get("Статус")
                    if nname in SHEET_READ_NODES and rn not in (None, "") and st not in (None, ""):
                        tema = short(js.get("тема") or js.get("Тема") or "", 60)
                        snapshots.append((start_dt, eid, src, int(rn) if str(rn).isdigit() else rn, str(st), tema))
                    op = sheet_ops.get((wid, nname))
                    if op in WRITE_OPS and rn not in (None, ""):
                        cols = []
                        # written fields are on the node mapping; record status if present
                        if st not in (None, ""):
                            cols.append(f"статус={st}")
                        if js.get("видео"):
                            cols.append("видео=есть")
                        events.append((start_dt, f"{stamp(start_dt)} [VERA-ACT] src={src} exec={eid} kind=sheet-write node={nname} row={rn} {' '.join(cols) if cols else 'поля'}"))

        if status == "error" or err:
            msg = ""
            if isinstance(err, dict):
                msg = str(err.get("message") or "")[:180]
            events.append((start_dt, f"{stamp(start_dt)} [VERA-ACT] src={src} exec={eid} kind=run-fail status={status} msg={short(msg)}"))

    # Diff consecutive sheet reads per row. A change with no write between reads is an outside edit.
    writes_by_row = {}
    for dt, line in events:
        if "kind=sheet-write" in line and " row=" in line:
            try:
                row = line.split(" row=", 1)[1].split(" ", 1)[0]
            except IndexError:
                continue
            writes_by_row.setdefault(str(row), []).append(dt)

    last = {}
    snapshots.sort(key=lambda item: (item[0] or datetime.min.replace(tzinfo=timezone.utc), item[1]))
    for dt, eid, src, rn, st, tema in snapshots:
        key = str(rn)
        prev = last.get(key)
        if prev and prev[1] != st:
            wrote = any(prev[0] < wdt <= dt for wdt in writes_by_row.get(key, []) if wdt and prev[0] and dt)
            kind = "sheet-write-seen" if wrote else "outside-edit"
            events.append((
                dt,
                f"{stamp(dt)} [VERA-ACT] src=лист exec={eid} kind={kind} row={rn} поле=статус было={prev[1]} стало={st} тема={tema or '-'}",
            ))
        last[key] = (dt, st, tema)

    if args.row:
        needle = f"row={args.row}"
        events = [item for item in events if needle in item[1] or f"text={args.row}" in item[1]]

    events.sort(key=lambda item: (item[0] or datetime.min.replace(tzinfo=timezone.utc), item[1]))
    # stable unique
    lines = []
    seen = set()
    for _, line in events:
        if line in seen:
            continue
        seen.add(line)
        lines.append(line)

    log = out / "actions.log"
    log.write_text("".join(line + "\n" for line in lines), encoding="utf-8")
    summary = out / "summary.txt"
    summary.write_text(
        f"tz=Europe/Dublin\nsince={args.since}\nrow={args.row or '-'}\nlines={len(lines)}\n",
        encoding="utf-8",
    )
    print(summary.read_text(encoding="utf-8"), end="")


if __name__ == "__main__":
    main()
