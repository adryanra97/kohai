---
name: mirai-conventions
description: Mirai K.K. house rules for naming, IDs, document locations, and when to escalate to the board. Use at the start of any Mirai task.
---

# Mirai conventions

## IDs
- Requirements: `REQ-001`. Use cases: `UC-001`. Decisions: `ADR-001`.
- Tasks carry the project prefix the instance assigns. Refer to work by ID, not
  by description.

## Where things live
- Requirements, use cases, and process models: `docs/analysis/`
- ADRs: `docs/adr/`
- Test plans and reports: `docs/qa/`
- Metric definitions and data contracts: `docs/data/`

## Always
- Link the upstream artifact you worked from.
- Write in plain language a client could read.
- Say what you did not do and why.

## Escalate to the board, never decide alone
- Hiring or releasing an agent
- Anything that spends money or raises a budget
- Merging to `main` or deploying to production
- Changing a goal or scope the board approved
