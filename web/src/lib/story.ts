import { DESKS, SPOTS, type Place } from "./layout";
import { desk, type AgentState, type Step } from "./world";

/** On-demand roles the CEO hires for this project. No Data Scientist: the FSD has no prediction work. */
const HIRES = [
  "ux-designer",
  "frontend-engineer",
  "backend-engineer",
  "devops-engineer",
  "data-lead",
  "data-engineer",
  "data-analyst",
  "ai-engineer",
  "security-engineer",
];

const CORE = ["ceo", "delivery-manager", "business-analyst", "system-analyst", "tech-lead", "qa-engineer"];

const busStop = (i: number): Place => ({ floor: "GF", x: SPOTS.busStop.x - 150 + i * 30, z: 6 + (i % 2) * 12 });
const near = (slug: string, dx = 52): Place => ({ ...DESKS[slug], x: DESKS[slug].x + dx });

const all = (slugs: string[], patch: (slug: string, i: number) => Partial<AgentState>) =>
  Object.fromEntries(slugs.map((s, i) => [s, patch(s, i)]));

/**
 * One engagement at Mirai K.K., scripted: from a client's KAK to a signed BAST.
 * Each step changes Paperclip-shaped records: agent status, tasks (issues),
 * approvals, and the activity log.
 */
export const STORY: Step[] = [
  {
    clock: "08:59",
    caption:
      "Six core agents are in the office with nothing assigned, so they wander. Their timer heartbeats are off: nobody runs until work arrives. Ten more roles are hired per project, and the client is played by an agent.",
    focus: CORE,
    feed: [{ actor: "board", action: "opened", text: "Board opened the office for the day" }],
  },
  {
    clock: "09:00",
    caption:
      "A KAK arrives from Hanami Clinic, a small dental practice that wants online booking. The board hands it to the CEO, and the assignment is what wakes the CEO up.",
    focus: ["ceo"],
    agents: { ceo: { status: "running", task: "MIR-1", say: "Reading the KAK" } },
    issues: { "MIR-1": { title: "KAK: online booking for Hanami Clinic", status: "in_progress", assignee: "ceo" } },
    feed: [
      { actor: "board", action: "issue.created", entity: "MIR-1", text: "Board created MIR-1 and attached the KAK" },
      { actor: "ceo", action: "heartbeat.started", entity: "MIR-1", text: "CEO woke up for MIR-1", wake: "assignment" },
    ],
  },
  {
    clock: "09:15",
    caption:
      "The CEO writes a project plan: booking, front-desk tools, a monthly report, and an optional FAQ assistant. Payments are out, because the KAK says so. Taking the project on needs the board's approval.",
    focus: ["ceo"],
    agents: { ceo: { status: "idle", at: SPOTS.approval, say: "Plan ready" } },
    approvals: { "APR-1": { type: "approve_ceo_strategy", title: "Take on Hanami Clinic", status: "pending" } },
    feed: [{ actor: "ceo", action: "approval.created", entity: "APR-1", text: "CEO asked the board to approve the project plan" }],
  },
  {
    clock: "09:25",
    caption: "The board stamps it. Gate G0 passed. The CEO calls a kickoff meeting with the client.",
    focus: ["ceo"],
    stamp: "APR-1",
    approvals: { "APR-1": { status: "approved" } },
    agents: { ceo: { status: "running", at: desk("ceo"), say: "Kickoff at 10:15" } },
    feed: [{ actor: "board", action: "approval.approved", entity: "APR-1", text: "Board approved the project plan" }],
  },
  {
    clock: "09:50",
    caption:
      "The Business Analyst prepares the agenda and twelve questions, each tied to a section of the KAK. The client arrives in the lobby. It is an agent playing the clinic, labelled as a simulation everywhere.",
    focus: ["business-analyst", "client"],
    agents: {
      ceo: { status: "idle" },
      "business-analyst": { status: "running", task: "MIR-2", say: "12 questions ready" },
      client: { status: "idle", at: SPOTS.lobby, say: "[Simulated] Hello!" },
    },
    issues: { "MIR-2": { title: "Kickoff: agenda, questions, minutes", status: "in_progress", assignee: "business-analyst" } },
    feed: [
      { actor: "business-analyst", action: "heartbeat.started", entity: "MIR-2", text: "Business Analyst woke up for MIR-2", wake: "assignment" },
      { actor: "client", action: "arrived", text: "Client persona joined (simulated, reads the KAK only)" },
    ],
  },
  {
    clock: "10:15",
    caption:
      "Kickoff in the 2F meeting room. In Paperclip a meeting is one task thread: the chair mentions one person, only that person wakes and answers with a source. One speaker at a time, so four people never take more than one run.",
    focus: ["ceo", "business-analyst", "system-analyst", "client"],
    agents: {
      ceo: { status: "idle", at: SPOTS.meeting1, say: "Q1: how do patients book?" },
      "business-analyst": { status: "idle", at: SPOTS.meeting2, say: "Taking minutes" },
      "system-analyst": { status: "idle", at: SPOTS.meeting3 },
      client: { status: "running", at: SPOTS.meeting4, say: "KAK 1.2: by phone" },
    },
    feed: [
      { actor: "ceo", action: "meeting.started", entity: "MIR-2", text: "Kickoff started in the MIR-2 thread: CEO, BA, SA, client (simulated)" },
      { actor: "client", action: "answer", text: "Q1 answered from KAK 1.2: bookings are by phone, 08:00 to 17:00, Monday to Saturday" },
    ],
  },
  {
    clock: "10:45",
    caption:
      "On reminders the client quotes KAK 2.3 (today the front desk phones the day before) and says the rest is not in the KAK. Same for the target no-show rate, slot length, report readers and the FAQ source. No guesses: five open questions, each with an owner.",
    focus: ["client", "business-analyst"],
    agents: {
      client: { status: "idle", say: "Not in the KAK" },
      "business-analyst": { status: "running", say: "OQ-01 to OQ-05" },
    },
    feed: [
      { actor: "client", action: "answer", text: "Q7: KAK 2.3 covers today's reminder calls; reminders in the new system are not in the KAK" },
      { actor: "business-analyst", action: "issue.updated", entity: "MIR-2", text: "Business Analyst logged OQ-01 to OQ-05: target rate, reminders, slot length, report readers, FAQ source" },
    ],
  },
  {
    clock: "11:20",
    caption:
      "The meeting ends when the agenda ends. Minutes go out the same morning, with a copy in the client folder: four decisions, seven sourced answers, five open questions, and action items with owners.",
    focus: ["business-analyst"],
    agents: {
      ceo: { status: "idle", at: desk("ceo") },
      "system-analyst": { status: "idle", at: desk("system-analyst") },
      "business-analyst": { status: "idle", at: desk("business-analyst"), say: "MoM sent" },
      client: { status: "idle", at: SPOTS.lobby },
    },
    issues: { "MIR-2": { status: "done" } },
    feed: [{ actor: "business-analyst", action: "issue.updated", entity: "MIR-2", text: "Business Analyst moved MIR-2 to done and sent the MoM" }],
  },
  {
    clock: "12:30",
    caption:
      "The BRD sets the no-show goal against the KAK's own 18% baseline. The target stays an open question, because the clinic never gave one.",
    focus: ["business-analyst"],
    agents: { "business-analyst": { status: "running", task: "MIR-3", say: "BRD v0.1" } },
    issues: { "MIR-3": { title: "BRD", status: "in_progress", assignee: "business-analyst" } },
    feed: [{ actor: "business-analyst", action: "heartbeat.started", entity: "MIR-3", text: "Business Analyst started the BRD", wake: "assignment" }],
  },
  {
    clock: "13:30",
    caption:
      "With the BRD marked ready, the System Analyst writes the FSD: fourteen testable requirements, each traced to a business requirement, including \"a slot can be booked only once\".",
    focus: ["system-analyst", "business-analyst"],
    agents: {
      "business-analyst": { status: "idle", task: undefined },
      "system-analyst": { status: "running", task: "MIR-4", say: "REQ-004: no double booking" },
    },
    issues: { "MIR-3": { status: "done" }, "MIR-4": { title: "FSD", status: "in_progress", assignee: "system-analyst" } },
    feed: [
      { actor: "business-analyst", action: "issue.updated", entity: "MIR-3", text: "Business Analyst moved MIR-3 to done (BRD v1)" },
      { actor: "system-analyst", action: "heartbeat.started", entity: "MIR-4", text: "System Analyst started the FSD", wake: "assignment" },
    ],
  },
  {
    clock: "14:20",
    caption:
      "The client checks both documents against the KAK and finds no contradictions. It cannot sign on anyone's behalf, so sign-off goes to the board as gate G1.",
    focus: ["client", "ceo"],
    agents: {
      "system-analyst": { status: "idle", task: undefined },
      client: { status: "running", say: "Matches the KAK" },
      ceo: { status: "idle", at: SPOTS.approvalQueue, say: "Sign-off, please" },
    },
    issues: { "MIR-4": { status: "done" } },
    approvals: { "APR-2": { type: "request_board_approval", title: "Sign off BRD v1 and FSD v1", status: "pending" } },
    feed: [
      { actor: "client", action: "review", text: "Client checked BRD v1 and FSD v1 against the KAK: no contradictions" },
      { actor: "ceo", action: "approval.created", entity: "APR-2", text: "CEO asked the board to sign off BRD and FSD" },
    ],
  },
  {
    clock: "14:30",
    caption: "Signed. From now on, anything outside the BRD is a change request, not a quiet extra.",
    focus: ["ceo"],
    stamp: "APR-2",
    approvals: { "APR-2": { status: "approved" } },
    agents: { client: { status: "idle", at: SPOTS.offstage }, ceo: { status: "running", at: desk("ceo"), say: "Sizing the team" } },
    feed: [{ actor: "board", action: "approval.approved", entity: "APR-2", text: "Board signed off BRD v1 and FSD v1" }],
  },
  {
    clock: "14:40",
    caption:
      "The CEO sizes the work from the FSD and asks for nine hires. No Data Scientist: nothing in the FSD needs a model. The candidates wait at the bus stop.",
    focus: ["ceo", ...HIRES],
    agents: {
      ceo: { status: "idle", at: SPOTS.approvalQueue, say: "Nine hires" },
      ...all(HIRES, (_s, i) => ({ status: "pending_approval", at: busStop(i) })),
    },
    approvals: { "APR-3": { type: "hire_agent", title: "Hire 9 on-demand staff", status: "pending" } },
    feed: [{ actor: "ceo", action: "approval.created", entity: "APR-3", text: "CEO asked to hire 9 staff (staffing-estimation from the FSD)" }],
  },
  {
    clock: "14:55",
    caption: "Approved, gate G2. The new staff come in through the lobby and take the lift to their floors.",
    focus: HIRES,
    stamp: "APR-3",
    approvals: { "APR-3": { status: "approved" } },
    agents: { ceo: { at: desk("ceo") }, ...all(HIRES, (s) => ({ status: "idle", at: desk(s) })) },
    feed: [{ actor: "board", action: "approval.approved", entity: "APR-3", text: "Board approved 9 hires" }],
  },
  {
    clock: "15:15",
    caption:
      "Five design tasks are ready, but at most three tasks may be in progress at once on the shared quota. The API contract goes first: Backend drafts it, Frontend reviews it, the Tech Lead approves. The Data Lead and Designer wait their turn.",
    focus: ["tech-lead", "backend-engineer", "frontend-engineer", "data-lead", "ux-designer"],
    agents: {
      "tech-lead": { status: "running", task: "MIR-5", say: "ADR-001: data stays in ID" },
      "backend-engineer": { status: "running", task: "MIR-5", say: "Drafting OpenAPI" },
      "frontend-engineer": { status: "running", task: "MIR-5", say: "Reviewing contract" },
      "data-lead": { say: "Queued" },
      "ux-designer": { say: "Queued" },
    },
    issues: { "MIR-5": { title: "API contract and ADR-001", status: "in_progress", assignee: "backend-engineer" } },
    feed: [
      { actor: "tech-lead", action: "issue.created", entity: "MIR-5", text: "Tech Lead opened MIR-5: API contract first" },
      { actor: "tech-lead", action: "policy", text: "3 tasks in progress; Data Lead and Designer stay in todo" },
    ],
  },
  {
    clock: "15:50",
    caption:
      "The contract is merged, so implementation can start without the two sides drifting apart. The Tech Lead's slot frees up, and the Delivery Manager's queue gives it to the appointments pipeline.",
    focus: ["frontend-engineer", "backend-engineer", "data-engineer"],
    agents: {
      "tech-lead": { status: "idle", task: undefined },
      "frontend-engineer": { task: "MIR-6", say: "Booking screens" },
      "backend-engineer": { task: "MIR-7", say: "Booking API" },
      "data-engineer": { status: "running", task: "MIR-8", say: "Appointments table" },
    },
    issues: {
      "MIR-5": { status: "done" },
      "MIR-6": { title: "Booking screens", status: "in_progress", assignee: "frontend-engineer" },
      "MIR-7": { title: "Booking API", status: "in_progress", assignee: "backend-engineer" },
      "MIR-8": { title: "Appointments pipeline", status: "in_progress", assignee: "data-engineer" },
    },
    feed: [
      { actor: "backend-engineer", action: "notify", entity: "MIR-5", text: "Backend Engineer to Frontend Engineer: contract merged" },
      { actor: "data-lead", action: "issue.created", entity: "MIR-8", text: "Data Lead assigned MIR-8 to Data Engineer" },
    ],
  },
  {
    clock: "16:30",
    caption: "Backend and Frontend hand their pull requests over, which frees their slots. QA runs the booking API and finds the bug REQ-004 was written for: two patients can book the same 10:00 slot. Round one goes back to Backend.",
    focus: ["qa-engineer", "backend-engineer"],
    agents: {
      "qa-engineer": { status: "running", task: "MIR-7", at: near("backend-engineer"), say: "Same slot, two patients" },
      "backend-engineer": { status: "idle", say: "Waiting for QA" },
      "frontend-engineer": { status: "idle", say: "In review" },
    },
    issues: { "MIR-7": { status: "blocked" } },
    feed: [{ actor: "qa-engineer", action: "issue.updated", entity: "MIR-7", text: "QA Engineer requested changes on MIR-7 (round 1): double booking" }],
  },
  {
    clock: "16:55",
    caption:
      "The fix fails again under parallel requests. Two rejected rounds is the limit, so instead of a third try the task goes to the Tech Lead, who splits it: lock the slot first, then confirm.",
    focus: ["qa-engineer", "tech-lead", "backend-engineer"],
    agents: {
      "qa-engineer": { status: "idle", say: "Round 2: still fails" },
      "tech-lead": { status: "running", at: near("backend-engineer", -44), say: "Split it: lock, then confirm" },
      "backend-engineer": { status: "running", say: "Slot lock first" },
    },
    feed: [
      { actor: "qa-engineer", action: "issue.updated", entity: "MIR-7", text: "QA Engineer rejected MIR-7 again (round 2) and escalated" },
      { actor: "tech-lead", action: "decision", entity: "MIR-7", text: "Tech Lead split MIR-7 into slot locking and confirmation" },
    ],
  },
  {
    clock: "17:20",
    caption: "With the smaller task, the fix lands with a test that fails without it. QA passes it, and the Tech Lead merges it to staging.",
    focus: ["qa-engineer", "backend-engineer"],
    agents: {
      "qa-engineer": { status: "idle", at: desk("qa-engineer"), task: undefined, say: "Passed" },
      "tech-lead": { status: "idle", at: desk("tech-lead") },
      "backend-engineer": { status: "idle", task: undefined },
      "frontend-engineer": { status: "idle", task: undefined },
      "data-engineer": { status: "idle", task: undefined },
    },
    issues: { "MIR-7": { status: "done" }, "MIR-6": { status: "done" }, "MIR-8": { status: "done" } },
    feed: [{ actor: "qa-engineer", action: "issue.updated", entity: "MIR-7", text: "QA Engineer passed MIR-7, MIR-6 and MIR-8" },
      { actor: "tech-lead", action: "merged", entity: "MIR-7", text: "Tech Lead merged MIR-6 and MIR-7 to staging; Data Lead merged MIR-8" }],
  },
  {
    clock: "17:35",
    caption:
      "The FAQ assistant ships with a 40-question eval set. The Security Engineer threat-models it: a clinic document could carry a prompt injection, so retrieved text is now treated as plain data.",
    focus: ["ai-engineer", "security-engineer"],
    agents: {
      "ai-engineer": { status: "running", task: "MIR-9", say: "Eval: 37/40" },
      "security-engineer": { status: "running", task: "MIR-9", say: "Injection via docs" },
    },
    issues: { "MIR-9": { title: "FAQ assistant", status: "in_review", assignee: "ai-engineer" } },
    feed: [{ actor: "security-engineer", action: "issue.updated", entity: "MIR-9", text: "Security Engineer filed one high finding on MIR-9; fixed and re-evaluated" }],
  },
  {
    clock: "17:50",
    caption:
      "UAT on staging. The client walks through every Must scenario from the BRD and marks each one. All pass; the monthly report's wording is logged as a minor issue.",
    focus: ["client", "qa-engineer", "delivery-manager"],
    agents: {
      "ai-engineer": { status: "idle", task: undefined },
      "security-engineer": { status: "idle", task: undefined },
      client: { status: "running", at: near("qa-engineer"), say: "UAT-01 to 08: pass" },
      "qa-engineer": { status: "running", say: "UAT sheet" },
      "delivery-manager": { status: "running", say: "Recording results" },
    },
    issues: { "MIR-9": { status: "done" }, "MIR-10": { title: "UAT", status: "done", assignee: "qa-engineer" } },
    feed: [{ actor: "client", action: "uat", entity: "MIR-10", text: "Client ran UAT: 8 of 8 Must scenarios passed" }],
  },
  {
    clock: "18:10",
    caption: "The leads recommend the release. Gate G4 is the board's: it approves the merge to main, DevOps deploys, and the Delivery Manager hands over the user guide, the handover note and the BAST.",
    focus: ["devops-engineer", "delivery-manager"],
    stamp: "APR-4",
    approvals: { "APR-4": { type: "request_board_approval", title: "Release 1 and merge to main", status: "approved" } },
    agents: {
      client: { status: "idle", at: SPOTS.offstage },
      "qa-engineer": { status: "idle", task: undefined },
      "devops-engineer": { status: "running", task: "MIR-11", say: "Deploying" },
      "delivery-manager": { say: "Guide + BAST" },
    },
    issues: { "MIR-11": { title: "Release and handover", status: "done", assignee: "delivery-manager" }, "MIR-1": { status: "done" } },
    feed: [
      { actor: "board", action: "approval.approved", entity: "APR-4", text: "Board approved release 1" },
      { actor: "delivery-manager", action: "handover", entity: "MIR-11", text: "Delivery Manager sent the user guide, handover note and BAST" },
    ],
  },
  {
    clock: "18:30",
    caption:
      "Done. Every step of this day is a record Paperclip keeps: the KAK task, the minutes, two documents, four approvals, one escalation, and the log on the right.",
    focus: [],
    agents: {
      ceo: { status: "idle", task: undefined },
      "devops-engineer": { status: "idle", task: undefined },
      "delivery-manager": { status: "idle" },
      ...all(HIRES, () => ({ status: "idle", at: SPOTS.offstage })),
    },
    feed: [{ actor: "board", action: "closed", text: "On-demand staff went home; core staff wait for the next KAK" }],
  },
];
