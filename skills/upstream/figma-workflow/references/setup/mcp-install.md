# Figma MCP 安装与连接

仅在当前客户端尚未连接 Figma MCP，或缺少所需能力时读取。使用 Figma 官方远程 MCP 服务，地址为 `https://mcp.figma.com/mcp`。优先选择客户端的 Figma 插件，以同时获得 MCP 配置及官方 Skill。

## Codex

Codex App 中安装 Figma 插件，按提示登录 Figma 并授权。

使用 Codex CLI 时，添加远程 MCP 服务。

```sh
codex mcp list
codex mcp add figma --url https://mcp.figma.com/mcp
```

按提示完成认证。如果已添加服务但尚未认证，可执行：

```sh
codex mcp login figma
```

## Claude Code

优先安装官方 Figma 插件。

```sh
claude plugin install figma@claude-plugins-official
```

重启 Claude Code，在 `/plugin` 中完成 Figma 认证。需要手动连接 MCP 时，可采用以下命令。

```sh
claude mcp add --scope user --transport http figma https://mcp.figma.com/mcp
```

在新会话中使用 `/mcp` 完成认证并确认连接。

## 连接确认

- 使用当前客户端提供的 Figma MCP 工具读取用户指定文件，确认账户有目标文件的访问权限。
- 需要初始化或编辑设计时，确认远程 MCP 提供所需的画布操作能力，包括 `use_figma` 和资源上传。按客户端对应的官方 Skill 指引执行 Figma 操作。

其他客户端及手动安装官方 Skill 的具体方式见 [Figma 官方远程 MCP 安装文档](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/)。
