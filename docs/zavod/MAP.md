# Карта завода

Живой контур: `https://n8n.yad26ai.uk`.  
Таблица: Second_Brain_PRO `1SEwFoB90DK0EuAfVKAnihazk5732GWMg7EzO58pRxps`.

Если имя или id на полке расходится с живым n8n — сначала живой n8n, потом поправить эту карту.

Старая карта от 2026-09-12 лежит в  
`~/Downloads/СИСТЕМА КОЛИ — ФИНАЛ (импорт)/!ИМПОРТ — рабочие ворки/Читай/КАРТА ЗАВОДА — для Gemini.txt`.  
Её id сверять с live. Для History брать `docs/history-zavod/ids/IDS.md`.

## Каналы

| Канал | Что делает | Куда смотреть |
|---|---|---|
| History / Odds | шорт и лонг, именные кадры | `docs/history-zavod/` |
| TEST Vera | тест History Short + отдельный банк картинок | IDS + `RULES.md` |
| Правда | мужской канал, тон Шелби | `RULES.md`, notes про Правду |
| Отношения / Спутник | отношения, границы | старая карта + live n8n |
| English on Site | уроки, слова, диалоги | `LIVE — ids.json` в папке импорта |
| Stone and Storm | EN стоик | пауза |
| Так и было | новый шорт, один реальный случай на ролик | `0.3-SLUCHAY.md`. Ворк и канал YouTube ещё не созданы |

## History — live id

| Имя | ID | Роль |
|---|---|---|
| 03 - History Short | `t3ZzwZgiyYcF5SCh` | LIVE шорт. Не трогать решением Vera |
| TEST Vera | `aVcB5dj3bsuuOOSJ` | тест-шорт, лист `history short VERA` |
| Vera Images Bank | `N9NF3WPo2FCmDTSE` | отдельный поиск картинок |
| Vera Bank Buttons | `ByxhVfEIEHmfphnK` | Да/Нет → Drive |
| 05 - History Long | `qqKll9yYAQ6kY6i2` | History Long |
| Коля 07 | `Q002rt3gtKj0Th2h` | бот-роутер |

## Правда — id из записей

В записях встречаются два id. Перед правкой сверить живое имя ворка в n8n.

| Запись | ID |
|---|---|
| `03 — Правда short` | `z3bfmOQbS3eyp1jR` |
| `0.3 правда` | `2YWtQ5zZWTmG5vN7` |

## Листы и Drive

| Что | Значение |
|---|---|
| Лист LIVE History Short | `history short`, gid `1929431735` |
| Лист TEST Vera | `history short VERA`, gid `1241390441` |
| Drive `Хистори media` | `1Jougu0d4kudE6ubXO-GVUqhJ0Cu0GSmB` |
| Drive `shorts history` | `1-p9XflZwHzuRJv7V37idRDYMJuS-1Z5c` |
| Drive готовые Правда | `1g0BcPdUhCv5mIffUqqVqeJ4dHZYR389H` |
| Drive шорт Отношения | `1eC6oO1at_ZeGZupbqtBOFX9BT39hG5QQ` |
| Drive `Контент-завод` | `1eFPuhUwGyu5qh5VQ2GrVe8jvPjEhtg-E` |
| Drive шаблоны workflow | `1T79XLz46Guu9HEB-Fl3dcjgP9-LF_xAq` |

Папки банка картинок: `Хистори media`, `Правда media`, `Отношения media`.

## Цепочка History сейчас

Банк пишет сценарий, EN и триггеры.  
В меню **Картинка**: `книга хистори` — первый кадр, `хистори` — поиск кадров (`BOOK-COVER-HOOK.md`).  
Дима жмёт Да — файлы `prep_r{ROW}__*` ложатся в `Хистори media`. Номер следующего кадра = уже лежащий max + 1. Обложка: `prep_r{ROW}__00__cover`.  
`книга хистори` берёт первую строку `новая`, даже если поиск кадров этой темы уже был. Под обложкой нужно понятное русское название и что на картинке (`ZAVOD_COVER_TITLE_V1`); живая подпись банка ещё старая.  
TEST Vera Short сам сток не ищет. В ролик идут обложка `00` и все одобренные кадры строки `01`, `02`… Лист **Таймлайн VERA** делит время голоса между этими картинками. Маркер `ZAVOD_VERA_ALL_FRAMES_V1`.  
Шорты → `хистори` и `Тест Vera`: сначала номер строки или **ОК** на следующую `новая` (`ZAVOD_HS_ROW_PICK_V1`). После **Да** на кадрах **ОК** на нижней клавиатуре собирает ролик этой строки (`ZAVOD_VERA_KEYBOARD_OK_V1`). Если обложка и кадры уже в Drive, повторный Тест Vera пропускает их и собирает шорт (`ZAVOD_VERA_SKIP_READY_MEDIA_V1`).
