---
name: handoff-note
description: Write the note that passes work from one agent to the next. Use whenever you finish your part of a task or hand it to another role.
---

# Handoff note

The next agent starts with no memory of your session. The note is all they get,
so it carries the context, not a summary of your effort.

```markdown
## Handoff: <task ID> → <next role>

**Done:** what changed, in one or two sentences.
**Artifacts:** links to every file, PR, or document produced or used
(requirements, ADRs, designs).
**Decisions made:** choices that are not obvious from the artifacts, and why.
**Open:** questions, known gaps, and anything you chose not to do.
**Next step:** the one action the next agent should take first.
```

Rules:
- Link, don't paste. The artifact is the source of truth.
- Name decisions explicitly. Silent choices are where multi-agent work breaks.
- If nothing is open, write "Nothing open."
