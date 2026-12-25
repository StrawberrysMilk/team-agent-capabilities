# @strawberrysmilk/zentao-mcp

面向 **禅道 22.7 开源版** 的独立 MCP 服务（TypeScript / `stdio` 模式），用于替换原本挂在本机 `magpie` 代理下的 `zentao-mcp-local`。

## 提供的工具（7 个）

| 工具名 | 说明 | 参数 |
| --- | --- | --- |
| `zentao_list_my_tasks` | 列出当前账号分配的任务（兼容中英文状态过滤） | `status?: "wait" \| "doing" \| "all"`（默认 `"all"`） |
| `zentao_list_my_bugs` | 列出当前账号分配的 Bug | 无 |
| `zentao_get_task` | 读取任务完整详情（优先 REST API v1：标题、状态、工时、描述、附件/视频/图片、历史记录及关联需求 `relatedStory`，失败自动降级 HTML） | `task_id: number` |
| `zentao_get_bug` | 读取 Bug 完整详情（优先 REST API v1：复现步骤、附件/视频/图片、历史记录及关联需求 `relatedStory`，失败自动降级 HTML） | `bug_id: number` |
| `zentao_claim_task` | 领取任务并指派给当前账号 | `task_id: number` |
| `zentao_start_task` | 开始任务（状态改为进行中） | `task_id: number` |
| `zentao_update_task` | 更新任务名称、描述、状态、剩余/消耗工时等 | `task_id: number`, `status?`, `name?`, `desc?`, `left?`, `consumed?` |

## 环境变量

参考 [.env.example](./.env.example)：

| 变量名 | 必填 | 说明 |
| --- | --- | --- |
| `ZENTAO_URL` | 是 | 禅道地址，例如 `http://your-zentao-host/zentao`（结尾斜杠会自动处理） |
| `ZENTAO_USERNAME` | 条件必填 | 禅道登录账号（兼容旧变量名 `ZENTAO_ACCOUNT`） |
| `ZENTAO_PASSWORD` | 条件必填 | 禅道登录密码 |
| `ZENTAO_API_TOKEN` | 条件必填 | 可选 Token 认证（兼容 `ZENTAO_TOKEN`）；填写后优先使用 Token |
| `ZENTAO_COOKIE_FILE` | 否 | 可选 Playwright `storageState` Cookie 文件路径 |

## 本地构建与测试

在仓库根目录执行：

```bash
pnpm install
pnpm build
pnpm test
```

## 接入客户端

详见 [../../configs/mcp-client-examples.md](../../configs/mcp-client-examples.md)。

### 方式一：npm 包零配置接入（推荐）

发布到 npmjs.org 后，团队成员无需 clone 仓库或手动构建：

```json
{
  "mcpServers": {
    "zentao": {
      "command": "npx",
      "args": ["-y", "@strawberrysmilk/zentao-mcp"],
      "env": {
        "ZENTAO_URL": "http://your-zentao-host/zentao",
        "ZENTAO_USERNAME": "your-account",
        "ZENTAO_PASSWORD": "your-password"
      }
    }
  }
}
```

### 方式二：本地构建接入（开发/联调）

```json
{
  "mcpServers": {
    "zentao": {
      "command": "node",
      "args": ["/绝对路径/team-agent-capabilities/mcp-servers/zentao/dist/index.js"],
      "env": {
        "ZENTAO_URL": "http://your-zentao-host/zentao",
        "ZENTAO_USERNAME": "your-account",
        "ZENTAO_PASSWORD": "your-password"
      }
    }
  }
}
```

## 自动发布（maintainer）

推送 `zentao-mcp-v*` tag（如 `zentao-mcp-v0.1.0`）会触发 [.github/workflows/publish-zentao-mcp.yml](../../.github/workflows/publish-zentao-mcp.yml)，在 GitHub Actions 中完成类型检查、构建、测试并发布到 npmjs.org。

首次发布前需在 GitHub 仓库 **Settings → Secrets and variables → Actions** 添加 `NPM_TOKEN`。
