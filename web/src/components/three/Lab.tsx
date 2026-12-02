"use client";

import { Canvas } from "@react-three/fiber";
import { Html, OrthographicCamera } from "@react-three/drei";
import { Suspense, useState } from "react";
import { DeskSet, Person, Prop, Shell, seatOf, type Desk } from "./kit";
import {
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
