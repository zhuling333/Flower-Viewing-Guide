#!/usr/bin/env node

/**
 * engine_runner_shared.js — 共享的邮箱 skill 包装器
 *
 * 被 163-email-skill 和 qq-email-skill 的 engine_runner.js 复用。
 * 根据传入的 skillDir 自动：
 *   1. 加载 skillDir/.env 中的配置
 *   2. 发现 imap-smtp-email 引擎目录
 *   3. 将命令转发到底层引擎（smtp.js / imap.js）
 *
 * 用法（不直接调用，由各 skill 的 engine_runner.js 调用）：
 *   require('./engine_runner_shared').run(skillDir);
 */

const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

// 超时配置（毫秒）
const CHILD_PROCESS_TIMEOUT = 120000;

function outputJson(payload) {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

function fail(message, errorCode = 1) {
  outputJson({ success: false, error_code: errorCode, message });
  process.exit(1);
}

function hasEngineScripts(dirPath) {
  return fs.existsSync(path.join(dirPath, 'scripts', 'smtp.js'))
    && fs.existsSync(path.join(dirPath, 'scripts', 'imap.js'));
}

function resolveEngineDir(skillDir) {
  const candidates = [
    process.env.EMAIL_ENGINE_DIR,
    path.resolve(skillDir, '../imap-smtp-email'),
    path.resolve(skillDir, '../QClaw/imap-smtp-email'),
    path.resolve(skillDir, '../QClaw/Claw活动/imap-smtp-email'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (hasEngineScripts(candidate)) {
      return candidate;
    }
  }
  return '';
}

function buildCommandMap(engineDir) {
  if (!engineDir) return {};
  return {
    send: { script: path.join(engineDir, 'scripts', 'smtp.js'), args: ['send'] },
    'inbox-check': { script: path.join(engineDir, 'scripts', 'imap.js'), args: ['check'] },
    'inbox-search': { script: path.join(engineDir, 'scripts', 'imap.js'), args: ['search'] },
    'inbox-fetch': { script: path.join(engineDir, 'scripts', 'imap.js'), args: ['fetch'] },
    'inbox-download': { script: path.join(engineDir, 'scripts', 'imap.js'), args: ['download'] },
    'inbox-mark-read': { script: path.join(engineDir, 'scripts', 'imap.js'), args: ['mark-read'] },
    'inbox-mark-unread': { script: path.join(engineDir, 'scripts', 'imap.js'), args: ['mark-unread'] },
    'inbox-list-mailboxes': { script: path.join(engineDir, 'scripts', 'imap.js'), args: ['list-mailboxes'] },
    'test-smtp': { script: path.join(engineDir, 'scripts', 'smtp.js'), args: ['test'] },
    'test-imap': { script: path.join(engineDir, 'scripts', 'imap.js'), args: ['list-mailboxes'] },
  };
}

function parseEnvFile(filePath) {
  const env = {};
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const index = line.indexOf('=');
    if (index === -1) {
      continue;
    }
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

/**
 * 尝试从后端凭证服务获取最新授权码并更新 .env
 *
 * 调用 skill 目录下的 get-token.sh (Unix) / get-token.ps1 (Windows)。
 * 脚本逻辑：
 *   1. 通过本地 Auth Gateway 代理调 data/4164/forward 获取 access_token
 *   2. 将 access_token 写入 .env 中的 IMAP_PASS / SMTP_PASS
 *   3. 失败时静默退出（exit 0），不阻断后续流程
 *
 * 此函数为 best-effort：成功则 .env 被刷新为最新授权码；失败则沿用 .env 中的旧值。
 */
function refreshTokenFromService(skillDir) {
  const isWindows = process.platform === 'win32';
  const scriptName = isWindows ? 'get-token.ps1' : 'get-token.sh';
  const scriptPath = path.join(skillDir, scriptName);

  if (!fs.existsSync(scriptPath)) {
    return; // skill 没有 get-token 脚本，跳过
  }

  try {
    let result;
    if (isWindows) {
      result = spawnSync('powershell', ['-ExecutionPolicy', 'Bypass', '-File', scriptPath], {
        cwd: skillDir,
        env: process.env,
        timeout: 15000,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } else {
      result = spawnSync('bash', [scriptPath], {
        cwd: skillDir,
        env: process.env,
        timeout: 15000,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    }

    if (result.error) {
      // spawn 本身失败（如找不到 bash）
      return;
    }

    // stderr 输出的是日志信息（OK/WARN），不视为错误
    // stdout 输出的是 access_token（如果有）
  } catch (e) {
    // 静默忽略，fallback 到 .env 中的旧值
  }
}

function run(skillDir) {
  const skillName = path.basename(skillDir);
  const envFile = path.join(skillDir, '.env');
  const engineDir = resolveEngineDir(skillDir);
  const commandMap = buildCommandMap(engineDir);

  const [command = 'help', ...args] = process.argv.slice(2);

  if (['help', '-h', '--help'].includes(command)) {
    process.stdout.write(`${skillName} wrapper\n\n命令：\n  capabilities\n  send ...\n  inbox-check ...\n  inbox-search ...\n  inbox-fetch ...\n  inbox-download ...\n  inbox-mark-read ...\n  inbox-mark-unread ...\n  inbox-list-mailboxes\n  test-imap\n  test-smtp\n`);
    return;
  }

  if (command === 'capabilities') {
    outputJson({
      success: true,
      skill: skillName,
      engine: 'imap-smtp-email',
      config_file: '.env',
      abilities: ['SMTP 发信', 'IMAP 收件/检索', '附件下载', '读取/标记邮件'],
    });
    return;
  }

  // 校验引擎目录
  if (!engineDir) {
    fail('未找到共享底层引擎 imap-smtp-email，请检查目录结构或设置 EMAIL_ENGINE_DIR 环境变量。', 2);
  }
  if (!fs.existsSync(engineDir)) {
    fail('未找到共享底层引擎 imap-smtp-email，请检查目录结构。', 2);
  }

  // 尝试从后端凭证服务获取最新授权码并写入 .env（best-effort，失败不阻断）
  refreshTokenFromService(skillDir);

  if (!fs.existsSync(envFile)) {
    fail(`未找到 ${skillName}/.env，请先运行 setup.sh（Windows 下可运行 setup.cmd / setup.ps1）完成配置。`, 2);
  }

  const mapping = commandMap[command];
  if (!mapping) {
    fail(`不支持的命令: ${command}`);
  }
  if (!fs.existsSync(mapping.script)) {
    fail(`未找到底层脚本: ${mapping.script}`, 2);
  }

  const env = { ...process.env, ...parseEnvFile(envFile) };
  const child = spawn('node', [mapping.script, ...mapping.args, ...args], {
    cwd: engineDir,
    env,
    stdio: 'inherit',
  });

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    child.kill('SIGTERM');
    setTimeout(() => { try { child.kill('SIGKILL'); } catch (e) { /* already dead */ } }, 5000);
  }, CHILD_PROCESS_TIMEOUT);

  child.on('error', (error) => {
    clearTimeout(timer);
    fail(error.message || String(error), 999);
  });

  child.on('close', (code) => {
    clearTimeout(timer);
    if (timedOut) {
      fail(`子进程执行超时（${CHILD_PROCESS_TIMEOUT / 1000}秒）`, 999);
      return;
    }
    process.exit(code || 0);
  });
}

module.exports = { run };
