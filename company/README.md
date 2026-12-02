# Mirai K.K. company handbook

This folder defines Mirai K.K., the AI-staffed IT consulting firm shown in
Kohai. It follows the Agent Companies format (`agentcompanies/v1`), so it is
plain markdown that people can read, the Kohai site can render, and a Paperclip
instance can import.

```text
company/
├── COMPANY.md          company identity and goals
├── README.md           this handbook
├── .paperclip.yaml     Paperclip-only settings (adapter, heartbeat, permissions)
├── teams/<slug>/TEAM.md       one file per floor
├── agents/<slug>/AGENTS.md    one file per agent
└── skills/<slug>/SKILL.md     the shared skill library
```

## 1. How an agent is built

An agent is a role, not a bundle of every skill it might need. Each agent file
has five parts:

| Part | Where it lives | What it holds |
|---|---|---|
| Identity | `AGENTS.md` frontmatter | Name, title, who it reports to |
| Role | `AGENTS.md` body | One short paragraph: what it owns and what "done" means |
| Skills | `skills:` list in frontmatter | Shortnames resolved from `skills/` |
| Permissions | `.paperclip.yaml` and `metadata.kohai.permissions` | What it may touch and decide |
| Runtime | `.paperclip.yaml` | Adapter (Gemini CLI), heartbeat policy |

Role text stays short on purpose. Reporting lines, skills, and permissions
live in configuration, so they are not repeated as prose. Procedures live in
skills, so two roles that review code use the same `code-review` skill instead
of two diverging paragraphs.

## 2. Design principles

1. **Start small.** Add an agent only when a role owns an artifact nobody else
   owns. Multi-agent work costs several times the tokens of a single agent.
2. **One role, one artifact.** Every role produces a named document or change
   (requirements, ADR, pull request, test report). Agents hand each other
   artifacts, not chat.
3. **Context travels with the work.** A task links the upstream artifacts it
   depends on. "Build the login page" is not a task; "Build the login page per
   REQ-004 and ADR-002, acceptance criteria below" is.
4. **Read in parallel, write in sequence.** Research and analysis may fan out.
   Changes to the same repository are made one at a time.
5. **Maker is never checker.** The agent that writes a change does not approve
   it. QA reports to the CEO, not to the Tech Lead, so verification stays
   independent of delivery.
6. **Least privilege, least agency.** Each role gets only the tools, data, and
   decisions its work needs. Anything that adds staff, spends money, or reaches
   `main` goes to the board.
7. **Asleep by default.** Timer heartbeats are off. An agent wakes when work is
   assigned to it, which keeps a free-tier model quota usable.

## 3. Floors and staff

Fourteen agents, two staffing modes:

- **Core** staff are hired when the company starts.
- **On-demand** staff are proposed by the CEO per project, sized with the
  `staffing-estimation` skill, and join only after the board approves the hire.

| Floor | Team | Agent | Staffing | Owns |
|---|---|---|---|---|
| 6F | Executive | CEO | Core | Project plan, hire proposals |
| 6F | Executive | Delivery Manager | Core | Timeline, risk log, status reports |
| 5F | Quality | QA Engineer | Core | Test plans, bug reports, PR verdicts |
| 5F | Quality | Security Engineer | On-demand | Threat models, security findings |
| 4F | Data & AI | Data Engineer | On-demand | Pipelines, schemas, data contracts |
| 4F | Data & AI | Data Analyst | On-demand | Metric definitions, dashboards, insights |
| 4F | Data & AI | Data Scientist | On-demand | Experiments, models, evaluation reports |
| 4F | Data & AI | AI Engineer | On-demand | LLM/RAG features, prompts, eval sets |
| 3F | Engineering | Tech Lead | Core | ADRs, task breakdown, code review |
| 3F | Engineering | Frontend Engineer | On-demand | UI pull requests |
| 3F | Engineering | Backend Engineer | On-demand | API and service pull requests |
| 3F | Engineering | DevOps Engineer | On-demand | CI/CD, infrastructure, deployments |
| 2F | Analysis & Design | System Analyst | Core | Requirements, use cases, BPMN |
| 2F | Analysis & Design | UI/UX Designer | On-demand | Wireframes, flows, heuristic reviews |
| 1F | Lobby | — | — | Reception and the skill library |

Reporting lines:

```mermaid
flowchart TD
    B[Board · human] --> CEO
    CEO --> DM[Delivery Manager]
    CEO --> TL[Tech Lead]
    CEO --> QA[QA Engineer]
    CEO --> SEC[Security Engineer]
    DM --> SA[System Analyst]
    DM --> UX[UI/UX Designer]
    TL --> FE[Frontend Engineer]
    TL --> BE[Backend Engineer]
    TL --> DO[DevOps Engineer]
    TL --> DE[Data Engineer]
    TL --> DA[Data Analyst]
    TL --> DS[Data Scientist]
    TL --> AI[AI Engineer]
```

## 4. Where roles stop

Overlap is settled by one question: who owns the artifact?

**Data & AI**
- Data Engineer owns tables and pipelines. Does not build dashboards.
- Data Analyst owns metric definitions and dashboards. Reads the Data
  Engineer's tables; does not train models.
- Data Scientist owns experiments and models. Hands over a model spec; does not
  deploy it.
- AI Engineer owns LLM features and their eval sets. Uses models and APIs; does
  not change data pipelines.

**Engineering**
- Tech Lead designs, splits work, and reviews. Does not take implementation
  tasks.
- Engineers implement and open pull requests. Never review their own.
- QA gives a verdict and a reproducible report. Does not fix the bug.

**Analysis**
- System Analyst defines what the system must do. Does not choose the
  technology; that is an ADR from the Tech Lead.
- UI/UX Designer defines how it looks and flows. Does not write production code.

## 5. Permissions

| Action | Who |
|---|---|
| Read repositories and documents | Everyone |
| Open a pull request | Frontend, Backend, DevOps, Data Engineer, AI Engineer |
| Run code and tests in a workspace | Engineers, DevOps, QA, Data Engineer, Data Scientist, AI Engineer |
| Read project data (synthetic in Kohai) | Data & AI team, QA |
| Propose a hire | CEO only |
| Approve a hire, change a budget, merge to `main` | Board only |

Paperclip enforces agent creation through `canCreateAgents` in
`.paperclip.yaml`. The other rows are company policy recorded in each agent's
`metadata.kohai.permissions`; enforcing them on a live instance takes workspace
and repository settings (branch protection, read-only tokens) on top.

## 6. How work moves

```text
Board goal
  → CEO: project plan + staffing proposal ──(hanko)──▶ hires approved
  → System Analyst: requirements and use cases
  → UI/UX Designer: flows and wireframes        (when there is UI)
  → Tech Lead: ADR and tasks with acceptance criteria
  → Engineers / Data & AI: pull requests
  → QA (and Security when staffed): verdict
       └─ rejected → back to the author with a reproducible report
  → Tech Lead: code review
  → Board: merge (hanko)
  → Delivery Manager: status report to the board
```

Every handoff uses the `handoff-note` skill: what was done, what it links to,
what is still open, and who is next.

## 7. Skill library

Skills are loaded only when a task needs them, so the library can grow without
every agent paying for every skill.

| Shelf | Skills |
|---|---|
| Shared (all staff) | `mirai-conventions`, `handoff-note` |
| Executive | `task-writing`, `project-intake`, `staffing-estimation`, `status-report`, `risk-log` |
| Analysis & Design | `requirements-elicitation`, `use-case-modeling`, `bpmn-process-modeling`, `wireframing`, `nng-heuristic-review` |
| Engineering | `architecture-decision-record`, `code-review`, `git-pr-workflow`, `test-driven-development`, `ci-cd-pipeline` |
| Data & AI | `data-contracts`, `sql-style`, `metric-definition`, `experiment-design`, `llm-eval-design`, `rag-patterns` |
| Quality | `test-planning`, `accessibility-audit`, `threat-modeling` |

## 8. Runtime

All agents run on the Gemini CLI adapter (`gemini_local`). Timer heartbeats are
disabled; agents wake on assignment or on demand, one run at a time. Secrets
are never written in this folder; a live instance supplies them through its own
credential bindings.

## 9. Status

This is a design, not a measured result. In Kohai the company runs as a
scripted simulation whose data follows Paperclip's model (agents, tasks,
heartbeat runs, approvals, activity log). Nothing here has been run on a live
Paperclip instance yet.
