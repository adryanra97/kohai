"use client";

import { company } from "@/lib/company";
import { FLOOR_NAMES, INDOOR } from "@/lib/layout";
import type { World } from "@/lib/world";

const STATE_TEXT: Record<string, string> = {
  running: "working",
  idle: "idle",
  pending_approval: "awaiting hire",
  absent: "not hired",
  simulated: "simulated",
};

export function Sidebar({
  world,
  selected,
  onSelect,
}: {
  world: World;
  selected: string | null;
  onSelect: (slug: string) => void;
}) {
  const pending = Object.values(world.approvals).filter((a) => a.status === "pending").length;
  return (
    <nav className="sidebar" aria-label="Staff">
      <div className="brand">
        <div className="brand-name">
          Kohai<span>後輩</span>
        </div>
        <div className="brand-company">
          {company.name} {company.nameJa}
        </div>
      </div>
      <div className="roster">
        {INDOOR.filter((f) => company.agents.some((a) => a.floor === f)).map((floor) => {
          const people = company.agents.filter((a) => a.floor === floor);
          return (
            <section key={floor} aria-labelledby={`floor-${floor}`}>
              <h2 id={`floor-${floor}`}>
                {floor} {FLOOR_NAMES[floor]}
              </h2>
              <ul>
                {people.map((a) => {
                  const s = world.agents[a.slug];
                  return (
                    <li key={a.slug}>
                      <button
                        className={`roster-item${s.status === "absent" ? " is-absent" : ""}`}
                        aria-current={selected === a.slug}
                        onClick={() => onSelect(a.slug)}
                      >
                        <span className={`dot ${s.status}`} aria-hidden="true" />
                        <span>{a.name}</span>
                        <span className="state">
                          {s.status === "running" && s.task ? s.task : STATE_TEXT[s.status]}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <div className="board">
        <div className="board-seal" aria-hidden="true">
          印
        </div>
        <div>
          <p>Board (you)</p>
          <small>
            {pending === 0 ? "Nothing to approve" : `${pending} waiting for your stamp`}
          </small>
        </div>
      </div>
    </nav>
  );
}
