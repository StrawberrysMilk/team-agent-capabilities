---
name: git-commit
description: Generate Conventional Commits-style git commit messages from repository changes. Use when Codex needs to write, rewrite, review, or validate a commit message from staged or unstaged diffs, while deriving the correct type, scope, subject, and optional body from the current repository rather than assuming fixed scopes.
---

# Git Commit

## Overview

Write commit messages from actual repository changes. Prefer concise, intention-focused messages over file-by-file diff summaries. Use `references/commit-convention.md` as the baseline style guide when available, then adapt scope and wording to the current repository.

Use the configured system language for user-facing explanations, recommendations, and status updates. If the system language is unavailable, use the language of the current conversation.

## Workflow

1. Inspect the change set first.
   - Prefer `git diff --staged` when changes are staged.
   - Use `git diff` when no staged diff exists or when the user asks about unstaged changes.
   - Use `git status --short` to understand file scope.
   - If the repository contains a commit convention file, read it before writing the message. Check likely names such as `COMMIT_CONVENTION.md`, `CONTRIBUTING.md`, `.github/COMMIT_CONVENTION.md`, or `.github/CONTRIBUTING.md`.
   - Choose the message language using the rule below.

2. Choose one commit intent.
   - If changes contain unrelated intents, recommend splitting commits.
   - If the user still wants one message, choose the dominant intent and explain the tradeoff briefly.

3. Choose the header:

```text
<type>(<scope>): <subject>
```

4. Add a body only when the header cannot summarize the important changes clearly.

## Message Language

Run `git log -3 --format=%s` in the target repository. Judge each description by its prose, ignoring prefixes such as `feat(api):`, identifiers, PR numbers, and generic setup messages like `Initial commit`. Use the majority language among the identifiable subjects. Break ties with the most recent identifiable subject.

For a new project with no commits or only generic setup messages, use the current user's preferred OS display language. Use the same fallback if history is unreadable or inconclusive. If the display language is unavailable, use the conversation language. A shell locale such as `C` or `C.UTF-8` does not indicate an English preference.

- **Chinese** — Write the subject and any body in Chinese. If asked to commit, commit directly without a translation or an extra confirmation.
- **English** — Show separate Chinese and English versions of the full message for comparison. If asked to commit, wait for confirmation and commit only the English version.

Keep the same type and scope in both versions. A request to draft or review a message alone does not authorize a commit.

## Type Selection

- `feat`: new feature
- `fix`: bug or defect fix
- `perf`: performance improvement
- `refactor`: implementation restructuring without external behavior changes
- `style`: formatting or code style only
- `test`: test additions or adjustments
- `docs`: documentation or comments
- `chore`: dependencies, build, scaffolding, and miscellaneous maintenance
- `ci`: CI changes
- `types`: type definition changes
- `revert`: revert an existing commit
- `wip`: temporary work-in-progress commit

For mixed changes, either split commits or use the dominant type in the header and type-prefixed bullets in the body.

## Scope Selection

Derive `scope` from the current repository. Do not reuse scopes from the reference file unless they match actual changed paths or local conventions.

Use this priority:

1. Use scopes explicitly defined by the repository's own commit convention.
2. Use a stable workspace/package/app/module name from changed paths, such as `api`, `web`, `cli`, `core`, `ui`, `docs`, or the package name.
3. Use a more precise long-lived submodule name only when the change is clearly concentrated there and the name is reusable.

If no meaningful scope is required by the repository's convention, omit it only when the local style allows scope-less headers.

## Subject And Body

Write the subject as the core intent of the change. Prefer the shortest wording that still makes the intent clear. Do not pack implementation details, secondary changes, or a full change summary into the subject. Keep it concrete and action-oriented, and avoid vague subjects such as `update`, `fix bug`, or `optimize code`.

Write the body when useful:

- Prefer an unordered list and use each bullet to summarize one modification.
- Keep bullets concise and limited to the important changes; omit implementation walkthroughs and file-by-file details.
- Avoid restating each changed file.
- If all bullets are the same change type, do not repeat the type in every bullet.
- If the commit mixes change types, prefix body bullets with `type:`.

Examples:

```text
feat(auth): 新增会话刷新流程

- 增加会话刷新入口，减少登录态过期后的重复认证
- 补齐旧 token 兼容逻辑，避免升级后状态丢失
```

```text
refactor: 调整发布流程

- refactor: 收敛构建与发布脚本的职责边界
- fix: 修正缺少版本号时的默认值异常
- docs: 补充新的发布流程说明
```

## Reference

Read `references/commit-convention.md` at most once per session and reuse its contents for subsequent requests. If the file does not exist, skip it for the rest of the session without retrying or searching for another copy. Continue using the rules in this skill and the repository's conventions. Override the reference's scope examples with the current repository's structure.
