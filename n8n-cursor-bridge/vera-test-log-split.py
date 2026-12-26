#!/usr/bin/env python3
"""Split TEST Vera execution logs into four streams.

Each line starts with Dublin date and time, then a prefix:
  [VERA-ERROR] node failures and execution errors
  [VERA-PATH]  node call order
  [VERA-SHEET] sheet reads and writes, with column names
  [VERA-RUN]   execution id and what the run did

Filter one day with --day YYYY-MM-DD or --last-day.
Read-only against n8n sqlite. Does not start workflows.
"""
from __future__ import annotations

import argparse
import json
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

WF_ID = "aVcB5dj3bsuuOOSJ"
DUBLIN = ZoneInfo("Europe/Dublin")
WRITE_OPS = {"append", "update", "upsert", "appendOrUpdate", "delete", "clear"}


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


def load_execution(raw: str):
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


def dublin_stamp(dt):
    if dt is None:
        return "unknown-time"
    return dt.astimezone(DUBLIN).strftime("%Y-%m-%d %H:%M:%S")


def dublin_day(dt):
    if dt is None:
        return ""
    return dt.astimezone(DUBLIN).strftime("%Y-%m-%d")


def item_jsons(runitem):
    out = []
    main = ((runitem.get("data") or {}).get("main") or [])
    for branch in main:
        for item in branch or []:
            js = (item or {}).get("json")
            if isinstance(js, dict):
                out.append(js)
    return out


def columns_in(items):
    cols = []
    seen = set()
    for js in items:
        for key in js.keys():
            if key.startswith("_") or key in seen:
                continue
            seen.add(key)
            cols.append(key)
    return cols


def mapped_columns(node):
    params = (node or {}).get("parameters") or {}
    cols = []
    columns = params.get("columns") or {}
    value = columns.get("value") if isinstance(columns, dict) else None
    if isinstance(value, dict):
        cols.extend(str(k) for k in value.keys())
    schema = columns.get("schema") if isinstance(columns, dict) else None
    if isinstance(schema, list):
        for item in schema:
            if isinstance(item, dict) and item.get("id"):
                cols.append(str(item.get("id")))
    # unique, stable
    out = []
    seen = set()
    for col in cols:
        if col not in seen:
            seen.add(col)
            out.append(col)
    return out


def row_hint(items):
    for js in items:
        for key in ("row_number", "row", "only_row", "Номер строки"):
            if js.get(key) not in (None, ""):
                return js.get(key)
    return ""


def theme_hint(items):
    for js in items:
        for key in ("Тема", "тема", "тема/эпоха", "tema", "tema_hint"):
            val = js.get(key)
            if val:
                return str(val).replace("\n", " ")[:80]
    return ""


def captured_row_theme(run):
    for name in ("После захвата", "После захвата 2", "Есть новая?", "Есть новая? 2", "Источник"):
        runs = run.get(name) or []
        if not runs:
            continue
        items = item_jsons(runs[-1])
        row = row_hint(items)
        theme = theme_hint(items)
        if row or theme:
            return row, theme
    return "", ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default="/root/.n8n/database.sqlite")
    ap.add_argument("--out", default="/var/log/vera-test")
    ap.add_argument("--since", default="2026-12-22")
    ap.add_argument("--day", default="")
    ap.add_argument("--last-day", action="store_true")
    ap.add_argument("--needle", default="")
    ap.add_argument("--workflow", default=WF_ID)
    args = ap.parse_args()

    day = args.day
    if args.last_day:
        day = datetime.now(DUBLIN).strftime("%Y-%m-%d")

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    buckets = {"error": [], "path": [], "sheet": [], "run": []}

    con = sqlite3.connect(args.db)
    nodes = json.loads(
        con.execute("select nodes from workflow_entity where id=?", (args.workflow,)).fetchone()[0]
    )
    by_name = {n.get("name"): n for n in nodes}
    types = {n.get("name"): n.get("type") for n in nodes}
    sheet_ops = {}
    for n in nodes:
        if n.get("type") == "n8n-nodes-base.googleSheets":
            params = n.get("parameters") or {}
            sheet_ops[n.get("name")] = str(params.get("operation") or "read")

    rows = con.execute(
        """
        select e.id, e.status, e.mode, e.startedAt, e.stoppedAt, d.data
        from execution_entity e
        join execution_data d on d.executionId = e.id
        where e.workflowId = ?
          and e.startedAt >= ?
        order by e.startedAt, e.id
        """,
        (args.workflow, args.since),
    ).fetchall()

    scanned = 0
    matched = 0

    for eid, status, mode, started, stopped, raw in rows:
        scanned += 1
        start_dt = parse_db_time(started)
        if day and dublin_day(start_dt) != day:
            continue
        if isinstance(raw, bytes):
            raw = raw.decode()
        try:
            root = load_execution(raw)
        except Exception as exc:
            stamp = dublin_stamp(start_dt)
            buckets["error"].append(
                (start_dt or datetime.min.replace(tzinfo=timezone.utc), f"{stamp} [VERA-ERROR] exec={eid} parse={type(exc).__name__}")
            )
            continue

        run = ((root or {}).get("resultData") or {}).get("runData") or {}
        result = (root or {}).get("resultData") or {}
        last_error = result.get("error") or {}
        order = list(run.keys())
        row = ""
        theme = ""
        last_node = order[-1] if order else ""
        needle_hit = (not args.needle) or (args.needle in (raw or ""))
        sheet_lines = []
        error_lines = []
        path_bits = []

        if status == "error" or last_error:
            msg = ""
            if isinstance(last_error, dict):
                msg = str(last_error.get("message") or last_error.get("description") or "")[:180]
            elif last_error:
                msg = str(last_error)[:180]
            stamp = dublin_stamp(start_dt)
            error_lines.append(
                (start_dt, f"{stamp} [VERA-ERROR] exec={eid} status={status} node={last_node} msg={msg}")
            )

        for nname in order:
            node_dt = start_dt
            node_hit = False
            for runitem in run.get(nname) or []:
                item_dt = from_epoch_ms(runitem.get("startTime")) or start_dt
                if item_dt and (node_dt is None or item_dt < node_dt or node_dt == start_dt):
                    node_dt = item_dt
                items = item_jsons(runitem)
                if not row:
                    row = row_hint(items)
                if not theme:
                    theme = theme_hint(items)
                blob = json.dumps(runitem, ensure_ascii=False)
                if args.needle and args.needle in blob:
                    node_hit = True
                    needle_hit = True
                if runitem.get("error"):
                    em = runitem.get("error") or {}
                    msg = str(em.get("message") or em)[:180] if isinstance(em, dict) else str(em)[:180]
                    stamp = dublin_stamp(item_dt)
                    error_lines.append(
                        (item_dt, f"{stamp} [VERA-ERROR] exec={eid} node={nname} msg={msg}")
                    )
                ntype = types.get(nname) or ""
                if ntype == "n8n-nodes-base.googleSheets" or nname in sheet_ops:
                    op = sheet_ops.get(nname) or "read"
                    kind = "write" if op in WRITE_OPS else "read"
                    cols = columns_in(items)
                    if kind == "write":
                        mapped = mapped_columns(by_name.get(nname))
                        if mapped:
                            cols = mapped
                    if args.needle:
                        cols = [c for c in cols if args.needle == c or args.needle in str(c)]
                        if not cols and not node_hit:
                            continue
                    stamp = dublin_stamp(item_dt)
                    sheet_lines.append(
                        (
                            item_dt,
                            f"{stamp} [VERA-SHEET] exec={eid} node={nname} op={kind} row={row or '-'} cols={','.join(cols) if cols else '-'}",
                        )
                    )
            mark = nname
            if args.needle and node_hit:
                mark = nname + "*"
            path_bits.append((node_dt, mark))

        if args.needle and not needle_hit:
            continue
        matched += 1
        cap_row, cap_theme = captured_row_theme(run)
        if cap_row:
            row = cap_row
        if cap_theme:
            theme = cap_theme
        if row:
            fixed = []
            for dt, line in sheet_lines:
                fixed.append((dt, line.replace(" row=- ", f" row={row} ").replace(" row=2 ", f" row={row} ")))
            sheet_lines = fixed

        stamp = dublin_stamp(start_dt)
        buckets["run"].append(
            (
                start_dt,
                f"{stamp} [VERA-RUN] exec={eid} status={status} mode={mode} row={row or '-'} theme={theme or '-'} last={last_node or '-'} nodes={len(order)}",
            )
        )
        path_order = " > ".join(name for _, name in path_bits)
        buckets["path"].append(
            (start_dt, f"{stamp} [VERA-PATH] exec={eid} order={path_order}")
        )
        buckets["sheet"].extend(sheet_lines)
        buckets["error"].extend(error_lines)

    files = {
        "error": out / "errors.log",
        "path": out / "path.log",
        "sheet": out / "sheet.log",
        "run": out / "runs.log",
    }
    counts = {}
    for kind, path in files.items():
        lines = sorted(buckets[kind], key=lambda item: (item[0] or datetime.min.replace(tzinfo=timezone.utc), item[1]))
        path.write_text("".join(line + "\n" for _, line in lines), encoding="utf-8")
        counts[kind] = len(lines)

    summary = out / "summary.txt"
    summary.write_text(
        "\n".join(
            [
                f"workflow={args.workflow}",
                f"since={args.since}",
                f"day={day or '-'}",
                f"needle={args.needle or '-'}",
                f"tz=Europe/Dublin",
                f"executions_scanned={scanned}",
                f"executions_matched={matched}",
                f"lines_error={counts['error']}",
                f"lines_path={counts['path']}",
                f"lines_sheet={counts['sheet']}",
                f"lines_run={counts['run']}",
            ]
        )
        + "\n",
        encoding="utf-8",
    )
    print(summary.read_text(encoding="utf-8"), end="")


if __name__ == "__main__":
    main()
