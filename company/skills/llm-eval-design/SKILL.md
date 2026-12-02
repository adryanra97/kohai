---
name: llm-eval-design
description: Build an eval set and scoring for a language-model feature before tuning prompts, and rerun it on every change. Use when building or changing an LLM feature.
---

# LLM eval design

1. Collect 20 to 50 realistic inputs, including hard and adversarial cases.
2. For each, write what a good output must contain or must not contain.
3. Choose scoring per case: exact match, rule checks, or a rubric graded by a
   model, with a sample checked by hand.
4. Record the baseline score before changing any prompt.
5. Rerun the full set on every prompt, model, or retrieval change; keep results
   in version control.

Report: overall score, change from the last run, and the failing cases by name.
Never tune on the cases you report as the test set.
