---
name: sql-style
description: Write readable, reviewable SQL with CTEs, explicit columns, and stated grain. Use when writing or reviewing queries.
---

# SQL style

- One CTE per logical step, named for what it holds (`paid_orders`, not `t1`).
- Select explicit columns. No `SELECT *` outside exploration.
- State the grain in a comment above each CTE: `-- one row per customer per month`.
- Join on keys, and check row counts after joins that should not fan out.
- Filter dates with half-open ranges: `>= start AND < end`.
- Lowercase identifiers, uppercase keywords, trailing commas.
- Every query that feeds a dashboard or model is saved in the repository.
