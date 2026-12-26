#!/usr/bin/env python3
"""ZAVOD_VERA_COVER_MORE_V1 — на обложке кнопки Да / Нет / ЕЩЁ; ЕЩЁ делает следующую картинку."""
import datetime
import json
import os
import pathlib
import urllib.request

API = "http://127.0.0.1:5678/api/v1"
KEY = os.environ["N8N_API_KEY"]
KOLYA = "Q002rt3gtKj0Th2h"
BANK = "N9NF3WPo2FCmDTSE"

ROUTER_ANCHOR = "// ═══ VB: ЕЩЁ по этой теме (same row) ═══"
ROUTER_INSERT = r'''// ZAVOD_VERA_COVER_MORE_V1 — ЕЩЁ на обложке делает следующую картинку той же строки
const vbCoverMore = String(user || '').trim().match(/^VB\|morecover\|(\d+)(?:\|([a-z_]+))?$/i);
if (vbCoverMore) {
  const onlyRow = Number(vbCoverMore[1]) || 0;
  const ch = String(vbCoverMore[2] || 'history').toLowerCase();
  const t = [
    '🔄 Ещё одна обложка',
    'Строка: ' + onlyRow,
    'Делаю следующую картинку. Потом снова Да / Нет / ЕЩЁ.',
  ].join('\n');
  return [{ json: {
    ...j,
    route: 'img_bank',
    chat_id: j.chat_id,
    force_retry: true,
    only_row: onlyRow,
    img_channel: ch,
    cover_only: true,
    sheet_name: 'history short VERA',
    telegram_text: t,
    ответ: t,
  } }];
}

'''

COVER_PROMPT_OLD = """const image_prompt = [
  'Vertical 9:16 book cover illustration for a historical documentary short.',
  'Style: antique chronicle, dramatic oil painting, dark atmospheric background, cinematic light.',
  'Show the actual subject of THIS story only, large and clear, like a chapter opening.',
  'Leave a darker empty band at the top for a title overlay.',
  'NO letters, NO words, NO captions, NO title, NO watermark, NO logo, NO signature.',
  'Topic: ' + tema + '.',
  hook ? ('Hook meaning, do not write the words: ' + hook + '.') : '',
  triggers ? ('Must show: ' + triggers.slice(0, 220) + '.') : '',
  en ? ('Story: ' + en.slice(0, 500)) : ('Story: ' + script.slice(0, 500)),
].filter(Boolean).join(' ');"""

COVER_PROMPT_NEW = """// ZAVOD_VERA_COVER_MORE_V1 — в генерацию не класть русские слова хука: модель рисует кривые буквы
const visualStory = en || '';
const image_prompt = [
  'Vertical 9:16 painted book-cover illustration for a historical documentary.',
  'Style: antique chronicle, dramatic oil painting, dark atmospheric background, cinematic light.',
  'Show the actual subject of THIS story only, large and clear, like a chapter opening.',
  'Leave a darker empty band at the top.',
  'Absolutely no writing anywhere: no letters, no words, no alphabet, no numbers, no captions, no titles, no inscriptions on banners, gold bars, books, signs, or clothing. No watermark, no logo, no signature.',
  triggers ? ('Must show: ' + triggers.slice(0, 220) + '.') : '',
  visualStory ? ('Story: ' + visualStory.slice(0, 500)) : '',
].filter(Boolean).join(' ');"""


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


def put_wf(wf):
    payload = {
        "name": wf["name"],
        "nodes": wf["nodes"],
        "connections": wf["connections"],
        "settings": wf.get("settings") or {},
    }
    if "staticData" in wf:
        payload["staticData"] = wf["staticData"]
    return req("PUT", f"/workflows/{wf['id']}", payload)


def main():
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    bak = pathlib.Path(f"/root/n8n-backups/vera-cover-more-{stamp}")
    bak.mkdir(parents=True, exist_ok=True)

    kolya = req("GET", f"/workflows/{KOLYA}")
    bank = req("GET", f"/workflows/{BANK}")
    (bak / "kolya-before.json").write_text(json.dumps(kolya, ensure_ascii=False), encoding="utf-8")
    (bak / "bank-before.json").write_text(json.dumps(bank, ensure_ascii=False), encoding="utf-8")
    print("backup", bak)

    router = next(n for n in kolya["nodes"] if n["name"] == "1 Роутер ру/англ")
    code = router["parameters"]["jsCode"]
    if "ZAVOD_VERA_COVER_MORE_V1" not in code:
        if ROUTER_ANCHOR not in code:
            raise SystemExit("router anchor missing")
        router["parameters"]["jsCode"] = code.replace(ROUTER_ANCHOR, ROUTER_INSERT + ROUTER_ANCHOR, 1)
        print("patched Kolya router")
    else:
        print("Kolya router already patched")

    by_name = {n["name"]: n for n in bank["nodes"]}
    cover = by_name["Cover gen"]["parameters"]["jsCode"]
    if "force_retry" not in cover or "ZAVOD_VERA_COVER_MORE_V1" not in cover:
        if "if (reused) {" not in cover:
            raise SystemExit("cover reuse block missing")
        cover = cover.replace("if (reused) {", "const forceNew = $('Config').first().json.force_retry === true;\n\nif (reused && !forceNew) {", 1)
        if COVER_PROMPT_OLD not in cover:
            raise SystemExit("cover prompt block missing")
        cover = cover.replace(COVER_PROMPT_OLD, COVER_PROMPT_NEW, 1)
        if "ZAVOD_VERA_COVER_MORE_V1" not in cover:
            cover = "// ZAVOD_VERA_COVER_MORE_V1\n" + cover
        by_name["Cover gen"]["parameters"]["jsCode"] = cover
        print("patched Cover gen")
    else:
        print("Cover gen already patched")

    photo = by_name["TG Cover photo"]["parameters"]
    rows = photo["inlineKeyboard"]["rows"]
    buttons = rows[0]["row"]["buttons"]
    texts = [b.get("text") for b in buttons]
    if "ЕЩЁ" not in texts and "Ещё" not in texts:
        buttons.append({
            "text": "ЕЩЁ",
            "additionalFields": {
                "callback_data": "={{ 'VB|morecover|' + String($('Cover only pack').first().json.script_row || 0) + '|history' }}"
            },
        })
        print("added ЕЩЁ button")
    else:
        print("ЕЩЁ button already present")
    cap = photo.get("additionalFields", {}).get("caption", "")
    photo["additionalFields"]["caption"] = (
        "={{ 'ОБЛОЖКА · первый кадр шорта\\n'"
        " + 'Тема: ' + ($('Cover only pack').first().json.tema || '') + '\\n'"
        " + 'Строка: ' + ($('Cover only pack').first().json.script_row || '') + '\\n'"
        " + 'Источник: ' + ($('Cover only pack').first().json.source || '') + '\\n'"
        " + 'Да — принять. Нет — стоп. ЕЩЁ — следующая картинка.\\n'"
        " + 'После Да сразу пришлю кадры хистори.' }}"
    )
    if cap:
        print("caption updated")

    kolya_after = put_wf(kolya)
    bank_after = put_wf(bank)
    (bak / "kolya-after.json").write_text(json.dumps(kolya_after, ensure_ascii=False), encoding="utf-8")
    (bak / "bank-after.json").write_text(json.dumps(bank_after, ensure_ascii=False), encoding="utf-8")

    k2 = next(n for n in kolya_after["nodes"] if n["name"] == "1 Роутер ру/англ")["parameters"]["jsCode"]
    b2 = {n["name"]: n for n in bank_after["nodes"]}
    assert "ZAVOD_VERA_COVER_MORE_V1" in k2
    assert "VB|morecover|" in k2 or "morecover" in k2
    assert "cover_only: true" in k2
    btns = b2["TG Cover photo"]["parameters"]["inlineKeyboard"]["rows"][0]["row"]["buttons"]
    assert any(b.get("text") == "ЕЩЁ" for b in btns)
    cg = b2["Cover gen"]["parameters"]["jsCode"]
    assert "forceNew" in cg
    assert "Hook meaning, do not write the words" not in cg
    assert kolya_after.get("active") is True
    assert bank_after.get("active") is True
    print("VERIFY OK")
    print("BACKUP", bak)


if __name__ == "__main__":
    main()
