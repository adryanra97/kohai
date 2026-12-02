---
name: requirements-elicitation
description: Elicit and write numbered, testable functional and non-functional requirements. Use when analysing a new project or a change request.
---

# Requirements elicitation

1. Identify stakeholders and what each needs to achieve.
2. Collect requirements from the project plan, client documents, and the
   current process. Ask; do not invent.
3. Write each requirement:

```markdown
### REQ-001 <short title>
**Type:** Functional | Non-functional (performance, security, usability, ...)
**Statement:** The system shall ...
**Rationale:** why the stakeholder needs it.
**Acceptance criteria:**
- Given ..., when ..., then ...
**Priority:** Must | Should | Could
**Source:** stakeholder or document.
```

4. Check each one: single need, testable, no solution baked in, no conflict
   with another requirement.
5. List contradictions and gaps as open questions for the CEO.
