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
| TEST Vera переписал готовый сценарий, EN и триггеры пустые | Telegram после захвата терял `quote_ready`; перевод падал на `this.getCredentials`; склад не писал колонки EN | `ZAVOD_KEEP_SHEET_SCRIPT_V1`: готовый текст не трогать, EN и триггеры дописать |
| Asset Resolve: нет кадров банка | нет `prep_r{ROW}__*` или обложки этой строки | банк и `книга хистори` для этой строки; чужой сток не подставлять |
| Asset Resolve пишет «найдено 0», а файлы в Drive есть | запрос `trashed=false` даёт 400, ошибка глотается | в TEST Vera фильтр `trashed = false` (`ZAVOD_DRIVE_TRASHED_SPACE_V1`) |
| Asset Resolve снова «найдено 0» после правки `trashed = false` | Code node в task runner зовёт `helpers.httpRequest` без токена Drive, Google отвечает 403, `catch` глотает ошибку | список обложки и кадров читают HTTP-ноды `Drive bank cover` и `Drive bank frames` с credential `Google Drive account` (`ZAVOD_DRIVE_HTTP_LIST_V1`) |
| Следующий запуск берёт другую строку | падение `Asset Resolve` не снимает `claimedRows`, строка `новая` пропускается 40 минут | `ZAVOD_NEW_ROW_NOT_BLOCKED_BY_CLAIM_V1`: статус `новая` замок не прячет |
| Сценарий есть, ролика нет, строка застряла | склад писал `сценарий готов`, а шорт берёт только `новая` | TEST Vera после сценария пишет `новая`; готовые сценарий, EN и триггеры повторно не переписывает (`ZAVOD_SCRIPT_READY_STAYS_NEW_V1`, `ZAVOD_KEEP_READY_TEXT_COLS_V1`) |
| В строку попал чужой сценарий | строка не взята, а сборка пошла в генерацию без темы этой строки | TEST Vera: нет строки или пустая тема — стоп; готовый текст склад не затирает (`ZAVOD_ROW_SCRIPT_OWN_V1`) |
| Каждое Да пишет `prep_r{ROW}__01__` | Buttons читали Drive из Code node без токена и не видели уже лежащие файлы | список читает HTTP-нода `Drive list existing`, номер = max+1 (`ZAVOD_PREP_SEQ_HTTP_V1`) |
| `книга хистори` берёт не ту строку | Pick row прятал `partial`, хотя на листе строка ещё `новая` и обложки нет | для `cover_only` банк берёт первую `новая` (`ZAVOD_COVER_PICK_NEW_V1`) |
| Обложка сразу уходит в Fal | Cover gen в Code node: `this.getCredentials is not a function` | OpenRouter и загрузка превью — HTTP/Drive ноды с credential (`ZAVOD_COVER_HTTP_V1`) |
| Шорт падает сразу после захвата, строка остаётся `в работе` | Telegram `TG: захват Vera` оборвал соединение и остановил весь прогон | нода повторяет отправку и при ошибке идёт дальше (`ZAVOD_TG_CLAIM_CONTINUE_V1`); строку без ролика вернуть в `новая` |
| Тест Vera сразу собрал ролик без обложки | раньше кнопка стартовала Short | теперь Тест Vera = обложка; ролик — `ролик вера` (`ZAVOD_VERA_COVER_ON_LAUNCH_V1`) |
| После Да на обложку нет кадров | раньше хистори жали отдельно | после Да Buttons сам стартует банк хистори (`ZAVOD_VERA_CHAIN_HIST_V1`) |
| Ролик короткий, текст обрывается на оговорке | «Исследование» звало OpenRouter из Code node, получало 401 и озвучивало запасные обрывки темы | запрос идёт через HTTP-ноду с ключом OpenRouter Header; 401 или пустой ответ останавливает сборку (`ZAVOD_RESEARCH_AUTH_STOP_V1`) |
| Сборка встала на «модель не вернула утверждения», ключ при этом ответил 200 | `max_tokens` 1200 целиком ушёл в рассуждение модели, `content` пустой, `finish_reason` = `length` | в «OpenRouter Запрос» лимит 8000 и `reasoning.effort` = `low`; пустой ответ по-прежнему останавливает сборку (`ZAVOD_RESEARCH_TOKEN_BUDGET_V1`) |

Английский тост Cursor «Couldn't resubmit… images…» — **не** n8n, протухшие вложения чата.
