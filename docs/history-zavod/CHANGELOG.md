# Changelog History-канон

## 2026-12-21
- **Дима: обложка строки 10 нравится, ничего с ней не делать, держать в памяти.** Сам запустил книгу. Строка 10, Лемурия и континент Му, источник fal. Картинку оставить. Не жала Да, не перегенерировала, ролик не собирала, не оживляла. В памяти: он боится, что для этого ролика нужно сразу генерировать все картинки, и хотел бы ролик оживить. Канон: `visual/BOOK-COVER-HOOK.md`.
- **Дима: в боте самому выбирать строку шорта.** Шорты → `хистори` и `Тест Vera` сначала показывают клавиатуру. Номер строки запускает эту строку, если она `новая`. **ОК** запускает следующую `новая`. `хистори` — лист `history short`. `Тест Vera` — лист `history short VERA`. Шорт сама не запускала. Маркер `ZAVOD_HS_ROW_PICK_V1`.
- **Дима: картинку строки 8 не трогать. Сделать ролик, если ещё не сделан. Приступать к строке 16.** Обложку `prep_r8__00__cover.jpg` не меняла. TEST Vera `83583` в 14:11 Dublin собрала строку 8 «ТИБЕТ: ЗАЧЕМ СПЕЦСЛУЖБАМ ШАМБАЛА?»: статус `готово`, видео https://drive.google.com/file/d/1qT9C-5QjK5fBM3hAaQCZgbAgo83AxkTn/view. Следующий шорт не запускала. Строка 16 «ЗОЛОТО КОЛЧАКА ПРОПАЛО ДОРОГОЙ» стоит `новая`, сценарий, EN и триггеры есть, ролика нет, обложки и кадров `prep_r16__` на Drive нет. Банк строки 16 не запускала. LIVE History не трогала.
- **Дима: название обложки присылать понятно. «Запускай шорт».** Под сгенерированной картинкой нужно видеть, что на ней. Канон: `visual/BOOK-COVER-HOOK.md`, маркер `ZAVOD_COVER_TITLE_V1`. Имя файла Drive не менять. Живой банк не поправила и шорт не запустила: чат завода (Грави) ответил, что квота исчерпана. Строка 8 листа `history short VERA` стоит `новая`, обложка `prep_r8__00__cover.jpg` и кадры `01`…`08` на месте, ролика нет. LIVE History не трогала.
- **Дима: довести цепочку Vera с первого шага.** `книга хистори` больше не перескакивает первую `новая`, если поиск кадров уже был `partial`. Обложку генерируют HTTP-ноды с credential OpenRouter и Drive; Code node больше не зовёт `this.getCredentials`. Повторный банк не обнуляет уже готовый английский текст. Да кладёт следующий кадр как max+1: список Drive читает HTTP-нода `Drive list existing`. Кадры строки 8 переименованы `01`…`08`, файлы не удаляла. Обложки `prep_r8__00__cover` нет. Банк, обложку и ролик не запускала. LIVE History не трогала. Маркеры `ZAVOD_PREP_SEQ_HTTP_V1`, `ZAVOD_COVER_PICK_NEW_V1`, `ZAVOD_COVER_HTTP_V1`, `ZAVOD_KEEP_BANK_EN_V1`.
- **Дима: сценарий без ролика остаётся `новая`.** В TEST Vera после записи сценария статус больше не `сценарий готов`, а `новая`. Если русский сценарий, английский сценарий и триггеры картинки уже в листе, повторный прогон эти колонки не пишет. Строки 8, 10–14 и 16 вернула в `новая`: текст на месте, ролика нет. Строку 17 не трогала: английского текста и триггеров нет. Ролик не запускала. LIVE History не трогала. Маркеры `ZAVOD_SCRIPT_READY_STAYS_NEW_V1`, `ZAVOD_KEEP_READY_TEXT_COLS_V1`.
- **Дима: «запускай».** TEST Vera `83371` в 05:26 Dublin собрала строку 15: сценарий сохранён, обложка и кадры банка прочитаны, ролик на Drive, лист `history short VERA` строка 15 = `готово`. Следующий шорт не запускала. LIVE History не трогала.

## 2026-12-20
- **Дима: «запускай».** TEST Vera `83260` в 23:46 Dublin взяла строку 15, готовый сценарий не переписала, EN и триггеры оставила. Упала на `Asset Resolve`: Code node сходила в Drive без токена, Google ответил 403, ошибка проглотилась, в отчёте «кадров 0», хотя `prep_r15__00__cover` и кадры `01`…`06` на месте. Список теперь читают HTTP-ноды с credential Drive (`ZAVOD_DRIVE_HTTP_LIST_V1`). Строку 15 вернула в `новая`, замок сняла. Повторно не запускала. LIVE History не трогала. Gemini успел сходить за заголовком и корректором; ElevenLabs и J2V не вызывались.
- **Дима: «почини все так чтобы 15 получился».** TEST Vera больше не пропускает строку со статусом `новая` из‑за замка `claimedRows`. Замок и `shortBusy` сняты: прошлый прогон падал на `Asset Resolve` и до ноды снятия замка не доходил. Строка 15 снова `новая`, сценарий, EN, триггеры, обложка и кадры на месте. Ролик не запускала. Маркер `ZAVOD_NEW_ROW_NOT_BLOCKED_BY_CLAIM_V1`.
- **Дима: «сделай мне этот ролик».** Строку 15 вернула в `новая` и запустила TEST Vera `83255`. Прогон взял строку 17: замок `claimedRows` на строке 15 ещё держался после сбоя `83250`. Ролик 15 не собран. Строка 17 получила новый сценарий и статус `сценарий готов`. Замки сняла. Повторно не запускала.
- **Дима: «15 строку запусти».** TEST Vera `83250` взяла строку 15 и оставила готовый сценарий, хук, EN и триггеры. Упала на `Asset Resolve`: Drive отвечает 400 на `trashed=false`, нода глотала ошибку и писала «кадров 0», хотя `prep_r15__00__cover` и кадры `01`…`06` на месте. В TEST Vera фильтр исправлен на `trashed = false` (`ZAVOD_DRIVE_TRASHED_SPACE_V1`). Строка 15 после сбоя в статусе `сценарий готов`. Повторно не запускала. LIVE History не трогала.
- **Дима: «почини уже это».** TEST Vera больше не переписывает готовый `сценарий русский`. Telegram после захвата больше не сбрасывает этот признак. Пустые `английский сценарий` и `триггер картинки` шорт дописывает и не затирает. Строке 15 вернула текст, хук, EN и триггеры, которые стёр прогон `83203`. На строках 2–16, где был русский сценарий, EN и триггеры дописаны. Папка кадров читается по id `1Jougu0d4kudE6ubXO-GVUqhJ0Cu0GSmB`: на Drive она сейчас называется `ODD history`, папки с именем `Хистори media` нет. LIVE History не трогала. Рендер не запускала. Маркер `ZAVOD_KEEP_SHEET_SCRIPT_V1`.
- **Дима:** первый кадр шорта = обложка книги с хуком. Картинка генерируется без букв, хук сверху жёлтый с чёрной обводкой. Старт на TEST Vera / банк «Картинка». LIVE History не трогать. Канон: `visual/BOOK-COVER-HOOK.md`. Маркер `ZAVOD_BOOK_COVER_HOOK_V1`. Рендер не запускала.
- Паста для банка и кнопок: `notes/2026-12-20-book-cover-paste/`. На 2026-12-20 у OpenRouter нет free image-модели — паста сначала пробует free, потом fal Flux.
- **Дима: «нужен результат, делай».** Грави вставила пасту в live `Vera Images Bank` и `Vera Bank Buttons`. Банк и шорт не запускала. Бэкап: `/root/n8n-backups/cover-hook-20261220/`.
- **Дима:** в то же меню **Картинка** добавить `обложка хистори`. Поиск и обложка разведены: `хистори` только ищет кадры, `обложка хистори` только генерирует первый кадр (`cover_only`). Банк и ролик не запускала. Канон: `visual/BOOK-COVER-HOOK.md`.
- **Дима:** кадры строки 15 переименованы по порядку сценария: `prep_r15__00__cover`, затем `01`…`06`. Royal Oak Schoolhouse убран из набора строки, файл оставлен как `offtopic_r15__…`. TEST Vera `Asset Resolve` кладёт кадры по номеру NN в порядке сцен (`ZAVOD_PREP_TIMELINE_V1`). LIVE History не трогала. Рендер не запускала.
- Прогон TEST Vera `83203` (22:15 Dublin) упал на `Asset Resolve`: в патче таймлайна пропали кавычки. Синтаксис починила. Строку 15 вернула в статус `новая`. Ролик сама не перезапускала.
- **Дима:** номера кадров `prep_r{ROW}__NN__` больше не залипают на `01`. Банк не шлёт чужое место: Royal Oak на Vancouver Island не считается островом Оук. Рендер не запускала.
- **Дима:** слово «обложка» мешает старому меню длинных, кнопка теперь `книга хистори`. Обложки шорта класть в Drive `Контент-завод / Хистори ОБЛОЖКА` (`1BUaAs9D82T0mpFRgdZVnCf5w5GdjsJoq`). TEST Vera Short берёт первый кадр оттуда. Банк и ролик не запускала.

## 2026-12-19
- **Дима:** Марина и Claude читают одну полку завода `docs/zavod/`. History остаётся в `docs/history-zavod/`. Рендер не запускала.
- **Дима:** в TEST Vera шорт поиск картинок выключить — кадры ищутся отдельно банком. Шорт берёт только `prep_r{ROW}__*` из `Хистори media`. Цепочка: банк пишет сценарий+EN+триггеры → Да кладёт файлы в Drive → шорт не затирает EN/триггеры и не ищет сток. LIVE History не трогать. Маркер `ZAVOD_VERA_SHORT_PREP_ONLY_V1`. Рендер не запускала.
- Vera Images Bank: если у строки «новая» нет сценария — банк **сам** пишет RU (`хук` + `сценарий русский`) в склад и идёт дальше за картинками. Сообщение «ещё нет сценария, нажмите Картинка снова» убрано (`ZAVOD_IMG_AUTO_SCRIPT_V1`). Статус строки не меняется. Рендер не запускала.

## 2026-12-18
- Vera Images Bank (`N9NF3WPo2FCmDTSE`): накат пасты Димы — **без** Webhook; `TG Plan` `executeOnce`; Vision-цепочка на месте; timeout 1200. Снимок: `notes/vera-bank-backup-2026-12-18/Vera_Images_Bank_LIVE_after_paste_apply.json` (Europe/Dublin ~22:29).
- Правда готовые → Drive `1g0BcPdUhCv5mIffUqqVqeJ4dHZYR389H` (Short Upload + Long Upload Video). Старая `16irkI6ngh6…` не использовать.
- Правда + Отношения Short: хук — жёлтый текст + **чёрный** контур (`ikonOutline` реально уважает `black`; раньше всегда жёлтый/белый).
- Отношения Upload Short → Drive `1eC6oO1at_ZeGZupbqtBOFX9BT39hG5QQ`.
- TEST Vera Сцены: false-friends — `Хрустальные`≠steel (`ZAVOD_STEEL_WORD_BOUND_V1`), `Северной`≠Ной (`ZAVOD_NOAH_WORD_BOUND_V1`). LIVE History не трогала.
- TEST Vera старт в TG: ворк + листы в Коле; после захвата склада — строка/тема (`TG: захват Vera`).
- Vera Bank: спам TG «Gemini готов» ×N запросов — у `TG Plan` включён `executeOnce` (одно сообщение за прогон).
- Vera Bank v2: **Gemini Vision** (+ Thumb/pack/apply) в существующий Bank; Buttons обновлены; webhook/Ping/snippets **не** импорт. TEST Vera: паста **Текст для TTS** `ZAVOD_TTS_YEARS_FIX_V1`. В лист `vera images bank` нужны колонки `vision_score` + `vision_note` (autoMap).
- Vera Bank/Buttons накат (существующие ворки, **без** новых): `When Called` → `passthrough`; паузы/ретраи Sheets; EN через `Gemini EN` HTTP; TG старт/план/итог; Buttons — без повторного Drive на второе «Да»; Коля `6I Старт VB Buttons` → `waitForSubWorkflow: false`. Webhook и Vera Ping **не** импортировали. Бэкапы: `notes/vera-bank-backup-2026-12-18/`.
- **Дима:** Google CSE **не делаем** — API закрыт для новых; старые только до 2027-01-01. Парсить Google Images как браузер — нельзя. Левые кадры = фильтр банка по сценарию (правит Дима), не «нет картинок в Google». Канон: `API-KEYS-REGISTER.md`, `README-asset-prep.md` (`ZAVOD_NO_GOOGLE_CSE_V1`).
- TEST Vera (`aVcB5dj3bsuuOOSJ`): хук/кредит — **жёлтый текст + чёрный контур** как LIVE History (`ODDS_HOOK_YELLOW_BLACK_OUTLINE_V1`).
- Vera Asset Resolve: **не читает** ODD history на prep (`ZAVOD_HIST_MEDIA_READ_ONLY_V1`); soft-bypass junk убран → hard FAIL без своих кадров.
- Клипы: guard по теме (`ZAVOD_CLIP_TEMA_GUARD_V1`).
- Готовые шорты Vera → Drive **`shorts history`** (`1-p9XflZwHzuRJv7V37idRDYMJuS-1Z5c`), лист **`history short VERA`**.

## 2026-12-17
- Vera доделка: только **`Хистори media`** (без ODD); банк — строгий EN + prefer без перевода (`ZAVOD_HIST_MEDIA_ONLY_V1`, `ZAVOD_IMG_STRICT_EN_V1`, `ZAVOD_IMG_NEED_EN_V1`).
- **Да** в банке хистори → Drive `Хистори media` (`prep_r…`); TEST Vera читает папку (`ZAVOD_IMG_YES_DRIVE_V1`, `ZAVOD_HIST_MEDIA_FOLDER_V1`).
- Drive для банка «Картинка»: **`Хистори media`** / **`Правда media`** / **`Отношения media`** (ориг. имя файла). См. `visual/CHANNEL-MEDIA-POLICY.md`.
- Vera Images Bank: кнопка **Картинка** → подменю каналов; **ЕЩЁ** с каналом; orig title в caption/`fileName`; дедуп (`ZAVOD_IMG_BANK_NEXT_V1`, `ZAVOD_IMG_DEDUP_V2`).

## 2026-12-15
- TEST Vera Asset Resolve: поиск картинок **сначала по `триггер картинки`** (`ZAVOD_HS_TRIGGER_SEARCH_V1`) → qlist / subjects / kwQ.
- TEST Vera → лист **`history short VERA`** (клон `history short`, gid `1241390441`); LIVE остаётся на `history short`.
- Vera: после сценария — EN-перевод (OpenRouter) в колонки `английский сценарий` + `триггер картинки`; поиск картинок предпочитает EN/триггеры (`ZAVOD_HS_EN_TRANSLATE_V1`, `ZAVOD_HS_EN_FROM_SHEET_V1`).

## 2026-12-06 (Europe/Dublin)

- Кнопка TG **Очередь** → монитор 16 (YT+TikTok покрытие); см. `ops/CHANNEL-QUEUE-BTN.md`.
- Канон-папка `docs/history-zavod/` + rule `zavod-history-canon` + canvas-схема.
- Визуал: lexicon V2, LLM plan, cache seed, tartaria named — Short **и** Long.
- Склад: +200 уникальных тем в Short History; дубли сида → `дубль-seed`.
- Запрет авторендера зафиксирован после 4× Тартария.
- Починен Верификатор (`try` внутри Object.assign) на exec 74814.
- Сидер/дедуп/verify `zzz-TMP-*` — разовые; **удалены** 2026-12-06 по ОК Димы (темы уже в Short History).
- `#74838` крестоносцы 1099: query `battle density`/`battlefield` → Pexels Almansa + Wikimedia **Battlefield Farm**. Маркер `ZAVOD_BATTLEFIELD_FARM_BAN_V1` в Short+Long (Сцены/AR/Клипы/Верификатор). Рендер не запускала.
- Политика канала (опрос Димы): `visual/CHANNEL-MEDIA-POLICY.md` + `visual/API-KEYS-REGISTER.md`. `entity_strict`, prefetch+FAIL, library-теги, Pexels ban, `hold-media`, approve=Дима, firstShip=`spec_only`. Медиа = Asset Resolve Short/Long, не отдельный ворк.
