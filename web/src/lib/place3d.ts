import type { FloorId } from "./company";
import { DESKS, DESK_Z, SPOTS, samePlace, type Place } from "./layout";

/**
 * The 3D building. Story places (layout.ts) keep their old 2D numbers; this
 * file says where each one stands in the 3D office. Units are Kenney tiles:
 * x runs along a floor (0 = left wall), z from the back wall (0) to the open
 * front (ROOM_D), y up.
 */
export const ROOM_W = 8;
export const ROOM_D = 7;
export const STOREY = 2.2;

const LEVEL: Record<FloorId, number> = { GF: 0, "1F": 0, "2F": 1, "3F": 2, "4F": 3, "5F": 4, "6F": 5, RF: 6 };
export const floorY = (f: FloorId) => LEVEL[f] * STOREY;

/** 1F and the street share the ground, so walking between them needs no lift. */
export const ground = (f: FloorId) => f === "GF" || f === "1F";

export type Desk3 = { x: number; z: number; rot: number };

/** Desk positions. rot 0: the worker sits on the front side, facing the back wall. */
export const DESK3: Record<string, Desk3> = {
  ceo: { x: 1.9, z: 1.9, rot: 0 },
  "delivery-manager": { x: 3.6, z: 1.9, rot: 0 },
  "qa-engineer": { x: 1.9, z: 1.9, rot: 0 },
  "security-engineer": { x: 3.6, z: 1.9, rot: 0 },
  "data-lead": { x: 1.6, z: 1.9, rot: 0 },
  "data-engineer": { x: 3.0, z: 1.9, rot: 0 },
  "data-analyst": { x: 4.4, z: 1.9, rot: 0 },
  "data-scientist": { x: 3.0, z: 3.9, rot: 0 },
  "ai-engineer": { x: 4.4, z: 3.9, rot: 0 },
  // 3F is an island: two rows facing each other, the lead at the head.
  "frontend-engineer": { x: 2.0, z: 2.55, rot: Math.PI },
  "backend-engineer": { x: 3.0, z: 2.55, rot: Math.PI },
  "devops-engineer": { x: 2.0, z: 3.2, rot: 0 },
  "tech-lead": { x: 5.1, z: 2.88, rot: Math.PI / 2 },
  "system-analyst": { x: 1.6, z: 1.9, rot: 0 },
  "business-analyst": { x: 3.0, z: 1.9, rot: 0 },
  "ux-designer": { x: 4.4, z: 1.9, rot: 0 },
};

/** Spare desks that make a floor look staffed (screens dark). */
export const SPARE_DESKS: Partial<Record<FloorId, Desk3[]>> = {
  "3F": [
    { x: 4.0, z: 2.55, rot: Math.PI },
    { x: 3.0, z: 3.2, rot: 0 },
    { x: 4.0, z: 3.2, rot: 0 },
  ],
};

/** Where the worker sits at a desk, and which way they face. */
export function seat3(d: Desk3): { x: number; z: number; face: number } {
  const lx = -0.07;
  const lz = 0.5;
  const cos = Math.cos(d.rot);
  const sin = Math.sin(d.rot);
  return { x: d.x + lx * cos + lz * sin, z: d.z - lx * sin + lz * cos, face: d.rot + Math.PI };
}

export type Pose = "stand" | "sit" | "sofa";
export type Spot3 = { floor: FloorId; x: number; z: number; face?: number; pose: Pose; hidden?: boolean };

export const LIFT3 = { x: 0.75, z: 0.75 };
export const MEETING_TABLE = { x: 6.5, z: 2.0 };
export const APPROVAL_TABLE = { x: 6.6, z: 1.7 };
export const SOFA = { x: 6.6, z: 4.6 };
export const BUS_STOP = { x: 7.4, z: ROOM_D + 1.7 };

const SPOT3: Record<string, Omit<Spot3, "floor">> = {
  approval: { x: 6.6, z: 2.65, face: Math.PI, pose: "stand" },
  approvalQueue: { x: 5.7, z: 3.6, face: Math.PI * 0.8, pose: "stand" },
  meeting1: { x: 5.9, z: 1.32, face: 0, pose: "sit" },
  meeting2: { x: 7.1, z: 1.32, face: 0, pose: "sit" },
  meeting3: { x: 5.9, z: 2.7, face: Math.PI, pose: "sit" },
  meeting4: { x: 7.1, z: 2.7, face: Math.PI, pose: "sit" },
  lobby: { x: SOFA.x + 0.1, z: SOFA.z + 0.5, face: -Math.PI / 2, pose: "sofa" },
  offstage: { x: -3.5, z: ROOM_D + 1.3, pose: "stand", hidden: true },
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const spanX = (x: number) => 0.9 + clamp01((x - 110) / 560) * (ROOM_W - 1.8);

/** Where a story place stands in 3D. */
export function toSpot(place: Place): Spot3 {
  for (const [slug, d] of Object.entries(DESKS)) {
    if (samePlace(place, d) && DESK3[slug]) {
      const s = seat3(DESK3[slug]);
      return { floor: place.floor, x: s.x, z: s.z, face: s.face, pose: "sit" };
    }
  }
  for (const [k, s] of Object.entries(SPOT3)) {
    if (samePlace(place, SPOTS[k as keyof typeof SPOTS])) return { floor: place.floor, ...s };
  }
  if (place.floor === "GF") {
    return { floor: "GF", x: spanX(place.x), z: ROOM_D + 0.9 + (place.z >= 12 ? 0.7 : 0), face: Math.PI / 2, pose: "stand" };
  }
  // Standing beside someone's desk: a visit.
  if (place.z === DESK_Z) {
    let best: string | null = null;
    let dist = Infinity;
    for (const [slug, d] of Object.entries(DESKS)) {
      if (d.floor !== place.floor) continue;
      const dd = Math.abs(d.x - place.x);
      if (dd < dist) {
        dist = dd;
        best = slug;
      }
    }
    if (best && DESK3[best] && dist < 90) {
      const s = seat3(DESK3[best]);
      const side = place.x >= DESKS[best].x ? 1 : -1;
      return { floor: place.floor, x: s.x + side * 0.7, z: s.z + 0.55, face: side > 0 ? -Math.PI / 2 : Math.PI / 2, pose: "stand" };
    }
  }
  // Wandering: the open front of the room.
  const z = place.floor === "RF" ? 2.0 + clamp01(place.z / 14) * 3.5 : ROOM_D - 0.65 - clamp01(place.z / 12) * 1.6;
  return { floor: place.floor, x: spanX(place.x), z, pose: "stand" };
}
