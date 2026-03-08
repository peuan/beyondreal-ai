---
name: commit
description: Stage and commit changes with a message that follows the project's commit-msg hook format (<Type>: <message>). Use when the user wants to commit, create a git commit, or stage and commit changes.
---

# Smart Git Commit

Stage and commit changes with a properly formatted commit message following the project's husky `commit-msg` hook.

## Commit Message Format

The hook enforces this pattern:

```
<Type>: <message>
```

**Allowed types (case-sensitive, PascalCase):**

| Type       | When to use                                                 |
| ---------- | ----------------------------------------------------------- |
| `Feat`     | New feature or capability added                             |
| `Fix`      | Bug fix or correction                                       |
| `Refactor` | Code restructured without behavior change                   |
| `Style`    | Formatting, whitespace, linting — no logic change           |
| `Docs`     | Documentation only changes                                  |
| `Test`     | Adding or updating tests                                    |
| `Perf`     | Performance improvement                                     |
| `Chore`    | Build process, tooling, dependencies, config — no prod code |

**Examples:**

```
Feat: add user authentication flow
Fix: resolve null pointer in payment service
Refactor: extract validation logic into shared util
Test: add unit tests for student service
Chore: update pnpm lockfile
```

## Instructions

### Step 1 — Understand the Changes

Run the following in parallel to gather context:

1. `git status` — see which files are staged/unstaged/untracked
2. `git diff` — see unstaged changes
3. `git diff --cached` — see already-staged changes
4. `git log --oneline -5` — see recent commit style for reference

### Step 2 — Determine Scope & Type

Analyze the diff output to determine:

- **What changed?** (files, functions, logic)
- **Why does it matter?** (new feature, bug, cleanup, etc.)
- **Which type fits best?** (use the table above)

Rules for choosing the type:

- If multiple types apply, pick the **dominant** change (e.g., if 80% is new code → `Feat`)
- `Refactor` vs `Style`: `Refactor` changes structure/logic, `Style` is purely cosmetic
- `Chore` is for anything that doesn't affect production runtime behavior

### Step 3 — Draft the Commit Message

- Format: `<Type>: <concise description in imperative mood>`
- Use **imperative mood**: "add", "fix", "update", "remove" — NOT "added", "fixes", "updating"
- Keep the message **under 72 characters**
- Be specific: "Fix null check in payment service" > "Fix bug"
- Do NOT add a body or footer unless explicitly requested

### Step 4 — Stage Files

- Stage only relevant files (avoid accidentally staging `.env`, secrets, or unrelated changes)
- If there are untracked files that are clearly part of the change, include them
- Warn the user if you see potentially sensitive files (`.env`, credentials, keys)

Use specific file paths rather than `git add .` or `git add -A`:

```bash
git add src/path/to/file1.ts src/path/to/file2.ts
```

Unless the user explicitly says "stage all" or "add all files", stage only modified/new tracked files relevant to the change.

### Step 5 — Commit

Use a HEREDOC to pass the message:

```bash
git commit -m "$(cat <<'EOF'
<Type>: <message>
EOF
)"
```

### Step 6 — Verify

Run `git status` after committing to confirm success. Show the user the resulting commit hash and message.

## Edge Cases

- **Nothing to commit:** Report this clearly; do not create an empty commit.
- **Merge commits:** These are auto-formatted by git (`Merge branch ...`) and are already valid — do not interfere.
- **Hook failure:** If the hook rejects the message, fix the format and retry with a NEW commit (never amend).
- **User provides a message:** Use it directly if it already matches the format. If it doesn't match, warn the user and suggest a corrected version before committing.

## What NOT to Do

- Never use `--no-verify` to bypass the hook
- Never use `--amend` unless the user explicitly asks
- Never force-push
- Never commit `.env` or secret files
- Never use `git add -A` or `git add .` without explicit user approval
