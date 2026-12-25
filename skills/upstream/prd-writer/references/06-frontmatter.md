# 文档 frontmatter 规范

在 PRD 第一行使用 `---` 开始 YAML frontmatter，以另一个 `---` 结束，之后编写 Markdown 标题和正文。先排列状态类字段，再排列关联链接字段。

## 示例

```yaml
---
status: final
human_review: true
pr: https://github.com/example/example-project/pull/1
issue: https://github.com/example/example-project/issues/2
figma: https://www.figma.com/design/EXAMPLE_FILE_ID/Example-Project?node-id=1-2&m=dev
tencent_docs: https://docs.qq.com/doc/EXAMPLE_DOC_ID
---
```

## 字段定义

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `status` | 枚举 | 需求任务当前所处的阶段，取值见下方状态枚举。 |
| `human_review` | 布尔值 | 当前文档是否已完成人工评审。 |
| `pr` | URL | 与需求关联的 Pull Request 链接。 |
| `issue` | URL | 与需求关联的 Issue 链接。 |
| `figma` | URL | 与需求关联的 Figma 设计稿链接，已有具体节点时使用节点链接。 |
| `tencent_docs` | URL | 与需求关联的腾讯文档链接。 |

除上述字段外，允许用户自定义其他字段，支持对象、列表及多层嵌套，只需符合 YAML frontmatter 规范。

### `status` 枚举

| 取值 | 含义 | 使用条件 |
| --- | --- | --- |
| `draft` | 草稿 | 需求正在编写、补充或等待评审。 |
| `reviewed` | 已评审 | 需求已完成评审，可能仍有需要处理的评审意见。 |
| `ready` | 可以开发 | 需求已明确，具备开发条件，等待进入开发。 |
| `dev` | 开发中 | 需求已进入开发阶段。 |
| `test` | 测试中 | 需求已进入测试或验收阶段。 |
| `final` | 任务完成 | 需求任务已达到项目约定的完成标准。 |

新起稿默认使用 `draft`。通常按 `draft` → `reviewed` → `ready` → `dev` → `test` → `final` 推进，根据实际任务进展更新状态，允许按实际情况跳转或回退。

### `human_review` 取值

- `true`：有明确依据表明当前文档已完成人工评审。
- `false`：尚未确认当前文档已完成人工评审。新起稿默认使用此值。

使用 YAML 原生布尔值。`status` 与 `human_review` 独立维护，文档定稿和 AI 自检均不足以确认人工评审完成。实质性修改影响原评审结论时，将 `human_review` 更新为 `false`，直到新版本完成人工评审。

## 填写与维护规则

- 链接字段按实际关联信息填写。缺少链接时省略对应字段，使用完整 URL，避免把示例链接或占位值带入实际文档。
- 已有 frontmatter 的文档在原有 YAML 块内更新字段，并保留项目自定义字段。
- 历史文档缺少 frontmatter 时，可以根据正文中的明确状态、同名 `.todo.md` 和已知任务进展补充。草稿或待评审映射为 `draft`，已评审映射为 `reviewed`，可以开发映射为 `ready`，开发中映射为 `dev`，测试中映射为 `test`，任务完成映射为 `final`。没有可靠依据的字段暂时省略。
- 历史文档使用旧的 `review` 或以 `final` 表示文档定稿时，按照实际任务进展重新判断状态。
- 正文已有状态标记时，在确认含义一致后将其迁移到 frontmatter，避免维护两处状态。
- 修改文档后核对 `status` 是否符合任务实际进度。文档补充、待办清空和任务阶段变更各自依据实际情况判断，已有开发或测试进展时继续使用对应状态，任务达到完成标准后更新为 `final`。
- 仅补充或维护历史文档的元数据时，保持正文和需求范围，按已有信息填写即可。
