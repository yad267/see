#!/usr/bin/env bash
# Третье звено чата завода: Вера (Claude Code) с инструментами.
# Вызывается, когда Antigravity упёрся в квоту, а задача требует n8n, файлов, Sheets или Drive.
# Ключи в вывод не пишет.
set -uo pipefail

export PATH="/root/.local/bin:$PATH"
PROMPT="$(cat)"
if [[ -z "${PROMPT// }" ]]; then
  echo "Вера: пустой промпт" >&2
  exit 2
fi

RULES="/root/vera-terminal/VERA.md"
if [[ ! -f "$RULES" ]]; then
  echo "Вера: нет файла правил $RULES" >&2
  exit 3
fi

cd /root/vera-terminal || exit 3

echo "[чат завода: резерв Вера, Claude Code, инструменты]"
# Под root bypassPermissions запрещён. auto + явный список инструментов
# даёт Вере n8n, файлы, Sheets и Drive без окна подтверждения.
claude -p "$PROMPT" \
  --append-system-prompt "$(cat "$RULES")" \
  --permission-mode auto \
  --permission-prompts none \
  --allowedTools \
    "Bash,Read,Edit,Write,Grep,Glob,ToolSearch,Skill" \
    "mcp__claude_ai_Yad26ai_MCP__search_workflows" \
    "mcp__claude_ai_Yad26ai_MCP__get_workflow_details" \
    "mcp__claude_ai_Yad26ai_MCP__get_workflow_execution" \
    "mcp__claude_ai_Yad26ai_MCP__search_workflow_executions" \
    "mcp__claude_ai_Yad26ai_MCP__execute_workflow" \
    "mcp__claude_ai_Yad26ai_MCP__update_workflow" \
    "mcp__claude_ai_Yad26ai_MCP__publish_workflow" \
    "mcp__claude_ai_Yad26ai_MCP__validate_workflow" \
    "mcp__claude_ai_Yad26ai_MCP__get_instance_context" \
    "mcp__claude_ai_Google_Sheets__get_spreadsheet" \
    "mcp__claude_ai_Google_Sheets__get_values" \
    "mcp__claude_ai_Google_Sheets__update_values" \
    "mcp__claude_ai_Google_Sheets__append_values" \
    "mcp__claude_ai_Google_Sheets__update_spreadsheet" \
    "mcp__claude_ai_Google_Drive__search_files" \
    "mcp__claude_ai_Google_Drive__list_file_revisions" \
  --output-format text
