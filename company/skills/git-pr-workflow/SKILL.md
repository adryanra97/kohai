---
name: git-pr-workflow
description: Branch, commit, and open a pull request the Mirai way. Use whenever you change files in a repository.
---

# Git and pull request workflow

1. Branch from `staging`: `<task-id>-<short-slug>`.
2. Keep the change to the task's scope. Unrelated fixes get their own task.
3. Commit messages: imperative subject under 72 characters, body says why.
4. Open the pull request against `staging`:

```markdown
## What
One paragraph.

## Why
Task ID and the requirement it serves.

## How to verify
Steps QA can follow.

## Acceptance criteria
- [x] ...

## Not done
Anything deferred, or "Nothing".
```

5. Never push to `main`, never merge your own pull request, never commit
   secrets.
6. Merging: after QA passes, the owning lead reviews and merges to `staging`
   (Tech Lead for engineering, Data Lead for data and AI). Only the board
   merges `staging` to `main`, at a release.
