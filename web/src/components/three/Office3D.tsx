"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, Line, OrthographicCamera, useAnimations, useGLTF } from "@react-three/drei";
import { createContext, Suspense, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { agentsBySlug, company, SHELVES, type FloorId } from "@/lib/company";
import { FLOOR_NAMES, type Place } from "@/lib/layout";
import {
  APPROVAL_TABLE,
  BUS_STOP,
  DESK3,
  floorY,
  ground,
  LIFT3,
  MEETING_TABLE,
  ROOM_D,
  ROOM_W,
  SOFA,
  SPARE_DESKS,
  STOREY,
  toSpot,
  type Spot3,
} from "@/lib/place3d";
import type { Handoff, World } from "@/lib/world";
import { C, DeskSet, F, FLOOR_Y, Person, Prop, Shell } from "./kit";

/** Office extras (OB, intern, receptionist): labels only when their floor is open. */
function NPC({ f, ...rest }: Parameters<typeof Person>[0] & { f: FloorId }) {
  return <Person {...rest} show={useContext(ViewCtx) === f} />;
}
import {
  ACUnit,
  Bicycle,
  Bonsai,
  Calendar,
  CorkBoard,
  Daruma,
  DeskClutter,
  Ikebana,
  Kamidana,
  Lockers,
  PostBox,
  SteelCabinet,
  TateKanban,
  UtilityPole,
  WallClock,
  WaterServer,
  Kakejiku,
  Lantern,
  LiftDoors,
  ManekiNeko,
  Noren,
  Sakura,
  ShoeLocker,
  Shoji,
  TatamiCorner,
  UmbrellaStand,
  VendingMachine,
  Whiteboard,
} from "./JapaneseProps";

export type View = FloorId | "building";

type Props = {
  view: View;
  world: World;
  places: Record<string, Place>;
  emotes: Record<string, string>;
  selected: string | null;
  reducedMotion: boolean;
  onSelectAgent: (slug: string) => void;
  onSelectShelf: (shelf: string) => void;
  onSelectFloor: (f: FloorId) => void;
  /** 0 to 1 through the current story step. */
  phase?: number;
  handoffs?: Handoff[];
  /** Changes when the step changes, so handoffs fly once per step. */
  handoffKey?: number;
  /** Frame the people in focus instead of the whole floor. */
  closeUp?: boolean;
};

/* ---------- which floors are on screen ---------- */
const ViewCtx = createContext<View>("building");
function shows(view: View, f: FloorId) {
  if (view === "building") return true;
  return f === view || (view === "1F" && f === "GF");
}
const useShown = (f: FloorId) => shows(useContext(ViewCtx), f);

/** Everything sits inside one group shifted so the building's middle is the origin. */
const OFFSET = new THREE.Vector3(-ROOM_W / 2, -STOREY * 3, -ROOM_D / 2);

/* ---------- camera ---------- */
type Goal = { pos: THREE.Vector3; target: THREE.Vector3; zoom: number };

type Box2 = { x0: number; x1: number; z0: number; z1: number };

function goalFor(view: View, width: number, height: number, near?: Box2 | null): Goal {
  const building = view === "building";
  const yaw = building ? 0.6 : 0.68;
  const elev = building ? 0.36 : 0.6;
  let min: THREE.Vector3;
  let max: THREE.Vector3;
  if (building) {
    min = new THREE.Vector3(-2.2, -0.3, 0);
    max = new THREE.Vector3(ROOM_W + 2.0, floorY("RF") + 1.5, ROOM_D + 4.5);
  } else {
    const y = floorY(view);
    if (near) {
      min = new THREE.Vector3(near.x0, y - 0.25, near.z0);
      max = new THREE.Vector3(near.x1, y + 1.5, near.z1);
    } else {
      min = new THREE.Vector3(0, y - 0.25, 0);
      max = new THREE.Vector3(ROOM_W, y + 1.3, ROOM_D + (view === "1F" ? 2.6 : 0.2));
    }
  }
  min.add(OFFSET);
  max.add(OFFSET);
  const center = min.clone().add(max).multiplyScalar(0.5);
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev));
  const cam = new THREE.OrthographicCamera();
  cam.position.copy(center).addScaledVector(dir, 40);
  cam.lookAt(center);
  cam.updateMatrixWorld();
  const inv = cam.matrixWorld.clone().invert();
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const x of [min.x, max.x])
    for (const y of [min.y, max.y])
      for (const z of [min.z, max.z]) {
        const v = new THREE.Vector3(x, y, z).applyMatrix4(inv);
        x0 = Math.min(x0, v.x);
        x1 = Math.max(x1, v.x);
        y0 = Math.min(y0, v.y);
        y1 = Math.max(y1, v.y);
      }
  // Re-centre on the box as the camera sees it.
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const target = center.clone().addScaledVector(right, (x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2);
  const zoom = Math.min(width / (x1 - x0), height / (y1 - y0)) * (building ? 0.98 : 1.0);
  return { pos: target.clone().addScaledVector(dir, 40), target, zoom };
}

/** A box around the people in focus, padded, at least a few desks wide, inside the room. */
function nearBox(spots: Spot3[]): Box2 | null {
  if (!spots.length) return null;
  const xs = spots.map((s) => s.x);
  const zs = spots.map((s) => s.z);
  let x0 = Math.min(...xs) - 1.3, x1 = Math.max(...xs) + 1.3;
  let z0 = Math.min(...zs) - 1.4, z1 = Math.max(...zs) + 1.0;
  const grow = (a: number, b: number, min: number): [number, number] => {
    const pad = Math.max(0, min - (b - a)) / 2;
    return [a - pad, b + pad];
  };
  [x0, x1] = grow(x0, x1, 4.6);
  [z0, z1] = grow(z0, z1, 3.6);
  const fit = (a: number, b: number, lo: number, hi: number): [number, number] => {
    if (a < lo) [a, b] = [lo, b + (lo - a)];
    if (b > hi) [a, b] = [a - (b - hi), hi];
    return [Math.max(lo, a), Math.min(hi, b)];
  };
  [x0, x1] = fit(x0, x1, 0, ROOM_W);
  [z0, z1] = fit(z0, z1, 0, ROOM_D);
  return { x0, x1, z0, z1 };
}

function CameraRig({ view, reduced, near }: { view: View; reduced: boolean; near: Box2 | null }) {
  const { camera, size } = useThree();
  const key = near ? `${near.x0.toFixed(2)},${near.x1.toFixed(2)},${near.z0.toFixed(2)},${near.z1.toFixed(2)}` : "";
  const goal = useMemo(
    () => goalFor(view, size.width, size.height, near),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, size.width, size.height, key],
  );
  const look = useRef<THREE.Vector3 | null>(null);
  useFrame((_, dt) => {
    const cam = camera as THREE.OrthographicCamera;
    const first = look.current === null;
    const k = reduced || first ? 1 : 1 - Math.exp(-dt * 3.5);
    if (first) look.current = goal.target.clone();
    cam.position.lerp(goal.pos, k);
    look.current!.lerp(goal.target, k);
    cam.lookAt(look.current!);
    cam.zoom += (goal.zoom - cam.zoom) * k;
    cam.updateProjectionMatrix();
  });
  return null;
}

/* ---------- small pieces ---------- */
function Box({ p, s, c, glow, r = 0 }: { p: [number, number, number]; s: [number, number, number]; c: string; glow?: number; r?: number }) {
  return (
    <mesh position={p} rotation={[0, r, 0]} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} emissive={glow ? c : "#000"} emissiveIntensity={glow ?? 0} flatShading roughness={0.85} />
    </mesh>
  );
}

function Sign({ f, p, ja, en, small }: { f: FloorId; p: [number, number, number]; ja?: string; en: string; small?: boolean }) {
  // Html stays mounted and is hidden with CSS: unmounting drei Html while the
  // view changes can race with React's own DOM cleanup.
  const show = useShown(f);
  return (
    <Html transform position={p} distanceFactor={3.2} zIndexRange={[5, 0]} style={{ display: show ? undefined : "none" }}>
      <div className={`sign3d${small ? " small" : ""}`}>
        {ja && <b>{ja}</b>}
        <span>{en}</span>
      </div>
    </Html>
  );
}

function Table({ x, z, w = 1.3, d = 0.62, color = "#9a6a45" }: { x: number; z: number; w?: number; d?: number; color?: string }) {
  return (
    <group position={[x, FLOOR_Y, z]}>
      <Box p={[0, 0.39, 0]} s={[w, 0.05, d]} c={color} />
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <Box key={i} p={[(sx * (w - 0.1)) / 2, 0.19, (sz * (d - 0.1)) / 2]} s={[0.05, 0.38, 0.05]} c="#5b3a26" />
      ))}
    </group>
  );
}

/** A desk chair turned to face `face` (0 = towards the front of the room). */
function Chair({ x, z, face }: { x: number; z: number; face: number }) {
  return <Prop name="chairDesk" position={[x + 0.07 * Math.cos(face), 0, z - 0.05 * Math.cos(face)]} rotation={face} />;
}

/** A floor with its slab, walls, lift and the floor's name. */
function Storey({
  f,
  windows,
  door,
  floorColor,
  onSelectFloor,
  children,
}: {
  f: FloorId;
  windows: number[];
  door?: number;
  floorColor?: string;
  onSelectFloor: (f: FloorId) => void;
  children: ReactNode;
}) {
  const view = useContext(ViewCtx);
  const visible = shows(view, f);
  return (
    <group position={[0, floorY(f), 0]} visible={visible}>
      {/* slab and the facade edge between floors */}
      <mesh position={[ROOM_W / 2, -0.13, ROOM_D / 2]} receiveShadow castShadow>
        <boxGeometry args={[ROOM_W + 0.2, 0.26, ROOM_D + 0.2]} />
        <meshStandardMaterial color={f === "1F" ? "#5a4636" : "#e8dcc6"} flatShading />
      </mesh>
      <Shell w={ROOM_W} d={ROOM_D} windows={windows} door={door} solid floorColor={floorColor}>
        <LiftDoors p={[LIFT3.x, FLOOR_Y, 0.08]} />
        {children}
      </Shell>
      <Html position={[-0.35, 0.7, ROOM_D]} center zIndexRange={[20, 0]} style={{ display: view === "building" ? undefined : "none" }}>
        <button className="floorchip3d" onClick={() => onSelectFloor(f)} tabIndex={-1}>
          <b>{f}</b> {FLOOR_NAMES[f]}
        </button>
      </Html>
    </group>
  );
}

function Desks({ f, lit }: { f: FloorId; lit: Set<string> }) {
  const mine = Object.entries(DESK3).filter(([slug]) => agentsBySlug[slug]?.floor === f);
  return (
    <>
      {mine.map(([slug, d], i) => (
        <group key={slug}>
          <DeskSet x={d.x} z={d.z} rot={d.rot} lit={lit.has(slug)} tray={i % 2 === 0} />
          <group position={[d.x, 0, d.z]} rotation={[0, d.rot, 0]}>
            <DeskClutter seed={i + slug.length} />
          </group>
        </group>
      ))}
      {(SPARE_DESKS[f] ?? []).map((d, i) => (
        <DeskSet key={`spare${i}`} x={d.x} z={d.z} rot={d.rot} tray={i === 1} />
      ))}
    </>
  );
}

/* ---------- floors ---------- */
type FloorProps = { lit: Set<string>; onSelectFloor: (f: FloorId) => void };
const PI = Math.PI;

function Executive({ lit, onSelectFloor, waiting, stamp }: FloorProps & { waiting: number; stamp?: string }) {
  const show = useShown("6F");
  const t = APPROVAL_TABLE;
  return (
    <Storey f="6F" windows={[2, 4, 6]} onSelectFloor={onSelectFloor} floorColor="#a5714b">
      <Desks f="6F" lit={lit} />
      <Prop name="bookcaseClosedWide" position={[1.4, 0, 0.45]} />
      <Kakejiku p={[3.1, 0.85, 0.09]} />
      <Prop name="lampSquareFloor" position={[4.4, 0, 0.5]} />
      {/* the board's approval room */}
      <Shoji p={[5.1, FLOOR_Y, 3.2]} w={3.0} r={PI / 2} />
      <Prop name="rugRectangle" position={[5.6, 0.005, 3.5]} />
      <Table x={t.x} z={t.z} w={1.5} />
      <Chair x={t.x} z={t.z - 0.55} face={0} />
      <Box p={[t.x - 0.35, FLOOR_Y + 0.45, t.z + 0.05]} s={[0.22, 0.04, 0.16]} c="#8a90a6" />
      <Box p={[t.x + 0.4, FLOOR_Y + 0.44, t.z]} s={[0.12, 0.03, 0.1]} c="#d8432f" glow={0.4} />
      <mesh position={[t.x + 0.4, FLOOR_Y + 0.52, t.z]} castShadow>
        <cylinderGeometry args={[0.025, 0.03, 0.12, 8]} />
        <meshStandardMaterial color="#2a2238" />
      </mesh>
      <Prop name="pottedPlant" position={[7.6, 0, 0.6]} />
      {/* sitting corner for visitors */}
      <Prop name="rugRound" position={[1.4, 0.005, 5.9]} />
      <Prop name="loungeSofa" position={[0.5, 0, 4.9]} rotation={PI / 2} />
      <Prop name="tableCoffee" position={[2.0, 0, 5.7]} />
      <Prop name="loungeChair" position={[2.9, 0, 5.2]} rotation={-PI / 2} />
      <Prop name="pottedPlant" position={[7.5, 0, 6.4]} />
      <Sakura p={[4.6, FLOOR_Y, 6.3]} s={0.9} />
      <Daruma p={[2.25, 0.43, 1.72]} s={1.2} />
      <Kamidana p={[4.6, 1.05, 0.02]} />
      <WallClock p={[0.04, 1.0, 2.6]} r={PI / 2} />
      <Calendar p={[3.75, 0.85, 0.07]} />
      <SteelCabinet p={[0.25, FLOOR_Y, 3.3]} r={PI / 2} />
      <SteelCabinet p={[0.25, FLOOR_Y, 3.75]} r={PI / 2} tall />
      <TatamiCorner p={[5.7, FLOOR_Y, 4.7]} w={2} d={2} />
      <Shoji p={[5.67, FLOOR_Y, 6.7]} w={1.4} r={PI / 2} />
      <Bonsai p={[7.55, FLOOR_Y, 4.2]} />
      <WaterServer p={[4.6, FLOOR_Y, 3.9]} />
      <Prop name="coatRackStanding" position={[4.0, 0, 6.5]} />
      <Sign f="6F" p={[t.x, 1.0, 0.1]} ja="承認" en="Board approvals" />
      <Html position={[t.x - 0.35, 0.75, t.z]} center zIndexRange={[15, 0]}>
        {show && waiting > 0 && <div className="inbox3d">{waiting} waiting for you</div>}
      </Html>
      <Html position={[t.x, 0.7, t.z + 0.1]} center zIndexRange={[30, 0]}>
        {show && stamp && (
          <div key={stamp} className="hanko3d">
            承認
          </div>
        )}
      </Html>
    </Storey>
  );
}

function Blink({ p, color, speed }: { p: [number, number, number]; color: string; speed: number }) {
  const ref = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.emissiveIntensity = Math.sin(clock.elapsedTime * speed) > 0 ? 1.4 : 0.2;
  });
  return (
    <mesh position={p}>
      <boxGeometry args={[0.05, 0.03, 0.01]} />
      <meshStandardMaterial ref={ref} color={color} emissive={color} />
    </mesh>
  );
}

function ServerRack({ x }: { x: number }) {
  return (
    <group position={[x, FLOOR_Y, 0.4]}>
      <Box p={[0, 0.58, 0]} s={[0.5, 1.16, 0.5]} c="#2a2f45" />
      {Array.from({ length: 6 }).map((_, i) => (
        <group key={i}>
          <Box p={[0, 0.2 + i * 0.16, 0.252]} s={[0.42, 0.1, 0.01]} c="#3b4160" />
          <Blink p={[-0.14, 0.2 + i * 0.16, 0.26]} color={i % 3 ? "#5fe0a8" : "#f3b54a"} speed={2 + ((i * 7 + x * 3) % 5)} />
        </group>
      ))}
    </group>
  );
}

function DataAI({ lit, onSelectFloor }: FloorProps) {
  const bars = [0.35, 0.55, 0.42, 0.7, 0.5, 0.62];
  return (
    <Storey f="4F" windows={[1, 3, 5]} onSelectFloor={onSelectFloor} floorColor="#9c7656">
      <Desks f="4F" lit={lit} />
      {/* wall dashboard */}
      <Box p={[3.0, 1.0, 0.07]} s={[1.6, 0.62, 0.04]} c="#1b2034" />
      {bars.map((h, i) => (
        <Box key={i} p={[2.45 + i * 0.22, 0.75 + h / 4, 0.1]} s={[0.12, h / 2, 0.01]} c={i % 2 ? "#5fb3a8" : "#f3b54a"} glow={0.7} />
      ))}
      <ServerRack x={6.6} />
      <ServerRack x={7.25} />
      <Box p={[6.9, 0.03, 1.6]} s={[1.3, 0.04, 1.0]} c="#3b4160" />
      <Prop name="cardboardBoxClosed" position={[7.3, 0, 2.4]} />
      <Prop name="kitchenCoffeeMachine" position={[5.4, 0, 0.45]} />
      <VendingMachine p={[0.32, FLOOR_Y, 3.4]} r={PI / 2} color="#3f6fb8" />
      <Prop name="pottedPlant" position={[0.5, 0, 6.3]} />
      <Prop name="pottedPlant" position={[7.5, 0, 6.3]} />
      {/* stand-up spot */}
      <Prop name="tableRound" position={[6.4, 0, 4.9]} />
      <Prop name="stoolBar" position={[6.0, 0, 5.4]} />
      <Prop name="stoolBar" position={[6.9, 0, 5.5]} />
      <SteelCabinet p={[0.25, FLOOR_Y, 4.6]} r={PI / 2} />
      <SteelCabinet p={[0.25, FLOOR_Y, 5.05]} r={PI / 2} />
      <SteelCabinet p={[0.25, FLOOR_Y, 5.5]} r={PI / 2} tall />
      <WallClock p={[5.0, 1.1, 0.05]} />
      <Calendar p={[4.3, 0.85, 0.07]} />
      <CorkBoard p={[0.04, 0.9, 2.2]} r={PI / 2} w={0.7} />
      <WaterServer p={[2.2, FLOOR_Y, 6.4]} />
      <Copier x={7.55} z={3.6} r={-PI / 2} />
    </Storey>
  );
}

function Engineering({ lit, onSelectFloor }: FloorProps) {
  return (
    <Storey f="3F" windows={[1, 3, 5]} onSelectFloor={onSelectFloor}>
      <Desks f="3F" lit={lit} />
      <Kakejiku p={[3.0, 0.85, 0.09]} />
      <Prop name="bookcaseClosedWide" position={[4.1, 0, 0.45]} />
      <TatamiCorner p={[5.8, FLOOR_Y, 0.12]} w={2} d={2} />
      <Shoji p={[5.77, FLOOR_Y, 1.45]} w={1.3} r={PI / 2} />
      <Whiteboard p={[6.4, FLOOR_Y, 3.6]} r={-0.4} />
      <VendingMachine p={[0.32, FLOOR_Y, 2.7]} r={PI / 2} />
      <VendingMachine p={[0.32, FLOOR_Y, 3.25]} r={PI / 2} color="#3f6fb8" />
      <Sakura p={[0.55, FLOOR_Y, 6.4]} />
      <Prop name="trashcan" position={[5.6, 0, 4.6]} />
      <Prop name="cardboardBoxClosed" position={[7.2, 0, 6.0]} />
      <Prop name="cardboardBoxClosed" position={[7.5, 0, 6.1]} rotation={0.4} />
      <Prop name="cardboardBoxClosed" position={[7.35, 0.25, 6.05]} rotation={0.2} />
      <Prop name="pottedPlant" position={[7.6, 0, 4.2]} />
      <WallClock p={[2.0, 1.05, 0.05]} />
      <Calendar p={[0.04, 0.85, 1.8]} r={PI / 2} />
      <SteelCabinet p={[7.6, FLOOR_Y, 2.8]} r={-PI / 2} tall />
      <SteelCabinet p={[7.6, FLOOR_Y, 3.25]} r={-PI / 2} />
      <Prop name="coatRackStanding" position={[0.45, 0, 4.1]} />
      <WaterServer p={[5.3, FLOOR_Y, 0.35]} />
      <Copier x={6.9} z={4.6} r={-PI / 2} />
      <Daruma p={[5.4, 0.43, 2.75]} />
      <NPC f="3F" model="male-f" label="OB" start={[1.2, 5.9]} carry="cart" plan={[
        { to: [4.4, 5.9], then: "interact-right", wait: 2600, face: PI, say: "Ocha dozo" },
        { to: [6.8, 5.4], then: "idle", wait: 900 },
        { to: [5.4, 2.6], then: "idle", wait: 1500, face: PI / 2 },
        { to: [1.2, 5.9], then: "idle", wait: 3500, face: PI / 2 },
      ]} />
      <Cat />
    </Storey>
  );
}

function Analysis({ lit, onSelectFloor }: FloorProps) {
  const t = MEETING_TABLE;
  return (
    <Storey f="2F" windows={[1, 3, 5, 7]} onSelectFloor={onSelectFloor} floorColor="#b8865d">
      <Desks f="2F" lit={lit} />
      <Prop name="pottedPlant" position={[0.5, 0, 6.3]} />
      <Prop name="bookcaseOpen" position={[0.3, 0, 3.4]} rotation={PI / 2} />
      {/* kaigishitsu */}
      <Shoji p={[5.0, FLOOR_Y, 3.5]} w={3.3} r={PI / 2} />
      <Table x={t.x} z={t.z} w={2.1} d={0.8} color="#c9a06f" />
      <Chair x={5.9} z={1.32} face={0} />
      <Chair x={7.1} z={1.32} face={0} />
      <Chair x={5.9} z={2.7} face={PI} />
      <Chair x={7.1} z={2.7} face={PI} />
      <Box p={[t.x - 0.3, FLOOR_Y + 0.43, t.z]} s={[0.2, 0.02, 0.28]} c="#fffaf0" />
      <Box p={[t.x + 0.25, FLOOR_Y + 0.43, t.z + 0.05]} s={[0.2, 0.02, 0.28]} c="#fffaf0" r={0.3} />
      <Whiteboard p={[7.7, FLOOR_Y, 2.0]} r={-PI / 2} />
      <Prop name="plantSmall2" position={[7.6, 0, 0.3]} />
      <Ikebana p={[t.x, FLOOR_Y + 0.42, t.z - 0.12]} />
      <WallClock p={[3.7, 1.05, 0.05]} />
      <CorkBoard p={[2.3, 0.9, 0.05]} />
      <Calendar p={[0.04, 0.9, 1.8]} r={PI / 2} />
      <SteelCabinet p={[0.25, FLOOR_Y, 4.6]} r={PI / 2} />
      <SteelCabinet p={[0.25, FLOOR_Y, 5.05]} r={PI / 2} tall />
      <Copier x={5.9} z={4.3} />
      <Box p={[6.75, FLOOR_Y + 0.2, 4.3]} s={[0.5, 0.4, 0.4]} c="#b9bdc8" />
      <Box p={[6.75, FLOOR_Y + 0.42, 4.3]} s={[0.3, 0.04, 0.22]} c="#fffaf0" />
      <Prop name="loungeSofa" position={[6.2, 0, 5.6]} rotation={-PI / 2} />
      <Prop name="tableCoffee" position={[5.9, 0, 6.35]} />
      <Prop name="pottedPlant" position={[7.6, 0, 6.5]} />
      <Bonsai p={[5.2, FLOOR_Y, 3.9]} />
      <WaterServer p={[3.8, FLOOR_Y, 6.5]} />
      <Sign f="2F" p={[t.x, 1.05, 0.1]} ja="会議室" en="Meeting room" />
      {/* design corner */}
      <Prop name="rugRectangle" position={[2.0, 0.005, 5.6]} />
      <Table x={2.8} z={4.6} w={1.2} color="#e9e1cf" />
      <Box p={[2.6, FLOOR_Y + 0.43, 4.6]} s={[0.34, 0.01, 0.24]} c="#f2adc2" />
      <Box p={[3.0, FLOOR_Y + 0.43, 4.55]} s={[0.3, 0.01, 0.22]} c="#a8d4f0" />
      <NPC f="2F" model="female-f" label="Intern" start={[1.0, 6.2]} carry="box" plan={[
        { to: [5.0, 6.0], then: "pick-up", wait: 1800, face: PI, say: "Copies for the kickoff" },
        { to: [1.0, 6.2], then: "idle", wait: 4000, face: -PI / 2 },
      ]} />
    </Storey>
  );
}

function Quality({ lit, onSelectFloor }: FloorProps) {
  return (
    <Storey f="5F" windows={[1, 3, 6]} onSelectFloor={onSelectFloor} floorColor="#a87b58">
      <Desks f="5F" lit={lit} />
      <Prop name="bookcaseClosedWide" position={[4.5, 0, 0.45]} tint={{ wood: { color: "#3b3f55" } }} />
      <Whiteboard p={[1.4, FLOOR_Y, 3.6]} r={0.3} />
      {/* test bench */}
      <Table x={6.4} z={1.6} w={1.6} color="#8a90a6" />
      <Prop name="laptop" position={[5.8, 0.43, 1.75]} />
      <Prop name="laptop" position={[6.5, 0.43, 1.75]} />
      <Prop name="computerScreen" position={[6.9, 0.43, 1.45]} />
      <Table x={6.4} z={3.4} w={1.6} color="#8a90a6" />
      <Prop name="laptop" position={[6.0, 0.43, 3.55]} />
      <Prop name="radio" position={[6.9, 0.43, 3.3]} />
      <Prop name="pottedPlant" position={[7.6, 0, 6.4]} />
      <Sakura p={[0.6, FLOOR_Y, 6.3]} s={0.9} />
      <Prop name="kitchenFridgeSmall" position={[3.6, 0, 6.6]} />
      <Lockers p={[0.25, FLOOR_Y, 2.3]} r={PI / 2} />
      <CorkBoard p={[2.75, 0.9, 0.05]} />
      <WallClock p={[5.3, 1.05, 0.05]} />
      <Calendar p={[0.04, 0.85, 3.2]} r={PI / 2} />
      <SteelCabinet p={[7.6, FLOOR_Y, 4.6]} r={-PI / 2} />
      <SteelCabinet p={[7.6, FLOOR_Y, 5.05]} r={-PI / 2} tall />
      <WaterServer p={[4.4, FLOOR_Y, 6.5]} />
      <Prop name="plantSmall1" position={[2.4, 0, 0.3]} />
    </Storey>
  );
}

function Lobby({ onSelectFloor, onSelectShelf }: { onSelectFloor: (f: FloorId) => void; onSelectShelf: (s: string) => void }) {
  const show = useShown("1F");
  const [hover, setHover] = useState<number | null>(null);
  const x0 = 2.35;
  return (
    <Storey f="1F" windows={[]} door={5} onSelectFloor={onSelectFloor} floorColor="#c49064">
      <Noren p={[0.09, FLOOR_Y, 5.95]} r={PI / 2} />
      <ShoeLocker p={[0.32, FLOOR_Y, 3.9]} r={PI / 2} />
      <UmbrellaStand p={[0.35, FLOOR_Y, 6.6]} />
      <Lantern p={[0.55, 1.2, 4.6]} />
      <Lantern p={[0.55, 1.2, 6.6]} />
      <Kakejiku p={[0.09, 0.85, 1.4]} r={PI / 2} />
      {/* reception */}
      <Box p={[2.8, 0.3, 2.9]} s={[1.6, 0.5, 0.45]} c="#9a6a45" />
      <Box p={[2.8, 0.57, 2.9]} s={[1.7, 0.04, 0.55]} c="#f1e8d8" />
      <ManekiNeko p={[2.25, 0.59, 2.95]} r={0.3} />
      <Prop name="lampRoundTable" position={[3.4, 0.54, 2.82]} />
      <Ikebana p={[2.9, 0.59, 3.0]} />
      <WallClock p={[0.04, 1.1, 2.0]} r={PI / 2} />
      <Box p={[0.75, FLOOR_Y + 0.005, 5.5]} s={[0.9, 0.01, 0.9]} c="#4a5a6e" />
      <Bonsai p={[1.6, FLOOR_Y, 0.4]} />
      <Prop name="pottedPlant" position={[5.4, 0, 6.5]} />
      {/* skill library, one shelf per bookcase */}
      {SHELVES.map((shelf, i) => (
        <group
          key={shelf.name}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            onSelectShelf(shelf.name);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(i);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setHover(null);
            document.body.style.cursor = "";
          }}
        >
          <Prop name="bookcaseClosedWide" position={[x0 + i * 0.8, 0, 0.45]} tint={hover === i ? { wood: { color: "#d9a06a" } } : undefined} />
          <Prop name="books" position={[x0 + 0.06 + i * 0.8, 0.79, 0.3]} />
        </group>
      ))}
      <Html position={[x0 + 0.4 + (hover ?? 0) * 0.8, 1.2, 0.4]} center zIndexRange={[25, 0]}>
        {show && hover !== null && <div className="tag3d">{SHELVES[hover].name} shelf</div>}
      </Html>
      {/* waiting area */}
      <Prop name="loungeSofa" position={[SOFA.x, 0, SOFA.z]} rotation={-PI / 2} />
      <Prop name="tableCoffee" position={[SOFA.x - 0.3, 0, SOFA.z + 0.75]} />
      <Prop name="rugRound" position={[SOFA.x - 0.85, 0.005, SOFA.z + 1.05]} />
      <Prop name="loungeChair" position={[SOFA.x - 1.1, 0, SOFA.z - 0.2]} rotation={PI / 2} />
      <Prop name="pottedPlant" position={[7.6, 0, 6.5]} />
      <Prop name="pottedPlant" position={[7.6, 0, 2.6]} />
      <Sakura p={[4.4, FLOOR_Y, 5.2]} s={1.15} />
      <VendingMachine p={[0.32, FLOOR_Y, 2.6]} r={PI / 2} />
      <Sign f="1F" p={[2.8, 1.25, 3.0]} ja="未来" en="Mirai K.K." />
      <Sign f="1F" p={[x0 + 2.4, 1.15, 0.1]} en="Skill library" small />
      <NPC f="1F" model="female-a" label="Receptionist" start={[2.8, 2.35]} plan={[
        { to: [2.8, 2.35], then: "idle", wait: 6000, face: 0, say: "Irasshaimase!" },
        { to: [2.8, 2.35], then: "emote-yes", wait: 1600, face: 0 },
      ]} />
      <NPC f="1F" model="male-b" label="Staff" start={[1.4, 6.2]} plan={[
        { to: [LIFT3.x + 0.3, 0.9], then: "idle", wait: 1600, face: PI, say: "Ohayou!" },
        { to: [2.2, 3.8], then: "emote-yes", wait: 1600, face: PI },
        { to: [1.4, 6.2], then: "idle", wait: 4500, face: -PI / 2 },
      ]} />
    </Storey>
  );
}

function Roof() {
  const shown = useContext(ViewCtx) === "building";
  return (
    <group position={[0, floorY("RF"), 0]} visible={shown}>
      <mesh position={[ROOM_W / 2, -0.13, ROOM_D / 2]} receiveShadow castShadow>
        <boxGeometry args={[ROOM_W + 0.2, 0.26, ROOM_D + 0.2]} />
        <meshStandardMaterial color="#e8dcc6" flatShading />
      </mesh>
      <mesh position={[ROOM_W / 2, 0.01, ROOM_D / 2]} receiveShadow>
        <boxGeometry args={[ROOM_W, 0.02, ROOM_D]} />
        <meshStandardMaterial color="#9a9aa6" />
      </mesh>
      <Box p={[ROOM_W / 2, 0.15, 0.05]} s={[ROOM_W, 0.3, 0.1]} c="#d8ccb6" />
      <Box p={[0.05, 0.15, ROOM_D / 2]} s={[0.1, 0.3, ROOM_D]} c="#d8ccb6" />
      <Box p={[ROOM_W / 2, 0.08, ROOM_D - 0.05]} s={[ROOM_W, 0.16, 0.1]} c="#d8ccb6" />
      <Box p={[ROOM_W - 0.05, 0.08, ROOM_D / 2]} s={[0.1, 0.16, ROOM_D]} c="#d8ccb6" />
      <Box p={[LIFT3.x + 0.1, 0.65, 0.65]} s={[1.0, 1.3, 1.0]} c="#c9bda6" />
      <Box p={[LIFT3.x + 0.1, 0.5, 1.16]} s={[0.5, 0.9, 0.02]} c="#8a90a6" />
      <mesh position={[6.9, 0.75, 1.2]} castShadow>
        <cylinderGeometry args={[0.55, 0.55, 1.1, 16]} />
        <meshStandardMaterial color="#8fb3c9" flatShading />
      </mesh>
      <VendingMachine p={[2.6, 0, 0.35]} />
      <Box p={[4.2, 0.2, 2.6]} s={[1.4, 0.06, 0.4]} c="#9a6a45" />
      <Box p={[4.2, 0.1, 2.6]} s={[1.3, 0.2, 0.08]} c="#5b3a26" />
      <Prop name="pottedPlant" position={[5.4, -FLOOR_Y, 0.6]} />
      <Prop name="pottedPlant" position={[1.4, -FLOOR_Y, 6.2]} />
      <Prop name="pottedPlant" position={[6.8, -FLOOR_Y, 6.2]} />
      {/* small rooftop garden */}
      <Box p={[5.6, 0.1, 5.4]} s={[2.2, 0.2, 1.2]} c="#7a5a3e" />
      <Box p={[5.6, 0.21, 5.4]} s={[2.1, 0.03, 1.1]} c="#7fae6a" />
      <Box p={[ROOM_W / 2 - 1.3, 1.1, 0.2]} s={[2.6, 0.9, 0.12]} c="#2d3e6e" />
      <Box p={[ROOM_W / 2 - 2.3, 0.35, 0.2]} s={[0.08, 0.7, 0.08]} c="#5b3a26" />
      <Box p={[ROOM_W / 2 - 0.3, 0.35, 0.2]} s={[0.08, 0.7, 0.08]} c="#5b3a26" />
      <Html transform position={[ROOM_W / 2 - 1.3, 1.1, 0.27]} distanceFactor={3.2} zIndexRange={[5, 0]}>
        {shown && <div className="roofsign3d">未来株式会社</div>}
      </Html>
      <Html position={[-0.35, 0.5, ROOM_D]} center zIndexRange={[20, 0]}>
        {shown && <span className="floorchip3d quiet">RF Rooftop</span>}
      </Html>
    </group>
  );
}

/* ---------- the neighbourhood ---------- */
const facadeCache = new Map<string, { map: THREE.Texture; glow: THREE.Texture }>();
/** Window grid on a canvas: one texture for the wall, one for the lit windows. */
function facade(wall: string, cols: number, rows: number, seed: number) {
  const key = `${wall}${cols}x${rows}:${seed}`;
  const hit = facadeCache.get(key);
  if (hit) return hit;
  const cw = cols * 24;
  const ch = rows * 30;
  const a = document.createElement("canvas");
  const b = document.createElement("canvas");
  a.width = b.width = cw;
  a.height = b.height = ch;
  const g = a.getContext("2d")!;
  const h = b.getContext("2d")!;
  g.fillStyle = wall;
  g.fillRect(0, 0, cw, ch);
  h.fillStyle = "#000";
  h.fillRect(0, 0, cw, ch);
  let r = seed;
  const rand = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const lit = rand() < 0.45;
      g.fillStyle = lit ? "#ffe2a8" : "#41506e";
      g.fillRect(x * 24 + 5, y * 30 + 7, 14, 17);
      if (lit) {
        h.fillStyle = "#ffcf7a";
        h.fillRect(x * 24 + 5, y * 30 + 7, 14, 17);
      }
    }
  const map = new THREE.CanvasTexture(a);
  const glow = new THREE.CanvasTexture(b);
  map.colorSpace = glow.colorSpace = THREE.SRGBColorSpace;
  const out = { map, glow };
  facadeCache.set(key, out);
  return out;
}

function Tower({ x, z, w, d, h, color, seed, sign }: { x: number; z: number; w: number; d: number; h: number; color: string; seed: number; sign?: string }) {
  const tex = facade(color, Math.max(2, Math.round(w * 2.2)), Math.max(2, Math.round(h * 1.6)), seed);
  const side = facade(color, Math.max(2, Math.round(d * 2.2)), Math.max(2, Math.round(h * 1.6)), seed + 7);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]} receiveShadow>
        <boxGeometry args={[w, h, d]} />
        {/* +x, -x, +y, -y, +z, -z */}
        <meshStandardMaterial attach="material-0" map={side.map} emissiveMap={side.glow} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.9} />
        <meshStandardMaterial attach="material-1" map={side.map} emissiveMap={side.glow} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.9} />
        <meshStandardMaterial attach="material-2" color="#8d8a96" />
        <meshStandardMaterial attach="material-3" color="#8d8a96" />
        <meshStandardMaterial attach="material-4" map={tex.map} emissiveMap={tex.glow} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.9} />
        <meshStandardMaterial attach="material-5" map={tex.map} emissiveMap={tex.glow} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.9} />
      </mesh>
      {/* roof clutter */}
      <Box p={[w * 0.2, h + 0.25, -d * 0.15]} s={[w * 0.3, 0.5, d * 0.3]} c="#a6a2ae" />
      <mesh position={[-w * 0.22, h + 0.35, d * 0.15]}>
        <cylinderGeometry args={[0.3, 0.3, 0.7, 10]} />
        <meshStandardMaterial color="#9fb7c9" flatShading />
      </mesh>
      {sign && (
        <Box p={[0, h * 0.82, d / 2 + 0.04]} s={[Math.min(w * 0.7, 2.4), 0.5, 0.06]} c={sign} glow={0.5} />
      )}
    </group>
  );
}

function Car({ lane, speed, color, offset }: { lane: number; speed: number; color: string; offset: number }) {
  const ref = useRef<THREE.Group>(null);
  const span = ROOM_W + 30;
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = (clock.elapsedTime * speed + offset) % span;
    g.position.x = speed > 0 ? -15 + t : ROOM_W + 15 - t;
  });
  const dir = speed > 0 ? 1 : -1;
  return (
    <group ref={ref} position={[0, 0, lane]}>
      <group scale={[dir, 1, 1]}>
        <Box p={[0, 0.17, 0]} s={[1.0, 0.22, 0.48]} c={color} />
        <Box p={[-0.05, 0.36, 0]} s={[0.55, 0.2, 0.42]} c="#e9eef5" />
        <Box p={[0.51, 0.17, 0]} s={[0.02, 0.08, 0.36]} c="#fff3c4" glow={0.8} />
        {[-0.32, 0.32].map((x) =>
          [-0.24, 0.24].map((z) => (
            <mesh key={`${x}${z}`} position={[x, 0.07, z]} rotation={[PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 0.06, 10]} />
              <meshStandardMaterial color="#2a2238" />
            </mesh>
          )),
        )}
      </group>
    </group>
  );
}

function Neighbourhood() {
  const view = useContext(ViewCtx);
  const shown = view === "building";
  const road = ROOM_D + 3.6;
  const right = ROOM_W + 4.2;
  return (
    <group visible={shown}>
      {/* ground */}
      <mesh position={[ROOM_W / 2, -0.12, ROOM_D / 2 - 4]} receiveShadow>
        <boxGeometry args={[60, 0.04, 34]} />
        <meshStandardMaterial color="#7d8a6c" />
      </mesh>
      {/* left: an izakaya building; right: a konbini with offices above */}
      <Tower x={-4.6} z={3.6} w={5.2} d={6} h={9} color="#c9b8a3" seed={11} />
      <Tower x={right} z={3.8} w={4.6} d={6} h={6.6} color="#b8a7c9" seed={37} />
      {/* behind: taller office towers */}
      <Tower x={-2} z={-6} w={6} d={5} h={19} color="#8e9bb3" seed={53} sign="#2e7d5b" />
      <Tower x={6} z={-7} w={7} d={6} h={15} color="#b9a58f" seed={61} />
      <Tower x={14.5} z={-5.5} w={5} d={5} h={22} color="#9aa3ad" seed={71} sign="#3f6fb8" />
      <Tower x={-10} z={-5} w={6} d={5} h={13} color="#c7b4a0" seed={83} />
      <Tower x={ROOM_W + 9.8} z={2.4} w={5} d={7} h={11} color="#c3c9b4" seed={41} />
      <TraditionalHouse x={-10.6} z={3.2} />
      {/* konbini shopfront */}
      <group position={[right, 0, 6.82]}>
        <Box p={[0, 0.55, 0]} s={[4.4, 1.0, 0.04]} c="#dff1ff" glow={0.6} />
        <Box p={[0, 1.18, 0.02]} s={[4.6, 0.12, 0.06]} c="#f59a3c" glow={0.4} />
        <Box p={[0, 1.3, 0.02]} s={[4.6, 0.12, 0.06]} c="#2e9b62" glow={0.4} />
        <Box p={[0, 1.42, 0.02]} s={[4.6, 0.12, 0.06]} c="#3f6fb8" glow={0.4} />
        <VendingMachine p={[-2.55, 0, 0.3]} />
        <VendingMachine p={[-2.0, 0, 0.3]} color="#3f6fb8" />
        <Bicycle p={[1.2, 0, 0.55]} r={0.1} />
        <Bicycle p={[1.75, 0, 0.6]} r={-0.1} color="#e57a96" />
      </group>
      {/* izakaya shopfront: red lanterns and a noren */}
      <group position={[-4.6, 0, 6.62]}>
        <Box p={[0, 0.55, 0]} s={[4.8, 1.0, 0.04]} c="#5b3a26" />
        <Box p={[0.6, 0.5, 0.02]} s={[1.4, 0.8, 0.02]} c="#ffd9a0" glow={0.7} />
        <Noren p={[0.0, 0, 0.06]} w={1.2} />
        <Lantern p={[-1.0, 1.05, 0.18]} />
        <Lantern p={[1.6, 1.05, 0.18]} />
        <Box p={[0, 1.25, 0.04]} s={[4.9, 0.18, 0.08]} c="#2a2238" />
      </group>
      <TateKanban p={[-2.25, 3.0, 6.75]} color="#d8432f" />
      <TateKanban p={[right - 2.0, 3.2, 6.95]} color="#f3b54a" />
      <TateKanban p={[-6.6, 5.5, 6.75]} color="#3f6fb8" h={2.0} />
      {[
        [-2.25, 3.0, 6.82, "居酒屋"],
        [right - 2.0, 3.2, 7.02, "歯科"],
        [-6.6, 5.5, 6.82, "カラオケ"],
      ].map(([x, y, z, t]) => (
        <Html key={t as string} transform position={[x as number, y as number, z as number]} distanceFactor={3.2} zIndexRange={[4, 0]}>
          {shown && <div className="kanban3d">{t}</div>}
        </Html>
      ))}
      <Html transform position={[right, 1.3, 6.9]} distanceFactor={3.2} zIndexRange={[4, 0]}>
        {shown && <div className="konbini3d">コンビニ</div>}
      </Html>
      {/* air conditioners and balconies on the neighbours */}
      {[2.2, 4.4, 6.6].map((y) => (
        <group key={y}>
          <ACUnit p={[-2.3, y - 0.4, 6.72]} />
          <ACUnit p={[right + 1.3, y - 0.3, 6.92]} />
        </group>
      ))}
      {/* a shrine gate down the side street */}
      <group position={[ROOM_W + 1.6, 0, ROOM_D + 1.0]} rotation={[0, -0.3, 0]}>
        <Box p={[-0.7, 0.6, 0]} s={[0.12, 1.2, 0.12]} c="#c8402e" />
        <Box p={[0.7, 0.6, 0]} s={[0.12, 1.2, 0.12]} c="#c8402e" />
        <Box p={[0, 1.22, 0]} s={[1.9, 0.1, 0.16]} c="#c8402e" />
        <Box p={[0, 1.05, 0]} s={[1.6, 0.07, 0.1]} c="#c8402e" />
      </group>
      {/* traffic */}
      <Car lane={road - 0.55} speed={2.2} color="#e57a96" offset={0} />
      <Car lane={road + 0.55} speed={-1.6} color="#5a7fd6" offset={9} />
      <Car lane={road - 0.55} speed={2.2} color="#f3b54a" offset={22} />
      <Car lane={road + 0.55} speed={-1.6} color="#fffaf0" offset={27} />
      <Car lane={road + 0.55} speed={-1.6} color="#2e7d5b" offset={40} />
    </group>
  );
}

function TraditionalHouse({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Box p={[0, 0.8, 0]} s={[4.6, 1.6, 4.4]} c="#efe6d4" />
      <Box p={[0, 0.25, 2.21]} s={[4.6, 0.5, 0.02]} c="#5b3a26" />
      {[-1.4, 0, 1.4].map((dx) => (
        <Box key={dx} p={[dx, 0.95, 2.21]} s={[0.9, 0.7, 0.02]} c="#f6efdf" glow={0.25} />
      ))}
      {/* kawara roof */}
      <mesh position={[0, 2.05, 1.15]} rotation={[0.55, 0, 0]} castShadow>
        <boxGeometry args={[5.2, 0.12, 2.8]} />
        <meshStandardMaterial color="#4a5060" flatShading />
      </mesh>
      <mesh position={[0, 2.05, -1.15]} rotation={[-0.55, 0, 0]} castShadow>
        <boxGeometry args={[5.2, 0.12, 2.8]} />
        <meshStandardMaterial color="#4a5060" flatShading />
      </mesh>
      <Box p={[0, 2.75, 0]} s={[5.3, 0.12, 0.2]} c="#3b4050" />
      <Sakura p={[2.8, 0, 2.6]} s={1.3} />
      <Bonsai p={[-2.0, 0, 2.6]} />
    </group>
  );
}

/** Sakura petals drifting over the street. */
function Petals({ count = 140 }: { count?: number }) {
  const view = useContext(ViewCtx);
  const shown = view === "building" || view === "1F";
  const ref = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: -10 + ((i * 7.31) % 28),
        y: (i * 3.17) % 9,
        z: ROOM_D - 1 + ((i * 1.93) % 6),
        s: 0.25 + ((i * 0.37) % 0.35),
        ph: i * 0.7,
      })),
    [count],
  );
  const tmp = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }, dt) => {
    const m = ref.current;
    if (!m || !shown) return;
    const t = clock.elapsedTime;
    seeds.forEach((p, i) => {
      p.y -= p.s * dt;
      if (p.y < -0.05) p.y = 8 + (i % 3);
      tmp.position.set(p.x + Math.sin(t * 0.8 + p.ph) * 0.4, p.y, p.z + Math.cos(t * 0.6 + p.ph) * 0.3);
      tmp.rotation.set(t * 1.3 + p.ph, t * 0.9 + p.ph, 0);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} visible={shown}>
      <planeGeometry args={[0.07, 0.05]} />
      <meshBasicMaterial color="#f7c6d4" side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

/** Overhead wires between two poles, sagging a little. */
function Wire({ a, b, y }: { a: number; b: number; y: number }) {
  const z = ROOM_D + 2.35;
  const pts = useMemo(
    () => Array.from({ length: 9 }, (_, i) => new THREE.Vector3(a + ((b - a) * i) / 8, y - Math.sin((Math.PI * i) / 8) * 0.25, z)),
    [a, b, y, z],
  );
  return <Line points={pts} color="#2a2238" lineWidth={1} />;
}

function Street() {
  const show = useShown("GF");
  const poles = [-9, -3, 3.2, 9.4, 15.6];
  const walk = ROOM_D + 1.0;
  return (
    <group visible={show}>
      {/* sidewalk with paving lines, kerb, road */}
      <mesh position={[ROOM_W / 2, -0.06, ROOM_D + 1.25]} receiveShadow>
        <boxGeometry args={[40, 0.1, 2.3]} />
        <meshStandardMaterial color="#cfc8ba" />
      </mesh>
      {Array.from({ length: 40 }).map((_, i) => (
        <Box key={`pv${i}`} p={[-16 + i, -0.005, ROOM_D + 1.25]} s={[0.02, 0.005, 2.3]} c="#b9b2a4" />
      ))}
      <Box p={[ROOM_W / 2, -0.02, ROOM_D + 2.42]} s={[40, 0.1, 0.1]} c="#9a958b" />
      <mesh position={[ROOM_W / 2, -0.09, ROOM_D + 3.6]} receiveShadow>
        <boxGeometry args={[40, 0.06, 2.4]} />
        <meshStandardMaterial color="#4a4d5c" />
      </mesh>
      {Array.from({ length: 18 }).map((_, i) => (
        <Box key={i} p={[-14 + i * 2, -0.055, ROOM_D + 3.6]} s={[0.9, 0.01, 0.08]} c="#e8e2d2" />
      ))}
      {/* zebra crossing in front of the entrance */}
      {Array.from({ length: 7 }).map((_, i) => (
        <Box key={`zb${i}`} p={[-0.6 + i * 0.34, -0.052, ROOM_D + 3.6]} s={[0.2, 0.01, 2.2]} c="#f4f1ea" />
      ))}
      {/* green guard rail along the kerb */}
      {[-14, -6, 2.2, 10].map((x) => (
        <group key={x}>
          <Box p={[x + 2.5, 0.45, ROOM_D + 2.3]} s={[5, 0.05, 0.04]} c="#5f8f58" />
          <Box p={[x + 2.5, 0.25, ROOM_D + 2.3]} s={[5, 0.05, 0.04]} c="#5f8f58" />
          {[0, 1.25, 2.5, 3.75, 5].map((dx) => (
            <Box key={dx} p={[x + dx, 0.24, ROOM_D + 2.3]} s={[0.05, 0.48, 0.05]} c="#5f8f58" />
          ))}
        </group>
      ))}
      {/* utility poles and wires */}
      {poles.map((x) => (
        <UtilityPole key={x} p={[x, 0, ROOM_D + 2.35]} />
      ))}
      {poles.slice(1).map((x, i) => (
        <group key={x}>
          <Wire a={poles[i]} b={x} y={3.15} />
          <Wire a={poles[i]} b={x} y={2.85} />
        </group>
      ))}
      {/* bus stop */}
      <Box p={[BUS_STOP.x, 0.6, BUS_STOP.z]} s={[0.06, 1.2, 0.06]} c="#5a6078" />
      <mesh position={[BUS_STOP.x, 1.25, BUS_STOP.z]} rotation={[PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.04, 16]} />
        <meshStandardMaterial color="#2e7d5b" />
      </mesh>
      <Box p={[BUS_STOP.x - 0.9, 0.2, BUS_STOP.z + 0.3]} s={[1.2, 0.06, 0.35]} c="#9a6a45" />
      <Box p={[BUS_STOP.x - 0.9, 0.1, BUS_STOP.z + 0.3]} s={[1.1, 0.2, 0.06]} c="#5b3a26" />
      {/* street furniture */}
      <PostBox p={[-0.6, 0, ROOM_D + 0.5]} />
      <VendingMachine p={[ROOM_W + 0.55, 0, ROOM_D + 0.4]} />
      <VendingMachine p={[ROOM_W + 1.1, 0, ROOM_D + 0.4]} color="#3f6fb8" />
      <Bicycle p={[1.6, 0, ROOM_D + 0.45]} r={0.15} />
      <Bicycle p={[2.2, 0, ROOM_D + 0.5]} r={-0.05} color="#7fae6a" />
      <Bicycle p={[2.75, 0, ROOM_D + 0.45]} r={0.1} color="#fffaf0" />
      {/* sakura along the street */}
      {[-11, -7.5, -1.2, 5.2, ROOM_W + 1.4, 12.2, 16.5].map((x, i) => (
        <Sakura key={x} p={[x, 0, ROOM_D + 1.95 + (i % 2) * 0.1]} s={1.25 + (i % 3) * 0.12} />
      ))}
      <Box p={[3.0, 0.8, ROOM_D + 2.0]} s={[0.06, 1.6, 0.06]} c="#2a2238" />
      <mesh position={[3.0, 1.62, ROOM_D + 2.0]}>
        <sphereGeometry args={[0.1, 10, 8]} />
        <meshStandardMaterial color="#fff3d6" emissive="#ffd98a" emissiveIntensity={0.8} />
      </mesh>
      {/* people passing by */}
      <Person show={false} model="female-b" label="" start={[-8, walk]} plan={[
        { to: [14, walk], then: "idle", wait: 1500 },
        { to: [-8, walk], then: "idle", wait: 2500 },
      ]} />
      <Person show={false} model="male-e" label="" start={[12, walk + 0.6]} plan={[
        { to: [-6, walk + 0.6], then: "idle", wait: 1200 },
        { to: [ROOM_W + 0.8, walk + 0.2], then: "pick-up", wait: 2200, face: PI },
        { to: [12, walk + 0.6], then: "idle", wait: 3000 },
      ]} />
      <Person show={false} model="female-d" label="" start={[4, walk + 0.3]} plan={[
        { to: [-10, walk + 0.3], then: "idle", wait: 2000 },
        { to: [16, walk + 0.3], then: "idle", wait: 2000 },
      ]} />
      <Html position={[BUS_STOP.x, 1.55, BUS_STOP.z]} center zIndexRange={[5, 0]}>
        {show && <span className="floorchip3d quiet">Bus stop</span>}
      </Html>
    </group>
  );
}

/** Multifunction copier, the heart of every Japanese office floor. */
function Copier({ x, z, r = 0 }: { x: number; z: number; r?: number }) {
  return (
    <group position={[x, FLOOR_Y, z]} rotation={[0, r, 0]}>
      <Box p={[0, 0.3, 0]} s={[0.6, 0.6, 0.5]} c="#e9e6de" />
      <Box p={[0, 0.66, -0.02]} s={[0.56, 0.12, 0.46]} c="#d6d2c8" />
      <Box p={[0.16, 0.74, 0.12]} s={[0.2, 0.03, 0.14]} c="#3b4160" glow={0.4} />
      <Box p={[-0.1, 0.62, 0.27]} s={[0.3, 0.02, 0.1]} c="#fffaf0" />
      {[0.12, 0.27, 0.42].map((y) => (
        <Box key={y} p={[0, y, 0.252]} s={[0.54, 0.12, 0.01]} c="#cfcbc0" />
      ))}
    </group>
  );
}

/** Mochi, the office cat. */
function Cat() {
  const ref = useRef<THREE.Group>(null);
  const plan: [number, number][] = [
    [5.0, 5.6],
    [6.6, 2.6],
    [6.4, 1.0],
    [3.2, 6.0],
  ];
  const i = useRef(0);
  const rest = useRef(0);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    if (rest.current > 0) {
      rest.current -= dt;
      return;
    }
    const [tx, tz] = plan[i.current];
    const dx = tx - g.position.x;
    const dz = tz - g.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.02) {
      i.current = (i.current + 1) % plan.length;
      rest.current = 2 + Math.random() * 4;
      return;
    }
    const s = Math.min(d, 0.5 * dt);
    g.position.x += (dx / d) * s;
    g.position.z += (dz / d) * s;
    g.rotation.y = Math.atan2(dx, dz);
  });
  return (
    <group ref={ref} position={[5.2, FLOOR_Y, 4.4]}>
      <Box p={[0, 0.1, 0]} s={[0.14, 0.12, 0.26]} c="#fffaf0" />
      <Box p={[0, 0.19, 0.14]} s={[0.13, 0.12, 0.12]} c="#fffaf0" />
      <Box p={[-0.04, 0.27, 0.14]} s={[0.03, 0.05, 0.03]} c="#f0b8c4" />
      <Box p={[0.04, 0.27, 0.14]} s={[0.03, 0.05, 0.03]} c="#f0b8c4" />
      <Box p={[0, 0.2, -0.17]} s={[0.03, 0.18, 0.03]} c="#e8d9c0" />
      <Box p={[0.035, 0.1, 0.12]} s={[0.04, 0.04, 0.04]} c="#c9a46b" />
    </group>
  );
}

/* ---------- agents ---------- */
const MODEL: Record<string, string> = {
  ceo: "male-c",
  "delivery-manager": "female-a",
  "qa-engineer": "female-b",
  "security-engineer": "male-e",
  "data-lead": "female-c",
  "data-engineer": "male-a",
  "data-analyst": "female-d",
  "data-scientist": "male-b",
  "ai-engineer": "female-e",
  "tech-lead": "male-d",
  "frontend-engineer": "female-f",
  "backend-engineer": "male-f",
  "devops-engineer": "female-d",
  "system-analyst": "male-a",
  "business-analyst": "female-c",
  "ux-designer": "female-e",
  client: "male-d",
};

const TEAM_COLOR: Record<string, string> = {
  executive: "#c9a46b",
  quality: "#9b7fd0",
  "data-ai": "#5fb3a8",
  engineering: "#6f8fe0",
  "analysis-design": "#e0906f",
  external: "#d49ac0",
};

type Way = { floor: FloorId; x: number; z: number; jump?: boolean };

/** Where each person stands right now (building coordinates), for handoff flights. */
const POS = new Map<string, THREE.Vector3>();

function aisle(f: FloorId) {
  return f === "GF" ? ROOM_D + 0.9 : ROOM_D - 0.45;
}

/** Waypoints from where someone stands to a spot, using the aisle and the lift. */
function route(from: Way, to: Spot3): Way[] {
  const end: Way = { floor: to.floor, x: to.x, z: to.z };
  const near = Math.hypot(from.x - to.x, from.z - to.z) < 1.1;
  if (from.floor === to.floor || (ground(from.floor) && ground(to.floor))) {
    if (near) return [end];
    return [
      { floor: from.floor, x: from.x, z: aisle(from.floor) },
      { floor: to.floor, x: to.x, z: aisle(to.floor) },
      end,
    ];
  }
  const out: Way[] = [];
  const a = from.floor === "GF" ? "1F" : from.floor;
  const b = to.floor === "GF" ? "1F" : to.floor;
  out.push({ floor: from.floor, x: from.x, z: aisle(from.floor) });
  out.push({ floor: a, x: LIFT3.x, z: aisle(a) });
  out.push({ floor: a, x: LIFT3.x, z: LIFT3.z });
  out.push({ floor: b, x: LIFT3.x, z: LIFT3.z, jump: true });
  out.push({ floor: b, x: LIFT3.x, z: aisle(b) });
  out.push({ floor: to.floor, x: to.x, z: aisle(to.floor) });
  out.push(end);
  return out;
}

const LIFT_Y: Record<string, number> = { sit: 0.17, sofa: 0.2, stand: FLOOR_Y };

function Agent3D({
  slug,
  place,
  status,
  task,
  say,
  emote,
  selected,
  focus,
  lift = 0,
  progress,
  reduced,
  onSelect,
}: {
  lift?: number;
  progress?: number;
  slug: string;
  place: Place;
  status: World["agents"][string]["status"];
  task?: string;
  say?: string;
  emote?: string;
  selected: boolean;
  focus: boolean;
  reduced: boolean;
  onSelect: (slug: string) => void;
}) {
  const view = useContext(ViewCtx);
  const agent = agentsBySlug[slug];
  const spot = useMemo(() => toSpot(place), [place]);
  const { scene, animations } = useGLTF(C(MODEL[slug] ?? "male-a"));
  const body = useMemo(() => {
    const o = cloneSkinned(scene);
    o.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) c.castShadow = true;
    });
    return o;
  }, [scene]);
  const group = useRef<THREE.Group>(null);
  const { actions } = useAnimations(animations, group);
  const pos = useRef<Way>({ floor: spot.floor, x: spot.x, z: spot.z });
  const path = useRef<Way[]>([]);
  const [floor, setFloor] = useState<FloorId>(spot.floor);
  const [moving, setMoving] = useState(false);
  const current = useRef("");

  const play = (name: string) => {
    if (current.current === name) return;
    const next = actions[name];
    if (!next) return;
    next.reset().fadeIn(0.2).play();
    if (current.current) actions[current.current]?.fadeOut(0.2);
    current.current = name;
  };

  // A new destination: plan the walk, or jump there when motion is reduced.
  useEffect(() => {
    if (reduced || status === "absent") {
      pos.current = { floor: spot.floor, x: spot.x, z: spot.z };
      path.current = [];
      setFloor(spot.floor);
      setMoving(false);
      return;
    }
    path.current = route(pos.current, spot);
    setMoving(true);
  }, [spot, reduced, status]);

  const settle = () => {
    const g = group.current;
    if (!g) return;
    if (spot.face !== undefined) g.rotation.y = spot.face;
    const anim = spot.pose === "stand" ? (say || status === "running" ? "interact-right" : "idle") : "sit";
    play(anim);
    body.position.y = LIFT_Y[spot.pose];
  };

  useEffect(() => {
    if (!moving) settle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moving, actions, say, status, spot]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const p = pos.current;
    const way = path.current[0];
    if (way) {
      if (way.jump) {
        pos.current = { ...way };
        path.current.shift();
        setFloor(way.floor);
      } else {
        play("walk");
        body.position.y = FLOOR_Y;
        const dx = way.x - p.x;
        const dz = way.z - p.z;
        const d = Math.hypot(dx, dz);
        const s = Math.min(d, 3.0 * dt);
        if (d < 0.02) {
          pos.current = { ...way };
          path.current.shift();
          if (way.floor !== floor) setFloor(way.floor);
          if (!path.current.length) setMoving(false);
        } else {
          pos.current = { floor: p.floor, x: p.x + (dx / d) * s, z: p.z + (dz / d) * s };
          const want = Math.atan2(dx, dz);
          let diff = want - g.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          g.rotation.y += diff * Math.min(1, dt * 10);
        }
      }
    }
    g.position.set(pos.current.x, floorY(pos.current.floor), pos.current.z);
    const mine = POS.get(slug) ?? new THREE.Vector3();
    mine.set(pos.current.x, floorY(pos.current.floor) + (hidden ? -100 : 0), pos.current.z);
    POS.set(slug, mine);
  });

  const hidden = status === "absent" || (spot.hidden && !moving);
  const onScreen = !hidden && shows(view, floor);
  const tagged = onScreen && (view !== "building" || focus || selected || !!say);
  const ring = selected ? "#fffaf0" : status === "running" ? "#f3b54a" : status === "pending_approval" ? "#e57a96" : null;
  const name = slug === "client" ? "Client" : agent?.name ?? slug;

  return (
    <group ref={group} visible={onScreen}>
      <primitive object={body} />
      {ring && (
        <mesh position={[0, FLOOR_Y + 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[selected ? 0.3 : 0.24, selected ? 0.36 : 0.29, 28]} />
          <meshBasicMaterial color={ring} transparent opacity={0.9} />
        </mesh>
      )}
      <mesh
        position={[0, 0.4, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(slug);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <cylinderGeometry args={[0.24, 0.24, 0.8, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Html position={[0, (spot.pose === "stand" || moving ? 1.15 : 0.95) + (say ? lift * 0.45 : 0), 0]} center zIndexRange={[focus || selected ? 40 : 12, 0]}>
        {tagged && (
          <div className="agent3d">
            {say ? (
              <div className="bubble3d" style={lift ? { transform: `translateX(${lift % 2 ? -90 : 90}px)` } : undefined}>
                <small>
                  <span className="tag3d-dot" style={{ background: TEAM_COLOR[agent?.team ?? ""] ?? "#9ba1b8" }} /> {name}
                </small>
                {say}
              </div>
            ) : (
              <>
                {emote && view !== "building" && <div className="emote3d">{emote}</div>}
                <div className={`tag3d${focus ? " focus" : ""}`}>
                  <span className="tag3d-dot" style={{ background: TEAM_COLOR[agent?.team ?? ""] ?? "#9ba1b8" }} />
                  {name}
                  {task && (
                    <span className="tag3d-task">
                      {task}
                      {progress !== undefined && (
                        <span className="tag3d-prog">
                          <span style={{ width: `${Math.round(15 + progress * 85)}%` }} />
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </Html>
    </group>
  );
}

/* ---------- handoffs ---------- */
const BOARD_SPOT = new THREE.Vector3(APPROVAL_TABLE.x, floorY("6F"), APPROVAL_TABLE.z);
const where = (slug: string) => (slug === "board" ? BOARD_SPOT : POS.get(slug));

/** A document flying from one person to another, with its name on it. */
function Flight({ h, delay, reduced }: { h: Handoff; delay: number; reduced: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  const from = useRef<THREE.Vector3 | null>(null);
  const [state, setState] = useState<"wait" | "fly" | "done">("wait");
  const DUR = 2.2;
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    if (t0.current === null) t0.current = clock.elapsedTime + delay;
    const t = (clock.elapsedTime - t0.current) / DUR;
    if (t < 0) return;
    const a = where(h.from);
    const b = where(h.to);
    if (!a || !b || a.y < -50 || b.y < -50) return;
    if (!from.current) from.current = a.clone();
    if (t >= 1 || reduced) {
      if (state !== "done") setState("done");
      return;
    }
    if (state !== "fly") setState("fly");
    const s = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const p = from.current.clone().lerp(b, s);
    const arc = 0.9 + from.current.distanceTo(b) * 0.12;
    p.y += 0.75 + Math.sin(Math.PI * s) * arc;
    g.position.copy(p);
    g.rotation.y = clock.elapsedTime * 3;
  });
  return (
    <group ref={ref} visible={state === "fly"}>
      <Box p={[0, 0, 0]} s={[0.22, 0.02, 0.3]} c="#fffaf0" glow={0.25} />
      <Box p={[0, 0.012, -0.08]} s={[0.16, 0.005, 0.03]} c="#f3b54a" />
      <Html center position={[0, 0.25, 0]} zIndexRange={[45, 0]}>
        {state === "fly" && <div className="flight3d">{h.doc}</div>}
      </Html>
    </group>
  );
}

function Flights({ handoffs, stepKey, reduced }: { handoffs: Handoff[]; stepKey: number; reduced: boolean }) {
  return (
    <>
      {handoffs.map((h, i) => (
        <Flight key={`${stepKey}-${i}`} h={h} delay={0.5 + i * 1.1} reduced={reduced} />
      ))}
    </>
  );
}

/* ---------- the whole office ---------- */
function Building(props: Props) {
  const { world, places, emotes, selected, reducedMotion, onSelectAgent, onSelectShelf, onSelectFloor, phase, handoffs, handoffKey } = props;
  const lit = useMemo(
    () => new Set(Object.entries(world.agents).filter(([, a]) => a.status === "running").map(([s]) => s)),
    [world],
  );
  const waiting = Object.values(world.approvals).filter((a) => a.status === "pending").length;
  const focus = new Set(world.focus);
  // People talking at once get their bubbles stacked, so they don't cover each other.
  const speakers = world.focus.filter((s) => world.agents[s]?.say);
  const fp = { lit, onSelectFloor };
  return (
    <group position={OFFSET}>
      <Neighbourhood />
      <Street />
      <Petals />
      <Lobby onSelectFloor={onSelectFloor} onSelectShelf={onSelectShelf} />
      <Analysis {...fp} />
      <Engineering {...fp} />
      <DataAI {...fp} />
      <Quality {...fp} />
      <Executive {...fp} waiting={waiting} stamp={world.stamp} />
      <Roof />
      <Flights handoffs={handoffs ?? []} stepKey={handoffKey ?? -1} reduced={reducedMotion} />
      {company.agents.map((a) => {
        const s = world.agents[a.slug];
        return (
          <Agent3D
            key={a.slug}
            slug={a.slug}
            place={places[a.slug] ?? s.at}
            status={s.status}
            task={s.task}
            say={s.say}
            emote={emotes[a.slug]}
            selected={selected === a.slug}
            focus={focus.has(a.slug)}
            lift={Math.max(0, speakers.indexOf(a.slug))}
            progress={phase !== undefined && s.status === "running" && s.task ? phase : undefined}
            reduced={reducedMotion}
            onSelect={onSelectAgent}
          />
        );
      })}
    </group>
  );
}

const PRELOAD = [
  "floorFull", "wall", "wallWindow", "wallDoorway", "desk", "computerScreen", "computerKeyboard", "chairDesk",
  "bookcaseClosedWide", "bookcaseOpen", "books", "pottedPlant", "lampSquareFloor", "lampRoundTable", "rugRectangle",
  "rugRound", "loungeSofa", "loungeChair", "tableCoffee", "trashcan", "cardboardBoxClosed", "laptop", "kitchenCoffeeMachine",
  "tableRound", "stoolBar", "plantSmall2", "radio", "kitchenFridgeSmall",
];
PRELOAD.forEach((n) => useGLTF.preload(F(n)));
Object.values(MODEL).forEach((m) => useGLTF.preload(C(m)));

export default function Office3D(props: Props) {
  const { view, reducedMotion, world, closeUp } = props;
  const near = useMemo(() => {
    if (!closeUp || view === "building") return null;
    const spots = world.focus.map((s) => toSpot(world.agents[s].at)).filter((sp) => sp.floor === view && !sp.hidden);
    return nearBox(spots);
  }, [closeUp, view, world.focus, world.agents]);
  const label =
    view === "building"
      ? "The whole Mirai K.K. building, floors 1F to 6F. Select a floor or a person."
      : `${view} ${FLOOR_NAMES[view]}. Select a person to see their role card.`;
  return (
    <div className="office3d" role="img" aria-label={label}>
      <Canvas shadows dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
        <OrthographicCamera makeDefault position={[20, 20, 20]} zoom={30} near={-100} far={200} />
        <CameraRig view={view} reduced={reducedMotion} near={near} />
        <hemisphereLight args={["#fff1dc", "#3a3550", 1.15]} />
        <directionalLight
          position={[9, 16, 12]}
          intensity={1.5}
          color="#fff4e2"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={16}
          shadow-camera-bottom={-16}
          shadow-camera-near={1}
          shadow-camera-far={60}
          shadow-bias={-0.0006}
        />
        <ViewCtx.Provider value={view}>
          <Suspense fallback={null}>
            <Building {...props} />
          </Suspense>
        </ViewCtx.Provider>
      </Canvas>
    </div>
  );
}

