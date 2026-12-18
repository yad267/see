# Odds History — Asset Prep

Ворк в live n8n: **`Odds History — Asset Prep (лист→Drive)`** (`tdH7BPiSOZnhSZyl`).

## Что делает

1. Читает лист **Short History** (Second_Brain_PRO).
2. Берёт темы со статусами: `новая`, `в работе`, `сценарий готов`, FAIL (до **20 тем** за запуск).
3. Строит EN-запросы по теме (лексикон + generic).
4. Ищет картинки: **Wikimedia Commons**, Openverse, Wikipedia, Library of Congress.
5. ~~Google CSE~~ — **не использовать** (API закрыт для новых; старые ключи до ~2027-01-01).
6. Скачивает и заливает в Drive папку **ODD history** как:
   `prep_r{ROW}__01__slug.jpg` … (до 8 на тему), публичный read.
7. Short **Asset Resolve** (`ZAVOD_PREP_DRIVE_V1`) подхватывает `prep_r{ROW}__*` и ставит их первыми.

## Запуск

Только через чат завода (Manual Trigger). Не дергать webhook/API execute.

Повтор той же строки — не раньше недели (staticData ворка).

## Google Images

Парсить Google Images как браузер — нельзя. **Google Custom Search / CSE не заводим:** API закрыт для новых клиентов; у старых — только до **1 января 2027**. Путь для History — Commons / Openverse / Wiki / LOC (+ банк Vera с фильтром по сценарию).
