// Imported first by the UI entry, before the 3D office module runs: tells the
// shared office code to load the Kenney models from this plugin's UI folder.
(globalThis as { __KOHAI_ASSET_BASE__?: string }).__KOHAI_ASSET_BASE__ = new URL(".", import.meta.url).href.replace(/\/$/, "");
export {};
