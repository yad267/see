#!/usr/bin/env python3
"""ZAVOD_VERA_COVER_ON_LAUNCH_V1 — Тест Vera сначала создаёт обложку."""
import datetime
import json
import os
import pathlib
import urllib.request
import uuid

API = "http://127.0.0.1:5678/api/v1"
KEY = os.environ["N8N_API_KEY"]
WF_ID = "Q002rt3gtKj0Th2h"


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
    wf = req("GET", f"/workflows/{WF_ID}")
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    bak_dir = pathlib.Path(f"/root/n8n-backups/vera-cover-on-launch-{stamp}")
    bak_dir.mkdir(parents=True, exist_ok=True)
    (bak_dir / "kolya-before.json").write_text(
        json.dumps(wf, ensure_ascii=False), encoding="utf-8"
    )
    print("backup", bak_dir)

    nodes = wf["nodes"]
    conns = wf["connections"]
    by_name = {n["name"]: n for n in nodes}

    hs = by_name["2HS Choose"]
    old_hs = hs["parameters"]["jsCode"]
    if "ZAVOD_VERA_COVER_ON_LAUNCH_V1" not in old_hs:
        needle = "const rn = Number(hit.row_number);"
        end_marker = "return [{ json: {\n  hs_ok: true,"
        start = old_hs.find(needle)
        end = old_hs.find(end_marker, start)
        if start < 0 or end < 0:
            raise SystemExit("2HS Choose markers missing")
        insert = (
            "const rn = Number(hit.row_number);\n"
            "const hook = String(hit['хук'] || hit['Хук'] || '').trim();\n"
            "const tema = String(hit['тема'] || hit['Тема'] || hit['тема/эпоха'] || '').trim();\n"
            "// ZAVOD_VERA_COVER_ON_LAUNCH_V1 — Тест Vera сначала создаёт обложку этой строки\n"
            "const wantShort = route.vera_run_short === true || "
            "String(route.vera_run_short || '').toLowerCase() === 'true' || "
            "String(route.hs_mode || '') === 'short';\n"
            "if (target === 'vera' && !wantShort) {\n"
            "  const t = [\n"
            "    'ТЕСТ Vera · обложка',\n"
            "    'Лист: ' + sheet + ' · строка: ' + rn,\n"
            "    hook || tema,\n"
            "    'Создаю первый кадр (книга). После Да — кадры: Картинка → хистори. "
            "Ролик: «ролик вера» и номер строки.'\n"
            "  ].filter(Boolean).join('\\n');\n"
            "  return [{ json: {\n"
            "    hs_ok: true,\n"
            "    hs_target: 'vera',\n"
            "    only_row: rn,\n"
            "    route: 'img_bank',\n"
            "    cover_only: true,\n"
            "    img_channel: 'history',\n"
            "    sheet_name: 'history short VERA',\n"
            "    chat_id: String(route.chat_id || '217250285'),\n"
            "    force_retry: false,\n"
            "    telegram_text: t,\n"
            "    ответ: t,\n"
            "    tema: '', 'тема': '', text: '', 'текст': '', hook: '', 'хук': '',\n"
            "    show_short_menu: true\n"
            "  } }];\n"
            "}\n"
        )
        hs["parameters"]["jsCode"] = old_hs[:start] + insert + old_hs[end:]
        print("patched 2HS Choose")
    else:
        print("2HS Choose already patched")

    router = by_name["1 Роутер ру/англ"]
    rc = router["parameters"]["jsCode"]
    if "ZAVOD_VERA_COVER_ON_LAUNCH_V1" not in rc:
        old_btn = (
            "const t = ['ТЕСТ Vera', 'Лист: history short VERA', "
            "'Напиши номер строки.', "
            "'Или нажми ОК — следующая строка со статусом новая.'].join('\\n');"
        )
        new_btn = (
            "const t = ['ТЕСТ Vera · обложка', 'Лист: history short VERA', "
            "'Напиши номер строки.', 'Или нажми ОК — следующая новая.', "
            "'Сначала создам обложку. Ролик потом: «ролик вера».'].join('\\n');"
        )
        if old_btn not in rc:
            raise SystemExit("router Тест Vera text not found")
        rc = rc.replace(old_btn, new_btn, 1)

        old_ok = (
            "  if (/^(ок|окей|ok)$/i.test(btnNorm)) {\n"
            "    sdMenu.pendingIntent = null;\n"
            "    const t = (target === 'vera' ? 'ТЕСТ Vera' : 'History шорт') + "
            "' · следующая строка со статусом новая';\n"
            "    return [{ json: Object.assign({}, j, {\n"
            "      route: 'hs_row_go', hs_target: target, only_row: 0,\n"
            "      telegram_text: t, ответ: t, show_short_menu: true, show_menu: false\n"
            "    }) }];\n"
            "  }\n"
            "  const mRow = String(btnNorm || '').match(/^(\\d{1,4})$/);\n"
            "  if (mRow) {\n"
            "    sdMenu.pendingIntent = null;\n"
            "    const t = (target === 'vera' ? 'ТЕСТ Vera' : 'History шорт') + "
            "' · строка ' + mRow[1];\n"
            "    return [{ json: Object.assign({}, j, {\n"
            "      route: 'hs_row_go', hs_target: target, only_row: Number(mRow[1]),\n"
            "      telegram_text: t, ответ: t, show_short_menu: true, show_menu: false\n"
            "    }) }];\n"
            "  }"
        )
        new_ok = (
            "  const veraShort = (target === 'vera' && pend.mode === 'short');\n"
            "  if (/^(ок|окей|ok)$/i.test(btnNorm)) {\n"
            "    sdMenu.pendingIntent = null;\n"
            "    const t = (target === 'vera'\n"
            "      ? (veraShort ? 'ТЕСТ Vera · ролик' : 'ТЕСТ Vera · обложка')\n"
            "      : 'History шорт') + ' · следующая строка со статусом новая';\n"
            "    return [{ json: Object.assign({}, j, {\n"
            "      route: 'hs_row_go', hs_target: target, only_row: 0,\n"
            "      vera_run_short: veraShort, hs_mode: veraShort ? 'short' : 'cover',\n"
            "      telegram_text: t, ответ: t, show_short_menu: true, show_menu: false\n"
            "    }) }];\n"
            "  }\n"
            "  const mRow = String(btnNorm || '').match(/^(\\d{1,4})$/);\n"
            "  if (mRow) {\n"
            "    sdMenu.pendingIntent = null;\n"
            "    const t = (target === 'vera'\n"
            "      ? (veraShort ? 'ТЕСТ Vera · ролик' : 'ТЕСТ Vera · обложка')\n"
            "      : 'History шорт') + ' · строка ' + mRow[1];\n"
            "    return [{ json: Object.assign({}, j, {\n"
            "      route: 'hs_row_go', hs_target: target, only_row: Number(mRow[1]),\n"
            "      vera_run_short: veraShort, hs_mode: veraShort ? 'short' : 'cover',\n"
            "      telegram_text: t, ответ: t, show_short_menu: true, show_menu: false\n"
            "    }) }];\n"
            "  }"
        )
        if old_ok not in rc:
            raise SystemExit("router pending ok/row block not found")
        rc = rc.replace(old_ok, new_ok, 1)

        vera_btn_needle = "// ═══ Тест Vera → TEST History Short"
        insert_cmd = (
            "// ZAVOD_VERA_COVER_ON_LAUNCH_V1 — ролик отдельно, после обложки и кадров\n"
            "if (/^ролик\\s*vera$/i.test(btnNorm) || /^vera\\s*ролик$/i.test(btnNorm) || "
            "/^шорт\\s*vera$/i.test(btnNorm) || /^vera\\s*шорт$/i.test(btnNorm)) {\n"
            "  sdMenu.pendingIntent = { type: 'history_short_pick', target: 'vera', "
            "mode: 'short', ts: Date.now() };\n"
            "  sdMenu.menuSection = 'short';\n"
            "  const t = ['ТЕСТ Vera · ролик', 'Лист: history short VERA', "
            "'Напиши номер строки.', 'Или нажми ОК — следующая новая.', "
            "'Нужны обложка и кадры банка.'].join('\\n');\n"
            "  return [{ json: Object.assign({}, j, {\n"
            "    route: 'ask_detail', ask_kind: 'history_short_pick', user_text: user,\n"
            "    telegram_text: t, ответ: t, show_hs_pick: true, "
            "show_short_menu: false, show_menu: false\n"
            "  }) }];\n"
            "}\n\n"
        )
        if vera_btn_needle not in rc:
            raise SystemExit("Vera button needle missing")
        rc = rc.replace(vera_btn_needle, insert_cmd + vera_btn_needle, 1)
        router["parameters"]["jsCode"] = rc
        print("patched router")
    else:
        print("router already patched")

    if "2HS Vera cover?" not in by_name:
        cover_if = {
            "id": str(uuid.uuid4()),
            "name": "2HS Vera cover?",
            "type": "n8n-nodes-base.if",
            "typeVersion": 2.2,
            "position": [1960, 1180],
            "parameters": {
                "conditions": {
                    "options": {
                        "caseSensitive": True,
                        "leftValue": "",
                        "typeValidation": "loose",
                        "version": 2,
                    },
                    "conditions": [
                        {
                            "id": "vc1",
                            "leftValue": (
                                "={{ $json.cover_only === true || "
                                "String($json.cover_only).toLowerCase() === 'true' || "
                                "$json.route === 'img_bank' }}"
                            ),
                            "rightValue": True,
                            "operator": {
                                "type": "boolean",
                                "operation": "true",
                                "singleValue": True,
                            },
                        }
                    ],
                    "combinator": "and",
                },
                "options": {},
            },
        }
        nodes.append(cover_if)
        print("added node 2HS Vera cover?")
    else:
        print("IF already exists")

    vera_conn = conns.get("2HS Vera?")
    if not vera_conn:
        raise SystemExit("no 2HS Vera? conn")
    print("old true", vera_conn["main"][0])
    vera_conn["main"][0] = [{"node": "2HS Vera cover?", "type": "main", "index": 0}]
    conns["2HS Vera cover?"] = {
        "main": [
            [{"node": "4I Параметры Картинка", "type": "main", "index": 0}],
            [{"node": "4V Параметры Vera тест", "type": "main", "index": 0}],
        ]
    }

    payload = {
        "name": wf["name"],
        "nodes": nodes,
        "connections": conns,
        "settings": wf.get("settings") or {},
    }
    if "staticData" in wf:
        payload["staticData"] = wf["staticData"]
    updated = req("PUT", f"/workflows/{WF_ID}", payload)
    (bak_dir / "kolya-after.json").write_text(
        json.dumps(updated, ensure_ascii=False), encoding="utf-8"
    )
    print("PUT ok", updated.get("updatedAt"))

    n2 = {n["name"]: n for n in updated["nodes"]}
    assert "ZAVOD_VERA_COVER_ON_LAUNCH_V1" in n2["2HS Choose"]["parameters"]["jsCode"]
    assert "ZAVOD_VERA_COVER_ON_LAUNCH_V1" in n2["1 Роутер ру/англ"]["parameters"]["jsCode"]
    assert "2HS Vera cover?" in n2
    assert (
        updated["connections"]["2HS Vera?"]["main"][0][0]["node"] == "2HS Vera cover?"
    )
    assert (
        updated["connections"]["2HS Vera cover?"]["main"][0][0]["node"]
        == "4I Параметры Картинка"
    )
    assert (
        updated["connections"]["2HS Vera cover?"]["main"][1][0]["node"]
        == "4V Параметры Vera тест"
    )
    print("VERIFY OK")
    print("BACKUP", bak_dir)


if __name__ == "__main__":
    main()
