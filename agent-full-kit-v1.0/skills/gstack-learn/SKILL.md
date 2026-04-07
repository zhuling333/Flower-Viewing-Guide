# gstack 学习指南

> **gstack** = Garry Tan 的 Claude Code 配置，将 AI 变成一个虚拟工程团队

- GitHub: https://github.com/garrytan/gstack
- Stars: **64,881 ⭐** | Forks: 8,845
- 创建者: **Garry Tan** (Y Combinator CEO)
- License: MIT
- 更新: 2026-04-06

---

## 核心定位

**把 Claude Code 变成一个虚拟工程团队 — 23 个专家角色，1 个人顶 20 个团队。**

> "一个人用正确的工具，可以比传统团队移动得更快。" — Garry Tan

---

## 📊 惊人数据

| 指标 | 数值 |
|------|------|
| 60 天生产代码 | **600,000+ 行** |
| 日产出 | **10,000-20,000 行** |
| 测试覆盖率 | 35% |
| 一周净增行数 | **~115k LOC** |

---

## 👥 23 个虚拟角色

| 角色 | 职责 |
|------|------|
| 🤖 **CEO** | 重新思考产品方向 |
| 📐 **Designer** | 识别 AI 生成的垃圾设计 |
| 🏗️ **Eng Manager** | 锁定架构决策 |
| 🔍 **Reviewer** | 发现生产级 Bug |
| 🧪 **QA Lead** | 打开真实浏览器测试 |
| 🔒 **Security Officer** | OWASP + STRIDE 安全审计 |
| 🚀 **Release Manager** | 发布 PR |
| 📝 **Doc Engineer** | 文档编写 |

---

## 🛠️ 核心技能命令

### 规划阶段
| 命令 | 功能 |
|------|------|
| `/office-hours` | 产品头脑风暴，6 个强制问题 |
| `/autoplan` | 自动生成开发计划 |
| `/plan-ceo-review` | CEO 战略挑战，4 种范围模式 |
| `/plan-eng-review` | 工程架构审查，ASCII 图表 |
| `/plan-design-review` | 设计方案审查 |
| `/design-consultation` | 设计咨询 |

### 开发阶段
| 命令 | 功能 |
|------|------|
| `/design-shotgun` | 快速设计草稿 |
| `/design-html` | 生成 HTML 设计 |
| `/review` | 代码审查 + 自动修复 |
| `/careful` | 谨慎模式，防止过度修改 |

### 测试 & 发布
| 命令 | 功能 |
|------|------|
| `/qa` | 浏览器自动化 QA 测试 |
| `/qa-only` | 仅 QA 测试 |
| `/benchmark` | 性能基准测试 |
| `/canary` | 金丝雀发布 |
| `/ship` | 完整发布流程 |
| `/land-and-deploy` | 落地 + 部署 |

### 诊断 & 回顾
| 命令 | 功能 |
|------|------|
| `/investigate` | 根因调试分析 |
| `/retro` | 每周工程回顾 |
| `/cso` | 安全审计 (OWASP + STRIDE) |
| `/freeze` / `/unfreeze` | 冻结/解冻代码 |

### 工具
| 命令 | 功能 |
|------|------|
| `/browse` | 网页浏览 |
| `/connect-chrome` | 连接 Chrome |
| `/setup-browser-cookies` | 设置浏览器 Cookie |
| `/codex` | Codex 模式 |
| `/document-release` | 文档化发布 |

---

## 🚀 快速使用流程

```
1. /office-hours     → 描述你要构建的产品
2. /plan-ceo-review  → 战略审查
3. /plan-eng-review  → 架构审查
4. /autoplan         → 生成开发计划
5. /review           → 代码审查
6. /qa               → QA 测试
7. /ship             → 发布
```

---

## 🔗 OpenClaw 集成

### OpenClaw 原生 Skills (ClawHub)
```
gstack-openclaw-office-hours   - 产品审讯，6 个强制问题
gstack-openclaw-ceo-review     - 战略挑战，4 种范围模式
gstack-openclaw-investigate    - 根因调试方法论
gstack-openclaw-retro          - 每周工程回顾
```

### 通过 Claude Code 集成
OpenClaw spawn Claude Code sessions via ACP，每个 gstack skill 都能工作：

```
"帮我做一个安全审计"      → spawn Claude Code → /cso
"帮我审查代码"           → spawn Claude Code → /review
"帮我测试这个 URL"       → spawn Claude Code → /qa
"帮我构建通知功能"        → spawn Claude Code → /autoplan → /ship
```

---

## 📝 OpenClaw AGENTS.md 配置示例

```markdown
## Coding Tasks

当为编码工作生成 Claude Code sessions 时，告诉 session 使用 gstack skills。
示例：

- 安全审计: "Load gstack. Run /cso"
- 代码审查: "Load gstack. Run /review"
- QA 测试 URL: "Load gstack. Run /qa https://..."
- 构建功能端到端: "Load gstack. Run /autoplan, implement the plan, then run /ship"
- 计划阶段: "Load gstack. Run /office-hours then /autoplan. Save the plan, don't implement."
```

---

## 🎯 使用场景

| 场景 | 推荐命令 |
|------|---------|
| 启动新项目 | `/office-hours` → `/autoplan` |
| 代码审查 | `/review` |
| 安全审计 | `/cso` |
| QA 测试 | `/qa https://staging.example.com` |
| 发布 | `/ship` |
| 根因分析 | `/investigate` |
| 周回顾 | `/retro` |
| 架构设计 | `/plan-eng-review` |

---

## 📚 学习资源

- 官方文档: https://github.com/garrytan/gstack
- OpenClaw 集成: docs/OPENCLAW.md
- 添加新 Agent: docs/ADDING_A_HOST.md
- OpenClaw 移植版: https://github.com/thegalloza/gstack-openclaw

---

## ⚠️ 当前状态

- GitHub 访问受限，无法直接克隆
- 已收集完整文档信息
- 待网络恢复后执行完整安装

---

_最后更新: 2026-04-06_
