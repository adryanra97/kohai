"use client";

import { company, SHELVES, type FloorId } from "@/lib/company";
import {
  BACK_DX,
  BACK_DY,
  BUILDING_W,
  BUILDING_X,
  DEPTH,
  DESKS,
  DOOR_X,
  FLOOR_NAMES,
  INDOOR,
  ROOF_H,
  SHAFT_X,
  SHAFT_Z,
  SPOTS,
  VIEW_H,
  VIEW_W,
  VIEW_X,
  floorTop,
  groundY,
  project,
  samePlace,
  type Place,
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
export function skyAt(clock: string): [string, string] {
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

/* ---------- 2.5D helpers ---------- */
type Pt = [number, number];
const pts = (p: Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A box standing on floor f: x/z is its front-left corner, w along x, d into the room, h up. */
function Box({
  f,
  x,
  z,
  w,
  d,
  h,
  lift = 0,
  top,
  front,
  side,
  opacity,
}: {
  f: FloorId;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  lift?: number;
  top: string;
  front: string;
  side: string;
  opacity?: number;
}) {
  const P = (px: number, pz: number, ph: number) => project(f, px, pz, ph + lift);
  return (
    <g opacity={opacity} aria-hidden="true">
      <polygon points={pts([P(x + w, z, 0), P(x + w, z + d, 0), P(x + w, z + d, h), P(x + w, z, h)])} fill={side} />
      <polygon points={pts([P(x, z, h), P(x + w, z, h), P(x + w, z + d, h), P(x, z + d, h)])} fill={top} />
      <polygon points={pts([P(x, z, 0), P(x + w, z, 0), P(x + w, z, h), P(x, z, h)])} fill={front} />
    </g>
  );
}

const WOOD = { top: "#b39072", front: "#8a6f55", side: "#6b5643" };
const STEEL = { top: "#5a6185", front: "#454c6c", side: "#363c58" };
const SHELF = { top: "#4a4060", front: "#3a3248", side: "#2c2638" };

function Desk({ place, lit }: { place: Place; lit: boolean }) {
  const { floor: f, x } = place;
  const z = place.z - 6;
  const [mx, my] = project(f, x + 30, z + 10, 34);
  return (
    <g aria-hidden="true">
      {/* chair: seat and back */}
      <Box f={f} x={x - 12} z={z + 2} w={12} d={10} h={10} top="#4b5378" front="#3a4160" side="#2c3249" />
      <Box f={f} x={x - 14} z={z + 2} w={3} d={10} h={24} top="#4b5378" front="#3a4160" side="#2c3249" />
      {/* desk */}
      <Box f={f} x={x + 8} z={z} w={50} d={16} h={20} {...WOOD} />
      {/* monitor */}
      <Box f={f} x={x + 26} z={z + 9} w={4} d={3} h={6} lift={20} {...STEEL} />
      <Box f={f} x={x + 18} z={z + 9} w={22} d={2} h={16} lift={26} {...STEEL} />
      <polygon
        points={pts([
          project(f, x + 20, z + 9, 28),
          project(f, x + 38, z + 9, 28),
          project(f, x + 38, z + 9, 40),
          project(f, x + 20, z + 9, 40),
        ])}
        fill={lit ? "var(--andon)" : "#272d45"}
      />
      {lit && <circle cx={mx} cy={my} r={26} fill="var(--andon)" opacity={0.13} />}
      {/* mug */}
      <Box f={f} x={x + 46} z={z + 4} w={5} d={4} h={6} lift={20} top="#fff" front="#ece6d8" side="#c9c2b8" />
    </g>
  );
}

function Plant({ f, x, z, s = 1 }: { f: FloorId; x: number; z: number; s?: number }) {
  const [px, py] = project(f, x, z);
  return (
    <g aria-hidden="true" transform={`translate(${px},${py}) scale(${s})`}>
      <path d="M-8,0 L-10,-15 L10,-15 L8,0 Z" fill="#a86a4a" />
      <path d="M10,-15 L13,-17 L11,-2 L8,0 Z" fill="#8a5538" />
      <ellipse cx={1.5} cy={-16} rx={11} ry={2.5} fill="#7a4a30" />
      <path d="M0,-15 C-14,-25 -12,-37 -2,-39 C-4,-29 0,-23 0,-15 Z" fill="#5f9a6b" />
      <path d="M0,-15 C12,-27 14,-35 4,-41 C6,-31 2,-23 0,-15 Z" fill="#76b07e" />
      <path d="M0,-15 C-2,-31 2,-41 0,-47 C6,-37 4,-25 0,-15 Z" fill="#4e8a5c" />
    </g>
  );
}

/** The empty room of one floor: back wall, left wall, floor, slab edge. */
function Room({ f, active }: { f: FloorId; active: boolean }) {
  const top = floorTop(f);
  const g = groundY(f);
  const L = BUILDING_X;
  const R = BUILDING_X + BUILDING_W;
  const wall = active ? "#2d3354" : "#252b47";
  return (
    <g aria-hidden="true">
      {/* back wall */}
      <polygon points={pts([[L + BACK_DX, top - BACK_DY - 10], [R + BACK_DX, top - BACK_DY - 10], [R + BACK_DX, g - BACK_DY], [L + BACK_DX, g - BACK_DY]])} fill={wall} />
      {/* skirting */}
      <polygon points={pts([[L + BACK_DX, g - BACK_DY - 5], [R + BACK_DX, g - BACK_DY - 5], [R + BACK_DX, g - BACK_DY], [L + BACK_DX, g - BACK_DY]])} fill="#1d2238" />
      {/* left wall */}
      <polygon points={pts([[L, top - 10], [L + BACK_DX, top - BACK_DY - 10], [L + BACK_DX, g - BACK_DY], [L, g]])} fill="#1f2440" />
      {/* floor */}
      <polygon points={pts([[L, g], [R, g], [R + BACK_DX, g - BACK_DY], [L + BACK_DX, g - BACK_DY]])} fill={active ? "#3b4264" : "#343a5a"} />
      {Array.from({ length: 12 }).map((_, i) => {
        const x = L + 60 + i * 60;
        return <path key={i} d={`M${x},${g} L${x + BACK_DX},${g - BACK_DY}`} stroke="#2c3250" strokeWidth={1} />;
      })}
      {active && <polygon points={pts([[L, g], [R, g], [R + BACK_DX, top - BACK_DY + 10], [L + BACK_DX, top - BACK_DY + 10]])} fill="var(--andon)" opacity={0.045} />}
      {/* ceiling lights on the back of the ceiling */}
      {[180, 340, 500, 640].map((lx) => (
        <g key={lx}>
          <rect x={lx + BACK_DX / 2 - 18} y={top + 12 - BACK_DY / 2} width={36} height={3} rx={1.5} fill={active ? "#f6d79a" : "#4a5172"} />
          {active && <path d={`M${lx - 2},${top + 15 - BACK_DY / 2} L${lx - 34},${g - 6} L${lx + 70},${g - 6} L${lx + 38},${top + 15 - BACK_DY / 2} Z`} fill="#f6d79a" opacity={0.045} />}
        </g>
      ))}
      {/* slab front edge */}
      <rect x={L} y={g} width={BUILDING_W} height={10} fill="#454c6c" />
      <rect x={L} y={g} width={BUILDING_W} height={2} fill="#5a6185" />
    </g>
  );
}

/** Things hung on the back wall of a floor use coordinates relative to its top-left. */
function OnBackWall({ f, children }: { f: FloorId; children: React.ReactNode }) {
  return <g transform={`translate(${BUILDING_X + BACK_DX},${floorTop(f) - BACK_DY + 10})`}>{children}</g>;
}

function FloorTag({ f }: { f: FloorId }) {
  const y = floorTop(f) + 34;
  const words = FLOOR_NAMES[f].split(" & ");
  return (
    <g aria-hidden="true">
      <text x={BUILDING_X - 14} y={y} textAnchor="end" fontSize={22} fontWeight={700} fill="var(--washi)">
        {f}
      </text>
      {words.map((w, i) => (
        <text key={w} x={BUILDING_X - 14} y={y + 20 + i * 15} textAnchor="end" fontSize={13} fill="var(--fog)">
          {i < words.length - 1 ? `${w} &` : w}
        </text>
      ))}
    </g>
  );
}

/* ---------- Floors ---------- */
function Executive({ approvedCount, stamp }: { approvedCount: number; stamp?: string }) {
  const f: FloorId = "6F";
  const g = groundY(f);
  const top = floorTop(f);
  const [sx, sy] = project(f, 640, 26, 70);
  return (
    <g aria-hidden="true">
      <OnBackWall f={f}>
        {/* framed company motto */}
        <rect x={40} y={22} width={46} height={30} rx={2} fill="#ece6d8" />
        <text x={63} y={42} textAnchor="middle" fontSize={13} fill="#3a3248">和</text>
        <text x={500} y={22} fontSize={12} fill="var(--washi)">承認室</text>
        <text x={540} y={22} fontSize={11} fill="var(--fog)">Approval room</text>
        {Array.from({ length: approvedCount }).map((_, i) => (
          <g key={i} transform={`translate(${520 + i * 22},42) rotate(-8)`}>
            <circle r={8} fill="#ece6d8" opacity={0.15} />
            <circle r={8} fill="none" stroke="var(--shu)" strokeWidth={1.6} />
            <text y={3} textAnchor="middle" fontSize={8} fill="var(--shu)">承</text>
          </g>
        ))}
      </OnBackWall>
      <Box f={f} x={100} z={30} w={40} d={10} h={64} {...SHELF} />
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((b) => (
          <Box key={`${r}${b}`} f={f} x={104 + b * 9} z={30} w={6} d={1} h={14} lift={6 + r * 20} top="#fff2" front={["#c9a46b", "#6f8fe0", "#e0906f", "#5fb3a8"][(b + r) % 4]} side="#0003" />
        )),
      )}
      <Plant f={f} x={440} z={12} s={0.95} />
      {/* approval room: tinted floor and a glass partition */}
      <polygon points={pts([project(f, 500, 0), project(f, BUILDING_X + BUILDING_W - 70, 0), project(f, BUILDING_X + BUILDING_W - 70, DEPTH), project(f, 500, DEPTH)])} fill="#3a2f4d" opacity={0.7} />
      <polygon points={pts([project(f, 500, 0), project(f, 500, DEPTH), [500 + DEPTH * 0.72, top + 10 - BACK_DY], [500, top + 10]])} fill="#9cc3e0" opacity={0.12} />
      <path d={`M500,${g} L500,${top + 10}`} stroke="#6f7591" strokeWidth={2} />
      <Box f={f} x={600} z={20} w={80} d={14} h={20} {...WOOD} />
      <Box f={f} x={616} z={26} w={16} d={6} h={3} lift={20} top="#f06a55" front="var(--shu)" side="#a83322" />
      <Box f={f} x={644} z={26} w={6} d={5} h={10} lift={20} top="#e4c38a" front="#c9a46b" side="#9c7f50" />
      {stamp && (
        <g key={stamp} transform={`translate(${sx},${sy})`}>
          <g className="stamp">
            <circle r={26} fill="var(--yoru-deep)" opacity={0.5} />
            <circle r={24} fill="none" stroke="var(--shu)" strokeWidth={3} />
            <text y={-2} textAnchor="middle" fontSize={16} fontWeight={700} fill="var(--shu)">承認</text>
            <text y={14} textAnchor="middle" fontSize={7} fill="var(--shu)">BOARD</text>
          </g>
        </g>
      )}
    </g>
  );
}

function Quality() {
  const f: FloorId = "5F";
  return (
    <g aria-hidden="true">
      <OnBackWall f={f}>
        <rect x={470} y={20} width={128} height={52} rx={3} fill="#e9e3d3" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={478 + (i % 3) * 40} y={26 + Math.floor(i / 3) * 22} width={32} height={16} rx={1} fill={i === 1 ? "var(--beni)" : i === 4 ? "var(--matcha)" : "#f3d27a"} />
        ))}
      </OnBackWall>
      <Box f={f} x={560} z={18} w={70} d={14} h={22} {...STEEL} />
      <Box f={f} x={572} z={24} w={10} d={8} h={14} lift={22} top="#c8e6f0" front="#9cc3e0" side="#7aa3c0" opacity={0.85} />
      <Box f={f} x={596} z={24} w={18} d={8} h={10} lift={22} top="#5a6185" front="#41486a" side="#363c58" />
      <Plant f={f} x={680} z={14} s={0.85} />
    </g>
  );
}

function DataFloor() {
  const f: FloorId = "4F";
  return (
    <g aria-hidden="true">
      <OnBackWall f={f}>
        <rect x={180} y={20} width={64} height={38} rx={2} fill="#1b2034" />
        <path d="M186,50 L200,40 L214,45 L228,31 L238,35" stroke="var(--team-data-ai)" strokeWidth={2} fill="none" />
      </OnBackWall>
      <Box f={f} x={680} z={22} w={26} d={18} h={70} top="#2b3150" front="#1b2034" side="#141828" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <polygon points={pts([project(f, 683, 22, 8 + i * 12), project(f, 703, 22, 8 + i * 12), project(f, 703, 22, 16 + i * 12), project(f, 683, 22, 16 + i * 12)])} fill="#2b3150" />
          <circle cx={project(f, 699, 22)[0]} cy={project(f, 699, 22, 12 + i * 12)[1]} r={1.5} fill={i % 2 ? "var(--matcha)" : "var(--andon)"} />
        </g>
      ))}
    </g>
  );
}

function Engineering() {
  const f: FloorId = "3F";
  return (
    <g aria-hidden="true">
      <OnBackWall f={f}>
        <rect x={40} y={18} width={70} height={44} rx={2} fill="#ece6d8" />
        <rect x={47} y={25} width={20} height={11} fill="none" stroke="#6f8fe0" strokeWidth={1.5} />
        <rect x={82} y={25} width={20} height={11} fill="none" stroke="#6f8fe0" strokeWidth={1.5} />
        <rect x={64} y={45} width={20} height={11} fill="none" stroke="#e0906f" strokeWidth={1.5} />
        <path d="M67,30 L82,30 M74,36 L74,45" stroke="#6b7090" strokeWidth={1} />
        {/* kanban */}
        <rect x={470} y={18} width={110} height={46} rx={2} fill="#1b2034" />
        {[0, 1, 2].map((c) =>
          [0, 1].map((r) => (
            <rect key={`${c}${r}`} x={476 + c * 36} y={24 + r * 18} width={28} height={12} rx={1} fill={["#6f8fe0", "#f3b54a", "#8db580"][c]} opacity={0.85} />
          )),
        )}
      </OnBackWall>
      <Plant f={f} x={690} z={14} s={0.85} />
    </g>
  );
}

function Analysis() {
  const f: FloorId = "2F";
  return (
    <g aria-hidden="true">
      <OnBackWall f={f}>
        {Array.from({ length: 12 }).map((_, i) => (
          <rect key={i} x={250 + (i % 6) * 18} y={18 + Math.floor(i / 6) * 18} width={14} height={14} rx={1} fill={["#f3d27a", "#e0906f", "#9fd0c7", "#f3d27a"][i % 4]} transform={`rotate(${(i % 3) - 1} ${257 + (i % 6) * 18} 25)`} />
        ))}
        <rect x={520} y={16} width={46} height={58} rx={2} fill="#ece6d8" />
        <rect x={526} y={22} width={34} height={6} fill="#c9c2b8" />
        <rect x={526} y={32} width={34} height={20} fill="none" stroke="#c9c2b8" />
        <rect x={526} y={56} width={15} height={6} rx={3} fill="var(--team-analysis-design)" />
      </OnBackWall>
      <Box f={f} x={600} z={16} w={60} d={20} h={16} top="#d9cbb6" front="#b8a88f" side="#988a74" />
      <Plant f={f} x={690} z={12} />
    </g>
  );
}

function Lobby({ onShelf }: { onShelf: (shelf: string) => void }) {
  const f: FloorId = "1F";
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
      <OnBackWall f={f}>
        <text x={110} y={34} textAnchor="middle" fontSize={20} fontWeight={700} fill="var(--washi)" aria-hidden="true">未来</text>
        <text x={110} y={50} textAnchor="middle" fontSize={10} fill="var(--fog)" aria-hidden="true">Mirai K.K.</text>
        <text x={230} y={16} fontSize={11} fill="var(--fog)" aria-hidden="true">Skill library</text>
      </OnBackWall>
      {/* reception */}
      <Box f={f} x={140} z={10} w={80} d={14} h={28} {...WOOD} />
      <text x={project(f, 180, 10)[0]} y={project(f, 180, 10, 10)[1]} textAnchor="middle" fontSize={11} fill="#ece6d8" aria-hidden="true">受付</text>
      {/* shelves against the back wall, one per shelf group */}
      {SHELVES.map((shelf, i) => {
        const x = 270 + i * 62;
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
            <Box f={f} x={x} z={30} w={50} d={12} h={74} {...SHELF} />
            {Array.from({ length: books }).map((_, b) => {
              const row = Math.floor(b / 3);
              const col = b % 3;
              return (
                <Box
                  key={b}
                  f={f}
                  x={x + 6 + col * 14}
                  z={30}
                  w={10}
                  d={1}
                  h={16}
                  lift={52 - row * 24}
                  top="#fff3"
                  front={teamColour[shelf.name]}
                  side="#0004"
                />
              );
            })}
          </g>
        );
      })}
      {/* revolving glass door at the front */}
      <polygon points={pts([project(f, DOOR_X - 16, 2), project(f, DOOR_X + 16, 2), project(f, DOOR_X + 16, 2, 62), project(f, DOOR_X - 16, 2, 62)])} fill="#9cc3e0" opacity={0.16} aria-hidden="true" />
      <polygon points={pts([project(f, DOOR_X - 16, 2), project(f, DOOR_X + 16, 2), project(f, DOOR_X + 16, 2, 62), project(f, DOOR_X - 16, 2, 62)])} fill="none" stroke="#6f7591" aria-hidden="true" />
      <Plant f={f} x={680} z={14} s={1.1} />
    </g>
  );
}

function Roof() {
  const f: FloorId = "RF";
  const g = groundY(f);
  const L = BUILDING_X;
  const R = BUILDING_X + BUILDING_W;
  const [sx, sy] = project(f, 360, 36, 46);
  return (
    <g aria-hidden="true">
      {/* deck */}
      <polygon points={pts([[L, g], [R, g], [R + BACK_DX, g - BACK_DY], [L + BACK_DX, g - BACK_DY]])} fill="#4a5172" />
      <rect x={L} y={g} width={BUILDING_W} height={10} fill="#454c6c" />
      {/* neon sign at the back */}
      <Box f={f} x={300} z={36} w={150} d={6} h={34} lift={24} top="#2b3150" front="#1b1e30" side="#141828" />
      <Box f={f} x={318} z={38} w={3} d={3} h={24} {...STEEL} />
      <Box f={f} x={428} z={38} w={3} d={3} h={24} {...STEEL} />
      <text x={sx + 15} y={sy + 2} textAnchor="middle" fontSize={22} fontWeight={700} fill="#f6c9d4" style={{ filter: "drop-shadow(0 0 4px #e57a96)" }}>
        未来 MIRAI
      </text>
      {/* water tank */}
      <Box f={f} x={112} z={26} w={44} d={14} h={14} {...STEEL} />
      <Box f={f} x={110} z={24} w={48} d={18} h={34} lift={14} top="#7a82a8" front="#5a6185" side="#454c6c" />
      {/* vending machine */}
      <Box f={f} x={560} z={28} w={30} d={14} h={52} top="#e06a62" front="#c8504a" side="#9c3a36" />
      <polygon points={pts([project(f, 564, 28, 26), project(f, 586, 28, 26), project(f, 586, 28, 46), project(f, 564, 28, 46)])} fill="#f0e6d8" opacity={0.85} />
      {[0, 1, 2].map((i) => (
        <polygon key={i} points={pts([project(f, 567 + i * 7, 28, 30), project(f, 571 + i * 7, 28, 30), project(f, 571 + i * 7, 28, 43), project(f, 567 + i * 7, 28, 43)])} fill={["#5fb3a8", "#f3b54a", "#7f9cf5"][i]} />
      ))}
      {/* bench */}
      <Box f={f} x={460} z={20} w={50} d={10} h={10} {...WOOD} />
      <Plant f={f} x={650} z={20} s={0.9} />
      <Plant f={f} x={230} z={22} s={0.8} />
      {/* railing along the front edge */}
      <path d={`M${L},${g - 22} L${R},${g - 22}`} stroke="#6f7591" strokeWidth={2} />
      {Array.from({ length: 38 }).map((_, i) => (
        <rect key={i} x={L + i * 20} y={g - 22} width={1.5} height={22} fill="#6f7591" />
      ))}
    </g>
  );
}

function Street() {
  const f: FloorId = "GF";
  const top = floorTop(f);
  const g = groundY(f);
  return (
    <g aria-hidden="true">
      {/* sidewalk with depth */}
      <polygon points={pts([[VIEW_X, g], [VIEW_W, g], [VIEW_W, top], [VIEW_X, top]])} fill="#3a4060" />
      {Array.from({ length: 20 }).map((_, i) => (
        <path key={i} d={`M${VIEW_X + i * 54},${g} L${VIEW_X + i * 54 + BACK_DX},${g - BACK_DY}`} stroke="#323855" />
      ))}
      <rect x={VIEW_X} y={g} width={VIEW_W - VIEW_X} height={8} fill="#5a6185" />
      <rect x={VIEW_X} y={g + 8} width={VIEW_W - VIEW_X} height={VIEW_H - g - 8} fill="#1d2133" />
      {Array.from({ length: 14 }).map((_, i) => (
        <rect key={i} x={VIEW_X + i * 80 + 20} y={g + 20} width={40} height={3} fill="#4b5378" />
      ))}
      {/* front steps */}
      <Box f={f} x={DOOR_X - 26} z={6} w={52} d={22} h={8} top="#5a6185" front="#454c6c" side="#363c58" />
      {/* bus shelter */}
      <Box f={f} x={SPOTS.busStop.x - 170} z={26} w={160} d={4} h={3} lift={60} top="#9cc3e0" front="#7aa3c0" side="#5a7f99" opacity={0.7} />
      <Box f={f} x={SPOTS.busStop.x - 170} z={26} w={3} d={3} h={60} {...STEEL} />
      <Box f={f} x={SPOTS.busStop.x - 13} z={26} w={3} d={3} h={60} {...STEEL} />
      <Box f={f} x={SPOTS.busStop.x - 150} z={24} w={120} d={6} h={10} {...WOOD} />
      {/* bus stop sign */}
      <Box f={f} x={SPOTS.busStop.x + 40} z={10} w={3} d={3} h={64} {...STEEL} />
      <circle cx={project(f, SPOTS.busStop.x + 42, 10)[0]} cy={project(f, SPOTS.busStop.x + 42, 10, 68)[1]} r={11} fill="#ece6d8" />
      <text x={project(f, SPOTS.busStop.x + 42, 10)[0]} y={project(f, SPOTS.busStop.x + 42, 10, 64)[1]} textAnchor="middle" fontSize={9} fill="var(--yoru)">バス</text>
      {/* street lamp */}
      <Box f={f} x={-20} z={10} w={3} d={3} h={78} {...STEEL} />
      <circle cx={project(f, -10, 10)[0] + 10} cy={project(f, -18, 10, 78)[1]} r={5} fill="#f6d79a" />
    </g>
  );
}

function Shaft({ activeFloors }: { activeFloors: Set<FloorId> }) {
  const floors: FloorId[] = ["RF", ...INDOOR];
  return (
    <g aria-hidden="true">
      {floors.map((f) => (
        <g key={f}>
          <Box f={f} x={SHAFT_X - 22} z={SHAFT_Z - 8} w={44} d={16} h={f === "RF" ? 74 : 98} top="#2b3150" front="#1b2034" side="#141828" opacity={0.92} />
          <circle cx={project(f, SHAFT_X + 16, SHAFT_Z - 8)[0]} cy={project(f, SHAFT_X, SHAFT_Z - 8, 70)[1]} r={2.5} fill={activeFloors.has(f) ? "var(--andon)" : "#3a4160"} />
          <path d={`M${project(f, SHAFT_X, SHAFT_Z - 8)[0]},${project(f, SHAFT_X, SHAFT_Z - 8)[1]} L${project(f, SHAFT_X, SHAFT_Z - 8, 62)[0]},${project(f, SHAFT_X, SHAFT_Z - 8, 62)[1]}`} stroke="#3a4160" />
        </g>
      ))}
    </g>
  );
}

function Exterior() {
  const L = BUILDING_X;
  const R = BUILDING_X + BUILDING_W;
  const top = ROOF_H - 10;
  const bottom = floorTop("GF");
  return (
    <g aria-hidden="true">
      {/* right side face of the building */}
      <polygon points={pts([[R, top], [R + BACK_DX, top - BACK_DY], [R + BACK_DX, bottom - BACK_DY], [R, bottom]])} fill="#2b3150" />
      {INDOOR.map((f) => {
        const t = floorTop(f);
        return (
          <polygon
            key={f}
            points={pts([[R + 6, t + 30], [R + BACK_DX - 6, t + 30 - BACK_DY + 8], [R + BACK_DX - 6, t + 80 - BACK_DY + 8], [R + 6, t + 80]])}
            fill="#9cc3e0"
            opacity={0.18}
          />
        );
      })}
      {/* left pillar */}
      <rect x={L - 8} y={top} width={8} height={bottom - top} fill="#3a4160" />
    </g>
  );
}

/* ---------- Scene ---------- */
export function Scene({
  world,
  places,
  emotes,
  selected,
  reducedMotion,
  onSelectAgent,
  onSelectShelf,
  onSelectFloor,
}: {
  world: World;
  places: Record<string, Place>;
  emotes: Record<string, string>;
  onSelectFloor: (f: FloorId) => void;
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
  // Draw people further back first.
  const people = [...company.agents].sort((a, b) => places[b.slug].z - places[a.slug].z);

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
      <g aria-hidden="true" opacity={0.35}>
        {[[-80, 300, 50], [-40, 380, 60], [860, 260, 60], [900, 360, 50]].map(([x, y, w], i) => (
          <g key={i}>
            <rect x={x} y={y} width={w} height={VIEW_H - y} fill="#10131f" />
            <polygon points={pts([[x + w, y], [x + w + 14, y - 8], [x + w + 14, VIEW_H], [x + w, VIEW_H]])} fill="#0b0d16" />
          </g>
        ))}
      </g>
      <g clipPath="url(#frame)">
        <Street />
        <Exterior />
        <Roof />
        {/* bottom floor first, so each floor's slab sits on top of the wall below */}
        {[...INDOOR].reverse().map((f) => (
          <Room key={f} f={f} active={active.has(f)} />
        ))}
        {INDOOR.map((f) => (
          <rect
            key={`hit-${f}`}
            x={BUILDING_X - 134}
            y={floorTop(f) - BACK_DY}
            width={BUILDING_W + 134 + BACK_DX}
            height={groundY(f) - floorTop(f) + BACK_DY}
            fill="transparent"
            style={{ cursor: "zoom-in" }}
            onClick={() => onSelectFloor(f)}
          >
            <title>{`Open ${f} ${FLOOR_NAMES[f]}`}</title>
          </rect>
        ))}
        <Executive approvedCount={approvedCount} stamp={world.stamp} />
        <Quality />
        <DataFloor />
        <Engineering />
        <Analysis />
        <Lobby onShelf={onSelectShelf} />
        {Object.entries(DESKS).map(([slug, d]) => {
          const s = world.agents[slug];
          const lit = s.status === "running" && samePlace(places[slug], d);
          return <Desk key={slug} place={d} lit={lit} />;
        })}
        <Shaft activeFloors={active} />
        <rect x={BUILDING_X - 134} y={ROOF_H - 10} width={116} height={floorTop("GF") - ROOF_H + 10} rx={4} fill="#1b2034" aria-hidden="true" />
        {INDOOR.map((f) => (
          <g
            key={f}
            role="button"
            tabIndex={0}
            aria-label={`Open ${f} ${FLOOR_NAMES[f]}`}
            style={{ cursor: "zoom-in" }}
            onClick={() => onSelectFloor(f)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectFloor(f);
              }
            }}
          >
            <rect x={BUILDING_X - 130} y={floorTop(f) + 6} width={108} height={70} fill="transparent" />
            <FloorTag f={f} />
          </g>
        ))}
        {people.map((a) => (
          <AgentSprite
            key={a.slug}
            agent={a}
            state={world.agents[a.slug]}
            place={places[a.slug]}
            emote={emotes[a.slug]}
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
