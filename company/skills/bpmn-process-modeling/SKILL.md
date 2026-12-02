---
name: bpmn-process-modeling
description: Model as-is and to-be business processes with lanes, gateways, and handoffs, and identify improvement points. Use when the project changes how people or systems work.
---

# BPMN process modeling

1. **As-is:** model the current process. One lane per role or system. Mark
   start and end events, tasks, decision gateways, and handoffs.
2. **Find problems:** mark waits, rework loops, manual re-entry, and decisions
   made without the information they need.
3. **To-be:** model the improved process. Every change points to the problem it
   removes.
4. **Trace:** each new system task maps to a requirement (REQ-xxx).

Deliver both diagrams (BPMN XML or Mermaid flowchart) and a table:

| Step | Problem in as-is | Change in to-be | REQ |
|---|---|---|---|
