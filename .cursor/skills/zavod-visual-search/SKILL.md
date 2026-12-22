---
name: zavod-visual-search
description: >-
  Весь завод: правильный поиск медиа из сценария для всех short/long. Эталон —
  History (именованные места/события/люди). Тип кадра, лексикон сущностей,
  кэш переводов, LLM-планёр, false-friends. Use when editing Сцены, Asset Resolve,
  верификатор, Клипы, History/Odds/Правда/Отношения, или когда картинки «левые».
---

# Завод — поиск медиа из сценария (до конца)

## Обложка-хук (первый кадр шорта)

Первый кадр = сгенерированная обложка книги по сценарию. Хук сверху жёлтый с чёрной обводкой, буквы внутрь картинки не рисовать. В меню **Картинка**: `книга хистори` делает первый кадр, `хистори` только ищет кадры. Под обложкой **Да / Нет / ЕЩЁ**: ЕЩЁ делает следующую картинку той же строки (`ZAVOD_VERA_COVER_MORE_V1`). Канон: `docs/history-zavod/visual/BOOK-COVER-HOOK.md`. Маркер `ZAVOD_BOOK_COVER_HOOK_V1`. Сначала TEST Vera. Рендер только после «да».

## Эталон = History

History Short (`t3ZzwZgiyYcF5SCh`) + History Long (`qqKll9yYAQ6kY6i2`) — **золотой контур**.
В сценарии есть чёткие имена, места, события → из них строим EN-запросы.
Любой другой ворк с видеорядом копирует этот контур, не invent свой.

```
сценарий → NER/лексикон имён+мест+событий → тип кадра
         → LLM-планёр (OpenRouter/Gemini/DeepSeek) если дырка
         → «Кэш переводов» (RU→EN)
         → Asset Resolve / сток
         → Клипы + Верификатор (reject off-topic / fake titles)
```

## Тип кадра по контексту

| В сценарии про… | Тип кадра | Пример query |
|---|---|---|
| карты / Тартария / атлас | historical **map** only | `Carte de la Grande Tartarie Delisle` |
| битва / поле | painting / battlefield map | `Kulikovo Field 1380 battle painting` |
| клинок / сталь | artifact close-up | `Damascus steel wootz blade pattern` |
| храм / мегалит | named site photo | `Baalbek trilithon Temple of Jupiter` |
| Атлантида | ancient map / Plato — **не** Dubai hotel | `Atlantis Plato Critias ancient map` |

Голый омоним (`atlantis`, `tartaria`, `historical map`) — **запрещён**.

## Маркеры live

| Маркер | Где |
|---|---|
| `ZAVOD_HISTORY_ENTITY_LEXICON_V2` | `enPlaceQueries` + `Сцены` MAIN_FRAMES (+ Правда/Отношения stock) |
| `ODDS_MAIN_FRAMES_V1` | Сцены |
| `ODDS_TARTARIA_MAP_NAMED_V2` | Сцены / AR / Клипы / Верификатор |
| `ODDS_CACHE_SEED_V1` | Asset Resolve Short+Long |
| `ODDS_VISUAL_LLM_PLAN_V1` | Asset Resolve Short+Long |
| `ODDS_BRAIN_VISUAL_USE_V1` | Сцены (visual_* из мозга) |
| `ODDS_LONG_OR_CACHE_V1` | History Long AR |

## Порт в другие ворки

1. **History Long** = паритет Short (уже).
2. **Правда / Отношения** — mood-Pexels: если в теме/тексте есть известная сущность → `visual_stock_query` вместо generic silhouette.
3. Новый канал с картинками — копировать History AR/Сцены/Клипы/Верификатор, не писать с нуля.
4. Новый провал в проде → строка в `false-friends.md` + ban в Short **и** Long.

## Автозапуск

`zavod-no-auto-render`: патч логики ок; **рендер только после «да» Димы**.

## Английский тост n8n

`Node execution failed` + `N8N_RUNNERS_MAX_OLD_SPACE_SIZE` = task-runner OOM (часто Asset Resolve), не ошибка языка ролика.

## Definition of done

- [x] History Short+Long: лексикон + LLM + cache seed + Tartaria named + verify  
- [x] Правда/Отношения: entity → `visual_stock_query`  
- [x] Правило + skill alwaysApply  
- [ ] Прогон с «да» Димы: кэш + именные кадры на тестовом History шорте  

Справочник: [false-friends.md](false-friends.md).
