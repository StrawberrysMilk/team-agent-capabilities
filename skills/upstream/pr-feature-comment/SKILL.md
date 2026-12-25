---
name: pr-feature-comment
description: Draft a GitHub pull request comment that explains a feature's intent, user-facing behavior, usage flow, and result.
---

# PR Feature Comment

Use this skill when the user wants a functional explanation in a pull request comment. Keep the comment focused on what the feature is for and what users can do with it. Put implementation details, test evidence, and file-by-file change summaries in the PR body instead.

Use the subjects of the three most recent commits to determine the primary language and provide Chinese and English drafts for review. After explicit confirmation, update a similar comment by the current user or post a new comment if none exists.

## Workflow

1. Identify the repository and pull request. Prefer the PR associated with the current branch. If the user provides a PR URL or number, use that PR. Read the PR title, body, changed files, and relevant tests or documentation needed to understand the user-visible behavior.
2. In the target repository, run the following command `git log -3 --format=%s` to read up to three recent commit subjects. Use the most common identifiable language as the primary draft language. Break ties using the most recent subject with an identifiable language.
3. Inspect existing issue comments on the PR. Determine the authenticated GitHub user, then find the latest comment by that user whose purpose is a functional feature explanation for this PR. A comment is similar when it describes the same PR's feature intent or user-facing behavior, even if its wording or headings differ.
4. Draft the comment in both languages. Put the primary-language draft first and the other language immediately below it as a comparison. If the dominant history language is English, always include the Chinese comparison. Keep both drafts semantically aligned. Do not translate identifiers, product names, setting names, keyboard shortcuts, route names, or code symbols unless the product itself provides a localized name.
5. Present the drafts for review before any external mutation. State whether the intended operation is `create` or `update`, and include the existing comment URL and ID when updating. Do not create, edit, submit, or commit anything until the user explicitly confirms the exact draft and operation.
6. After explicit confirmation, perform exactly the planned operation. Update the identified comment when a similar comment by the current user exists. Otherwise create a new comment. Do not alter unrelated comments, the PR body, the PR title, commits, or repository files.
7. Verify the resulting comment through GitHub and report its URL, operation, language used for the posted comment, and the comparison draft that was reviewed.

## Comment content

Use these sections when they add information. Keep the comment concise and adapt the wording to the actual change.

```md
## Design intent

What user problem or workflow does this change address, and what experience is it meant to improve?

## Feature overview

What new or changed user capability does the PR provide?

## How to use it

Where the user enters the feature and the main actions they take. Integrate the entry point into this flow instead of creating a separate entry-point section.

## User-visible result

What the user gets after using the feature and how it relates to the existing workflow.
```

The design intent should describe product purpose, not implementation motivation. The usage section should make the entry point, main flow, and relevant choices understandable without reading the code. Include a boundary only when it changes what a user can do or expect.

## Writing boundaries

- Describe user-visible capabilities, not implementation mechanics.
- Omit internal classes, data structures, algorithms, pixel units, event thresholds, thread details, and test commands unless the user explicitly asks for them.
- Do not turn the comment into a PR body. Avoid file lists, implementation sections, test reports, and generic claims about unchanged areas.
- Explain the reason for the feature before listing its controls or settings.
- Use the exact product labels from the PR or repository for settings, buttons, pages, and shortcuts.
- Derive every behavior claim from the diff, PR context, tests, documentation, or user-provided evidence. Do not infer unsupported behavior.
- Keep the English and Chinese drafts equivalent in scope and detail. Do not add a feature in one language only.
- Preserve Markdown code spans for shortcuts and product identifiers where they appear in the source wording.

## Language selection

Always show both drafts for confirmation. Post the draft in the primary language identified from the commit subjects unless the user explicitly chooses the other one. If the subjects give no clear language signal, confirm which draft to post along with the planned operation.

## Existing-comment decision

Only comments authored by the authenticated current GitHub user count for the create-or-update decision. Prefer the latest similar functional comment. If none exists, plan a new comment. If one exists, plan an edit to that comment and preserve its relevant context while replacing its functional explanation with the confirmed draft.

## Confirmation gate

Confirmation must happen after the drafts and the create-or-update decision are visible, immediately before the mutation. A general request to prepare or review a comment does not authorize posting or editing it. If the user changes the wording or operation, show the revised final draft and ask for confirmation again.

## GitHub operations

Use read-only GitHub operations while preparing the draft, such as `gh pr view`, `gh api`, and `gh pr diff`. After confirmation, use the smallest operation that matches the decision:

```sh
gh pr comment <number> --body-file - <<'COMMENT'
<confirmed primary-language draft>
COMMENT
```

```sh
gh api --method PATCH repos/<owner>/<repo>/issues/comments/<comment-id> \
  -f body='<confirmed primary-language draft>'
```

Use a safely quoted body or a structured argument that preserves Markdown. Do not perform either mutation command before confirmation.
