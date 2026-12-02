import { definePlugin, runWorker, type PluginContext, type PluginEvent } from "@paperclipai/plugin-sdk";
import { OFFICE_DATA_KEY, officeChannel } from "./manifest.js";
import { describeEvent, toSnapshot, WATCHED_EVENTS } from "./snapshot.js";

/** Agent names per company, so event lines can say who did something. */
const names = new Map<string, Record<string, string>>();

async function loadSnapshot(ctx: PluginContext, companyId: string) {
  const [agents, issues, approvals] = await Promise.all([
    ctx.agents.list({ companyId, limit: 200, offset: 0 }),
    ctx.issues.list({ companyId, limit: 200, offset: 0 }),
    ctx.approvals.list({ companyId, status: "pending" }),
  ]);
  names.set(companyId, Object.fromEntries(agents.map((a) => [a.id, a.name])));
  return toSnapshot(companyId, agents, issues, approvals);
}

const plugin = definePlugin({
  async setup(ctx) {
    // The page asks for the whole office once, then follows the event stream.
    ctx.data.register(OFFICE_DATA_KEY, async (params) => {
      const companyId = typeof params.companyId === "string" ? params.companyId : "";
      if (!companyId) return null;
      return await loadSnapshot(ctx, companyId);
    });

    for (const type of WATCHED_EVENTS) {
      ctx.events.on(type, async (event: PluginEvent) => {
        if (!names.has(event.companyId)) await loadSnapshot(ctx, event.companyId);
        const line = describeEvent(event, names.get(event.companyId) ?? {});
        if (!line) return;
        const channel = officeChannel(event.companyId);
        ctx.streams.open(channel, event.companyId);
        ctx.streams.emit(channel, line);
      });
    }

    ctx.logger.info("Kohai office ready");
  },

  async onHealth() {
    return { status: "ok", message: "Kohai office ready" };
  },
});

export default plugin;
runWorker(plugin, import.meta.url);
