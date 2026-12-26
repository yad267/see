# Как пользоваться этим каноном

## Жёстко для Марины

1. Вопрос Димы про History / Odds short|long / Тартарию / склад тем / кадры → **сначала** открой `docs/zavod/README.md`, затем `docs/history-zavod/README.md` и нужный файл из дерева. Новый чат TEST Vera сначала читает только `ТЕСТ-ВЕРА-ХИСТОРИ.md`.
2. Не ищи ответ «по всей переписке», если он уже зафиксирован здесь или в `CHANGELOG.md`.
3. Новое решение Димы по History → **в тот же день** допиши в нужный файл + строку в `CHANGELOG.md` (не оставляй только в чате).
4. Патч live n8n — только с согласия / по явной задаче; **рендер** — только после явного «да» (`ops/NO-AUTO-RENDER.md`).
5. Short и Long держать в **паритете** по визуалу (`visual/MEDIA-SEARCH.md`). Расхождение = баг канона.

## Оптимизация «Дима сказал → Марина сделала»

| Дима говорит | Куда класть результат |
|---|---|
| правило кадров / Тартария / false-friend | `visual/` + skill `zavod-visual-search` |
| закон канала / банк / ключи API | `visual/CHANNEL-MEDIA-POLICY.md`, `visual/API-KEYS-REGISTER.md` |
| склад тем / дубли / 200 тем | `warehouse/` |
| не запускай сама / монитор | `ops/` |
| новый ID ворка / папки Drive | `ids/IDS.md` |
| как течёт пайплайн | `pipeline/` + canvas |
| исследование темы до сценария | `pipeline/RESEARCH-GATE.md` |
| ядро ролика / четыре фразы / кадр к фразе | `pipeline/SCRIPT-CORE-FOUR.md` |
| эталон правил шорта / допиши | лист Second Brain `not force short rules` |
| словарь непроверенного | лист Second Brain `not force short dict` |
| строка 16, контур FFmpeg | `pipeline/FFMPEG-ROW16.md` |
| рабочий эталон TEST Vera, ещё не LIVE | `pipeline/TEST-VERA-ETALON.md` |

## Порядок чтения при задаче

1. `ids/IDS.md` — правильный воркфлоу  
2. `pipeline/SHORT.md` или `LONG.md`  
3. `visual/MEDIA-SEARCH.md` если про картинки  
4. `ops/` если про FAIL / ретрай / мониторинг  
