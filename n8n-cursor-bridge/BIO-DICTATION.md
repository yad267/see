# Биография → Google Sheets

Живой workflow на n8n.yad26ai.uk:

| | |
|---|---|
| id | `034rHN7z3AbZ5xVI` |
| name | Биография — Telegram/Webhook → Google Sheets |
| webhook | `POST /webhook/bio-dictation` |
| sheet | https://docs.google.com/spreadsheets/d/1g5gghJyBd5nkzB4kWwQTdxrDPcXoeiDppTNmnQ3uy2o/edit |

## Telegram (через Multi-router `dzntHddcjqOWTnot`)

Бот Languages-on-site (тот же, что multi-router). В whitelist chat:

- текст: `биография: …` или `био: …`
- голос: голосовое **с подписью** `биография` / `био` (STT через Gemini, как в Финучёте)
- голос без подписи — по-прежнему decline MVP multi-router

## Credentials

- Google Drive OAuth (`Google Drive account`) — запись в новую таблицу
- Google Sheets service account — есть и работает на Second_Brain_PRO, но новая таблица создана через Drive OAuth
- Telegram `Languages-on-site`
- Gemini `Google Gemini(PaLM) Api account` — STT голоса

## Не ломать

Заводские воркфлоу не трогались. Multi-router: добавлен только ранний branch `Bio?` → `Call Bio Sheets`.
