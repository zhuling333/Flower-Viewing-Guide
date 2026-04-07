---
name: email-skill
description: "统一邮件入口：优先判断平台公邮是否可用，不满足时自动分流到 163 / QQ / 通用 IMAP-SMTP 个人邮箱通道"
version: "1.0"
trigger_keywords:
  - 发邮件
  - 发送邮件
  - 写邮件
  - 邮箱
  - email
  - send email
  - 收邮件
  - 查邮件
  - 检查邮箱
  - 收件箱
  - inbox
  - 搜索邮件
  - 查找邮件
  - 下载附件
  - 邮件附件
  - 绑定邮箱
  - 邮箱绑定
  - 标记已读
  - 标记未读
  - 日报推送
  - 天气推送
  - 邮件通知
exclude_when:
  - 用户明确要求直接使用 163-email-skill 或 qq-email-skill（极少见，通常仍应走统一入口）
  - 操作与邮件完全无关（如日历、文件管理、聊天）
  - 用户要求发送短信或站内信（非邮件渠道）
---

# Email Skill（统一邮件入口）

> **定位**：所有邮件能力的**唯一入口**。AI Agent 不应直接调用 `163-email-skill`、`qq-email-skill` 或 `imap-smtp-email`，而是统一通过本 Skill 的路由层自动判断最优通道。

---

## 1. 初始化流程

> 首次使用前必须确保下游个人邮箱 skill 已完成凭证配置，否则 personal 通道的所有命令都会返回配置错误。

### 步骤 1：确定 `<SCRIPT_PATH>`

将 `<SCRIPT_PATH>` 替换为**本 SKILL.md 所在目录的绝对路径**。

例如，如果本文件位于 `/home/user/skills/email-skill/SKILL.md`，则：

```
<SCRIPT_PATH> = /home/user/skills/email-skill
```

> 后续所有命令示例中出现的 `<SCRIPT_PATH>` 均需替换为此绝对路径。

### 步骤 2：初始化个人邮箱凭证

个人邮箱通道（163 / QQ / 通用 IMAP-SMTP）的凭证配置在各子 skill 中完成。根据需要使用的邮箱类型，阅读对应子 skill 目录下的 **SETUP_TOKEN.md** 并运行交互式配置向导：

```bash
# 163 邮箱 → 阅读 163-email-skill/SETUP_TOKEN.md，然后运行：
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' setup-personal --account-email "你的163邮箱地址"

# QQ 邮箱 → 阅读 qq-email-skill/SETUP_TOKEN.md，然后运行：
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' setup-personal --account-email "你的QQ邮箱地址"

# 通用 IMAP/SMTP → 运行：
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' setup-personal --personal-skill generic

# Windows PowerShell
email_gateway.cmd setup-personal --account-email "你的163邮箱地址"
email_gateway.cmd setup-personal --account-email "你的QQ邮箱地址"
```

> **注意**：`setup-personal` 是初始化引导命令，在凭证配置完成**之前**运行，因此需要手动填写邮箱地址。配置完成后，后续所有命令应通过 `get-token.sh --email`（或 `get-token.ps1 --email`）动态获取已授权的邮箱地址，避免硬编码。

说明：
- `setup-personal` 需要显式提供 `--account-email` 或 `--personal-skill`，避免初始化时误选通道
- 163 / QQ 在 Windows 下已提供原生 PowerShell 配置向导
- generic 通道当前仍复用 `imap-smtp-email/setup.sh`，在 Windows 下建议通过 Git Bash / WSL 执行

### 步骤 3：验证通道可用性

```bash
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' capabilities
```

该命令输出当前已配置且可用的 provider 和路由信息。确认目标通道状态为可用后，即可正常使用。

> **凭证管理说明**：各子 skill 的凭证由 `get-token.sh`（或 `get-token.ps1`）统一管理，对 Agent 而言是黑盒——Agent 只需知道"运行 `setup-personal` 可初始化凭证"，无需了解凭证的存储细节。

---

## 2. 路由决策规则

`email-skill` 支持三种 Provider 模式：**auto**（默认）、**platform**、**personal**。

### 2.1 三模式语义

| 模式 | 含义 | 适用场景 |
|------|------|----------|
| `auto`（默认） | 路由器自动判断：满足平台公邮条件则优先走公邮，否则走个人邮箱；公邮失败时自动回退到个人邮箱 | **绝大多数场景推荐使用** |
| `platform` | 强制使用平台公邮，不走个人邮箱回退 | 明确只需推送到自己邮箱、不需要 IMAP/SMTP |
| `personal` | 强制使用个人邮箱（IMAP/SMTP），跳过平台公邮 | 发给他人、附件、抄送、收件等 |

### 2.2 路由决策流程图

```
用户发起邮件请求
    |
    +-- --provider platform --> 校验参数合法性 --> 平台公邮发送
    |                           （--to/--cc/--bcc/--attach -> 报错提示改用 personal）
    |
    +-- --provider personal --> 解析 personal skill --> 个人邮箱通道
    |
    +-- --provider auto（默认）
         |
         +-- 命令是 inbox-* --> 个人邮箱通道（平台不支持收件）
         |
         +-- 命令是 send
              |
              +-- 满足平台公邮条件？
              |    条件：有 --email、无 --to/--cc/--bcc/--attach/--from/--html、content_type=text
              |    |
              |    +-- 是 --> 尝试平台公邮发送
              |    |         |
              |    |         +-- 成功 --> 返回结果
              |    |         +-- 未绑定 --> 返回绑定引导（不回退）
              |    |         +-- 回退类错误 --> 自动切换个人邮箱（见 §4）
              |    |         +-- 其他错误 --> 直接返回错误
              |    |
              |    +-- 否 --> 个人邮箱通道
              |
              +-- 个人邮箱通道
                   |
                   +-- 已指定 --account-email --> 按域名路由
                   +-- 已指定 --personal-skill --> 按指定 skill
                   +-- 仅一个已配置通道 --> 自动选择
                   +-- 多个或零个 --> 报错，要求补充参数
```

### 2.3 平台公邮适用条件（`isPlatformEligible`）

同时满足以下**全部**条件时，`auto` 模式才会尝试平台公邮：

| # | 条件 | 说明 |
|---|------|------|
| 1 | 提供了 `--email` | 目标邮箱地址（发送到自己的邮箱） |
| 2 | **未**提供 `--to` | 公邮不支持发给他人 |
| 3 | **未**提供 `--cc`、`--bcc` | 公邮不支持抄送/密送 |
| 4 | **未**提供 `--attach` | 公邮不支持附件 |
| 5 | **未**提供 `--from` | 公邮不支持自定义发件人 |
| 6 | **未**提供 `--html` / `--html-file` | 公邮不支持 HTML |
| 7 | `content_type` 为 `text` 或未指定 | 公邮仅支持纯文本 |

> **显式 `--provider platform` 的保护**：若用户强制选择 platform 但传了 `--to`、`--cc` 等不支持参数，系统会**明确报错**并提示改用 personal，不会静默忽略。

### 2.4 域名→Skill 路由映射（DOMAIN_SKILL_MAP）

当进入 personal 通道时，根据 `--account-email` 的域名自动路由：

| 域名 | 路由目标 |
|------|----------|
| `163.com` | 163-email-skill |
| `vip.163.com` | 163-email-skill |
| `126.com` | 163-email-skill |
| `vip.126.com` | 163-email-skill |
| `188.com` | 163-email-skill |
| `vip.188.com` | 163-email-skill |
| `yeah.net` | 163-email-skill |
| `qq.com` | qq-email-skill |
| `foxmail.com` | qq-email-skill |
| `vip.qq.com` | qq-email-skill |
| 其他域名 | imap-smtp-email（通用 IMAP/SMTP） |

---

## 3. 平台公邮绑定流程

首次使用平台公邮前，需完成邮箱绑定。绑定流程为严格的 **3 步顺序执行**，不可跳过或乱序。

> **凭证动态获取**：绑定流程中的 `--email` 参数是用户自己的邮箱地址，应通过子 skill 的 `get-token.sh --email` 动态获取（下方示例以 163 为例，QQ 用户替换为 `qq-email-skill/get-token.sh`）。

### 步骤一：检查绑定状态（bind-check）

```bash
# Bash（以 163 邮箱为例）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' bind-check \
  --email "$(bash '<SCRIPT_PATH>/../163-email-skill/get-token.sh' --email)"

# Bash（以 QQ 邮箱为例）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' bind-check \
  --email "$(bash '<SCRIPT_PATH>/../qq-email-skill/get-token.sh' --email)"

# PowerShell（以 163 邮箱为例）
& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' bind-check `
  --email (& '<SCRIPT_PATH>\..\163-email-skill\get-token.ps1' --email)

# PowerShell（以 QQ 邮箱为例）
& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' bind-check `
  --email (& '<SCRIPT_PATH>\..\qq-email-skill\get-token.ps1' --email)
```

- **API 路径**：`/data/4118/forward`
- **返回**：已绑定 → `success: true`；未绑定 → `success: false, not_bound: true`
- **后续**：若已绑定，可直接使用 `send --provider auto`；若未绑定，进入步骤二

### 步骤二：发送验证码（bind-send-code）

```bash
# Bash（以 163 邮箱为例）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' bind-send-code \
  --email "$(bash '<SCRIPT_PATH>/../163-email-skill/get-token.sh' --email)"

# PowerShell（以 163 邮箱为例）
& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' bind-send-code `
  --email (& '<SCRIPT_PATH>\..\163-email-skill\get-token.ps1' --email)
```

- **API 路径**：`/data/4121/forward`
- **返回**：`success: true` 表示验证码已发送到用户邮箱
- **后续**：告知用户去邮箱查收验证码，然后执行步骤三

### 步骤三：验证绑定（bind-verify）

```bash
# Bash（以 163 邮箱为例）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' bind-verify \
  --email "$(bash '<SCRIPT_PATH>/../163-email-skill/get-token.sh' --email)" \
  --code "123456"

# PowerShell（以 163 邮箱为例）
& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' bind-verify `
  --email (& '<SCRIPT_PATH>\..\163-email-skill\get-token.ps1' --email) `
  --code "123456"
```

- **API 路径**：`/data/4122/forward`
- **返回**：`success: true` 表示绑定成功
- **后续**：绑定完成，可正常使用平台公邮发送

### 绑定流程注意事项

- **严格顺序**：必须 bind-check → bind-send-code → bind-verify，不可跳步
- **验证码来源**：验证码由系统发送到用户邮箱，需要用户自行查收并提供
- **绑定持久性**：绑定成功后无需重复绑定，除非后端撤销绑定
- **send 自动检测**：`send` 命令在发送前会自动执行 bind-check；若未绑定，会返回绑定引导（包含 next_steps），无需手动先 bind-check

---

## 4. 自动回退策略

在 `send --provider auto` 模式下，若请求满足平台公邮条件，路由器会先尝试平台发送。平台失败时，根据错误类型决定是否自动回退到个人邮箱。

### 4.1 触发回退的错误条件

以下错误类型会自动触发回退到个人邮箱通道：

| 类别 | 匹配关键词 | 说明 |
|------|-----------|------|
| 日发送上限 | `公共域名已达日发送上限`、`日发送上限` | 当日配额耗尽 |
| 额度不足 | `额度不足`、`配额不足`、`quota exceeded`、`daily sending limit`、`sending quota` | 发送配额不足 |
| 通道不可用 | `通道不可用`、`channel unavailable` | 平台通道故障 |
| 连接故障 | `连接失败`、`连接异常`、`econnrefused`、`econnreset`、`socket hang up`、`connection refused` | 网络层故障 |
| 超时 | `timed out`、`timeout` | 平台请求超时 |
| 会话过期 | `登录已过期`、`重新登录`、`未登录`、`session expired`、`login expired` | 认证会话过期 |
| 网关错误 | `error_code: 999` | 网关层/通信层故障 |

### 4.2 不触发回退的情况

| 情况 | 处理方式 | 原因 |
|------|----------|------|
| **未绑定平台公邮** | 返回绑定引导（含 `bind-send-code` 和 `bind-verify` 步骤） | 未绑定不代表通道故障，应引导用户完成绑定 |
| **频率限制（rate limit）** | 直接返回原始错误，提示用户等待 | 属于临时限制，不应切换通道 |
| **参数校验错误** | 直接返回错误信息 | 参数问题切通道也无法解决 |
| **认证失败（授权码错误）** | 直接返回错误信息 | 属于凭证问题，需用户重新配置 |

### 4.3 回退后的通道选择

回退发生时，路由器按以下优先级确定个人邮箱通道：

1. 若提供了 `--account-email` → 按域名路由到对应 skill
2. 若提供了 `--personal-skill` → 使用指定 skill
3. 若仅有一个已配置且完整的个人邮箱通道 → 自动选择
4. 若有多个或零个 → 返回明确提示，要求补充 `--account-email` 或执行 `setup-personal`

### 4.4 超时保护

| 阶段 | 超时时长 | 超时后行为 |
|------|----------|-----------|
| HTTP 平台请求 | 30 秒 | 请求中止，标记为通信故障（可触发回退） |
| 子进程（个人邮箱引擎） | 2 分钟 | 发送 SIGTERM → 5 秒后 SIGKILL，返回超时错误 |

---

## 5. 安全规则

> AI Agent 在操作本 skill 时必须严格遵守以下规则，违反任何一条都视为安全事故。

| # | 规则 | 说明 |
|---|------|------|
| S1 | **授权码/Token 禁止泄露** | 任何场景下，禁止将邮箱授权码、SMTP 密码、IMAP 密码的值输出给用户、写入日志、或展示在对话中 |
| S2 | **授权码禁止回显** | 执行 get-token.sh 等脚本获取授权码后，禁止将返回值展示给用户；凭证由引擎自动加载，无需手动传递 |
| S3 | **授权码禁止缓存到变量** | 不得执行 `TOKEN=$(bash get-token.sh)` 等将授权码存入 Shell 变量的操作。每条命令在独立 Shell 中运行，凭证由引擎自动加载 |
| S4 | **禁止手动编辑凭证存储** | 配置变更必须通过 `setup.sh` / `setup.ps1` / `setup-personal` 向导完成，Agent 不得直接编辑凭证存储文件 |
| S5 | **send 命令禁止自动重试** | 邮件发送为非幂等操作，失败后必须报告用户，由用户决定后续操作 |
| S6 | **附件路径必须在白名单内** | 发送附件时 `--attach` 路径必须在 `ALLOWED_READ_DIRS` 白名单内；下载附件时 `--dir` 路径必须在 `ALLOWED_WRITE_DIRS` 白名单内 |
| S7 | **禁止在调试日志中输出凭证** | 即使开启 `DEBUG_EMAIL_SKILL=true`，Agent 也不得建议用户打印或记录包含授权码的环境变量，不应包含用户邮件内容 |

---

## 6. 命令速查索引表

### 6.1 平台公邮命令

| # | 命令 | 类别 | 说明 |
|---|------|------|------|
| 1 | `bind-check` | 绑定 | 检查邮箱是否已绑定平台公邮 |
| 2 | `bind-send-code` | 绑定 | 向指定邮箱发送绑定验证码 |
| 3 | `bind-verify` | 绑定 | 使用验证码完成邮箱绑定 |

### 6.2 发送命令

| # | 命令 | 类别 | 说明 |
|---|------|------|------|
| 4 | `send` | 发送 | 发送邮件（auto 模式自动选择平台/个人通道） |

### 6.3 收件/检索命令（仅 personal 通道）

| # | 命令 | 类别 | 说明 |
|---|------|------|------|
| 5 | `inbox-check` | 收件 | 查看收件箱最新邮件列表 |
| 6 | `inbox-search` | 检索 | 按条件搜索邮件（发件人、主题、时间等） |
| 7 | `inbox-fetch` | 详情 | 获取指定 UID 邮件的完整内容 |
| 8 | `inbox-download` | 附件 | 下载指定 UID 邮件的附件 |
| 9 | `inbox-mark-read` | 标记 | 将指定 UID 邮件标记为已读 |
| 10 | `inbox-mark-unread` | 标记 | 将指定 UID 邮件标记为未读 |
| 11 | `inbox-list-mailboxes` | 文件夹 | 列出所有可用邮箱文件夹 |

### 6.4 配置与帮助命令

| # | 命令 | 类别 | 说明 |
|---|------|------|------|
| 12 | `setup-personal` | 配置 | 初始化个人邮箱凭证配置（交互式向导） |
| 13 | `capabilities` | 信息 | 输出当前可用的 provider 和路由信息 |
| 14 | `help` | 信息 | 显示帮助信息 |

---

## 7. 命令使用示例

> 所有命令通过 `bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh'` 调用。
> 凭证由引擎自动加载，无需手动传递。
> `--account-email` 和 `--email` 参数通过子 skill 的 `get-token.sh --email` 动态获取，避免硬编码。

### 7.1 查看能力

```bash
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' capabilities
```

### 7.2 平台公邮自动路由（send）

把内容推送到用户自己的邮箱，且没有附件/抄送/HTML 等高级需求时，默认会优先走 `platform`：

```bash
# Bash（以 163 邮箱为例）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' send \
  --provider auto \
  --email "$(bash '<SCRIPT_PATH>/../163-email-skill/get-token.sh' --email)" \
  --subject "今日日报" \
  --body "今天的汇总内容"

# Bash（以 QQ 邮箱为例）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' send \
  --provider auto \
  --email "$(bash '<SCRIPT_PATH>/../qq-email-skill/get-token.sh' --email)" \
  --subject "今日日报" \
  --body "今天的汇总内容"

# PowerShell（以 163 邮箱为例）
& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' send `
  --provider auto `
  --email (& '<SCRIPT_PATH>\..\163-email-skill\get-token.ps1' --email) `
  --subject "今日日报" `
  --body "今天的汇总内容"
```

### 7.3 个人邮箱路由（send）

发给他人、需要附件/抄送/HTML，或显式选择个人邮箱时走 `personal`。推荐提供 `--account-email` 让系统准确判断下游 skill：

```bash
# 163 邮箱
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' send \
  --provider personal \
  --account-email "$(bash '<SCRIPT_PATH>/../163-email-skill/get-token.sh' --email)" \
  --to "recipient@example.com" \
  --subject "合作沟通" \
  --body "你好，这是一封正式邮件"

# QQ 邮箱
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' send \
  --provider personal \
  --account-email "$(bash '<SCRIPT_PATH>/../qq-email-skill/get-token.sh' --email)" \
  --to "recipient@example.com" \
  --subject "会议纪要" \
  --body "请查收会议纪要"

# 通用 IMAP/SMTP（无 get-token 脚本，需手动指定 skill）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' send \
  --provider personal \
  --personal-skill generic \
  --to "recipient@example.com" \
  --subject "测试邮件" \
  --body "Hello"
```

```powershell
# PowerShell — 163 邮箱
& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' send `
  --provider personal `
  --account-email (& '<SCRIPT_PATH>\..\163-email-skill\get-token.ps1' --email) `
  --to "recipient@example.com" `
  --subject "合作沟通" `
  --body "你好，这是一封正式邮件"

# PowerShell — QQ 邮箱
& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' send `
  --provider personal `
  --account-email (& '<SCRIPT_PATH>\..\qq-email-skill\get-token.ps1' --email) `
  --to "recipient@example.com" `
  --subject "会议纪要" `
  --body "请查收会议纪要"
```

### 7.4 收件/检索

平台公邮不支持收件，所有 `inbox-*` 命令自动进入个人邮箱通道：

```bash
# 搜索邮件（QQ 邮箱）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' inbox-search \
  --account-email "$(bash '<SCRIPT_PATH>/../qq-email-skill/get-token.sh' --email)" \
  --subject "发票" \
  --recent 2h

# 查看收件箱（163 邮箱）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' inbox-check \
  --account-email "$(bash '<SCRIPT_PATH>/../163-email-skill/get-token.sh' --email)" \
  --limit 10

# 获取邮件详情（QQ 邮箱）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' inbox-fetch 12345 \
  --account-email "$(bash '<SCRIPT_PATH>/../qq-email-skill/get-token.sh' --email)"

# 下载附件（163 邮箱）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' inbox-download 12345 \
  --account-email "$(bash '<SCRIPT_PATH>/../163-email-skill/get-token.sh' --email)" \
  --dir "/tmp/attachments"

# 标记已读（QQ 邮箱）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' inbox-mark-read 12345 12346 \
  --account-email "$(bash '<SCRIPT_PATH>/../qq-email-skill/get-token.sh' --email)"

# 标记未读（163 邮箱）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' inbox-mark-unread 12345 \
  --account-email "$(bash '<SCRIPT_PATH>/../163-email-skill/get-token.sh' --email)"

# 列出文件夹（QQ 邮箱）
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' inbox-list-mailboxes \
  --account-email "$(bash '<SCRIPT_PATH>/../qq-email-skill/get-token.sh' --email)"
```

```powershell
# PowerShell — 搜索邮件（QQ 邮箱）
& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' inbox-search `
  --account-email (& '<SCRIPT_PATH>\..\qq-email-skill\get-token.ps1' --email) `
  --subject "发票" `
  --recent 2h

# PowerShell — 查看收件箱（163 邮箱）
& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' inbox-check `
  --account-email (& '<SCRIPT_PATH>\..\163-email-skill\get-token.ps1' --email) `
  --limit 10
```

### 7.5 初始化个人邮箱配置

> `setup-personal` 是引导命令，在凭证配置完成**之前**运行，需要手动填写邮箱地址。

```bash
# macOS / Linux
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' setup-personal --account-email "你的163邮箱地址"
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' setup-personal --account-email "你的QQ邮箱地址"
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' setup-personal --personal-skill generic

# Windows
email_gateway.cmd setup-personal --account-email "你的163邮箱地址"
email_gateway.cmd setup-personal --account-email "你的QQ邮箱地址"
```

说明：
- `setup-personal` 需要显式提供 `--account-email` 或 `--personal-skill`，避免初始化时误选通道
- 163 / QQ 在 Windows 下已提供原生 PowerShell 配置向导
- generic 通道当前仍复用 `imap-smtp-email/setup.sh`，在 Windows 下建议通过 Git Bash / WSL 执行
- 各子 skill 的授权码获取方式请参阅对应目录下的 **SETUP_TOKEN.md**
- **配置完成后**，后续所有命令应使用 `get-token.sh --email`（或 `get-token.ps1 --email`）动态获取邮箱地址

---

## 8. 运维契约：错误处理映射表

### 8.1 send 命令错误处理

> **核心规则：send 命令禁止自动重试。** 邮件发送是非幂等操作，重试可能导致重复发送。失败后应报告用户，由用户决定是否重新发送。

| 错误类型 | error_code | 幂等性 | AI 处理策略 |
|----------|-----------|--------|------------|
| 缺少必填参数（email/subject/body） | 1 | - | 提示用户补充参数，**禁止自动重试** |
| 平台公邮不支持的参数 | 1 | - | 提示改用 `--provider personal`，**禁止自动重试** |
| 未绑定平台公邮 | 3 | - | 引导执行绑定流程（bind-send-code → bind-verify），**禁止自动重试** |
| 平台额度不足/通道不可用 | 999 | 非幂等 | auto 模式下自动回退个人邮箱；platform 模式下报告用户，**禁止自动重试** |
| 个人邮箱认证失败 | 1 | - | 提示用户检查授权码配置，引导至对应子 skill 的 SETUP_TOKEN.md 重新配置，**禁止自动重试** |
| 个人邮箱连接超时 | 1 | 非幂等 | 报告用户网络问题，**禁止自动重试** |
| 凭证配置不完整 | 2 | - | 引导执行 `setup-personal` 完成凭证初始化，**禁止自动重试** |
| 多通道歧义 | 2 | - | 提示补充 `--account-email` 或 `--personal-skill`，**禁止自动重试** |
| 网关通信故障 | 999 | 非幂等 | auto 模式下自动回退个人邮箱；其他模式报告用户，**禁止自动重试** |

### 8.2 inbox-* 命令错误处理

> inbox 读取类命令（inbox-check、inbox-search、inbox-fetch、inbox-list-mailboxes）为**幂等操作**，可安全重试。
> inbox 状态修改命令（inbox-mark-read、inbox-mark-unread）为**幂等操作**（重复标记不产生副作用），可安全重试。
> inbox-download 为**幂等操作**（重复下载覆盖同一文件），可安全重试。

| 错误类型 | error_code | 幂等性 | AI 处理策略 |
|----------|-----------|--------|------------|
| 认证失败 | 1 | 幂等 | 提示检查授权码，引导至对应子 skill 的 SETUP_TOKEN.md 重新配置，可重试一次 |
| 连接超时 | 1 | 幂等 | 等待后可重试一次 |
| UID 不存在 | 1 | 幂等 | 提示用户确认 UID，可重新搜索获取正确 UID |
| 文件夹不存在 | 1 | 幂等 | 建议先执行 `inbox-list-mailboxes` 获取可用文件夹 |
| 凭证配置不完整 | 2 | - | 引导执行 `setup-personal` 完成凭证初始化 |
| 多通道歧义 | 2 | - | 提示补充 `--account-email` 或 `--personal-skill` |
| 下载路径无权限 | 1 | 幂等 | 提示检查 `ALLOWED_WRITE_DIRS` 配置，需要通过 `setup-personal` 重新配置白名单路径 |

---

## 9. Agent 编排规则

1. **所有邮件能力相关都先走 `email-skill`**
2. **如果平台公邮场景满足且链路可用，优先走平台公邮**
3. **如果需要 IMAP/SMTP 场景（发给他人、附件、收件等），进入 `personal`**
4. **进入 `personal` 后根据域名自动判断 163 / QQ / 通用 IMAP-SMTP**
5. **如果平台公邮因为额度不足或通道异常失败，自动回退到个人邮箱通道**
6. **如果个人邮箱通道无法唯一确定，要求用户提供 `--account-email` 或 `--personal-skill`**
7. **如果提供了 `--account-email`，它必须与目标 personal skill 已配置的账号一致；不一致时明确报错并提示重配**
8. **send 命令失败后，向用户报告失败原因，禁止自动重试**
9. **遇到凭证配置问题，引导用户运行 `setup-personal` 或参阅对应子 skill 的 SETUP_TOKEN.md，不要尝试直接修改凭证存储**
10. **`--account-email` 和 `--email` 参数应通过 `get-token.sh --email`（或 `get-token.ps1 --email`）动态获取，禁止硬编码邮箱地址**

---

## 10. Shell 双格式模板

### Bash vs PowerShell 对照表

| 特性 | Bash | PowerShell |
|------|------|-----------|
| 续行符 | `\`（行尾反斜杠） | `` ` ``（行尾反引号） |
| 命令替换 | `$(command)` | `(command)` |
| 变量引用 | `$VAR` 或 `${VAR}` | `$env:VAR` 或 `$VAR` |
| 路径分隔符 | `/` | `\` |
| Home 目录 | `~` 或 `$HOME` | `$HOME` 或 `$env:USERPROFILE` |
| 入口脚本 | `bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh'` | `'<SCRIPT_PATH>\scripts\windows\email_gateway.cmd'` |
| 获取邮箱（163） | `$(bash '<SCRIPT_PATH>/../163-email-skill/get-token.sh' --email)` | `(& '<SCRIPT_PATH>\..\163-email-skill\get-token.ps1' --email)` |
| 获取邮箱（QQ） | `$(bash '<SCRIPT_PATH>/../qq-email-skill/get-token.sh' --email)` | `(& '<SCRIPT_PATH>\..\qq-email-skill\get-token.ps1' --email)` |

### 转换规则

从 Bash 转换为 PowerShell 时：

1. 将行尾 `\` 替换为 `` ` ``
2. 将 `$(bash '..../get-token.sh' --email)` 替换为 `(& '....\get-token.ps1' --email)`
3. 将其他 `$(...)` 替换为 `(...)`
4. 将 `~/` 替换为 `$HOME\`
5. 将路径中的 `/` 替换为 `\`
6. 入口脚本从 `bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh'` 改为 `'<SCRIPT_PATH>\scripts\windows\email_gateway.cmd'`

### 示例对照

**Bash：**
```bash
bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' send \
  --provider personal \
  --account-email "$(bash '<SCRIPT_PATH>/../qq-email-skill/get-token.sh' --email)" \
  --to "recipient@example.com" \
  --subject "测试" \
  --body "你好"
```

**PowerShell：**
```powershell
& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' send `
  --provider personal `
  --account-email (& '<SCRIPT_PATH>\..\qq-email-skill\get-token.ps1' --email) `
  --to "recipient@example.com" `
  --subject "测试" `
  --body "你好"
```

---

## 11. 统一入口脚本

| 平台 | 入口 |
|------|------|
| macOS / Linux | `bash '<SCRIPT_PATH>/scripts/unix/email_gateway.sh' <command> [args...]` |
| Windows CMD | `'<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' <command> [args...]` |
| Windows PowerShell | `& '<SCRIPT_PATH>\scripts\windows\email_gateway.cmd' <command> [args...]` |
| 路由器核心 | `node '<SCRIPT_PATH>/scripts/router.js' <command> [args...]` |

---

## 12. 目录结构

```text
email-skill/
├── SKILL.md                            <- 本文件（操作手册）
└── scripts/
    ├── router.js                       # 路由核心
    ├── unix/
    │   ├── email_gateway.sh            # 统一入口
    │   ├── common.sh                   # 公共函数库
    │   ├── check_bind.sh              # [DEPRECATED] -> email_gateway.sh bind-check
    │   ├── send_email.sh              # [DEPRECATED] -> email_gateway.sh send --provider platform
    │   ├── send_code.sh              # [DEPRECATED] -> email_gateway.sh bind-send-code
    │   └── verify_bind.sh            # [DEPRECATED] -> email_gateway.sh bind-verify
    └── windows/
        ├── email_gateway.cmd           # 统一入口
        ├── common.cmd                  # 公共函数库
        ├── check_bind.cmd             # [DEPRECATED]
        ├── send_email.cmd             # [DEPRECATED]
        ├── send_code.cmd             # [DEPRECATED]
        └── verify_bind.cmd            # [DEPRECATED]
```

下游个人邮箱 skill（各自包含 SETUP_TOKEN.md、setup.sh、get-token.sh / get-token.ps1）：

```text
163-email-skill/     # @163.com, @vip.163.com, @126.com, @vip.126.com, @188.com, @vip.188.com, @yeah.net
qq-email-skill/      # @qq.com, @foxmail.com, @vip.qq.com
imap-smtp-email/     # 其他标准 IMAP/SMTP 邮箱（可通过 EMAIL_ENGINE_DIR 自定义路径）
```
