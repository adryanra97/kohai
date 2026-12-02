import { agentsBySlug, company } from "@/lib/company";
import { DESKS, SPOTS, type Place } from "@/lib/layout";
import type { Activity, AgentState, AgentStatus, Approval, ApprovalType, Issue, IssueStatus, World } from "@/lib/world";
import type { LiveAgent, OfficeEvent, OfficeSnapshot } from "../snapshot";

/**
 * Turn a live Paperclip snapshot plus recent events into the same World the
 * site's scripted story produces, so the 3D office draws both the same way.
 */

// urlKeys Paperclip may derive from the package's display names.
const ALIASES: Record<string, string> = {
  "ui-ux-designer": "ux-designer",
  "client-simulated": "client",
  "chief-executive-officer": "ceo",
  "data-ai-lead": "data-lead",
};

const kebab = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Which desk in the office belongs to a live agent, or null if it has none. */
export function slugFor(agent: LiveAgent): string | null {
  const meta = agent.metadata?.kohai as { slug?: unknown } | undefined;
  const candidates = [
    typeof meta?.slug === "string" ? meta.slug : null,
    agent.urlKey,
    ALIASES[agent.urlKey] ?? null,
    kebab(agent.name),
    ALIASES[kebab(agent.name)] ?? null,
  ];
  for (const c of candidates) if (c && agentsBySlug[c]) return c;
  return null;
}

function statusOf(live: string): AgentStatus {
  if (live === "running") return "running";
  if (live === "pending_approval") return "pending_approval";
  if (live === "terminated") return "absent";
  return "idle"; // active, idle, paused, error: at their desk
}

const ISSUE_STATUSES: IssueStatus[] = ["backlog", "todo", "in_progress", "in_review", "done", "blocked"];
const APPROVAL_TYPES: ApprovalType[] = ["approve_ceo_strategy", "hire_agent", "request_board_approval"];

const hhmm = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

const SAY_MS = 8000;

export function toWorld(snapshot: OfficeSnapshot, events: OfficeEvent[], now = Date.now()): World {
  const bySlug = new Map<string, LiveAgent>();
  const slugById = new Map<string, string>();
  for (const a of snapshot.agents) {
    const slug = slugFor(a);
    if (slug && !bySlug.has(slug)) {
      bySlug.set(slug, a);
      slugById.set(a.id, slug);
    }
  }

  const issues: Record<string, Issue> = {};
  const taskOf = new Map<string, string>();
  for (const i of snapshot.issues) {
    const id = i.identifier ?? i.id.slice(0, 8);
    const assignee = (i.assigneeAgentId && slugById.get(i.assigneeAgentId)) || "";
    const status = (ISSUE_STATUSES as string[]).includes(i.status) ? (i.status as IssueStatus) : "todo";
    issues[id] = { id, title: i.title, status, assignee };
    if (assignee && status === "in_progress" && !taskOf.has(assignee)) taskOf.set(assignee, id);
  }

  const approvals: Record<string, Approval> = {};
  const asking = new Set<string>();
  for (const a of snapshot.approvals) {
    if (a.status !== "pending") continue;
    const type = (APPROVAL_TYPES as string[]).includes(a.type) ? (a.type as ApprovalType) : "request_board_approval";
    approvals[a.id] = { id: a.id, type, title: a.type.replaceAll("_", " "), status: "pending" };
    const by = a.requestedByAgentId && slugById.get(a.requestedByAgentId);
    if (by) asking.add(by);
  }

  // The most recent line per agent becomes a speech bubble for a few seconds.
  const said = new Map<string, string>();
  for (const e of events) {
    if (!e.agentId) continue;
    const slug = slugById.get(e.agentId);
    if (slug && now - Date.parse(e.occurredAt) < SAY_MS) said.set(slug, e.text.replace(/^.*? (started|finished|is now)/, (_m, verb) => verb[0].toUpperCase() + verb.slice(1)));
  }

  const agents: Record<string, AgentState> = {};
  for (const a of company.agents) {
    const live = bySlug.get(a.slug);
    const status: AgentStatus = live ? statusOf(live.status) : "absent";
    let at: Place = DESKS[a.slug] ?? SPOTS.lobby;
    if (status === "absent") at = SPOTS.offstage;
    else if (status === "pending_approval") at = SPOTS.busStop;
    else if (asking.has(a.slug)) at = SPOTS.approvalQueue;
    else if (a.slug === "client") at = status === "running" ? SPOTS.meeting4 : SPOTS.lobby;
    agents[a.slug] = { status, at, task: taskOf.get(a.slug), say: said.get(a.slug) };
  }

  const feed: Activity[] = events.map((e) => {
    const slug = e.agentId ? slugById.get(e.agentId) : undefined;
    return { clock: hhmm(e.occurredAt), actor: slug ?? "board", action: e.type, entity: e.entityId ?? undefined, text: e.text };
  });

  const running = Object.values(agents).filter((s) => s.status === "running").length;
  const waiting = Object.keys(approvals).length;
  const decided = [...events].reverse().find((e) => e.type === "approval.decided" && now - Date.parse(e.occurredAt) < 4000);

  return {
    step: 0,
    clock: hhmm(new Date(now).toISOString()),
    caption: `Live from Paperclip. ${running} working, ${waiting} waiting for you.`,
    focus: Object.entries(agents)
      .filter(([, s]) => s.status === "running" || s.say)
      .map(([slug]) => slug),
    agents,
    issues,
    approvals,
    feed,
    stamp: decided?.entityId ?? undefined,
  };
}
