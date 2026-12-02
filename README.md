# Kohai (後輩)

*Your AI juniors, hard at work.*

Kohai is a visual simulation of an AI-agent company. Visitors walk through the
office of **Mirai K.K. (未来株式会社)**, a fictional IT consulting firm staffed by
AI agents, and see how the agents are built, which skills they share, what each
role may and may not do, and how a task travels from the board's goal to a
merged pull request.

## Repository layout

```text
kohai/
├── company/   Mirai K.K. as an Agent Companies package (agents, teams, skills)
└── web/       the Kohai site (coming next)
```

`company/` is the single source of truth. The site reads its agents and skills
from there, and the same folder can be imported into a Paperclip instance.
Start with the [company handbook](company/README.md).

## Status

Design stage. The office runs as a labelled simulation whose data follows
Paperclip's model; no live Paperclip instance is connected.

## License

MIT
