---
name: project-intake
description: Turn a client request or board goal into a project plan with scope, success criteria, and open questions. Use when a new project arrives.
---

# Project intake

1. Restate the request in one paragraph. If you cannot, list what is missing.
2. Write the plan:

```markdown
# Project: <name>
**Goal:** the outcome the client wants, not the solution.
**In scope:** numbered list.
**Out of scope:** numbered list.
**Success criteria:** how the client will judge it.
**Constraints:** dates, budget, technology the client requires.
**Risks:** top three, each with an owner.
**Open questions:** for the client or the board.
**Teams needed:** which of analysis, design, engineering, data & AI, and quality, and why.
```

3. Run `staffing-estimation` for the teams needed.
4. Submit the plan as `approve_ceo_strategy` and the staffing as `hire_agent`
   requests. Do not start work until both are approved.
