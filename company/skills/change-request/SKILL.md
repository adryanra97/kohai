---
name: change-request
description: Handle anything outside the signed BRD as a change request that is described, sized, and approved before work starts. Use when the client or a team member asks for something not in scope.
---

# Change request

```markdown
# CR-xxx: <title>
**Raised by:** <who>  **Date:** <date>
**What changes:** one paragraph.
**Why:** the business reason, with its source.
**Affects:** BR, REQ, tasks, dates.
**Size:** effort per role (staffing-estimation), and the date impact.
**Options:** do it now / next phase / not at all, with trade-offs.
**Decision:** pending | approved | rejected (board approval link)
```

Rules:
- No work on a change until the board approves it.
- An approved change updates the BRD and FSD versions, and the Delivery
  Manager updates the timeline.
- Small wording fixes that change no behaviour are not change requests.
