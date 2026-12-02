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
└── web/       the Kohai site (Next.js)
```

`company/` is the single source of truth: seventeen agents, thirty-four skills,
an engagement lifecycle with board gates, and an evaluation engagement in
`company/evals/`. A review of the design is in `docs/agentic-review.md`. The site reads its agents and skills
from there, and the same folder can be imported into a Paperclip instance.
Start with the [company handbook](company/README.md).

## Run it locally

```bash
cd web
npm install
npm run dev
```

`npm run dev` and `npm run build` first turn `company/` into
`web/src/data/company.json`, so edits to an agent or a skill show up in the
office on the next build.

## Deploy on Vercel

Import the repository and set **Root Directory** to `web`. Vercel detects
Next.js; no environment variables are needed.

## Status

Design stage. The office runs as a labelled simulation whose data follows
Paperclip's model; no live Paperclip instance is connected.

## License

MIT
