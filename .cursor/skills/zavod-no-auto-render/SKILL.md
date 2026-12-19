---
name: zavod-no-auto-render
description: >-
  Жёсткий запрет автозапусков рендера завода: не retry n8n, не жать History Short/Long,
  не слать TG-команды запуска, не --force-retry. Use when monitoring fails, auto-repair,
  drain queue, or any urge to re-run a short/long without Dima saying «да».
---

# Завод — никаких автозапусков

## Правило

**Никогда** не запускать рендер/прогон ворка завода без явного «да» Димы.

Разрешено без отдельного «да» на *запуск* (если уже было согласие на правку кода):

- читать executions / логи;
- диагностировать FAIL;
- предлагать патч;
- править код нод **только** когда Дима просил починить логику (не «запусти ещё раз»).

Запрещено всегда, пока Дима не сказал запускать:

| Действие | Статус |
|---|---|
| `POST .../executions/{id}/retry` | запрет |
| `zavod-auto-repair.py --force-retry` | запрет |
| TG: History Shorts / History Long / Сделать видео | запрет |
| webhook / API run workflow | запрет |
| «тихо перезапущу» | запрет |

`--drain` = диагноз + опциональный патч, **без** рендера.

## Ответ при FAIL

1. Что упало (exec, нода, причина).  
2. Что поправила в коде (если просили).  
3. Ждать: «скажи „да“ — тогда один запуск».

Маркер: `ZAVOD_NO_AUTO_RENDER_V1`. Rule: `zavod-no-auto-render.mdc` (alwaysApply).
