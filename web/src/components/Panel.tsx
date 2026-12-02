"use client";

import { useEffect, useRef } from "react";
import {
  agentsBySlug,
  company,
  PERMISSION_LABELS,
  SHELVES,
  skillsBySlug,
  type Agent,
} from "@/lib/company";
import { FLOOR_NAMES } from "@/lib/layout";
import type { Activity, World } from "@/lib/world";

export type Tab = "activity" | "agent" | "library" | "org";

const TEAM_VAR = (team: string) => `var(--team-${team})`;

function who(actor: string) {
  if (actor === "board") return { label: "印", colour: "var(--shu)", name: "Board" };
  const a = agentsBySlug[actor];
  const initials = a.name
    .split(/[\s/]+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2);
  return { label: initials, colour: TEAM_VAR(a.team), name: a.name };
}

function Feed({ feed, step }: { feed: Activity[]; step: number }) {
  const latestClock = feed.length ? feed[feed.length - 1].clock : null;
  if (!feed.length)
    return <p className="empty">Nothing yet. Press Play to start the day, or switch to Explore and look around.</p>;
  return (
    <ol className="feed" aria-label={`Activity log, newest first, after step ${step + 1}`}>
      {[...feed].reverse().map((f, i) => {
        const w = who(f.actor);
        return (
          <li key={feed.length - i} className={f.clock === latestClock ? "fresh" : undefined}>
            <span className="who" style={{ background: w.colour }} aria-hidden="true">
              {w.label}
            </span>
            <div>
              <div>{f.text}</div>
              <div className="meta">
                {f.clock}
                {f.wake ? `, woken by ${f.wake.replace("_", " ")}` : ""}
                {f.entity ? (
                  <>
                    {", "}
                    <span className="code">{f.entity}</span>
                  </>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function AgentCard({
  agent,
  world,
  onSkill,
  onAgent,
}: {
  agent: Agent;
  world: World;
  onSkill: (slug: string) => void;
  onAgent: (slug: string) => void;
}) {
  const s = world.agents[agent.slug];
  const boss = agent.reportsTo ? agentsBySlug[agent.reportsTo] : null;
  const now =
    s.status === "running"
      ? `Working on ${s.task}`
      : s.status === "pending_approval"
        ? "Waiting for the board to approve the hire"
        : s.status === "absent"
          ? agent.staffing === "simulated"
            ? "Simulated client, not in the office. Comes in for the kickoff and UAT."
            : "Not hired yet. The CEO proposes this role when a project needs it."
          : agent.staffing === "simulated"
            ? "Simulated client. Answers only from the KAK."
            : "Idle. Wakes up when work is assigned.";
  return (
    <article className="idcard" aria-labelledby="card-name">
      <header>
        <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="21" fill={TEAM_VAR(agent.team)} />
          <circle cx="22" cy="18" r="8" fill="#f1c9a5" />
          <rect x="12" y="27" width="20" height="12" rx="6" fill="#ece6d8" opacity="0.9" />
        </svg>
        <div>
          <h2 id="card-name">{agent.name}</h2>
          <div className="ja">{agent.nameJa}</div>
        </div>
      </header>

      <dl className="facts">
        <dt>Now</dt>
        <dd>{now}</dd>
        <dt>Floor</dt>
        <dd>
          {agent.floor} {FLOOR_NAMES[agent.floor]}
        </dd>
        <dt>Reports to</dt>
        <dd>
          {boss ? (
            <button className="link" onClick={() => onAgent(boss.slug)}>
              {boss.name}
            </button>
          ) : (
            "The board"
          )}
        </dd>
        <dt>Staffing</dt>
        <dd>{agent.staffing === "core" ? "Core, hired at start" : agent.staffing === "simulated" ? "Simulated persona, not staff" : "On demand, hired per project"}</dd>
        <dt>Runtime</dt>
        <dd>Gemini CLI, timer heartbeat off</dd>
      </dl>

      <section className="section">
        <h3>Role</h3>
        <p>{agent.instructions.split("\n\n")[0].replace(/\n/g, " ")}</p>
      </section>

      <section className="section">
        <h3>Owns</h3>
        <ul>
          {agent.artifacts.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>

      <section className="section">
        <h3>Skills it borrows from the library</h3>
        <div className="chips">
          {agent.skills.map((k) => (
            <button key={k} className="chip" onClick={() => onSkill(k)}>
              {k}
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <h3>Allowed to</h3>
        <ul>
          {agent.permissions.map((p) => (
            <li key={p}>{PERMISSION_LABELS[p] ?? p}</li>
          ))}
        </ul>
      </section>

      <section className="section">
        <h3>Never</h3>
        <ul>
          {agent.doesNot.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>

      <section className="section">
        <h3>Hands work to</h3>
        <div className="chips">
          {agent.handsOffTo.map((h) => (
            <button key={h} className="chip" onClick={() => onAgent(h)}>
              {agentsBySlug[h].name}
            </button>
          ))}
        </div>
      </section>
    </article>
  );
}

function Library({
  skill,
  shelf,
  onSkill,
  onAgent,
}: {
  skill: string | null;
  shelf: string | null;
  onSkill: (slug: string | null) => void;
  onAgent: (slug: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (shelf) ref.current?.querySelector(`[data-shelf="${shelf}"]`)?.scrollIntoView({ block: "start" });
  }, [shelf]);

  if (skill) {
    const s = skillsBySlug[skill];
    return (
      <div className="idcard skill-view">
        <button className="link" onClick={() => onSkill(null)}>
          Back to all skills
        </button>
        <header>
          <div>
            <h2 className="code">{s.name}</h2>
          </div>
        </header>
        <p style={{ margin: 0, fontSize: "var(--t-sm)" }}>{s.description}</p>
        <section className="section">
          <h3>Used by</h3>
          <div className="chips">
            {s.usedBy.map((a) => (
              <button key={a} className="chip" onClick={() => onAgent(a)}>
                {agentsBySlug[a].name}
              </button>
            ))}
          </div>
        </section>
        <section className="section">
          <h3>SKILL.md</h3>
          <pre>{s.body}</pre>
        </section>
      </div>
    );
  }
  return (
    <div ref={ref}>
      <p className="empty" style={{ marginTop: 0 }}>
        Skills are shared. An agent loads one only when a task needs it, so the library can grow
        without every agent carrying every book.
      </p>
      {SHELVES.map((sh) => (
        <div className="shelf" key={sh.name} data-shelf={sh.name}>
          <h3>{sh.name}</h3>
          <div className="chips">
            {sh.skills.map((k) => (
              <button key={k} className="chip" onClick={() => onSkill(k)}>
                {k}
                <span style={{ color: "var(--fog-dim)" }}> {skillsBySlug[k].usedBy.length}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Org({ onAgent }: { onAgent: (slug: string) => void }) {
  const children = (boss: string | null) => company.agents.filter((a) => a.reportsTo === boss);
  const branch = (boss: string | null) => {
    const kids = children(boss);
    if (!kids.length) return null;
    return (
      <ul>
        {kids.map((a) => (
          <li key={a.slug}>
            <button onClick={() => onAgent(a.slug)}>{a.name}</button>
            <span className="muted">{a.staffing === "core" ? "core" : a.staffing === "simulated" ? "simulated" : "on demand"}</span>
            {branch(a.slug)}
          </li>
        ))}
      </ul>
    );
  };
  return (
    <div>
      <p className="empty" style={{ marginTop: 0 }}>
        QA and Security report to the CEO instead of the Tech Lead, so whoever checks the work is
        independent of whoever built it.
      </p>
      <ul className="org">
        <li>
          <strong style={{ fontSize: "var(--t-sm)", paddingLeft: 6 }}>Board (you)</strong>
          {branch(null)}
        </li>
      </ul>
    </div>
  );
}

export function Panel({
  tab,
  setTab,
  world,
  selected,
  skill,
  shelf,
  onAgent,
  onSkill,
}: {
  tab: Tab;
  setTab: (t: Tab) => void;
  world: World;
  selected: string | null;
  skill: string | null;
  shelf: string | null;
  onAgent: (slug: string) => void;
  onSkill: (slug: string | null) => void;
}) {
  const tabs: { id: Tab; label: string }[] = [
    { id: "activity", label: "Activity" },
    { id: "agent", label: selected ? agentsBySlug[selected].name : "Agent" },
    { id: "library", label: "Skills" },
    { id: "org", label: "Org chart" },
  ];
  return (
    <aside className="panel" aria-label="Details">
      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="panel-body"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="panel-body" id="panel-body" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "activity" && <Feed feed={world.feed} step={world.step} />}
        {tab === "agent" &&
          (selected ? (
            <AgentCard agent={agentsBySlug[selected]} world={world} onSkill={onSkill} onAgent={onAgent} />
          ) : (
            <p className="empty">Select anyone in the building or in the staff list to see their card.</p>
          ))}
        {tab === "library" && <Library skill={skill} shelf={shelf} onSkill={onSkill} onAgent={onAgent} />}
        {tab === "org" && <Org onAgent={onAgent} />}
      </div>
    </aside>
  );
}
