# Zavod auto-repair — кто чинит и как

> **ZAVOD_NO_AUTO_RENDER_V1:** никаких автозапусков рендера никогда. Только явное «да» Димы.


## Кто

**Марина** в чате завода (`TG завод основной`), по таймеру `zavod-run-watch`.

Внутри n8n нода «Авто-починка» **выключена** (слепой ретрай). Умная починка — у агента.

## Цепочка

1. `zavod-run-monitor.py` — видит старт Short/Long → следит → FAIL/OK  
2. При FAIL — кладёт exec id в `.zavod-repair-queue.json`  
3. Тик будит Марину → `zavod-auto-repair.py --drain` (**только диагноз/патч, без рендера**)  
4. Playbook: патч кода при необходимости. **Рендер/retry ЗАПРЕЩЁН** без явного «да» Димы (`--force-retry` только тогда).  
5. Отчёт Диме: что сломалось / что поправила в коде / ждать его запуска  

`ZAVOD_NO_AUTO_RENDER_V1` — самостоятельный рендер шортов/лонгов агентом запрещён.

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
