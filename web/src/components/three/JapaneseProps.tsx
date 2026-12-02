"use client";

/*
 * Low-poly Japanese office props, built from primitives so they match the
 * Kenney models without borrowing anyone's art. Units: 1 = one floor tile.
 */
import type { ReactNode } from "react";

type V3 = [number, number, number];

function Mat({ color, emissive, glow = 0, opacity }: { color: string; emissive?: string; glow?: number; opacity?: number }) {
  return (
    <meshStandardMaterial
      color={color}
      emissive={emissive ?? "#000"}
      emissiveIntensity={glow}
      flatShading
      roughness={0.85}
      transparent={opacity !== undefined}
      opacity={opacity ?? 1}
    />
  );
}

function Box({ p, s, c, glow, emissive, opacity, r = 0 }: { p: V3; s: V3; c: string; glow?: number; emissive?: string; opacity?: number; r?: number }) {
  return (
    <mesh position={p} rotation={[0, r, 0]} castShadow receiveShadow>
      <boxGeometry args={s} />
      <Mat color={c} glow={glow} emissive={emissive} opacity={opacity} />
    </mesh>
  );
}

function Group({ p, r = 0, children }: { p: V3; r?: number; children: ReactNode }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      {children}
    </group>
  );
}

const WOOD_DARK = "#5b3a26";
const WOOD = "#9a6a45";
const PAPER = "#f6efdf";

/** Sliding paper screen, `w` tiles wide, standing on its bottom edge. */
export function Shoji({ p, w = 2, h = 1.05, r = 0 }: { p: V3; w?: number; h?: number; r?: number }) {
  const cols = Math.round(w * 4);
  const rows = 5;
  return (
    <Group p={p} r={r}>
      <Box p={[w / 2, h / 2, 0]} s={[w, h, 0.02]} c={PAPER} glow={0.25} emissive="#fff3d6" />
      {Array.from({ length: cols + 1 }).map((_, i) => (
        <Box key={`c${i}`} p={[(i * w) / cols, h / 2, 0.012]} s={[0.025, h, 0.03]} c={WOOD_DARK} />
      ))}
      {Array.from({ length: rows + 1 }).map((_, i) => (
        <Box key={`r${i}`} p={[w / 2, (i * h) / rows, 0.012]} s={[w, 0.025, 0.03]} c={WOOD_DARK} />
      ))}
    </Group>
  );
}

/** Raised tatami platform with a low table and cushions. */
export function TatamiCorner({ p, w = 2, d = 2, r = 0, children }: { p: V3; w?: number; d?: number; r?: number; children?: ReactNode }) {
  const mats: V3[] = [];
  for (let x = 0; x < w; x += 1) for (let z = 0; z < d; z += 0.5) mats.push([x + 0.5, 0.11, z + 0.25]);
  return (
    <Group p={p} r={r}>
      <Box p={[w / 2, 0.05, d / 2]} s={[w, 0.1, d]} c={WOOD} />
      {mats.map((m, i) => (
        <group key={i}>
          <Box p={m} s={[0.96, 0.025, 0.46]} c={i % 2 ? "#c9c48a" : "#cfca92"} />
          <Box p={[m[0], 0.125, m[2] - 0.225]} s={[0.96, 0.012, 0.02]} c="#2f3b2a" />
        </group>
      ))}
      {/* chabudai, the low table */}
      <Box p={[w / 2, 0.27, d / 2]} s={[0.7, 0.05, 0.5]} c={WOOD_DARK} />
      {[[-0.28, -0.18], [0.28, -0.18], [-0.28, 0.18], [0.28, 0.18]].map(([dx, dz], i) => (
        <Box key={i} p={[w / 2 + dx, 0.18, d / 2 + dz]} s={[0.05, 0.14, 0.05]} c={WOOD_DARK} />
      ))}
      {/* tea set */}
      <mesh position={[w / 2 - 0.1, 0.33, d / 2]} castShadow>
        <cylinderGeometry args={[0.06, 0.07, 0.08, 10]} />
        <Mat color="#4f6b5a" />
      </mesh>
      <mesh position={[w / 2 + 0.12, 0.32, d / 2 + 0.08]} castShadow>
        <cylinderGeometry args={[0.03, 0.025, 0.05, 8]} />
        <Mat color="#e9e1cf" />
      </mesh>
      {/* zabuton cushions */}
      {[[-0.55, 0], [0.55, 0], [0, 0.5]].map(([dx, dz], i) => (
        <Box key={`z${i}`} p={[w / 2 + dx, 0.15, d / 2 + dz]} s={[0.36, 0.05, 0.36]} c={["#b8475a", "#3f5f8f", "#b8475a"][i]} />
      ))}
      {children}
    </Group>
  );
}

/** Indigo noren curtain hung across a doorway. */
export function Noren({ p, r = 0, w = 0.9, mark = "和" }: { p: V3; r?: number; w?: number; mark?: string }) {
  const panels = 3;
  return (
    <Group p={p} r={r}>
      <Box p={[w / 2, 1.0, 0]} s={[w + 0.1, 0.03, 0.03]} c={WOOD_DARK} />
      {Array.from({ length: panels }).map((_, i) => (
        <Box key={i} p={[(w / panels) * (i + 0.5), 0.8, 0.01]} s={[w / panels - 0.03, 0.38, 0.015]} c="#2d3e6e" />
      ))}
      <mesh position={[w / 2, 0.82, 0.025]}>
        <circleGeometry args={[0.09, 20]} />
        <meshBasicMaterial color="#f6efdf" />
      </mesh>
      <group>{mark ? null : null}</group>
    </Group>
  );
}

/** Drinks vending machine with a lit front. */
export function VendingMachine({ p, r = 0, color = "#d9443b" }: { p: V3; r?: number; color?: string }) {
  return (
    <Group p={p} r={r}>
      <Box p={[0, 0.48, 0]} s={[0.5, 0.96, 0.38]} c={color} />
      <Box p={[0, 0.68, 0.192]} s={[0.42, 0.42, 0.01]} c="#fdf6e6" glow={0.7} emissive="#fff6dc" />
      {[0, 1, 2].map((row) =>
        [0, 1, 2, 3, 4].map((col) => (
          <Box
            key={`${row}${col}`}
            p={[-0.16 + col * 0.08, 0.55 + row * 0.13, 0.2]}
            s={[0.045, 0.08, 0.01]}
            c={["#3a9c8f", "#f3b54a", "#5a7fd6", "#e57a96", "#8db580"][(col + row) % 5]}
            glow={0.3}
            emissive={["#3a9c8f", "#f3b54a", "#5a7fd6", "#e57a96", "#8db580"][(col + row) % 5]}
          />
        )),
      )}
      <Box p={[0, 0.2, 0.19]} s={[0.32, 0.08, 0.02]} c="#2a2238" />
      <Box p={[0.16, 0.38, 0.19]} s={[0.05, 0.1, 0.02]} c="#c9c2b8" />
    </Group>
  );
}

/** Potted sakura tree. */
export function Sakura({ p, s = 1 }: { p: V3; s?: number }) {
  const blossoms: [V3, number][] = [
    [[0, 0.95, 0], 0.32],
    [[0.22, 0.85, 0.1], 0.22],
    [[-0.2, 0.88, -0.08], 0.24],
    [[0.05, 1.12, -0.12], 0.2],
    [[-0.08, 0.8, 0.2], 0.18],
  ];
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.12, 0.2, 8]} />
        <Mat color="#2f3b55" />
      </mesh>
      <mesh position={[0, 0.45, 0]} rotation={[0, 0, 0.12]} castShadow>
        <cylinderGeometry args={[0.025, 0.045, 0.6, 6]} />
        <Mat color="#5b3a26" />
      </mesh>
      {blossoms.map(([pos, r], i) => (
        <mesh key={i} position={pos} castShadow>
          <icosahedronGeometry args={[r, 0]} />
          <Mat color={i % 2 ? "#f7c6d4" : "#f2adc2"} />
        </mesh>
      ))}
    </group>
  );
}

/** Getabako, the shoe lockers by an entrance. */
export function ShoeLocker({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <Group p={p} r={r}>
      <Box p={[0, 0.45, 0]} s={[0.9, 0.9, 0.36]} c="#c9b28f" />
      {[0, 1, 2].map((row) =>
        [0, 1, 2].map((col) => (
          <group key={`${row}${col}`}>
            <Box p={[-0.29 + col * 0.29, 0.17 + row * 0.28, 0.183]} s={[0.26, 0.24, 0.01]} c="#b39c79" />
            <Box p={[-0.29 + col * 0.29, 0.25 + row * 0.28, 0.19]} s={[0.08, 0.02, 0.01]} c="#5b3a26" />
          </group>
        )),
      )}
    </Group>
  );
}

/** Umbrella stand with three umbrellas. */
export function UmbrellaStand({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.3, 10]} />
        <Mat color="#4b5274" />
      </mesh>
      {["#e57a96", "#5a7fd6", "#f3b54a"].map((c, i) => (
        <mesh key={i} position={[-0.04 + i * 0.04, 0.42, 0]} rotation={[0, 0, -0.15 + i * 0.15]} castShadow>
          <cylinderGeometry args={[0.012, 0.035, 0.55, 6]} />
          <Mat color={c} />
        </mesh>
      ))}
    </group>
  );
}

/** Red paper lantern hanging from the ceiling. */
export function Lantern({ p, text = true }: { p: V3; text?: boolean }) {
  return (
    <group position={p}>
      <Box p={[0, 0.2, 0]} s={[0.01, 0.4, 0.01]} c="#2a2238" />
      <mesh position={[0, -0.05, 0]} castShadow>
        <sphereGeometry args={[0.13, 10, 8]} />
        <Mat color="#d8432f" emissive="#ff8a5c" glow={0.6} />
      </mesh>
      <Box p={[0, 0.08, 0]} s={[0.12, 0.03, 0.12]} c="#2a2238" />
      <Box p={[0, -0.18, 0]} s={[0.12, 0.03, 0.12]} c="#2a2238" />
      {text && null}
    </group>
  );
}

/** Lucky cat for the reception counter. */
export function ManekiNeko({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <Group p={p} r={r}>
      <mesh position={[0, 0.06, 0]} castShadow>
        <sphereGeometry args={[0.06, 10, 8]} />
        <Mat color="#fffaf0" />
      </mesh>
      <mesh position={[0, 0.15, 0]} castShadow>
        <sphereGeometry args={[0.05, 10, 8]} />
        <Mat color="#fffaf0" />
      </mesh>
      <Box p={[-0.03, 0.2, 0]} s={[0.02, 0.03, 0.02]} c="#fffaf0" />
      <Box p={[0.03, 0.2, 0]} s={[0.02, 0.03, 0.02]} c="#fffaf0" />
      <Box p={[0.06, 0.17, 0]} s={[0.025, 0.06, 0.025]} c="#fffaf0" />
      <Box p={[0, 0.1, 0.045]} s={[0.04, 0.012, 0.01]} c="#d8432f" />
      <mesh position={[0, 0.085, 0.05]}>
        <sphereGeometry args={[0.012, 6, 6]} />
        <Mat color="#f3c23a" />
      </mesh>
    </Group>
  );
}

/** Hanging scroll on a wall. */
export function Kakejiku({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <Group p={p} r={r}>
      <Box p={[0, 0, 0]} s={[0.32, 0.7, 0.01]} c="#e9dfc8" />
      <Box p={[0, 0.36, 0.005]} s={[0.36, 0.03, 0.03]} c={WOOD_DARK} />
      <Box p={[0, -0.36, 0.005]} s={[0.36, 0.03, 0.03]} c={WOOD_DARK} />
      <Box p={[0, 0.08, 0.008]} s={[0.04, 0.32, 0.005]} c="#2a2238" />
      <mesh position={[0, -0.18, 0.009]}>
        <circleGeometry args={[0.05, 16]} />
        <meshBasicMaterial color="#d8432f" />
      </mesh>
    </Group>
  );
}

/** Whiteboard on wheels. */
export function Whiteboard({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <Group p={p} r={r}>
      <Box p={[0, 0.72, 0]} s={[0.9, 0.55, 0.03]} c="#fbfbf8" />
      <Box p={[0, 0.72, -0.005]} s={[0.94, 0.59, 0.02]} c="#8a90a6" />
      <Box p={[-0.42, 0.35, 0]} s={[0.03, 0.7, 0.03]} c="#8a90a6" />
      <Box p={[0.42, 0.35, 0]} s={[0.03, 0.7, 0.03]} c="#8a90a6" />
      <Box p={[-0.2, 0.82, 0.02]} s={[0.25, 0.12, 0.005]} c="#5a7fd6" opacity={0.85} />
      <Box p={[0.12, 0.62, 0.02]} s={[0.3, 0.1, 0.005]} c="#e57a96" opacity={0.85} />
      <Box p={[0.2, 0.82, 0.02]} s={[0.18, 0.02, 0.005]} c="#2a2238" />
      <Box p={[0.2, 0.78, 0.02]} s={[0.14, 0.02, 0.005]} c="#2a2238" />
    </Group>
  );
}

/** Tea cart pushed by the office helper. Local +z is forward. */
export function TeaCart() {
  return (
    <group position={[0, 0, 0.42]}>
      <Box p={[0, 0.32, 0]} s={[0.36, 0.03, 0.26]} c="#c9c2b8" />
      <Box p={[0, 0.12, 0]} s={[0.36, 0.03, 0.26]} c="#c9c2b8" />
      {[[-0.16, -0.11], [0.16, -0.11], [-0.16, 0.11], [0.16, 0.11]].map(([x, z], i) => (
        <Box key={i} p={[x, 0.17, z]} s={[0.02, 0.34, 0.02]} c="#8a90a6" />
      ))}
      <mesh position={[-0.08, 0.39, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 0.1, 10]} />
        <Mat color="#4f6b5a" />
      </mesh>
      {[0.05, 0.13].map((x) => (
        <mesh key={x} position={[x, 0.36, 0.05]} castShadow>
          <cylinderGeometry args={[0.025, 0.02, 0.05, 8]} />
          <Mat color="#e9e1cf" />
        </mesh>
      ))}
    </group>
  );
}

/** A cardboard box carried in front of the chest. Local +z is forward. */
export function CarriedBox() {
  return <Box p={[0, 0.36, 0.2]} s={[0.26, 0.2, 0.2]} c="#c79a63" />;
}

/** Lift doors set into a wall. */
export function LiftDoors({ p, r = 0, label }: { p: V3; r?: number; label?: string }) {
  return (
    <Group p={p} r={r}>
      <Box p={[0, 0.55, 0]} s={[0.7, 1.1, 0.04]} c="#8a90a6" />
      <Box p={[-0.165, 0.52, 0.025]} s={[0.31, 1.0, 0.02]} c="#c3c8d8" />
      <Box p={[0.165, 0.52, 0.025]} s={[0.31, 1.0, 0.02]} c="#b5bbcf" />
      <Box p={[0, 1.16, 0.02]} s={[0.24, 0.08, 0.02]} c="#1b2034" glow={0.8} emissive="#f3b54a" />
      {label ? null : null}
    </Group>
  );
}

/** Paper document trays, a Japanese office staple. */
export function PaperTray({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <Group p={p} r={r}>
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Box p={[0, 0.02 + i * 0.05, 0]} s={[0.2, 0.01, 0.16]} c="#8a90a6" />
          <Box p={[0, 0.035 + i * 0.05, 0]} s={[0.17, 0.02, 0.14]} c="#fffaf0" />
        </group>
      ))}
    </Group>
  );
}
