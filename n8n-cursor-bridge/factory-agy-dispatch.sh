#!/usr/bin/env bash
# Запуск чата завода на сервере.
# Antigravity основной. Если квота или 429:
#   текст без инструментов → DeepSeek
#   правка n8n, запуск, файлы, Sheets, Drive → Вера
# Если DeepSeek не ответил, текстовая задача тоже уходит Вере.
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

needs_tools() {
  printf '%s' "$1" | grep -Eqi \
    'n8n|воркфлоу|workflow|ворк |нод|запуск|запусти|рендер|прогон|sheet|таблиц|drive|диск|файл|патч|publish|execution|mcp|telegram|строк|облож|картин|исследован|банк|openrouter|credential|webhook|retry|почин|правк|залей|заливай'
}

run_vera() {
  printf '%s' "$PROMPT" | bash /root/n8n-cursor-bridge/factory-vera-fallback.sh
}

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
  if needs_tools "$PROMPT"; then
    run_vera
    exit $?
  fi
  set +e
  DS_OUT="$(printf '%s' "$PROMPT" | python3 /root/n8n-cursor-bridge/factory-deepseek-fallback.py 2>&1)"
  DS_CODE=$?
  set -e
  if [[ "$DS_CODE" -eq 0 && -n "${DS_OUT// }" ]]; then
    printf '%s\n' "$DS_OUT"
    exit 0
  fi
  printf '%s\n' "$DS_OUT" >&2
  run_vera
  exit $?
fi

printf '%s\n' "$OUT"
exit "$CODE"
