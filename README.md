# team-agent-capabilities

团队共享的 AI Agent 能力仓库，统一维护团队可复用的 **MCP 服务**、**Skills** 与 **客户端接入模板**。

## 目录结构

```text
team-agent-capabilities/
├── mcp-servers/
│   └── zentao/               # 禅道 22.7 开源版 MCP 服务（stdio 模式）
├── skills/
│   ├── README.md             # 团队 Skill 编写与收录规范
│   └── zentao-workflow/      # 禅道任务/Bug 协作流程 Skill 骨架
├── configs/
│   └── mcp-client-examples.md # 各客户端（Claude / Cursor / Codex / Antigravity）接入模板
└── package.json
```

## 快速开始

需要 **Node.js >= 20** 和 **pnpm >= 10**。

```bash
pnpm install
pnpm build
pnpm test
```

各模块说明：

- 禅道 MCP 服务：[mcp-servers/zentao/README.md](./mcp-servers/zentao/README.md)（`npx -y @strawberrysmilk/zentao-mcp`）
- 客户端接入模板：[configs/mcp-client-examples.md](./configs/mcp-client-examples.md)
- 团队 Skills 与 CLI：[skills/README.md](./skills/README.md)（`npx -y @strawberrysmilk/skills list`）

## 安全约定

- **严禁**在仓库、配置模板、测试或日志中提交真实禅道地址、账号、密码、Token 或 Cookie 文件。
- 所有 MCP 服务均使用 `stdio` 模式运行，每位成员通过本地环境变量注入自己的账号凭据，避免多人共享会话串号。
