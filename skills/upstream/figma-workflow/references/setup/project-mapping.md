# 工程目录与 Figma 文件映射

## 存储位置

映射文件统一存放在当前电脑的用户级 Agent 配置目录。

```text
~/.agents/.figma-projects.json
```

该文件为用户主目录下的个人全局配置，供当前电脑上的不同项目及 Agent 客户端共用。每个工程使用实际的绝对目录路径作为映射键。

## 检查参数

在目标工程中使用当前技能内 [初始化脚本](../../scripts/setup.mjs) 的绝对路径。`check` 只读配置。

```sh
node /path/to/figma-workflow/scripts/setup.mjs check
```

- `--project-dir` 指定用户明确给出的目标工程目录，省略时使用当前工作目录。
- `--file-url` 仅传入用户明确指定或已确认的完整 Figma 文件链接。
- `--role` 传入用户已经明确的角色，取值为 `designer`、`developer` 或 `both`。
- 用户要求初始化时传入 `--initialize`，即使已有映射也进入 Setup。

## 映射规则

缺少映射、初始化未完成或指定了 `--initialize` 时，`check` 返回 `needs-setup`，即使已提供完整链接也要执行 [项目初始化](index.md)。

已完成初始化且未指定 `--initialize` 时，`check` 返回 `ready` 和 `continue`。用户明确指定的文件优先用于当前任务，不覆盖已有映射。待初始化期间若用户提供的文件或角色与记录冲突，先确认是否更换映射，确认后用 `--initialize` 重新检查。

`node-id` 只能在确定 Figma 文件后用于定位节点。仅收到 `node-id` 时，先通过当前工程的映射确定文件 key。

## 配置格式

```json
{
  "projects": {
    "/path/to/apps/editor": "<editor-file-key>",
    "/path/to/apps/desktop": "<desktop-file-key>"
  },
  "pendingSetup": {
    "/path/to/apps/desktop": "designer"
  }
}
```

- `projects` 的键为目标工程的绝对目录路径，值为 Figma 文件 key。
- `pendingSetup` 仅保存未完成初始化的工程及角色。上例中 editor 可直接使用，desktop 还需初始化。旧配置没有该字段，沿用已完成的映射。
- 从实际 Figma 文件链接中提取文件 key（例如 `/design/<fileKey>/...`），指定分支时使用分支 key。节点 ID 用于定位具体设计节点。
- 对工程路径进行规范化，按目录层级选择包含目标工程的最长匹配路径。设计阶段尚无代码工程时，将当前设计工作区的绝对目录映射至 Figma 文件，工程目录确定后可补充其他工程映射。

## 保存映射

`save` 同时写入工程映射和待初始化角色，保留其他项目条目。

```sh
node /path/to/figma-workflow/scripts/setup.mjs save --project-dir /path/to/project --file-url 'https://www.figma.com/design/EXAMPLE_FILE_KEY/Design' --role designer
```

使用实际工程路径、已确认的 Figma 文件链接和用户角色。重新初始化时若沿用已有映射，可省略 `--file-url`。脚本自动从磁盘读回映射和角色，核对成功后返回 `needs-setup` 和 `initialize`。
