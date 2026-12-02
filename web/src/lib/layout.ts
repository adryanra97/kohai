import type { FloorId } from "./company";

/**
 * Geometry of the building in SVG user units, drawn in an oblique
 * ("2.5D") projection: x runs left to right, z runs from the front edge of a
 * floor (0) to its back wall (DEPTH), and depth is drawn up and to the right.
 */
export const VIEW_X = -80;
export const VIEW_W = 940;
export const BUILDING_X = 70;
export const BUILDING_W = 740;
export const ROOF_H = 128;
export const FLOOR_H = 118;
export const STREET_H = 96;

export const DEPTH = 44;
export const KX = 0.72;
export const KY = 0.5;
export const BACK_DX = DEPTH * KX;
export const BACK_DY = DEPTH * KY;

export const FLOORS: FloorId[] = ["RF", "6F", "5F", "4F", "3F", "2F", "1F", "GF"];
export const INDOOR: FloorId[] = ["6F", "5F", "4F", "3F", "2F", "1F"];

export const FLOOR_NAMES: Record<FloorId, string> = {
  RF: "Rooftop",
  "6F": "Executive",
  "5F": "Quality",
  "4F": "Data & AI",
  "3F": "Engineering",
  "2F": "Analysis & Design",
  "1F": "Lobby",
  GF: "Street",
};

export function floorTop(f: FloorId): number {
  if (f === "RF") return 0;
  if (f === "GF") return ROOF_H + INDOOR.length * FLOOR_H;
  return ROOF_H + INDOOR.indexOf(f) * FLOOR_H;
}

export function floorHeight(f: FloorId): number {
  if (f === "RF") return ROOF_H;
  if (f === "GF") return STREET_H;
  return FLOOR_H;
}

/** Screen y of the front edge of a floor (z = 0). */
export function groundY(f: FloorId): number {
  if (f === "GF") return floorTop("GF") + 58;
  return floorTop(f) + floorHeight(f) - 10;
}

/** Project a point on a floor to screen coordinates. h lifts it off the floor. */
export function project(f: FloorId, x: number, z: number, h = 0): [number, number] {
  return [x + z * KX, groundY(f) - z * KY - h];
}

export const VIEW_H = floorTop("GF") + STREET_H;

/** Elevator shaft and street door, as floor positions. */
export const SHAFT_X = BUILDING_X + BUILDING_W - 44;
export const SHAFT_Z = 30;
export const DOOR_X = BUILDING_X + 46;
export const DOOR_Z = 6;

export type Place = { floor: FloorId; x: number; z: number };

export const DESK_Z = 22;

export const DESKS: Record<string, Place> = {
  ceo: { floor: "6F", x: 170, z: DESK_Z },
  "delivery-manager": { floor: "6F", x: 330, z: DESK_Z },
  "qa-engineer": { floor: "5F", x: 190, z: DESK_Z },
  "security-engineer": { floor: "5F", x: 400, z: DESK_Z },
  "data-lead": { floor: "4F", x: 130, z: DESK_Z },
  "data-engineer": { floor: "4F", x: 250, z: DESK_Z },
  "data-analyst": { floor: "4F", x: 370, z: DESK_Z },
  "data-scientist": { floor: "4F", x: 490, z: DESK_Z },
  "ai-engineer": { floor: "4F", x: 610, z: DESK_Z },
  "tech-lead": { floor: "3F", x: 170, z: DESK_Z },
  "frontend-engineer": { floor: "3F", x: 320, z: DESK_Z },
  "backend-engineer": { floor: "3F", x: 460, z: DESK_Z },
  "devops-engineer": { floor: "3F", x: 600, z: DESK_Z },
  "system-analyst": { floor: "2F", x: 160, z: DESK_Z },
  "business-analyst": { floor: "2F", x: 290, z: DESK_Z },
  "ux-designer": { floor: "2F", x: 420, z: DESK_Z },
};

export const SPOTS = {
  approval: { floor: "6F" as FloorId, x: 590, z: 14 },
  approvalQueue: { floor: "6F" as FloorId, x: 540, z: 10 },
  busStop: { floor: "GF" as FloorId, x: 600, z: 8 },
  /** Meeting table on 2F (kaigishitsu), four seats. */
  meeting1: { floor: "2F" as FloorId, x: 560, z: 6 },
  meeting2: { floor: "2F" as FloorId, x: 600, z: 6 },
  meeting3: { floor: "2F" as FloorId, x: 640, z: 6 },
  meeting4: { floor: "2F" as FloorId, x: 680, z: 6 },
  lobby: { floor: "1F" as FloorId, x: 260, z: 6 },
  offstage: { floor: "GF" as FloorId, x: VIEW_W + 60, z: 8 },
};

/** Walkable x range on each floor, for idle wandering. */
export const ROAM: Partial<Record<FloorId, [number, number]>> = {
  RF: [210, 640],
  "6F": [110, 480],
  "5F": [110, 650],
  "4F": [110, 650],
  "3F": [110, 650],
  "2F": [110, 650],
  "1F": [150, 650],
};

const pt = (f: FloorId, x: number, z: number) => {
  const [sx, sy] = project(f, x, z);
  return { x: sx, y: sy };
};

/** Waypoints, in screen space, for walking from one place to another. */
export function route(from: Place, to: Place): { x: number; y: number }[] {
  const pts = [pt(from.floor, from.x, from.z)];
  if (from.floor === to.floor) {
    pts.push(pt(to.floor, to.x, to.z));
    return pts;
  }
  let cur = from;
  if (cur.floor === "GF") {
    pts.push(pt("GF", DOOR_X, DOOR_Z), pt("1F", DOOR_X, DOOR_Z));
    cur = { floor: "1F", x: DOOR_X, z: DOOR_Z };
  }
  const leaving = to.floor === "GF";
  const target: Place = leaving ? { floor: "1F", x: DOOR_X, z: DOOR_Z } : to;
  if (cur.floor !== target.floor) {
    pts.push(pt(cur.floor, SHAFT_X, SHAFT_Z), pt(target.floor, SHAFT_X, SHAFT_Z));
  }
  pts.push(pt(target.floor, target.x, target.z));
  if (leaving) pts.push(pt("GF", DOOR_X, DOOR_Z), pt("GF", to.x, to.z));
  return pts;
}

export const samePlace = (a: Place, b: Place) => a.floor === b.floor && a.x === b.x && a.z === b.z;
