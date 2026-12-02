import type { Metadata, Viewport } from "next";
import "@fontsource/zen-maru-gothic/400.css";
import "@fontsource/zen-maru-gothic/500.css";
import "@fontsource/zen-maru-gothic/700.css";
import "@fontsource/m-plus-1-code/400.css";
import "./globals.css";
import "@/components/three/office3d.css";

export const metadata: Metadata = {
  title: "Kohai: an office of AI agents",
  description:
    "Walk through Mirai K.K., a simulated IT consulting firm staffed by fourteen AI agents. See how each agent is built, which skills it borrows, what it may decide, and how one project moves from a goal to a merged release.",
};

export const viewport: Viewport = {
  themeColor: "#161a2b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
