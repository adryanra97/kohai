"use client";

import dynamic from "next/dynamic";

const Lab = dynamic(() => import("@/components/three/Lab"), { ssr: false });

export default function LabClient() {
  return (
    <main className="lab-page">
      <header>
        <h1>3F Engineering</h1>
        <p>Prototype of the 3D office. Models by Kenney (CC0).</p>
      </header>
      <Lab />
    </main>
  );
}
