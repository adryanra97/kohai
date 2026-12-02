"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrthographicCamera, useAnimations, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  CarriedBox,
  Kakejiku,
  Lantern,
  LiftDoors,
  ManekiNeko,
  Noren,
  PaperTray,
  Sakura,
  ShoeLocker,
  Shoji,
  TatamiCorner,
  TeaCart,
  UmbrellaStand,
  VendingMachine,
  Whiteboard,
} from "./JapaneseProps";

const F = (name: string) => `/models/furniture/${name}.glb`;
const C = (name: string) => `/models/characters/character-${name}.glb`;
const FLOOR_Y = 0.05; // Kenney floor tiles are 5 cm thick

/* ---------- Kenney props with house colours ---------- */
type Tint = Record<string, { color?: string; emissive?: string; emissiveIntensity?: number; opacity?: number }>;

const WALL = "#f1e8d8";
const HOUSE: Record<string, Tint> = {
  floorFull: { wood: { color: "#b07a52" } },
  wall: { _defaultMat: { color: WALL } },
  wallWindow: { _defaultMat: { color: WALL }, glass: { color: "#a8d4f0", emissive: "#a8d4f0", emissiveIntensity: 0.35, opacity: 0.85 } },
  wallDoorway: { _defaultMat: { color: WALL } },
};

function Prop({
  name,
  position,
  rotation = 0,
  scale = 1,
  tint,
}: {
  name: string;
  position: [number, number, number];
  rotation?: number;
  scale?: number;
  tint?: Tint;
}) {
  const { scene } = useGLTF(F(name));
  const key = JSON.stringify(tint ?? null);
  const obj = useMemo(() => {
    const o = scene.clone(true);
    const t = { ...(HOUSE[name] ?? {}), ...(tint ?? {}) };
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const next = mats.map((mat) => {
        const over = t[mat.name];
        if (!over) return mat;
        const c2 = (mat as THREE.MeshStandardMaterial).clone();
        if (over.color) c2.color.set(over.color);
        if (over.emissive) {
          c2.emissive.set(over.emissive);
          c2.emissiveIntensity = over.emissiveIntensity ?? 1;
        }
        if (over.opacity !== undefined) {
          c2.transparent = over.opacity < 1;
          c2.opacity = over.opacity;
        }
        return c2;
      });
      m.material = Array.isArray(m.material) ? next : next[0];
    });
    return o;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, name, key]);
  const y = position[1] + (name === "floorFull" ? 0 : FLOOR_Y);
  return <primitive object={obj} position={[position[0], y, position[2]]} rotation={[0, rotation, 0]} scale={scale} />;
}

/** Floor, base slab, a back wall (z = 0) and a left wall (x = 0). */
function Shell({ w, d, windows, door, children }: { w: number; d: number; windows: number[]; door: number; children?: ReactNode }) {
  const tiles: [number, number][] = [];
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) tiles.push([x, z]);
  return (
    <group>
      {tiles.map(([x, z]) => (
        <Prop key={`f${x}-${z}`} name="floorFull" position={[x, 0, z + 1]} />
      ))}
      <mesh position={[w / 2, -0.16, d / 2]} receiveShadow>
        <boxGeometry args={[w + 0.1, 0.3, d + 0.1]} />
        <meshStandardMaterial color="#4a372a" />
      </mesh>
      {Array.from({ length: w }).map((_, x) => (
        <Prop key={`wb${x}`} name={windows.includes(x) ? "wallWindow" : "wall"} position={[x, 0, 0.05]} />
      ))}
      {Array.from({ length: d }).map((_, z) => (
        <Prop key={`wl${z}`} name={z === door ? "wallDoorway" : "wall"} position={[0.05, 0, z + 1]} rotation={Math.PI / 2} />
      ))}
      {children}
    </group>
  );
}

/* ---------- Desks ---------- */
type Desk = { x: number; z: number; rot: number; lit?: boolean };

/** Where the worker sits, and which way they face, for a desk. */
function seatOf(d: Desk): { at: [number, number]; face: number } {
  const lx = -0.07;
  const lz = 0.5;
  const cos = Math.cos(d.rot);
  const sin = Math.sin(d.rot);
  return { at: [d.x + lx * cos + lz * sin, d.z - lx * sin + lz * cos], face: d.rot + Math.PI };
}

function DeskSet({ x, z, rot, lit, tray }: Desk & { tray?: boolean }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <Prop name="desk" position={[-0.36, 0, 0.1]} />
      <Prop
        name="computerScreen"
        position={[-0.2, 0.38, -0.12]}
        tint={lit ? { metalDark: { color: "#3b3f55", emissive: "#ffc56b", emissiveIntensity: 0.9 } } : undefined}
      />
      <Prop name="computerKeyboard" position={[-0.12, 0.38, 0.05]} />
      <Prop name="chairDesk" position={[0, 0, 0.45]} rotation={Math.PI} />
      {tray && <PaperTray p={[0.22, 0.43, -0.05]} />}
      {lit && <pointLight position={[0, 0.65, 0.15]} intensity={0.5} distance={1.2} color="#ffc56b" />}
    </group>
  );
}

/* ---------- People ---------- */
type Anim = "sit" | "idle" | "interact-right" | "emote-yes" | "pick-up";
type Step = { to: [number, number]; then: Anim; wait: number; face?: number; say?: string; y?: number };

const TEAM_TAG: Record<string, string> = {
  engineering: "#6f8fe0",
  executive: "#c9a46b",
  staff: "#9ba1b8",
};

function Person({
  model,
  label,
  team = "staff",
  start,
  plan,
  carry,
}: {
  model: string;
  label: string;
  team?: string;
  start: [number, number];
  plan: Step[];
  carry?: "cart" | "box";
}) {
  const { scene, animations } = useGLTF(C(model));
  const body = useMemo(() => {
    const o = cloneSkinned(scene);
    o.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) c.castShadow = true;
    });
    return o;
  }, [scene]);
  const group = useRef<THREE.Group>(null);
  const { actions } = useAnimations(animations, group);
  const [i, setI] = useState(0);
  const [walking, setWalking] = useState(true);
  const [say, setSay] = useState<string | undefined>();
  const [lift, setLift] = useState(FLOOR_Y);
  const current = useRef("");

  const play = (name: string) => {
    if (current.current === name) return;
    const next = actions[name];
    if (!next) return;
    next.reset().fadeIn(0.25).play();
    if (current.current) actions[current.current]?.fadeOut(0.25);
    current.current = name;
  };

  useEffect(() => {
    group.current?.position.set(start[0], 0, start[1]);
    play("idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g || !walking) return;
    const step = plan[i];
    const target = new THREE.Vector3(step.to[0], 0, step.to[1]);
    const delta = target.clone().sub(g.position);
    const dist = delta.length();
    if (dist < 0.02) {
      g.position.copy(target);
      if (step.face !== undefined) g.rotation.y = step.face;
      play(step.then);
      setLift(step.y ?? (step.then === "sit" ? 0.17 : FLOOR_Y));
      setSay(step.say);
      setWalking(false);
      window.setTimeout(() => {
        setSay(undefined);
        setLift(FLOOR_Y);
        setI((n) => (n + 1) % plan.length);
        setWalking(true);
      }, step.wait);
      return;
    }
    play("walk");
    const speed = carry === "cart" ? 0.6 : 0.85;
    g.position.add(delta.normalize().multiplyScalar(Math.min(dist, speed * dt)));
    const want = Math.atan2(delta.x, delta.z);
    let diff = want - g.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    g.rotation.y += diff * Math.min(1, dt * 10);
  });

  return (
    <group ref={group}>
      <primitive object={body} position={[0, lift, 0]} />
      {carry === "cart" && <TeaCart />}
      {carry === "box" && walking && <CarriedBox />}
      <Html position={[0, lift + 0.95, 0]} center zIndexRange={[10, 0]}>
        <div className="tag3d">
          <span className="tag3d-dot" style={{ background: TEAM_TAG[team] ?? TEAM_TAG.staff }} />
          {say ?? label}
        </div>
      </Html>
    </group>
  );
}

/* ---------- Rooms ---------- */
function Engineering() {
  // A Japanese "island" layout: two rows of desks facing each other, with the
  // lead's desk at the head of the island looking down it.
  const north: Desk[] = [1.6, 2.4, 3.2].map((x, i) => ({ x, z: 2.55, rot: Math.PI, lit: i !== 2 }));
  const south: Desk[] = [1.6, 2.4, 3.2].map((x, i) => ({ x, z: 3.2, rot: 0, lit: i !== 1 }));
  const head: Desk = { x: 4.25, z: 2.88, rot: Math.PI / 2, lit: true };
  const s = (d: Desk) => seatOf(d);
  return (
    <Shell w={7} d={6} windows={[1, 3, 5]} door={4}>
      {[...north, ...south].map((d, i) => (
        <DeskSet key={i} {...d} tray={i % 2 === 0} />
      ))}
      <DeskSet {...head} tray />
      <Noren p={[0.09, 0.05, 4.95]} r={Math.PI / 2} />
      <Kakejiku p={[2.4, 0.85, 0.09]} />
      <Whiteboard p={[1.0, 0.05, 1.0]} r={0.35} />
      {/* break corner: tatami behind a shoji screen */}
      <TatamiCorner p={[5.0, 0.05, 0.12]} w={2} d={2} />
      <Shoji p={[4.97, 0.05, 1.45]} w={1.3} r={Math.PI / 2} />
      <VendingMachine p={[0.32, 0.05, 2.7]} r={Math.PI / 2} />
      <VendingMachine p={[0.32, 0.05, 3.25]} r={Math.PI / 2} color="#3f6fb8" />
      <Sakura p={[0.55, 0.05, 5.4]} />
      <Prop name="coatRackStanding" position={[0.4, 0, 3.75]} />
      <Prop name="pottedPlant" position={[6.6, 0, 5.6]} />
      <Prop name="bookcaseClosedWide" position={[3.6, 0, 0.45]} />
      <Prop name="trashcan" position={[4.6, 0, 3.6]} />
      <Prop name="plantSmall3" position={[3.35, 0.38, 3.0]} />
      <Prop name="cardboardBoxClosed" position={[6.2, 0, 4.4]} />
      <Prop name="cardboardBoxClosed" position={[6.5, 0, 4.5]} rotation={0.4} />
      <Prop name="cardboardBoxClosed" position={[6.35, 0.25, 4.45]} rotation={0.2} />

      <Person model="male-c" label="Tech Lead" team="engineering" start={s(head).at} plan={[
        { to: s(head).at, then: "sit", wait: 6000, face: s(head).face },
        { to: [1.2, 1.7], then: "interact-right", wait: 3500, face: Math.PI, say: "ADR-001 ini ya" },
      ]} />
      <Person model="female-b" label="Frontend" team="engineering" start={s(north[0]).at} plan={[
        { to: s(north[0]).at, then: "sit", wait: 12000, face: s(north[0]).face },
      ]} />
      <Person model="male-e" label="Backend" team="engineering" start={s(south[0]).at} plan={[
        { to: s(south[0]).at, then: "sit", wait: 8000, face: s(south[0]).face },
        { to: [0.8, 2.98], then: "pick-up", wait: 2200, face: -Math.PI / 2, say: "☕" },
      ]} />
      <Person model="female-d" label="DevOps" team="engineering" start={s(south[2]).at} plan={[
        { to: s(south[2]).at, then: "sit", wait: 7000, face: s(south[2]).face },
        { to: [6.0, 1.1], then: "sit", wait: 6000, face: Math.PI / 2, y: 0.2, say: "休憩中…" },
      ]} />
      <Person model="female-f" label="Intern" start={[0.9, 4.5]} carry="box" plan={[
        { to: [5.9, 4.9], then: "pick-up", wait: 1800, face: Math.PI / 2, say: "Taruh sini ya" },
        { to: [0.9, 4.5], then: "idle", wait: 2500, face: -Math.PI / 2 },
      ]} />
      <Person model="male-f" label="OB" start={[1.0, 4.2]} carry="cart" plan={[
        { to: [3.4, 4.2], then: "interact-right", wait: 2600, face: Math.PI, say: "Ocha dozo" },
        { to: [5.0, 4.0], then: "idle", wait: 800 },
        { to: [5.0, 2.0], then: "idle", wait: 1500, face: Math.PI },
        { to: [1.0, 4.2], then: "idle", wait: 3000, face: Math.PI / 2 },
      ]} />
    </Shell>
  );
}

function Lobby() {
  return (
    <Shell w={7} d={5} windows={[3, 5]} door={3}>
      <Noren p={[0.09, 0.05, 3.95]} r={Math.PI / 2} />
      <ShoeLocker p={[0.32, 0.05, 2.5]} r={Math.PI / 2} />
      <UmbrellaStand p={[0.35, 0.05, 4.55]} />
      <Lantern p={[0.5, 1.2, 3.2]} />
      <Lantern p={[0.5, 1.2, 4.3]} />
      <LiftDoors p={[1.2, 0.05, 0.08]} />
      {/* reception counter */}
      <mesh position={[3.0, 0.3, 1.7]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.5, 0.45]} />
        <meshStandardMaterial color="#9a6a45" flatShading />
      </mesh>
      <mesh position={[3.0, 0.57, 1.7]} castShadow>
        <boxGeometry args={[1.7, 0.04, 0.55]} />
        <meshStandardMaterial color="#f1e8d8" flatShading />
      </mesh>
      <ManekiNeko p={[2.45, 0.59, 1.75]} r={0.3} />
      <Prop name="lampRoundTable" position={[3.5, 0.54, 1.62]} />
      <Html transform position={[3.0, 1.05, 0.08]} distanceFactor={3.2} zIndexRange={[5, 0]}>
        <div className="sign3d">
          <b>未来</b>
          <span>Mirai K.K.</span>
        </div>
      </Html>
      {/* skill library */}
      <Prop name="bookcaseClosedWide" position={[4.55, 0, 0.45]} />
      <Prop name="bookcaseClosedWide" position={[5.55, 0, 0.45]} />
      <Prop name="books" position={[4.6, 0.92, 0.3]} />
      <Html transform position={[5.05, 1.12, 0.1]} distanceFactor={3.2} zIndexRange={[5, 0]}>
        <div className="sign3d small">Skill library</div>
      </Html>
      {/* waiting area */}
      <Prop name="loungeSofa" position={[5.4, 0, 3.6]} rotation={-Math.PI / 2} />
      <Prop name="tableCoffee" position={[5.1, 0, 4.35]} />
      <Prop name="rugRound" position={[4.55, 0.005, 4.65]} />
      <Prop name="loungeChair" position={[4.4, 0, 3.4]} rotation={Math.PI / 2} />
      <Prop name="pottedPlant" position={[6.6, 0, 4.6]} />
      <Prop name="pottedPlant" position={[1.0, 0, 4.6]} />
      <Sakura p={[6.5, 0.05, 1.3]} s={1.25} />
      <VendingMachine p={[2.0, 0.05, 0.3]} />
      <Kakejiku p={[0.09, 0.85, 1.5]} r={Math.PI / 2} />

      <Person model="female-a" label="Resepsionis" start={[3.0, 1.15]} plan={[
        { to: [3.0, 1.15], then: "idle", wait: 6000, face: 0, say: "Irasshaimase!" },
        { to: [3.0, 1.15], then: "emote-yes", wait: 1600, face: 0 },
      ]} />
      <Person model="male-d" label="Tamu" start={[5.5, 4.1]} plan={[
        { to: [5.5, 4.1], then: "sit", wait: 9000, face: -Math.PI / 2, y: 0.2 },
        { to: [3.0, 2.3], then: "idle", wait: 3000, face: Math.PI, say: "Janji jam 10" },
      ]} />
      <Person model="male-b" label="Karyawan" start={[0.6, 3.5]} plan={[
        { to: [1.2, 0.75], then: "idle", wait: 1500, face: Math.PI, say: "Ohayou!" },
        { to: [2.2, 2.4], then: "emote-yes", wait: 1800, face: Math.PI },
        { to: [0.6, 3.5], then: "idle", wait: 4000, face: -Math.PI / 2 },
      ]} />
      <Person model="male-a" label="Data Engineer" team="engineering" start={[0.9, 3.5]} plan={[
        { to: [1.2, 0.7], then: "idle", wait: 2000, face: Math.PI, say: "Ke 4F" },
        { to: [4.9, 1.1], then: "interact-right", wait: 3000, face: Math.PI, say: "Pinjam data-contracts" },
        { to: [0.9, 3.5], then: "idle", wait: 2000, face: -Math.PI / 2 },
      ]} />
    </Shell>
  );
}

const ROOMS = {
  engineering: { label: "3F Engineering", w: 7, d: 6, node: <Engineering /> },
  lobby: { label: "1F Lobby", w: 7, d: 5, node: <Lobby /> },
};
type RoomId = keyof typeof ROOMS;

export default function Lab() {
  const [room, setRoom] = useState<RoomId>("engineering");
  const r = ROOMS[room];
  return (
    <div className="lab">
      <div className="lab-tabs" role="group" aria-label="Room">
        {(Object.keys(ROOMS) as RoomId[]).map((id) => (
          <button key={id} aria-pressed={room === id} onClick={() => setRoom(id)}>
            {ROOMS[id].label}
          </button>
        ))}
      </div>
      <Canvas shadows dpr={[1, 2]} gl={{ antialias: true }} key={room}>
        <OrthographicCamera makeDefault position={[8, 8.5, 8]} zoom={112} near={-50} far={100} onUpdate={(c) => c.lookAt(0, 0.35, 0)} />
        <hemisphereLight args={["#fff1dc", "#3a3550", 1.1]} />
        <directionalLight
          position={[5, 9, 6]}
          intensity={1.6}
          color="#fff4e2"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-8}
          shadow-camera-right={8}
          shadow-camera-top={8}
          shadow-camera-bottom={-8}
          shadow-bias={-0.0005}
        />
        <Suspense fallback={null}>
          <group position={[-r.w / 2, 0, -r.d / 2]}>{r.node}</group>
        </Suspense>
      </Canvas>
    </div>
  );
}
