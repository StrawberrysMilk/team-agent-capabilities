# Markdown Rule Documentation Examples

Use this reference when deciding how to demonstrate a Markdown ESLint rule. The examples are patterns, not test fixtures to copy blindly. Replace every sample with syntax that the current rule implementation and tests actually support.

## 1. Basic Rule Without Options

Use a short summary, a precise rule definition, and paired Markdown examples. This is appropriate for rules such as spacing or anchor validation when the schema is empty.

````md
# Space Around Word

Keep spacing between CJK characters and English words consistent.

## Rule Details

This rule requires exactly one space between a CJK character and an adjacent English word. It also collapses multiple spaces in that boundary to one space.

## Options

This rule has no options.

## Valid

```md
在 watch 模式下
目前 Vitest 还不支持范围：
```

## Invalid

```md
在watch 模式下
在 watch  模式下
```

## Autofix

This rule is autofixable. The fixer inserts a missing boundary space or replaces repeated boundary spaces with one space.

## When Not To Use It

Disable this rule when the project intentionally uses a different mixed-language spacing style or delegates this behavior to another formatter.
````

Important properties:

- State the exact unit being normalized: a boundary, marker, line, or node.
- Say “exactly one” when both missing and repeated whitespace are invalid.
- Do not add an option table for an empty schema; explicitly state that there are no options.

## 2. Paired Valid/Invalid Examples

Keep the two blocks comparable. Change only the formatting or validation condition under discussion.

````md
## Valid

```md
::: info
Content
:::
```

## Invalid

```md
::: note
Content
:::
```
````

For a rule that reports different issue kinds, use separate examples so readers can identify the diagnostic:

````md
## Invalid

Missing anchor:

```md
# 中文标题
```

Invalid anchor case:

```md
# 中文标题 {#Chinese-Title}
```
````

Use prose labels such as “Missing anchor” only when the rule has distinct diagnostics that the examples need to distinguish.

## 3. String Options

For an enum option, introduce the accepted values once, then give each meaningful value a subsection and a pair of examples.

````md
## Options

This rule accepts one of the following string options:

- `"always"` requires a line break at the selected boundary.
- `"never"` disallows a line break at the selected boundary.
- `"consistent"` requires both sides of each boundary to use the same style.

The default is `"always"`.

### always

#### Valid

```md
<multiline form required by the rule>
```

#### Invalid

```md
<single-line form rejected by the rule>
```

### never

#### Valid

```md
<single-line form required by the rule>
```

#### Invalid

```md
<multiline form rejected by the rule>
```
````

When the document already uses a per-option section, keep `Valid` and `Invalid` headings nested under that option or use explicit labels such as “Examples of valid code with `always`”. Do not mix the two layouts in one document.

## 4. Object Options

For object options, show the default configuration and explain each field independently.

````md
## Options

This rule accepts an object option:

```json
{
  "singleLine": { "maxItems": 1 },
  "multiLine": { "minItems": 3 }
}
```

The default configuration is:

```json
{
  "singleLine": { "maxItems": null },
  "multiLine": { "minItems": null }
}
```

### singleLine

#### maxItems

Type: `number | null`

When set, a single-line construct with more than this number of items is reported and can be converted to multiple lines.

### multiLine

#### minItems

Type: `number | null`

When set, a multi-line construct with fewer than this number of items is reported and can be collapsed to one line when the fixer supports it.
````

For every numeric threshold, include a below-threshold and at-threshold example. For booleans, show both `true` and `false` only when they produce visibly different behavior.

## 5. Nested Markdown Structures

Rules involving containers or nested nodes need examples that show ownership and boundaries.

````md
### Nested Containers

#### Valid

```md
::: info
Outer content.

::: tip
Inner content.
:::
:::
```

#### Invalid

```md
::: info

::: tip

Inner content.

:::

:::
```
````

After the examples, explain which blank lines are removed, retained, or required. Do not rely on the code alone for nested behavior; the relationship between outer and inner nodes is easy to misread.

## 6. Ignored Contexts

If Markdown-looking text is protected, show the protected context explicitly.

````md
## Ignored Contexts

The rule does not check text inside fenced code blocks or inline code.

```md
```text
在watch模式下
```

`在watch模式下`
```
````

Also document frontmatter, HTML blocks, comments, escaped syntax, and file boundaries when the implementation handles them specially.

For custom container rules, distinguish a real container from code that merely contains container-looking text:

````md
```md
::: unknown
This is literal text in a fenced code block and is ignored.
```
````

## 7. Autofix Examples

Show the input and resulting output when the change is meaningful to users.

````md
### Invalid

```md
在watch模式下
```

### Fixed

```md
在 watch 模式下
```
````

Describe the smallest changed range. For example:

```text
The fixer replaces only the whitespace immediately around the selected inline element.
```

If a case is skipped because a comment or ambiguous boundary prevents a safe edit, show it and say so:

````md
The fixer skips this case because moving the property would also move an adjacent comment:

```md
<ambiguous source example>
```
````

Never show a “Fixed” block unless the fixer test or fixture verifies that exact result.

## 8. Configuration Comments

When a snippet benefits from direct copy/paste, include the rule configuration in a comment using the project namespace:

````md
```md
<!-- eslint md-style/example-rule: ["error", { "option": true }] -->
内容
```
````

If the Markdown processor does not interpret an HTML comment as an ESLint directive in the relevant environment, put the configuration in a nearby `json` or `ts` block instead and explain that it is illustrative. The directive syntax must match the actual project integration.

## 9. English/Chinese Pairing

Keep the section order and behavior coverage aligned between the two language files, but write each document's prose and examples according to its own language conventions. Do not copy a Chinese example into the English document merely to make the code blocks identical.

English:

````md
## Valid

```md
Run tests in watch mode.
```
````

Chinese:

````md
## 正确示例

```md
在 watch 模式下运行测试。
```
````

Keep option names, rule IDs, code, anchors, URLs, and fenced code language markers unchanged between the two files.

## 10. Coverage Checklist

Before finalizing examples, check:

- The default behavior is represented.
- Each meaningful option or mode has a valid/invalid pair.
- The smallest relevant syntax is shown before nested or complex syntax.
- Ignored contexts are demonstrated when they could surprise users.
- Autofix output is shown only when verified by a fixer test or fixture.
- Examples do not accidentally test another rule.
- English and Chinese files have equivalent sections and example coverage.
