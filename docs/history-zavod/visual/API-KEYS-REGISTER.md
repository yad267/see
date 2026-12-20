# Регистрации и ключи — медиа исторического канала

Цель: расширить то, что уже делает **`Asset Resolve`** в History Short/Long.  
Pexels по политике канала — **не использовать** (даже если credential уже есть).

Легенда:
- ✅ уже работает без новой регистрации  
- 🔑 желательно завести ключ (лимиты / стабильность)  
- 🆕 регистрация нужна, если включаем  
- ⛔ не для History (ban)

---

## Уже в Asset Resolve (общий доступ / без ключа)

| Источник | Статус | Зачем |
|---|---|---|
| Wikimedia Commons | ✅ | миниатюры, картины, карты, фото мест |
| Wikipedia / Wikidata | ✅ | метаданные + связка сущностей |
| Met Museum Open Access | ✅ | картины / артефакты |
| Internet Archive | ✅ | сканы, карты, архив |
| Art Institute of Chicago (ARTIC) | ✅ | картины |
| Cleveland Museum OA | ✅ | картины / объекты |
| Wellcome Collection | ✅ | карты / мед.история (осторожно с false-friends) |
| V&A (`api.vam.ac.uk`) | ✅ | объекты |
| Getty Open content search | ✅ | картины (OA) |
| Polona | ✅ | польский архив |
| PastVu | ✅ | ретро-фото мест (не для средневековья) |
| DigitalNZ | ✅ (публичный search) | Oceania; ключ опционально |
| NASA Images | ✅ / 🔑 | космос/земля; для History редко; DEMO ок, свой ключ стабильнее |
| Openverse | ✅ / 🔑 | агрегатор CC; без OAuth быстро ловит 429 |

---

## Что завести тебе (приоритет)

### 1) Обязательно / сильно желательно

| # | Сервис | Зачем | Куда идти | Что прислать Марине |
|---|---|---|---|---|
| 1 | **Openverse API credentials** | Стабильный поиск CC без бана 429 | https://api.openverse.org/v1/ → Register / https://openverse.org/ | `client_id` + `client_secret` (или как выдаст) → n8n credential / Завод Config |
| 2 | **NASA API key** | Если оставляем NASA в цепочке | https://api.nasa.gov/ | `NASA_API_KEY` |
| 3 | **OpenRouter** (уже есть на заводе) | LLM-планёр запросов + позже аккуратная AI-картинка | https://openrouter.ai/ | Уже в n8n; проверить лимит/модель image |

### 2) AI «не вымысел» (только если нет оригинала)

Политика: AI разрешён, но не фантазия с нуля. Нужен провайдер с API:

| # | Вариант | Плюс | Куда | Что прислать |
|---|---|---|---|---|
| A | **OpenRouter image models** | Один биллинг с мозгом | openrouter.ai/models (image) | подтвердить модель + что ключ тот же |
| B | **fal.ai** | Flux / хорошие исторические стили | https://fal.ai/ | `FAL_KEY` |
| C | **Replicate** | Много моделей | https://replicate.com/ | `REPLICATE_API_TOKEN` |

Дима, 2026-12-20: для обложки-хука сначала **A** (OpenRouter image, free Recraft), если не вышло — **B** (fal.ai Flux). В прод LIVE этим решением не включать. Канон: `BOOK-COVER-HOOK.md`.

### 3) Опционально усилить архивы

| # | Сервис | Зачем | Куда |
|---|---|---|---|
| 4 | Europeana API | Европа, музеи | https://pro.europeana.eu/page/get-api |
| 5 | Library of Congress API / JSON | карты, гравюры США | https://libraryofcongress.github.io/data-exploration/ |
| 6 | British Museum / IIIF (если стабильный endpoint) | артефакты | уточнить при включении |
| 7 | Flickr Commons (API key) | музейные пулы | https://www.flickr.com/services/api/ |
| 8 | DigitalNZ API key | выше лимит Oceania | https://digitalnz.org/developers |

### 4) Не регистрировать для History

| Сервис | Почему |
|---|---|
| ⛔ Pexels | ban канала (`banned: pexels`) |
| ⛔ Unsplash | ban (сток «красиво не про это») |
| ⛔ Shutterstock / Adobe Stock | платный сток, не архив |
| ⛔ **Google CSE / Custom Search API** | закрыт для новых клиентов; старые ключи только до **2027-01-01**. Не предлагать, не заводить (`ZAVOD_NO_GOOGLE_CSE_V1`). Парсить Google Images как браузер — тоже нельзя. |

---

## Что уже «медиа-ворк»

Не отдельный ворк. Ноды внутри:

- Short `t3ZzwZgiyYcF5SCh` → **Asset Resolve** (+ Клипы + Верификатор)  
- Long `qqKll9yYAQ6kY6i2` → то же  

Расширение = эти ноды + (позже) prefetch → library.  
Ключи класть в n8n credentials / `Завод Config`, **не в git и не в чат длинными секретами** — только имя + «положил».

---

## Минимальный чеклист Димы

1. [ ] Openverse app/credentials  
2. [ ] NASA key (если оставляем NASA)  
3. [ ] Выбрать AI: OpenRouter image / fal / Replicate — или «AI пока выкл»  
4. [ ] (Опционально) Europeana  
5. Написать Марине: что заведено, без вставки секретов в чат  

После ключей — следующий шаг по «да»: harden Short (Pexels off + `hold-media`) или prefetch library.
