#!/usr/bin/env bash
# Марина → Грави на Hetzner (hetzner-n8n).
# Любой девайс Димы → этот чат / TG «завод основной:» → этот скрипт → agy на сервере.
set -euo pipefail

HOST="${GRAVITY_SSH_HOST:-178.105.54.148}"
USER="${GRAVITY_SSH_USER:-root}"
KEY="${GRAVITY_SSH_KEY:-$HOME/.ssh/id_ed25519_marina_hetzner}"
CHANNEL="${GRAVITY_CHANNEL_ID:-ef7bb206-01cb-42de-baa2-83ccbc32ac27}"
TIMEOUT="${GRAVITY_TIMEOUT:-900s}"
MODE="safe" # safe | auto
PROMPT=""

usage() {
  cat <<'EOF'
Использование:
  gravity-dispatch.sh "текст задачи для Грави"
  gravity-dispatch.sh --auto "правка LIVE: …"
  echo "текст" | gravity-dispatch.sh -

Канал по умолчанию: Marina channel: Завод основной [hetzner mirror]
  id=ef7bb206-01cb-42de-baa2-83ccbc32ac27

--auto  → agy --dangerously-skip-permissions (когда Дима явно просил делать/заливать)
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    -h|--help) usage; exit 0 ;;
    --auto) MODE="auto"; shift ;;
    --channel) CHANNEL="${2:-}"; shift 2 ;;
    --timeout) TIMEOUT="${2:-}"; shift 2 ;;
    -) PROMPT="$(cat)"; shift ;;
    *)
      if [[ -z "$PROMPT" ]]; then PROMPT="$1"; else PROMPT="$PROMPT $1"; fi
      shift
      ;;
  esac
done

if [[ -z "${PROMPT// }" ]]; then
  echo "Пустой промпт. Передай текст задачи." >&2
  usage >&2
  exit 2
fi

if [[ ! -f "$KEY" ]]; then
  echo "Нет SSH-ключа: $KEY (нужен marina-hetzner)" >&2
  exit 3
fi

SKIP_FLAG=""
if [[ "$MODE" == "auto" ]]; then
  SKIP_FLAG="--dangerously-skip-permissions"
fi

# Передаём промпт через base64, чтобы кавычки/кириллица не ломались в SSH.
B64="$(printf '%s' "$PROMPT" | base64 | tr -d '\n')"

# На сервере: agy. Если он не ответил: текст — DeepSeek, затем OpenRouter, затем Вера; инструменты — Вера.
ssh -i "$KEY" -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=12 \
  "${USER}@${HOST}" \
  "bash /root/n8n-cursor-bridge/factory-agy-dispatch.sh $(printf '%q' "$CHANNEL") $(printf '%q' "$TIMEOUT") $(printf '%q' "$SKIP_FLAG") $(printf '%q' "$B64")"
