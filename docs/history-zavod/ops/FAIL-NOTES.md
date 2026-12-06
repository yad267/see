# Типовые FAIL History

| Симптом | Обычно | Что делать |
|---|---|---|
| `Unexpected token '{'` в Верификаторе | JS вставлен внутрь `Object.assign` | вынести try **до** return; `node --check` |
| `Node execution failed` + `N8N_RUNNERS_MAX_OLD_SPACE_SIZE` | task-runner OOM на Asset Resolve | не путать с языком ролика; один ретрай только с «да» |
| Radar History!H Bad request | не тот лист | FAIL → **Short History** |
| дом/ферма на «battlefield» (#74838) | slug `battle_density` + geograph Farm | `ZAVOD_BATTLEFIELD_FARM_BAN_V1`; именной siege query |
| Картинки «левые» / без карт | омоним / fake title | visual/ + lexicon + verify |
| 4 одинаковых ролика | auto-retry + Append без row | NO-AUTO-RENDER + tema dedup |
| TG Bad request guillemets | кавычки в parseMode | strip + parseMode None |
| Make-video ушёл не туда | `lvt:` не odds | всегда `lvt:odds` → History Long |

Английский тост Cursor «Couldn't resubmit… images…» — **не** n8n, протухшие вложения чата.
