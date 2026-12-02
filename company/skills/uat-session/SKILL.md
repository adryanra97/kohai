---
name: uat-session
description: Prepare and run user acceptance testing with the client against the BRD acceptance criteria, and record results for the release decision. Use before asking the board to approve a release.
---

# UAT session

**QA prepares** the sheet from section 8 of the BRD and the FSD acceptance
criteria. **The client persona** runs it on the staging preview. **The Delivery
Manager** records the outcome.

| # | Scenario | Steps | Expected | Result (pass/fail) | Notes |
|---|---|---|---|---|---|
| UAT-01 | Book a free slot | 1. Open booking 2. Pick Tue 10:00 3. Confirm | Confirmation shown, slot no longer offered | | |

Rules:
- Test on staging with realistic synthetic data, never production data.
- A failed scenario becomes a bug report linked to the task; it does not get
  fixed inside the session.
- Release goes to the board only when every Must scenario passes. Failed
  Should or Could scenarios are listed in the request as known issues.
