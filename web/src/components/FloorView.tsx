"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { company, SHELVES, type Agent, type FloorId } from "@/lib/company";
import {
  APPROVAL,
  DESK_D,
  DESK_W,
  ENTRANCE,
  GD,
  GW,
  ISO_DESKS,
  LIFT,
  TH,
  TW,
  WALL_H,
  cellFor,
  iso,
  seatOf,
  type Cell,
} from "@/lib/iso";
import { FLOOR_NAMES, type Place } from "@/lib/layout";
import type { AgentState, World } from "@/lib/world";
import { ChibiFigure, Overhead, hash, statusText } from "./Chibi";

type Pt = [number, number];
const pts = (p: Pt[]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/* ---------- Drawing helpers ---------- */
type Faces = { top: string; left: string; right: string };
const WOOD: Faces = { top: "#c9a27c", left: "#9c7a5a", right: "#83654a" };
const PALE: Faces = { top: "#ece6d8", left: "#cfc6b4", right: "#b5ab98" };
const GREY: Faces = { top: "#6b7290", left: "#4b5274", right: "#3c4260" };
const DARK: Faces = { top: "#3a4160", left: "#272d45", right: "#1f2438" };

function IsoBox({
  gx,
  gy,
  w,
  d,
  h,
  lift = 0,
  c,
  opacity,
}: {
  gx: number;
  gy: number;
  w: number;
  d: number;
  h: number;
  lift?: number;
  c: Faces;
  opacity?: number;
}) {
  const t = h + lift;
  return (
    <g opacity={opacity} aria-hidden="true" stroke="#2a2238" strokeOpacity={0.45} strokeWidth={0.9} strokeLinejoin="round">
      <polygon points={pts([iso(gx, gy + d, lift), iso(gx + w, gy + d, lift), iso(gx + w, gy + d, t), iso(gx, gy + d, t)])} fill={c.left} />
      <polygon points={pts([iso(gx + w, gy, lift), iso(gx + w, gy + d, lift), iso(gx + w, gy + d, t), iso(gx + w, gy, t)])} fill={c.right} />
      <polygon points={pts([iso(gx, gy, t), iso(gx + w, gy, t), iso(gx + w, gy + d, t), iso(gx, gy + d, t)])} fill={c.top} />
    </g>
  );
}

/** A flat panel on the back-right wall (gy = 0). */
function OnWallA({ gx, w, h, height, fill, children }: { gx: number; w: number; h: number; height: number; fill: string; children?: ReactNode }) {
  return (
    <g aria-hidden="true">
      <polygon points={pts([iso(gx, 0, h), iso(gx + w, 0, h), iso(gx + w, 0, h + height), iso(gx, 0, h + height)])} fill={fill} />
      {children}
    </g>
  );
}

/** A flat panel on the back-left wall (gx = 0). */
function OnWallB({ gy, w, h, height, fill }: { gy: number; w: number; h: number; height: number; fill: string }) {
  return <polygon aria-hidden="true" points={pts([iso(0, gy, h), iso(0, gy + w, h), iso(0, gy + w, h + height), iso(0, gy, h + height)])} fill={fill} />;
}

function Plant({ gx, gy, s = 1 }: { gx: number; gy: number; s?: number }) {
  const [x, y] = iso(gx, gy);
  return (
    <g aria-hidden="true" transform={`translate(${x},${y}) scale(${1.5 * s})`}>
      <ellipse cx={0} cy={0} rx={10} ry={4} fill="#000" opacity={0.2} />
      <path d="M-8,0 L-10,-15 L10,-15 L8,0 Z" fill="#c98a62" />
      <path d="M0,-15 C-14,-25 -12,-37 -2,-39 C-4,-29 0,-23 0,-15 Z" fill="#5f9a6b" />
      <path d="M0,-15 C12,-27 14,-35 4,-41 C6,-31 2,-23 0,-15 Z" fill="#76b07e" />
      <path d="M0,-15 C-2,-31 2,-41 0,-47 C6,-37 4,-25 0,-15 Z" fill="#4e8a5c" />
    </g>
  );
}


/** Two small things on each desk, chosen by owner so every desk looks lived in. */
function DeskProps({ slug, gx, gy, H }: { slug: string; gx: number; gy: number; H: number }) {
  const h = hash(slug);
  const props = [
    // stack of papers
    <g key="papers">
      <IsoBox gx={gx + 0.2} gy={gy + 0.15} w={0.45} d={0.4} h={3} lift={H} c={PALE} />
      <IsoBox gx={gx + 0.22} gy={gy + 0.17} w={0.43} d={0.38} h={3} lift={H + 3} c={{ top: "#fffaf0", left: "#e4ddd0", right: "#cfc6b4" }} />
    </g>,
    // cactus in a pot
    <g key="cactus">
      <IsoBox gx={gx + 0.25} gy={gy + 0.2} w={0.22} d={0.22} h={7} lift={H} c={{ top: "#d98a62", left: "#c4734f", right: "#a45f44" }} />
      <IsoBox gx={gx + 0.29} gy={gy + 0.24} w={0.14} d={0.14} h={12} lift={H + 7} c={{ top: "#8fc98a", left: "#6fae6a", right: "#5a9455" }} />
    </g>,
    // tiny figurine
    <g key="figure">
      <IsoBox gx={gx + 0.3} gy={gy + 0.2} w={0.16} d={0.16} h={7} lift={H} c={{ top: "#f3b54a", left: "#d9952e", right: "#b87a22" }} />
      <circle cx={iso(gx + 0.38, gy + 0.28, H + 11)[0]} cy={iso(gx + 0.38, gy + 0.28, H + 11)[1]} r={4} fill="#f6d2b4" stroke="#2a2238" strokeWidth={0.8} />
    </g>,
    // sticky notes on the monitor
    <g key="sticky">
      <polygon points={pts([iso(gx + 1.03, gy + 0.62, H + 21), iso(gx + 1.03, gy + 0.8, H + 21), iso(gx + 1.03, gy + 0.8, H + 27), iso(gx + 1.03, gy + 0.62, H + 27)])} fill="#f3d27a" />
      <polygon points={pts([iso(gx + 1.03, gy + 0.3, H + 8), iso(gx + 1.03, gy + 0.46, H + 8), iso(gx + 1.03, gy + 0.46, H + 14), iso(gx + 1.03, gy + 0.3, H + 14)])} fill="#e57a96" />
    </g>,
  ];
  return (
    <>
      {props[h % props.length]}
      {props[(h >>> 4) % props.length] !== props[h % props.length] && props[(h >>> 4) % props.length]}
    </>
  );
}

/** Draw flat things (clocks, posters) on a back wall using ordinary 2D coordinates. */
function WallPaint({ wall, at, h, children }: { wall: "A" | "B"; at: number; h: number; children: ReactNode }) {
  const [x, y] = wall === "A" ? iso(at, 0, h) : iso(0, at, h);
  const slope = wall === "A" ? 0.5 : -0.5;
  return (
    <g aria-hidden="true" transform={`matrix(1,${slope},0,1,${x},${y})`}>
      {children}
    </g>
  );
}

function WallClock({ clock }: { clock: string }) {
  const [hh, mm] = clock.split(":").map(Number);
  const minA = (mm / 60) * 360;
  const hourA = ((hh % 12) / 12) * 360 + mm / 2;
  return (
    <WallPaint wall="A" at={2.9} h={112}>
      <circle r={15} fill="#fffaf0" stroke="#2a2238" strokeWidth={2} />
      {[0, 90, 180, 270].map((a) => (
        <rect key={a} x={-0.8} y={-13} width={1.6} height={3} fill="#2a2238" transform={`rotate(${a})`} />
      ))}
      <rect x={-1.2} y={-8} width={2.4} height={9} rx={1.2} fill="#2a2238" transform={`rotate(${hourA})`} />
      <rect x={-0.8} y={-12} width={1.6} height={13} rx={0.8} fill="var(--shu)" transform={`rotate(${minA})`} />
      <circle r={1.6} fill="#2a2238" />
    </WallPaint>
  );
}

const POSTERS: Partial<Record<FloorId, { text: string; colour: string }>> = {
  "6F": { text: "がんばろう", colour: "#f3b54a" },
  "5F": { text: "品質第一", colour: "#9b7fd0" },
  "4F": { text: "データ", colour: "#5fb3a8" },
  "3F": { text: "一歩ずつ", colour: "#6f8fe0" },
  "2F": { text: "なぜ？", colour: "#e0906f" },
};

function Poster({ f }: { f: FloorId }) {
  const p = POSTERS[f];
  if (!p) return null;
  return (
    <WallPaint wall="B" at={3.9} h={142}>
      <rect x={-22} y={0} width={44} height={56} rx={2} fill="#fffaf0" stroke="#2a2238" strokeWidth={1.5} />
      <rect x={-18} y={4} width={36} height={32} fill={p.colour} />
      <circle cx={6} cy={14} r={6} fill="#fffaf0" opacity={0.85} />
      <path d="M-18,36 L-6,22 L2,30 L10,20 L18,36 Z" fill="#2a2238" opacity={0.35} />
      <text x={0} y={49} textAnchor="middle" fontSize={8} fill="#2a2238">
        {p.text}
      </text>
    </WallPaint>
  );
}

/** Mochi, the office cat. Wanders the front of whichever floor you look at. */
function OfficeCat({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<SVGGElement>(null);
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [meow, setMeow] = useState(false);
  const at = useRef<Cell>({ gx: 11.5, gy: 7.8 });

  useLayoutEffect(() => {
    const [x, y] = iso(at.current.gx, at.current.gy);
    if (ref.current) ref.current.style.transform = `translate(${x}px, ${y}px)`;
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    let timer = 0;
    let anim: Animation | null = null;
    const hop = () => {
      const el = ref.current;
      if (!el) return;
      const to = { gx: 1.5 + Math.random() * 11, gy: GD - 0.6 - Math.random() * 1.6 };
      const [ax, ay] = iso(at.current.gx, at.current.gy);
      const [bx, by] = iso(to.gx, to.gy);
      setFacing(bx > ax ? 1 : -1);
      setWalking(true);
      const dist = Math.hypot(bx - ax, by - ay);
      anim = el.animate(
        [{ transform: `translate(${ax}px, ${ay}px)` }, { transform: `translate(${bx}px, ${by}px)` }],
        { duration: Math.max(600, dist * 14), easing: "ease-in-out", fill: "forwards" },
      );
      anim.onfinish = () => {
        el.style.transform = `translate(${bx}px, ${by}px)`;
        anim?.cancel();
        at.current = to;
        setWalking(false);
        if (Math.random() < 0.35) {
          setMeow(true);
          window.setTimeout(() => setMeow(false), 1600);
        }
        timer = window.setTimeout(hop, 2500 + Math.random() * 4000);
      };
    };
    timer = window.setTimeout(hop, 1500);
    return () => {
      window.clearTimeout(timer);
      anim?.cancel();
    };
  }, [reducedMotion]);

  return (
    <g ref={ref} className={`cat${walking ? " walking" : ""}`}>
      <title>Mochi, the office cat</title>
      <g transform={`scale(${facing * 1.6},1.6)`}>
        <ellipse cx={0} cy={0} rx={10} ry={2.5} fill="#000" opacity={0.2} />
        <g className="catbody" stroke="#2a2238" strokeWidth={1} strokeLinejoin="round">
          <path className="tail" d="M-9,-8 C-16,-10 -17,-20 -12,-24" fill="none" stroke="#2a2238" strokeWidth={3.4} strokeLinecap="round" />
          <path className="tail" d="M-9,-8 C-16,-10 -17,-20 -12,-24" fill="none" stroke="#fffaf0" strokeWidth={1.8} strokeLinecap="round" />
          <rect x={-7} y={-5} width={3} height={5} rx={1.5} fill="#fffaf0" />
          <rect x={4} y={-5} width={3} height={5} rx={1.5} fill="#fffaf0" />
          <ellipse cx={0} cy={-8} rx={10} ry={6} fill="#fffaf0" />
          <path d="M-6,-13 C-3,-11 -1,-12 0,-14 C-3,-14 -5,-14 -6,-13 Z" fill="#9a8f84" stroke="none" />
          <path d="M5,-19 L6,-25 L9,-20 Z M11,-20 L14,-25 L14.5,-19 Z" fill="#fffaf0" />
          <circle cx={10} cy={-15} r={6} fill="#fffaf0" />
          <path d="M7,-20 C9,-21 11,-20 12,-18 C10,-19 8,-19 7,-20 Z" fill="#e09a5a" stroke="none" />
          <circle cx={9} cy={-15.5} r={0.9} fill="#2a2238" stroke="none" />
          <circle cx={13} cy={-15.5} r={0.9} fill="#2a2238" stroke="none" />
          <path d="M10.5,-13 L11,-12.4 L11.5,-13" fill="none" strokeWidth={0.7} />
        </g>
      </g>
      {meow && (
        <g transform="translate(18,-46)">
          <g className="emote">
            <rect x={-14} y={-9} width={28} height={16} rx={8} fill="#fffaf0" stroke="#2a2238" strokeWidth={1} />
            <text y={3} textAnchor="middle" fontSize={9} fill="#2a2238">nya</text>
          </g>
        </g>
      )}
    </g>
  );
}

type Item = { depth: number; key: string; el: ReactNode };
const item = (key: string, depth: number, el: ReactNode): Item => ({ key, depth, el });

function deskItems(slug: string, lit: boolean): Item[] {
  const d = ISO_DESKS[slug];
  const s = seatOf(slug);
  const [gx, gy] = [d.gx, d.gy];
  const H = 30;
  const screen = lit ? "var(--andon)" : "#2b3150";
  const [mx, my] = iso(gx + 1.5, gy + 0.55, H + 22);
  return [
    item(`${slug}-desk`, gx + gy + 1.5, (
      <g>
        <IsoBox gx={gx} gy={gy} w={DESK_W} d={DESK_D} h={4} lift={H - 4} c={WOOD} />
        <IsoBox gx={gx + 0.05} gy={gy + 0.05} w={0.5} d={DESK_D - 0.1} h={H - 4} c={WOOD} />
        <IsoBox gx={gx + DESK_W - 0.25} gy={gy + 0.1} w={0.18} d={0.18} h={H - 4} c={WOOD} />
        <IsoBox gx={gx + DESK_W - 0.25} gy={gy + DESK_D - 0.28} w={0.18} d={0.18} h={H - 4} c={WOOD} />
        {/* keyboard */}
        <IsoBox gx={gx + 1.35} gy={gy + 0.3} w={0.3} d={0.5} h={1.5} lift={H} c={PALE} />
        {/* monitor, screen facing the seat */}
        <IsoBox gx={gx + 0.9} gy={gy + 0.2} w={0.12} d={0.7} h={26} lift={H + 4} c={DARK} />
        <polygon points={pts([iso(gx + 1.02, gy + 0.26, H + 7), iso(gx + 1.02, gy + 0.84, H + 7), iso(gx + 1.02, gy + 0.84, H + 27), iso(gx + 1.02, gy + 0.26, H + 27)])} fill={screen} />
        <IsoBox gx={gx + 0.85} gy={gy + 0.45} w={0.25} d={0.25} h={4} lift={H} c={DARK} />
        {lit && <circle cx={mx} cy={my} r={34} fill="var(--andon)" opacity={0.14} />}
        {/* mug */}
        <IsoBox gx={gx + 0.25} gy={gy + 0.7} w={0.15} d={0.15} h={8} lift={H} c={PALE} />
        <DeskProps slug={slug} gx={gx} gy={gy} H={H} />
      </g>
    )),
    item(`${slug}-chair`, s.gx + s.gy - 0.2, (
      <g>
        <IsoBox gx={s.gx - 0.3} gy={s.gy - 0.3} w={0.6} d={0.6} h={4} lift={16} c={GREY} />
        <IsoBox gx={s.gx + 0.22} gy={s.gy - 0.3} w={0.12} d={0.6} h={26} lift={18} c={GREY} />
        <IsoBox gx={s.gx - 0.05} gy={s.gy - 0.05} w={0.1} d={0.1} h={16} c={DARK} />
      </g>
    )),
  ];
}

/* ---------- Per-floor furniture ---------- */
function floorItems(f: FloorId, world: World, onShelf: (s: string) => void): Item[] {
  const out: Item[] = [];
  switch (f) {
    case "6F": {
      out.push(item("bookcase", 6, (
        <g>
          <IsoBox gx={5} gy={0.05} w={2.2} d={0.6} h={90} c={{ top: "#5a4c66", left: "#3a3248", right: "#2c2638" }} />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4].map((b) => (
              <IsoBox key={`${r}${b}`} gx={5.15 + b * 0.4} gy={0.6} w={0.28} d={0.04} h={18} lift={10 + r * 26} c={{ top: "#fff3", left: ["#c9a46b", "#6f8fe0", "#e0906f", "#5fb3a8", "#9b7fd0"][(b + r) % 5], right: "#0003" }} />
            )),
          )}
        </g>
      )));
      // Approval room: tinted floor, glass partition, table with the stamp pad.
      out.push(item("approval-floor", 0.1, (
        <g>
          <polygon points={pts([iso(8.5, 0), iso(GW, 0), iso(GW, GD), iso(8.5, GD)])} fill="#6e4a5c" opacity={0.35} />
          <polygon points={pts([iso(8.5, 0, 0), iso(8.5, GD - 1.6, 0), iso(8.5, GD - 1.6, 96), iso(8.5, 0, 96)])} fill="#9cc3e0" opacity={0.18} />
          <path d={`M${iso(8.5, GD - 1.6)[0]},${iso(8.5, GD - 1.6)[1]} L${iso(8.5, GD - 1.6, 96)[0]},${iso(8.5, GD - 1.6, 96)[1]}`} stroke="#ece6d8" strokeWidth={2} opacity={0.5} />
        </g>
      )));
      out.push(item("approval-table", 10.4 + 4.6, (
        <g>
          <IsoBox gx={9.8} gy={3.8} w={2.6} d={1.6} h={4} lift={26} c={WOOD} />
          <IsoBox gx={10.9} gy={4.4} w={0.4} d={0.4} h={26} c={WOOD} />
          <IsoBox gx={10.2} gy={4.2} w={0.5} d={0.35} h={3} lift={30} c={{ top: "#f06a55", left: "var(--shu)", right: "#a83322" }} />
          <IsoBox gx={11.1} gy={4.3} w={0.18} d={0.18} h={12} lift={30} c={{ top: "#e4c38a", left: "#c9a46b", right: "#9c7f50" }} />
        </g>
      )));
      out.push(item("sofa", 12 + 1.5, (
        <g>
          <IsoBox gx={12.2} gy={1} w={1.2} d={3} h={16} c={{ top: "#7a6a9a", left: "#5e5080", right: "#4a3f66" }} />
          <IsoBox gx={13.1} gy={1} w={0.4} d={3} h={34} c={{ top: "#7a6a9a", left: "#5e5080", right: "#4a3f66" }} />
        </g>
      )));
      out.push(item("plant6", 0.6 + 4.4, <Plant gx={0.6} gy={4.4} />));
      break;
    }
    case "5F": {
      out.push(item("bench", 8 + 2.6, (
        <g>
          <IsoBox gx={8} gy={2} w={3.2} d={1.2} h={30} c={GREY} />
          <IsoBox gx={8.3} gy={2.3} w={0.3} d={0.3} h={18} lift={30} c={{ top: "#c8e6f0", left: "#9cc3e0", right: "#7aa3c0" }} opacity={0.9} />
          <IsoBox gx={9.2} gy={2.2} w={0.9} d={0.7} h={14} lift={30} c={DARK} />
          <IsoBox gx={10.4} gy={2.4} w={0.4} d={0.4} h={10} lift={30} c={{ top: "#f3d27a", left: "#d4b05a", right: "#b5933f" }} />
        </g>
      )));
      out.push(item("plant5", 12.8 + 0.8, <Plant gx={12.8} gy={0.8} />));
      out.push(item("cooler", 0.6 + 4.6, <IsoBox gx={0.2} gy={4.2} w={0.7} d={0.7} h={56} c={{ top: "#c8e6f0", left: "#ece6d8", right: "#cfc6b4" }} />));
      break;
    }
    case "4F": {
      out.push(item("rack", 12 + 0.9, (
        <g>
          <IsoBox gx={11.4} gy={0.1} w={1.2} d={1} h={96} c={{ top: "#2b3150", left: "#1b2034", right: "#141828" }} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={iso(12.0, 1.1, 14 + i * 13)[0]} cy={iso(12.0, 1.1, 14 + i * 13)[1]} r={2} fill={i % 2 ? "var(--matcha)" : "var(--andon)"} />
          ))}
        </g>
      )));
      out.push(item("rack2", 12.8 + 0.9, <IsoBox gx={12.7} gy={0.1} w={1.2} d={1} h={96} c={{ top: "#2b3150", left: "#1b2034", right: "#141828" }} />));
      out.push(item("plant4", 12.6 + 4.2, <Plant gx={12.6} gy={4.2} />));
      break;
    }
    case "3F": {
      out.push(item("board", 12.7 + 4.4, (
        <g>
          <IsoBox gx={12.6} gy={3.4} w={0.1} d={0.1} h={70} c={GREY} />
          <IsoBox gx={12.6} gy={5.4} w={0.1} d={0.1} h={70} c={GREY} />
          <polygon points={pts([iso(12.65, 3.3, 40), iso(12.65, 5.6, 40), iso(12.65, 5.6, 92), iso(12.65, 3.3, 92)])} fill="#ece6d8" />
          <path d={`M${iso(12.65, 3.7, 80)[0]},${iso(12.65, 3.7, 80)[1]} L${iso(12.65, 4.5, 74)[0]},${iso(12.65, 4.5, 74)[1]} L${iso(12.65, 5.2, 82)[0]},${iso(12.65, 5.2, 82)[1]}`} stroke="var(--shu)" strokeWidth={2} fill="none" />
          <path d={`M${iso(12.65, 3.8, 60)[0]},${iso(12.65, 3.8, 60)[1]} L${iso(12.65, 5.1, 60)[0]},${iso(12.65, 5.1, 60)[1]}`} stroke="#6f8fe0" strokeWidth={2} />
        </g>
      )));
      out.push(item("vending", 0.6 + 4.6, (
        <g>
          <IsoBox gx={0.1} gy={4} w={0.9} d={1.1} h={80} c={{ top: "#e06a62", left: "#c8504a", right: "#9c3a36" }} />
          <polygon points={pts([iso(0.15, 5.1, 36), iso(0.95, 5.1, 36), iso(0.95, 5.1, 72), iso(0.15, 5.1, 72)])} fill="#f0e6d8" opacity={0.9} />
          {[0, 1, 2].map((i) => (
            <polygon key={i} points={pts([iso(0.25 + i * 0.24, 5.1, 42), iso(0.4 + i * 0.24, 5.1, 42), iso(0.4 + i * 0.24, 5.1, 66), iso(0.25 + i * 0.24, 5.1, 66)])} fill={["#5fb3a8", "#f3b54a", "#7f9cf5"][i]} />
          ))}
        </g>
      )));
      out.push(item("plant3", 12.8 + 1.4, <Plant gx={12.8} gy={1.4} />));
      break;
    }
    case "2F": {
      out.push(item("meeting", 9.5 + 3.3, (
        <g>
          <IsoBox gx={8.4} gy={2.4} w={2.6} d={1.8} h={4} lift={24} c={PALE} />
          <IsoBox gx={9.5} gy={3.1} w={0.4} d={0.4} h={24} c={GREY} />
          {[[8.6, 4.5], [9.6, 4.5], [11.3, 2.8], [11.3, 3.6]].map(([x, y], i) => (
            <IsoBox key={i} gx={x} gy={y} w={0.5} d={0.5} h={16} c={{ top: "#e0906f", left: "#c47555", right: "#a45f44" }} />
          ))}
        </g>
      )));
      out.push(item("plant2", 12.8 + 0.8, <Plant gx={12.8} gy={0.8} />));
      break;
    }
    case "1F": {
      out.push(item("reception", 3.5 + 4.5, (
        <g>
          <IsoBox gx={2} gy={3.6} w={3.2} d={1} h={40} c={WOOD} />
          <IsoBox gx={2} gy={3.6} w={3.2} d={1} h={4} lift={40} c={PALE} />
        </g>
      )));
      SHELVES.forEach((sh, i) => {
        const gx = 4.4 + i * 1.45;
        const colour: Record<string, string> = {
          Everyone: "#c9c2b8",
          Executive: "var(--team-executive)",
          "Analysis & Design": "var(--team-analysis-design)",
          Engineering: "var(--team-engineering)",
          "Data & AI": "var(--team-data-ai)",
          Quality: "var(--team-quality)",
        };
        out.push(item(`shelf-${i}`, gx + 0.6, (
          <g
            role="button"
            tabIndex={0}
            aria-label={`${sh.name} shelf, ${sh.skills.length} skills`}
            style={{ cursor: "pointer" }}
            onClick={() => onShelf(sh.name)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onShelf(sh.name);
              }
            }}
          >
            <title>{`${sh.name}: ${sh.skills.length} skills`}</title>
            <IsoBox gx={gx} gy={0.05} w={1.25} d={0.6} h={100} c={{ top: "#5a4c66", left: "#3a3248", right: "#2c2638" }} />
            {sh.skills.map((_, b) => (
              <IsoBox key={b} gx={gx + 0.12 + (b % 3) * 0.38} gy={0.62} w={0.26} d={0.04} h={22} lift={70 - Math.floor(b / 3) * 32} c={{ top: "#fff3", left: colour[sh.name], right: "#0004" }} />
            ))}
          </g>
        )));
      });
      out.push(item("sofa1", 10.5 + 4.8, (
        <g>
          <IsoBox gx={9} gy={4} w={3} d={1.1} h={16} c={{ top: "#5fb3a8", left: "#4a968c", right: "#3a7a72" }} />
          <IsoBox gx={9} gy={4} w={3} d={0.35} h={32} c={{ top: "#5fb3a8", left: "#4a968c", right: "#3a7a72" }} />
        </g>
      )));
      out.push(item("plant1", 13 + 2, <Plant gx={13} gy={2} s={1.2} />));
      break;
    }
  }
  return out;
}

/* ---------- Characters ---------- */
const SCALE = 1.55;
const SPEED = 3.2; // tiles per second
const AISLE = GD - 1.5;

function screenOf(c: Cell): Pt {
  return iso(c.gx, c.gy);
}

function IsoAgent({
  agent,
  state,
  cell,
  from,
  seated,
  emote,
  selected,
  dimmed,
  reducedMotion,
  onSelect,
}: {
  agent: Agent;
  state: AgentState;
  cell: Cell | null;
  from: Cell;
  seated: boolean;
  emote?: string;
  selected: boolean;
  dimmed: boolean;
  reducedMotion: boolean;
  onSelect: (slug: string) => void;
}) {
  const ref = useRef<SVGGElement>(null);
  const pos = useRef<Cell | null>(cell);
  const queued = useRef<Cell | null | undefined>(undefined);
  const moving = useRef(false);
  const [visible, setVisible] = useState(cell !== null);
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(-1);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && cell) {
      const [x, y] = screenOf(cell);
      el.style.transform = `translate(${x}px, ${y}px)`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const go = (target: Cell | null) => {
      const start = pos.current ?? from;
      const end = target ?? from;
      pos.current = target;
      if (!target && !visible) return;
      setVisible(true);
      const path: Cell[] = [start];
      if (Math.abs(start.gx - end.gx) > 0.05 || Math.abs(start.gy - end.gy) > 0.05) {
        path.push({ gx: start.gx, gy: Math.max(start.gy, AISLE) }, { gx: end.gx, gy: Math.max(start.gy, AISLE) }, end);
      }
      const screen = path.map(screenOf);
      const [ex, ey] = screenOf(end);
      const finalTransform = `translate(${ex}px, ${ey}px)`;
      const done = () => {
        el.style.transform = finalTransform;
        moving.current = false;
        if (!target) setVisible(false);
        const next = queued.current;
        queued.current = undefined;
        if (next !== undefined) go(next);
        else {
          setWalking(false);
          setFacing(-1);
        }
      };
      const dx = screen[screen.length - 1][0] - screen[0][0];
      if (Math.abs(dx) > 2) setFacing(dx > 0 ? 1 : -1);
      if (reducedMotion || screen.length < 2) {
        done();
        return;
      }
      const lens = screen.slice(1).map((p, i) => Math.hypot(p[0] - screen[i][0], p[1] - screen[i][1]));
      const total = lens.reduce((a, b) => a + b, 0);
      if (total < 1) {
        done();
        return;
      }
      let acc = 0;
      const frames = screen.map((p, i) => {
        if (i > 0) acc += lens[i - 1];
        return { transform: `translate(${p[0]}px, ${p[1]}px)`, offset: acc / total };
      });
      const tiles = total / (TW / 2);
      moving.current = true;
      setWalking(true);
      const anim = el.animate(frames, { duration: Math.min(5000, Math.max(400, (tiles / SPEED) * 1000)), easing: "linear", fill: "forwards" });
      anim.onfinish = () => {
        anim.cancel();
        done();
      };
    };
    const same = (a: Cell | null, b: Cell | null) => (a === null || b === null ? a === b : a.gx === b.gx && a.gy === b.gy);
    if (moving.current) queued.current = cell;
    else if (!same(pos.current, cell)) go(cell);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cell?.gx, cell?.gy, cell === null, reducedMotion]);

  const status = statusText(state);
  return (
    <g
      ref={ref}
      className={`agent${walking ? " walking" : ""}${selected ? " selected" : ""}${dimmed ? " dimmed" : ""}`}
      style={{ visibility: visible ? "visible" : "hidden" }}
      role="button"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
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
      <ellipse className="halo" cx={0} cy={-48} rx={36} ry={58} fill="none" stroke="var(--andon)" strokeWidth={2} strokeDasharray="5 4" />
      <rect x={-28} y={-100} width={56} height={104} fill="transparent" />
      <g transform={seated ? "translate(0,-14)" : undefined}>
        <ChibiFigure agent={agent} seated={seated && !walking} facing={facing} scale={SCALE} />
        <Overhead state={state} top={-100} size={1.35} emote={emote} />
      </g>
    </g>
  );
}

/* ---------- The floor ---------- */
export function FloorView({
  floor,
  world,
  places,
  emotes,
  sky,
  selected,
  reducedMotion,
  onSelectAgent,
  onSelectShelf,
}: {
  floor: FloorId;
  world: World;
  places: Record<string, Place>;
  emotes: Record<string, string>;
  sky: [string, string];
  selected: string | null;
  reducedMotion: boolean;
  onSelectAgent: (slug: string) => void;
  onSelectShelf: (shelf: string) => void;
}) {
  const active = Object.entries(world.agents).some(([slug, s]) => s.status === "running" && places[slug].floor === floor);
  const focus = new Set(world.focus);

  const items: Item[] = [...floorItems(floor, world, onSelectShelf)];
  const prevFloor = useRef<Record<string, FloorId>>({});

  for (const a of company.agents) {
    if (ISO_DESKS[a.slug] && company.agents.find((x) => x.slug === a.slug)?.floor === floor) {
      const s = world.agents[a.slug];
      const lit = s.status === "running" && places[a.slug].floor === floor && cellFor(places[a.slug], floor)?.gx === seatOf(a.slug).gx;
      items.push(...deskItems(a.slug, lit));
    }
  }
  for (const a of company.agents) {
    const place = places[a.slug];
    const cell = cellFor(place, floor);
    const s = world.agents[a.slug];
    const came = prevFloor.current[a.slug];
    const from = floor === "1F" && came === "GF" ? ENTRANCE : LIFT;
    const atSeat = !!cell && ISO_DESKS[a.slug] && a.floor === floor && cell.gx === seatOf(a.slug).gx && cell.gy === seatOf(a.slug).gy;
    const depth = cell ? cell.gx + cell.gy + 0.05 : LIFT.gx + LIFT.gy;
    items.push(
      item(`agent-${a.slug}`, depth, (
        <IsoAgent
          agent={a}
          state={s}
          cell={cell}
          from={from}
          seated={!!atSeat && s.status === "running"}
          emote={emotes[a.slug]}
          selected={selected === a.slug}
          dimmed={focus.size > 0 && !focus.has(a.slug) && selected !== a.slug}
          reducedMotion={reducedMotion}
          onSelect={onSelectAgent}
        />
      )),
    );
  }
  useEffect(() => {
    for (const a of company.agents) prevFloor.current[a.slug] = places[a.slug].floor;
  });

  items.push(item("cat", GD + 6, <OfficeCat reducedMotion={reducedMotion} />));
  items.sort((a, b) => a.depth - b.depth);

  const [x0] = iso(0, GD);
  const [x1] = iso(GW, 0);
  const [, yTop] = iso(0, 0, WALL_H);
  const [, yBottom] = iso(GW, GD);
  const pad = 30;
  const vb = `${x0 - pad} ${yTop - pad} ${x1 - x0 + pad * 2} ${yBottom - yTop + pad * 2 + 20}`;
  const approvedCount = Object.values(world.approvals).filter((a) => a.status === "approved").length;
  const [sx, sy] = iso(APPROVAL.gx - 0.6, APPROVAL.gy - 2.2, 70);

  return (
    <svg className="scene" viewBox={vb} role="group" aria-label={`${floor} ${FLOOR_NAMES[floor]}, isometric view. Select a person to see their role card.`}>
      <defs>
        <linearGradient id="isosky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
        <pattern id="planks" width={TW / 2} height={TH / 2} patternUnits="userSpaceOnUse">
          <rect width={TW / 2} height={TH / 2} fill="#a8774f" />
          <path d={`M0,${TH / 2} L${TW / 2},0`} stroke="#94653f" strokeWidth={1.2} />
        </pattern>
      </defs>

      {/* walls */}
      <polygon points={pts([iso(0, 0), iso(GW, 0), iso(GW, 0, WALL_H), iso(0, 0, WALL_H)])} fill="#e4ddd0" />
      <polygon points={pts([iso(0, 0), iso(0, GD), iso(0, GD, WALL_H), iso(0, 0, WALL_H)])} fill="#d2c9b8" />
      {/* windows on the right wall, showing the sky */}
      {[1, 4.5, 8, 11.5].map((gx) => (
        <g key={gx} aria-hidden="true">
          <polygon points={pts([iso(gx, 0, 64), iso(gx + 2.4, 0, 64), iso(gx + 2.4, 0, 132), iso(gx, 0, 132)])} fill="url(#isosky)" />
          <polygon points={pts([iso(gx, 0, 64), iso(gx + 2.4, 0, 64), iso(gx + 2.4, 0, 132), iso(gx, 0, 132)])} fill="none" stroke="#b5ab98" strokeWidth={3} />
          <path d={`M${iso(gx + 1.2, 0, 64)[0]},${iso(gx + 1.2, 0, 64)[1]} L${iso(gx + 1.2, 0, 132)[0]},${iso(gx + 1.2, 0, 132)[1]}`} stroke="#b5ab98" strokeWidth={2} />
        </g>
      ))}
      {/* skirting */}
      <polygon points={pts([iso(0, 0), iso(GW, 0), iso(GW, 0, 8), iso(0, 0, 8)])} fill="#9c8f78" />
      <polygon points={pts([iso(0, 0), iso(0, GD), iso(0, GD, 8), iso(0, 0, 8)])} fill="#8a7e68" />

      {/* lift door on the left wall */}
      <OnWallB gy={0.7} w={1.4} h={0} height={92} fill="#8a90a6" />
      <OnWallB gy={0.78} w={0.6} h={4} height={84} fill="#b5bbcf" />
      <OnWallB gy={1.42} w={0.6} h={4} height={84} fill="#a3a9be" />
      <text x={iso(0, 1.4, 104)[0]} y={iso(0, 1.4, 104)[1]} textAnchor="middle" fontSize={12} fontWeight={700} fill="#3a4160" aria-hidden="true">
        {floor}
      </text>
      {floor === "1F" && (
        <>
          <OnWallB gy={6.9} w={1.6} h={0} height={96} fill="#9cc3e0" />
          <OnWallB gy={7.0} w={1.4} h={4} height={88} fill="#c8e6f0" />
          <text x={iso(0, 4.6, 112)[0]} y={iso(0, 4.6, 112)[1]} textAnchor="middle" fontSize={26} fontWeight={700} fill="#3a3248" aria-hidden="true">未来</text>
          <text x={iso(0, 4.6, 94)[0]} y={iso(0, 4.6, 94)[1]} textAnchor="middle" fontSize={11} fill="#6b5643" aria-hidden="true">Mirai K.K.</text>
        </>
      )}
      {floor === "6F" && (
        <OnWallA gx={9.4} w={3.6} h={56} height={44} fill="#cfc6b4">
          <text x={iso(10.2, 0, 86)[0]} y={iso(10.2, 0, 86)[1]} fontSize={13} fill="#3a3248" aria-hidden="true">承認室</text>
          {Array.from({ length: approvedCount }).map((_, i) => {
            const [cx, cy] = iso(10.2 + i * 0.75, 0, 68);
            return (
              <g key={i} transform={`translate(${cx},${cy}) rotate(-8)`}>
                <circle r={9} fill="none" stroke="var(--shu)" strokeWidth={2} />
                <text y={3.5} textAnchor="middle" fontSize={9} fill="var(--shu)">承</text>
              </g>
            );
          })}
        </OnWallA>
      )}
      {floor === "5F" && (
        <OnWallA gx={4.5} w={3.4} h={60} height={50} fill="#f4efe4">
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const gx = 4.75 + (i % 3) * 1.05;
            const h = 72 + Math.floor(i / 3) * 18;
            return <polygon key={i} points={pts([iso(gx, 0, h), iso(gx + 0.8, 0, h), iso(gx + 0.8, 0, h + 14), iso(gx, 0, h + 14)])} fill={i === 1 ? "var(--beni)" : i === 4 ? "var(--matcha)" : "#f3d27a"} />;
          })}
        </OnWallA>
      )}
      {floor === "4F" && (
        <OnWallA gx={8} w={2.6} h={64} height={44} fill="#1b2034">
          <path d={`M${iso(8.2, 0, 72)[0]},${iso(8.2, 0, 72)[1]} L${iso(8.9, 0, 88)[0]},${iso(8.9, 0, 88)[1]} L${iso(9.6, 0, 80)[0]},${iso(9.6, 0, 80)[1]} L${iso(10.4, 0, 100)[0]},${iso(10.4, 0, 100)[1]}`} stroke="var(--team-data-ai)" strokeWidth={3} fill="none" />
        </OnWallA>
      )}
      {floor === "3F" && (
        <OnWallA gx={7.6} w={3} h={62} height={46} fill="#1b2034">
          {[0, 1, 2].map((c) =>
            [0, 1].map((r) => {
              const gx = 7.8 + c * 0.95;
              const h = 72 + r * 18;
              return <polygon key={`${c}${r}`} points={pts([iso(gx, 0, h), iso(gx + 0.75, 0, h), iso(gx + 0.75, 0, h + 12), iso(gx, 0, h + 12)])} fill={["#6f8fe0", "#f3b54a", "#8db580"][c]} />;
            }),
          )}
        </OnWallA>
      )}
      {floor === "2F" && (
        <OnWallA gx={4.4} w={3.6} h={60} height={50} fill="#f4efe4">
          {Array.from({ length: 10 }).map((_, i) => {
            const gx = 4.6 + (i % 5) * 0.68;
            const h = 70 + Math.floor(i / 5) * 20;
            return <polygon key={i} points={pts([iso(gx, 0, h), iso(gx + 0.5, 0, h), iso(gx + 0.5, 0, h + 14), iso(gx, 0, h + 14)])} fill={["#f3d27a", "#e0906f", "#9fd0c7"][i % 3]} />;
          })}
        </OnWallA>
      )}

      <WallClock clock={world.clock} />
      <Poster f={floor} />

      {/* floor */}
      <polygon points={pts([iso(0, 0), iso(GW, 0), iso(GW, GD), iso(0, GD)])} fill="url(#planks)" />
      {/* rug in the front aisle */}
      <polygon points={pts([iso(1, GD - 2.3), iso(GW - 1, GD - 2.3), iso(GW - 1, GD - 0.5), iso(1, GD - 0.5)])} fill="#c4506a" opacity={0.28} />
      <polygon points={pts([iso(1.3, GD - 2.05), iso(GW - 1.3, GD - 2.05), iso(GW - 1.3, GD - 0.75), iso(1.3, GD - 0.75)])} fill="none" stroke="#fffaf0" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="6 5" />
      {active && <polygon points={pts([iso(0, 0), iso(GW, 0), iso(GW, GD), iso(0, GD)])} fill="var(--andon)" opacity={0.06} />}
      {/* floor edge */}
      <polygon points={pts([iso(0, GD), iso(GW, GD), iso(GW, GD, -14), iso(0, GD, -14)])} fill="#6b4a30" />
      <polygon points={pts([iso(GW, 0), iso(GW, GD), iso(GW, GD, -14), iso(GW, 0, -14)])} fill="#57391f" />

      {items.map((it) => (
        <g key={it.key}>{it.el}</g>
      ))}

      {floor === "6F" && world.stamp && (
        <g key={world.stamp} transform={`translate(${sx},${sy})`}>
          <g className="stamp">
            <circle r={36} fill="#ece6d8" opacity={0.85} />
            <circle r={33} fill="none" stroke="var(--shu)" strokeWidth={4} />
            <text y={-2} textAnchor="middle" fontSize={22} fontWeight={700} fill="var(--shu)">承認</text>
            <text y={18} textAnchor="middle" fontSize={9} fill="var(--shu)">BOARD</text>
          </g>
        </g>
      )}
    </svg>
  );
}
