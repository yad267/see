# Zavod run monitor

Скрипт: `zavod-run-monitor.py`  
Стейт: `.zavod-run-monitor-state.json` (не в git)

## Зачем

Когда Дима запускает History Short / History Long:

1. монитор видит старт execution;
2. следит, пока не будет Drive/TG ready **или** FAIL (в т.ч. soft-fail: exec=success, но «Верификация FAIL»);
3. пишет в чат завода Марине только на смене статуса (старт / ок / падение). Если тишина — молчит.

## Тик (этот cloud-чат)

Таймер `zavod-run-watch` (~2 мин) будит агента с промптом:

```
ZAVOD_RUN_MONITOR_TICK:
1) set -a; source ~/Downloads/Kolya-Agent/.env; set +a
2) python3 .../zavod-run-monitor.py
3) если в JSON есть queued_repair / phase=fail — сразу python3 .../zavod-auto-repair.py --drain
4) quiet+нет repairs → Диме молчать («тихо»)
5) иначе по-русски: старт / бежит / готово (Drive) / FAIL + что автопочинка сделала (child id)
Не создавай PR. Live-патчи только по playbook auto-repair.
```

См. также `ZAVOD-AUTO-REPAIR.md`.

## Воркеры

| ID | Имя |
|---|---|
| `t3ZzwZgiyYcF5SCh` | History Short |
| `qqKll9yYAQ6kY6i2` | History Long |
