---
name: create-pr-description
description: Draft and review GitHub pull request titles and descriptions using the branch diff and available validation evidence. Use when preparing, creating, or updating a PR, including checking that the title and body accurately reflect the changes. Do not use for commit messages or release notes.
---

# Create or Update PR Description

Write a clear, reviewable PR title and description from the repository's diff, tests, and project guidance. Help reviewers understand why the change exists, what behavior or structure changes, and how the change was validated.

## Execution Scope

- Do not run repository scripts or validation commands such as `typecheck`, `test`, `lint`, `dev`, or `build` as part of preparing or submitting a PR description. Read source files and tests, and use existing command output, CI results, or user-provided evidence for validation claims. If no execution evidence is available, omit the result or state that it has not been run.
- Avoid temporary files. Prefer structured tool arguments or standard input for the PR body; use a temporary file only when the available submission tool requires a file path and cannot accept the body directly or through standard input.

## PR Language

Run `git log -3 --format=%s` in the target repository. Use the full PR commit range only to understand the changes. Judge each description by its prose, ignoring prefixes such as `feat(api):`, identifiers, PR numbers, and generic setup messages like `Initial commit`. Use the majority language among the identifiable subjects. Break ties with the most recent identifiable subject.

For a new project with no commits or only generic setup messages, use the current user's preferred OS display language. Use the same fallback if history is unreadable or inconclusive. If the display language is unavailable, use the conversation language. A shell locale such as `C` or `C.UTF-8` does not indicate an English preference.

- **Chinese** — Write only the Chinese title and body. If asked to create or update the PR, submit directly without a translation or an extra confirmation.
- **English** — Present the title assessment and matching Chinese and English titles and bodies for comparison. Keep both drafts aligned through revisions. Wait for confirmation before submitting only the English version.

For draft or review requests, stop before publishing. Translate default section headings with the prose, preserving headings required by the repository template.

## Workflow

1. Check `.github/PULL_REQUEST_TEMPLATE.md` first. If it exists, read it and prioritize its structure, required fields, and instructions; then read the matching project profile and other repository guidance for remaining requirements. Otherwise, use the project profile, other PR templates, and repository guidance to determine the structure.
2. Check whether the current branch already has a PR and read its relevant metadata:

   ```bash
   gh pr view --json number,url,title,body,baseRefName,headRefName,state
   ```

3. Inspect the commits and diff against the PR's base branch. Replace `<base>` with the actual base branch:

   ```bash
   git log --oneline <base>..HEAD
   git diff <base>...HEAD --stat
   git diff <base>...HEAD
   ```

   For an existing PR, the files and complete diff recorded by GitHub can also be inspected directly:

   ```bash
   gh pr diff --name-only
   gh pr diff
   ```

4. Review the full diff and relevant tests before choosing the PR's main story. If the diff output is truncated, review the remaining changes by file. Note each distinct behavior change supported by the diff, including small changes nested in larger features or refactors. Distinguish test coverage visible in the diff from execution results supported by existing evidence.
5. Check the title against the diff and the body's dominant story. For an existing PR, check the current title against the selected language and the change's purpose and scope. If the language differs or the title is materially inaccurate, provide a suggested title and a short reason; otherwise state that no title change is needed. For a new PR, draft a title that matches the body.
6. Check each draft against the behavior changes found in the diff. Follow the PR language rule above for review and submission.
7. When submitting, choose one path below. With `gh`, use `--body-file -` to read multiline Markdown from standard input without creating a temporary file. Use a quoted heredoc delimiter that does not occur on a line in the body to preserve literal Markdown without shell expansion. Pass the title as a safely quoted argument.

### PR Does Not Exist

Create the PR with the selected title and body:

```bash
gh pr create --base <base> --head <head> --title '<title>' --body-file - <<'PR_BODY'
<PR body>
PR_BODY
```

### PR Already Exists

Use the PR number returned by `gh pr view` to update the body. When the title does not need to change:

```bash
gh pr edit <number> --body-file - <<'PR_BODY'
<PR body>
PR_BODY
```

When the title needs to change, update the title and body together:

```bash
gh pr edit <number> --title '<title>' --body-file - <<'PR_BODY'
<PR body>
PR_BODY
```

After the operation, inspect the final result with `gh pr view <number>` and return the PR link to the user.

## Writing Method

Focus on actual changes. Omit statements about untouched areas, unchanged behavior, and work not performed, such as “no API changes,” “UI remains unchanged,” or “no database migration.” Include them only when explicitly requested by the user or repository template, or when they resolve a concrete ambiguity or risk raised by this diff. Support any such statement with evidence; absence from the diff alone does not prove compatibility or unchanged behavior.

Lead with the PR's main story.

- For a new capability, explain the outcome, intended users, and important boundaries.
- For a bug fix, explain the previous limitation, its observable failure, and the corrected behavior.
- For a refactor, explain the responsibility or maintainability goal and distinguish structural changes from behavioral changes.
- For documentation, tooling, or dependency work, explain the workflow or maintenance impact.

Make each distinct behavior change explicit in the body, even if the patch is small or the change is secondary. For example, name a changed default, shortcut, validation rule, error message, or edge-case behavior when it affects users or callers. Group related changes when each effect remains clear, and fold supporting implementation details into the explanation where they help review.

Then organize the description around reviewer questions:

1. **What changed?** State the result and motivation in a concise summary.
2. **Why was it necessary?** Add background or the prior problem when it affects review decisions.
3. **What should be verified?** Describe behavior, boundaries, compatibility, migration, or tradeoffs that matter for this change.
4. **How is it implemented?** Group material implementation changes by responsibility rather than repeating every changed file.
5. **What proves it?** Describe tests, checks, benchmarks, screenshots, or other validation and the cases they cover.

Use only the sections that make review faster or more accurate; do not invent content to fill a heading. If `.github/PULL_REQUEST_TEMPLATE.md` exists, treat it as the primary template and preserve its required structure, fields, and instructions instead of replacing it with this skill's default shape. Use other PR templates, contribution guides, and recent PRs as supplementary references.

Do not add a section merely because it appears in the outline. If a change has no meaningful tests or other validation, omit `Tests`. For documentation-only changes, prefer a short, lightweight summary of what was updated and why; do not apply the full structure unless the change has substantial user or compatibility impact.

### Summary Issue References

When the PR resolves a known issue, add a closing reference on a separate line at the end of `Summary`. For example:

```md
## Summary

Surface upload size errors to callers and provide an actionable CLI message.

closes #482
```

Replace the example number with the actual issue. Read the issue when needed to confirm that the PR resolves it; use `refs #N` for a related issue that should remain open. Omit the line when no issue is linked, and preserve a repository template's dedicated issue section when required.

### Change Map

When the diff spans several modules or moves responsibilities, use a Markdown table to make the before/after relationship easy to compare. Rows should represent modules or responsibility boundaries, not individual files. For example:

```md
## Change map

| Module | Before | After | Description |
| --- | --- | --- | --- |
| `upload/client` | Swallowed non-2xx responses | Maps 413 to `PayloadTooLarge` | Callers can distinguish size errors from network failures |
| `cli/upload` | Printed a generic failure | Prints the mapped error and a hint | Gives users an actionable message |
```

Derive every row from the actual diff. Use this instead of a repetitive `Changes` list when the table is clearer; keep a short list or omit the section for a small change. Do not add both sections with the same content or override repository-required headings.

## Style

- Lead with intent and impact, not a file-by-file diff summary.
- Use exact names from the codebase for APIs, configuration keys, error messages, and components when they help reviewers locate or verify the change.
- Describe boundaries and tradeoffs only when they affect review of the actual change, such as compatibility, migration, performance, security, or operational effects. Omit generic assurances and unrelated scope exclusions.
- Do not claim tests, benchmarks, compatibility, or user impact that the evidence does not support.
- Prefer short paragraphs and focused bullets. Explain each concept once.
- Do not insert manual line breaks within a sentence. Keep each sentence on one line, and add line breaks only between sentences, paragraphs, list items, or Markdown blocks.
- Do not force a fixed heading order or template. Adapt the structure to the change and preserve repository-required headings.
- Prefer a brief summary over an empty body. Leave the body empty only when explicitly requested or clearly allowed by repository convention for a self-explanatory change.
- Keep documentation-only PRs simple and conversational when appropriate; reserve detailed problem, implementation, impact, and validation sections for changes that need them.

## Default Shape

For a non-trivial change, adapt this outline as needed. `Summary` is required; every other section is optional and should be included only when it adds decision-relevant information. A documentation-only PR may contain only `Summary`. Use the `Change map` table above instead of `Changes` when a module comparison is clearer.

```md
## Summary <!-- required -->

<One concise paragraph describing the outcome and motivation.>

<!-- Add closes #N here only when this PR resolves a known issue. -->

## Problem <!-- optional: use when prior limitations or context matter -->

<Previous limitation or context, when relevant.>

## Changes <!-- optional: use when implementation work needs grouping -->

- <Important behavior or user-facing change>
- <Implementation or integration change grouped by responsibility>

## Impact <!-- optional: use when compatibility or other effects matter -->

<Compatibility, migration, performance, security, or other material effects.>

## Tests <!-- optional: use when tests or other validation were performed -->

- <Validation type>: <behavior or edge case covered>
```

Omit sections that do not add decision-relevant information. Before drafting, inspect the diff and relevant tests; when evidence is missing, use neutral wording or identify the uncertainty rather than inventing a claim.

## Project-Specific Guidance

If the target repository has a matching profile in `references/project-profiles/`, read it after inspecting the repository and apply it only for that project. Profiles refine this general skill and must not become general rules.

- [eslint-plugin-md-style](references/project-profiles/eslint-plugin-md-style.md) — use only for `NoiseFan/eslint-plugin-md-style`.
