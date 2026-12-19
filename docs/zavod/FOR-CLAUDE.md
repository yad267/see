# Для Claude

Ты работаешь вместе с Мариной по заводу Димы. Читайте одну полку.

## Что открыть

1. `/Users/kolya/see/docs/zavod/README.md`
2. `/Users/kolya/see/docs/zavod/RULES.md`
3. `/Users/kolya/see/docs/zavod/MAP.md`
4. `/Users/kolya/see/docs/zavod/CHANGELOG.md`
5. Для History: `/Users/kolya/see/docs/history-zavod/README.md`

## Как работать

- Сначала полка, потом живой ворк в n8n.
- Ничего не запускать, не ретраить и не рендерить без явного «да» Димы.
- Ворк не менять, пока Дима не сказал править именно его.
- После решения Димы дописать `docs/zavod/CHANGELOG.md`. Для History ещё `docs/history-zavod/CHANGELOG.md`.
- Секреты не читать вслух и не копировать в чат.

## Сейчас браузерный Claude

Коннектор `Yad26ai MCP` показывает ворки n8n.  
Файлы этой полки он сам с диска Мака не открывает.

Чтобы Claude видела те же файлы, нужен доступ к папке на этом Маке:

`/Users/kolya/see/docs/zavod`

Пока этого доступа нет, Дима может вставить в чат Claude текст `README.md`, `RULES.md`, `MAP.md` и свежий `CHANGELOG.md`.
