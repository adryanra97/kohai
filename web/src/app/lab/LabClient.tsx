"use client";

import dynamic from "next/dynamic";

const Lab = dynamic(() => import("@/components/three/Lab"), { ssr: false });

export default function LabClient() {
  return (
    <main className="lab-page">
      <header>
        <h1>Mirai K.K. 3D</h1>
        <p>Prototype office floors. Furniture and characters by Kenney (CC0); Japanese props drawn in code.</p>
      </header>
      <Lab />
    </main>
  );
}
