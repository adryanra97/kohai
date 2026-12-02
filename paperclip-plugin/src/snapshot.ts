/**
 * What the worker sends to the UI. Kept small and plain: the UI only needs
 * enough to place people and label them, not whole Paperclip records.
 */
export type LiveAgent = {
  id: string;
  name: string;
  urlKey: string;
  title: string | null;
  status: string;
  metadata: Record<string, unknown> | null;
};

export type LiveIssue = {
  id: string;
  identifier: string | null;
  title: string;
  status: string;
  assigneeAgentId: string | null;
};

export type LiveApproval = {
  id: string;
  type: string;
  status: string;
  requestedByAgentId: string | null;
};

export type OfficeSnapshot = {
  companyId: string;
  generatedAt: string;
  agents: LiveAgent[];
  issues: LiveIssue[];
  approvals: LiveApproval[];
};

/** One line for the office: who did what, already in words. */
export type OfficeEvent = {
  id: string;
  type: string;
  occurredAt: string;
  agentId: string | null;
  entityId: string | null;
  text: string;
};

type AgentLike = { id: string; name: string; urlKey?: string | null; title?: string | null; status: string; metadata?: Record<string, unknown> | null };
type IssueLike = { id: string; identifier?: string | null; title: string; status: string; assigneeAgentId?: string | null };
type ApprovalLike = { id: string; type: string; status: string; requestedByAgentId?: string | null };

const OPEN = new Set(["backlog", "todo", "in_progress", "in_review", "blocked"]);

export function toSnapshot(
  companyId: string,
  agents: AgentLike[],
  issues: IssueLike[],
  approvals: ApprovalLike[],
  now = new Date(),
): OfficeSnapshot {
  return {
    companyId,
    generatedAt: now.toISOString(),
    agents: agents.map((a) => ({
      id: a.id,
      name: a.name,
      urlKey: a.urlKey ?? "",
      title: a.title ?? null,
      status: a.status,
      metadata: a.metadata ?? null,
    })),
    // Open work only, so a long-running company doesn't ship its whole history.
    issues: issues
      .filter((i) => OPEN.has(i.status))
      .slice(0, 100)
      .map((i) => ({
        id: i.id,
        identifier: i.identifier ?? null,
        title: i.title,
        status: i.status,
        assigneeAgentId: i.assigneeAgentId ?? null,
      })),
    approvals: approvals.map((a) => ({ id: a.id, type: a.type, status: a.status, requestedByAgentId: a.requestedByAgentId ?? null })),
  };
}

type EventLike = {
  eventId: string;
  eventType: string;
  occurredAt: string;
  actorId?: string;
  actorType?: string;
  entityId?: string;
  entityType?: string;
  payload: unknown;
};

const field = (payload: unknown, key: string): string | null => {
  if (payload && typeof payload === "object" && key in payload) {
    const v = (payload as Record<string, unknown>)[key];
    return typeof v === "string" ? v : null;
  }
  return null;
};

/** Turn a host event into a line for the office, or null for events the office ignores. */
export function describeEvent(event: EventLike, names: Record<string, string>): OfficeEvent | null {
  const agentId =
    event.entityType === "agent" ? event.entityId ?? null : event.actorType === "agent" ? event.actorId ?? null : field(event.payload, "agentId");
  const who = (agentId && names[agentId]) || "An agent";
  const ref = field(event.payload, "identifier") ?? field(event.payload, "title") ?? "a task";
  let text: string | null = null;
  switch (event.eventType) {
    case "agent.run.started":
      text = `${who} started working`;
      break;
    case "agent.run.finished":
      text = `${who} finished a run`;
      break;
    case "agent.run.failed":
      text = `${who}'s run failed`;
      break;
    case "agent.status_changed":
      text = `${who} is now ${field(event.payload, "status") ?? "updated"}`;
      break;
    case "issue.created":
      text = `New task: ${ref}`;
      break;
    case "issue.updated": {
      const status = field(event.payload, "status");
      text = status ? `${ref} moved to ${status.replace("_", " ")}` : `${ref} was updated`;
      break;
    }
    case "issue.comment.created":
      text = `${who} commented on ${ref}`;
      break;
    case "approval.created":
      text = "A new approval is waiting for the board";
      break;
    case "approval.decided":
      text = `The board ${field(event.payload, "status") ?? "decided"} an approval`;
      break;
    default:
      return null;
  }
  return {
    id: event.eventId,
    type: event.eventType,
    occurredAt: event.occurredAt,
    agentId,
    entityId: event.entityId ?? null,
    text,
  };
}

/** Events the worker forwards to open office pages. */
export const WATCHED_EVENTS = [
  "agent.run.started",
  "agent.run.finished",
  "agent.run.failed",
  "agent.status_changed",
  "issue.created",
  "issue.updated",
  "issue.comment.created",
  "approval.created",
  "approval.decided",
] as const;
