# Zavod auto-repair — кто чинит и как

## Кто

**Марина** в чате завода (`TG завод основной`), по таймеру `zavod-run-watch`.

Внутри n8n нода «Авто-починка» **выключена** (слепой ретрай). Умная починка — у агента.

## Цепочка

1. `zavod-run-monitor.py` — видит старт Short/Long → следит → FAIL/OK  
2. При FAIL — кладёт exec id в `.zavod-repair-queue.json`  
3. Тик будит Марину → `zavod-auto-repair.py --drain`  
4. Playbook: патч (если нужен) + `POST /executions/{id}/retry` с `loadWorkflow:true`  
5. Отчёт Диме: что починила / child exec / Drive или снова FAIL  

Запуски ретрая идут **из чата завода** (не внешний cron-webhook).

## Playbooks

| Код | Симптом | Действие |
|---|---|---|
| `brain_json_parse` | `Разбор мозга` / «не JSON» | Проверить `ZAVOD_BRAIN_PARSE_V2` → retry |
| `task_runner_oom` | Asset Resolve «Node execution failed» / memory | 1 retry (часто transient) |
| `visual_verify` | Верификация FAIL / кадры вне сюжета | 1 retry; иначе ручной visual FIX |
| `sheets_range` | Radar History!H / Bad request Sheets | Патч листа → Short History |
| `unknown` | прочее | Эскалация Марине в чат |

Максимум **2** auto-retry на один parent exec.

**ODDS_REPAIR_TEMA_DEDUP_V1:** если та же `тема` уже успешно ушла в Drive/TG за последние 2 часа — **не ретраить** (иначе 4 одинаковых файла в «шорт история»).
