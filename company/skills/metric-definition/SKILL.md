---
name: metric-definition
description: Define a business metric once with formula, grain, filters, and owner before it appears on any dashboard. Use when adding or changing a metric.
---

# Metric definition

```markdown
### <Metric name>
**Question it answers:** ...
**Formula:** numerator / denominator, in words and in SQL.
**Grain and time window:** per day, per customer, rolling 28 days, ...
**Filters:** what is excluded and why.
**Source tables:** with their data contracts.
**Owner:** data-analyst
**Caveats:** known biases, lags, and missing data.
```

Rules:
- Two dashboards showing the same metric use the same definition.
- Ratios name their denominator.
- A number without a definition does not go on a dashboard.
- Missing data is shown as missing, never as zero.
