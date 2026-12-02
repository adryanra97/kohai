"use client";

import { company, SHELVES, type FloorId } from "@/lib/company";
import {
  BUILDING_W,
  BUILDING_X,
  DESKS,
  DOOR_X,
  FLOOR_H,
  FLOOR_NAMES,
  INDOOR,
  ROOF_H,
  SHAFT_X,
  SPOTS,
  VIEW_H,
  VIEW_W,
  VIEW_X,
  floorTop,
  groundY,
} from "@/lib/layout";
import type { World } from "@/lib/world";
import { AgentSprite } from "./AgentSprite";

/* ---------- Sky that follows the story clock ---------- */
type Stop = [number, string, string];
const SKY: Stop[] = [
  [8.9, "#24305a", "#d9a07c"],
  [10.5, "#3e6aa3", "#a9c9df"],
  [15.5, "#3a64a0", "#b9d0dc"],
  [17.6, "#3b3f78", "#e39a6f"],
  [18.4, "#161a2b", "#2b2f52"],
];
function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}
function skyAt(clock: string): [string, string] {
  const [h, m] = clock.split(":").map(Number);
  const t = h + m / 60;
  if (t <= SKY[0][0]) return [SKY[0][1], SKY[0][2]];
  for (let i = 1; i < SKY.length; i++) {
    if (t <= SKY[i][0]) {
      const k = (t - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]);
      return [mix(SKY[i - 1][1], SKY[i][1], k), mix(SKY[i - 1][2], SKY[i][2], k)];
    }
  }
  const last = SKY[SKY.length - 1];
  return [last[1], last[2]];
}

/* ---------- Furniture ---------- */
function Desk({ x, floor, lit }: { x: number; floor: FloorId; lit: boolean }) {
  const g = groundY(floor);
  return (
    <g aria-hidden="true">
      {/* chair */}
      <rect x={x - 12} y={g - 30} width={4} height={22} rx={2} fill="#3a4160" />
      <rect x={x - 10} y={g - 15} width={14} height={4} rx={2} fill="#3a4160" />
      <rect x={x - 4} y={g - 11} width={2.5} height={11} fill="#2c3249" />
      {/* desk */}
      <rect x={x + 8} y={g - 26} width={52} height={4} rx={1.5} fill="#8a6f55" />
      <rect x={x + 12} y={g - 22} width={3} height={22} fill="#6b5643" />
      <rect x={x + 53} y={g - 22} width={3} height={22} fill="#6b5643" />
      {/* monitor faces the chair */}
      <rect x={x + 28} y={g - 30} width={8} height={4} fill="#41486a" />
      <rect x={x + 22} y={g - 48} width={20} height={18} rx={2} fill="#41486a" />
      <rect x={x + 24} y={g - 46} width={16} height={14} rx={1} fill={lit ? "var(--andon)" : "#272d45"} />
      {lit && <circle cx={x + 32} cy={g - 39} r={22} fill="var(--andon)" opacity={0.12} />}
      {/* mug */}
      <rect x={x + 47} y={g - 32} width={6} height={6} rx={1.5} fill="#ece6d8" opacity={0.8} />
    </g>
  );
}

function Plant({ x, floor, s = 1 }: { x: number; floor: FloorId; s?: number }) {
  const g = groundY(floor);
  return (
    <g aria-hidden="true" transform={`translate(${x},${g}) scale(${s})`}>
      <path d="M-7,0 L-9,-14 L9,-14 L7,0 Z" fill="#a86a4a" />
      <path d="M0,-14 C-14,-24 -12,-36 -2,-38 C-4,-28 0,-22 0,-14 Z" fill="#5f9a6b" />
      <path d="M0,-14 C12,-26 14,-34 4,-40 C6,-30 2,-22 0,-14 Z" fill="#76b07e" />
      <path d="M0,-14 C-2,-30 2,-40 0,-46 C6,-36 4,-24 0,-14 Z" fill="#4e8a5c" />
    </g>
  );
}

function Wall({ floor, active }: { floor: FloorId; active: boolean }) {
  const y = floorTop(floor);
  return (
    <g aria-hidden="true">
      <rect x={BUILDING_X} y={y} width={BUILDING_W} height={FLOOR_H} fill={active ? "#2b3150" : "#222842"} />
      {active && <rect x={BUILDING_X} y={y} width={BUILDING_W} height={FLOOR_H} fill="var(--andon)" opacity={0.05} />}
      {/* ceiling lights */}
      {[180, 330, 480, 630].map((lx) => (
        <g key={lx}>
          <rect x={lx - 16} y={y + 4} width={32} height={3} rx={1.5} fill={active ? "#f6d79a" : "#454c6c"} />
          {active && <path d={`M${lx - 16},${y + 7} L${lx - 40},${y + 60} L${lx + 40},${y + 60} L${lx + 16},${y + 7} Z`} fill="#f6d79a" opacity={0.05} />}
        </g>
      ))}
      {/* floor slab */}
      <rect x={BUILDING_X} y={y + FLOOR_H - 8} width={BUILDING_W} height={8} fill="#3a4160" />
      <rect x={BUILDING_X} y={y + FLOOR_H - 8} width={BUILDING_W} height={1.5} fill="#4b5378" />
    </g>
  );
}

function FloorTag({ floor }: { floor: FloorId }) {
  const y = floorTop(floor) + 26;
  const words = FLOOR_NAMES[floor].split(" & ");
  return (
    <g aria-hidden="true">
      <text x={BUILDING_X - 14} y={y} textAnchor="end" fontSize={22} fontWeight={700} fill="var(--washi)">
        {floor}
      </text>
      {words.map((w, i) => (
        <text key={w} x={BUILDING_X - 14} y={y + 20 + i * 15} textAnchor="end" fontSize={13} fill="var(--fog)">
          {i < words.length - 1 ? `${w} &` : w}
        </text>
      ))}
    </g>
  );
}

/* ---------- Floor-specific decoration ---------- */
function Executive({ approvedCount, stamp }: { approvedCount: number; stamp?: string }) {
  const top = floorTop("6F");
  const g = groundY("6F");
  return (
    <g aria-hidden="true">
      {/* bookshelf behind CEO */}
      <rect x={110} y={top + 30} width={40} height={58} rx={2} fill="#3a3248" />
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <rect x={112} y={top + 48 + r * 18} width={36} height={2} fill="#5a4c66" />
          {[0, 1, 2, 3, 4].map((b) => (
            <rect key={b} x={114 + b * 7} y={top + 36 + r * 18} width={5} height={12} fill={["#c9a46b", "#6f8fe0", "#e0906f", "#5fb3a8", "#9b7fd0"][(b + r) % 5]} />
          ))}
        </g>
      ))}
      <Plant x={450} floor="6F" s={0.9} />
      {/* approval room */}
      <rect x={520} y={top + 10} width={210} height={FLOOR_H - 18} fill="#2a2440" />
      <rect x={520} y={top + 10} width={3} height={FLOOR_H - 18} fill="#4b5378" />
      <text x={536} y={top + 30} fontSize={11} fill="var(--washi)">承認室</text>
      <text x={576} y={top + 30} fontSize={10} fill="var(--fog)">Approval room</text>
      {/* board of approved seals */}
      {Array.from({ length: approvedCount }).map((_, i) => (
        <g key={i} transform={`translate(${690 - i * 18},${top + 26}) rotate(-8)`}>
          <circle r={7} fill="none" stroke="var(--shu)" strokeWidth={1.5} />
          <text y={3} textAnchor="middle" fontSize={7} fill="var(--shu)">承</text>
        </g>
      ))}
      {/* table and stamp pad */}
      <rect x={620} y={g - 24} width={70} height={4} rx={1.5} fill="#8a6f55" />
      <rect x={626} y={g - 20} width={3} height={20} fill="#6b5643" />
      <rect x={681} y={g - 20} width={3} height={20} fill="#6b5643" />
      <rect x={640} y={g - 30} width={16} height={6} rx={1} fill="var(--shu)" opacity={0.8} />
      <rect x={662} y={g - 34} width={6} height={10} rx={2} fill="#c9a46b" />
      {stamp && (
        <g key={stamp} transform={`translate(660,${top + 56})`}>
          <g className="stamp">
            <circle r={24} fill="var(--yoru-deep)" opacity={0.4} />
            <circle r={22} fill="none" stroke="var(--shu)" strokeWidth={3} />
            <text y={-2} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--shu)">承認</text>
            <text y={13} textAnchor="middle" fontSize={7} fill="var(--shu)">BOARD</text>
          </g>
        </g>
      )}
    </g>
  );
}

function Quality() {
  const top = floorTop("5F");
  return (
    <g aria-hidden="true">
      {/* bug board */}
      <rect x={540} y={top + 26} width={120} height={50} rx={3} fill="#e9e3d3" opacity={0.9} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={548 + (i % 3) * 38} y={top + 32 + Math.floor(i / 3) * 22} width={30} height={16} rx={1} fill={i === 1 ? "var(--beni)" : i === 4 ? "var(--matcha)" : "#f3d27a"} />
      ))}
      <Plant x={700} floor="5F" s={0.8} />
    </g>
  );
}

function DataFloor() {
  const top = floorTop("4F");
  const g = groundY("4F");
  return (
    <g aria-hidden="true">
      {/* chart on the wall */}
      <rect x={232} y={top + 28} width={56} height={34} rx={2} fill="#1b2034" />
      <path d={`M238,${top + 54} L250,${top + 46} L262,${top + 50} L274,${top + 38} L284,${top + 42}`} stroke="var(--team-data-ai)" strokeWidth={2} fill="none" />
      {/* server rack */}
      <rect x={700} y={g - 62} width={26} height={62} rx={2} fill="#1b2034" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={703} y={g - 58 + i * 12} width={20} height={8} rx={1} fill="#2b3150" />
          <circle cx={719} cy={g - 54 + i * 12} r={1.4} fill={i % 2 ? "var(--matcha)" : "var(--andon)"} />
        </g>
      ))}
    </g>
  );
}

function Engineering() {
  const top = floorTop("3F");
  return (
    <g aria-hidden="true">
      {/* whiteboard by the Tech Lead */}
      <rect x={100} y={top + 28} width={64} height={40} rx={2} fill="#ece6d8" />
      <rect x={106} y={top + 34} width={18} height={10} fill="none" stroke="#6f8fe0" strokeWidth={1.5} />
      <rect x={138} y={top + 34} width={18} height={10} fill="none" stroke="#6f8fe0" strokeWidth={1.5} />
      <rect x={122} y={top + 52} width={18} height={10} fill="none" stroke="#e0906f" strokeWidth={1.5} />
      <path d={`M124,${top + 39} L138,${top + 39} M131,${top + 44} L131,${top + 52}`} stroke="#6b7090" strokeWidth={1} />
      <Plant x={712} floor="3F" s={0.8} />
    </g>
  );
}

function Analysis() {
  const top = floorTop("2F");
  return (
    <g aria-hidden="true">
      {/* sticky-note wall */}
      {Array.from({ length: 12 }).map((_, i) => (
        <rect key={i} x={300 + (i % 6) * 17} y={top + 28 + Math.floor(i / 6) * 17} width={13} height={13} rx={1} fill={["#f3d27a", "#e0906f", "#9fd0c7", "#f3d27a"][i % 4]} transform={`rotate(${(i % 3) - 1} ${306 + (i % 6) * 17} ${top + 34})`} />
      ))}
      {/* pinned wireframe */}
      <rect x={560} y={top + 26} width={44} height={56} rx={2} fill="#ece6d8" />
      <rect x={566} y={top + 32} width={32} height={6} fill="#c9c2b8" />
      <rect x={566} y={top + 42} width={32} height={18} fill="none" stroke="#c9c2b8" />
      <rect x={566} y={top + 64} width={14} height={6} rx={3} fill="var(--team-analysis-design)" />
      <Plant x={680} floor="2F" />
    </g>
  );
}

function Lobby({ onShelf }: { onShelf: (shelf: string) => void }) {
  const top = floorTop("1F");
  const g = groundY("1F");
  const teamColour: Record<string, string> = {
    Everyone: "#c9c2b8",
    Executive: "var(--team-executive)",
    "Analysis & Design": "var(--team-analysis-design)",
    Engineering: "var(--team-engineering)",
    "Data & AI": "var(--team-data-ai)",
    Quality: "var(--team-quality)",
  };
  return (
    <g>
      {/* glass door */}
      <g aria-hidden="true">
        <rect x={DOOR_X - 16} y={g - 62} width={32} height={62} fill="#9cc3e0" opacity={0.2} />
        <rect x={DOOR_X - 16} y={g - 62} width={32} height={62} fill="none" stroke="#6f7591" />
        <path d={`M${DOOR_X},${g - 62} L${DOOR_X},${g}`} stroke="#6f7591" />
      </g>
      {/* reception */}
      <g aria-hidden="true">
        <rect x={170} y={g - 30} width={70} height={30} rx={3} fill="#8a6f55" />
        <rect x={170} y={g - 30} width={70} height={4} rx={2} fill="#a6896c" />
        <text x={205} y={g - 12} textAnchor="middle" fontSize={11} fill="#ece6d8">受付</text>
        <text x={205} y={top + 30} textAnchor="middle" fontSize={16} fontWeight={700} fill="var(--washi)" opacity={0.9}>未来</text>
        <text x={205} y={top + 44} textAnchor="middle" fontSize={9} fill="var(--fog)">Mirai K.K.</text>
      </g>
      {/* skill library: one shelf per shelf group, clickable */}
      <text x={300} y={top + 24} fontSize={10} fill="var(--fog)" aria-hidden="true">Skill library</text>
      {SHELVES.map((shelf, i) => {
        const x = 300 + i * 56;
        const books = shelf.skills.length;
        return (
          <g
            key={shelf.name}
            role="button"
            tabIndex={0}
            aria-label={`${shelf.name} shelf, ${books} skills`}
            style={{ cursor: "pointer" }}
            onClick={() => onShelf(shelf.name)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onShelf(shelf.name);
              }
            }}
          >
            <title>{`${shelf.name}: ${books} skills`}</title>
            <rect x={x} y={top + 30} width={48} height={g - top - 30} rx={2} fill="#3a3248" />
            {[0, 1, 2].map((r) => (
              <rect key={r} x={x + 2} y={top + 48 + r * 18} width={44} height={2} fill="#5a4c66" />
            ))}
            {Array.from({ length: books }).map((_, b) => {
              const row = Math.floor(b / 3);
              const col = b % 3;
              return (
                <rect
                  key={b}
                  x={x + 5 + col * 13 + (row % 2) * 3}
                  y={top + 35 + row * 18}
                  width={9}
                  height={13}
                  rx={1}
                  fill={teamColour[shelf.name]}
                  opacity={0.95 - b * 0.06}
                />
              );
            })}
          </g>
        );
      })}
      <Plant x={712} floor="1F" s={1.1} />
    </g>
  );
}

function Roof() {
  const g = groundY("RF");
  return (
    <g aria-hidden="true">
      {/* roof deck */}
      <rect x={BUILDING_X - 6} y={ROOF_H - 8} width={BUILDING_W + 12} height={8} fill="#3a4160" />
      {/* railing */}
      <path d={`M${BUILDING_X},${g - 22} L${BUILDING_X + BUILDING_W},${g - 22}`} stroke="#4b5378" strokeWidth={2} />
      {Array.from({ length: 39 }).map((_, i) => (
        <rect key={i} x={BUILDING_X + i * 20} y={g - 22} width={1.5} height={22} fill="#4b5378" />
      ))}
      {/* water tank */}
      <rect x={130} y={g - 60} width={46} height={40} rx={6} fill="#5a6185" />
      <rect x={136} y={g - 20} width={4} height={20} fill="#4b5378" />
      <rect x={166} y={g - 20} width={4} height={20} fill="#4b5378" />
      {/* neon sign */}
      <rect x={330} y={g - 66} width={150} height={34} rx={4} fill="#1b1e30" />
      <text x={405} y={g - 42} textAnchor="middle" fontSize={20} fontWeight={700} fill="#f6c9d4" style={{ filter: "drop-shadow(0 0 4px #e57a96)" }}>
        未来 MIRAI
      </text>
      <rect x={350} y={g - 32} width={3} height={32} fill="#4b5378" />
      <rect x={457} y={g - 32} width={3} height={32} fill="#4b5378" />
      {/* vending machine */}
      <rect x={580} y={g - 50} width={30} height={50} rx={3} fill="#c8504a" />
      <rect x={584} y={g - 45} width={22} height={20} rx={1} fill="#f0e6d8" opacity={0.85} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={586 + i * 7} y={g - 42} width={4} height={14} rx={1} fill={["#5fb3a8", "#f3b54a", "#7f9cf5"][i]} />
      ))}
      <Plant x={660} floor="RF" s={0.9} />
      <Plant x={250} floor="RF" s={0.75} />
    </g>
  );
}

function Street() {
  const top = floorTop("GF");
  const g = groundY("GF");
  return (
    <g aria-hidden="true">
      <rect x={VIEW_X} y={top} width={VIEW_W - VIEW_X} height={VIEW_H - top} fill="#2a2f45" />
      <rect x={VIEW_X} y={g} width={VIEW_W - VIEW_X} height={4} fill="#4b5378" />
      <rect x={VIEW_X} y={g + 4} width={VIEW_W - VIEW_X} height={VIEW_H - g - 4} fill="#1d2133" />
      {Array.from({ length: 13 }).map((_, i) => (
        <rect key={i} x={VIEW_X + i * 80 + 20} y={g + 12} width={40} height={3} fill="#4b5378" />
      ))}
      {/* front steps */}
      <rect x={DOOR_X - 24} y={top} width={48} height={g - top} fill="#343a55" />
      {/* bus stop */}
      <rect x={SPOTS.busStop.x + 118} y={g - 64} width={3} height={64} fill="#8a90a6" />
      <circle cx={SPOTS.busStop.x + 119.5} cy={g - 66} r={10} fill="#ece6d8" />
      <text x={SPOTS.busStop.x + 119.5} y={g - 62.5} textAnchor="middle" fontSize={9} fill="var(--yoru)">バス</text>
      <rect x={SPOTS.busStop.x - 170} y={g - 6} width={280} height={3} rx={1.5} fill="#4b5378" opacity={0.6} />
      {/* street lamp */}
      <rect x={40} y={g - 70} width={3} height={70} fill="#6f7591" />
      <path d={`M41,${g - 70} q10,-6 20,0`} stroke="#6f7591" strokeWidth={3} fill="none" />
      <circle cx={61} cy={g - 66} r={4} fill="#f6d79a" />
    </g>
  );
}

function Shaft({ activeFloors }: { activeFloors: Set<FloorId> }) {
  const top = groundY("RF") - 58;
  const bottom = floorTop("1F") + FLOOR_H - 8;
  return (
    <g aria-hidden="true">
      <rect x={SHAFT_X - 24} y={top} width={48} height={bottom - top} fill="#1b2034" />
      <rect x={SHAFT_X - 24} y={top} width={2} height={bottom - top} fill="#3a4160" />
      <rect x={SHAFT_X + 22} y={top} width={2} height={bottom - top} fill="#3a4160" />
      <rect x={SHAFT_X - 1} y={top} width={2} height={bottom - top} fill="#2b3150" />
      {(["RF", ...INDOOR] as FloorId[]).map((f) => (
        <g key={f}>
          <rect x={SHAFT_X - 20} y={groundY(f) - 1} width={40} height={2} fill="#3a4160" />
          <circle cx={SHAFT_X + 16} cy={groundY(f) - 52} r={2.5} fill={activeFloors.has(f) ? "var(--andon)" : "#3a4160"} />
        </g>
      ))}
    </g>
  );
}

export function Scene({
  world,
  selected,
  reducedMotion,
  onSelectAgent,
  onSelectShelf,
}: {
  world: World;
  selected: string | null;
  reducedMotion: boolean;
  onSelectAgent: (slug: string) => void;
  onSelectShelf: (shelf: string) => void;
}) {
  const [skyTop, skyBottom] = skyAt(world.clock);
  const active = new Set<FloorId>();
  for (const [slug, s] of Object.entries(world.agents)) {
    if (s.status === "running" && DESKS[slug]) active.add(s.at.floor);
  }
  const approvedCount = Object.values(world.approvals).filter((a) => a.status === "approved").length;
  const focus = new Set(world.focus);

  return (
    <svg
      className="scene"
      viewBox={`${VIEW_X} 0 ${VIEW_W - VIEW_X} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label="Cutaway of the Mirai K.K. office building. Select a person to see their role card, or a shelf in the lobby to open the skill library."
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="1" stopColor={skyBottom} />
        </linearGradient>
        <clipPath id="frame">
          <rect x={VIEW_X} y={0} width={VIEW_W - VIEW_X} height={VIEW_H} />
        </clipPath>
      </defs>
      <rect x={VIEW_X} y={0} width={VIEW_W - VIEW_X} height={VIEW_H} fill="url(#sky)" />
      {/* distant skyline */}
      <g aria-hidden="true" opacity={0.35}>
        {[[-70, 280, 50], [-30, 360, 60], [0, 300, 60], [50, 220, 40], [840, 260, 60], [790, 340, 50], [20, 420, 70], [830, 470, 70]].map(([x, y, w], i) => (
          <rect key={i} x={x} y={y} width={w} height={VIEW_H - y} fill="#10131f" />
        ))}
      </g>
      <Street />
      <g clipPath="url(#frame)">
        <Roof />
        {INDOOR.map((f) => (
          <Wall key={f} floor={f} active={active.has(f)} />
        ))}
        {/* outer walls */}
        <rect x={BUILDING_X - 6} y={ROOF_H} width={6} height={floorTop("GF") - ROOF_H} fill="#3a4160" aria-hidden="true" />
        <rect x={BUILDING_X + BUILDING_W} y={ROOF_H} width={6} height={floorTop("GF") - ROOF_H} fill="#3a4160" aria-hidden="true" />
        <Executive approvedCount={approvedCount} stamp={world.stamp} />
        <Quality />
        <DataFloor />
        <Engineering />
        <Analysis />
        <Lobby onShelf={onSelectShelf} />
        <Shaft activeFloors={active} />
        <rect x={BUILDING_X - 124} y={ROOF_H} width={110} height={floorTop("GF") - ROOF_H} rx={4} fill="#1b2034" aria-hidden="true" />
        {INDOOR.map((f) => (
          <FloorTag key={f} floor={f} />
        ))}
        {Object.entries(DESKS).map(([slug, d]) => {
          const s = world.agents[slug];
          const lit = s.status === "running" && s.at.floor === d.floor && s.at.x === d.x;
          return <Desk key={slug} x={d.x} floor={d.floor} lit={lit} />;
        })}
        {company.agents.map((a) => (
          <AgentSprite
            key={a.slug}
            agent={a}
            state={world.agents[a.slug]}
            selected={selected === a.slug}
            dimmed={focus.size > 0 && !focus.has(a.slug) && selected !== a.slug}
            reducedMotion={reducedMotion}
            onSelect={onSelectAgent}
          />
        ))}
      </g>
    </svg>
  );
}
