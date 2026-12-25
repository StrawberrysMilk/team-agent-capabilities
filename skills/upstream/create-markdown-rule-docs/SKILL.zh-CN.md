---
name: create-markdown-rule-docs
description: 编写、更新或审查 Markdown ESLint 规则参考文档，确保规则行为、选项、自动修复边界、示例以及中英文文档保持同步。用于记录 Markdown 规则，或在规则行为变化后修订文档。
metadata:
  short-description: 编写 Markdown 规则文档
---

# 编写 Markdown 规则文档

此 skill 用于编写 `docs/rules/en` 和 `docs/rules/zh` 中的规则参考文档。面向 Markdown 用户说明格式问题，定义语法边界，提供可复现的 Markdown 示例，并说明规则的实际工作范围和限制。

## 事实来源

编写说明前先阅读实现和测试。根据需要检查：

- `src/rules/<rule-name>/index.ts` 中的 `meta.docs.description`、schema、`defaultOptions`、消息定义和 `meta.fixable`。
- 规则专属测试，以及 `tests/fixtures/input` 和 `tests/fixtures/output` 中的正确、错误和修复行为。
- 只有在规则入口和测试不足以说明忽略上下文或语法边界时，才检查 parser 和工具代码。

不要描述未实现或未经过测试的选项、修复能力或排除范围。如果实现、测试和现有文档不一致，以实现和测试为事实依据；必要时同时更新文档和测试。

## 文档结构

保持以下可预测的参考文档结构。只有在章节确实不适用时才省略：

```md
# Rule Name

简短摘要和使用动机

## Rule Details

## Options

## Valid

## Invalid

## Autofix

## Ignored Contexts

## When Not To Use It

## Related Rules

## Compatibility
```

H1、摘要、`Rule Details`、`Valid`、`Invalid` 和 `When Not To Use It` 是必需章节。可配置规则必须包含 `Options`，可修复规则必须包含 `Autofix`，规则跳过某些语法时必须包含 `Ignored Contexts`。只有能提供具体价值时才添加 `Related Rules` 和 `Compatibility`。

英文文档使用稳定的标题写法：`Rule Details`、`Options`、`Valid`、`Invalid`、`Autofix`、`Ignored Contexts` 和 `When Not To Use It`。中文文档使用对应的中文标题。

文件名、ESLint 配置、链接和代码注释中的规则 ID 必须保持 kebab-case。H1 可以使用适合阅读的名称，但必须明确对应规则。

## Markdown 专属内容

描述规则检查的 Markdown 语法对象和上下文，而不只是抽象的格式偏好。

明确写出被忽略的区域。常见情况包括围栏代码块、行内代码、frontmatter、转义文本、HTML 块，以及规则有意不重复检查的嵌套语法。

对于自定义容器和嵌套结构，说明边界、文件开头和结尾，以及相邻或嵌套节点的处理方式。

## 选项和默认值

每个选项都要说明路径、类型、默认值、可接受值、语义以及与其他选项的交互。schema 为空时明确写出 `This rule has no options.`。

默认配置不明显时，要展示默认配置。选项名称和值必须与 schema 中完全一致；中文文档只翻译解释文字。

优先使用 `### always`、`### maxItems` 或 `### overrides` 这样的命名标题。较长的 JSON 配置应放在代码块中，不要把整个 JSON 对象用作标题。

## 示例

使用 `md` fence 编写 Markdown 示例，并按行为配对。

编写新规则文档、选择示例形状或审查覆盖是否充分时，阅读 [references/documentation-examples.md](references/documentation-examples.md)。其中的内容是可复用模式；不要复制当前规则不支持的示例。

````md
## Valid

```md
正确的 Markdown
```

## Invalid

以下示例违反了文档所述规则：

```md
错误的 Markdown
```
````

每个示例都应聚焦于当前文档描述的规则。根据适用性覆盖重要边界，例如空和非空输入、单行和多行形式、嵌套、标点、注释、代码围栏、行内代码、frontmatter 和文件边界。

在 `Valid` 和 `Invalid` 部分使用与文档语言一致的内容：英文文档尽量使用纯英文示例，中文文档尽量使用纯中文示例。只有在有意展示混合语言场景时，才保留另一种语言。规则语法、代码标识符、URL 和其他决定行为的字面量必须保持不变。

对于可配置规则，为每个有意义的模式或选项组提供代表性的正确/错误配对。如果这样做能让示例直接运行，在注释中加入 ESLint 规则配置。

示例必须能追溯到规则测试或 fixture。不要编造当前实现无法分类的示例。

### 错误示例的说明方式

将说明紧邻对应的错误代码块。简单、单一条件的错误可以直接说明错在哪里；一个示例包含多个违例、边界或诊断时，先说明规则要求，再分条描述每个具体错误。说明应使用文档语言，并准确描述代码块实际展示的行为，而不是只重复规则名称。

## 自动修复

说明规则是否支持自动修复以及修改的准确范围，例如替换空白、插入或删除行、统一大小写、移动标记或其他操作。解释跳过或有歧义的情况，以及与其他规则的交互。除非测试证明，否则不要暗示所有违例都能被修复。

## 双语同步

将 `docs/rules/zh/<rule>.md` 作为结构和术语基准。英文文档必须与其语义等价：

- 章节顺序和行为覆盖保持一致，但每种语言的文档可以使用符合自身语言习惯的说明文字和示例。
- 规则 ID、选项名称、枚举值、代码和 URL 原样保留。
- 统一翻译说明文字和标题；不得在翻译中改变行为。英文说明和示例遵循英文写作习惯，中文说明和示例遵循中文写作习惯。
- 不要为了让代码块完全相同而将中文示例直接复制到英文文档；如果示例依赖特定语法或字面量，则保持这些决定行为的内容不变。
- 在同一个变更中同时更新两个文件。

## 验证

编辑后，根据风险运行最小范围的相关检查：

1. 检查标题、规则 ID、选项名称、默认值、链接、代码块语言，以及中英文章节对应关系。
2. 确认每个重要示例都对应正确/错误测试或 fixer fixture。

完成前确认文档没有声称未实现的选项、缺失的忽略上下文、不安全的修复能力，或属于其他规则的行为。
