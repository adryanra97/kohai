import type { ReactNode } from "react";
import type { Agent } from "@/lib/company";
import type { AgentState } from "@/lib/world";

const INK = "#2a2238";
const SKIN = ["#f6d2b4", "#e9b893", "#c98f6a", "#9a6646", "#f9dcc6"];
const HAIR = ["#2b2230", "#5a3a2a", "#1f2437", "#8a5532", "#3e3560", "#d9cfc2", "#b4533c"];
const PANTS = ["#3a3f5c", "#4a3f5c", "#2f4a58", "#5a4a3a"];

export function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/* Hair, drawn for a head centred at (0, -40), radius 15, facing right. */
type Hair = { back?: string; front: string; extra?: ReactNode };
const HAIRS: ((c: string) => Hair)[] = [
  // tousled short
  () => ({ front: "M-15.5,-38 C-18,-58 10,-63 16,-45 C12,-49 9,-47 6,-51 C3,-46 -2,-50 -5,-47 C-8,-50 -11,-46 -12,-43 C-13,-41 -14,-39 -15.5,-38 Z" }),
  // bob
  () => ({ back: "M-17,-28 C-21,-60 19,-62 17,-30 C12,-26 -12,-25 -17,-28 Z", front: "M-15,-42 C-14,-57 13,-59 16,-44 C9,-49 2,-48 -3,-45 C-7,-47 -11,-45 -15,-42 Z" }),
  // ponytail
  (c) => ({
    front: "M-15.5,-40 C-16,-58 13,-60 16,-45 C10,-50 -2,-50 -15.5,-40 Z",
    extra: <path d="M-14,-46 C-26,-46 -26,-28 -19,-22 C-20,-30 -18,-38 -12,-42 Z" fill={c} />,
  }),
  // twin buns
  (c) => ({
    front: "M-15,-41 C-15,-57 14,-58 16,-44 C9,-49 0,-48 -15,-41 Z",
    extra: (
      <>
        <circle cx={-11} cy={-54} r={6} fill={c} />
        <circle cx={9} cy={-56} r={6} fill={c} />
      </>
    ),
  }),
  // long
  () => ({ back: "M-17,-18 C-23,-62 20,-64 17,-24 C10,-20 -10,-16 -17,-18 Z", front: "M-15,-41 C-14,-57 12,-60 16,-44 C10,-50 4,-46 0,-49 C-5,-45 -10,-46 -15,-41 Z" }),
  // spiky
  () => ({ front: "M-15.5,-39 L-18,-50 L-11,-49 L-12,-58 L-4,-53 L0,-61 L4,-53 L11,-58 L10,-50 L17,-47 L15,-43 C8,-48 -6,-47 -15.5,-39 Z" }),
];

/** Role props, keyed by agent slug. Drawn facing right, on top of the figure. */
function Accessory({ slug, seated }: { slug: string; seated: boolean }) {
  const hand: [number, number] = seated ? [17, -24] : [9, -14];
  switch (slug) {
    case "ceo":
      return (
        <g>
          <path d="M0,-25 L-2.5,-21 L0,-11 L2.5,-21 Z" fill="#d8432f" />
          <circle cx={-4} cy={-20} r={1.6} fill="#f3c23a" stroke="none" />
        </g>
      );
    case "delivery-manager":
      return (
        <g transform={`translate(${hand[0]},${hand[1]})`}>
          <rect x={-3} y={-10} width={9} height={12} rx={1.5} fill="#c9a46b" />
          <rect x={-1.5} y={-7} width={6} height={8} fill="#fff" stroke="none" />
          <path d="M-0.5,-5 H3 M-0.5,-3 H3 M-0.5,-1 H2" stroke="#8a90a6" strokeWidth={0.8} />
        </g>
      );
    case "system-analyst":
      return (
        <g fill="none" strokeWidth={1.2}>
          <circle cx={3} cy={-38} r={3.6} />
          <circle cx={11} cy={-38} r={3.6} />
          <path d="M6.6,-38 H7.4" />
        </g>
      );
    case "ux-designer":
      return (
        <g>
          <ellipse cx={-1} cy={-54} rx={14} ry={5.5} fill="#c4506a" />
          <circle cx={-1} cy={-60} r={2} fill="#c4506a" />
        </g>
      );
    case "tech-lead":
      return (
        <g>
          <path d="M-13,-44 C-10,-60 12,-60 14,-46" fill="none" strokeWidth={2.6} stroke={INK} />
          <circle cx={-3} cy={-38} r={4} fill="#454c6c" />
          <path d="M-1,-35 C3,-30 8,-30 11,-31" fill="none" strokeWidth={1.4} stroke={INK} />
          <circle cx={11.5} cy={-31} r={1.6} fill={INK} />
        </g>
      );
    case "frontend-engineer":
      return (
        <g>
          <path d="M-14,-46 C-13,-58 12,-59 15,-46 Z" fill="#e57a96" />
          <path d="M-14,-47 L-24,-45 L-23,-43 L-14,-44 Z" fill="#c45f7c" />
        </g>
      );
    case "backend-engineer":
      return <path d="M-4,-25 L-4,-17 M3,-25 L3,-18" stroke="#ece6d8" strokeWidth={1.2} fill="none" />;
    case "devops-engineer":
      return (
        <g>
          <path d="M-15,-46 C-15,-61 15,-61 15,-46 Z" fill="#f3c23a" />
          <rect x={-17} y={-47} width={34} height={3.5} rx={1.5} fill="#e0a92a" />
          <rect x={-2} y={-60} width={4} height={13} rx={2} fill="#e0a92a" stroke="none" />
        </g>
      );
    case "data-engineer":
      return (
        <g>
          <path d="M-15,-45 C-14,-61 14,-61 15,-45 Z" fill="#3f8f86" />
          <rect x={-16} y={-47} width={32} height={4} rx={2} fill="#5fb3a8" />
          <circle cx={0} cy={-60} r={3} fill="#ece6d8" />
        </g>
      );
    case "data-analyst":
      return (
        <g fill="none" strokeWidth={1.3}>
          <rect x={-0.5} y={-41.5} width={7} height={6} rx={1.2} />
          <rect x={8} y={-41.5} width={7} height={6} rx={1.2} />
          <path d="M6.5,-39 H8" />
        </g>
      );
    case "data-scientist":
      return (
        <g>
          <path d="M-9,-25 L9,-25 L10,-10 L-10,-10 Z" fill="#f4f1ea" />
          <path d="M0,-25 L-3,-17 M0,-25 L3,-17" stroke="#c9c2b8" strokeWidth={1} fill="none" />
          <rect x={-9} y={-52} width={22} height={5} rx={2.5} fill="#7aa3c0" />
          <circle cx={3} cy={-49.5} r={2.6} fill="#c8e6f0" />
          <circle cx={10} cy={-49.5} r={2.6} fill="#c8e6f0" />
        </g>
      );
    case "ai-engineer":
      return (
        <g>
          <path d="M-13,-44 C-10,-61 12,-61 14,-46" fill="none" strokeWidth={3} stroke="#7f9cf5" />
          <circle cx={-3} cy={-38} r={5.5} fill="#7f9cf5" />
          <circle cx={-3} cy={-38} r={2.5} fill="#5a74c9" stroke="none" />
        </g>
      );
    case "qa-engineer":
      return (
        <g transform={`translate(${hand[0] + 3},${hand[1] - 6})`}>
          <path d="M-3,4 L-7,10" stroke="#8a6f55" strokeWidth={2.4} />
          <circle cx={0} cy={0} r={5.5} fill="#c8e6f0" fillOpacity={0.75} strokeWidth={1.8} stroke="#c9a46b" />
        </g>
      );
    case "security-engineer":
      return (
        <g>
          <path d="M-1,-41 H15 L14,-36 C12,-34 9,-35 8,-37 C7,-35 3,-34 1,-36 Z" fill={INK} />
        </g>
      );
    default:
      return null;
  }
}

/** A chibi office worker, feet at (0, 0), about 62 units tall before scaling. */
export function ChibiFigure({
  agent,
  seated,
  facing,
  scale = 1,
}: {
  agent: Agent;
  seated: boolean;
  facing: 1 | -1;
  scale?: number;
}) {
  const h = hash(agent.slug);
  const skin = SKIN[h % SKIN.length];
  const hairColour = HAIR[(h >>> 3) % HAIR.length];
  const hair = HAIRS[(h >>> 6) % HAIRS.length](hairColour);
  const pants = PANTS[(h >>> 9) % PANTS.length];
  const uniform = `var(--team-${agent.team})`;
  const delay = `${-((h % 40) / 10)}s`;
  const up = seated ? -4 : 0; // the upper body sits a little higher on a chair

  return (
    <g transform={`scale(${facing * scale},${scale})`}>
      <ellipse cx={seated ? 4 : 0} cy={0} rx={12} ry={3} fill="#000" opacity={0.22} />
      <g className="bob" style={{ animationDelay: delay }} stroke={INK} strokeWidth={1.1} strokeLinejoin="round">
        {/* legs */}
        {seated ? (
          <g>
            <rect x={-4} y={-14} width={14} height={6} rx={3} fill={pants} />
            <rect x={6} y={-12} width={5.5} height={10} rx={2.5} fill={pants} />
            <ellipse cx={10.5} cy={-2} rx={4} ry={2.2} fill={INK} />
          </g>
        ) : (
          <g className="legs">
            <g className="leg-a" style={{ transformBox: "fill-box", transformOrigin: "top center" }}>
              <rect x={-6.5} y={-11} width={5.5} height={10} rx={2.5} fill={pants} />
              <ellipse cx={-3.5} cy={-1} rx={4} ry={2.2} fill={INK} />
            </g>
            <g className="leg-b" style={{ transformBox: "fill-box", transformOrigin: "top center" }}>
              <rect x={1} y={-11} width={5.5} height={10} rx={2.5} fill={pants} />
              <ellipse cx={4.5} cy={-1} rx={4} ry={2.2} fill={INK} />
            </g>
          </g>
        )}
        <g transform={`translate(0,${up})`}>
          {/* back arm */}
          <g className="arm-b" style={{ transformBox: "fill-box", transformOrigin: "top center" }}>
            <rect x={-12} y={-24} width={5.5} height={11} rx={2.75} fill={uniform} />
            <circle cx={-9.25} cy={-12.5} r={2.6} fill={skin} />
          </g>
          {/* body */}
          <rect x={-9.5} y={-27} width={19} height={18} rx={7} fill={uniform} />
          <path d="M-3.5,-27 L0,-22 L3.5,-27" fill="#f4f1ea" strokeWidth={0.9} />
          <rect x={-2.5} y={-19} width={5} height={6} rx={1} fill="#f4f1ea" strokeWidth={0.8} />
          {/* head */}
          {hair.back && <path d={hair.back} fill={hairColour} />}
          <circle cx={0} cy={-40} r={15} fill={skin} />
          <ellipse cx={14} cy={-38} rx={2.2} ry={3.2} fill={skin} strokeWidth={0.9} />
          <g className="eyes" style={{ animationDelay: delay }} stroke="none">
            <ellipse cx={3} cy={-38} rx={2} ry={2.6} fill={INK} />
            <ellipse cx={10.5} cy={-38} rx={2} ry={2.6} fill={INK} />
            <circle cx={3.7} cy={-39.2} r={0.8} fill="#fff" />
            <circle cx={11.2} cy={-39.2} r={0.8} fill="#fff" />
          </g>
          <ellipse cx={0} cy={-33} rx={2.8} ry={1.6} fill="#f29aa6" opacity={0.6} stroke="none" />
          <ellipse cx={13} cy={-33} rx={2.2} ry={1.5} fill="#f29aa6" opacity={0.6} stroke="none" />
          <path d="M5.5,-32.5 Q7.2,-30.6 9,-32.5" fill="none" strokeWidth={1.1} />
          <path d={hair.front} fill={hairColour} />
          {hair.extra && <g fill={hairColour}>{hair.extra}</g>}
          {/* front arm: swings when walking, reaches the keyboard when seated */}
          {seated ? (
            <g className="typing" style={{ animationDelay: delay }}>
              <rect x={3} y={-23} width={14} height={5.5} rx={2.75} fill={uniform} />
              <circle cx={17.5} cy={-20.5} r={2.6} fill={skin} />
            </g>
          ) : (
            <g className="arm-a" style={{ transformBox: "fill-box", transformOrigin: "top center" }}>
              <rect x={5} y={-24} width={5.5} height={11} rx={2.75} fill={uniform} />
              <circle cx={7.75} cy={-12.5} r={2.6} fill={skin} />
            </g>
          )}
          <Accessory slug={agent.slug} seated={seated} />
        </g>
      </g>
    </g>
  );
}

/** Speech bubble, task badge, emote, or "waiting for hire" marker above a figure whose head top is at y = top. */
export function Overhead({
  state,
  top,
  size = 1,
  emote,
}: {
  state: AgentState;
  top: number;
  size?: number;
  emote?: string;
}) {
  const bubble = state.say;
  const badge = !bubble && state.status === "running" ? state.task : undefined;
  const fs = 11 * size;
  const bubbleW = bubble ? bubble.length * 6.1 * size + 18 * size : 0;
  const alert = emote === "!";
  return (
    <g aria-hidden="true">
      {state.status === "pending_approval" && (
        <g>
          <circle cx={0} cy={top - 10 * size} r={7 * size} fill="var(--ai)" stroke={INK} strokeWidth={1} />
          <text x={0} y={top - 6.5 * size} textAnchor="middle" fontSize={10 * size} fontWeight={700} fill="var(--yoru)">?</text>
        </g>
      )}
      {badge && (
        <g>
          <rect x={-22 * size} y={top - 20 * size} width={44 * size} height={16 * size} rx={8 * size} fill="var(--andon)" stroke={INK} strokeWidth={1} />
          <text x={0} y={top - 8.5 * size} textAnchor="middle" fontSize={10 * size} fill="var(--yoru)" fontFamily="var(--font-code)">
            {badge}
          </text>
        </g>
      )}
      {bubble && (
        <g>
          <rect x={-bubbleW / 2} y={top - 30 * size} width={bubbleW} height={22 * size} rx={11 * size} fill="#fffaf0" stroke={INK} strokeWidth={1.2} />
          <path d={`M${-4 * size},${top - 8.8 * size} L0,${top - 3 * size} L${4 * size},${top - 8.8 * size}`} fill="#fffaf0" stroke={INK} strokeWidth={1.2} />
          <rect x={-4.5 * size} y={top - 10.5 * size} width={9 * size} height={2.5 * size} fill="#fffaf0" />
          <text x={0} y={top - 15 * size} textAnchor="middle" fontSize={fs} fill="var(--yoru)">
            {bubble}
          </text>
        </g>
      )}
      {emote && !bubble && (
        <g transform={`translate(${20 * size},${top - (badge ? 22 : 6) * size})`}>
          <g className="emote" key={emote}>
          <circle r={9 * size} fill={alert ? "var(--shu)" : "#fffaf0"} stroke={INK} strokeWidth={1.1} />
          <circle cx={-7 * size} cy={7 * size} r={2.2 * size} fill={alert ? "var(--shu)" : "#fffaf0"} stroke={INK} strokeWidth={1} />
          <text y={4 * size} textAnchor="middle" fontSize={11 * size} fontWeight={700} fill={alert ? "#fff" : "var(--yoru)"}>
            {emote}
          </text>
          </g>
        </g>
      )}
    </g>
  );
}

export function statusText(state: AgentState) {
  return state.status === "running"
    ? `working on ${state.task ?? "a task"}`
    : state.status === "pending_approval"
      ? "waiting for hire approval"
      : state.status === "absent"
        ? "not hired yet"
        : "idle";
}
