import { DESKS, SPOTS, type Place } from "./layout";
import { desk, type AgentState, type Step } from "./world";

/**
 * On-demand roles the CEO hires for Hanami Clinic. No Data Scientist: the FSD has
 * no prediction work. The Data Lead and Data Analyst are already in, working for
 * Sakura Logistics, and pick up Hanami work too.
 */
const HIRES = [
  "ux-designer",
  "frontend-engineer",
  "backend-engineer",
  "devops-engineer",
  "data-engineer",
  "ai-engineer",
  "security-engineer",
];
const SAKURA = ["data-lead", "data-analyst"];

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
    dur: 6000,
    caption:
      "Two engagements share the office today. Sakura Logistics, an existing client, already has its Data Lead and Data Analyst in on 4F. Hanami Clinic is about to start. Nobody runs until work arrives: an assignment is what wakes an agent.",
    focus: [...CORE, ...SAKURA],
    agents: all(SAKURA, (s) => ({ status: "idle", at: desk(s) })),
    feed: [{ actor: "board", action: "opened", text: "Board opened the office for the day" }],
  },
  {
    clock: "09:00",
    work: {
      ceo: ["Reading the KAK", "KAK 1.2: phone bookings, 08:00 to 17:00", "KAK 3.2: payments are out", "Scope noted"],
    },
    handoffs: [
      { from: "board", to: "ceo", doc: "KAK" },
    ],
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
    work: {
      ceo: ["Drafting the project plan", "Booking, front desk, report, FAQ", "3 months, 4 deliverables", "Plan ready"],
    },
    handoffs: [
      { from: "ceo", to: "board", doc: "Project plan" },
    ],
    caption:
      "The CEO writes a project plan: booking, front-desk tools, a monthly report, and an optional FAQ assistant. Payments are out, because the KAK says so. Taking the project on needs the board's approval.",
    focus: ["ceo"],
    agents: { ceo: { status: "idle", at: SPOTS.approval, say: "Plan ready" } },
    approvals: { "APR-1": { type: "approve_ceo_strategy", title: "Take on Hanami Clinic", status: "pending" } },
    feed: [{ actor: "ceo", action: "approval.created", entity: "APR-1", text: "CEO asked the board to approve the project plan" }],
  },
  {
    clock: "09:25",
    work: {
      ceo: ["Kickoff at 10:15", "Inviting BA, SA and the client"],
    },
    handoffs: [
      { from: "ceo", to: "business-analyst", doc: "Kickoff, MIR-2" },
    ],
    caption: "The board stamps it. Gate G0 passed. The CEO calls a kickoff meeting with the client.",
    focus: ["ceo"],
    stamp: "APR-1",
    approvals: { "APR-1": { status: "approved" } },
    agents: { ceo: { status: "running", at: desk("ceo"), say: "Kickoff at 10:15" } },
    feed: [{ actor: "board", action: "approval.approved", entity: "APR-1", text: "Board approved the project plan" }],
  },
  {
    clock: "09:40",
    work: {
      "delivery-manager": ["Email from Sakura Logistics", "Monthly totals off by one day", "Logging CR-03", "Assigning to the Data Lead"],
      "data-lead": ["Reading CR-03", "Is it data or the report?"],
    },
    handoffs: [{ from: "delivery-manager", to: "data-lead", doc: "CR-03" }],
    caption:
      "Meanwhile, the other project. Sakura Logistics reports that last month's delivery totals are off by one day. The Delivery Manager logs it as change request CR-03 against their live system and gives it to the Data Lead. Two projects now share one quota.",
    focus: ["delivery-manager", "data-lead"],
    agents: {
      ceo: { status: "idle" },
      "delivery-manager": { status: "running", task: "MIR-20", say: "CR-03 logged" },
      "data-lead": { status: "running", task: "MIR-20" },
    },
    issues: { "MIR-20": { title: "CR-03: monthly totals off by a day", status: "in_progress", assignee: "data-lead", project: "sakura" } },
    feed: [
      { actor: "delivery-manager", action: "issue.created", entity: "MIR-20", text: "Delivery Manager logged CR-03 for Sakura Logistics" },
      { actor: "data-lead", action: "heartbeat.started", entity: "MIR-20", text: "Data Lead woke up for MIR-20", wake: "assignment" },
    ],
  },
  {
    clock: "09:50",
    work: {
      "business-analyst": ["Agenda: 5 items", "Q1 to Q6: how it works today", "Q7 to Q12: goals and limits", "12 questions ready"],
    },
    handoffs: [
      { from: "business-analyst", to: "client", doc: "Agenda" },
    ],
    caption:
      "The Business Analyst prepares the agenda and twelve questions, each tied to a section of the KAK. The client arrives in the lobby. It is an agent playing the clinic, labelled as a simulation everywhere.",
    focus: ["business-analyst", "client"],
    agents: {
      "delivery-manager": { status: "idle", task: undefined },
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
    work: {
      ceo: ["Q1: how do patients book?", "Q4: how many dentists?", "Q6: busiest day?"],
      client: ["KAK 1.2: by phone", "KAK 1.1: three dentists", "KAK 2.2: Saturdays"],
      "business-analyst": ["Taking minutes", "A1 recorded", "A4, A6 recorded"],
    },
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
    work: {
      client: ["Q7: KAK 2.3 covers today's calls", "New reminders: not in the KAK", "Q9 target rate: not in the KAK"],
      "business-analyst": ["OQ-01 target no-show rate", "OQ-02 reminders", "OQ-03 slot length", "OQ-04 who reads the report", "OQ-05 FAQ source"],
    },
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
    clock: "11:00",
    work: {
      "data-lead": ["Comparing raw rows to the report", "Report cuts at 00:00 UTC", "Should be 00:00 WIB", "Root cause found"],
      "data-analyst": ["Picking up MIR-21", "Changing the cut-off to WIB", "Rebuilding last month"],
    },
    handoffs: [{ from: "data-lead", to: "data-analyst", doc: "MIR-21 fix" }],
    caption:
      "While the kickoff wraps up on 2F, the Data Lead finds the Sakura bug on 4F: the report cuts the day at midnight UTC, seven hours early for Jakarta. The fix is small, so it goes to the Data Analyst as its own task.",
    focus: ["data-lead", "data-analyst"],
    agents: {
      "delivery-manager": { status: "idle", task: undefined },
      "data-lead": { status: "idle", say: "UTC vs WIB" },
      "data-analyst": { status: "running", task: "MIR-21" },
    },
    issues: {
      "MIR-20": { status: "in_review" },
      "MIR-21": { title: "Report cut-off at 00:00 WIB", status: "in_progress", assignee: "data-analyst", project: "sakura" },
    },
    feed: [
      { actor: "data-lead", action: "issue.created", entity: "MIR-21", text: "Data Lead found the cause (UTC cut-off) and opened MIR-21" },
      { actor: "data-analyst", action: "heartbeat.started", entity: "MIR-21", text: "Data Analyst woke up for MIR-21", wake: "assignment" },
    ],
  },
  {
    clock: "11:20",
    work: {
      "business-analyst": ["Writing the minutes", "4 decisions, 5 open questions", "MoM sent"],
    },
    handoffs: [
      { from: "business-analyst", to: "ceo", doc: "MoM" },
      { from: "business-analyst", to: "system-analyst", doc: "MoM" },
      { from: "business-analyst", to: "client", doc: "MoM" },
    ],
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
    work: {
      "business-analyst": ["BR-01 online booking", "BR-02 fewer no-shows (18% today)", "BR-03 front-desk tools", "BR-04 monthly report", "BRD ready"],
    },
    caption:
      "The BRD sets the no-show goal against the KAK's own 18% baseline. The target stays an open question, because the clinic never gave one.",
    focus: ["business-analyst"],
    agents: { "business-analyst": { status: "running", task: "MIR-3", say: "BRD v0.1" } },
    issues: { "MIR-3": { title: "BRD", status: "in_progress", assignee: "business-analyst" } },
    feed: [{ actor: "business-analyst", action: "heartbeat.started", entity: "MIR-3", text: "Business Analyst started the BRD", wake: "assignment" }],
  },
  {
    clock: "13:00",
    work: {
      "qa-engineer": ["Testing MIR-21", "Totals vs January invoices", "All 31 days match", "Passed"],
      "data-lead": ["Reviewing MIR-21", "Merged to staging", "Release needs the board"],
    },
    handoffs: [
      { from: "data-analyst", to: "qa-engineer", doc: "PR: WIB cut-off" },
      { from: "data-lead", to: "board", doc: "Sakura 1.4.1" },
    ],
    caption:
      "QA tests the Sakura fix against last month's invoices while the BRD is being written two floors down. It passes, the Data Lead merges it to staging, and the release to production waits for the board.",
    focus: ["qa-engineer", "data-lead"],
    agents: {
      "data-analyst": { status: "idle", task: undefined, say: "PR ready" },
      "qa-engineer": { status: "running", task: "MIR-21" },
    },
    issues: { "MIR-21": { status: "done" } },
    approvals: { "APR-5": { type: "request_board_approval", title: "Sakura Logistics 1.4.1 to production", status: "pending" } },
    feed: [
      { actor: "qa-engineer", action: "issue.updated", entity: "MIR-21", text: "QA Engineer passed MIR-21: totals match January invoices" },
      { actor: "data-lead", action: "merged", entity: "MIR-21", text: "Data Lead merged MIR-21 to staging and asked for release approval" },
    ],
  },
  {
    clock: "13:30",
    work: {
      "system-analyst": ["UC-01 book a slot", "REQ-004: no double booking", "REQ-009: 08:00 to 17:00, Mon to Sat", "14 requirements, all traced"],
    },
    handoffs: [
      { from: "business-analyst", to: "system-analyst", doc: "BRD v1" },
    ],
    caption:
      "With the BRD marked ready, the System Analyst writes the FSD: fourteen testable requirements, each traced to a business requirement, including \"a slot can be booked only once\".",
    focus: ["system-analyst", "business-analyst"],
    agents: {
      "qa-engineer": { status: "idle", task: undefined },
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
    work: {
      client: ["Checking the BRD against the KAK", "Checking the FSD against the KAK", "Matches the KAK"],
      ceo: ["Sign-off, please"],
    },
    handoffs: [
      { from: "system-analyst", to: "client", doc: "BRD + FSD" },
      { from: "ceo", to: "board", doc: "Sign-off" },
    ],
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
    work: {
      ceo: ["Sizing from the FSD", "14 requirements, 7 more people"],
    },
    caption: "The board clears its queue: Hanami's BRD and FSD are signed, and Sakura's release is approved too. From now on, anything outside Hanami's BRD is a change request, not a quiet extra.",
    focus: ["ceo"],
    stamp: "APR-2",
    approvals: { "APR-2": { status: "approved" }, "APR-5": { status: "approved" } },
    agents: { client: { status: "idle", at: SPOTS.offstage }, ceo: { status: "running", at: desk("ceo"), say: "Sizing the team" } },
    feed: [{ actor: "board", action: "approval.approved", entity: "APR-2", text: "Board signed off BRD v1 and FSD v1" }],
  },
  {
    clock: "14:40",
    work: {
      ceo: ["Designer, FE, BE, DevOps", "Data Engineer, AI Engineer", "Security for the FAQ", "No Data Scientist"],
    },
    handoffs: [
      { from: "ceo", to: "board", doc: "Hiring request" },
    ],
    caption:
      "The CEO sizes the work from the FSD and asks for seven hires. The Data Lead and Data Analyst already here for Sakura take Hanami's data work too, and there is no Data Scientist: nothing in the FSD needs a model. The candidates wait at the bus stop.",
    focus: ["ceo", ...HIRES],
    agents: {
      ceo: { status: "idle", at: SPOTS.approvalQueue, say: "Seven hires" },
      ...all(HIRES, (_s, i) => ({ status: "pending_approval", at: busStop(i) })),
    },
    approvals: { "APR-3": { type: "hire_agent", title: "Hire 7 on-demand staff", status: "pending" } },
    feed: [{ actor: "ceo", action: "approval.created", entity: "APR-3", text: "CEO asked to hire 7 staff (staffing-estimation from the FSD)" }],
  },
  {
    clock: "14:55",
    handoffs: [
      { from: "ceo", to: "tech-lead", doc: "FSD v1" },
      { from: "ceo", to: "data-lead", doc: "FSD v1" },
    ],
    caption: "Approved, gate G2. The new staff come in through the lobby and take the lift to their floors.",
    focus: HIRES,
    stamp: "APR-3",
    approvals: { "APR-3": { status: "approved" } },
    agents: { ceo: { at: desk("ceo") }, ...all(HIRES, (s) => ({ status: "idle", at: desk(s) })) },
    feed: [{ actor: "board", action: "approval.approved", entity: "APR-3", text: "Board approved 7 hires" }],
  },
  {
    clock: "15:15",
    work: {
      "backend-engineer": ["Drafting OpenAPI", "POST /bookings", "GET /slots?date=", "Contract v1"],
      "frontend-engineer": ["Reviewing the contract", "Need slot length in /slots", "Looks good"],
      "tech-lead": ["ADR-001: data stays in ID", "Reviewing the contract", "Approved"],
    },
    handoffs: [
      { from: "backend-engineer", to: "frontend-engineer", doc: "OpenAPI draft" },
    ],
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
    work: {
      "frontend-engineer": ["Booking screens", "Slot picker", "Confirm page", "PR #6 ready"],
      "backend-engineer": ["Booking API", "POST /bookings", "Tests: 12 passing", "PR #7 ready"],
      "data-engineer": ["Appointments table", "Daily load job", "Row counts match"],
    },
    handoffs: [
      { from: "tech-lead", to: "frontend-engineer", doc: "MIR-6" },
      { from: "tech-lead", to: "backend-engineer", doc: "MIR-7" },
      { from: "data-lead", to: "data-engineer", doc: "MIR-8" },
    ],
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
    clock: "16:10",
    work: {
      "delivery-manager": ["Daily check", "Sakura 1.4.1 approved, not shipped", "In progress: 3 of 3", "Queued until a slot frees"],
    },
    caption:
      "The Sakura release is approved and DevOps is free, but three Hanami tasks are already in progress. The Delivery Manager's queue holds the deploy rather than going over the cap.",
    focus: ["delivery-manager", "devops-engineer"],
    agents: {
      "delivery-manager": { say: "Queued: 3 of 3 busy" },
      "devops-engineer": { say: "Waiting for a slot" },
    },
    issues: { "MIR-22": { title: "Deploy Sakura 1.4.1", status: "todo", assignee: "devops-engineer", project: "sakura" } },
    feed: [{ actor: "delivery-manager", action: "policy", entity: "MIR-22", text: "Delivery Manager queued MIR-22: 3 tasks already in progress" }],
  },
  {
    clock: "16:30",
    work: {
      "qa-engineer": ["Running MIR-7 tests", "Two patients, same 10:00 slot", "Both bookings succeed", "Bug: changes requested"],
      "devops-engineer": ["Slot free: deploying Sakura 1.4.1", "Migrating report job", "Health check: ok"],
    },
    handoffs: [
      { from: "backend-engineer", to: "qa-engineer", doc: "PR #7" },
      { from: "frontend-engineer", to: "qa-engineer", doc: "PR #6" },
      { from: "qa-engineer", to: "backend-engineer", doc: "Changes requested" },
    ],
    caption: "Backend, Frontend and the Data Engineer hand their work over for review, which frees their slots, so the queued Sakura deploy starts at last. On 3F, QA runs the booking API and finds the bug REQ-004 was written for: two patients can book the same 10:00 slot. Round one goes back to Backend.",
    focus: ["qa-engineer", "backend-engineer"],
    agents: {
      "qa-engineer": { status: "running", task: "MIR-7", at: near("backend-engineer"), say: "Same slot, two patients" },
      "backend-engineer": { status: "idle", say: "Waiting for QA" },
      "frontend-engineer": { status: "idle", say: "In review" },
      "data-engineer": { status: "idle", say: "In review" },
      "devops-engineer": { status: "running", task: "MIR-22" },
    },
    issues: { "MIR-7": { status: "blocked" }, "MIR-6": { status: "in_review" }, "MIR-8": { status: "in_review" }, "MIR-22": { status: "in_progress" } },
    feed: [
      { actor: "delivery-manager", action: "policy", entity: "MIR-22", text: "A slot freed up; MIR-22 started" },
      { actor: "qa-engineer", action: "issue.updated", entity: "MIR-7", text: "QA Engineer requested changes on MIR-7 (round 1): double booking" },
    ],
  },
  {
    clock: "16:55",
    work: {
      "qa-engineer": ["Round 2: retesting", "Still fails in parallel", "Escalating to the Tech Lead"],
      "tech-lead": ["Reading the failing test", "Too big for one fix", "Split it: lock, then confirm"],
      "backend-engineer": ["Waiting", "Slot lock first", "SELECT ... FOR UPDATE"],
      "delivery-manager": ["Sakura 1.4.1 is live", "Telling the client", "CR-03 closed"],
    },
    handoffs: [
      { from: "qa-engineer", to: "tech-lead", doc: "Escalation" },
    ],
    caption:
      "The fix fails again under parallel requests. Two rejected rounds is the limit, so instead of a third try the task goes to the Tech Lead, who splits it: lock the slot first, then confirm. Meanwhile Sakura 1.4.1 is live and the Delivery Manager closes CR-03.",
    focus: ["qa-engineer", "tech-lead", "backend-engineer"],
    agents: {
      "devops-engineer": { status: "idle", task: undefined, say: "Sakura 1.4.1 live" },
      "qa-engineer": { status: "idle", say: "Round 2: still fails" },
      "tech-lead": { status: "running", at: near("backend-engineer", -44), say: "Split it: lock, then confirm" },
      "backend-engineer": { status: "running", say: "Slot lock first" },
    },
    issues: { "MIR-22": { status: "done" }, "MIR-20": { status: "done" } },
    feed: [
      { actor: "qa-engineer", action: "issue.updated", entity: "MIR-7", text: "QA Engineer rejected MIR-7 again (round 2) and escalated" },
      { actor: "tech-lead", action: "decision", entity: "MIR-7", text: "Tech Lead split MIR-7 into slot locking and confirmation" },
    ],
  },
  {
    clock: "17:20",
    work: {
      "qa-engineer": ["Parallel booking test", "100 tries, 0 doubles", "Passed"],
      "tech-lead": ["Reviewing PR #7", "Merged to staging"],
    },
    handoffs: [
      { from: "backend-engineer", to: "qa-engineer", doc: "PR #7, round 3" },
      { from: "qa-engineer", to: "tech-lead", doc: "QA pass" },
    ],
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
    work: {
      "ai-engineer": ["FAQ from clinic documents", "Eval set: 40 questions", "Eval: 37/40"],
      "security-engineer": ["Threat model: FAQ", "Injection via a document", "Fix: treat documents as data", "Re-test: clean"],
    },
    handoffs: [
      { from: "security-engineer", to: "ai-engineer", doc: "Finding H-1" },
    ],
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
    work: {
      client: ["UAT-01 book a slot: pass", "UAT-04 move a booking: pass", "UAT-06 cancel: pass", "UAT-08 report: pass"],
      "qa-engineer": ["Walking the UAT sheet", "8 of 8 Must: pass"],
      "delivery-manager": ["Recording results", "Minor: report wording"],
    },
    handoffs: [
      { from: "qa-engineer", to: "client", doc: "UAT sheet" },
    ],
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
    work: {
      "devops-engineer": ["Deploying release 1", "Health check: ok"],
      "delivery-manager": ["User guide", "Handover note", "BAST signed"],
    },
    handoffs: [
      { from: "tech-lead", to: "board", doc: "Release 1" },
      { from: "delivery-manager", to: "client", doc: "BAST" },
    ],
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
      "Done. Two projects shared one office and one quota today: a new client from KAK to BAST, and a fix for an old one. Every step is a record Paperclip keeps: the tasks, the minutes, two documents, five approvals, one escalation, one queued deploy, and the log on the right.",
    focus: [],
    agents: {
      ceo: { status: "idle", task: undefined },
      "devops-engineer": { status: "idle", task: undefined },
      "delivery-manager": { status: "idle" },
      ...all([...HIRES, ...SAKURA], () => ({ status: "idle", at: SPOTS.offstage })),
    },
    feed: [{ actor: "board", action: "closed", text: "On-demand staff went home; core staff wait for the next KAK" }],
  },
];
