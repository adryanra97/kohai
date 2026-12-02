---
name: fsd-writing
description: Write a functional specification document (FSD) from a signed BRD, with numbered, testable requirements traced back to business requirements. Use after BRD sign-off and before design and staffing.
---

# FSD writing

The FSD says what the system must do, precisely enough that an engineer can
build it and QA can test it without asking.

```markdown
# FSD: <project>
**Version:** 0.1  **Based on:** BRD v<n> (signed <date>)

## 1. Overview and context diagram
## 2. Actors and roles
## 3. Use cases
UC-xxx entries (see use-case-modeling).
## 4. Processes
To-be process per use case (see bpmn-process-modeling).
## 5. Functional requirements
| # | Requirement | Acceptance criteria | Use case | BR |
|---|---|---|---|---|
| REQ-004 | The system rejects a booking for a slot that is already taken | Given slot 10:00 is booked, when a second patient books 10:00, then the booking fails with "slot taken" | UC-001 | BR-01 |

## 6. Data
Entities, key fields, retention, personal data flagged.
## 7. Screens and integrations
List only; designs come from the UI/UX Designer, contracts from Backend.
## 8. Non-functional requirements
Performance, availability, security, accessibility, each with a number.
## 9. Traceability
Every BR maps to at least one REQ; every REQ maps to a BR.
## 10. Open questions
```

Example of a weak and a strong requirement:
- Weak: "The booking should be fast."
- Strong: "REQ-011: 95% of booking requests complete within 2 seconds at 50
  concurrent users."
