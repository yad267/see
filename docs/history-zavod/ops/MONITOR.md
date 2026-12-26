# Монитор и починка

| Что | Где |
|---|---|
| Timer `zavod-run-watch` | каждые ~120 с |
| Скрипт | `n8n-cursor-bridge/zavod-run-monitor.py` |
| Repair | `zavod-auto-repair.py --drain` (**без** `--force-retry` по умолчанию) |
| Docs | `ZAVOD-RUN-MONITOR.md`, `ZAVOD-AUTO-REPAIR.md` |

Тихо (`quiet: true`) → Диме не писать.  
Событие start/finish/FAIL → кратко + диагноз; рендер только после «да».

Логи ворка «Вера — тест History Short» разделены на четыре потока с датой: `ops/VERA-TEST-LOGS.md`. Маркер `ZAVOD_VERA_TEST_LOG_SPLIT_V1`.

Журнал действий листа `history short VERA`: `/var/log/vera-actions/actions.log`. Маркер `ZAVOD_VERA_ACTION_LOG_V1`.
