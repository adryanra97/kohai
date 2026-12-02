import "./assets";
import { useEffect, useMemo, useState } from "react";
import { useHostContext, usePluginData, usePluginStream, type PluginPageProps, type PluginWidgetProps } from "@paperclipai/plugin-sdk/ui";
import Office3D, { type View } from "@/components/three/Office3D";
import { agentsBySlug } from "@/lib/company";
import { FLOOR_NAMES, INDOOR } from "@/lib/layout";
import { usePlaces } from "@/lib/wander";
import { useEmotes } from "@/lib/emotes";
import officeCss from "@/components/three/office3d.css";
import { OFFICE_DATA_KEY, officeChannel } from "../manifest";
import type { OfficeEvent, OfficeSnapshot } from "../snapshot";
import { toWorld } from "./toWorld";
import type { World } from "@/lib/world";
import pluginCss from "./plugin.css";

const STYLE_ID = "kohai-office-styles";
function useStyles() {
  useEffect(() => {
    if (document.getElementById(STYLE_ID)) return;
    const el = document.createElement("style");
    el.id = STYLE_ID;
    el.textContent = `${pluginCss}\n${officeCss}`;
    document.head.appendChild(el);
  }, []);
}

/** Live snapshot plus the event stream, re-fetching the snapshot after each event. */
function useOffice(companyId: string | null) {
  const { data, loading, error, refresh } = usePluginData<OfficeSnapshot | null>(OFFICE_DATA_KEY, { companyId });
  const stream = usePluginStream<OfficeEvent>(officeChannel(companyId ?? "none"), { companyId: companyId ?? undefined });
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    if (stream.lastEvent) refresh();
    // refresh is stable for a given key; re-run only when a new event lands.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream.lastEvent]);
  useEffect(() => {
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const events = stream.events.slice(-60);
  const world = useMemo(() => (data ? toWorld(data, events, tick) : null), [data, events, tick]);
  return { world, loading, error, connected: stream.connected };
}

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

export function OfficePage({ context }: PluginPageProps) {
  useStyles();
  const { world, loading, error, connected } = useOffice(context.companyId);
  const reduced = useReducedMotion();
  const [view, setView] = useState<View>("building");
  const [selected, setSelected] = useState<string | null>(null);
  const places = usePlaces(world ?? EMPTY, !reduced && !!world);
  const emotes = useEmotes(world ?? EMPTY, null, !reduced && !!world);

  if (error) return <p className="kohai-note">The office could not load: {error.message}</p>;
  if (loading && !world) return <p className="kohai-note">Opening the office…</p>;
  if (!world) return <p className="kohai-note">Pick a company to open its office.</p>;

  const agent = selected ? agentsBySlug[selected] : null;
  const state = selected ? world.agents[selected] : null;

  return (
    <section className="kohai-page" aria-label="Kohai office">
      <header className="kohai-bar">
        <span>{world.caption}</span>
        <span className={connected ? "kohai-live on" : "kohai-live"}>{connected ? "Live" : "Connecting"}</span>
      </header>
      <nav className="kohai-views" aria-label="Floor">
        {(["building", ...INDOOR] as View[]).map((v) => (
          <button key={v} aria-pressed={view === v} onClick={() => setView(v)} title={v === "building" ? "Whole building" : FLOOR_NAMES[v]}>
            {v === "building" ? "Building" : v}
          </button>
        ))}
      </nav>
      <div className="kohai-stage">
        <Office3D
          view={view}
          world={world}
          places={places}
          emotes={emotes}
          selected={selected}
          reducedMotion={reduced}
          onSelectAgent={setSelected}
          onSelectShelf={() => undefined}
          onSelectFloor={setView}
        />
        {agent && state && (
          <aside className="kohai-card">
            <b>{agent.name}</b>
            <span>{agent.title}</span>
            <span>
              {state.status.replace("_", " ")}
              {state.task ? `, on ${state.task}` : ""}
            </span>
            <button onClick={() => setSelected(null)}>Close</button>
          </aside>
        )}
      </div>
      <ol className="kohai-feed" aria-label="Recent activity">
        {world.feed
          .slice(-6)
          .reverse()
          .map((f, i) => (
            <li key={i}>
              <time>{f.clock}</time> {f.text}
            </li>
          ))}
      </ol>
    </section>
  );
}

export function OfficeWidget({ context }: PluginWidgetProps) {
  useStyles();
  const { world, loading } = useOffice(context.companyId);
  if (!world) return <p className="kohai-note">{loading ? "Looking in…" : "No company selected."}</p>;
  const busy = Object.entries(world.agents).filter(([, s]) => s.status === "running");
  return (
    <section className="kohai-widget" aria-label="Office right now">
      <p>{world.caption}</p>
      <ul>
        {busy.slice(0, 5).map(([slug, s]) => (
          <li key={slug}>
            {agentsBySlug[slug]?.name ?? slug}
            {s.task ? ` · ${s.task}` : ""}
          </li>
        ))}
      </ul>
      {busy.length === 0 && <p>Everyone is at their desk, waiting for work.</p>}
    </section>
  );
}

const EMPTY: World = {
  step: 0,
  clock: "00:00",
  caption: "",
  focus: [],
  agents: {},
  issues: {},
  approvals: {},
  feed: [],
};
