"use client";

/* Shared building blocks for the 3D office: Kenney props, room shells, desks, people. */
import { useFrame } from "@react-three/fiber";
import { Html, useAnimations, useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { CarriedBox, PaperTray, TeaCart } from "./JapaneseProps";

/**
 * Where the Kenney models are served from. The site serves them at /models;
 * the Paperclip plugin sets globalThis.__KOHAI_ASSET_BASE__ to its own UI folder.
 */
const assetBase = () => ((globalThis as { __KOHAI_ASSET_BASE__?: string }).__KOHAI_ASSET_BASE__ ?? "");
export const F = (name: string) => `${assetBase()}/models/furniture/${name}.glb`;
export const C = (name: string) => `${assetBase()}/models/characters/character-${name}.glb`;
export const FLOOR_Y = 0.05; // Kenney floor tiles are 5 cm thick

/* ---------- Kenney props with house colours ---------- */
export type Tint = Record<string, { color?: string; emissive?: string; emissiveIntensity?: number; opacity?: number }>;

const WALL = "#f1e8d8";
const HOUSE: Record<string, Tint> = {
  floorFull: { wood: { color: "#b07a52" } },
  wall: { _defaultMat: { color: WALL } },
  wallWindow: { _defaultMat: { color: WALL }, glass: { color: "#a8d4f0", emissive: "#a8d4f0", emissiveIntensity: 0.35, opacity: 0.85 } },
  wallDoorway: { _defaultMat: { color: WALL } },
};

export function Prop({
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
export function Shell({
  w,
  d,
  windows,
  door,
  solid,
  floorColor = "#b07a52",
  children,
}: {
  w: number;
  d: number;
  windows: number[];
  door?: number;
  /** One plank-textured slab instead of a Kenney tile per cell (far fewer draw calls). */
  solid?: boolean;
  floorColor?: string;
  children?: ReactNode;
}) {
  const tiles: [number, number][] = [];
  if (!solid) for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) tiles.push([x, z]);
  return (
    <group>
      {solid ? (
        <mesh position={[w / 2, FLOOR_Y / 2, d / 2]} receiveShadow>
          <boxGeometry args={[w, FLOOR_Y, d]} />
          <meshStandardMaterial map={plankTexture(w, d)} color={floorColor} roughness={0.9} />
        </mesh>
      ) : (
        tiles.map(([x, z]) => <Prop key={`f${x}-${z}`} name="floorFull" position={[x, 0, z + 1]} />)
      )}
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


const plankCache = new Map<string, THREE.Texture>();
/** Wood planks drawn on a canvas, one board per tile row, so a whole floor is one mesh. */
function plankTexture(w: number, d: number) {
  const key = `${w}x${d}`;
  const hit = plankCache.get(key);
  if (hit) return hit;
  const px = 64;
  const c = document.createElement("canvas");
  c.width = w * px;
  c.height = d * px;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, c.width, c.height);
  const rows = d * 4;
  for (let r = 0; r < rows; r++) {
    const y = (r * c.height) / rows;
    g.fillStyle = r % 2 ? "#f3ece4" : "#fbf6ef";
    g.fillRect(0, y, c.width, c.height / rows);
    g.fillStyle = "#d9c7b4";
    g.fillRect(0, y, c.width, 1.5);
    const off = (r * 37) % (2 * px);
    for (let x = off; x < c.width; x += 2 * px) g.fillRect(x, y, 1.5, c.height / rows);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  plankCache.set(key, t);
  return t;
}

/* ---------- Desks ---------- */
export type Desk = { x: number; z: number; rot: number; lit?: boolean };

/** Where the worker sits, and which way they face, for a desk. */
export function seatOf(d: Desk): { at: [number, number]; face: number } {
  const lx = -0.07;
  const lz = 0.5;
  const cos = Math.cos(d.rot);
  const sin = Math.sin(d.rot);
  return { at: [d.x + lx * cos + lz * sin, d.z - lx * sin + lz * cos], face: d.rot + Math.PI };
}

export function DeskSet({ x, z, rot, lit, tray }: Desk & { tray?: boolean }) {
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
export type Anim = "sit" | "idle" | "interact-right" | "emote-yes" | "pick-up";
export type Step = { to: [number, number]; then: Anim; wait: number; face?: number; say?: string; y?: number };

export const TEAM_TAG: Record<string, string> = {
  engineering: "#6f8fe0",
  executive: "#c9a46b",
  staff: "#9ba1b8",
};

export function Person({
  model,
  label,
  team = "staff",
  start,
  plan,
  carry,
  show = true,
}: {
  show?: boolean;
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
      <Html position={[0, lift + 0.95, 0]} center zIndexRange={[10, 0]} style={{ display: show ? undefined : "none" }}>
        <div className="tag3d">
          <span className="tag3d-dot" style={{ background: TEAM_TAG[team] ?? TEAM_TAG.staff }} />
          {say ?? label}
        </div>
      </Html>
    </group>
  );
}

