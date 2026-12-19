# 03 — History Short (`t3ZzwZgiyYcF5SCh`)

## Назначение

Вертикальный шорт (~30 с) по теме из склада **Short History**. Язык RU. Визуал = смысл сценария (именные сущности), не омонимы стоков.

## Поток (упрощённо)

```
Триггер (очередь / webhook / Коля)
  → Get Quotes (Short History)
  → Есть новая?  (статус «новая» + dedup entity/tema)
  → claim строки → статус «в работе»
  → Мозг (сценарий) → Разбор (ZAVOD_BRAIN_PARSE_V2)
  → Сцены из сценария (MAIN_FRAMES + lexicon + brain visual_*)
  → TTS / голос / длина
  → Asset Resolve (CACHE_SEED → LLM plan → EN search → score/ban/tartaria gate)
  → Drive картинок → Клипы → Верификатор ×2
  → Build Movie → J2V Render
  → Drive Upload → Telegram (кнопки UX)
  → Mark Done / Save Short (статус готово + ссылка)
```

FAIL-ветки: сценарий / кадры → `Склад: FAIL *` на **Short History**.

## Ключевые ноды

| Нода | Роль |
|---|---|
| Get Quotes | читает Short History |
| Есть новая? | фильтр `новая` + антидубль тем |
| Мозг / Разбор | сценарий + visual_* |
| Сцены из сценария | subjects / main frames |
| Asset Resolve | медиа-поиск |
| Клипы после Drive | сбор клипов + tartaria filter |
| Верификатор картинок | hard plot match |
| J2V Render | рендер |
| Telegram — шорт готов | выдача + «Сделать видео» / copy |

## Паритет с Long

Те же маркеры визуала: lexicon, cache seed, LLM plan, tartaria named, brain visual.  
Отличие: длительность, склад квоты, часть TG/обложек.
