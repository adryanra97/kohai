# Review of the Mirai K.K. agent design

**Target:** `company/` as of commit `f09f301` (first version of the package)
**Method:** multi-reviewer pass, following the `multi-reviewer-patterns`,
`team-composition-patterns`, `team-communication-protocols` and
`task-coordination-strategies` skills from the `agent-teams` plugin, and the
`improve-agent` workflow from `agent-orchestration` (wshobson/agents).
**Dimensions:** composition, coordination, governance and safety, cost and
reliability, evaluability, domain fidelity.
**Caveat:** this reviews a design on paper. Nothing here has run on a live
Paperclip instance, so there are no measured results yet.

The first version had sound basics (one owner per artifact, maker is never
checker, board-only merges, handoff notes) but it was thin where real
consulting work gets hard: how a request turns into requirements, what happens
when work keeps bouncing, how shared quota is protected, and how anyone would
know whether the agents are any good.

## High findings (6)

### [HI-001] The Tech Lead is a single point of coordination
**Location:** `company/agents/tech-lead/AGENTS.md:23`
**Dimension:** composition
**Description:** Seven direct reports, covering both engineering and data & AI,
and every pull request needs the Tech Lead's review.
**Impact:** review queues behind one agent; data work is judged by someone who
owns no data artifact. `team-composition-patterns` puts the comfortable span at
2 to 4 per coordinator.
**Fix:** add a Data Lead who manages the four data & AI roles and reviews their
work. The Tech Lead keeps Frontend, Backend and DevOps.
**Status:** fixed.

### [HI-002] No path from a client document to requirements
**Location:** `company/README.md:143` (How work moves)
**Dimension:** domain fidelity
**Description:** Work started from a board goal straight into the System
Analyst. Real engagements start from a KAK or ToR, a kickoff meeting with the
client, and signed-off BRD and FSD documents.
**Impact:** requirements are guessed rather than agreed; nothing records what
the client said.
**Fix:** add a Business Analyst (BRD owner), a simulated client persona that
answers only from the KAK, a kickoff meeting that must produce an agenda, a
question list and minutes, and a sign-off gate before staffing.
**Status:** fixed.

### [HI-003] Nothing stops a task from bouncing forever
**Location:** `company/agents/qa-engineer/AGENTS.md:37`
**Dimension:** coordination, cost
**Description:** QA can request changes, but there is no limit on rounds and no
timeout on a run.
**Impact:** the "step repetition" and "unaware of termination" failures common
in multi-agent systems; quota burns while nothing converges.
**Fix:** two rejected rounds go to the owning lead, a third goes to the CEO and
the board is told; runs have a time cap.
**Status:** fixed (`company/README.md`, section 9, and `mirai-conventions`).

### [HI-004] Shared model quota has no company-level guard
**Location:** `company/.paperclip.yaml:16`
**Dimension:** cost and reliability
**Description:** Every agent runs on the same Gemini CLI login, but limits exist
only per agent (`maxConcurrentRuns: 1`).
**Impact:** when the Tech Lead assigns five tasks at once, five agents wake
together and can hit the per-minute limit, failing runs mid-task.
**Fix:** a company rule of at most three concurrent runs, staggered wake-ups, a
per-run time cap, and a daily request budget per agent recorded in metadata.
Paperclip enforces the per-agent part; the company cap is policy until the
instance supports it.
**Status:** fixed as policy.

### [HI-005] Frontend and Backend start without an agreed contract
**Location:** `company/README.md:143` (How work moves)
**Dimension:** coordination
**Description:** Both are assigned in parallel and only meet at review.
`team-communication-protocols` lists "not communicating at integration points"
as an anti-pattern.
**Impact:** two pull requests built against different ideas of the API.
**Fix:** a new `api-contract` skill; the Backend Engineer publishes an OpenAPI
draft, the Frontend Engineer reviews it, and implementation tasks are blocked
until it is merged.
**Status:** fixed.

### [HI-006] No way to tell if the agents are good
**Location:** `company/README.md:183` (Status)
**Dimension:** evaluability
**Description:** No test project, no baseline, no metrics. `improve-agent`
starts every improvement from a measured baseline.
**Impact:** changes to prompts and skills can't be compared; the portfolio can
only make claims, not show results.
**Fix:** an evaluation fixture (a fictional KAK with expected artifacts and a
scoring rubric) and a list of metrics to record per run.
**Status:** fixed (`company/evals/`). The first run is still to be done.

## Medium findings (4)

### [ME-001] Security review only happens if Security was hired
**Location:** `company/agents/ai-engineer/AGENTS.md:37`
**Dimension:** governance and safety
**Fix:** LLM features, login and personal data always get a threat model. If no
Security Engineer is staffed, QA runs the `threat-modeling` checklist and the
CEO must hire Security for anything handling credentials or personal data.
**Status:** fixed.

### [ME-002] Most permissions are written down but not enforced
**Location:** `company/README.md:138`
**Dimension:** governance and safety
**Fix:** record the enforcement needed on a live instance (branch protection,
read-only tokens for non-PR roles, Gemini CLI approval mode, a KAK-only folder
for the client persona). Left as a deployment checklist.
**Status:** documented, not enforceable from this repo.

### [ME-003] Scope changes have no route
**Location:** `company/README.md:143`
**Dimension:** domain fidelity
**Fix:** a `change-request` skill; anything outside the signed BRD becomes a
change request that the CEO sizes and the board approves.
**Status:** fixed.

### [ME-004] Skills are templates without worked examples
**Location:** `company/skills/*/SKILL.md`
**Dimension:** evaluability
**Fix:** `improve-agent` recommends good and bad examples. The new
analysis skills include a short example; older skills still need them.
**Status:** partly fixed.

## Low findings (2)

### [LO-001] Delivery Manager and CEO overlap on planning
Both touch the plan. Kept, with the split made explicit: the CEO owns scope and
staffing, the Delivery Manager owns dates, risks and the Q&A log.

### [LO-002] No handover at the end
Projects ended at merge. Added a `handover` skill (handover note and BAST, the
signed acceptance record) owned by the Delivery Manager.


## Round 2: QA pass on the fixed design

A second pass ran the rules against the site's own story and the Hanami
Clinic eval. Fifteen findings, all fixed in this round.

| ID | Finding | Fix |
|---|---|---|
| QA-01 | The story ran four or five agents at once, over the three-run cap | Cap is now on `in_progress` tasks, which agents can count; waiting work moves to `in_review` or `blocked`. The story never shows more than three |
| QA-02 | A four-person kickoff cannot fit the cap, and Paperclip has no live meeting | A meeting is one issue thread; the chair mentions one attendee per turn; capped at questions + 5 turns |
| QA-03 | The client's example answer cited KAK 2.1 for a fact in KAK 1.2 | Corrected in the skill and the story |
| QA-04 | The story logged two open questions; the rubric needs four of five | The kickoff now logs all five |
| QA-05 | Nobody owned the user guide (KAK 5.2) | Delivery Manager owns it in the `handover` skill; Designer reviews |
| QA-06 | The client could read only the KAK but had to read minutes, BRD, FSD and run UAT | `docs/client/` is now the client folder: the KAK plus what Mirai sends; staging access for UAT |
| QA-07 | "Blocked for a day" had no one to notice, since every timer was off | Delivery Manager gets a daily heartbeat |
| QA-08 | Agents cannot see the shared quota | The daily check watches it and holds new starts |
| QA-09 | Nobody merged pull requests into `staging` | Tech Lead and Data Lead merge after QA; board merges to `main` |
| QA-10 | QA verdicts and security findings went only to the Tech Lead | They go to the owning lead, including the Data Lead |
| QA-11 | The FSD started from a "signed" BRD, but both are signed together at G1 | FSD starts when the BA marks the BRD ready |
| QA-12 | The Data Lead could be dropped under the 0.2 FTE rule, orphaning data roles | Leads come with their teams |
| QA-13 | The client's 15 daily requests could not cover kickoff, review and UAT | Raised to 30; company total 825 |
| QA-14 | `expected.md` predated the Data Lead and missed KAK 2.3 | Updated |
| QA-15 | Gate G3 had no owner | Tech Lead and Data Lead run it |
