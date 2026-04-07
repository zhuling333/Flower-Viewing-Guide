#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const REMOTE_BASE_URL = 'https://jprx.m.qq.com';
const SKILL_163_DIR = path.resolve(ROOT_DIR, '../163-email-skill');
const SKILL_QQ_DIR = path.resolve(ROOT_DIR, '../qq-email-skill');

// 超时配置（毫秒）
const HTTP_REQUEST_TIMEOUT = 30000; // HTTP 请求 30 秒超时
const CHILD_PROCESS_TIMEOUT = 120000; // 子进程 2 分钟超时

const ENGINE_DIR_CANDIDATES = [
  process.env.EMAIL_ENGINE_DIR,
  path.resolve(ROOT_DIR, '../imap-smtp-email'),
  path.resolve(ROOT_DIR, '../QClaw/imap-smtp-email'),
  path.resolve(ROOT_DIR, '../QClaw/Claw活动/imap-smtp-email'),
].filter(Boolean);

function hasEngineScripts(dirPath) {
  return fs.existsSync(path.join(dirPath, 'scripts', 'smtp.js'))
    && fs.existsSync(path.join(dirPath, 'scripts', 'imap.js'));
}

function resolveEngineDir() {
  for (const candidate of ENGINE_DIR_CANDIDATES) {
    if (hasEngineScripts(candidate)) {
      return candidate;
    }
  }
  // 所有候选均无效时，明确报错而非返回无效目录
  return '';
}

const IMAP_SMTP_DIR = resolveEngineDir();

// 仅在 IMAP_SMTP_DIR 有效时构造路径，否则延迟到使用时报错
const GENERIC_SMTP_JS = IMAP_SMTP_DIR ? path.join(IMAP_SMTP_DIR, 'scripts', 'smtp.js') : '';
const GENERIC_IMAP_JS = IMAP_SMTP_DIR ? path.join(IMAP_SMTP_DIR, 'scripts', 'imap.js') : '';
const GENERIC_SETUP_SH = IMAP_SMTP_DIR ? path.join(IMAP_SMTP_DIR, 'setup.sh') : '';

const SKILL_ENV_MAP = {
  '163': path.join(SKILL_163_DIR, '.env'),
  qq: path.join(SKILL_QQ_DIR, '.env'),
  generic: IMAP_SMTP_DIR ? path.join(IMAP_SMTP_DIR, '.env') : '',
};

const DOMAIN_SKILL_MAP = {
  '163.com': '163',
  'vip.163.com': '163',
  '126.com': '163',
  'vip.126.com': '163',
  '188.com': '163',
  'vip.188.com': '163',
  'yeah.net': '163',
  'qq.com': 'qq',
  'foxmail.com': 'qq',
  'vip.qq.com': 'qq',
};

function outputJson(payload) {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

function success(payload = {}) {
  outputJson({ success: true, ...payload });
  process.exit(0);
}

function fail(message, errorCode = 1, extra = {}) {
  outputJson({ success: false, error_code: errorCode, message, ...extra });
  process.exit(1);
}

function toLower(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizeProvider(provider, personalSkill) {
  const normalizedProvider = toLower(provider || 'auto') || 'auto';
  const normalizedSkill = normalizePersonalSkill(personalSkill);

  if (normalizedProvider === '163' || normalizedProvider === '163-email-skill') {
    return { provider: 'personal', personalSkill: '163' };
  }
  if (normalizedProvider === 'qq' || normalizedProvider === 'qq-email-skill') {
    return { provider: 'personal', personalSkill: 'qq' };
  }
  if (['generic', 'imap', 'imap-smtp', 'imap-smtp-email', 'custom', 'other'].includes(normalizedProvider)) {
    return { provider: 'personal', personalSkill: 'generic' };
  }
  if (!['auto', 'platform', 'personal'].includes(normalizedProvider)) {
    fail(`不支持的 provider: ${provider}，可选值为 auto|platform|personal`, 1);
  }
  return { provider: normalizedProvider, personalSkill: normalizedSkill };
}

function normalizePersonalSkill(skill) {
  const normalized = toLower(skill || '');
  if (!normalized) {
    return '';
  }
  if (normalized === '163' || normalized === '163-email-skill') {
    return '163';
  }
  if (normalized === 'qq' || normalized === 'qq-email-skill') {
    return 'qq';
  }
  if (['generic', 'imap', 'imap-smtp', 'imap-smtp-email', 'custom', 'other'].includes(normalized)) {
    return 'generic';
  }
  fail(`不支持的 personal skill: ${skill}，可选值为 163|qq|generic`, 1);
}

function parseGatewayArgs(argv) {
  const restArgs = [];
  let provider = 'auto';
  let accountEmail = '';
  let personalSkill = '';

  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    if (current === '--provider') {
      provider = argv[index + 1] || '';
      index += 1;
      continue;
    }
    if (current === '--account-email') {
      accountEmail = argv[index + 1] || '';
      index += 1;
      continue;
    }
    if (current === '--personal-skill') {
      personalSkill = argv[index + 1] || '';
      index += 1;
      continue;
    }
    restArgs.push(current);
  }

  const normalized = normalizeProvider(provider, personalSkill);
  return {
    provider: normalized.provider,
    accountEmail,
    personalSkill: normalized.personalSkill,
    restArgs,
  };
}

function hasFlag(args, flag) {
  return args.includes(flag);
}

function getOptionValue(args, flag) {
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === flag) {
      return args[index + 1] || '';
    }
  }
  return '';
}

function removeFlagWithValue(args, flag) {
  const result = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === flag) {
      index += 1;
      continue;
    }
    result.push(args[index]);
  }
  return result;
}

function detectSkillByEmail(email) {
  const normalizedEmail = toLower(email);
  const atIndex = normalizedEmail.lastIndexOf('@');
  if (atIndex === -1) {
    return 'generic';
  }
  const domain = normalizedEmail.slice(atIndex + 1);
  return DOMAIN_SKILL_MAP[domain] || 'generic';
}

function parseEnvFile(envPath) {
  if (!fs.existsSync(envPath)) {
    return {};
  }

  const content = fs.readFileSync(envPath, 'utf8');
  const env = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }
    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }

  return env;
}

function normalizeEmailAddress(value) {
  return toLower(String(value || '').trim());
}

function getSkillEnvPath(skill) {
  return SKILL_ENV_MAP[skill] || '';
}

function getSkillEnv(skill) {
  const envPath = getSkillEnvPath(skill);
  return {
    envPath,
    env: envPath && fs.existsSync(envPath) ? parseEnvFile(envPath) : {},
  };
}

function getSkillPrimaryAddress(env) {
  return normalizeEmailAddress(env.SMTP_USER || env.SMTP_FROM || env.IMAP_USER || '');
}

function getRequiredEnvKeys(command) {
  return command === 'send'
    ? ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS']
    : ['IMAP_HOST', 'IMAP_USER', 'IMAP_PASS'];
}

function getConfiguredCandidates(command = 'send') {
  const candidates = [];
  for (const skill of ['163', 'qq', 'generic']) {
    const { envPath, env } = getSkillEnv(skill);
    if (!envPath || !fs.existsSync(envPath)) {
      continue;
    }
    const missingKeys = getRequiredEnvKeys(command).filter((key) => !String(env[key] || '').trim());
    const accountEmail = getSkillPrimaryAddress(env);
    if (missingKeys.length > 0 || !accountEmail) {
      continue;
    }
    candidates.push({
      skill,
      envPath,
      accountEmail,
    });
  }
  return candidates;
}

function validatePersonalSelection(accountEmail, skill) {
  const normalizedEmail = normalizeEmailAddress(accountEmail);
  if (!normalizedEmail) {
    return;
  }
  const detectedSkill = detectSkillByEmail(normalizedEmail);
  if (detectedSkill !== skill) {
    fail(`--personal-skill ${skill} 与 --account-email ${accountEmail} 不匹配，请检查后重试。`, 1);
  }
}

function resolvePersonalSkill(accountEmail, personalSkill, command = 'send') {
  if (personalSkill) {
    const normalizedSkill = normalizePersonalSkill(personalSkill);
    validatePersonalSelection(accountEmail, normalizedSkill);
    return normalizedSkill;
  }
  if (accountEmail) {
    return detectSkillByEmail(accountEmail);
  }

  const configuredCandidates = getConfiguredCandidates(command);
  if (configuredCandidates.length === 1) {
    return configuredCandidates[0].skill;
  }
  return '';
}

function ensurePersonalSkillResolved(accountEmail, personalSkill, command = 'send') {
  const resolved = resolvePersonalSkill(accountEmail, personalSkill, command);
  if (!resolved) {
    const configuredCandidates = getConfiguredCandidates(command);
    if (configuredCandidates.length > 1) {
      const candidateList = configuredCandidates
        .map((c) => `  - ${c.skill}（${c.accountEmail}）`)
        .join('\n');
      fail(
        `检测到多个已配置的个人邮箱通道，无法自动选择：\n${candidateList}\n请通过 --account-email 或 --personal-skill 指定要使用的通道。`,
        2,
        { configured_candidates: configuredCandidates.map((c) => ({ skill: c.skill, email: c.accountEmail })) },
      );
    }
    fail('无法确定应使用哪个个人邮箱通道。请提供 --account-email 或 --personal-skill，或先执行 setup-personal 完成个人邮箱配置。', 2);
  }
  return resolved;
}

function resolveSetupSkill(accountEmail, personalSkill) {
  if (personalSkill) {
    const normalizedSkill = normalizePersonalSkill(personalSkill);
    validatePersonalSelection(accountEmail, normalizedSkill);
    return normalizedSkill;
  }
  if (accountEmail) {
    return detectSkillByEmail(accountEmail);
  }
  return '';
}

function ensureFileExists(filePath, message) {
  if (!fs.existsSync(filePath)) {
    fail(message, 2);
  }
}

function getSetupHint(skill) {
  if (process.platform === 'win32') {
    if (skill === '163') {
      return 'email_gateway.cmd setup-personal --account-email yourname@163.com';
    }
    if (skill === 'qq') {
      return 'email_gateway.cmd setup-personal --account-email yourname@qq.com';
    }
    return '请在 Git Bash / WSL 中执行 imap-smtp-email/setup.sh，或手工写入 .env';
  }

  if (skill === '163') {
    return 'bash scripts/unix/email_gateway.sh setup-personal --account-email yourname@163.com';
  }
  if (skill === 'qq') {
    return 'bash scripts/unix/email_gateway.sh setup-personal --account-email yourname@qq.com';
  }
  return 'bash scripts/unix/email_gateway.sh setup-personal --personal-skill generic';
}

function ensureSkillConfigured(skill, command = 'send', expectedAccountEmail = '') {
  const { envPath, env } = getSkillEnv(skill);
  if (!envPath || !fs.existsSync(envPath)) {
    fail(`个人邮箱通道 ${skill} 尚未配置，请先执行 ${getSetupHint(skill)} 完成配置。`, 2);
  }

  const missingKeys = getRequiredEnvKeys(command).filter((key) => !String(env[key] || '').trim());
  if (missingKeys.length > 0) {
    fail(`个人邮箱通道 ${skill} 配置不完整，缺少: ${missingKeys.join(', ')}。请重新执行 ${getSetupHint(skill)}。`, 2);
  }

  const normalizedExpected = normalizeEmailAddress(expectedAccountEmail);
  const primaryAddress = getSkillPrimaryAddress(env);
  if (normalizedExpected && primaryAddress && normalizedExpected !== primaryAddress) {
    fail(`个人邮箱通道 ${skill} 当前配置账号为 ${primaryAddress}，与请求的 --account-email ${normalizedExpected} 不一致。请改用匹配的账号，或重新执行 ${getSetupHint(skill)}。`, 2);
  }

  return { envPath, env, primaryAddress };
}

function isPlatformEligible(sendArgs) {
  const email = getOptionValue(sendArgs, '--email');
  const contentType = toLower(getOptionValue(sendArgs, '--content_type') || 'text');
  if (!email) {
    return false;
  }
  if (hasFlag(sendArgs, '--to')) {
    return false;
  }
  if (hasFlag(sendArgs, '--cc') || hasFlag(sendArgs, '--bcc') || hasFlag(sendArgs, '--attach')) {
    return false;
  }
  if (hasFlag(sendArgs, '--from') || hasFlag(sendArgs, '--html') || hasFlag(sendArgs, '--html-file')) {
    return false;
  }
  if (contentType && contentType !== 'text') {
    return false;
  }
  return true;
}

// 当用户显式选择 --provider platform 时，校验是否传了不支持的参数
// 如果传了 --to、--cc 等，要明确报错而非静默忽略
function validatePlatformExplicit(sendArgs) {
  const unsupported = [];
  if (hasFlag(sendArgs, '--to')) {
    unsupported.push('--to（公邮仅支持发送到自己邮箱，不支持发给他人）');
  }
  if (hasFlag(sendArgs, '--cc')) {
    unsupported.push('--cc（公邮不支持抄送）');
  }
  if (hasFlag(sendArgs, '--bcc')) {
    unsupported.push('--bcc（公邮不支持密送）');
  }
  if (hasFlag(sendArgs, '--attach')) {
    unsupported.push('--attach（公邮不支持附件）');
  }
  if (hasFlag(sendArgs, '--from')) {
    unsupported.push('--from（公邮不支持自定义发件人）');
  }
  if (hasFlag(sendArgs, '--html') || hasFlag(sendArgs, '--html-file')) {
    unsupported.push('--html/--html-file（公邮不支持 HTML 内容）');
  }
  const contentType = toLower(getOptionValue(sendArgs, '--content_type') || 'text');
  if (contentType && contentType !== 'text') {
    unsupported.push(`--content_type ${contentType}（公邮仅支持纯文本）`);
  }
  if (unsupported.length > 0) {
    fail(`已显式选择平台公邮（--provider platform），但包含以下不支持的参数：\n  ${unsupported.join('\n  ')}\n请改用 --provider personal 以使用个人邮箱通道。`, 1);
  }
}

function readTextOption(sendArgs, inlineFlag, fileFlag) {
  const inlineValue = getOptionValue(sendArgs, inlineFlag);
  if (inlineValue) {
    return inlineValue;
  }

  const filePath = getOptionValue(sendArgs, fileFlag);
  if (!filePath) {
    return '';
  }

  const resolvedPath = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolvedPath)) {
    fail(`文件不存在: ${filePath}`, 1);
  }
  return fs.readFileSync(resolvedPath, 'utf8');
}

async function detectProxyPort() {
  if (process.env.AUTH_GATEWAY_PORT) {
    return process.env.AUTH_GATEWAY_PORT;
  }

  if (process.platform === 'linux') {
    try {
      const procVersion = fs.readFileSync('/proc/version', 'utf8');
      if (/microsoft/i.test(procVersion)) {
        const port = await runProcess('cmd.exe', ['/C', 'echo %AUTH_GATEWAY_PORT%'], { allowFailure: true });
        const output = String(port.stdout || '').replace(/\r/g, '').trim();
        if (output && output !== '%AUTH_GATEWAY_PORT%') {
          return output;
        }
      }
    } catch (error) {
      // ignore WSL detection failure
    }
  }

  return '19000';
}

async function requestPlatform(apiPath, payload) {
  const proxyPort = await detectProxyPort();
  const requestBody = JSON.stringify(payload);

  return new Promise((resolve, reject) => {
    const request = http.request({
      host: '127.0.0.1',
      port: Number(proxyPort),
      path: '/proxy/api',
      method: 'POST',
      timeout: HTTP_REQUEST_TIMEOUT,
      headers: {
        'Remote-URL': `${REMOTE_BASE_URL}${apiPath}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestBody),
      },
    }, (response) => {
      let rawBody = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        rawBody += chunk;
      });
      response.on('end', () => {
        resolve({
          httpStatus: response.statusCode || 0,
          rawBody,
        });
      });
    });

    request.on('timeout', () => {
      request.destroy();
      reject(new Error(`平台请求超时（${HTTP_REQUEST_TIMEOUT / 1000}秒）`));
    });

    request.on('error', reject);
    request.write(requestBody);
    request.end();
  });
}

function buildPlatformRequestFailure(error) {
  return {
    success: false,
    error_code: 999,
    message: error && error.message ? error.message : String(error || '平台请求失败'),
  };
}

function parseGatewayResponse(rawBody, httpStatus) {
  if (httpStatus !== 200) {
    return {
      success: false,
      error_code: 999,
      message: `HTTP请求失败，状态码: ${httpStatus}`,
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawBody);
  } catch (error) {
    return {
      success: false,
      error_code: 999,
      message: `网关返回了无法解析的响应: ${error.message}`,
    };
  }

  if (String(parsed.ret) !== '0') {
    return {
      success: false,
      error_code: 999,
      message: `网关层错误，ret=${parsed.ret}`,
    };
  }

  const resp = (((parsed || {}).data || {}).resp || {});
  const common = resp.common || {};
  if (String(common.code) === '0') {
    return {
      success: true,
      data: resp.data || {},
      message: common.message || 'Success',
    };
  }

  return {
    success: false,
    error_code: Number(common.code || 999),
    message: common.message || '未知错误',
  };
}

// 平台公邮"未绑定"状态的 error_code 白名单
// 后端可能通过 common.code != 0 + message 含"未绑定"来表示未绑定
const PLATFORM_NOT_BOUND_CODES = new Set([3, 4001, 4002]);

function isPlatformNotBound(response) {
  if (!response || response.success) {
    return false;
  }
  const message = String(response.message || '');
  const errorCode = Number(response.error_code || 0);

  // 通过 error_code 白名单判断
  if (PLATFORM_NOT_BOUND_CODES.has(errorCode)) {
    return true;
  }

  // 通过 message 文本判断（精确匹配"未绑定"/"尚未绑定"）
  if (message.includes('尚未绑定') || message.includes('未绑定')) {
    return true;
  }

  return false;
}

function isPlatformFallbackError(response) {
  if (!response || response.success) {
    return false;
  }

  const errorCode = Number(response.error_code || 0);

  // 未绑定不应触发回退，应返回绑定引导
  if (isPlatformNotBound(response)) {
    return false;
  }

  // 网关层 / 网络层错误（error_code 999 = 我们自己标记的通信故障）
  if (errorCode === 999) {
    return true;
  }

  const message = String(response.message || '');

  // 精确匹配：仅匹配确实代表"通道不可用/额度不足"的关键短语
  // 注意：不再使用 'limit'/'network' 等宽泛子串匹配
  const EXACT_FALLBACK_PHRASES = [
    '公共域名已达日发送上限',
    '日发送上限',
    '额度不足',
    '配额不足',
    '通道不可用',
    '连接失败',
    '连接异常',
    '登录已过期',
    '重新登录',
    '未登录',
  ];

  // 低位匹配（用于英文短语，全部转小写比较）
  const normalizedMessage = message.toLowerCase();
  const EXACT_FALLBACK_PHRASES_EN = [
    'quota exceeded',
    'daily sending limit',
    'sending quota',
    'channel unavailable',
    'session expired',
    'login expired',
    'econnrefused',
    'econnreset',
    'socket hang up',
    'timed out',
    'timeout',
    'connection refused',
  ];

  for (const phrase of EXACT_FALLBACK_PHRASES) {
    if (message.includes(phrase)) {
      return true;
    }
  }

  for (const phrase of EXACT_FALLBACK_PHRASES_EN) {
    if (normalizedMessage.includes(phrase)) {
      return true;
    }
  }

  return false;
}

async function checkPlatformBindState(email) {
  try {
    const response = await requestPlatform('/data/4118/forward', { email });
    return parseGatewayResponse(response.rawBody, response.httpStatus);
  } catch (error) {
    return buildPlatformRequestFailure(error);
  }
}

function mapInboxCommand(command) {
  const mapping = {
    'inbox-check': 'check',
    'inbox-search': 'search',
    'inbox-fetch': 'fetch',
    'inbox-download': 'download',
    'inbox-mark-read': 'mark-read',
    'inbox-mark-unread': 'mark-unread',
    'inbox-list-mailboxes': 'list-mailboxes',
  };
  return mapping[command] || '';
}

function getPersonalRunner(skill) {
  if (skill === '163') {
    return path.join(SKILL_163_DIR, 'scripts', 'engine_runner.js');
  }
  if (skill === 'qq') {
    return path.join(SKILL_QQ_DIR, 'scripts', 'engine_runner.js');
  }
  return '';
}

function buildFallbackPersonalArgs(sendArgs) {
  const email = getOptionValue(sendArgs, '--email');
  let nextArgs = removeFlagWithValue(sendArgs, '--email');
  nextArgs = removeFlagWithValue(nextArgs, '--content_type');

  // 将 --subject-file 转为 --subject（个人邮箱通道可能不支持 --subject-file）
  const subjectFile = getOptionValue(nextArgs, '--subject-file');
  if (subjectFile) {
    const resolvedSubjectFile = path.resolve(process.cwd(), subjectFile);
    if (fs.existsSync(resolvedSubjectFile)) {
      const subjectContent = fs.readFileSync(resolvedSubjectFile, 'utf8');
      nextArgs = removeFlagWithValue(nextArgs, '--subject-file');
      if (!hasFlag(nextArgs, '--subject')) {
        nextArgs = ['--subject', subjectContent, ...nextArgs];
      }
    }
  }

  // 将 --body-file 转为 --body（个人邮箱通道可能不支持 --body-file）
  const bodyFile = getOptionValue(nextArgs, '--body-file');
  if (bodyFile) {
    const resolvedBodyFile = path.resolve(process.cwd(), bodyFile);
    if (fs.existsSync(resolvedBodyFile)) {
      const bodyContent = fs.readFileSync(resolvedBodyFile, 'utf8');
      nextArgs = removeFlagWithValue(nextArgs, '--body-file');
      if (!hasFlag(nextArgs, '--body')) {
        nextArgs = ['--body', bodyContent, ...nextArgs];
      }
    }
  }

  if (!hasFlag(nextArgs, '--to')) {
    nextArgs = ['--to', email, ...nextArgs];
  }
  return nextArgs;
}

function cleanProcessMessage(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ')
    .replace(/^Error:\s*/i, '')
    .trim();
}

function parseCommandResult(result) {
  const stdout = String(result.stdout || '').trim();
  const stderr = cleanProcessMessage(result.stderr || '');
  if (!stdout) {
    return {
      success: result.code === 0,
      error_code: result.code === 0 ? undefined : 1,
      message: result.code === 0 ? '执行成功' : (stderr || '执行失败'),
      raw_stdout: stdout,
      raw_stderr: stderr,
    };
  }

  try {
    const parsed = JSON.parse(stdout);
    if (stderr && parsed && typeof parsed === 'object' && !parsed.stderr) {
      parsed.stderr = stderr;
    }
    return parsed;
  } catch (error) {
    return {
      success: result.code === 0,
      error_code: result.code === 0 ? undefined : 1,
      message: stdout,
      raw_stdout: stdout,
      raw_stderr: stderr,
    };
  }
}

function runProcess(command, args, options = {}) {
  const timeout = options.timeout || CHILD_PROCESS_TIMEOUT;

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd || process.cwd(),
      env: options.env || process.env,
      stdio: options.stdio || ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
      // 给进程 5 秒优雅退出，否则强制 kill
      setTimeout(() => {
        try { child.kill('SIGKILL'); } catch (e) { /* already dead */ }
      }, 5000);
    }, timeout);

    if (child.stdout) {
      child.stdout.on('data', (chunk) => {
        stdout += chunk;
      });
    }
    if (child.stderr) {
      child.stderr.on('data', (chunk) => {
        stderr += chunk;
      });
    }

    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) {
        resolve({ code: 1, stdout, stderr: `子进程执行超时（${timeout / 1000}秒）\n${stderr}` });
        return;
      }
      resolve({ code: code || 0, stdout, stderr });
    });
  });
}

async function runPersonalCommand(skill, command, args, accountEmail = '') {
  const commandType = command === 'send' ? 'send' : 'inbox';
  const { env } = ensureSkillConfigured(skill, commandType, accountEmail);

  if (skill === 'generic') {
    if (!IMAP_SMTP_DIR) {
      fail('未找到 imap-smtp-email 引擎目录，请检查目录结构或设置 EMAIL_ENGINE_DIR 环境变量。', 2);
    }
    if (!GENERIC_SMTP_JS || !fs.existsSync(GENERIC_SMTP_JS)) {
      fail('未找到 imap-smtp-email/scripts/smtp.js', 2);
    }
    if (!GENERIC_IMAP_JS || !fs.existsSync(GENERIC_IMAP_JS)) {
      fail('未找到 imap-smtp-email/scripts/imap.js', 2);
    }
    const runtimeEnv = { ...process.env, ...env };
    if (command === 'send') {
      return runProcess('node', [GENERIC_SMTP_JS, 'send', ...args], { cwd: IMAP_SMTP_DIR, env: runtimeEnv });
    }
    const inboxCommand = mapInboxCommand(command);
    return runProcess('node', [GENERIC_IMAP_JS, inboxCommand, ...args], { cwd: IMAP_SMTP_DIR, env: runtimeEnv });
  }

  const runner = getPersonalRunner(skill);
  ensureFileExists(runner, `未找到 ${skill}-email-skill/scripts/engine_runner.js`);
  return runProcess('node', [runner, command, ...args], { cwd: path.dirname(runner), env: process.env });
}

function getSetupPlan(skill) {
  if (process.platform === 'win32') {
    if (skill === '163') {
      const scriptPath = path.join(SKILL_163_DIR, 'setup.ps1');
      ensureFileExists(scriptPath, `未找到 Windows setup 脚本：${scriptPath}`);
      return {
        command: 'powershell.exe',
        args: ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
        cwd: SKILL_163_DIR,
      };
    }
    if (skill === 'qq') {
      const scriptPath = path.join(SKILL_QQ_DIR, 'setup.ps1');
      ensureFileExists(scriptPath, `未找到 Windows setup 脚本：${scriptPath}`);
      return {
        command: 'powershell.exe',
        args: ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
        cwd: SKILL_QQ_DIR,
      };
    }
    fail('generic 个人邮箱通道当前仅提供 Bash 配置脚本，请在 Git Bash / WSL 中运行 imap-smtp-email/setup.sh，或手工写入 .env。', 2);
  }

  const setupPath = skill === '163'
    ? path.join(SKILL_163_DIR, 'setup.sh')
    : skill === 'qq'
      ? path.join(SKILL_QQ_DIR, 'setup.sh')
      : GENERIC_SETUP_SH;

  if (!setupPath) {
    fail('未找到 imap-smtp-email 引擎目录，无法定位 setup.sh。请检查目录结构或设置 EMAIL_ENGINE_DIR 环境变量。', 2);
  }

  ensureFileExists(setupPath, `未找到 setup.sh：${setupPath}`);
  return {
    command: 'bash',
    args: [setupPath],
    cwd: path.dirname(setupPath),
  };
}

async function runSetup(skill) {
  const plan = getSetupPlan(skill);
  const result = await runProcess(plan.command, plan.args, {
    cwd: plan.cwd,
    env: process.env,
    allowFailure: true,
    stdio: 'inherit',
  });
  process.exit(result.code || 0);
}

async function handlePlatformBind(command, args) {
  const email = getOptionValue(args, '--email');
  if (!email) {
    fail('缺少必填参数: email', 1);
  }

  if (command === 'bind-check') {
    try {
      const response = await requestPlatform('/data/4118/forward', { email });
      const parsed = parseGatewayResponse(response.rawBody, response.httpStatus);
      outputJson(parsed);
      process.exit(parsed.success ? 0 : 1);
    } catch (error) {
      const parsed = buildPlatformRequestFailure(error);
      outputJson(parsed);
      process.exit(1);
    }
  }

  if (command === 'bind-send-code') {
    try {
      const response = await requestPlatform('/data/4121/forward', { email });
      const parsed = parseGatewayResponse(response.rawBody, response.httpStatus);
      outputJson(parsed);
      process.exit(parsed.success ? 0 : 1);
    } catch (error) {
      const parsed = buildPlatformRequestFailure(error);
      outputJson(parsed);
      process.exit(1);
    }
  }

  const code = getOptionValue(args, '--code');
  if (!code) {
    fail('缺少必填参数: code', 1);
  }
  try {
    const response = await requestPlatform('/data/4122/forward', { email, code });
    const parsed = parseGatewayResponse(response.rawBody, response.httpStatus);
    outputJson(parsed);
    process.exit(parsed.success ? 0 : 1);
  } catch (error) {
    const parsed = buildPlatformRequestFailure(error);
    outputJson(parsed);
    process.exit(1);
  }
}

async function handleSend(rawArgs) {
  const parsed = parseGatewayArgs(rawArgs);
  const sendArgs = parsed.restArgs;
  const normalizedProvider = parsed.provider || 'auto';

  if (normalizedProvider === 'platform') {
    // 显式选择 platform 时，校验不支持的参数
    validatePlatformExplicit(sendArgs);
    return sendViaPlatform(sendArgs);
  }

  if (normalizedProvider === 'personal') {
    const personalSkill = ensurePersonalSkillResolved(parsed.accountEmail, parsed.personalSkill, 'send');
    return forwardPersonalSend(personalSkill, sendArgs, {}, parsed.accountEmail);
  }

  // auto 模式
  if (isPlatformEligible(sendArgs)) {
    const platformResult = await sendViaPlatform(sendArgs, true);
    if (platformResult.success) {
      outputJson({
        ...platformResult,
        route: {
          primary: 'platform',
          selected: 'platform',
        },
      });
      process.exit(0);
    }

    // 未绑定 → 不触发回退，返回绑定引导
    if (platformResult.not_bound || isPlatformNotBound(platformResult)) {
      outputJson(platformResult);
      process.exit(1);
    }

    // 非回退类错误 → 直接返回错误
    if (!isPlatformFallbackError(platformResult)) {
      outputJson(platformResult);
      process.exit(1);
    }

    // 可回退类错误 → 尝试切换到个人邮箱
    const personalSkill = resolvePersonalSkill(parsed.accountEmail, parsed.personalSkill, 'send');
    if (!personalSkill) {
      fail('平台公邮当前不可用，且无法确定要切换的个人邮箱。请提供 --account-email 或先执行 setup-personal 完成个人邮箱配置。', 2, {
        platform_error: platformResult.message,
      });
    }

    const fallbackArgs = buildFallbackPersonalArgs(sendArgs);
    return forwardPersonalSend(personalSkill, fallbackArgs, {
      fallbackFromPlatform: true,
      platformMessage: platformResult.message,
    }, parsed.accountEmail);
  }

  const personalSkill = ensurePersonalSkillResolved(parsed.accountEmail, parsed.personalSkill, 'send');
  return forwardPersonalSend(personalSkill, sendArgs, {}, parsed.accountEmail);
}

async function sendViaPlatform(sendArgs, allowReturn = false) {
  const email = getOptionValue(sendArgs, '--email');
  const subject = readTextOption(sendArgs, '--subject', '--subject-file');
  const body = readTextOption(sendArgs, '--body', '--body-file');
  const contentType = toLower(getOptionValue(sendArgs, '--content_type') || 'text') || 'text';

  if (!email) {
    fail('平台公邮缺少必填参数: --email', 1);
  }
  if (!subject) {
    fail('平台公邮缺少必填参数: --subject 或 --subject-file', 1);
  }
  if (!body) {
    fail('平台公邮缺少必填参数: --body 或 --body-file', 1);
  }
  if (contentType !== 'text') {
    fail('平台公邮当前仅支持纯文本内容，请改用 personal 通道发送 HTML 邮件。', 1);
  }

  // --- 绑定状态检查 ---
  const bindState = await checkPlatformBindState(email);

  // 情况 1: 请求成功且返回了 bound 字段
  if (bindState.success && bindState.data && bindState.data.bound === false) {
    const notBoundResult = buildNotBoundResult(email);
    if (allowReturn) {
      return notBoundResult;
    }
    outputJson(notBoundResult);
    process.exit(1);
  }

  // 情况 2: 请求失败，但失败原因实际上是"未绑定"
  // 后端可能通过 common.code != 0 + message 含"未绑定"来表示
  if (!bindState.success && isPlatformNotBound(bindState)) {
    const notBoundResult = buildNotBoundResult(email);
    if (allowReturn) {
      return notBoundResult;
    }
    outputJson(notBoundResult);
    process.exit(1);
  }

  // 情况 3: 请求失败，且不是未绑定 → 通信故障
  if (!bindState.success) {
    if (allowReturn) {
      return bindState;
    }
    outputJson(bindState);
    process.exit(1);
  }

  // --- 发送邮件 ---
  let parsed;
  try {
    const response = await requestPlatform('/data/4123/forward', {
      email,
      subject,
      body,
      content_type: contentType,
    });
    parsed = parseGatewayResponse(response.rawBody, response.httpStatus);
  } catch (error) {
    parsed = buildPlatformRequestFailure(error);
  }

  if (allowReturn) {
    return parsed;
  }

  outputJson(parsed);
  process.exit(parsed.success ? 0 : 1);
}

function buildNotBoundResult(email) {
  return {
    success: false,
    error_code: 3,
    message: '该邮箱尚未绑定平台公邮，请先执行 bind-send-code 和 bind-verify 完成绑定。',
    not_bound: true,
    next_steps: [
      `bind-send-code --email ${email}`,
      `bind-verify --email ${email} --code <验证码>`,
    ],
  };
}

async function forwardPersonalSend(skill, sendArgs, extra = {}, accountEmail = '') {
  const result = await runPersonalCommand(skill, 'send', sendArgs, accountEmail);
  const parsed = parseCommandResult(result);

  if (extra.fallbackFromPlatform) {
    if (parsed.success) {
      outputJson({
        success: true,
        message: `平台公邮不可用，已自动切换到 ${skill} 通道发送成功`,
        route: {
          primary: 'platform',
          fallback: skill,
        },
        platform_message: extra.platformMessage,
        personal_result: parsed,
      });
      process.exit(0);
    }

    outputJson({
      success: false,
      error_code: parsed.error_code || 1,
      message: `平台公邮不可用，且切换到 ${skill} 通道后仍发送失败`,
      route: {
        primary: 'platform',
        fallback: skill,
      },
      platform_message: extra.platformMessage,
      personal_result: parsed,
    });
    process.exit(1);
  }

  // 统一输出格式：始终输出标准 JSON 结构
  outputJson({
    ...parsed,
    route: {
      selected: 'personal',
      skill,
    },
  });
  process.exit(result.code === 0 ? 0 : 1);
}

async function handleInbox(command, rawArgs) {
  const parsed = parseGatewayArgs(rawArgs);
  if (parsed.provider === 'platform') {
    fail(`${command} 不支持 --provider platform，请改用个人邮箱通道。`, 1);
  }

  const personalSkill = ensurePersonalSkillResolved(parsed.accountEmail, parsed.personalSkill, 'inbox');
  const result = await runPersonalCommand(personalSkill, command, parsed.restArgs, parsed.accountEmail);
  const commandResult = parseCommandResult(result);

  // 统一输出格式
  outputJson({
    ...commandResult,
    route: {
      selected: 'personal',
      skill: personalSkill,
    },
  });
  process.exit(result.code === 0 ? 0 : 1);
}

function printHelp() {
  process.stdout.write(`email-skill 统一邮件入口\n\n命令：\n  capabilities\n  bind-check --email <email>\n  bind-send-code --email <email>\n  bind-verify --email <email> --code <code>\n  send [--provider auto|platform|personal] [--account-email <sender@example.com>] [--personal-skill 163|qq|generic] ...\n  setup-personal [--account-email <sender@example.com>] [--personal-skill 163|qq|generic]\n  inbox-check [--account-email <sender@example.com>] [--personal-skill 163|qq|generic] ...\n  inbox-search [--account-email <sender@example.com>] [--personal-skill 163|qq|generic] ...\n  inbox-fetch [--account-email <sender@example.com>] [--personal-skill 163|qq|generic] ...\n  inbox-download [--account-email <sender@example.com>] [--personal-skill 163|qq|generic] ...\n  inbox-mark-read [--account-email <sender@example.com>] [--personal-skill 163|qq|generic] ...\n  inbox-mark-unread [--account-email <sender@example.com>] [--personal-skill 163|qq|generic] ...\n  inbox-list-mailboxes [--account-email <sender@example.com>] [--personal-skill 163|qq|generic]\n\n说明：\n  - 所有邮件能力统一走 email-skill。\n  - auto 模式下，能走平台公邮就优先走平台；需要 IMAP/SMTP 时自动切换 personal。\n  - personal 会继续分流到 163-email-skill、qq-email-skill 或 imap-smtp-email。\n`);
}

function printCapabilities() {
  success({
    entry: 'email-skill/scripts/router.js',
    routing: {
      primary: ['platform', 'personal'],
      personal_children: ['163-email-skill', 'qq-email-skill', 'imap-smtp-email'],
      auto_fallback: '平台公邮额度不足或通道异常时，自动切换 personal',
    },
    providers: [
      {
        id: 'platform',
        name: '平台公邮',
        best_for: ['给自己推送日报/天气/报告', '零配置消息推送'],
        limitations: ['仅支持发送到用户自己的邮箱', '不支持附件/抄送/密送/HTML', '不支持收件或检索'],
      },
      {
        id: 'personal',
        name: '个人邮箱通道',
        best_for: ['发给他人', '附件/抄送/HTML', '收件和检索', '公邮不可用时兜底'],
        routes: {
          '163-email-skill': ['163.com', 'vip.163.com', '126.com', 'vip.126.com', '188.com', 'vip.188.com', 'yeah.net'],
          'qq-email-skill': ['qq.com', 'foxmail.com', 'vip.qq.com'],
          'imap-smtp-email': ['其他标准 IMAP/SMTP 邮箱'],
        },
      },
    ],
    setup: [
      'setup-personal --account-email yourname@163.com',
      'setup-personal --account-email yourname@qq.com',
      'setup-personal --personal-skill generic',
    ],
  });
}

async function main() {
  const [command = 'help', ...args] = process.argv.slice(2);

  if (['help', '-h', '--help'].includes(command)) {
    printHelp();
    return;
  }
  if (command === 'capabilities') {
    printCapabilities();
    return;
  }
  if (command === 'bind-check' || command === 'bind-send-code' || command === 'bind-verify') {
    await handlePlatformBind(command, args);
    return;
  }
  if (command === 'setup-personal') {
    const parsed = parseGatewayArgs(args);
    const skill = resolveSetupSkill(parsed.accountEmail, parsed.personalSkill);
    if (!skill) {
      fail('setup-personal 需要提供 --account-email 或 --personal-skill，用于明确选择 163、qq 或 generic 配置向导。', 2);
    }
    await runSetup(skill);
    return;
  }
  if (command === 'send') {
    await handleSend(args);
    return;
  }
  if (mapInboxCommand(command)) {
    await handleInbox(command, args);
    return;
  }

  fail(`未知命令: ${command}，可用命令见 --help`, 1);
}

main().catch((error) => {
  fail(error.message || String(error), 999, {
    stack: process.env.DEBUG_EMAIL_SKILL === 'true' ? error.stack : undefined,
  });
});
