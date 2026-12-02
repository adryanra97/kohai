import { company } from "./company";
import { DESKS, SPOTS, type Place } from "./layout";
import { desk, type AgentState, type Step } from "./world";

const ON_DEMAND = company.agents.filter((a) => a.staffing === "on-demand").map((a) => a.slug);

const busStop = (i: number): Place => ({ floor: "GF", x: SPOTS.busStop.x - 150 + i * 30, z: 6 + (i % 2) * 12 });
const at = (slug: string, dx = 0): Place => ({ ...DESKS[slug], x: DESKS[slug].x + dx });

const all = (slugs: string[], patch: (slug: string, i: number) => Partial<AgentState>) =>
  Object.fromEntries(slugs.map((s, i) => [s, patch(s, i)]));

/**
 * One working day at Mirai K.K., scripted. Each step is a set of changes to
 * Paperclip-shaped records: agent status, tasks (issues), approvals, and the
 * activity log.
 */
export const STORY: Step[] = [
  {
    clock: "08:59",
    caption:
      "Five core agents are in the office with nothing assigned, so they wander around. Their timer heartbeats are off, which means none of them runs until someone gives them work. The other nine roles aren't hired yet.",
    focus: ["ceo", "delivery-manager", "system-analyst", "tech-lead", "qa-engineer"],
    feed: [{ actor: "board", action: "opened", text: "Board opened the office for the day" }],
  },
  {
    clock: "09:00",
    caption:
      "The board gives the CEO one goal: online booking for Hanami Clinic, a small dental practice. Assigning the task is what wakes the CEO.",
    focus: ["ceo"],
    agents: { ceo: { status: "running", task: "MIR-1", say: "Reading the brief" } },
    issues: {
      "MIR-1": { title: "Online booking for Hanami Clinic", status: "in_progress", assignee: "ceo" },
    },
    feed: [
      { actor: "board", action: "issue.created", entity: "MIR-1", text: "Board created MIR-1 Online booking for Hanami Clinic" },
      { actor: "ceo", action: "heartbeat.started", entity: "MIR-1", text: "CEO woke up for MIR-1", wake: "assignment" },
    ],
  },
  {
    clock: "09:20",
    caption:
      "The CEO turns the brief into a project plan with the project-intake skill. Work can't start until the board signs it, so the plan goes up to the approval room.",
    focus: ["ceo"],
    agents: { ceo: { status: "idle", at: SPOTS.approval, say: "Plan ready" } },
    approvals: { "APR-1": { type: "approve_ceo_strategy", title: "Project plan for Hanami Clinic", status: "pending" } },
    feed: [
      { actor: "ceo", action: "approval.created", entity: "APR-1", text: "CEO asked the board to approve the project plan" },
    ],
  },
  {
    clock: "09:31",
    caption:
      "The board stamps it. In Paperclip this is an approve_ceo_strategy approval. Here it gets a hanko.",
    focus: ["ceo"],
    stamp: "APR-1",
    approvals: { "APR-1": { status: "approved" } },
    agents: { ceo: { status: "running", at: desk("ceo"), say: "Sizing the team" } },
    feed: [{ actor: "board", action: "approval.approved", entity: "APR-1", text: "Board approved the project plan" }],
  },
  {
    clock: "09:45",
    caption:
      "Staffing comes next. The CEO lists the work items, picks the role that owns each one, and asks to hire nine specialists. They wait at the bus stop while the board decides.",
    focus: ["ceo", ...ON_DEMAND],
    agents: {
      ceo: { status: "idle", at: SPOTS.approvalQueue, say: "Nine hires, please" },
      ...all(ON_DEMAND, (_s, i) => ({ status: "pending_approval", at: busStop(i) })),
    },
    approvals: { "APR-2": { type: "hire_agent", title: "Hire 9 on-demand staff", status: "pending" } },
    feed: [
      { actor: "ceo", action: "approval.created", entity: "APR-2", text: "CEO asked to hire 9 on-demand staff (staffing-estimation)" },
    ],
  },
  {
    clock: "10:02",
    caption:
      "Approved. The new staff walk in through the lobby and take the lift to their floors. Each one brings only the skills its role needs, borrowed from the library on 1F.",
    focus: ON_DEMAND,
    stamp: "APR-2",
    approvals: { "APR-2": { status: "approved" } },
    agents: {
      ceo: { at: desk("ceo") },
      ...all(ON_DEMAND, (s) => ({ status: "idle", at: desk(s) })),
    },
    feed: [
      { actor: "board", action: "approval.approved", entity: "APR-2", text: "Board approved 9 hires" },
      { actor: "ceo", action: "agent.hired", text: "9 agents joined: Designer, Frontend, Backend, DevOps, Data Engineer, Analyst, Scientist, AI Engineer, Security" },
    ],
  },
  {
    clock: "10:10",
    caption:
      "The Delivery Manager drafts a timeline and starts the analysis. The System Analyst picks up MIR-2 and starts with the clinic's current booking process.",
    focus: ["delivery-manager", "system-analyst"],
    agents: {
      "delivery-manager": { status: "running", say: "Timeline drafted" },
      "system-analyst": { status: "running", task: "MIR-2", say: "How do patients book today?" },
    },
    issues: {
      "MIR-2": { title: "Requirements and booking process", status: "in_progress", assignee: "system-analyst" },
    },
    feed: [
      { actor: "delivery-manager", action: "issue.created", entity: "MIR-2", text: "Delivery Manager assigned MIR-2 to System Analyst" },
      { actor: "system-analyst", action: "heartbeat.started", entity: "MIR-2", text: "System Analyst woke up for MIR-2", wake: "assignment" },
    ],
  },
  {
    clock: "11:30",
    caption:
      "Out come twelve numbered requirements, four use cases, and a to-be booking process in BPMN. Each requirement has acceptance criteria that QA will test against later.",
    focus: ["system-analyst", "ux-designer"],
    agents: {
      "delivery-manager": { status: "idle" },
      "system-analyst": "clear",
      "ux-designer": { status: "running", task: "MIR-3", say: "Sketching the booking flow" },
    },
    issues: {
      "MIR-2": { status: "done" },
      "MIR-3": { title: "Booking flow and wireframes", status: "in_progress", assignee: "ux-designer" },
    },
    feed: [
      { actor: "system-analyst", action: "issue.updated", entity: "MIR-2", text: "System Analyst moved MIR-2 to done (REQ-001 to REQ-012, UC-001 to UC-004)" },
      { actor: "system-analyst", action: "handoff", entity: "MIR-3", text: "System Analyst handed off to UI/UX Designer" },
    ],
  },
  {
    clock: "13:10",
    caption:
      "The wireframes include the empty, loading, and error states as well as the normal flow. The Tech Lead reads them alongside the requirements and records the stack choice as ADR-001.",
    focus: ["ux-designer", "tech-lead"],
    agents: {
      "system-analyst": { status: "idle" },
      "ux-designer": { status: "idle", task: undefined },
      "tech-lead": { status: "running", task: "MIR-4", say: "Writing ADR-001" },
    },
    issues: {
      "MIR-3": { status: "done" },
      "MIR-4": { title: "Architecture and task breakdown", status: "in_progress", assignee: "tech-lead" },
    },
    feed: [
      { actor: "ux-designer", action: "issue.updated", entity: "MIR-3", text: "UI/UX Designer moved MIR-3 to done" },
      { actor: "tech-lead", action: "heartbeat.started", entity: "MIR-4", text: "Tech Lead woke up for MIR-4", wake: "assignment" },
    ],
  },
  {
    clock: "13:40",
    caption:
      "The Tech Lead splits the work into one task per pull request, each linked to its requirement and to ADR-001. Five agents wake at once because each was assigned something.",
    focus: ["frontend-engineer", "backend-engineer", "data-engineer", "ai-engineer", "devops-engineer"],
    agents: {
      "tech-lead": { status: "idle", task: undefined },
      "frontend-engineer": { status: "running", task: "MIR-5", say: "Booking screens" },
      "backend-engineer": { status: "running", task: "MIR-6", say: "Booking API" },
      "data-engineer": { status: "running", task: "MIR-7", say: "Appointments pipeline" },
      "ai-engineer": { status: "running", task: "MIR-8", say: "Eval set first" },
      "devops-engineer": { status: "running", task: "MIR-9", say: "Preview per PR" },
    },
    issues: {
      "MIR-4": { status: "done" },
      "MIR-5": { title: "Booking screens", status: "in_progress", assignee: "frontend-engineer" },
      "MIR-6": { title: "Booking API", status: "in_progress", assignee: "backend-engineer" },
      "MIR-7": { title: "Appointments pipeline", status: "in_progress", assignee: "data-engineer" },
      "MIR-8": { title: "FAQ assistant", status: "in_progress", assignee: "ai-engineer" },
      "MIR-9": { title: "CI and preview deployments", status: "in_progress", assignee: "devops-engineer" },
    },
    feed: [
      { actor: "tech-lead", action: "issue.created", entity: "MIR-5", text: "Tech Lead created MIR-5 to MIR-9 and assigned them" },
      { actor: "frontend-engineer", action: "heartbeat.started", text: "5 agents woke up for their tasks", wake: "assignment" },
    ],
  },
  {
    clock: "15:20",
    caption:
      "The Data Engineer publishes a data contract for the appointments table. With it, the analyst and the data scientist can start without asking what each column means.",
    focus: ["data-engineer", "data-analyst", "data-scientist"],
    agents: {
      "data-engineer": { status: "idle", task: undefined, say: "Contract published" },
      "data-analyst": { status: "running", task: "MIR-10", say: "Defining no-show rate" },
      "data-scientist": { status: "running", task: "MIR-11", say: "Baseline first" },
    },
    issues: {
      "MIR-7": { status: "done" },
      "MIR-10": { title: "No-show dashboard", status: "in_progress", assignee: "data-analyst" },
      "MIR-11": { title: "No-show prediction experiment", status: "in_progress", assignee: "data-scientist" },
    },
    feed: [
      { actor: "data-engineer", action: "issue.updated", entity: "MIR-7", text: "Data Engineer moved MIR-7 to done (data contract: appointments)" },
      { actor: "data-analyst", action: "heartbeat.started", entity: "MIR-10", text: "Data Analyst and Data Scientist woke up", wake: "assignment" },
    ],
  },
  {
    clock: "16:05",
    caption:
      "The booking API goes to review. QA reports to the CEO, not to the Tech Lead, so the people checking the work don't answer to the people who built it.",
    focus: ["backend-engineer", "qa-engineer"],
    agents: {
      "backend-engineer": { status: "idle" },
      "qa-engineer": { status: "running", task: "MIR-6", say: "Trying to break it" },
      "devops-engineer": { status: "idle", task: undefined },
    },
    issues: { "MIR-6": { status: "in_review" }, "MIR-9": { status: "done" } },
    feed: [
      { actor: "backend-engineer", action: "issue.updated", entity: "MIR-6", text: "Backend Engineer moved MIR-6 to in review" },
      { actor: "qa-engineer", action: "heartbeat.started", entity: "MIR-6", text: "QA Engineer picked up MIR-6", wake: "assignment" },
      { actor: "devops-engineer", action: "issue.updated", entity: "MIR-9", text: "DevOps Engineer moved MIR-9 to done" },
    ],
  },
  {
    clock: "16:40",
    caption:
      "QA finds a real bug: two patients can book the same 10:00 slot. The report lists the steps to reproduce it, and the task goes back to the Backend Engineer. QA doesn't fix it.",
    focus: ["qa-engineer", "backend-engineer"],
    agents: {
      "qa-engineer": { at: at("backend-engineer", 52), say: "Same slot, two patients" },
      "backend-engineer": { status: "running" },
    },
    issues: { "MIR-6": { status: "blocked" } },
    feed: [
      { actor: "qa-engineer", action: "issue.updated", entity: "MIR-6", text: "QA Engineer requested changes on MIR-6: double booking" },
    ],
  },
  {
    clock: "17:15",
    caption:
      "The fix arrives with a test that fails without it. QA runs everything again and passes the task.",
    focus: ["qa-engineer", "backend-engineer"],
    agents: {
      "qa-engineer": { status: "idle", at: desk("qa-engineer"), task: undefined, say: "Passed" },
      "backend-engineer": { status: "idle", task: undefined },
      "frontend-engineer": { status: "idle", task: undefined },
    },
    issues: { "MIR-6": { status: "done" }, "MIR-5": { status: "done" } },
    feed: [
      { actor: "backend-engineer", action: "issue.updated", entity: "MIR-6", text: "Backend Engineer pushed a fix with a regression test" },
      { actor: "qa-engineer", action: "issue.updated", entity: "MIR-6", text: "QA Engineer passed MIR-6 and MIR-5" },
    ],
  },
  {
    clock: "17:30",
    caption:
      "The FAQ assistant ships with a 40-question eval set. The Security Engineer threat-models it and finds that an uploaded clinic document could carry a prompt injection, so the assistant now treats retrieved text as plain data.",
    focus: ["ai-engineer", "security-engineer"],
    agents: {
      "security-engineer": { status: "running", task: "MIR-8", say: "Prompt injection via docs" },
      "ai-engineer": { status: "running", say: "Patched, eval rerun" },
    },
    issues: { "MIR-8": { status: "in_review" } },
    feed: [
      { actor: "security-engineer", action: "heartbeat.started", entity: "MIR-8", text: "Security Engineer woke up for MIR-8", wake: "on_demand" },
      { actor: "security-engineer", action: "issue.updated", entity: "MIR-8", text: "Security Engineer filed one high finding on MIR-8" },
    ],
  },
  {
    clock: "17:45",
    caption:
      "The no-show model beats the baseline by a small margin, and the Data Scientist recommends a pilot before anyone relies on it. The dashboard shows the no-show rate with its definition one click away.",
    focus: ["data-scientist", "data-analyst"],
    agents: {
      "data-scientist": { status: "idle", task: undefined, say: "Small gain, pilot only" },
      "data-analyst": { status: "idle", task: undefined },
      "security-engineer": { status: "idle", task: undefined },
      "ai-engineer": { status: "idle", task: undefined },
    },
    issues: { "MIR-10": { status: "done" }, "MIR-11": { status: "done" }, "MIR-8": { status: "done" } },
    feed: [
      { actor: "data-scientist", action: "issue.updated", entity: "MIR-11", text: "Data Scientist moved MIR-11 to done (pilot recommended)" },
      { actor: "data-analyst", action: "issue.updated", entity: "MIR-10", text: "Data Analyst moved MIR-10 to done" },
    ],
  },
  {
    clock: "18:00",
    caption:
      "The Tech Lead reviews everything QA has passed and recommends a merge. Only the board can merge to main.",
    focus: ["tech-lead"],
    agents: { "tech-lead": { status: "idle", at: SPOTS.approval, say: "Ready to merge" } },
    approvals: {
      "APR-3": { type: "request_board_approval", title: "Merge release 1 to main", status: "pending" },
    },
    feed: [
      { actor: "tech-lead", action: "approval.created", entity: "APR-3", text: "Tech Lead asked the board to merge release 1" },
    ],
  },
  {
    clock: "18:10",
    caption:
      "Stamped. DevOps deploys, and the Delivery Manager sends the board a one-page status report.",
    focus: ["devops-engineer", "delivery-manager"],
    stamp: "APR-3",
    approvals: { "APR-3": { status: "approved" } },
    agents: {
      "tech-lead": { at: desk("tech-lead") },
      "devops-engineer": { status: "running", say: "Deploying" },
      "delivery-manager": { status: "running", say: "Status: on track" },
    },
    issues: { "MIR-1": { status: "done" } },
    feed: [
      { actor: "board", action: "approval.approved", entity: "APR-3", text: "Board approved the merge" },
      { actor: "devops-engineer", action: "deploy", text: "DevOps Engineer deployed release 1" },
      { actor: "delivery-manager", action: "report", entity: "MIR-1", text: "Delivery Manager sent the status report" },
    ],
  },
  {
    clock: "18:30",
    caption:
      "Agents with nothing assigned go back to wandering and use no quota until the next task arrives. Every step of this day is a record Paperclip keeps: tasks, heartbeat runs, approvals, and the log on the right.",
    focus: [],
    agents: {
      ceo: "clear",
      "delivery-manager": { status: "idle" },
      ...all(ON_DEMAND, () => ({ status: "idle", at: SPOTS.offstage })),
    },
    feed: [{ actor: "board", action: "closed", text: "On-demand staff went home. Core staff stay idle until the next task" }],
  },
];
