# @strawberrysmilk/skills

团队共享的 AI Agent Skills 集合与安装 CLI，同时包含：

- **自研 Skills**：直接放在 `skills/<name>/`（如 `zentao-workflow`）
- **上游同步 Skills**：放在 `skills/upstream/`，由 [.github/workflows/sync-upstream-skills.yml](../.github/workflows/sync-upstream-skills.yml) 定期从 [Fan-s-Collective/skills](https://github.com/Fan-s-Collective/skills) 同步并自动提 PR

## 安装与更新（团队使用）

```bash
# 查看所有可用 Skills（含来源标记 [team] / [upstream]）
npx -y @strawberrysmilk/skills list

# 安装指定 Skill（默认安装到 ~/.agents/skills/）
npx -y @strawberrysmilk/skills add zentao-workflow

# 一键安装全部 Skill
npx -y @strawberrysmilk/skills add --all

# 指定目标客户端目录（agents | claude | codex | cursor | antigravity）
npx -y @strawberrysmilk/skills add zentao-workflow --target claude
```

更新时重新执行相同的 `add` 命令即可覆盖更新至最新版本。

## 收录约定

1. 每个 Skill 独立一个子目录，目录名使用 `kebab-case`（如 `zentao-workflow`）。
2. 目录内必须包含 `SKILL.md`，顶部使用 YAML frontmatter 声明 `name` 和 `description`。
3. 新增自研 Skill 时，请同步把目录名加入 [package.json](./package.json) 的 `files` 数组。
4. 禁止在 Skill 中硬编码个人账号、密码、Token 或本机绝对路径。

## 同步上游与发布（maintainer）

- **同步上游**：每周一自动检查 [Fan-s-Collective/skills](https://github.com/Fan-s-Collective/skills) 并自动创建/更新 PR；也可在 Actions 页面手动点击 **Sync upstream skills → Run workflow** 立即同步。
- **发布新版本**：合并 PR 并更新 [package.json](./package.json) 的 `version` 后，推送 `skills-v*` tag（如 `skills-v0.1.0`）触发 [.github/workflows/publish-skills.yml](../.github/workflows/publish-skills.yml) 自动发布到 npmjs.org。
