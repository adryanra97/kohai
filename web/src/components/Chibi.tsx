import type { Agent } from "@/lib/company";
import type { AgentState } from "@/lib/world";

const SKIN = ["#f1c9a5", "#d9a77f", "#b98260", "#8d5a3f", "#f5d7bd"];
const HAIR = ["#2b2230", "#4a3328", "#1c1f2e", "#7a4b2e", "#3a3550", "#c9c2b8"];

/** Hair shapes, drawn around a head centred at (0, -40) with radius 10. */
const HAIRSTYLES = [
  "M-10.5,-41 C-11,-53 11,-54 10.5,-41 C8,-46 -7,-47 -10.5,-41 Z",
  "M-11.5,-34 C-14,-55 14,-55 11.5,-34 L9,-34 C9,-44 -9,-44 -9,-34 Z",
  "M-10.5,-40 C-12,-55 12,-54 10.8,-42 C6,-49 -2,-44 -10.5,-40 Z",
  "M-10.5,-41 C-11,-53 11,-54 10.5,-41 C8,-46 -7,-47 -10.5,-41 Z M-4,-53 a5,5 0 1,0 8,0 a5,5 0 1,0 -8,0",
  "M-11.5,-26 C-15,-56 15,-56 11.5,-26 L8.5,-26 C9,-44 -9,-44 -8.5,-26 Z",
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** A small office worker, feet at (0, 0), about 52 units tall before scaling. */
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
  const hair = HAIR[(h >> 3) % HAIR.length];
  const style = HAIRSTYLES[(h >> 5) % HAIRSTYLES.length];
  const uniform = `var(--team-${agent.team})`;
  return (
    <g transform={`scale(${facing * scale},${scale})`}>
      <ellipse cx={seated ? 4 : 0} cy={0} rx={11} ry={2.5} fill="#000" opacity={0.25} />
      {seated ? (
        <g>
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
      <path d={`M-3,${seated ? -32 : -31} L0,${seated ? -24 : -23} L3,${seated ? -32 : -31}`} stroke="#ece6d8" strokeWidth={1} fill="none" opacity={0.7} />
      <rect x={-2} y={seated ? -24 : -23} width={4} height={5} rx={1} fill="#ece6d8" />
      <circle cx={0} cy={seated ? -41 : -40} r={10} fill={skin} />
      <path d={style} fill={hair} transform={seated ? "translate(0,-1)" : undefined} />
      <circle cx={4} cy={seated ? -40 : -39} r={1.2} fill="#1b1b24" />
    </g>
  );
}

/** Speech bubble, task badge, or "waiting for hire" marker above a figure whose head top is at y = top. */
export function Overhead({ state, top, size = 1 }: { state: AgentState; top: number; size?: number }) {
  const bubble = state.say;
  const badge = !bubble && state.status === "running" ? state.task : undefined;
  const fs = 11 * size;
  const bubbleW = bubble ? bubble.length * 6.1 * size + 18 * size : 0;
  return (
    <g aria-hidden="true">
      {state.status === "pending_approval" && (
        <g>
          <circle cx={0} cy={top - 10 * size} r={7 * size} fill="var(--ai)" />
          <text x={0} y={top - 6.5 * size} textAnchor="middle" fontSize={10 * size} fontWeight={700} fill="var(--yoru)">?</text>
        </g>
      )}
      {badge && (
        <g>
          <rect x={-22 * size} y={top - 20 * size} width={44 * size} height={16 * size} rx={8 * size} fill="var(--andon)" />
          <text x={0} y={top - 8.5 * size} textAnchor="middle" fontSize={10 * size} fill="var(--yoru)" fontFamily="var(--font-code)">
            {badge}
          </text>
        </g>
      )}
      {bubble && (
        <g>
          <rect x={-bubbleW / 2} y={top - 30 * size} width={bubbleW} height={22 * size} rx={11 * size} fill="var(--washi)" />
          <path d={`M${-4 * size},${top - 8.5 * size} L0,${top - 3 * size} L${4 * size},${top - 8.5 * size} Z`} fill="var(--washi)" />
          <text x={0} y={top - 15 * size} textAnchor="middle" fontSize={fs} fill="var(--yoru)">
            {bubble}
          </text>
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
