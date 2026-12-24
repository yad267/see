# Медиа из сценария (эталон History → весь завод)

## Принцип

Не омоним стока. Сначала **о чём кадр** по тексту (место / битва / артефакт / карта / портрет), потом EN-запрос = **имя + эпоха + тип кадра**.

До сценария новой темы — исследование (`pipeline/RESEARCH-GATE.md`). Кадр только к подтверждённому месту из текста сцены. Объект, которого в тексте нет, не дописывать.

**Дима, 2026-12-23.** Кадр иллюстрирует одну из четырёх фраз ядра (`pipeline/SCRIPT-CORE-FOUR.md`). Нет связи с фразой — кадр отбросить. Нет подходящего кадра — сгенерировать под эту фразу, случайный кадр не брать. Маркер `ZAVOD_SCRIPT_CORE_FOUR_V1`.

**Дима, 2026-12-24.** Уже одобренные кадры строки TEST Vera в ролик идут все: обложка и кадры `01`, `02`…. Время между ними делит лист **Таймлайн VERA**. Маркер `ZAVOD_VERA_ALL_FRAMES_V1`.

Первый кадр шорта — обложка-хук по кнопке `книга хистори`: `visual/BOOK-COVER-HOOK.md` (`ZAVOD_BOOK_COVER_HOOK_V1`). Кнопка `хистори` и остальные кадры — эта цепочка.

## Цепочка

1. Лексикон `ZAVOD_HISTORY_ENTITY_LEXICON_V2` (`enPlaceQueries` + MAIN_FRAMES)  
2. Мозг `visual_query_hero` / `visual_beats` если не пусто  
3. `ODDS_CACHE_SEED_V1` → «Кэш переводов»  
4. `ODDS_VISUAL_LLM_PLAN_V1` (OpenRouter: free / Gemini / DeepSeek)  
5. Score + bans + `tartariaMapGate`  
6. Клипы + Верификатор (reject fake titles / off-topic)

## Short = Long

Одинаковый смысл контура. Дырка только в Long = баг.

## Политика канала

Канон решений Димы (весь Odds/History): `CHANNEL-MEDIA-POLICY.md`.  
Ключи/регистрации: `API-KEYS-REGISTER.md`.

Живой медиа-контур = ноды **Asset Resolve / Клипы / Верификатор** в Short+Long (отдельного prefetch-ворка пока нет: `firstShip: spec_only`).

## Скилл

Полная процедура: `.cursor/skills/zavod-visual-search/` (+ `false-friends.md`).
