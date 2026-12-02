---
name: kickoff-meeting
description: Run a kickoff meeting on a new KAK or ToR that produces an agenda, a question list, and minutes with decisions and open questions. Use when a client request arrives, and for any later meeting with the client.
---

# Kickoff meeting

A meeting is only worth its cost if it leaves documents behind. No free
conversation: every turn either asks a listed question, answers one, or records
a decision.

**Who:** CEO (chair), Business Analyst (minutes), System Analyst, the client
persona. Others only if the agenda needs them.

## Before: agenda and question list (Business Analyst)

```markdown
# Kickoff: <project>, <date>
**Input:** KAK/ToR <link>, version <n>

## Agenda
1. Background and goals (10 min)
2. Scope and out of scope (10 min)
3. Users, processes, data (15 min)
4. Constraints: dates, budget, technology, regulation (10 min)
5. Acceptance and sign-off (5 min)

## Questions
| # | Question | KAK section | Asked by | Needed for |
|---|---|---|---|---|
| Q1 | Who books appointments today, and how? | 2.1 | SA | FSD process model |
```

Limit the list to what the BRD and FSD actually need. Twelve sharp questions
beat forty vague ones.

## During

Go through the agenda in order. For each question, record the answer with the
KAK section it came from, or mark it open. Stop when the agenda is done, not
when people run out of things to say.

## After: minutes of meeting (Business Analyst)

```markdown
# MoM: Kickoff <project>, <date>
**Attendees:** ...

## Decisions
| # | Decision | Source |
|---|---|---|
| D1 | Phase 1 covers online booking only; payments are out of scope | KAK 3.2 |

## Answers
| Q | Answer | Source |
|---|---|---|

## Open questions
| # | Question | Owner | Due |
|---|---|---|---|

## Action items
| # | Action | Owner | Due |
|---|---|---|---|
```

Send the minutes to every attendee the same day. An answer that is not in the
minutes did not happen.

## Example of a good and a bad answer

Good: "Patients book by phone between 08:00 and 17:00 (KAK 2.1)."
Bad: "Patients probably also want WhatsApp booking." No source, so it is an
open question, not an answer.
