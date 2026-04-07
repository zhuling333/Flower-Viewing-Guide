@echo off
REM [DEPRECATED] send_email.cmd — 已废弃，请使用统一入口
REM
REM 此脚本已由 email-skill 统一路由 (router.js) 取代。
REM 为保持向后兼容，自动转发到 email_gateway.cmd send --provider platform。
REM
REM 推荐用法：
REM   email_gateway.cmd send --email EMAIL --subject SUBJECT --body BODY

echo [DEPRECATED] send_email.cmd 已废弃，正在自动转发到统一入口 email_gateway.cmd send --provider platform ... >&2
call "%~dp0email_gateway.cmd" send --provider platform %*
exit /b %ERRORLEVEL%
