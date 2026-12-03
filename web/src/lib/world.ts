import { company } from "./company";
import { DESKS, SPOTS, type Place } from "./layout";

/** Agent statuses follow Paperclip's AGENT_STATUSES, plus "absent" for staff not hired yet. */
export type AgentStatus = "absent" | "pending_approval" | "idle" | "running";
/** Task statuses follow Paperclip's ISSUE_STATUSES. */
export type IssueStatus = "backlog" | "todo" | "in_progress" | "in_review" | "done" | "blocked";
/** Approval types and statuses follow Paperclip's APPROVAL_TYPES and APPROVAL_STATUSES. */
export type ApprovalType =
  | "approve_ceo_strategy"
  | "hire_agent"
  | "request_board_approval";
export type ApprovalStatus = "pending" | "approved";

export type AgentState = {
  status: AgentStatus;
  at: Place;
  task?: string;
  say?: string;
};

export type Issue = { id: string; title: string; status: IssueStatus; assignee: string; project?: ProjectId };

/** Engagements running in the office at the same time. */
export type ProjectId = "hanami" | "sakura";
export const PROJECTS: Record<ProjectId, { name: string; color: string }> = {
  hanami: { name: "Hanami Clinic", color: "#f2adc2" },
  sakura: { name: "Sakura Logistics", color: "#8fc1e8" },
};
export type Approval = { id: string; type: ApprovalType; title: string; status: ApprovalStatus };

/** One line of the activity log, shaped like Paperclip's activity_log rows. */
export type Activity = {
  clock: string;
  actor: string; // agent slug or "board"
  action: string;
  entity?: string;
  text: string;
  /** Heartbeat invocation source when the line records a wake-up. */
  wake?: "assignment" | "on_demand" | "timer";
};

export type World = {
  step: number;
  clock: string;
  caption: string;
  focus: string[];
  agents: Record<string, AgentState>;
  issues: Record<string, Issue>;
  approvals: Record<string, Approval>;
  feed: Activity[];
  stamp?: string;
};

export type Step = {
  clock: string;
  caption: string;
  focus?: string[];
  agents?: Record<string, Partial<AgentState> | "clear">;
  issues?: Record<string, Partial<Issue>>;
  approvals?: Record<string, Partial<Approval>>;
  feed?: Omit<Activity, "clock">[];
  stamp?: string;
  /** What each agent works through while the step plays, one line at a time. */
  work?: Record<string, string[]>;
  /** Documents passed from one agent to another ("board" is the approval table). */
  handoffs?: Handoff[];
  /** How long the step plays, in ms. Defaults to the length of its work lines. */
  dur?: number;
};

export type Handoff = { from: string; to: string; doc: string };

/** Play time for a step: long enough to read each work line. */
export function stepDuration(s: Step): number {
  if (s.dur) return s.dur;
  const lines = Math.max(0, ...Object.values(s.work ?? {}).map((l) => l.length));
  return Math.min(14000, Math.max(7500, lines * 2800 + (s.handoffs?.length ? 1500 : 0)));
}

const toMin = (c: string) => Number(c.slice(0, 2)) * 60 + Number(c.slice(3, 5));
const toClock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;

/** The world as drawn partway through a step: work lines as speech, the clock moving on. */
export function worldDuring(world: World, step: Step | undefined, next: Step | undefined, phase: number): World {
  if (!step) return world;
  const agents = { ...world.agents };
  for (const [slug, lines] of Object.entries(step.work ?? {})) {
    if (!lines.length || !agents[slug]) continue;
    const i = Math.min(lines.length - 1, Math.floor(phase * lines.length));
    agents[slug] = { ...agents[slug], say: lines[i] };
  }
  const a = toMin(step.clock);
  const b = next ? toMin(next.clock) : a;
  return { ...world, agents, clock: toClock(a + (b - a) * Math.min(phase, 0.98)) };
}

export function desk(slug: string): Place {
  return DESKS[slug];
}

export function initialWorld(): World {
  const agents: Record<string, AgentState> = {};
  for (const a of company.agents) {
    agents[a.slug] =
      a.staffing === "core"
        ? { status: "idle", at: desk(a.slug) }
        : { status: "absent", at: SPOTS.offstage };
  }
  return {
    step: -1,
    clock: "08:59",
    caption: "",
    focus: [],
    agents,
    issues: {},
    approvals: {},
    feed: [],
  };
}

function apply(world: World, step: Step, index: number): World {
  const agents = { ...world.agents };
  for (const [slug, patch] of Object.entries(step.agents ?? {})) {
    if (patch === "clear") {
      const { task: _t, say: _s, ...rest } = agents[slug];
      agents[slug] = rest;
    } else {
      agents[slug] = { ...agents[slug], ...patch };
    }
  }
  // Speech bubbles last one step unless the step sets them again.
  for (const slug of Object.keys(agents)) {
    if (!(step.agents && slug in step.agents && step.agents[slug] !== "clear" && (step.agents[slug] as Partial<AgentState>).say)) {
      if (agents[slug].say) agents[slug] = { ...agents[slug], say: undefined };
    }
  }
  const issues = { ...world.issues };
  for (const [id, patch] of Object.entries(step.issues ?? {})) {
    issues[id] = { ...(issues[id] ?? { id, title: "", status: "todo", assignee: "" }), ...patch, id };
  }
  const approvals = { ...world.approvals };
  for (const [id, patch] of Object.entries(step.approvals ?? {})) {
    approvals[id] = {
      ...(approvals[id] ?? { id, type: "request_board_approval", title: "", status: "pending" }),
      ...patch,
      id,
    };
  }
  const feed = [
    ...world.feed,
    ...(step.feed ?? []).map((f) => ({ ...f, clock: step.clock })),
  ];
  return {
    step: index,
    clock: step.clock,
    caption: step.caption,
    focus: step.focus ?? [],
    agents,
    issues,
    approvals,
    feed,
    stamp: step.stamp,
  };
}

/** The world after running steps 0..n. Deterministic, so going back is a replay. */
export function worldAt(steps: Step[], n: number): World {
  let w = initialWorld();
  for (let i = 0; i <= n && i < steps.length; i++) w = apply(w, steps[i], i);
  return w;
}
