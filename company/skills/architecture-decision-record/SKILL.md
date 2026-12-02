---
name: architecture-decision-record
description: Record a significant technical decision with context, options, and consequences as a numbered ADR. Use when choosing frameworks, data stores, integration patterns, or anything costly to reverse.
---

# Architecture decision record

Write one ADR per decision in `docs/adr/ADR-NNN-<slug>.md`:

```markdown
# ADR-NNN: <decision>
**Status:** Proposed | Accepted | Superseded by ADR-xxx
**Date:** YYYY-MM-DD
**Traces to:** REQ-xxx

## Context
The forces at play: requirements, constraints, team skills, cost.

## Options considered
1. Option: pros and cons
2. Option: pros and cons

## Decision
What we chose and the main reason.

## Consequences
What becomes easier, what becomes harder, what we must now do.
```

Never edit an accepted ADR's decision; supersede it with a new one.
