import { describe, expect, it } from "vitest";
import { describeEvent, toSnapshot } from "./snapshot";
import { slugFor, toWorld } from "./ui/toWorld";

const agent = (id: string, name: string, status: string, urlKey = "") => ({ id, name, urlKey, title: null, status, metadata: null });

const snapshot = toSnapshot(
  "co-1",
  [
    agent("a1", "CEO", "idle", "ceo"),
    agent("a2", "Tech Lead", "running", "tech-lead"),
    agent("a3", "UI/UX Designer", "pending_approval", "ui-ux-designer"),
    agent("a4", "Some Other Agent", "running", "some-other-agent"),
  ],
  [
    { id: "i1", identifier: "MIR-5", title: "API contract", status: "in_progress", assigneeAgentId: "a2" },
    { id: "i2", identifier: "MIR-1", title: "Old task", status: "done", assigneeAgentId: "a1" },
  ],
  [{ id: "p1", type: "hire_agent", status: "pending", requestedByAgentId: "a1" }],
  new Date("2026-12-02T09:00:00Z"),
);

describe("toSnapshot", () => {
  it("keeps open work only", () => {
    expect(snapshot.issues.map((i) => i.identifier)).toEqual(["MIR-5"]);
  });
});

describe("slugFor", () => {
  it("matches urlKeys, aliases and names", () => {
    expect(slugFor(snapshot.agents[1])).toBe("tech-lead");
    expect(slugFor(snapshot.agents[2])).toBe("ux-designer");
    expect(slugFor(snapshot.agents[3])).toBeNull();
  });
});

describe("toWorld", () => {
  const now = Date.parse("2026-12-02T09:00:05Z");
  const line = describeEvent(
    { eventId: "e1", eventType: "agent.run.started", occurredAt: "2026-12-02T09:00:02Z", entityType: "agent", entityId: "a2", payload: {} },
    { a2: "Tech Lead" },
  )!;
  const world = toWorld(snapshot, [line], now);

  it("puts running agents at their desk with their task", () => {
    expect(world.agents["tech-lead"]).toMatchObject({ status: "running", task: "MIR-5" });
    expect(world.agents["tech-lead"].at.floor).toBe("3F");
  });

  it("sends whoever asked the board to the approval queue", () => {
    expect(world.agents.ceo.at).toMatchObject({ floor: "6F" });
    expect(Object.keys(world.approvals)).toEqual(["p1"]);
  });

  it("keeps agents that are not in the company offstage", () => {
    expect(world.agents["data-scientist"].status).toBe("absent");
  });

  it("shows a recent event as a speech bubble", () => {
    expect(world.agents["tech-lead"].say).toBe("Started working");
    expect(world.feed[0].text).toBe("Tech Lead started working");
  });

  it("drops the bubble after a few seconds", () => {
    expect(toWorld(snapshot, [line], now + 20_000).agents["tech-lead"].say).toBeUndefined();
  });
});
