#!/usr/bin/env bash
# Запуск чата завода на сервере.
# Antigravity основной. Если он не ответил — квота, 429, отказ в разрешении,
# пустой вывод или ошибка:
#   текст без инструментов → DeepSeek → OpenRouter → Вера
#   правка n8n, запуск, файлы, Sheets, Drive → Вера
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

agy_failed() {
  local text="$1"
  local code="$2"
  if [[ "$code" -ne 0 ]]; then
    return 0
  fi
  if [[ -z "${text// }" ]]; then
    return 0
  fi
  printf '%s' "$text" | grep -Eqi \
    'Individual quota reached|RESOURCE_EXHAUSTED|quota reached|error_code.: ?429|"code": ?429|no output produced|headless mode cannot prompt|auto-denied|permission check failed|user denied permission'
}

run_vera() {
  printf '%s' "$PROMPT" | bash /root/n8n-cursor-bridge/factory-vera-fallback.sh
}

run_text_model() {
  local script="$1"
  local out code err
  err="$(mktemp)"
  set +e
  out="$(printf '%s' "$PROMPT" | python3 "$script" 2>"$err")"
  code=$?
  set -e
  if [[ "$code" -eq 0 && -n "${out// }" ]]; then
    rm -f "$err"
    printf '%s\n' "$out"
    return 0
  fi
  if [[ -s "$err" ]]; then
    cat "$err" >&2
  fi
  rm -f "$err"
  return 1
}

set +e
if [[ -n "$SKIP" ]]; then
  OUT="$(agy -r "$CHANNEL" -p "$PROMPT" --print-timeout "$TIMEOUT" --output-format text "$SKIP" 2>&1)"
else
  OUT="$(agy -r "$CHANNEL" -p "$PROMPT" --print-timeout "$TIMEOUT" --output-format text 2>&1)"
fi
CODE=$?
set -e

if agy_failed "$OUT" "$CODE"; then
  printf '%s\n' "$OUT" >&2
  if needs_tools "$PROMPT"; then
    run_vera
    exit $?
  fi
  if run_text_model /root/n8n-cursor-bridge/factory-deepseek-fallback.py; then
    exit 0
  fi
  if run_text_model /root/n8n-cursor-bridge/factory-openrouter-fallback.py; then
    exit 0
  fi
  run_vera
  exit $?
fi

printf '%s\n' "$OUT"
exit "$CODE"
