"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SHELVES, type FloorId } from "@/lib/company";
import { FLOOR_NAMES, INDOOR } from "@/lib/layout";
import { STORY } from "@/lib/story";
import { useEmotes } from "@/lib/emotes";
import { usePlaces } from "@/lib/wander";
import { stepDuration, worldAt, worldDuring } from "@/lib/world";
import { Handoffs, TaskBoard } from "./TaskBoard";
import { Panel, type Tab } from "./Panel";
import { skyAt } from "@/lib/sky";
import { Sidebar } from "./Sidebar";

const Office3D = dynamic(() => import("./three/Office3D"), {
  ssr: false,
  loading: () => <div className="office3d loading">Opening the office…</div>,
});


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

  const [speed, setSpeed] = useState(1);
  const [phase, setPhase] = useState(1);
  const base = useMemo(() => worldAt(STORY, step), [step]);
  const current = step >= 0 ? STORY[step] : undefined;

  // Each step plays out over its own duration: work lines, handoffs, the clock.
  const phaseRef = useRef(1);
  useEffect(() => {
    if (step < 0 || reducedMotion) {
      phaseRef.current = 1;
      setPhase(1);
      return;
    }
    const total = stepDuration(STORY[step]) / speed;
    const start = performance.now();
    phaseRef.current = 0;
    setPhase(0);
    // A timer, not requestAnimationFrame: the story keeps time even when the 3D view drops frames.
    const id = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / total);
      const q = Math.floor(p * 60) / 60;
      if (q !== phaseRef.current) {
        phaseRef.current = q;
        setPhase(q);
      }
      if (p >= 1) window.clearInterval(id);
    }, 100);
    return () => window.clearInterval(id);
  }, [step, speed, reducedMotion]);

  const world = useMemo(
    () => (step >= 0 ? worldDuring(base, STORY[step], STORY[step + 1], phase) : base),
    [base, step, phase],
  );
  const places = usePlaces(base, !reducedMotion);
  const previous = useMemo(() => (step > 0 ? worldAt(STORY, step - 1) : null), [step]);
  const emotes = useEmotes(base, previous, !reducedMotion);
  const [view, setView] = useState<FloorId | "building">("building");
  const [follow, setFollow] = useState(true);

  // In story mode the camera follows the floor where the action is.
  useEffect(() => {
    if (!follow || mode !== "story") return;
    if (step < 0) {
      setView("building");
      return;
    }
    const floors = new Set(base.focus.map((s) => base.agents[s].at.floor));
    const only = [...floors][0];
    setView(floors.size === 1 && INDOOR.includes(only) ? only : "building");
  }, [base, follow, mode, step]);

  const pickView = useCallback((v: FloorId | "building") => {
    setFollow(false);
    setView(v);
  }, []);
  const last = STORY.length - 1;

  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      setPlaying(false);
      return;
    }
    if (step >= 0 && phase < 1) return;
    const id = window.setTimeout(() => setStep((s) => s + 1), step < 0 ? 400 : 900 / speed);
    return () => window.clearTimeout(id);
  }, [playing, step, last, phase, speed]);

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

  const sky = skyAt(world.clock);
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

        <div className="viewbar" role="group" aria-label="View">
          <button aria-pressed={view === "building"} onClick={() => pickView("building")}>
            Whole building
          </button>
          {INDOOR.map((f) => (
            <button key={f} aria-pressed={view === f} onClick={() => pickView(f)} title={FLOOR_NAMES[f]}>
              {f}
            </button>
          ))}
          <span className="viewname">
            {view === "building" ? "Select a floor to step inside" : FLOOR_NAMES[view]}
            {mode === "story" && follow ? ", camera follows the story" : ""}
          </span>
        </div>

        <TaskBoard world={world} phase={phase} />

        <div className="scene-wrap" style={{ background: `linear-gradient(${sky[0]}, ${sky[1]})` }}>
          <Office3D
            view={view}
            world={world}
            places={places}
            emotes={emotes}
            selected={selected}
            reducedMotion={reducedMotion}
            onSelectAgent={selectAgent}
            onSelectShelf={selectShelf}
            onSelectFloor={pickView}
            phase={phase}
            handoffs={current?.handoffs ?? []}
            handoffKey={step}
            closeUp={mode === "story" && follow}
          />
          <Handoffs phase={phase} handoffs={step >= 0 ? current?.handoffs ?? [] : []} />
          {step >= 0 && (
            <div className="stepbar" aria-hidden="true">
              <i style={{ width: `${phase * 100}%` }} />
            </div>
          )}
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
                setFollow(true);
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
                setFollow(true);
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
                setFollow(true);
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
            <button
              className="btn"
              onClick={() => setSpeed((v) => (v === 1 ? 2 : 1))}
              aria-label={`Playback speed ${speed} times`}
              title="Playback speed"
            >
              {speed}×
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
