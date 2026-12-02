import type { FloorId } from "./company";
import { DESKS, DESK_Z, SPOTS, samePlace, type Place } from "./layout";

/**
 * Isometric floor view. The room is a W x D grid of tiles; gx runs down and
 * to the right, gy runs down and to the left, and height h goes up.
 */
export const TW = 64;
export const TH = 32;
export const GW = 14;
export const GD = 9;
export const WALL_H = 150;

export type Cell = { gx: number; gy: number };

export function iso(gx: number, gy: number, h = 0): [number, number] {
  return [(gx - gy) * (TW / 2), (gx + gy) * (TH / 2) - h];
}

/** Desk footprint (front-left cell) per agent. The seat is just right of it. */
export const ISO_DESKS: Record<string, Cell> = {
  ceo: { gx: 2, gy: 2 },
  "delivery-manager": { gx: 2, gy: 5.5 },
  "qa-engineer": { gx: 2.5, gy: 2.5 },
  "security-engineer": { gx: 2.5, gy: 6 },
  "data-lead": { gx: 9.4, gy: 3.6 },
  "data-engineer": { gx: 2, gy: 2 },
  "data-analyst": { gx: 2, gy: 5.5 },
  "data-scientist": { gx: 6.5, gy: 2 },
  "ai-engineer": { gx: 6.5, gy: 5.5 },
  "tech-lead": { gx: 2, gy: 2 },
  "frontend-engineer": { gx: 2, gy: 5.5 },
  "backend-engineer": { gx: 6.5, gy: 2 },
  "devops-engineer": { gx: 6.5, gy: 5.5 },
  "system-analyst": { gx: 2.5, gy: 2.5 },
  "business-analyst": { gx: 5.2, gy: 2.5 },
  "ux-designer": { gx: 2.5, gy: 6 },
};
export const DESK_W = 2;
export const DESK_D = 1.1;

export const seatOf = (slug: string): Cell => {
  const d = ISO_DESKS[slug];
  return { gx: d.gx + DESK_W + 0.45, gy: d.gy + DESK_D / 2 };
};

/** Lift door on the left wall, and the street entrance on 1F. */
export const LIFT: Cell = { gx: 0.6, gy: 1.4 };
export const ENTRANCE: Cell = { gx: 0.6, gy: 7.6 };

export const APPROVAL: Cell = { gx: 10.6, gy: 6.4 };
export const APPROVAL_QUEUE: Cell = { gx: 9.2, gy: 7.6 };

/** Where a building place shows up on the isometric floor, or null if it is on another floor. */
export function cellFor(place: Place, floor: FloorId): Cell | null {
  if (place.floor !== floor) return null;
  for (const [slug, d] of Object.entries(DESKS)) {
    if (samePlace(place, d)) return seatOf(slug);
  }
  if (samePlace(place, SPOTS.approval)) return APPROVAL;
  if (samePlace(place, SPOTS.approvalQueue)) return APPROVAL_QUEUE;
  const MEETING: Record<string, Cell> = {
    meeting1: { gx: 8.85, gy: 4.75 },
    meeting2: { gx: 9.85, gy: 4.75 },
    meeting3: { gx: 11.55, gy: 3.05 },
    meeting4: { gx: 11.55, gy: 3.85 },
  };
  for (const [k, c] of Object.entries(MEETING)) {
    if (samePlace(place, SPOTS[k as keyof typeof SPOTS])) return c;
  }
  if (samePlace(place, SPOTS.lobby)) return { gx: 4.2, gy: 6.2 };
  // Standing next to someone else's desk (a visit).
  if (place.z === DESK_Z) {
    let best: string | null = null;
    let dist = Infinity;
    for (const [slug, d] of Object.entries(DESKS)) {
      if (d.floor !== floor) continue;
      const dd = Math.abs(d.x - place.x);
      if (dd < dist) {
        dist = dd;
        best = slug;
      }
    }
    if (best && dist < 90) {
      const s = seatOf(best);
      return { gx: s.gx + 0.9, gy: s.gy + 0.6 };
    }
  }
  // Wandering: building x maps along the room, z maps to the open front rows.
  const gx = 1.2 + ((Math.min(650, Math.max(110, place.x)) - 110) / 540) * (GW - 4);
  const gy = GD - 0.9 - (Math.min(12, Math.max(0, place.z)) / 12) * 1.6;
  return { gx: Math.round(gx * 10) / 10, gy: Math.round(gy * 10) / 10 };
}
