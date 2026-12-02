---
name: task-writing
description: Write a task another agent can complete without asking questions. Use when creating or splitting tasks.
---

# Task writing

A task is sized for one pull request or one document, owned by one agent.

```markdown
# <verb> <object>

**Owner:** <role>
**Traces to:** REQ-xxx, UC-xxx, ADR-xxx, design link

## Scope
What to change, in two to four sentences.

## Acceptance criteria
- [ ] Observable, testable outcome
- [ ] ...

## Non-goals
What not to touch in this task.

## Depends on
Other task IDs that must finish first, or "None".
```

Checks before assigning:
- Each acceptance criterion can be marked pass or fail by QA.
- The owner role actually owns this artifact (see the handbook, section 4).
- The task does not depend on a decision nobody has made yet.
