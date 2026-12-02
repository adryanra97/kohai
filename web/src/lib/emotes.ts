"use client";

import { useEffect, useMemo, useState } from "react";
import type { World } from "./world";

const IDLE = ["♪", "…", "☕", "♥", "?", "♪"];
const WORK = ["✎", "…", "✎"];

/**
 * Little symbols above people's heads. Story events always show (a sparkle
 * when a task is done, "!" when a task is sent back); random ones are only
 * decoration and are switched off for reduced motion.
 */
export function useEmotes(world: World, previous: World | null, decorate: boolean): Record<string, string> {
  const story = useMemo(() => {
    const out: Record<string, string> = {};
    if (!previous) return out;
    for (const issue of Object.values(world.issues)) {
      const before = previous.issues[issue.id]?.status;
      if (issue.status === "done" && before !== "done") out[issue.assignee] = "✦";
      if (issue.status === "blocked" && before !== "blocked") {
        for (const [slug, s] of Object.entries(world.agents)) {
          if (s.task === issue.id && slug !== issue.assignee) out[slug] = "!";
        }
      }
    }
    return out;
  }, [world, previous]);

  const [random, setRandom] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!decorate) {
      setRandom({});
      return;
    }
    const timers: number[] = [];
    const id = window.setInterval(() => {
      const present = Object.entries(world.agents).filter(
        ([, s]) => s.status === "idle" || s.status === "running",
      );
      if (!present.length) return;
      const [slug, s] = present[Math.floor(Math.random() * present.length)];
      const pool = s.status === "running" ? WORK : IDLE;
      const symbol = pool[Math.floor(Math.random() * pool.length)];
      setRandom((r) => ({ ...r, [slug]: symbol }));
      timers.push(
        window.setTimeout(() => {
          setRandom((r) => {
            if (r[slug] !== symbol) return r;
            const { [slug]: _gone, ...rest } = r;
            return rest;
          });
        }, 2400),
      );
    }, 1300);
    return () => {
      window.clearInterval(id);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [world, decorate]);

  return useMemo(() => ({ ...random, ...story }), [random, story]);
}
