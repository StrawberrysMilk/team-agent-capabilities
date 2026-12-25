---
name: create-markdown-rule-docs
description: Create, update or review reference documentation for Markdown ESLint rules, keeping rule behavior, options, autofix boundaries, examples, and English/Chinese docs in sync. Use when documenting a Markdown rule or revising docs after rule behavior changes.
metadata:
  short-description: Document Markdown ESLint rules
---

# Create Markdown Rule Docs

Use this skill for rule reference documentation in `docs/rules/en` and `docs/rules/zh`. Write documentation for Markdown users: explain the formatting problem, define the syntax boundary, show reproducible Markdown examples, and describe the operational limits of the rule.

## Source Of Truth

Read the implementation and tests before writing claims. Inspect, as relevant:

- `src/rules/<rule-name>/index.ts` for `meta.docs.description`, schema, `defaultOptions`, messages, and `meta.fixable`.
- Rule-specific tests and `tests/fixtures/input`/`tests/fixtures/output` for valid, invalid, and fixed behavior.
- Parser and utility code only when the rule's ignored contexts or syntax boundaries cannot be understood from the rule entrypoint and tests.

Do not document options, fixes, or exclusions that are not implemented and tested. When implementation, tests, and existing docs disagree, treat implementation and tests as the facts to resolve, then update the docs and tests together when needed.

## Document Structure

Keep the predictable reference shape below. Omit only sections that genuinely do not apply.

```md
# Rule Name

Short summary and motivation.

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

Required sections are the H1, a summary, `Rule Details`, `Valid`, `Invalid`, and `When Not To Use It`. Include `Options` for configurable rules, `Autofix` for fixable rules, and `Ignored Contexts` whenever the rule skips syntax. Use `Related Rules` and `Compatibility` only when they add concrete value.

Use stable title casing in English: `Rule Details`, `Options`, `Valid`, `Invalid`, `Autofix`, `Ignored Contexts`, and `When Not To Use It`. Use the matching Chinese headings in `docs/rules/zh`.

Keep the rule ID in kebab-case in the filename, ESLint configuration, links, and code comments. The H1 may use a human-readable title, but it must unambiguously identify the rule.

## Markdown-Specific Content

Describe the Markdown syntax object and its context, not only an abstract style preference. State whether the rule handles paragraphs, headings, inline elements, fenced code blocks, inline code, HTML, frontmatter, custom containers, or nested nodes.

Make ignored regions explicit. Typical examples include fenced code blocks, inline code, frontmatter, escaped text, HTML blocks, and nested syntax that is intentionally not checked twice.

For custom containers and nested structures, document boundary behavior, file-start/file-end behavior, and how adjacent or nested nodes are processed.

## Options And Defaults

For every option, document its path, type, default, accepted values, semantics, and interactions with other options. Explicitly write `This rule has no options.` for rules with an empty schema.

Show the default configuration when it is non-obvious. Keep option names and values exactly as they appear in the schema; translate only the explanation in Chinese docs.

Prefer named headings such as `### always`, `### maxItems`, or `### overrides`. Put long JSON configurations in code blocks instead of using the whole JSON object as a heading.

## Examples

Use Markdown examples with a `md` fence. Pair examples by behavior:

For reusable patterns and concrete project-aligned examples, read [references](references/documentation-examples.md). Read it when drafting a new rule document, choosing an example shape, or reviewing whether coverage is sufficient; do not copy examples whose behavior is not supported by the current rule.

````md
## Valid

```md
正确的 Markdown
```

## Invalid

This example violates the documented rule:

```md
错误的 Markdown
```
````

Keep each example focused on the documented rule. Cover the default behavior and important boundaries: empty and non-empty input, single-line and multi-line forms, nesting, punctuation, comments, code fences, inline code, frontmatter, and file boundaries when applicable.

In the `Valid` and `Invalid` sections, use content in the document's language: English documents should use pure-English examples whenever possible, and Chinese documents should use pure-Chinese examples whenever possible. Retain English in a Chinese example (or Chinese in an English example) only when the example intentionally demonstrates a mixed-language scenario. Keep rule syntax, code identifiers, URLs, and other behavior-defining literals unchanged.

For configurable rules, show a representative valid/invalid pair for every meaningful mode or option group. Include the ESLint rule configuration in a comment when it makes the example directly runnable.

Examples must be traceable to rule tests or fixtures. Do not invent examples that the current implementation cannot classify.

## Autofix

State whether the rule is autofixable and describe the exact scope of changes: whitespace replacement, line insertion/removal, case normalization, marker movement, or another operation. Explain skipped or ambiguous cases and interactions with other rules. Never imply that every violation is fixed unless tests prove it.

## Bilingual Synchronization

Treat `docs/rules/zh/<rule>.md` as the structural and terminology source. Keep the English document at `docs/rules/en/<rule>.md` semantically equivalent:

- Match section order and behavior coverage, while allowing each language document to use its own natural prose and examples.
- Preserve rule IDs, option names, enum values, code, and URLs exactly.
- Translate the explanation and headings consistently; do not change behavior in translation. English prose and examples should follow English writing conventions, and Chinese prose and examples should follow Chinese writing conventions.
- Do not copy Chinese examples into the English document merely to make the blocks identical. Keep behavior-defining syntax and literals unchanged when the example depends on them.
- Update both files in the same change.

## Verification

After editing, verify the document against the implementation and run the narrowest relevant checks:

1. Check headings, rule IDs, option names, defaults, links, code-fence languages, and English/Chinese section parity.
2. Confirm every important example maps to a valid/invalid or fixer test or fixture.

Before finishing, ensure the docs do not claim unsupported options, missing ignored contexts, unsafe fixes, or behavior belonging to another rule.
