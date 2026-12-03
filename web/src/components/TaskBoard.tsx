"use client";

import { agentsBySlug } from "@/lib/company";
import { PROJECTS, type Handoff, type IssueStatus, type World } from "@/lib/world";

const COLUMNS: { name: string; has: IssueStatus[]; max: number }[] = [
  { name: "To do", has: ["backlog", "todo"], max: 2 },
  { name: "Doing", has: ["in_progress"], max: 4 },
  { name: "Review", has: ["in_review", "blocked"], max: 2 },
  { name: "Done", has: ["done"], max: 1 },
];

const TEAM_DOT: Record<string, string> = {
  executive: "#c9a46b",
  quality: "#9b7fd0",
  "data-ai": "#5fb3a8",
  engineering: "#6f8fe0",
  "analysis-design": "#e0906f",
  external: "#d49ac0",
};

const who = (slug: string) => {
  if (slug === "board") return { name: "Board", dot: "#e57a96" };
  const a = agentsBySlug[slug];
  return { name: slug === "client" ? "Client" : a?.name ?? slug, dot: TEAM_DOT[a?.team ?? ""] ?? "#9ba1b8" };
};

/** Who holds which task: a one-line kanban above the office. */
export function TaskBoard({ world, phase }: { world: World; phase: number }) {
  const issues = Object.values(world.issues);
  return (
    <div className="taskboard" aria-label="Task board, both projects">
      {COLUMNS.map((col) => {
        const items = issues.filter((i) => col.has.includes(i.status));
        const shown = items.slice(-col.max);
        return (
          <section key={col.name} className={`tb-col tb-${col.name.toLowerCase().replace(" ", "")}`}>
            <h3>
              {col.name} <span>{items.length}</span>
            </h3>
            <div className="tb-cards">
              {shown.map((i) => {
                const owner = who(i.assignee);
                const working = i.status === "in_progress" && world.agents[i.assignee]?.status === "running";
                return (
                  <div key={i.id} className={`tb-card${i.status === "blocked" ? " blocked" : ""}`} title={`${i.id} ${i.title}, ${owner.name}`}>
                    <span className="tb-line">
                      <b>{i.id}</b> {i.title}
                    </span>
                    <span className="tb-proj" style={{ background: PROJECTS[i.project ?? "hanami"].color }}>
                      {PROJECTS[i.project ?? "hanami"].name}
                    </span>
                    <small>
                      <i style={{ background: owner.dot }} />
                      {owner.name}
                    </small>
                    {working && (
                      <span className="tb-bar">
                        <span style={{ width: `${Math.round(15 + phase * 85)}%` }} />
                      </span>
                    )}
                  </div>
                );
              })}
              {items.length === 0 && <span className="tb-empty">Nothing</span>}
              {items.length > shown.length && <span className="tb-more">+{items.length - shown.length}</span>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Documents changing hands in this step, over the office. */
export function Handoffs({ handoffs, phase }: { handoffs: Handoff[]; phase: number }) {
  if (!handoffs.length) return null;
  return (
    <ul className="tb-hand" aria-label="Handing over">
      {handoffs.map((h, i) => {
        const a = who(h.from);
        const b = who(h.to);
        return (
          <li key={i} className={phase * handoffs.length * 1.6 > i ? "on" : undefined}>
            <span className="tb-doc">{h.doc}</span>
            <i style={{ background: a.dot }} />
            {a.name} <span aria-hidden="true">→</span> <i style={{ background: b.dot }} />
            {b.name}
          </li>
        );
      })}
    </ul>
  );
}
