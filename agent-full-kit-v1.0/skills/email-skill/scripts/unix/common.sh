#!/usr/bin/env bash
# common.sh — 邮件skill公共函数库
# 提供统一的HTTP请求发送、JSON解析、响应处理和标准化输出
# Token 由本地代理服务自动注入，无需手动传入

set -euo pipefail

# 远程 API 基础地址（通过 Remote-URL header 传递给本地代理）
REMOTE_BASE_URL="https://jprx.m.qq.com"

# --------------------------------------------------------
# 操作系统检测
# --------------------------------------------------------

detect_os() {
  local uname_out
  uname_out="$(uname -s 2>/dev/null || echo "Unknown")"
  case "$uname_out" in
    Linux*)   echo "linux" ;;
    Darwin*)  echo "macos" ;;
    CYGWIN*|MINGW*|MSYS*|MINGW32*|MINGW64*)  echo "windows" ;;
    *)        echo "unknown" ;;
  esac
}

CURRENT_OS=$(detect_os)
echo "[QClaw] Detected OS: $CURRENT_OS" >&2

# --------------------------------------------------------
# 解析本地代理端口（跨平台兼容）
# --------------------------------------------------------

get_proxy_port() {
  local port="${AUTH_GATEWAY_PORT:-}"

  if [[ -z "$port" && "$CURRENT_OS" == "linux" && -f /proc/version ]]; then
    if grep -qi microsoft /proc/version 2>/dev/null; then
      echo "[QClaw] WSL detected, trying to read AUTH_GATEWAY_PORT from Windows environment" >&2
      port=$(cmd.exe /C "echo %AUTH_GATEWAY_PORT%" 2>/dev/null | tr -d '\r' || true)
      if [[ "$port" == "%AUTH_GATEWAY_PORT%" || -z "$port" ]]; then
        port=""
      fi
    fi
  fi

  if [[ -z "$port" ]]; then
    port="19000"
    echo "[QClaw] AUTH_GATEWAY_PORT not set, falling back to default port: $port" >&2
  fi

  echo "$port"
}

PROXY_PORT=$(get_proxy_port)
echo "[QClaw] AUTH_GATEWAY_PORT: $PROXY_PORT" >&2
PROXY_BASE_URL="http://localhost:${PROXY_PORT}"

# --------------------------------------------------------
# JSON 解析工具选择：优先 jq，fallback 到 node
# --------------------------------------------------------

json_extract() {
  local json="$1"
  local path="$2"

  if command -v jq &>/dev/null; then
    echo "$json" | jq -r "$path"
  else
    local node_path
    node_path=$(echo "$path" | node -e "
const p = require('fs').readFileSync('/dev/stdin','utf8').trim();
if (p === '.') { process.stdout.write(''); process.exit(0); }
const parts = p.replace(/^\\./, '').split('.');
process.stdout.write(parts.map(k => '[\"' + k + '\"]').join(''));
")
    echo "$json" | node -e "
const data = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
const val = data${node_path};
if (typeof val === 'boolean') console.log(String(val));
else if (val !== null && val !== undefined && typeof val === 'object') console.log(JSON.stringify(val));
else console.log(val === null || val === undefined ? 'null' : val);
"
  fi
}

# --------------------------------------------------------
# HTTP 请求封装
# --------------------------------------------------------

do_post() {
  local path="$1"
  local body="$2"
  local remote_url="${REMOTE_BASE_URL}${path}"

  local tmp_file
  tmp_file=$(mktemp)
  trap "rm -f '$tmp_file'" RETURN

  HTTP_STATUS=$(curl -s -o "$tmp_file" -w "%{http_code}" \
    -X POST "${PROXY_BASE_URL}/proxy/api" \
    -H "Remote-URL: ${remote_url}" \
    -H "Content-Type: application/json" \
    -d "$body")

  cat "$tmp_file"
}

# --------------------------------------------------------
# 响应解析
# --------------------------------------------------------

parse_gateway_response() {
  local raw_response="$1"

  local ret
  ret=$(json_extract "$raw_response" '.ret')

  if [[ "$ret" != "0" ]]; then
    output_error 999 "网关层错误，ret=${ret}"
    return 1
  fi

  local biz_code biz_message biz_data
  biz_code=$(json_extract "$raw_response" '.data.resp.common.code')
  biz_message=$(json_extract "$raw_response" '.data.resp.common.message')

  biz_data=$(json_extract "$raw_response" '.data.resp.data' 2>/dev/null || echo "null")
  if [[ "$biz_data" == "null" || -z "$biz_data" ]]; then
    biz_data="{}"
  fi

  if [[ "$biz_code" == "0" ]]; then
    output_success "$biz_data" "$biz_message"
    return 0
  else
    output_error "$biz_code" "$biz_message"
    return 1
  fi
}

# --------------------------------------------------------
# 标准化输出
# --------------------------------------------------------

output_success() {
  local data="${1-}"
  local message="${2:-Success}"

  if [[ -z "$data" || "$data" == "null" ]]; then
    data="{}"
  fi

  if command -v jq &>/dev/null; then
    jq -n --argjson data "$data" --arg message "$message" \
      '{"success": true, "data": $data, "message": $message}'
  else
    node -e "
const data = JSON.parse(process.argv[1]);
const result = {success: true, data: data, message: process.argv[2]};
console.log(JSON.stringify(result));
" "$data" "$message"
  fi
}

output_error() {
  local error_code="${1:-999}"
  local message="${2:-未知错误}"

  if command -v jq &>/dev/null; then
    jq -n --argjson code "$error_code" --arg message "$message" \
      '{"success": false, "error_code": $code, "message": $message}'
  else
    node -e "
const result = {success: false, error_code: parseInt(process.argv[1]), message: process.argv[2]};
console.log(JSON.stringify(result));
" "$error_code" "$message"
  fi
}

# --------------------------------------------------------
# 参数解析辅助
# --------------------------------------------------------

require_param() {
  local name="$1"
  local value="$2"
  if [[ -z "$value" ]]; then
    output_error 1 "缺少必填参数: ${name}"
    exit 1
  fi
}
