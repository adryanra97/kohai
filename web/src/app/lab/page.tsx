import type { Metadata } from "next";
import LabClient from "./LabClient";

export const metadata: Metadata = {
  title: "Kohai lab: 3D office prototype",
  robots: { index: false },
};

export default function Page() {
  return <LabClient />;
}
