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

/* ---------- everyday Japanese office things ---------- */

/** Grey steel filing cabinet, the standard in Japanese offices. */
export function SteelCabinet({ p, r = 0, tall = false }: { p: V3; r?: number; tall?: boolean }) {
  const h = tall ? 1.05 : 0.7;
  const n = tall ? 4 : 3;
  return (
    <Group p={p} r={r}>
      <Box p={[0, h / 2, 0]} s={[0.42, h, 0.38]} c="#b9bdc8" />
      {Array.from({ length: n }).map((_, i) => (
        <group key={i}>
          <Box p={[0, 0.06 + (i + 0.5) * ((h - 0.08) / n), 0.192]} s={[0.38, (h - 0.08) / n - 0.025, 0.01]} c="#cdd1da" />
          <Box p={[0, 0.06 + (i + 0.62) * ((h - 0.08) / n), 0.2]} s={[0.12, 0.02, 0.012]} c="#6f7585" />
          <Box p={[0, 0.06 + (i + 0.4) * ((h - 0.08) / n), 0.199]} s={[0.1, 0.035, 0.005]} c="#fffaf0" />
        </group>
      ))}
    </Group>
  );
}

/** A row of staff lockers. */
export function Lockers({ p, r = 0, n = 4 }: { p: V3; r?: number; n?: number }) {
  return (
    <Group p={p} r={r}>
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} position={[i * 0.36, 0, 0]}>
          <Box p={[0, 0.6, 0]} s={[0.34, 1.2, 0.4]} c="#9ea8b8" />
          <Box p={[0, 0.6, 0.202]} s={[0.3, 1.14, 0.01]} c="#b2bbca" />
          {[0.95, 1.0, 1.05].map((y) => (
            <Box key={y} p={[0, y, 0.21]} s={[0.18, 0.012, 0.005]} c="#5d6475" />
          ))}
          <Box p={[0.1, 0.62, 0.21]} s={[0.025, 0.08, 0.01]} c="#4a5060" />
        </group>
      ))}
    </Group>
  );
}

/** Water server with a big blue bottle. */
export function WaterServer({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <Box p={[0, 0.42, 0]} s={[0.3, 0.84, 0.3]} c="#f4f1ea" />
      <Box p={[-0.06, 0.55, 0.152]} s={[0.04, 0.05, 0.02]} c="#3f6fb8" />
      <Box p={[0.06, 0.55, 0.152]} s={[0.04, 0.05, 0.02]} c="#d8432f" />
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.12, 0.13, 0.32, 12]} />
        <Mat color="#9fd0f0" opacity={0.75} />
      </mesh>
    </group>
  );
}

/** Round wall clock. Face along +z unless rotated. */
export function WallClock({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <Group p={p} r={r}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.03, 20]} />
        <Mat color="#2a2238" />
      </mesh>
      <mesh position={[0, 0, 0.017]}>
        <circleGeometry args={[0.12, 20]} />
        <meshBasicMaterial color="#fffaf0" />
      </mesh>
      <Box p={[0, 0.04, 0.02]} s={[0.012, 0.08, 0.004]} c="#2a2238" />
      <Box p={[0.03, 0, 0.022]} s={[0.06, 0.01, 0.004]} c="#2a2238" />
    </Group>
  );
}

/** Wall calendar with a red date grid. */
export function Calendar({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <Group p={p} r={r}>
      <Box p={[0, 0, 0]} s={[0.3, 0.42, 0.01]} c="#fffaf0" />
      <Box p={[0, 0.13, 0.006]} s={[0.26, 0.12, 0.004]} c="#7fae6a" />
      {Array.from({ length: 12 }).map((_, i) => (
        <Box key={i} p={[-0.09 + (i % 4) * 0.06, -0.03 - Math.floor(i / 4) * 0.05, 0.007]} s={[0.035, 0.03, 0.003]} c={i % 4 === 3 ? "#d8432f" : "#8a90a6"} />
      ))}
    </Group>
  );
}

/** Cork board with sticky notes. */
export function CorkBoard({ p, r = 0, w = 0.9 }: { p: V3; r?: number; w?: number }) {
  const notes = ["#f7e27a", "#f2adc2", "#a8d4f0", "#b9e2a0", "#f7e27a", "#fffaf0", "#f2adc2"];
  return (
    <Group p={p} r={r}>
      <Box p={[0, 0, 0]} s={[w, 0.55, 0.03]} c="#c79a63" />
      {notes.map((c, i) => (
        <Box key={i} p={[-w / 2 + 0.12 + ((i * 0.19) % (w - 0.2)), 0.14 - (i % 3) * 0.13, 0.02]} s={[0.12, 0.1, 0.005]} c={c} r={0} />
      ))}
    </Group>
  );
}

/** Daruma doll, one eye painted in: a goal in progress. */
export function Daruma({ p, s = 1 }: { p: V3; s?: number }) {
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 0.07, 0]} castShadow>
        <sphereGeometry args={[0.07, 12, 10]} />
        <Mat color="#d8432f" />
      </mesh>
      <mesh position={[0, 0.09, 0.05]}>
        <sphereGeometry args={[0.035, 10, 8]} />
        <Mat color="#fbe9d0" />
      </mesh>
      <Box p={[-0.012, 0.095, 0.083]} s={[0.012, 0.012, 0.004]} c="#2a2238" />
    </group>
  );
}

/** Bonsai on a small stand. */
export function Bonsai({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <Box p={[0, 0.15, 0]} s={[0.3, 0.3, 0.3]} c="#5b3a26" />
      <Box p={[0, 0.34, 0]} s={[0.26, 0.08, 0.16]} c="#3b4b6b" />
      <mesh position={[0.02, 0.45, 0]} rotation={[0, 0, 0.5]}>
        <cylinderGeometry args={[0.015, 0.03, 0.18, 6]} />
        <Mat color="#5b3a26" />
      </mesh>
      {[[-0.05, 0.55, 0, 0.09], [0.08, 0.52, 0.02, 0.07], [0.0, 0.6, -0.03, 0.06]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[r, 0]} />
          <Mat color={i % 2 ? "#4f7a4a" : "#5f8f58"} />
        </mesh>
      ))}
    </group>
  );
}

/** Kamidana, the small household shrine shelf high on an office wall. */
export function Kamidana({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <Group p={p} r={r}>
      <Box p={[0, 0, 0.1]} s={[0.6, 0.03, 0.2]} c="#e2cfa6" />
      <Box p={[0, 0.1, 0.1]} s={[0.22, 0.17, 0.12]} c="#e9d9b5" />
      <Box p={[0, 0.2, 0.1]} s={[0.28, 0.03, 0.16]} c="#7a5a3e" />
      <Box p={[0, 0.06, 0.19]} s={[0.5, 0.012, 0.01]} c="#f6efdf" />
      <Box p={[-0.2, 0.05, 0.1]} s={[0.05, 0.08, 0.05]} c="#4f7a4a" />
      <Box p={[0.2, 0.05, 0.1]} s={[0.05, 0.08, 0.05]} c="#4f7a4a" />
    </Group>
  );
}

/** Papers, a binder and a mug for a desk top. Local frame of the desk. */
export function DeskClutter({ seed = 0 }: { seed?: number }) {
  const mug = ["#fffaf0", "#d8432f", "#3f6fb8", "#7fae6a"][seed % 4];
  return (
    <group>
      <Box p={[0.12, 0.45, 0.14]} s={[0.16, 0.03, 0.12]} c="#fffaf0" r={0.2} />
      <Box p={[0.12, 0.475, 0.14]} s={[0.15, 0.02, 0.11]} c="#f4efe2" r={0.35} />
      {seed % 2 === 0 && <Box p={[0.3, 0.5, -0.17]} s={[0.04, 0.14, 0.12]} c={["#3f6fb8", "#2e7d5b", "#c9a46b"][seed % 3]} />}
      <mesh position={[-0.32, 0.46, 0.12]}>
        <cylinderGeometry args={[0.025, 0.022, 0.06, 8]} />
        <Mat color={mug} />
      </mesh>
    </group>
  );
}

/** Ikebana in a low vase. */
export function Ikebana({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.09, 0.07, 0.06, 12]} />
        <Mat color="#2a2238" />
      </mesh>
      <mesh position={[0.02, 0.18, 0]} rotation={[0, 0, -0.3]}>
        <cylinderGeometry args={[0.006, 0.008, 0.28, 5]} />
        <Mat color="#4f7a4a" />
      </mesh>
      {[[0.06, 0.3, 0, "#f2adc2"], [-0.05, 0.22, 0.03, "#fffaf0"], [0.0, 0.26, -0.04, "#f7c6d4"]].map(([x, y, z, c], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]}>
          <icosahedronGeometry args={[0.035, 0]} />
          <Mat color={c as string} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- the street ---------- */

/** Wooden utility pole with a cross-arm and a transformer can. */
export function UtilityPole({ p, h = 3.4 }: { p: V3; h?: number }) {
  return (
    <group position={p}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, h, 8]} />
        <Mat color="#8f8a80" />
      </mesh>
      <Box p={[0, h - 0.25, 0]} s={[0.9, 0.05, 0.06]} c="#6f6a60" />
      <Box p={[0, h - 0.55, 0]} s={[0.6, 0.04, 0.05]} c="#6f6a60" />
      <mesh position={[0.14, h - 0.95, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.26, 10]} />
        <Mat color="#9ba1ad" />
      </mesh>
      <Box p={[0, 1.4, 0.07]} s={[0.12, 0.5, 0.01]} c="#f3b54a" />
    </group>
  );
}

/** Red post box. */
export function PostBox({ p }: { p: V3 }) {
  return (
    <group position={p}>
      <Box p={[0, 0.3, 0]} s={[0.26, 0.6, 0.24]} c="#d8432f" />
      <Box p={[0, 0.62, 0]} s={[0.3, 0.05, 0.28]} c="#b8362a" />
      <Box p={[0, 0.48, 0.122]} s={[0.16, 0.03, 0.01]} c="#2a2238" />
    </group>
  );
}

/** A mamachari, the city bicycle with a front basket. */
export function Bicycle({ p, r = 0, color = "#5a7fd6" }: { p: V3; r?: number; color?: string }) {
  return (
    <Group p={p} r={r}>
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, 0.16, 0]}>
          <torusGeometry args={[0.15, 0.015, 6, 16]} />
          <Mat color="#2a2238" />
        </mesh>
      ))}
      <Box p={[0, 0.25, 0]} s={[0.44, 0.03, 0.03]} c={color} />
      <Box p={[-0.08, 0.32, 0]} s={[0.03, 0.18, 0.03]} c={color} />
      <Box p={[-0.08, 0.42, 0]} s={[0.12, 0.03, 0.06]} c="#2a2238" />
      <Box p={[0.22, 0.4, 0]} s={[0.03, 0.2, 0.03]} c={color} />
      <Box p={[0.3, 0.42, 0]} s={[0.14, 0.1, 0.16]} c="#c9c2b8" />
    </Group>
  );
}

/** Vertical shop sign (tate-kanban). Text is drawn by the caller. */
export function TateKanban({ p, r = 0, color, h = 1.6 }: { p: V3; r?: number; color: string; h?: number }) {
  return (
    <Group p={p} r={r}>
      <Box p={[0, 0, 0]} s={[0.36, h, 0.1]} c={color} glow={0.45} emissive={color} />
      <Box p={[0, h / 2 + 0.03, 0]} s={[0.4, 0.05, 0.12]} c="#2a2238" />
      <Box p={[0, -h / 2 - 0.03, 0]} s={[0.4, 0.05, 0.12]} c="#2a2238" />
    </Group>
  );
}

/** Outdoor air-conditioner unit. */
export function ACUnit({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <Group p={p} r={r}>
      <Box p={[0, 0.17, 0]} s={[0.5, 0.34, 0.22]} c="#e8e6df" />
      <mesh position={[-0.07, 0.17, 0.112]}>
        <circleGeometry args={[0.11, 16]} />
        <meshBasicMaterial color="#8a90a6" />
      </mesh>
    </Group>
  );
}
