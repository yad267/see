# Паста: обложка-хук в банк и кнопки

Статус: паста вставлена в live банк и кнопки 2026-12-20. В меню **Картинка** пункт называется `книга хистори`. Обложки кладутся в Drive `Хистори ОБЛОЖКА`. `хистори` — только поиск. Банк и рендер не запускала.

Канон: `docs/history-zavod/visual/BOOK-COVER-HOOK.md`.

Сверяла со снимком банка `notes/vera-bank-backup-2026-12-18/Vera_Images_Bank_LIVE_after_auto_script.json` (updated 2026-12-19) и Buttons `Vera_Bank_Buttons_APPLIED_no_webhook.json`. Перед вставкой открыть живые ноды: если код уже другой — не затирать вслепую.

## Что появится

После EN банк делает одну новую картинку-обложку без букв.  
В TG она идёт первой, подпись «ОБЛОЖКА».  
Да кладёт файл в `Хистори media` как `prep_r{ROW}__00__cover.*`.

## Ноды банка `Vera Images Bank` (`N9NF3WPo2FCmDTSE`)

Вставить **между** `After EN write` и `No row?`.

Сейчас: `After EN write` → `No row?`  
Станет: `After EN write` → `Cover gen` → `Cover OK?`  
- да → `No row?`  
- нет → `Cover Fal` → `Cover after Fal` → `No row?`

| Нода | Тип | Файл | Credential |
|---|---|---|---|
| `Cover gen` | Code | `01-Cover-gen.js` | `OpenRouter Header` + `Google Drive account` |
| `Cover OK?` | IF | условие ниже | — |
| `Cover Fal` | HTTP Request | настройки ниже | `Fal.ai` |
| `Cover after Fal` | Code | `02-Cover-after-Fal.js` | нет |

`Cover OK?`:  
`={{ !!$json.cover_ok }}` is true

`Cover Fal`:
- Method POST
- URL `https://fal.run/fal-ai/flux/schnell`
- Auth: Generic → Header Auth → `Fal.ai`
- Body JSON: `={{ { prompt: $json.image_prompt, image_size: 'portrait_16_9', num_images: 1 } }}`
- Timeout 180000
- On Error: Continue

На `Cover gen` после вставки открыть ноду и выбрать credentials: OpenRouter + Drive. Без них генерация не пойдёт.

## Пасты в существующие ноды банка

Целиком заменить jsCode:

| Нода | Файл |
|---|---|
| `Collect` | `03-Collect.js` |
| `Vision apply` | `04-Vision-apply.js` |
| `TG Prep` | `05-TG-Prep.js` |
| `TG Header` | `06-TG-Header.js` |

## Паста в Buttons `Vera Bank Buttons` (`ByxhVfEIEHmfphnK`)

Нода `Resolve Хистори media` → файл `07-Resolve-Hist-media.js`.

## Генерация 2026-12-20

Список OpenRouter `GET /api/v1/images/models`: free image-моделей сейчас нет.  
Паста всё равно сначала пробует `recraft/recraft-v4.1-flash-v2:free`. Если отказ — `fal-ai/flux/schnell` через уже стоящий credential `Fal.ai`.

## Не делать при вставке

- Не запускать банк.
- Не запускать TEST Vera Short.
- Не трогать LIVE History.
- TEST Vera Short первым клипом `__00__cover` — отдельный шаг после этой пасты.
