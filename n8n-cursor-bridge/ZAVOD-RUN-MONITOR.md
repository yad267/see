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
ZAVOD_RUN_MONITOR_TICK: выполни `python3 /Users/kolya/see/n8n-cursor-bridge/zavod-run-monitor.py` (env из ~/Downloads/Kolya-Agent/.env). По JSON: если quiet и нет active — один короткий «тихо» себе, Диме не писать. Если events/active — по-русски Диме: что стартовало / ещё бежит / ок (Drive link) / FAIL (причина). Не трогай live n8n без явного «да».
```

## Воркеры

| ID | Имя |
|---|---|
| `t3ZzwZgiyYcF5SCh` | History Short |
| `qqKll9yYAQ6kY6i2` | History Long |
