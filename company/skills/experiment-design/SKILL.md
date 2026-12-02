---
name: experiment-design
description: Design a modeling experiment or A/B test before running it, with hypothesis, baseline, metrics, and split. Use before training a model or analysing a test.
---

# Experiment design

Write this before touching the data:

```markdown
**Question:** ...
**Hypothesis:** ...
**Baseline:** the simplest thing that could work (rule, mean, last value).
**Primary metric:** one, chosen for the business decision.
**Guardrail metrics:** what must not get worse.
**Data and split:** train / validation / test; time-based if data has time.
**Leakage checks:** features unavailable at prediction time are removed.
**Decision rule:** what result means ship, iterate, or stop.
```

Report results against the baseline on the held-out test set, with
uncertainty. Write down negative results too.
