#!/usr/bin/env python3
"""ZAVOD_VERA_CHAIN_HIST_V1 — после Да на обложку сразу хистори, только Да/Нет в TG."""
import datetime
import json
import os
import pathlib
import urllib.request
import uuid

API = "http://127.0.0.1:5678/api/v1"
KEY = os.environ["N8N_API_KEY"]
WF_ID = "ByxhVfEIEHmfphnK"
BANK_ID = "N9NF3WPo2FCmDTSE"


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


POST_DA_CODE = r"""// ZAVOD_VERA_CHAIN_HIST_V1 — после Да на обложку сразу поиск кадров хистори
const row = (() => { try { return $('Row').first().json || {}; } catch (e) { return {}; } })();
const prev = $input.first().json || {};
const ch = String(row.img_channel || row.channel || 'history').toLowerCase();
const isCover = String(row.role || '') === 'cover'
  || String(row.type || '') === 'generated'
  || /^cover$/i.test(String(row.orig_title || row.fileName || ''));
const only = Number(row.script_row || row.row_number || 0) || 0;
const chosen = String(row.chosen || prev.chosen || '').toUpperCase() === 'TRUE';
const histCh = !ch || ['history', 'hist', 'хистори'].includes(ch);
const startHist = chosen && isCover && only > 0 && histCh;
return [{ json: {
  pick_id: prev.pick_id || row.pick_id,
  chosen: prev.chosen || row.chosen || 'TRUE',
  reject_reason: prev.reject_reason || '',
  drive_id: prev.drive_id || row.drive_id || '',
  fileName: prev.fileName || row.fileName || '',
  script_row: only,
  only_row: only,
  cover_only: false,
  img_channel: 'history',
  sheet_name: 'history short VERA',
  chat_id: String(row.chat_id || '217250285'),
  force_retry: false,
  tg_limit: 10,
  _start_hist_search: startHist,
  telegram_text: startHist
    ? ('Обложка строки ' + only + ' принята. Ищу кадры хистори — дальше только Да/Нет.')
    : '',
} }];
"""


def main():
    wf = req("GET", f"/workflows/{WF_ID}")
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    bak_dir = pathlib.Path(f"/root/n8n-backups/vera-chain-hist-{stamp}")
    bak_dir.mkdir(parents=True, exist_ok=True)
    (bak_dir / "buttons-before.json").write_text(
        json.dumps(wf, ensure_ascii=False), encoding="utf-8"
    )
    print("backup", bak_dir)

    nodes = wf["nodes"]
    conns = wf["connections"]
    by_name = {n["name"]: n for n in nodes}

    # enrich Mark fields after Drive so cover meta survives
    mf = by_name["Mark fields after Drive"]
    if "ZAVOD_VERA_CHAIN_HIST_V1" not in mf["parameters"]["jsCode"]:
        mf["parameters"]["jsCode"] = r"""// ZAVOD_VERA_CHAIN_HIST_V1 — сохранить мета обложки для цепочки хистори
const prev = (() => { try { return $('Resolve Хистори media').first().json || {}; } catch(e) { return {}; } })();
const row = (() => { try { return $('Row').first().json || {}; } catch(e) { return {}; } })();
const up = (() => { try { return $('Drive → Хистори media').first().json || {}; } catch(e) { return {}; } })();
return [{ json: {
  pick_id: prev.pick_id || row.pick_id,
  chosen: prev.chosen || row.chosen || 'TRUE',
  reject_reason: (up.id || prev.drive_id) ? '' : 'drive_fail',
  drive_id: up.id || prev.drive_id || '',
  fileName: prev.fileName || up.name || '',
  script_row: Number(prev.script_row || row.script_row || row.row_number || 0) || 0,
  role: prev.role || row.role || '',
  type: prev.type || row.type || '',
  orig_title: prev.orig_title || row.orig_title || '',
  img_channel: prev.img_channel || row.img_channel || row.channel || 'history',
  tema: prev.tema || row.tema || '',
} }];
"""
        print("patched Mark fields after Drive")

    if "Post Да" not in by_name:
        nodes.append({
            "id": str(uuid.uuid4()),
            "name": "Post Да",
            "type": "n8n-nodes-base.code",
            "typeVersion": 2,
            "position": [2200, 400],
            "parameters": {"jsCode": POST_DA_CODE},
        })
        print("added Post Да")
    else:
        by_name["Post Да"]["parameters"]["jsCode"] = POST_DA_CODE
        print("updated Post Да")

    if "Cover Да → хистори?" not in by_name:
        nodes.append({
            "id": str(uuid.uuid4()),
            "name": "Cover Да → хистори?",
            "type": "n8n-nodes-base.if",
            "typeVersion": 2.2,
            "position": [2420, 400],
            "parameters": {
                "conditions": {
                    "options": {
                        "caseSensitive": True,
                        "leftValue": "",
                        "typeValidation": "loose",
                        "version": 2,
                    },
                    "conditions": [{
                        "id": "ch1",
                        "leftValue": "={{ $json._start_hist_search === true }}",
                        "rightValue": True,
                        "operator": {
                            "type": "boolean",
                            "operation": "true",
                            "singleValue": True,
                        },
                    }],
                    "combinator": "and",
                },
                "options": {},
            },
        })
        print("added Cover Да → хистори?")

    if "Старт хистори после обложки" not in by_name:
        nodes.append({
            "id": str(uuid.uuid4()),
            "name": "Старт хистори после обложки",
            "type": "n8n-nodes-base.executeWorkflow",
            "typeVersion": 1.2,
            "position": [2660, 300],
            "parameters": {
                "workflowId": {"__rl": True, "value": BANK_ID, "mode": "id"},
                "workflowInputs": {
                    "mappingMode": "defineBelow",
                    "value": {
                        "chat_id": "={{ $json.chat_id }}",
                        "force_retry": "={{ $json.force_retry }}",
                        "only_row": "={{ Number($json.only_row || 0) }}",
                        "tg_limit": "={{ Number($json.tg_limit || 10) }}",
                        "img_channel": "={{ $json.img_channel || 'history' }}",
                        "sheet_name": "={{ $json.sheet_name || 'history short VERA' }}",
                        "cover_only": "={{ false }}",
                    },
                    "matchingColumns": [],
                    "schema": [
                        {"id": "chat_id", "displayName": "chat_id", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": False},
                        {"id": "force_retry", "displayName": "force_retry", "required": False, "defaultMatch": False, "display": True, "type": "boolean", "canBeUsedToMatch": False},
                        {"id": "only_row", "displayName": "only_row", "required": False, "defaultMatch": False, "display": True, "type": "number", "canBeUsedToMatch": False},
                        {"id": "tg_limit", "displayName": "tg_limit", "required": False, "defaultMatch": False, "display": True, "type": "number", "canBeUsedToMatch": False},
                        {"id": "img_channel", "displayName": "img_channel", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": False},
                        {"id": "sheet_name", "displayName": "sheet_name", "required": False, "defaultMatch": False, "display": True, "type": "string", "canBeUsedToMatch": False},
                        {"id": "cover_only", "displayName": "cover_only", "required": False, "defaultMatch": False, "display": True, "type": "boolean", "canBeUsedToMatch": False},
                    ],
                },
                "options": {"waitForSubWorkflow": False},
            },
        })
        print("added Старт хистори после обложки")

    if "TG: хистори после обложки" not in by_name:
        # reuse telegram credential from Answer if present
        ans = by_name["Answer"]
        creds = ans.get("credentials") or {}
        node = {
            "id": str(uuid.uuid4()),
            "name": "TG: хистори после обложки",
            "type": "n8n-nodes-base.telegram",
            "typeVersion": 1.2,
            "position": [2660, 480],
            "parameters": {
                "chatId": "={{ $json.chat_id }}",
                "text": "={{ $json.telegram_text || 'Ищу кадры хистори…' }}",
                "additionalFields": {"appendAttribution": False},
            },
        }
        if creds:
            node["credentials"] = creds
        nodes.append(node)
        print("added TG: хистори после обложки")

    # rewire:
    # Mark -> Post Да (was Answer)
    # Есть URL false -> Post Да (was Answer)
    # Post Да -> Cover Да → хистори?
    # true -> Start hist + TG notify + Answer
    # false -> Answer
    conns["Mark"] = {"main": [[{"node": "Post Да", "type": "main", "index": 0}]]}
    # Есть URL false branch is main[1]
    url_if = conns.get("Есть URL для Drive?")
    if not url_if or len(url_if.get("main", [])) < 2:
        raise SystemExit("Есть URL для Drive? connections unexpected")
    url_if["main"][1] = [{"node": "Post Да", "type": "main", "index": 0}]

    conns["Post Да"] = {
        "main": [[{"node": "Cover Да → хистори?", "type": "main", "index": 0}]]
    }
    conns["Cover Да → хистори?"] = {
        "main": [
            [
                {"node": "Старт хистори после обложки", "type": "main", "index": 0},
                {"node": "TG: хистори после обложки", "type": "main", "index": 0},
                {"node": "Answer", "type": "main", "index": 0},
            ],
            [{"node": "Answer", "type": "main", "index": 0}],
        ]
    }

    # also: Да → Drive? false (Нет) stays Answer — ok
    # Chosen fields path unchanged

    payload = {
        "name": wf["name"],
        "nodes": nodes,
        "connections": conns,
        "settings": wf.get("settings") or {},
    }
    if "staticData" in wf:
        payload["staticData"] = wf["staticData"]
    updated = req("PUT", f"/workflows/{WF_ID}", payload)
    (bak_dir / "buttons-after.json").write_text(
        json.dumps(updated, ensure_ascii=False), encoding="utf-8"
    )
    print("PUT ok", updated.get("updatedAt"))

    n2 = {n["name"]: n for n in updated["nodes"]}
    assert "ZAVOD_VERA_CHAIN_HIST_V1" in n2["Post Да"]["parameters"]["jsCode"]
    assert "Старт хистори после обложки" in n2
    assert updated["connections"]["Mark"]["main"][0][0]["node"] == "Post Да"
    assert (
        updated["connections"]["Есть URL для Drive?"]["main"][1][0]["node"] == "Post Да"
    )
    print("VERIFY OK")
    print("BACKUP", bak_dir)


if __name__ == "__main__":
    main()
