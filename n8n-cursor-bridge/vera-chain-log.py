#!/usr/bin/env python3
"""Full assembly chain log for TEST Vera and the image bank.

One line per node execution. Dublin time first.
Read-only against n8n sqlite. Does not start workflows and does not write the sheet.

Log files:
  /var/log/vera-chain/chain.log     all rows
  /var/log/vera-chain/row-N.log     one started sheet row
  /var/log/vera-chain/status.txt    last scan
"""
from __future__ import annotations

import argparse
import json
import re
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

DUBLIN = ZoneInfo("Europe/Dublin")
WORKFLOWS = {
    "aVcB5dj3bsuuOOSJ": "TEST Vera",
    "N9NF3WPo2FCmDTSE": "банк картинок",
    "ByxhVfEIEHmfphnK": "кнопки банка",
    "Q002rt3gtKj0Th2h": "Коля",
}
SECRET_KEYS = re.compile(r"(token|secret|password|api[_-]?key|authorization|credential)", re.I)
TEXT_KEYS = (
    "Тема", "тема", "тема/эпоха", "хук", "hook", "текст", "text", "сценарий",
    "Сценарий", "сценарий русский", "сценарий_ru", "английский сценарий", "сценарий_en",
    "триггер картинки", "триггер", "Статус", "status", "row", "row_number",
    "Номер строки", "only_row", "video", "video_url", "видео", "url", "message", "error",
)
# Шаги, которые Дима требует видеть в логе даже если прогон оборвался раньше.
REQUIRED_STEPS = (
    ("русский сценарий", ("сценарий русский", "Склад: сценарий")),
    ("хук", ("хук", "hook", "Заголовок", "Save Short")),
    ("английский сценарий", ("английский сценарий", "EN", "англ")),
    ("триггер картинки", ("триггер", "триггер картинки")),
    ("видео", ("Save Short", "видео", "video")),
)


def resolve_val(arr, val, depth, seen):
    if depth > 60:
        return None
    if isinstance(val, dict):
        return {k: resolve(arr, v, depth + 1, seen) for k, v in val.items()}
    if isinstance(val, list):
        return [resolve(arr, v, depth + 1, seen) for v in val]
    return val


def resolve(arr, idx, depth=0, seen=None):
    if seen is None:
        seen = set()
    if isinstance(idx, str) and idx.isdigit():
        i = int(idx)
        if i in seen or i >= len(arr) or depth > 60:
            return None
        seen = set(seen)
        seen.add(i)
        return resolve_val(arr, arr[i], depth + 1, seen)
    return resolve_val(arr, idx, depth, seen)


def load_execution(raw):
    parsed = json.loads(raw)
    if isinstance(parsed, list) and parsed:
        return resolve_val(parsed, parsed[0], 0, set())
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


def from_epoch_ms(value):
    try:
        ms = int(value)
    except (TypeError, ValueError):
        return None
    if ms > 10_000_000_000:
        return datetime.fromtimestamp(ms / 1000, tz=timezone.utc)
    if ms > 1_000_000_000:
        return datetime.fromtimestamp(ms, tz=timezone.utc)
    return None


def stamp(dt):
    if dt is None:
        return "unknown-time"
    return dt.astimezone(DUBLIN).strftime("%Y-%m-%d %H:%M:%S")


def short(text, limit=220):
    return " ".join(str(text or "").split())[:limit]


def item_jsons(runitem):
    out = []
    data = runitem.get("data") or {}
    for branch in data.get("main") or []:
        for item in branch or []:
            js = (item or {}).get("json")
            if isinstance(js, dict):
                out.append(js)
    return out


ROW_KEYS = ("row_number", "row", "only_row", "Номер строки", "rowNumber")


def row_in(obj, depth=0):
    if depth > 5 or obj is None:
        return ""
    if isinstance(obj, dict):
        for key in ROW_KEYS:
            if obj.get(key) not in (None, ""):
                return str(obj.get(key))
        for key in ("body", "query", "json", "params", "data"):
            found = row_in(obj.get(key), depth + 1)
            if found:
                return found
        return ""
    if isinstance(obj, list):
        for item in obj[:6]:
            found = row_in(item, depth + 1)
            if found:
                return found
    return ""


def row_of(items, fallback=""):
    for js in items:
        found = row_in(js)
        if found:
            return found
    return fallback


def summarize(items):
    if not items:
        return "пусто"
    bits = []
    for js in items[:2]:
        parts = []
        for key, val in js.items():
            if SECRET_KEYS.search(str(key)):
                parts.append(f"{key}=***")
                continue
            if isinstance(val, dict) and key in ("body", "query"):
                nested = row_in(val)
                parts.append(f"{key}.row={nested or '-'}")
                continue
            if key not in TEXT_KEYS and not isinstance(val, (str, int, float, bool)):
                continue
            if isinstance(val, str):
                if len(val) > 40 or key in TEXT_KEYS:
                    parts.append(f"{key}={len(val)}з:{short(val, 80)}")
                else:
                    parts.append(f"{key}={short(val, 40)}")
            elif isinstance(val, (int, float, bool)):
                parts.append(f"{key}={val}")
        if parts:
            bits.append(";".join(parts[:12]))
        else:
            bits.append("поля:" + ",".join(list(js)[:12]))
    extra = f" +ещё {len(items) - 2}" if len(items) > 2 else ""
    return " | ".join(bits) + extra


def error_of(runitem):
    err = runitem.get("error")
    if isinstance(err, dict):
        return short(err.get("message") or err.get("description") or json.dumps(err, ensure_ascii=False), 240)
    if err:
        return short(err, 240)
    return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default="/root/.n8n/database.sqlite")
    ap.add_argument("--out", default="/var/log/vera-chain")
    ap.add_argument("--since", default="2026-12-29")
    ap.add_argument("--row", default="")
    args = ap.parse_args()

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(args.db)
    placeholders = ",".join("?" for _ in WORKFLOWS)
    # One execution at a time. Loading every run together has already exhausted memory.
    metas = con.execute(
        f"""
        select e.id, e.workflowId, e.status, e.startedAt, e.stoppedAt
        from execution_entity e
        where e.workflowId in ({placeholders})
          and e.startedAt >= ?
        order by e.startedAt, e.id
        """,
        (*WORKFLOWS.keys(), args.since),
    ).fetchall()

    lines = []
    by_row = {}
    running = []
    scanned = 0
    for eid, wid, status, started, stopped in metas:
        data_row = con.execute("select data from execution_data where executionId=?", (eid,)).fetchone()
        raw = data_row[0] if data_row else None
        scanned += 1
        start_dt = parse_db_time(started)
        name = WORKFLOWS.get(wid, wid)
        if not raw:
            line = (
                f"{stamp(start_dt)} [VERA-CHAIN] exec={eid} workflow={name} status={status} "
                f"шаг=ожидание данных вход=нет выход=нет обрыв=данные прогона ещё не записаны "
                f"куда=sqlite причина=прогон ещё идёт или данные не сохранены"
            )
            if not args.row:
                lines.append(line)
            if status in ("running", "waiting", "new"):
                running.append(f"exec={eid} {name} {status}")
            continue
        if isinstance(raw, bytes):
            raw = raw.decode()
        try:
            root = load_execution(raw)
        except Exception as exc:
            lines.append(
                f"{stamp(start_dt)} [VERA-CHAIN] exec={eid} workflow={name} status={status} "
                f"шаг=разбор вход=sqlite выход=нет обрыв=да куда=нет причина={type(exc).__name__}"
            )
            continue
        result = (root or {}).get("resultData") or {}
        run_data = result.get("runData") or {}
        last_node = result.get("lastNodeExecuted") or ""
        exec_row = ""
        exec_lines = []
        ordered = []
        for node_name, runs in run_data.items():
            if not isinstance(runs, list):
                continue
            for idx, runitem in enumerate(runs):
                if isinstance(runitem, dict):
                    ordered.append((runitem.get("startTime") or 0, node_name, idx, runitem))
        ordered.sort(key=lambda item: (item[0], item[1], item[2]))
        for _start, node_name, idx, runitem in ordered:
                when = from_epoch_ms(runitem.get("startTime")) or start_dt
                outs = item_jsons(runitem)
                src = runitem.get("source") or []
                src_name = ""
                if isinstance(src, list) and src and isinstance(src[0], dict):
                    src_name = src[0].get("previousNode") or ""
                prev_items = []
                if src_name and isinstance(run_data.get(src_name), list) and run_data[src_name]:
                    prev_items = item_jsons(run_data[src_name][-1])
                row = row_of(outs) or row_of(prev_items) or exec_row
                if row:
                    exec_row = row
                err = error_of(runitem)
                node_status = "ошибка" if err else "ок"
                if status == "error" and node_name == last_node and not err:
                    node_status = "последний перед ошибкой"
                line = (
                    f"{stamp(when)} [VERA-CHAIN] exec={eid} workflow={name} row={row or '-'} "
                    f"шаг={node_name} n={idx + 1} статус_ноды={node_status} "
                    f"вход={summarize(prev_items)} выход={summarize(outs)} "
                    f"обрыв={'да' if err or node_status != 'ок' else 'нет'} "
                    f"куда={node_name} причина={err or '-'}"
                )
                exec_lines.append((when or datetime.min.replace(tzinfo=timezone.utc), line, row or exec_row or "-"))
        if not exec_lines:
            exec_lines.append((
                start_dt or datetime.min.replace(tzinfo=timezone.utc),
                f"{stamp(start_dt)} [VERA-CHAIN] exec={eid} workflow={name} row=- статус={status} "
                f"шаг=нет нод вход=нет выход=нет обрыв={'да' if status == 'error' else 'нет'} "
                f"куда={last_node or '-'} причина=в данных прогона нет шагов",
                "-",
            ))
        end_reason = result.get("error")
        end_text = ""
        if isinstance(end_reason, dict):
            end_text = short(end_reason.get("message") or json.dumps(end_reason, ensure_ascii=False), 240)
        elif end_reason:
            end_text = short(end_reason, 240)
        broke = status not in ("success", "running", "waiting")
        reason = end_text or status
        if status == "success" and "webhook" in str(last_node).lower() and len(run_data) <= 1:
            broke = True
            reason = "прогон success, но после вебхука следующие ноды не выполнились"
        stop_dt = parse_db_time(stopped) or start_dt
        seen_text = " ".join(line for _, line, _ in exec_lines)
        for step_name, needles in REQUIRED_STEPS:
            hit = any(needle.lower() in seen_text.lower() for needle in needles)
            if hit:
                continue
            exec_lines.append((
                stop_dt or datetime.min.replace(tzinfo=timezone.utc),
                f"{stamp(stop_dt)} [VERA-CHAIN] exec={eid} workflow={name} row={exec_row or '-'} "
                f"шаг={step_name} статус_ноды=не выполнен вход=нет выход=нет обрыв=да "
                f"куда={last_node or '-'} причина={reason if broke else 'шаг в этом прогоне не выполнялся'}",
                exec_row or "-",
            ))
        exec_lines.append((
            stop_dt or datetime.min.replace(tzinfo=timezone.utc),
            f"{stamp(stop_dt)} [VERA-CHAIN] exec={eid} workflow={name} row={exec_row or '-'} "
            f"шаг=конец прогона статус={status} последний={last_node or '-'} "
            f"вход=- выход=- обрыв={'да' if broke else 'нет'} "
            f"куда={last_node or 'лист/файл'} причина={reason}",
            exec_row or "-",
        ))
        for when, line, row in exec_lines:
            if args.row and row not in (args.row, "-"):
                continue
            lines.append(line)
            by_row.setdefault(row, []).append(line)

    chain = out / "chain.log"
    chain.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
    for row, row_lines in by_row.items():
        safe = re.sub(r"[^0-9A-Za-z_-]", "_", str(row)) or "unknown"
        (out / f"row-{safe}.log").write_text("\n".join(row_lines) + "\n", encoding="utf-8")
    status_path = out / "status.txt"
    status_path.write_text(
        "\n".join(
            [
                f"scanned={scanned}",
                f"lines={len(lines)}",
                f"since={args.since}",
                f"row_filter={args.row or '-'}",
                f"running={'; '.join(running) or '-'}",
                "file=/var/log/vera-chain/chain.log",
            ]
        )
        + "\n",
        encoding="utf-8",
    )
    print(status_path.read_text(encoding="utf-8"), end="")
    if args.row:
        row_file = out / f"row-{args.row}.log"
        if row_file.exists():
            print(row_file.read_text(encoding="utf-8"), end="")
        else:
            print(f"row-{args.row}.log=нет\n", end="")


if __name__ == "__main__":
    main()
