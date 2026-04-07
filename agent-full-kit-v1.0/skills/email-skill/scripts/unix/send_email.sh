#!/usr/bin/env bash
# [DEPRECATED] send_email.sh — 已废弃，请使用统一入口
#
# 此脚本已由 email-skill 统一路由 (router.js) 取代。
# 为保持向后兼容，自动转发到 email_gateway.sh send --provider platform。
#
# 推荐用法：
#   bash scripts/unix/email_gateway.sh send --email EMAIL --subject SUBJECT --body BODY

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "[DEPRECATED] send_email.sh 已废弃，正在自动转发到统一入口 email_gateway.sh send --provider platform ..." >&2
exec bash "${SCRIPT_DIR}/email_gateway.sh" send --provider platform "$@"
