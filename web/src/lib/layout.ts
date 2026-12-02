import type { FloorId } from "./company";

/** Geometry of the building, in SVG user units. */
export const VIEW_X = -70;
export const VIEW_W = 900;
export const BUILDING_X = 70;
export const BUILDING_W = 760;
export const ROOF_H = 96;
export const FLOOR_H = 104;
export const STREET_H = 84;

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

export const FLOOR_TEAM: Partial<Record<FloorId, string>> = {
  "6F": "executive",
  "5F": "quality",
  "4F": "data-ai",
  "3F": "engineering",
  "2F": "analysis-design",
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

/** The line characters stand on. */
export function groundY(f: FloorId): number {
  return floorTop(f) + floorHeight(f) - (f === "GF" ? 22 : 10);
}

export const VIEW_H = floorTop("GF") + STREET_H;

/** Elevator shaft centre and the street door. */
export const SHAFT_X = BUILDING_X + BUILDING_W - 46;
export const DOOR_X = BUILDING_X + 54;

export const DESKS: Record<string, { floor: FloorId; x: number }> = {
  ceo: { floor: "6F", x: 190 },
  "delivery-manager": { floor: "6F", x: 350 },
  "qa-engineer": { floor: "5F", x: 200 },
  "security-engineer": { floor: "5F", x: 420 },
  "data-engineer": { floor: "4F", x: 170 },
  "data-analyst": { floor: "4F", x: 320 },
  "data-scientist": { floor: "4F", x: 470 },
  "ai-engineer": { floor: "4F", x: 620 },
  "tech-lead": { floor: "3F", x: 190 },
  "frontend-engineer": { floor: "3F", x: 350 },
  "backend-engineer": { floor: "3F", x: 490 },
  "devops-engineer": { floor: "3F", x: 630 },
  "system-analyst": { floor: "2F", x: 220 },
  "ux-designer": { floor: "2F", x: 470 },
};

export const SPOTS = {
  approval: { floor: "6F" as FloorId, x: 600 },
  approvalQueue: { floor: "6F" as FloorId, x: 545 },
  lobby: { floor: "1F" as FloorId, x: 210 },
  library: { floor: "1F" as FloorId, x: 420 },
  busStop: { floor: "GF" as FloorId, x: 610 },
  offstage: { floor: "GF" as FloorId, x: VIEW_W + 40 },
  rooftop: { floor: "RF" as FloorId, x: 300 },
};

export type Place = { floor: FloorId; x: number };

/** Waypoints a character walks through to get from one place to another. */
export function route(from: Place, to: Place): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [{ x: from.x, y: groundY(from.floor) }];
  if (from.floor === to.floor) {
    pts.push({ x: to.x, y: groundY(to.floor) });
    return pts;
  }
  let cur = from;
  // Leave the street through the front door.
  if (cur.floor === "GF") {
    pts.push({ x: DOOR_X, y: groundY("GF") }, { x: DOOR_X, y: groundY("1F") });
    cur = { floor: "1F", x: DOOR_X };
  }
  const exitToStreet = to.floor === "GF";
  const target = exitToStreet ? { floor: "1F" as FloorId, x: DOOR_X } : to;
  if (cur.floor !== target.floor) {
    pts.push(
      { x: SHAFT_X, y: groundY(cur.floor) },
      { x: SHAFT_X, y: groundY(target.floor) },
    );
  }
  pts.push({ x: target.x, y: groundY(target.floor) });
  if (exitToStreet) {
    pts.push({ x: DOOR_X, y: groundY("GF") }, { x: to.x, y: groundY("GF") });
  }
  return pts;
}
