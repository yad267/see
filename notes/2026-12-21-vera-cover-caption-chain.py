#!/usr/bin/env python3
import datetime
import json
import os
import pathlib
import urllib.request

API = "http://127.0.0.1:5678/api/v1"
KEY = os.environ["N8N_API_KEY"]
WF = "N9NF3WPo2FCmDTSE"


def req(method, path, body=None):
    data = None if body is None else json.dumps(body).encode()
    request = urllib.request.Request(
        API + path,
        data=data,
        method=method,
        headers={
            "X-N8N-API-KEY": KEY,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(request, timeout=120) as resp:
        return json.load(resp)


def main():
    wf = req("GET", f"/workflows/{WF}")
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    bak = pathlib.Path(f"/root/n8n-backups/vera-chain-hist-caption-{stamp}")
    bak.mkdir(parents=True, exist_ok=True)
    (bak / "bank-before.json").write_text(json.dumps(wf, ensure_ascii=False), encoding="utf-8")
    for n in wf["nodes"]:
        if n.get("name") != "TG Cover photo":
            continue
        n["parameters"]["additionalFields"]["caption"] = (
            "={{ 'ОБЛОЖКА · первый кадр шорта\\n'"
            " + 'Тема: ' + ($('Cover only pack').first().json.tema || '') + '\\n'"
            " + 'Строка: ' + ($('Cover only pack').first().json.script_row || '') + '\\n'"
            " + 'Источник: ' + ($('Cover only pack').first().json.source || '') + '\\n'"
            " + 'После Да сразу пришлю кадры хистори — только Да/Нет.' }}"
        )
        print("patched caption")
    payload = {
        "name": wf["name"],
        "nodes": wf["nodes"],
        "connections": wf["connections"],
        "settings": wf.get("settings") or {},
    }
    if "staticData" in wf:
        payload["staticData"] = wf["staticData"]
    updated = req("PUT", f"/workflows/{WF}", payload)
    print("PUT", updated.get("updatedAt"))


if __name__ == "__main__":
    main()
