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
├── company/           Mirai K.K. as an Agent Companies package (agents, teams, skills)
├── paperclip-plugin/  the 3D office as a Paperclip plugin, driven by live events
├── docs/              design review notes
└── web/               the Kohai site (Next.js), a scripted demo of one engagement
```

`company/` is the single source of truth: seventeen agents, thirty-four skills,
an engagement lifecycle with board gates, and an evaluation engagement in
`company/evals/`. A review of the design is in `docs/agentic-review.md`. The
site reads its agents and skills from there, and the same folder can be imported
into a Paperclip instance.

The site plays one scripted engagement so it can run on Vercel without a
backend. `paperclip-plugin/` draws the same office from a live instance instead;
it was written on 2 December 2026 and has not been run on an instance yet (see
its README).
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


## Use the company in Paperclip

`company/` is an Agent Companies package (`agentcompanies/v1`), so a Paperclip
instance can import it straight from this repository. Preview first:

```sh
paperclipai company import adryanra97/kohai/company --target new --dry-run
paperclipai company import adryanra97/kohai/company --target new --new-company-name "Mirai K.K."
```

or with the generic installer:

```sh
npx companies.sh add adryanra97/kohai/company --target new
```

After importing:

- Paperclip starts imported agents with heartbeats off. Turn on the Delivery
  Manager's daily heartbeat; everyone else wakes on assignment.
- Install Gemini CLI on the machine that runs the agents; the adapter is
  `gemini_local`.
- Put a client's KAK or ToR in `docs/client/` of the project repository and
  assign the intake task to the CEO.
- The package has not been run on a live instance yet. `.paperclip.yaml`
  follows the published layout as far as it is documented; check the dry-run
  preview for anything it skips.

## Deploy on Vercel

Import the repository and set **Root Directory** to `web`. Vercel detects
Next.js; no environment variables are needed.

## Status

Design stage. The office runs as a labelled simulation whose data follows
Paperclip's model; no live Paperclip instance is connected.

## License

MIT
