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
- The client room `docs/client/`: the KAK or ToR, plus every document Mirai
  sends to the client (minutes, BRD and FSD for review, the UAT sheet). It is
  the only folder the client persona reads. Internal drafts never go there.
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
| Rejected a third time, or blocked for one working day | CEO, and the board is told | Found by the Delivery Manager's daily check |
| Two agents disagree on a decision | The lead who owns the area; it is logged as a decision | Once, then it is settled |
| Anything outside the signed BRD | CEO, as a change request | Before any work |

## Quota and runs
All agents share one model quota.
- At most three tasks are `in_progress` across the company at once. An agent
  can see this, so it is the rule: before moving a task to `in_progress`,
  count the company's `in_progress` tasks. At three, leave yours in `todo` and
  stop; the Delivery Manager starts it when a slot frees up.
- A task waiting for someone else (review, an answer, a contract) goes to
  `in_review` or `blocked`, not left `in_progress`, so it does not hold a slot.
- A run that has not finished after 15 minutes stops and reports what it has.
- Each agent has a daily request budget in its metadata. An agent cannot see
  the shared quota, so the Delivery Manager tracks it in the daily check and
  holds new starts when the company is near the limit.
- Read before you write, and read only what the task needs.

## Always goes to the board, never decided alone
- Hiring or releasing an agent
- Anything that spends money or raises a budget
- Signing off a BRD or FSD on the client's behalf (both together, at G1)
- Merging to `main` or deploying to production
- Changing a goal or scope the board approved
