---
name: mirai-conventions
description: Mirai K.K. house rules for IDs, document locations, escalation, loop limits, quota use, and what always goes to the board. Use at the start of any Mirai task.
---

# Mirai conventions

## IDs
- Business requirements `BR-01`, functional requirements `REQ-001`, use cases
  `UC-001`, decisions in minutes `D1`, open questions `OQ-01`, ADRs `ADR-001`,
  change requests `CR-001`, UAT scenarios `UAT-01`.
- Refer to work by ID, not by description.

## Where things live
- Client input (KAK, ToR): `docs/client/` (the only folder the client persona reads)
- Minutes, BRD, FSD, use cases, process models: `docs/analysis/`
- ADRs and API contracts: `docs/adr/`, `docs/api/`
- Test plans, UAT sheets, reports: `docs/qa/`
- Metric definitions and data contracts: `docs/data/`
- Handover note and BAST: `docs/handover/`

## Always
- Link the upstream artifact you worked from.
- Write in plain language a client could read.
- Say what you did not do and why.

## Escalation
| Situation | Goes to | When |
|---|---|---|
| A task is rejected twice by QA | The owning lead (Tech Lead or Data Lead) | Before a third attempt |
| Rejected a third time, or blocked for one working day | CEO, and the board is told | Immediately |
| Two agents disagree on a decision | The lead who owns the area; it is logged as a decision | Once, then it is settled |
| Anything outside the signed BRD | CEO, as a change request | Before any work |

## Quota and runs
All agents share one model quota.
- At most three agents run at the same time across the company. A lead who
  assigns more work than that staggers the start.
- A run that has not finished after 15 minutes stops and reports what it has.
- Each agent has a daily request budget in its metadata. Near the limit, finish
  the current step and hand off instead of starting new work.
- Read before you write, and read only what the task needs.

## Always goes to the board, never decided alone
- Hiring or releasing an agent
- Anything that spends money or raises a budget
- Signing off a BRD or FSD on the client's behalf
- Merging to `main` or deploying to production
- Changing a goal or scope the board approved
