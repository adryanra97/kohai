"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Agent } from "@/lib/company";
import { DESKS, project, route, samePlace, type Place } from "@/lib/layout";
import type { AgentState } from "@/lib/world";

const SKIN = ["#f1c9a5", "#d9a77f", "#b98260", "#8d5a3f", "#f5d7bd"];
const HAIR = ["#2b2230", "#4a3328", "#1c1f2e", "#7a4b2e", "#3a3550", "#c9c2b8"];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Hair shapes, drawn around a head centred at (0, -40) with radius 10. */
const HAIRSTYLES = [
  // short crop
  "M-10.5,-41 C-11,-53 11,-54 10.5,-41 C8,-46 -7,-47 -10.5,-41 Z",
  // bob
  "M-11.5,-34 C-14,-55 14,-55 11.5,-34 L9,-34 C9,-44 -9,-44 -9,-34 Z",
  // side part
  "M-10.5,-40 C-12,-55 12,-54 10.8,-42 C6,-49 -2,-44 -10.5,-40 Z",
  // bun
  "M-10.5,-41 C-11,-53 11,-54 10.5,-41 C8,-46 -7,-47 -10.5,-41 Z M-4,-53 a5,5 0 1,0 8,0 a5,5 0 1,0 -8,0",
  // long
  "M-11.5,-26 C-15,-56 15,-56 11.5,-26 L8.5,-26 C9,-44 -9,-44 -8.5,-26 Z",
];

const SPEED = 300; // user units per second

export function AgentSprite({
  agent,
  state,
  place,
  selected,
  dimmed,
  reducedMotion,
  onSelect,
}: {
  agent: Agent;
  state: AgentState;
  place: Place;
  selected: boolean;
  dimmed: boolean;
  reducedMotion: boolean;
  onSelect: (slug: string) => void;
}) {
  const ref = useRef<SVGGElement>(null);
  const pos = useRef<Place>(place);
  const queued = useRef<Place | null>(null);
  const moving = useRef(false);
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);

  const h = hash(agent.slug);
  const skin = SKIN[h % SKIN.length];
  const hair = HAIR[(h >> 3) % HAIR.length];
  const style = HAIRSTYLES[(h >> 5) % HAIRSTYLES.length];
  const uniform = `var(--team-${agent.team})`;

  const home = DESKS[agent.slug];
  const atDesk = !!home && samePlace(place, home) && !walking;
  const seated = atDesk && state.status === "running";

  const xy = (p: Place) => project(p.floor, p.x, p.z);

  // Place the sprite on first render without animating.
  useLayoutEffect(() => {
    const el = ref.current;
    const [x, y] = xy(place);
    if (el) el.style.transform = `translate(${x}px, ${y}px)`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Walk to each new place in turn. A new target that arrives mid-walk waits
  // in a one-slot queue, so characters never jump.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const walk = (to: Place) => {
      const from = pos.current;
      if (samePlace(from, to)) return;
      pos.current = to;
      const [ex, ey] = xy(to);
      const end = `translate(${ex}px, ${ey}px)`;
      const pts = route(from, to);
      const dx = pts[pts.length - 1].x - pts[pts.length - 2].x;
      if (Math.abs(dx) > 1) setFacing(dx > 0 ? 1 : -1);
      if (reducedMotion) {
        el.style.transform = end;
        return;
      }
      const lens = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
      const total = lens.reduce((x, y) => x + y, 0) || 1;
      let acc = 0;
      const frames = pts.map((p, i) => {
        if (i > 0) acc += lens[i - 1];
        return { transform: `translate(${p.x}px, ${p.y}px)`, offset: acc / total };
      });
      const duration = Math.min(4200, Math.max(450, (total / SPEED) * 1000));
      moving.current = true;
      setWalking(true);
      const anim = el.animate(frames, { duration, easing: "linear", fill: "forwards" });
      anim.onfinish = () => {
        el.style.transform = end;
        anim.cancel();
        moving.current = false;
        const next = queued.current;
        queued.current = null;
        if (next && !samePlace(next, pos.current)) walk(next);
        else {
          setWalking(false);
          if (home && samePlace(to, home)) setFacing(1);
        }
      };
    };
    if (moving.current) queued.current = place;
    else walk(place);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.floor, place.x, place.z, reducedMotion]);

  const status =
    state.status === "running"
      ? `working on ${state.task ?? "a task"}`
      : state.status === "pending_approval"
        ? "waiting for hire approval"
        : state.status === "absent"
          ? "not hired yet"
          : "idle";

  const bubble = state.say;
  const badge = !bubble && state.status === "running" ? state.task : undefined;
  const bubbleW = bubble ? bubble.length * 6.1 + 18 : 0;

  return (
    <g
      ref={ref}
      className={`agent${walking ? " walking" : ""}${selected ? " selected" : ""}${dimmed ? " dimmed" : ""}`}
      role="button"
      tabIndex={state.status === "absent" ? -1 : 0}
      aria-label={`${agent.name}, ${status}`}
      onClick={() => onSelect(agent.slug)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(agent.slug);
        }
      }}
    >
      <title>{`${agent.name}: ${status}`}</title>
      <ellipse className="halo" cx={0} cy={-29} rx={24} ry={37} fill="none" stroke="var(--andon)" strokeWidth={1.5} strokeDasharray="4 3" />
      {/* hit area */}
      <rect x={-18} y={-64} width={36} height={66} fill="transparent" />
      <ellipse cx={seated ? 4 : 0} cy={0} rx={11} ry={2.5} fill="#000" opacity={0.25} />
      <g transform={`scale(${facing * 1.12},1.12)`}>
        {seated ? (
          <g>
            {/* thighs forward, shins down */}
            <path d="M-3,-14 L10,-14 L10,0" stroke="#2a2e42" strokeWidth={5} fill="none" strokeLinejoin="round" />
            <rect x={-8} y={-32} width={16} height={19} rx={5} fill={uniform} />
          </g>
        ) : (
          <g>
            <g className="legs">
              <rect className="leg-a" x={-5.5} y={-15} width={4.5} height={15} rx={2} fill="#2a2e42" style={{ transformBox: "fill-box", transformOrigin: "top center" }} />
              <rect className="leg-b" x={1} y={-15} width={4.5} height={15} rx={2} fill="#2a2e42" style={{ transformBox: "fill-box", transformOrigin: "top center" }} />
            </g>
            <rect x={-8} y={-31} width={16} height={18} rx={5} fill={uniform} />
          </g>
        )}
        {/* lanyard and ID card */}
        <path d={`M-3,${seated ? -32 : -31} L0,${seated ? -24 : -23} L3,${seated ? -32 : -31}`} stroke="#ece6d8" strokeWidth={1} fill="none" opacity={0.7} />
        <rect x={-2} y={seated ? -24 : -23} width={4} height={5} rx={1} fill="#ece6d8" />
        <circle cx={0} cy={seated ? -41 : -40} r={10} fill={skin} />
        <path d={style} fill={hair} transform={seated ? "translate(0,-1)" : undefined} />
        <circle cx={4} cy={seated ? -40 : -39} r={1.2} fill="#1b1b24" />
      </g>

      {state.status === "pending_approval" && (
        <g aria-hidden="true">
          <circle cx={0} cy={-68} r={7} fill="var(--ai)" />
          <text x={0} y={-64.5} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--yoru)">?</text>
        </g>
      )}
      {badge && (
        <g aria-hidden="true">
          <rect x={-22} y={-77} width={44} height={16} rx={8} fill="var(--andon)" />
          <text x={0} y={-65.5} textAnchor="middle" fontSize={10} fill="var(--yoru)" fontFamily="var(--font-code)">
            {badge}
          </text>
        </g>
      )}
      {bubble && (
        <g aria-hidden="true">
          <rect x={-bubbleW / 2} y={-86} width={bubbleW} height={22} rx={11} fill="var(--washi)" />
          <path d="M-4,-64.5 L0,-59 L4,-64.5 Z" fill="var(--washi)" />
          <text x={0} y={-71} textAnchor="middle" fontSize={11} fill="var(--yoru)">
            {bubble}
          </text>
        </g>
      )}
    </g>
  );
}
