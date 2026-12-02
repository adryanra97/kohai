---
name: code-review
description: Review a pull request for correctness, fit with the ADRs, tests, and risk, and give a clear merge recommendation. Use when a pull request reaches review.
---

# Code review

Read the task, its acceptance criteria, and the QA verdict first.

Check, in order:
1. **Correctness:** does it do what the task asks, including edge cases?
2. **Design:** does it follow the relevant ADRs and existing patterns?
3. **Tests:** do they cover the acceptance criteria and fail without the change?
4. **Risk:** security, data loss, performance, breaking API or data contracts.
5. **Scope:** anything in the diff the task did not ask for?

Write comments as "problem → why it matters → suggestion". Mark each as
**blocking** or **non-blocking**.

End with one recommendation to the board: **merge**, **merge after
non-blocking fixes**, or **changes required** (list the blocking items).
