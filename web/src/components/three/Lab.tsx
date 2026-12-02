"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrthographicCamera, useAnimations, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

const F = (name: string) => `/models/furniture/${name}.glb`;
const C = (name: string) => `/models/characters/character-${name}.glb`;

/* ---------- Static props ---------- */
type Tint = Record<string, { color?: string; emissive?: string; emissiveIntensity?: number; opacity?: number }>;

/** House colours applied over Kenney's defaults, by material name. */
const HOUSE: Record<string, Tint> = {
  floorFull: { wood: { color: "#b07a52" } },
  wall: { _defaultMat: { color: "#f1e8d8" } },
  wallWindow: { _defaultMat: { color: "#f1e8d8" }, glass: { color: "#a8d4f0", emissive: "#a8d4f0", emissiveIntensity: 0.35, opacity: 0.85 } },
  wallDoorway: { _defaultMat: { color: "#f1e8d8" } },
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
  }, [scene, name, JSON.stringify(tint)]);
  return <primitive object={obj} position={[position[0], position[1] + (name === "floorFull" ? 0 : FLOOR_Y), position[2]]} rotation={[0, rotation, 0]} scale={scale} />;
}

const W = 6; // room width in tiles (x)
const D = 5; // room depth in tiles (z)
const FLOOR_Y = 0.05; // floor tiles are 5 cm thick

function Shell() {
  const tiles: [number, number][] = [];
  for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) tiles.push([x, z]);
  return (
    <group>
      {tiles.map(([x, z]) => (
        <Prop key={`f${x}-${z}`} name="floorFull" position={[x, 0, z + 1]} />
      ))}
      {/* the slab the room stands on, like a diorama base */}
      <mesh position={[W / 2, -0.16, D / 2]} receiveShadow>
        <boxGeometry args={[W + 0.1, 0.3, D + 0.1]} />
        <meshStandardMaterial color="#5b4636" />
      </mesh>
      {/* back wall along z = 0 */}
      {Array.from({ length: W }).map((_, x) => (
        <Prop key={`wb${x}`} name={x % 2 === 1 ? "wallWindow" : "wall"} position={[x, 0, 0.05]} />
      ))}
      {/* left wall along x = 0 */}
      {Array.from({ length: D }).map((_, z) => (
        <Prop key={`wl${z}`} name={z === 1 ? "wallDoorway" : "wall"} position={[0.05, 0, z + 1]} rotation={Math.PI / 2} />
      ))}
    </group>
  );
}

/* A desk with its chair. The worker sits at `seat`, facing the desk. */
const DESKS = [
  { x: 1.3, z: 1.25, flip: false },
  { x: 2.5, z: 1.25, flip: false },
  { x: 3.7, z: 1.25, flip: false },
  { x: 1.9, z: 3.35, flip: true },
];

function DeskSet({ x, z, flip, lit }: { x: number; z: number; flip: boolean; lit: boolean }) {
  const r = flip ? Math.PI : 0;
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      <Prop name="desk" position={[-0.36, 0, 0.1]} />
      <Prop name="computerScreen" position={[-0.2, 0.38, -0.12]} tint={lit ? { metalDark: { color: "#3b3f55", emissive: "#ffc56b", emissiveIntensity: 0.9 } } : undefined} />
      <Prop name="computerKeyboard" position={[-0.12, 0.38, 0.05]} />
      <Prop name="chairDesk" position={[0, 0, 0.45]} rotation={Math.PI} />
      {lit && <pointLight position={[0, 0.65, 0.15]} intensity={0.6} distance={1.3} color="#ffc56b" />}
    </group>
  );
}

/* ---------- Characters ---------- */
const SEAT_Y = 0.17;
type Step = { to: [number, number]; then: "sit" | "idle" | "interact-right" | "emote-yes"; wait: number; face?: number; say?: string };

function Worker({ model, start, plan, label }: { model: string; start: [number, number]; plan: Step[]; label: string }) {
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
  const [mode, setMode] = useState<"walk" | "rest">("walk");
  const [say, setSay] = useState<string | undefined>();
  const current = useRef<string>("");

  const play = (name: string) => {
    if (current.current === name) return;
    const next = actions[name];
    if (!next) return;
    next.reset().fadeIn(0.25).play();
    if (current.current) actions[current.current]?.fadeOut(0.25);
    current.current = name;
  };

  useEffect(() => {
    if (group.current) group.current.position.set(start[0], 0, start[1]);
    play("idle");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions]);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g || mode !== "walk") return;
    const step = plan[i];
    const target = new THREE.Vector3(step.to[0], 0, step.to[1]);
    const delta = target.clone().sub(g.position);
    const dist = delta.length();
    if (dist < 0.02) {
      g.position.copy(target);
      if (step.face !== undefined) g.rotation.y = step.face;
      play(step.then);
      setSay(step.say);
      setMode("rest");
      window.setTimeout(() => {
        setSay(undefined);
        setI((n) => (n + 1) % plan.length);
        setMode("walk");
      }, step.wait);
      return;
    }
    play("walk");
    const speed = 0.9;
    g.position.add(delta.normalize().multiplyScalar(Math.min(dist, speed * dt)));
    const want = Math.atan2(delta.x, delta.z);
    let diff = want - g.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    g.rotation.y += diff * Math.min(1, dt * 10);
  });

  return (
    <group ref={group}>
      <primitive object={body} position={[0, current.current === "sit" ? SEAT_Y : FLOOR_Y, 0]} />
      <Html position={[0, 0.95, 0]} center distanceFactor={undefined} zIndexRange={[10, 0]}>
        <div className="bubble3d">{say ?? label}</div>
      </Html>
    </group>
  );
}

/* ---------- Scene ---------- */
function Room() {
  // Chairs sit 0.45 in front of each desk centre; seated workers face the desk.
  const seat = (d: (typeof DESKS)[number]): [number, number] => [d.x + (d.flip ? 0.07 : -0.07), d.z + (d.flip ? -0.5 : 0.5)];
  const face = (d: (typeof DESKS)[number]) => (d.flip ? 0 : Math.PI);
  return (
    <group position={[-W / 2, 0, -D / 2]}>
      <Shell />
      {DESKS.map((d, i) => (
        <DeskSet key={i} {...d} lit={i !== 3} />
      ))}
      <Prop name="bookcaseClosedWide" position={[0.35, 0, 3.6]} rotation={Math.PI / 2} />
      <Prop name="books" position={[0.3, 0.92, 3.3]} rotation={Math.PI / 2} />
      <Prop name="sideTable" position={[4.85, 0, 0.45]} />
      <Prop name="kitchenCoffeeMachine" position={[4.95, 0.43, 0.25]} />
      <Prop name="pottedPlant" position={[5.5, 0, 0.55]} />
      <Prop name="plantSmall2" position={[1.45, 0.38, 1.0]} />
      <Prop name="plantSmall1" position={[3.85, 0.38, 1.0]} />
      <Prop name="rugRectangle" position={[3.6, 0.005, 2.6]} />
      <Prop name="loungeSofa" position={[5.6, 0, 3.4]} rotation={-Math.PI / 2} />
      <Prop name="tableCoffee" position={[4.4, 0, 3.0]} />
      <Prop name="trashcan" position={[0.35, 0, 1.8]} />
      <Prop name="lampSquareFloor" position={[5.6, 0, 4.6]} />
      <Prop name="pottedPlant" position={[0.5, 0, 4.6]} />

      <Worker model="male-c" label="Tech Lead" start={[2.8, 4.1]} plan={[
        { to: [2.8, 4.1], then: "interact-right", wait: 3500, face: Math.PI, say: "Reviewing MIR-6" },
        { to: seat(DESKS[3]), then: "sit", wait: 5000, face: face(DESKS[3]) },
        { to: [4.85, 1.0], then: "idle", wait: 3000, face: Math.PI, say: "☕" },
      ]} />
      <Worker model="female-b" label="Frontend · MIR-5" start={seat(DESKS[0])} plan={[
        { to: seat(DESKS[0]), then: "sit", wait: 9000, face: face(DESKS[0]) },
      ]} />
      <Worker model="male-e" label="Backend · MIR-6" start={seat(DESKS[1])} plan={[
        { to: seat(DESKS[1]), then: "sit", wait: 7000, face: face(DESKS[1]) },
        { to: [3.4, 2.6], then: "emote-yes", wait: 2200, face: Math.PI / 4, say: "Fixed!" },
      ]} />
      <Worker model="female-d" label="DevOps · MIR-9" start={seat(DESKS[2])} plan={[
        { to: seat(DESKS[2]), then: "sit", wait: 6000, face: face(DESKS[2]) },
        { to: [4.9, 3.4], then: "idle", wait: 2500, face: Math.PI / 2 },
      ]} />
    </group>
  );
}

export default function Lab() {
  return (
    <div className="lab">
      <Canvas shadows dpr={[1, 2]} gl={{ antialias: true }}>
        <OrthographicCamera makeDefault position={[8, 8.5, 8]} zoom={130} near={-50} far={100} onUpdate={(c) => c.lookAt(0, 0.4, 0)} />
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
          <Room />
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload(F("desk"));
