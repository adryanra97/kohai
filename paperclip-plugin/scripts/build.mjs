// Builds the manifest, worker and UI bundles with the SDK's esbuild presets,
// then copies the Kenney models next to the UI bundle.
import { cp, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { createPluginBundlerPresets } from "@paperclipai/plugin-sdk/bundlers";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const watch = process.argv.includes("--watch");
const presets = createPluginBundlerPresets({ pluginRoot: root, uiEntry: "src/ui/index.tsx" });

const shared = {
  absWorkingDir: root,
  logLevel: "info",
  // The UI reuses the site's 3D office from ../web, which imports "@/..." paths.
  alias: { "@": resolve(root, "../web/src") },
  loader: { ".css": "text" },
  jsx: "automatic",
};

const builds = [presets.esbuild.manifest, presets.esbuild.worker, presets.esbuild.ui].map((options) => ({
  ...options,
  ...shared,
}));

if (watch) {
  for (const options of builds) await (await esbuild.context(options)).watch();
} else {
  await Promise.all(builds.map((options) => esbuild.build(options)));
}

await mkdir(resolve(root, "dist/ui/models"), { recursive: true });
await cp(resolve(root, "../web/public/models"), resolve(root, "dist/ui/models"), { recursive: true });
