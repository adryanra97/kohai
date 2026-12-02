# Kohai for Paperclip

A Paperclip plugin that shows a company's agents in the same 3D Japanese office as
the [Kohai site](../web), but driven by the live instance instead of a script.
When an agent is assigned work it sits down and its screen lights up. When it asks
the board for something it walks to the approval room on 6F. New hires wait at
the bus stop.

> **Status, 2 December 2026.** Written against Paperclip commit `debfa75`
> (plugin API v1, `@paperclipai/plugin-sdk` 2026.1117.0). It typechecks, its
> tests pass and it builds. It has **not** been installed on a running Paperclip
> instance yet, because I don't have one to test on. The plugin SDK is still in
> alpha, so expect to adjust it to whichever Paperclip version you run.

The website demo does not use this plugin. It plays one scripted engagement so it
can run on Vercel with no backend.

## What it adds

| Slot | Name | What it shows |
|---|---|---|
| Page | Office | The 3D building. Pick a floor, click a person for their status and current task. Recent activity under it. |
| Dashboard widget | Office right now | Who is working and on what. |

The plugin only reads. It asks for `agents.read`, `issues.read`, `approvals.read`
and `events.subscribe`, plus the two UI slots. It never assigns, approves or
changes anything.

## How it works

```
Paperclip events ─▶ worker ─▶ stream "office:<companyId>" ─▶ page
                     │                                       │
                     └── data "office": agents, open issues, ┘
                         pending approvals (on load and after each event)
```

- `src/worker.ts` registers the `office` data feed and forwards agent, issue
  and approval events to the page as short lines ("Tech Lead started working").
- `src/ui/toWorld.ts` turns that live state into the same `World` the site's
  story produces. Agents are matched to desks by `urlKey` or name, so the office
  expects the Mirai K.K. package from `../company`. Agents it can't place are
  left out of the building.
- The 3D scene itself is imported from `../web/src/components/three`. There is
  one copy of the office, and the site and the plugin both draw it.

## Build

```sh
npm install
npm test          # mapping from live records to the office
npm run typecheck
npm run build     # dist/manifest.js, dist/worker.js, dist/ui/ (+ models)
```

## Install on an instance

```sh
paperclipai plugin install ./paperclip-plugin
```

Then open **Office** from the plugin pages, or add **Office right now** to the
dashboard.

## Things to check on a live instance

- The UI loads the Kenney models from `dist/ui/models`, next to the bundle. If
  the host only serves the entry file, the models need to be hosted elsewhere and
  `__KOHAI_ASSET_BASE__` pointed at them (see `src/ui/assets.ts`).
- Event payload fields (`status`, `identifier`) are read defensively. The
  activity lines fall back to generic wording if they are missing.
- `three`, `@react-three/fiber` and `@react-three/drei` are bundled; `react`
  and `react-dom` come from the host, per the SDK's bundler presets.

Kenney assets are CC0. Code is MIT, like the rest of the repository.
