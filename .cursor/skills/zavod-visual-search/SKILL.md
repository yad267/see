---
name: zavod-visual-search
description: >-
  Грамотный поиск картинок/видеоряда для всех шортов и лонгов завода: запросы
  и баны должны означать то же, что слова/фразы в сценарии, без ложных друзей
  (Atlantis→отель Dubai и т.п.). Use when editing Asset Resolve, Сцены из
  сценария, Pexels/stock queries, верификатор, Клипы после Drive, промпты мозга,
  J2V layout, History/Odds/Правда/Отношения/EN short or long, or when user
  mentions картинки, видеоряд, b-roll, поиск фото, визуал шорта/лонга.
---

# Завод — поиск картинок = смысл сценария

## Жёсткий принцип (все шорты и все лонги)

Нужно не точечно чинить один кейс (типа «Атлантида»), а **весь контур поиска**:

- слова и фразы из сценария / темы / хука → запросы к стокам;
- запрос должен означать **то же**, что эти слова в контексте ролика;
- картинка обязана соответствовать **сюжету сцены**, не омониму и не бренду.

Охват: **все** short и long завода (History/Odds, Правда, Отношения, EN Installers, EOS-уроки с видеорядом — всё, где есть stock/Pexels/Asset Resolve/сцены).

Правка «только в одном сценарии / одном if (topic===…)» — **недостаточна**, если общий промпт/пайплайн всё ещё может выдать голый омоним.

## Что править вместе (чеклист)

При любой правке визуала проходить цепочку, не один узел:

1. **Промпт мозга / сценарист** — якоря сюжета явные (имена, место, эпоха, объект).
2. **Сцены из сценария** — `query` / `must` / `ban` / topic pack; не оставлять голое одно слово-омоним.
3. **Asset Resolve** (и аналоги) — scoring + hard ban ложных друзей; EN-запросы по смыслу.
4. **Клипы после Drive** — ban по `origin_title`.
5. **Верификатор картинок** — GLOBAL_BAN / plot anchors.
6. **Long и Short** — одна логика смысла; long не оставлять «дырявым».

Без явного «да» Димы — live n8n не ломать; патч готовить в ноды/JSON по правилам завода.

## Правило запроса

| Плохо | Хорошо |
|---|---|
| `atlantis` | `Atlantis Plato Critias ancient map sunken island documentary` |
| `damascus` | `Damascus steel wootz blade pattern close up` |
| `bessemer` | `Bessemer converter furnace steel process historical` |
| одно слово-бренд/топоним | объект + эпоха + тип кадра (map / ruins / painting / artifact) |

Минимум для спорного термина: **3+ смысловых токена** (сущность + контекст сценария + тип визуала).

## Ложные друзья (обязательный ban / −score)

Типовые провалы стоков — резать в ban/score/верификаторе **системно**, не разово:

| Слово в сценарии | НЕ брать | Брать |
|---|---|---|
| Атлантида / Atlantis | Dubai hotel, Atlantis The Palm, Jumeirah, UAE resort | Plato, Critias, ancient map, sunken ruins |
| Damascus | skyline города, панорама | damascus **steel**, wootz, blade |
| Bessemer | город/улица | converter, furnace, steel process |
| Han | K-pop / idol / selfie | Han dynasty sword / jian |
| Pyramid / Giza | случайный «egypt tourism» без темы | Great Pyramid / Giza / period match |
| Map | email-map GIF, modern UI map без сюжета | historical cartography / atlas / parchment |

Новый ложный друг из продакшена → добавить в **общий** ban/lexicon short+long, не только в один topic-if.

## Дедуп тем (рядом с визуалом)

Повтор одной сущности подряд (Атлантида×2) — тоже заводской баг:

- entity cooldown на **таблицу и FALLBACKS**;
- Mark Done пишет `recentOddsEntities` / аналоги;
- дубли в списках FALLBACKS недопустимы.

## Definition of done

- [ ] Short **и** Long (если у канала есть оба) получили ту же смысловую логику
- [ ] Запрос не сводится к голому омониму
- [ ] Ban/score режет известные ложные друзья
- [ ] Верификатор не пропускает явный off-topic `origin_title`
- [ ] Промпт/сцены/resolve согласованы, а не «починили только Asset Resolve»

## См. также

- Примеры и маркеры патчей: [false-friends.md](false-friends.md)
- Odds Atlantis hotel: `see/notes/2026-12-06-odds-atlantis-dedup-hotel-ban.md`
