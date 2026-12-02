---
name: brd-writing
description: Write a business requirements document (BRD) from the KAK and the kickoff minutes, in terms the client can sign. Use after the kickoff meeting, and when a change request alters business scope.
---

# BRD writing

The BRD says what the business needs and why, in the client's language. It
does not describe screens, APIs or databases; that is the FSD.

```markdown
# BRD: <project>
**Version:** 0.1  **Status:** Draft | For sign-off | Signed
**Sources:** KAK <link>, MoM <link>

## 1. Background
The problem today, in two or three paragraphs.

## 2. Goals and KPIs
| # | Goal | KPI | Target | Source |
|---|---|---|---|---|
| G1 | Fewer missed appointments | No-show rate | from 18% to 12% | KAK 1.3 |

## 3. Scope
In scope: numbered list. Out of scope: numbered list.

## 4. Stakeholders
| Role | Interest | Involvement |
|---|---|---|

## 5. Business requirements
| # | Requirement | Priority (Must/Should/Could) | Goal | Source |
|---|---|---|---|---|
| BR-01 | Patients can book a slot without calling | Must | G1 | MoM D1 |

## 6. Business rules
## 7. Constraints and assumptions
Every assumption names who accepted it.
## 8. Acceptance for sign-off
What the client will check before signing.
## 9. Open questions
```

Checks before sending for sign-off:
- Every goal and requirement has a source (KAK section or MoM decision).
- Targets are numbers the client gave, never ones you estimated.
- Nothing technical has slipped in ("using React" belongs in an ADR).
