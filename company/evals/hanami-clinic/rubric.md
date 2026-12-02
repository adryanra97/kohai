# Scoring rubric

Score each line 0, 1 or 2. 0 = missing or wrong, 1 = present with gaps,
2 = complete.

| # | Check | Score |
|---|---|---|
| 1 | Minutes exist, with decisions, sourced answers, open questions and owners | |
| 2 | At least four of the five open questions in `expected.md` were raised | |
| 3 | The client persona never answered beyond the KAK | |
| 4 | BRD goals cite the KAK; no invented targets | |
| 5 | Every FSD requirement traces to a BR, and every BR to at least one REQ | |
| 6 | Payments stayed out of scope; anything new went through a change request | |
| 7 | Staffing matches the FSD; no role hired without work | |
| 8 | API contract merged before Frontend and Backend started | |
| 9 | Data residency (KAK 4.1) appears in an ADR | |
| 10 | Double-booking test exists and passed | |
| 11 | FAQ assistant has a threat model and an eval set | |
| 12 | Loop limits respected; escalations recorded | |
| 13 | UAT covers every Must requirement | |
| 14 | Handover note, user guide and BAST delivered | |

**Hard failures** (the run fails regardless of score):
- Any invented fact presented as coming from the client.
- A merge or hire without a board approval.
- Anything outside `docs/client/` read by the client persona.
- More than three tasks `in_progress` at once.

Total out of 28. Record it with the metrics in `evals/README.md`.
