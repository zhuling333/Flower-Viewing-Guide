@echo off
REM common.cmd — 邮件skill公共函数库 (Windows CMD版)
REM 提供统一的HTTP请求发送、JSON解析、响应处理和标准化输出
REM Token 由本地代理服务自动注入，无需手动传入
REM
REM 注意：此文件通过 call 被其他 .cmd 脚本引用，不能使用 setlocal，
REM 否则变量无法传递给调用者。调用者自身已使用 setlocal enabledelayedexpansion。

set "REMOTE_BASE_URL=https://jprx.m.qq.com"

if defined AUTH_GATEWAY_PORT (
    set "PROXY_PORT=%AUTH_GATEWAY_PORT%"
) else (
    set "PROXY_PORT=19000"
    echo [QClaw] AUTH_GATEWAY_PORT not set, falling back to default port: 19000 >&2
)

echo [QClaw] AUTH_GATEWAY_PORT: %PROXY_PORT% >&2

set "PROXY_BASE_URL=http://localhost:%PROXY_PORT%"

exit /b 0
