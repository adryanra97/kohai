# Mirai K.K. company handbook

This folder defines Mirai K.K., the AI-staffed IT consulting firm shown in
Kohai. It follows the Agent Companies format (`agentcompanies/v1`), so it is
plain markdown that people can read, the Kohai site can render, and a Paperclip
instance can import.

```text
company/
├── COMPANY.md                 company identity and goals
├── README.md                  this handbook
├── .paperclip.yaml            Paperclip-only settings (adapter, heartbeat, permissions)
├── teams/<slug>/TEAM.md       one file per team
├── agents/<slug>/AGENTS.md    one file per agent
├── skills/<slug>/SKILL.md     the shared skill library
└── evals/                     a test engagement and how to score a run
```

A design review of the first version, and what changed because of it, is in
[`docs/agentic-review.md`](../docs/agentic-review.md).

## 1. How an agent is built

An agent is a role, not a bundle of every skill it might need.

| Part | Where it lives | What it holds |
|---|---|---|
| Identity | `AGENTS.md` frontmatter | Name, title, who it reports to |
| Role | `AGENTS.md` body | One short paragraph: what it owns and what "done" means |
| Skills | `skills:` in frontmatter | Procedures borrowed from `skills/` |
| Permissions | `.paperclip.yaml`, `metadata.kohai.permissions` | What it may touch and decide |
| Budget | `metadata.kohai.dailyRequests` | Its share of the shared model quota |
| Runtime | `.paperclip.yaml` | Gemini CLI adapter, wakes on demand, one run at a time |

Role text stays short. Reporting lines, skills, permissions and budgets live in
configuration; procedures live in skills, so two roles that review code use one
`code-review` skill instead of two drifting paragraphs.

## 2. Design principles

1. **Start small.** Add an agent only when a role owns an artifact nobody else
   owns.
2. **One role, one artifact.** Agents hand each other documents, never chat.
3. **Context travels with the work.** Every task links the BR, REQ, ADR and
   contract it depends on.
4. **Read in parallel, write in sequence.** Analysis may fan out; changes to the
   same repository happen one at a time.
5. **Agree interfaces first.** Frontend and Backend start only after the API
   contract is merged.
6. **Maker is never checker.** QA reports to the CEO; leads review; only the
   board merges.
7. **Least privilege, least agency.** Hiring, money, sign-off, merges and scope
   go to the board.
8. **Bounded loops.** Two rejections escalate to a lead, three to the CEO.
9. **Asleep by default, quota shared.** Agents wake on assignment; at most three
   run at once.
10. **Measured, not claimed.** Changes to roles or skills are checked against
    the evaluation engagement in `evals/`.

## 3. Floors and staff

Seventeen agents. Core staff exist from day one, on-demand staff join per
project after the board approves the hire, and the client is a simulation.

| Floor | Team | Agent | Staffing | Owns |
|---|---|---|---|---|
| 6F | Executive | CEO | Core | Project plan, scope, staffing, change requests |
| 6F | Executive | Delivery Manager | Core | Timeline, risks, Q&A log, status, handover, BAST |
| 5F | Quality | QA Engineer | Core | Test plans, PR verdicts, UAT sheet |
| 5F | Quality | Security Engineer | On demand | Threat models, security findings |
| 4F | Data & AI | Data Lead | On demand | Data and AI design, tasks, reviews |
| 4F | Data & AI | Data Engineer | On demand | Pipelines, schemas, data contracts |
| 4F | Data & AI | Data Analyst | On demand | Metric definitions, dashboards |
| 4F | Data & AI | Data Scientist | On demand | Experiments, models, evaluations |
| 4F | Data & AI | AI Engineer | On demand | LLM and RAG features, eval sets |
| 3F | Engineering | Tech Lead | Core | ADRs, API contract approval, tasks, reviews |
| 3F | Engineering | Frontend Engineer | On demand | UI pull requests |
| 3F | Engineering | Backend Engineer | On demand | API contract, API pull requests |
| 3F | Engineering | DevOps Engineer | On demand | CI/CD, previews, deployments |
| 2F | Analysis & Design | Business Analyst | Core | Agenda, minutes, BRD |
| 2F | Analysis & Design | System Analyst | Core | FSD, use cases, process models |
| 2F | Analysis & Design | UI/UX Designer | On demand | Flows, wireframes |
| 1F | External | Client (simulated) | Simulated | Answers from the KAK, UAT results |

```mermaid
flowchart TD
    B[Board · human] --> CEO
    CEO --> DM[Delivery Manager]
    CEO --> TL[Tech Lead]
    CEO --> DL[Data Lead]
    CEO --> QA[QA Engineer]
    CEO --> SEC[Security Engineer]
    CEO -.invites.-> CL[Client · simulated]
    DM --> BA[Business Analyst]
    DM --> SA[System Analyst]
    DM --> UX[UI/UX Designer]
    TL --> FE[Frontend Engineer]
    TL --> BE[Backend Engineer]
    TL --> DO[DevOps Engineer]
    DL --> DE[Data Engineer]
    DL --> DA[Data Analyst]
    DL --> DS[Data Scientist]
    DL --> AI[AI Engineer]
```

No coordinator has more than five direct reports (the CEO), and the two
delivery leads have three and four.

## 4. The engagement, stage by stage

Each stage ends at a gate. Nothing in the next stage starts until the gate is
passed.

| # | Stage | Who | Produces | Gate |
|---|---|---|---|---|
| 0 | Intake | CEO | Project plan from the KAK/ToR | **G0** board approves taking the project (`approve_ceo_strategy`) |
| 1 | Kickoff meeting | CEO (chair), BA, SA, client | Agenda, question list, minutes (MoM) | Minutes sent; every question answered or open with an owner |
| 2 | Analysis | BA, SA, client | BRD, then FSD; Q&A log | **G1** board signs off BRD and FSD (`request_board_approval`) after the client persona checks them against the KAK |
| 3 | Staffing | CEO | Effort per role from the FSD | **G2** board approves hires (`hire_agent`) |
| 4 | Design | TL, Data Lead, UX, BE, FE, QA | ADRs, API contract, data contracts, wireframes, test plan | **G3** design review by the Tech Lead and Data Lead: contract merged, test plan drafted |
| 5 | Build | Engineers, data and AI roles | Pull requests, one per task | Tests pass, QA verdict, lead merges to `staging` |
| 6 | Verify | QA, Security (or QA's checklist) | Verdicts, threat models | Lead review; loop limits apply |
| 7 | UAT | QA, client, DM | UAT results against the BRD | **G4** board approves release and merge |
| 8 | Handover | DM, DevOps | Deployment, user guide, handover note, BAST, lessons learned | Project closed |

Anything outside the signed BRD at any stage becomes a change request (CEO
sizes it, board decides).

## 5. Meetings

Meetings exist to produce documents. The `kickoff-meeting` skill fixes the
shape: an agenda and a question list before, minutes with decisions, answers
with sources, open questions and action items after. Every turn in a meeting
asks a listed question, answers one, or records a decision. A meeting ends when
the agenda ends.

Paperclip has no live meeting, so a meeting is one issue and its comment
thread. The chair asks in a comment that mentions only the attendee who should
answer; that attendee wakes, answers with a source, and stops. One speaker at
a time keeps a four-person meeting inside the three-task cap, and the thread
is capped at the number of questions plus five turns.

## 6. The client persona

The client is played by an agent so the full engagement can be practised. It
is labelled "[Simulated client]" everywhere and reads only the client folder,
`docs/client/`: the KAK plus what Mirai sends it (minutes, BRD and FSD for
review, the UAT sheet). It uses the staging preview for UAT. It answers only
with a quote from the KAK or the minutes, and replies "Not in the KAK" otherwise, which
turns the question into an open question. It can point out contradictions with
the KAK but cannot approve anything: sign-off is a board approval.

## 7. Who does what (RACI)

R = does the work, A = accountable, C = consulted, I = informed.

| Artifact | CEO | DM | BA | SA | UX | TL | DL | FE/BE/DO | Data/AI | QA | SEC | Client | Board |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Project plan | R/A | C | | | | | | | | | | | I |
| Minutes | A | I | R | C | | | | | | | | C | |
| BRD | A | C | R | C | | | | | | C | | C | Sign-off |
| FSD | A | C | C | R | C | C | C | | | C | | C | Sign-off |
| ADRs | I | | | C | | R/A | C | C | C | | C | | |
| API contract | | | | C | C | A | C | R (BE), C (FE) | | C | | | |
| Data contracts | | | | C | | C | A | | R (DE) | | | | |
| Pull requests | | | | | | A, merges to staging | A, merges to staging | R | R | C | C | | |
| Test plan, UAT sheet | | C | C | C | | | | | | R/A | C | C | |
| Release | C | R | | | | C | C | R (DO) | | C | | C | A, merges to main |
| User guide, handover, BAST | I | R/A | C | | C | C | C | C | | | | C | Sign |

## 8. Where roles stop

Overlap is settled by one question: who owns the artifact?

- **BA vs SA:** the BA writes what the business needs (BRD); the SA writes what
  the system must do (FSD). The BA never specifies screens or APIs.
- **CEO vs DM:** the CEO owns scope and staffing; the DM owns dates, risks and
  the Q&A log.
- **TL vs Data Lead:** the TL owns application architecture and the API
  contract; the Data Lead owns data stores, models and LLM choices. Shared
  interfaces need both.
- **Data roles:** DE owns tables and pipelines, DA owns metrics and dashboards,
  DS owns experiments and models, AI Engineer owns LLM features and eval sets.
- **Engineering:** engineers implement and never review their own work; leads
  review and never take implementation tasks; QA reports and never fixes.

## 9. Operating rules

**Escalation and loops**

| Situation | Goes to |
|---|---|
| Task rejected twice by QA | Owning lead decides: fix, split, or descope |
| Rejected a third time, or blocked a full working day | CEO; board informed |
| Two agents disagree | Owning lead decides once; logged as a decision |
| Outside the signed BRD | Change request to the CEO, then the board |

**Quota and runs**

- All agents share one Gemini CLI quota. At most three tasks are
  `in_progress` at once. Agents can count that themselves, so it is the rule
  they check before starting; waiting work goes to `in_review` or `blocked` so
  it does not hold a slot.
- The Delivery Manager is the only agent with a timer. Its daily check starts
  queued tasks, escalates anything stalled for a working day or rejected a
  third time, and holds new starts when the quota is close to its limit.
- A run stops after 15 minutes and reports what it has.
- Daily request budgets per agent total 825, leaving room under a 1,000-request
  daily limit for retries and the board's own use.

**Communication**

- Status lives on the task, not in messages.
- Handoffs use `handoff-note`; integration points get a direct message
  ("contract merged", "mock endpoint live").
- Only the CEO broadcasts, and only for scope changes.

**Security**

- LLM features, login and personal data always get a threat model. Without a
  Security Engineer, QA runs the checklist; the CEO must hire Security for
  credentials or personal data.

## 10. Permissions

| Action | Who |
|---|---|
| Read repositories and documents | Everyone except the client persona |
| Read the client folder (`docs/client/`) | Everyone; the client persona reads only this, plus the staging preview |
| Open a pull request | Frontend, Backend, DevOps, Data Engineer, AI Engineer |
| Run code and tests | Engineers, DevOps, QA, Data Engineer, Data Scientist, AI Engineer, Security |
| Merge to `staging` after QA passes | Tech Lead (engineering), Data Lead (data and AI) |
| Read project data (synthetic) | Data & AI team, Data Lead, QA |
| Propose a hire | CEO only |
| Approve hires, budgets, sign-offs, merges to `main`, releases | Board only |

Paperclip enforces agent creation (`canCreateAgents`). On a live instance the
rest needs: branch protection on `main`, read-only repository tokens for roles
that do not open pull requests, a workspace for the client persona containing
only `docs/client/`, and Gemini CLI's approval mode for shell commands.

## 11. Skill library

| Shelf | Skills |
|---|---|
| Everyone | `mirai-conventions`, `handoff-note` |
| Executive | `task-writing`, `project-intake`, `staffing-estimation`, `status-report`, `risk-log`, `change-request`, `handover` |
| Analysis & Design | `kickoff-meeting`, `requirements-elicitation`, `brd-writing`, `fsd-writing`, `use-case-modeling`, `bpmn-process-modeling`, `wireframing`, `nng-heuristic-review` |
| Engineering | `architecture-decision-record`, `api-contract`, `code-review`, `git-pr-workflow`, `test-driven-development`, `ci-cd-pipeline` |
| Data & AI | `data-contracts`, `sql-style`, `metric-definition`, `experiment-design`, `llm-eval-design`, `rag-patterns` |
| Quality | `test-planning`, `uat-session`, `accessibility-audit`, `threat-modeling` |
| External | `client-persona` |

## 12. Evaluation

`evals/` holds a fictional KAK (Hanami Clinic online booking), the artifacts a
good run should produce, and a scoring rubric. Run it after any change to a
role or skill and record the metrics listed there. No run has been recorded yet.

## 13. Status

Import: `paperclipai company import adryanra97/kohai/company --target new --dry-run`
(see the repository README for the steps after importing).


A design, written to be imported into Paperclip. In Kohai the company runs as a
labelled simulation whose records follow Paperclip's data model.
