# MCP 客户端接入模板

> 请填入你**自己的**禅道账号信息。不要把包含真实密码的配置提交到 Git。

## 1. 推荐：通过 npx 零配置接入（Claude Code / Cursor / Antigravity）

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

## 2. 推荐：Codex（`~/.codex/config.toml`）

```toml
[mcp_servers.zentao]
command = "npx"
args = ["-y", "@strawberrysmilk/zentao-mcp"]

[mcp_servers.zentao.env]
ZENTAO_URL = "http://your-zentao-host/zentao"
ZENTAO_USERNAME = "your-account"
ZENTAO_PASSWORD = "your-password"
```

## 3. 本地构建接入（开发/联调时使用）

```json
{
  "mcpServers": {
    "zentao": {
      "command": "node",
      "args": ["D:/projects/team-agent-capabilities/mcp-servers/zentao/dist/index.js"],
      "env": {
        "ZENTAO_URL": "http://your-zentao-host/zentao",
        "ZENTAO_USERNAME": "your-account",
        "ZENTAO_PASSWORD": "your-password"
      }
    }
  }
}
```

## 4. 使用 Token 认证（可选）

如果禅道环境启用了 Token 认证，可以将 `ZENTAO_USERNAME` / `ZENTAO_PASSWORD` 替换为：

```json
"env": {
  "ZENTAO_URL": "http://your-zentao-host/zentao",
  "ZENTAO_API_TOKEN": "your-token"
}
```
