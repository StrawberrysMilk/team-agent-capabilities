# eslint-plugin-md-style PR Profile

Use this profile only for `NoiseFan/eslint-plugin-md-style` (or a local checkout whose remote identifies that repository). The profile captures the author's observed style in PRs 36, 39, and 38; repository instructions and the user's current request take precedence.

## Voice and Structure

- Use concise, technical language. Follow the skill’s PR language rule.
- For a new rule or behavior, prefer `## Summary`, then a focused `### Rule details` section, an example or before/after pair when useful, `### What changed`, and `### Tests`.
- For a bug fix, add `### Problem` to explain the previous model and the observable failure before describing the implementation.
- For an internal refactor, group changes by responsibility rather than listing every file. Use `## Summary` and, when useful, `## Changes`; add `## Behavioral Impact` only for material effects or a concrete compatibility concern raised by the diff. Mention unchanged public behavior only when it resolves that concern and evidence supports it.
- Omit sections that do not add useful review context. For a very small change, a concise summary may be sufficient.

## Content Preferences

- Emphasize behavior and parser/rule boundaries when they are part of the change, including nesting, adjacent or file-edge cases, ignored syntax, and autofix behavior.
- Use short explanatory bullets and numbered implementation items. Put identifiers, paths, rule names, and APIs in backticks.
- Include a small Markdown example and `fixes to:` only when the transformation or syntax boundary is easier to understand visually.
- In `### Tests`, name the coverage purpose (for example unit, integration, fixture, snapshot, or regression) and the edge cases it protects.
- Include AST Explorer or other diagnostic links only when they materially help reviewers inspect a parser or AST change.
- Do not invent a fixed claim about compatibility or autofix; derive it from the diff and tests.
