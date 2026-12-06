---
name: zavod-visual-search
description: >-
  Весь завод: правильный поиск медиа из сценария для всех short/long. Тип кадра
  по контексту, именные якоря, кэш переводов, LLM-планёр (OpenRouter/Gemini/DeepSeek),
  false-friends. Use when editing Сцены, Asset Resolve, верификатор, Клипы,
  History/Odds/Правда/Отношения, или когда картинки «левые» / без карт / омонимы.
---

# Завод — поиск медиа из сценария (до конца)

## Принцип

Не точечный if на одну тему. **Общий контур** на весь завод:

```
сценарий → тип кадра (map/battle/artifact/…) → именные EN-запросы
         → лист «Кэш переводов» (RU→EN)
         → Asset Resolve / стоки
         → Клипы + Верификатор (reject off-topic / fake titles)
```

Охват: History Short+Long, Правда, Отношения, EN, любой новый канал с видеорядом.

## Тип кадра по контексту (обязательно)

| В сценарии про… | Тип кадра | Пример query |
|---|---|---|
| карты / Тартария / атлас | historical **map** only | `Carte de la Grande Tartarie Delisle` |
| битва / поле | painting / battlefield map | `Kulikovo Field 1380 battle painting` |
| клинок / сталь | artifact close-up | `Damascus steel wootz blade pattern` |
| храм / мегалит | named site photo | `Baalbek trilithon Temple of Jupiter` |
| Атлантида | ancient map / Plato — **не** Dubai hotel | `Atlantis Plato Critias ancient map` |

Голый омоним (`atlantis`, `tartaria`, `historical map`) — **запрещён**.

## LLM-планёр (`ODDS_VISUAL_LLM_PLAN_V1`)

Если эвристик мало — **OpenRouter** (Gemini/DeepSeek/free) в Asset Resolve / Сцены:

- вход: tema + script (RU);
- выход JSON: `[{ "query", "must", "ban", "visual_type", "is_main", "why" }]` (3–4 шт);
- эти query имеют приоритет над generic section keywords;
- ответы писать в «Кэш переводов» где уместно.

Мозг шорта уже может отдать `visual_query_hero` / `visual_beats` — **использовать**, если не пусто; иначе LLM-планёр.

## Цепочка правок

1. Промпт мозга — просить visual_* не пустыми.  
2. Сцены — main_frames + тип кадра.  
3. Asset Resolve — cache seed + LLM plan + score/ban.  
4. Клипы + Верификатор — reject fake titles (`historical map historical map`).  
5. **Long = Short** по смыслу (не оставлять Long дырявым).

## Автозапуск

См. `zavod-no-auto-render`: патч логики ок по задаче; **рендер только после «да» Димы**.

## Английский тост внизу n8n

`Node execution failed` + текст про `N8N_RUNNERS_MAX_OLD_SPACE_SIZE` = task-runner (часто Asset Resolve) упал по памяти/дисконнекту, не «ошибка перевода». Не ретраить пачкой без «да».

## Definition of done

- [x] Short и Long: LLM-планёр + main_frames + Tartaria named maps + brain visual_*  
- [x] Правило + skill на весь завод (`alwaysApply`)  
- [ ] Прогон с «да» Димы: кэш заполняется, кадры = тип из сценария  
- [x] Верификатор режет fake title / off-topic  

Справочник: [false-friends.md](false-friends.md).
