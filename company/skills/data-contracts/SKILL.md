---
name: data-contracts
description: Publish and maintain a data contract for each table others depend on, with schema, semantics, freshness, and quality checks. Use when creating or changing a shared table.
---

# Data contracts

```yaml
table: analytics.orders
owner: data-engineer
grain: one row per order
columns:
  - name: order_id
    type: string
    nullable: false
    unique: true
  - name: amount_idr
    type: decimal(18,2)
    description: Order total in rupiah, after discounts, before tax
freshness: updated daily by 06:00 Asia/Jakarta
quality_checks:
  - order_id is unique and not null
  - amount_idr >= 0
consumers:
  - data-analyst
  - data-scientist
```

Rules:
- Adding a nullable column is non-breaking. Renaming, removing, or changing a
  type or meaning is breaking.
- Announce breaking changes to every consumer before release, with a migration
  window.
- A failing quality check stops the pipeline; it does not publish bad data.
