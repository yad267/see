# Логи «Вера — тест History Short»

**Дима, 2026-12-23.** Логи ворка `aVcB5dj3bsuuOOSJ` смотреть четырьмя потоками, не общей лентой. Маркер `ZAVOD_VERA_TEST_LOG_SPLIT_V1`.

Скрипт: `n8n-cursor-bridge/vera-test-log-split.py`. Только чтение sqlite n8n. Прогон не запускает.

| Поток | Файл | Префикс | Что внутри |
|---|---|---|---|
| ошибки | `errors.log` | `[VERA-ERROR]` | падения прогона и нод |
| путь | `path.log` | `[VERA-PATH]` | порядок нод |
| лист | `sheet.log` | `[VERA-SHEET]` | чтение и запись колонок |
| прогоны | `runs.log` | `[VERA-RUN]` | номер прогона и что он сделал |

Каждая строка начинается с даты и времени Dublin: `YYYY-MM-DD HH:MM:SS`.

Фильтр одного дня:

```bash
python3 n8n-cursor-bridge/vera-test-log-split.py --last-day
python3 n8n-cursor-bridge/vera-test-log-split.py --day 2026-12-23
```

На сервере готовые потоки лежат в `/var/log/vera-test/`. Поиск по колонке: `--needle "…"`.

## Журнал действий

**Дима, 2026-12-24.** Любое действие по листу `history short VERA` пишется в журнал, чтобы было видно, что чинить. Маркер `ZAVOD_VERA_ACTION_LOG_V1`.

Скрипт: `n8n-cursor-bridge/vera-action-log.py`. Только чтение sqlite n8n. Прогон не запускает и лист не пишет. Таймер `vera-action-log.timer` обновляет журнал каждые 2 минуты.

Файл: `/var/log/vera-actions/actions.log`.

| kind | Что записано |
|---|---|
| `in` | текст или кнопка из Telegram |
| `out` | ответ бота |
| `sheet-write` | запись статуса ворком |
| `outside-edit` | статус сменился между чтениями, ворк его не писал |
| `error` / `run-fail` | падение и причина |

Строка 17, 2026-12-22 18:54 Dublin: статус сменился с `новая` на `не новая` как `outside-edit`. Ролик этим журналом не запускается.
