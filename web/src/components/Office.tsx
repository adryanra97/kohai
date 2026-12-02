"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { SHELVES } from "@/lib/company";
import { STORY } from "@/lib/story";
import { usePlaces } from "@/lib/wander";
import { worldAt } from "@/lib/world";
import { Panel, type Tab } from "./Panel";
import { Scene } from "./Scene";
import { Sidebar } from "./Sidebar";

const STEP_MS = 5200;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

export function Office() {
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<"story" | "explore">("story");
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("activity");
  const [skill, setSkill] = useState<string | null>(null);
  const [shelf, setShelf] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();

  const world = useMemo(() => worldAt(STORY, step), [step]);
  const places = usePlaces(world, !reducedMotion);
  const last = STORY.length - 1;

  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setStep((s) => s + 1), step < 0 ? 400 : STEP_MS);
    return () => window.clearTimeout(id);
  }, [playing, step, last]);

  const selectAgent = useCallback((slug: string) => {
    setSelected(slug);
    setTab("agent");
  }, []);
  const selectSkill = useCallback((slug: string | null) => {
    setSkill(slug);
    setTab("library");
  }, []);
  const selectShelf = useCallback((name: string) => {
    setSkill(null);
    setShelf(name);
    setTab("library");
  }, []);

  const running = Object.values(world.agents).filter((a) => a.status === "running").length;
  const waiting = Object.values(world.approvals).filter((a) => a.status === "pending").length;
  const issues = Object.values(world.issues);
  const done = issues.filter((i) => i.status === "done").length;

  const caption =
    mode === "explore"
      ? "Explore mode. The story is paused. Select anyone in the building to read their role card, or a shelf in the lobby to open the skill library."
      : step < 0
        ? `A simulated day at ${"Mirai K.K."}, an IT consulting firm run by AI agents. You are the board. Press Play to watch one project go from a goal to a merged release.`
        : world.caption;

  return (
    <div className="app">
      <Sidebar world={world} selected={selected} onSelect={selectAgent} />

      <main className="office">
        <div className="office-head">
          <div>
            <h1>
              Mirai K.K.<span>未来株式会社</span>
            </h1>
            <p className="sim-note">
              A simulation. Agents, tasks, heartbeats, and approvals follow Paperclip&apos;s data
              model. Nothing here is connected to a live instance.
            </p>
          </div>
          <div className="tallies" aria-label="Office status">
            <span>
              <b>{running}</b>working
            </span>
            <span>
              <b>{waiting}</b>waiting for you
            </span>
            <span>
              <b>
                {done}/{issues.length}
              </b>
              tasks done
            </span>
          </div>
        </div>

        <div className="scene-wrap">
          <Scene
            world={world}
            places={places}
            selected={selected}
            reducedMotion={reducedMotion}
            onSelectAgent={selectAgent}
            onSelectShelf={selectShelf}
          />
        </div>

        <div className="storybar">
          <div className="clock" aria-label={`Time ${world.clock}`}>
            {world.clock}
          </div>
          <p className="caption" aria-live="polite">
            {caption}
          </p>
          <div className="controls">
            <div className="mode" role="group" aria-label="Mode">
              <button
                aria-pressed={mode === "story"}
                onClick={() => setMode("story")}
              >
                Story
              </button>
              <button
                aria-pressed={mode === "explore"}
                onClick={() => {
                  setMode("explore");
                  setPlaying(false);
                }}
              >
                Explore
              </button>
            </div>
            <button
              className="btn"
              onClick={() => {
                setMode("story");
                setStep((s) => Math.max(-1, s - 1));
              }}
              disabled={step < 0}
            >
              Back
            </button>
            <button
              className="btn primary"
              onClick={() => {
                setMode("story");
                if (step >= last) {
                  setStep(-1);
                  setPlaying(true);
                } else setPlaying((p) => !p);
              }}
            >
              {playing ? "Pause" : step >= last ? "Replay" : step < 0 ? "Play" : "Resume"}
            </button>
            <button
              className="btn"
              onClick={() => {
                setMode("story");
                setStep((s) => Math.min(last, s + 1));
              }}
              disabled={step >= last}
            >
              Next
            </button>
            <button
              className="btn"
              onClick={() => {
                setPlaying(false);
                setStep(-1);
                setSelected(null);
                setShelf(null);
                setSkill(null);
                setTab("activity");
              }}
              disabled={step < 0}
            >
              Start over
            </button>
            <div className="progress">
              <span className="steps" aria-hidden="true">
                {STORY.map((_, i) => (
                  <i key={i} className={i <= step ? "on" : undefined} />
                ))}
              </span>
              <span className="sr-only">
                Step {step + 1} of {STORY.length}
              </span>
            </div>
          </div>
        </div>
      </main>

      <Panel
        tab={tab}
        setTab={setTab}
        world={world}
        selected={selected}
        skill={skill}
        shelf={shelf ?? SHELVES[0].name}
        onAgent={selectAgent}
        onSkill={selectSkill}
      />
    </div>
  );
}
