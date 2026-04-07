@echo off
chcp 65001 >nul
echo ============================================
echo   Agent Skills Kit - 安装脚本
echo   QClaw Team - 阿根廷团队专属
echo ============================================
echo.

set /p TARGET_DIR="请输入你的 Agent Skills 目录路径: "

if "%TARGET_DIR%"=="" (
    echo 错误: 目录路径不能为空
    pause
    exit /b 1
)

if not exist "%TARGET_DIR%" (
    echo 创建目录: %TARGET_DIR%
    mkdir "%TARGET_DIR%"
)

echo.
echo 正在安装技能...
echo.

for %%d in (
    gstack-learn
    page-agent-learn
    self-improving
    weather-advisor
    news-summary
    tech-news-digest
    multi-search-engine
    find-skills
    qclaw-rules
    openspace-delegate-task
    openspace-skill-discovery
) do (
    if exist "skills\%%d" (
        echo ✅ 安装 %%d
        xcopy "skills\%%d" "%TARGET_DIR%\%%d\" /E /I /Y >nul 2>&1
    ) else (
        echo ⚠️  跳过 %%d (未找到)
    )
)

echo.
echo ============================================
echo   安装完成！
echo ============================================
echo.
echo 已安装的技能:
dir /B "%TARGET_DIR%"
echo.
echo 请重启你的 Agent 使其加载新技能
echo.
pause
