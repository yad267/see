# Odds Short — OpenRouter + кэш переводов (2026-12-06)

## Live
- Ворк: `003 — Odds History Short` (`t3ZzwZgiyYcF5SCh`)
- Нода `Asset Resolve`: EN-only запросы, лексикон (вкл. Ноев ковчег/Арарат), OpenRouter FREE на кириллицу, кэш Sheets
- Credential на Code: `OpenRouter Header` + `Google Sheets account`
- Нода `Читать кэш переводов` → перед Asset Resolve
- Лист Second_Brain_PRO: **Кэш переводов** (русский оригинал | английский перевод | дата)

## Поведение
1. Читает кэш с листа
2. `cleanEnSearchQuery` выкидывает кириллицу / подставляет place-лексикон
3. Если всё ещё RU → OpenRouter `openrouter/free`
4. Новые пары дописываются в лист (best-effort)
5. Поиск картинок только по EN

## TMP
- `zzz TMP create cache translations sheet` (`DNWV82fawNKKuV4f`) — деактивирован после создания листа
