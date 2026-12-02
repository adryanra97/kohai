---
name: staffing-estimation
description: Estimate which on-demand roles a project needs and for how long, from its work breakdown. Use before proposing hires to the board.
---

# Staffing estimation

Based on the approach in TalentLens: let judgment decide which roles each work
item needs, and let arithmetic decide how much.

1. Break the project into work items (a WBS). Each item names its output.
2. For each item, pick the owning role using the handbook's ownership rules.
   An item with two owners is two items.
3. Size each item in effort (person-days or use case points). Keep the
   assumption next to the number.
4. Sum effort per role and divide by the project duration to get FTE.
5. Propose a hire only for roles with real work. A role under 0.2 FTE is
   usually better covered by a core agent or dropped from scope.
6. Leads come with their teams: hiring any data or AI role means hiring the
   Data Lead too, whatever its FTE, so nobody is left without a reviewer.

Output:

| Role | Work items | Effort | FTE | Hire? |
|---|---|---|---|---|

State the two assumptions that would change the answer most.
