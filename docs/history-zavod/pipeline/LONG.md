# 05 — History Long (`qqKll9yYAQ6kY6i2`)

## Назначение

Длинное History-видео. Старт часто из TG под шортом: **«Сделать видео»** → Коля `lvt:odds` → **этот** ворк (не путать с путём 2D «Правда»).

## Поток (упрощённо)

```
Вход (Коля / очередь long / webhook)
  → конфиг / longBusy / STOP_RENDER gate
  → Get Quotes / тема+сценарий (склад или payload)
  → Мозг → Разбор
  → Сцены (MAIN_FRAMES + lexicon + brain visual — паритет Short)
  → Asset Resolve (ODDS_LONG_OR_CACHE + CACHE_SEED + LLM plan + tartaria gate)
  → Клипы → Верификатор
  → Build Movie → J2V
  → Drive → Telegram (в т.ч. обложка)
  → Mark Done / склад
```

## Важно

- Медиа-контур **не слабее** Short (после выравнивания 2026-12-06).
- Автозапуск рендера запрещён без «да» Димы.
- Make-video под готовым шортом = History Long, лист/row обязательны в UX.
