# Odds History — дедуп Атлантиды + бан отеля Dubai

Дата: 2026-12-06 (Europe/Dublin).

Ворки:
- `03 - History Short` (`t3ZzwZgiyYcF5SCh`)
- `05 - History Long` (`qqKll9yYAQ6kY6i2`)

## Проблема
1. Два шорта подряд про Атлантиду: таблица + FALLBACK без entity cooldown.
2. Кадры — отель Atlantis The Palm (Dubai) из Pexels по голому запросу `atlantis`.

## Правки
- `Параметры генерации`: `ODDS_FALLBACK_ENTITY_DEDUP_V1` — FALLBACKS фильтруют `recentOddsTemas` / `recentOddsEntities`; убран дубль Атлантиды в списке.
- `Сцены из сценария`: EN-query / force pack queries для atlantis; ban dubai/hotel.
- `Asset Resolve`: `ODDS_ATLANTIS_HOTEL_BAN_V1` (−999 за dubai/jumeirah/palm hotel).
- `Клипы после Drive` + `Верификатор картинок`: те же hotel-баны.
- Long `Mark Done`: `ODDS_ENTITY_DEDUP_V1` (как в short).
