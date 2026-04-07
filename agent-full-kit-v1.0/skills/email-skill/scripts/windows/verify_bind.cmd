@echo off
REM [DEPRECATED] verify_bind.cmd — 已废弃，请使用统一入口
REM
REM 此脚本已由 email-skill 统一路由 (router.js) 取代。
REM 为保持向后兼容，自动转发到 email_gateway.cmd bind-verify。
REM
REM 推荐用法：
REM   email_gateway.cmd bind-verify --email EMAIL --code CODE

echo [DEPRECATED] verify_bind.cmd 已废弃，正在自动转发到统一入口 email_gateway.cmd bind-verify ... >&2
call "%~dp0email_gateway.cmd" bind-verify %*
exit /b %ERRORLEVEL%
