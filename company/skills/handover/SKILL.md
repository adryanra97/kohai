---
name: handover
description: Close a project with a handover note and a BAST (Berita Acara Serah Terima, the signed acceptance record). Use after the board approves the release.
---

# Handover

## User guide
For the people who will use the system, not developers: one page per task they
do (book, move, cancel, read the report), with screenshots from staging. Keep it
within the training time the KAK allows. The UI/UX Designer reviews it.

## Handover note
- What was delivered, by BRD goal, with links to the release and docs.
- How to run, deploy, and roll back.
- Known issues and accepted risks.
- Open change requests and where they stand.
- Who to contact for what during the warranty period.

## BAST
```markdown
# BAST: <project>
**Date:** <date>
**Delivered:** list of deliverables with versions, including the user guide
**Accepted against:** BRD v<n>, UAT results <link>
**Exceptions:** known issues accepted by the client
**Signed:** Mirai K.K. board, client (in this simulation: board approval <link>)
```

Then write a short lessons-learned entry: what slowed the project, how many
QA rounds and escalations there were, and what to change in skills or roles.
