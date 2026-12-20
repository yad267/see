# Схема Short + Long (дерево)

## Одно дерево завода History

```
History
├── Склад тем ────────────────── Second_Brain_PRO / Short History
│     статусы: новая → в работе → готово | FAIL | дубль-seed | …
├── Short (03) ───────────────── t3ZzwZgiyYcF5SCh
│     Мозг → Сцены → Asset Resolve → Клипы → Verify → J2V → Drive → TG
└── Long (05) ────────────────── qqKll9yYAQ6kY6i2
      (тот же визуальный контур) → J2V long → Drive → TG
```

## Визуальный контур (общий)

```
сценарий (RU)
  → первый кадр: обложка-хук (`ZAVOD_BOOK_COVER_HOOK_V1`, сначала TEST Vera)
  → тип кадра (map/battle/artifact/…)
  → ZAVOD_HISTORY_ENTITY_LEXICON_V2 (именные якоря)
  → ODDS_MAIN_FRAMES_V1 (+ brain visual_* )
  → ODDS_CACHE_SEED_V1 → лист «Кэш переводов»
  → ODDS_VISUAL_LLM_PLAN_V1 (Gemini/DeepSeek/free via OpenRouter)
  → сток/поиск EN
  → tartariaMapGate / false-friends / Верификатор
  → клипы в ролик
```

## Mermaid (пайплайн шорта)

```mermaid
flowchart TD
  A[Short History лист] -->|статус новая| B[Есть новая + dedup]
  B --> C[Мозг сценарий]
  C --> D[Сцены + lexicon + main frames]
  D --> E[Asset Resolve: cache + LLM + search]
  E --> F[Клипы + Верификатор]
  F -->|ok| G[J2V + Drive + TG]
  F -->|fail| H[Склад FAIL Short History]
  G --> I[Статус готово]
```

## Canvas

Интерактивная схема: [History Short+Long pipeline](https://cursor.com/canvas/store-2cd63f02-0f36-4859-a876-7a936485b0f0/3efb13a5-4ca7-4c6e-b377-b6993c33482e)
