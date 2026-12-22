#!/usr/bin/env bash
# Запуск чата завода на сервере.
# Сначала agy (Gemini / Antigravity). Если квота или 429 — DeepSeek.
# Структура воркфлоу TEST Vera этим скриптом не меняется.
set -uo pipefail

CHANNEL="${1:-}"
TIMEOUT="${2:-900s}"
SKIP="${3:-}"
B64="${4:-}"

if [[ -z "$CHANNEL" || -z "$B64" ]]; then
  echo "factory-agy-dispatch: нужны channel и prompt" >&2
  exit 2
fi

export PATH="/root/.local/bin:$PATH"
PROMPT="$(printf '%s' "$B64" | base64 -d)"

set +e
if [[ -n "$SKIP" ]]; then
  OUT="$(agy -r "$CHANNEL" -p "$PROMPT" --print-timeout "$TIMEOUT" --output-format text "$SKIP" 2>&1)"
else
  OUT="$(agy -r "$CHANNEL" -p "$PROMPT" --print-timeout "$TIMEOUT" --output-format text 2>&1)"
fi
CODE=$?
set -e

if printf '%s' "$OUT" | grep -Eqi 'Individual quota reached|RESOURCE_EXHAUSTED|quota reached|error_code.: ?429|"code": ?429'; then
  printf '%s\n' "$OUT" >&2
  printf '%s' "$PROMPT" | python3 /root/n8n-cursor-bridge/factory-deepseek-fallback.py
  exit $?
fi

printf '%s\n' "$OUT"
exit "$CODE"
