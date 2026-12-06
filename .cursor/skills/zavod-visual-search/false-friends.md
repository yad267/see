# Ложные друзья стоков — справочник завода

Дополнять при каждом новом провале в проде. Правки — в short **и** long канала.

## History / Odds

| Триггер | Ban / reject в title|url | Предпочтительный query |
|---|---|---|---|
| atlantis, атлантид, платон | dubai, jumeirah, palm jumeirah, atlantis the palm, atlantis hotel, aquaventure, uae resort | Atlantis Plato Critias Timaeus ancient map sunken island |
| тартари, tartar, карты Тартарии | generic «historical map», Wellcome без tartar/delisle в title, desert/empire stock | Delisle Grande Tartarie, Homann, Magni Chami Imperium, Tabula (`ODDS_TARTARIA_MAP_NAMED_V2`) |
| damascus (сталь) | damascus syria skyline, city panorama | Damascus steel wootz blade pattern |
| bessemer | bessemer city street | Bessemer converter furnace process |
| longyou / лунъю | rome, colosseum, vatican, baalbek (чужой сайт) | Longyou grottoes Zhejiang China caves |
| baalbek | gobekli, angkor, pumapunku (чужой мегалит) | Baalbek trilithon Temple of Jupiter |
| borodino / 1812 | random modern moscow tourism | Napoleon Borodino 1812 historical painting |

## Маркеры кода (live)

- `ZAVOD_HISTORY_ENTITY_LEXICON_V2` — расширенный NER мест/событий/имён (эталон History → порт)
- `ODDS_ATLANTIS_HOTEL_BAN_V1`
- `ODDS_ATLANTIS_EN_QUERY_V1` / `ODDS_ATLANTIS_QUERY_FORCE_V1`
- `ODDS_FALLBACK_ENTITY_DEDUP_V1`
- `ODDS_ENTITY_DEDUP_V1`
- `ODDS_TARTARIA_MAP_NAMED_V2`

## Как добавлять новый кейс

1. Зафиксировать плохой `origin_title` из exec.
2. Добавить ban в Сцены + Asset Resolve + Клипы + Верификатор.
3. Добавить смысловой EN-query (≥3 токена).
4. Продублировать в Short и Long.
5. Строку в эту таблицу.
