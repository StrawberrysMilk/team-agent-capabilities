# 团队 Skills 目录

这里统一存放团队可复用的 AI Agent Skills。

## 收录约定

1. 每个 Skill 独立一个子目录，目录名使用 `kebab-case`（如 `zentao-workflow`）。
2. 目录内必须包含 `SKILL.md`，顶部使用 YAML frontmatter 声明 `name` 和 `description`。
3. Skill 负责**编排流程与规范**；具体外部系统读写交给 `mcp-servers/` 下的 MCP 工具。
4. 禁止在 Skill 中硬编码个人账号、密码、Token 或本机绝对路径。

## 当前已收录

- [zentao-workflow](./zentao-workflow/SKILL.md)：禅道任务与 Bug 的标准领取、排查、更新协作流程（骨架版，可按团队实际情况细化）。
