# Page Agent 学习指南

## 概述

**Page Agent** 是阿里巴巴开源的 JavaScript GUI Agent 项目，让网页具备自然语言控制能力。

- GitHub: https://github.com/alibaba/page-agent
- Stars: 15,371 ⭐
- License: MIT
- 语言: TypeScript

---

## 核心能力

### 1. 内嵌网页的 AI Agent
- 纯 in-page JavaScript，无需浏览器扩展
- 一切操作在网页内完成
- 不需要截图、不需要多模态 LLM

### 2. 支持 MCP Server
- 可以作为 MCP Server 被外部 Agent 控制
- 支持跨页面任务（Chrome 扩展）

### 3. 快速集成
```html
<script src="https://cdn.jsdelivr.net/npm/page-agent@1.7.1/dist/iife/page-agent.demo.js" crossorigin="true"></script>
```

或 NPM 安装：
```bash
npm install page-agent
```

---

## 使用示例

### 基础用法
```javascript
import { PageAgent } from 'page-agent'

const agent = new PageAgent({
    model: 'qwen3.5-plus',
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    apiKey: 'YOUR_API_KEY',
    language: 'en-US',
})

await agent.execute('Click the login button')
```

### 典型应用场景

| 场景 | 说明 |
|------|------|
| SaaS AI Copilot | 几行代码集成 AI 助手 |
| 智能表单填写 | 把多步操作变成一句话 |
| 无障碍访问 | 自然语言控制网页 |
| 网页自动化 | RPA 场景 |

---

## 与 OpenClaw 的协同

### 结合优势

| 组件 | 能力 |
|------|------|
| **OpenClaw** | 多 Agent 协作、系统级任务 |
| **Page Agent** | 网页操作、UI 自动化 |
| **OpenSpace** | Agent 自我进化 |

### 集成方式

1. **作为工具**：Agent 调用 Page Agent 控制网页
2. **作为 Skill**：将 Page Agent 封装为 OpenClaw Skill
3. **MCP 集成**：通过 MCP Server 连接

---

## 学习要点

1. ✅ 理解 in-page JavaScript Agent 的工作原理
2. ✅ 掌握 NPM 安装和基础 API
3. ✅ 了解 MCP Server 配置
4. ✅ 探索与 OpenClaw 的集成方式

---

## 资源链接

- 官方文档: https://alibaba.github.io/page-agent/
- 在线 Demo: https://alibaba.github.io/page-agent/
- GitHub Issues: https://github.com/alibaba/page-agent/issues

---

_最后更新: 2026-04-06_
