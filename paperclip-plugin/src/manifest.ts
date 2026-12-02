import type { PaperclipPluginManifestV1 } from "@paperclipai/plugin-sdk";

export const PLUGIN_ID = "adryanra97.kohai";
export const OFFICE_DATA_KEY = "office";
export const officeChannel = (companyId: string) => `office:${companyId}`;

/**
 * Kohai reads the company and draws it; it never changes anything. The only
 * capabilities it asks for are reads, event subscriptions and two UI slots.
 */
const manifest: PaperclipPluginManifestV1 = {
  id: PLUGIN_ID,
  apiVersion: 1,
  version: "0.1.0",
  displayName: "Kohai office",
  description: "Watch the company's agents work in a 3D Japanese office, driven by live Paperclip events.",
  author: "Adryan Rizky Alviano",
  categories: ["ui"],
  capabilities: [
    "agents.read",
    "issues.read",
    "approvals.read",
    "events.subscribe",
    "ui.page.register",
    "ui.dashboardWidget.register",
  ],
  entrypoints: {
    worker: "./dist/worker.js",
    ui: "./dist/ui",
  },
  ui: {
    slots: [
      {
        type: "page",
        id: "kohai-office-page",
        displayName: "Office",
        exportName: "OfficePage",
        routePath: "kohai-office",
      },
      {
        type: "dashboardWidget",
        id: "kohai-office-widget",
        displayName: "Office right now",
        exportName: "OfficeWidget",
      },
    ],
  },
};

export default manifest;
