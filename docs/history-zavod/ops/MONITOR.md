# Монитор и починка

| Что | Где |
|---|---|
| Timer `zavod-run-watch` | каждые ~120 с |
| Скрипт | `n8n-cursor-bridge/zavod-run-monitor.py` |
| Repair | `zavod-auto-repair.py --drain` (**без** `--force-retry` по умолчанию) |
| Docs | `ZAVOD-RUN-MONITOR.md`, `ZAVOD-AUTO-REPAIR.md` |

Тихо (`quiet: true`) → Диме не писать.  
Событие start/finish/FAIL → кратко + диагноз; рендер только после «да».
