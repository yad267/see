# ID и якоря History

## Workflows (live n8n `n8n.yad26ai.uk`)

| Имя UI | ID | Роль |
|---|---|---|
| **03 - History Short** | `t3ZzwZgiyYcF5SCh` | шорт History / Odds |
| **TEST Vera** (History Short тест) | `aVcB5dj3bsuuOOSJ` | тест-шорт; склад `history short VERA`; кадры только из банка |
| **Vera Images Bank** | `N9NF3WPo2FCmDTSE` | отдельный поиск картинок |
| **Vera Bank Buttons** | `ByxhVfEIEHmfphnK` | Да/Нет → Drive `Хистори media` |
| **05 - History Long** | `qqKll9yYAQ6kY6i2` | long History |
| Коля 07 (роутер) | `Q002rt3gtKj0Th2h` | бот; `lvt:odds` → long |
| zzz-TMP-seed-short-history-200 | `xtSzlt7xyHy4fB1c` | разовый сидер тем (выкл.) |
| zzz-TMP-dedupe-short-history-seed | `fDBRSmicNfzcSy3r` | разовый дедуп (выкл.) |
| zzz-TMP-verify-short-history-counts | `PKjzQQvlaUcvWcfh` | разовая проверка (выкл.) |

## Google Sheets — Second_Brain_PRO

| Что | Значение |
|---|---|
| Spreadsheet | `1SEwFoB90DK0EuAfVKAnihazk5732GWMg7EzO58pRxps` |
| Лист склада шортов | **history short** (gid `1929431735`) LIVE |
| Лист TEST Vera | **history short VERA** (gid `1241390441`) |
| Таймлайн TEST Vera | **Таймлайн VERA** (gid `156025356`) |
| Эталон правил шорта | **not force short rules** (gid `833486047`) |
| Словарь непроверенного | **not force short dict** (gid `1972595926`) |
| Кэш EN-запросов | **Кэш переводов** |
| Config завода | **Завод Config** |
| Credential Sheets | `AKTC3anfDqVEHBle` (googleApi SA) |
| Credential Drive | `MwSA5XW6CAzwDOLT` |

> Один gid у Short History / старый «Radar History» — писать FAIL/статусы в **Short History**, не в Radar.

## Drive (готовые ролики)

| Папка | ID (ориентир) |
|---|---|
| **shorts history** (готовые шорты LIVE + Vera) | `1-p9XflZwHzuRJv7V37idRDYMJuS-1Z5c` |
| **Хистори media** (одобренные кадры банка, `prep_r{ROW}__*`) | `1Jougu0d4kudE6ubXO-GVUqhJ0Cu0GSmB` (на Drive 2026-12-20 имя папки: `ODD history`) |
| **Хистори ОБЛОЖКА** (первый кадр шорта, `prep_r{ROW}__00__cover`) | `1BUaAs9D82T0mpFRgdZVnCf5w5GdjsJoq` |
| **правда** готовые (шорт + long upload) | `1g0BcPdUhCv5mIffUqqVqeJ4dHZYR389H` |
| шорт правда (старая, не использовать) | `16irkI6ngh6-6oFCryohgBXebz74eOo43` |
| шорт отношения | `1eC6oO1at_ZeGZupbqtBOFX9BT39hG5QQ` |

## Маркеры кода (live)

| Маркер | Смысл |
|---|---|
| `ZAVOD_HISTORY_ENTITY_LEXICON_V2` | именные места/события/люди → EN query |
| `ODDS_MAIN_FRAMES_V1` | 2–3 главных кадра из сценария |
| `ODDS_TARTARIA_MAP_NAMED_V2` | Тартария = Delisle/Homann/… |
| `ODDS_CACHE_SEED_V1` | RU из сценария → Кэш переводов |
| `ODDS_VISUAL_LLM_PLAN_V1` | OpenRouter Gemini/DeepSeek план кадров |
| `ODDS_BRAIN_VISUAL_USE_V1` | visual_* из мозга → subjects |
| `ODDS_LONG_OR_CACHE_V1` | Long + OpenRouter/cache |
| `ZAVOD_BRAIN_PARSE_V2` | разбор JSON мозга |
| `ZAVOD_NO_AUTO_RENDER_V1` | запрет автозапуска рендера |
| `ZAVOD_IMG_AUTO_SCRIPT_V1` | Bank: нет сценария → сам пишет RU в склад и ищет кадры |
| `ZAVOD_BOOK_COVER_HOOK_V1` | Первый кадр шорта = обложка книги; хук сверху, не внутри генерации |
| `ZAVOD_PREP_SEQ_HTTP_V1` | Да нумерует кадр max+1; список Drive читает HTTP-нода Buttons |
| `ZAVOD_COVER_PICK_NEW_V1` | `книга хистори` берёт первую `новая`, не перескакивает `partial` |
| `ZAVOD_COVER_HTTP_V1` | Обложка: OpenRouter и Drive через ноды с credential |
| `ZAVOD_KEEP_BANK_EN_V1` | Повторный банк не обнуляет уже готовый английский текст |
| `ZAVOD_COVER_TITLE_V1` | В Telegram у обложки понятное русское название и что на картинке |
| `ZAVOD_HS_ROW_PICK_V1` | В боте номер строки или ОК запускает History short / TEST Vera |
| `ZAVOD_VERA_WEBHOOK_ROW_V1` | TEST Vera: номер из тела Webhook шорт попадает в only_row ноды Есть новая? |
| `ZAVOD_COVER_FIRST_V1` | TEST Vera: обложка книги всегда первый кадр ролика |
| `ZAVOD_TG_CLAIM_CONTINUE_V1` | Сбой Telegram после захвата не останавливает TEST Vera |
| `ZAVOD_VERA_COVER_ON_LAUNCH_V1` | Тест Vera → обложка строки; ролик — «ролик вера» |
| `ZAVOD_VERA_CHAIN_HIST_V1` | После Да на обложку сразу поиск кадров хистори |
| `ZAVOD_VERA_COVER_MORE_V1` | На обложке Да / Нет / ЕЩЁ; ЕЩЁ делает следующую картинку той же строки |
| `ZAVOD_VERA_FRAMES_MORE_V1` | После фото кадров итог уходит последним, под ним ЕЩЁ — ещё кадры той же строки |
| `ZAVOD_VERA_IMG_HIST_PATH_V1` | Кадры: Картинка → хистори; книга хистори только обложка |
| `ZAVOD_VERA_COVER_FIRST_SERVER_V1` | «Запусти N» стартует обложку; вебхук сборки не вход |
| `ZAVOD_VERA_OK_SKIP_READY_V1` | Окей под кадрами собирает шорт; готовые обложку, кадры, сценарий и материал не переделывать |
| `ZAVOD_SCRIPT_CORE_FOUR_V1` | Следующие ролики: одно ядро, четыре фразы, кадр только к своей фразе |
| `ZAVOD_ROW_SCRIPT_OWN_V1` | TEST Vera: тема, хук и сценарий только своей строки; пустая тема — стоп; готовый текст склад не затирает |
| `ZAVOD_VERA_NO_FINISH_COL_V1` | На `history short VERA` колонки `сценарий финиш` нет; сценарий живёт в `сценарий русский` |
| `ZAVOD_VERA_ACTION_LOG_V1` | Журнал действий листа Веры: Telegram, запись статуса, правка вне ворка |
| `ZAVOD_VERA_ALL_FRAMES_V1` | TEST Vera: в ролик идут обложка и все одобренные кадры строки, таймлайн делит время между ними |
| `ZAVOD_VERA_KEYBOARD_OK_V1` | После Да на кадрах ОК на нижней клавиатуре собирает ролик этой строки |
| `ZAVOD_VERA_SKIP_READY_MEDIA_V1` | Если обложка и кадры строки уже в Drive, Тест Vera пропускает их и собирает шорт |
| `ZAVOD_VERA_OK_REOPEN_BUSY_V1` | ОК при готовых материалах возвращает «в работе» в «новая» и собирает шорт |
| `ZAVOD_VERA_ROW_NUMBER_REOPEN_V1` | Число строки при готовых материалах и статусе не «новая» ставит «новая» и запускает шорт |
