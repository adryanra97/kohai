---
name: use-case-modeling
description: Model actors and use cases with main and alternate flows, traced to requirements. Use after requirements are drafted.
---

# Use case modeling

1. List actors (human roles and external systems).
2. Name each use case as a goal: "Submit talent request", not "Request screen".
3. Write each use case:

```markdown
### UC-001 <goal>
**Primary actor:** ...
**Preconditions:** ...
**Main flow:**
1. Actor ...
2. System ...
**Alternate flows:**
- 2a. If ..., then ...
**Postconditions:** ...
**Traces to:** REQ-xxx
```

4. Draw the use case diagram in Mermaid or PlantUML next to the text.
5. Every Must requirement traces to at least one use case; flag any that don't.
