"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Agent } from "@/lib/company";
import { DESKS, project, route, samePlace, type Place } from "@/lib/layout";
import type { AgentState } from "@/lib/world";
import { ChibiFigure, Overhead, statusText } from "./Chibi";

const SPEED = 300; // user units per second

export function AgentSprite({
  agent,
  state,
  place,
  emote,
  selected,
  dimmed,
  reducedMotion,
  onSelect,
}: {
  agent: Agent;
  state: AgentState;
  place: Place;
  emote?: string;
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

  const status = statusText(state);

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
      <ellipse className="halo" cx={0} cy={-30} rx={24} ry={38} fill="none" stroke="var(--andon)" strokeWidth={1.5} strokeDasharray="4 3" />
      {/* hit area */}
      <rect x={-18} y={-64} width={36} height={66} fill="transparent" />
      <ChibiFigure agent={agent} seated={seated} facing={facing} scale={0.95} />
      <Overhead state={state} top={-62} emote={emote} />
    </g>
  );
}
