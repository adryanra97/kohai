"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { company } from "./company";
import { DESKS, ROAM, samePlace, type Place } from "./layout";
import type { World } from "./world";

/** Agents eligible to roam: idle, and the story has them at their own desk. */
function roamers(world: World) {
  return company.agents
    .filter((a) => {
      const s = world.agents[a.slug];
      const home = DESKS[a.slug];
      return s.status === "idle" && home && samePlace(s.at, home) && !s.say;
    })
    .map((a) => a.slug);
}

function pick(slug: string): { place: Place; stay: number } {
  const home = DESKS[slug];
  const r = Math.random();
  if (r < 0.1) {
    // A break on the rooftop, near the vending machine or the bench.
    const [lo, hi] = ROAM.RF!;
    return { place: { floor: "RF", x: Math.round(lo + Math.random() * (hi - lo)), z: 6 + Math.round(Math.random() * 8) }, stay: 9000 };
  }
  if (r < 0.18) {
    // Borrow a book from the skill library in the lobby.
    return { place: { floor: "1F", x: 300 + Math.round(Math.random() * 300), z: 4 + Math.round(Math.random() * 6) }, stay: 8000 };
  }
  if (r < 0.3) return { place: home, stay: 5000 };
  const [lo, hi] = ROAM[home.floor]!;
  return {
    place: { floor: home.floor, x: Math.round(lo + Math.random() * (hi - lo)), z: 3 + Math.round(Math.random() * 9) },
    stay: 3500 + Math.random() * 4000,
  };
}

/**
 * Decorative movement for idle agents. The story stays authoritative: an agent
 * that gets work, a speech line, or a scripted place stops roaming at once.
 */
export function usePlaces(world: World, enabled: boolean): Record<string, Place> {
  const [roam, setRoam] = useState<Record<string, Place>>({});
  const due = useRef<Record<string, number>>({});
  const eligible = useMemo(() => roamers(world), [world]);

  useEffect(() => {
    if (!enabled) {
      setRoam({});
      return;
    }
    const now = Date.now();
    // Stagger the first moves so the office doesn't move in lockstep.
    for (const slug of eligible) due.current[slug] ??= now + 800 + Math.random() * 3000;
    const id = window.setInterval(() => {
      const t = Date.now();
      const updates: Record<string, Place> = {};
      for (const slug of eligible) {
        if ((due.current[slug] ?? 0) > t) continue;
        const { place, stay } = pick(slug);
        updates[slug] = place;
        due.current[slug] = t + stay;
      }
      if (Object.keys(updates).length) setRoam((r) => ({ ...r, ...updates }));
    }, 700);
    return () => window.clearInterval(id);
  }, [eligible, enabled]);

  return useMemo(() => {
    const out: Record<string, Place> = {};
    const free = new Set(eligible);
    for (const a of company.agents) {
      const s = world.agents[a.slug];
      out[a.slug] = enabled && free.has(a.slug) && roam[a.slug] ? roam[a.slug] : s.at;
    }
    return out;
  }, [world, roam, eligible, enabled]);
}
