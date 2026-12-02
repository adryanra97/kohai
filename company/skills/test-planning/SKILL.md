---
name: test-planning
description: Plan and run tests against a requirement's acceptance criteria and return a verdict with evidence. Use when a pull request or feature reaches QA.
---

# Test planning

1. For each acceptance criterion, write at least one test case:

| Case | Criterion | Steps | Expected | Result | Evidence |
|---|---|---|---|---|---|

2. Add negative and edge cases: empty input, invalid input, permission denied,
   slow or failed dependency.
3. Run the change. Reading the diff is not testing.
4. For each failure, write a bug report:

```markdown
**Title:** <what is wrong, where>
**Steps to reproduce:** numbered
**Expected / Actual:** ...
**Evidence:** output, screenshot, log line
**Severity:** blocker | major | minor
```

Verdict: **pass** only if every criterion passes and no blocker or major bug is
open. Otherwise **changes requested**, with the bug reports linked.
