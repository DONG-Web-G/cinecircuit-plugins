// Smoke test for unified dashboard widgets (dashboard.widget + dashboard_widget switch).
// Usage: node tools/smoke_dashboard_widgets.mjs [fixturesDir]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const fixturesDir = process.argv[2] || path.resolve(repoRoot, "..", "_ccdocs");

function readJsonSafe(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch {
    return fallback;
  }
}

const pluginsSnapshot = readJsonSafe(path.join(fixturesDir, "_dw_plugins_snapshot.json"), { items: [] });
const items = (pluginsSnapshot.items || []).map((it) => ({
  ...it,
  config: { ...(it.config || {}), dashboard_widget: true },
}));

function fixtureFor(url, currentPid) {
  const clean = String(url).split("?")[0];
  if (clean === "/plugins/" || clean === "/plugins") {
    const base = items.filter((x) => x.id !== currentPid);
    const orig = (pluginsSnapshot.items || []).find((x) => x.id === currentPid) || { id: currentPid, enabled: true };
    return { items: [...base, { ...orig, config: { ...(orig.config || {}), dashboard_widget: true } }] };
  }
  const mRun = clean.match(/^\/plugins\/([^/]+)\/runs$/);
  if (mRun) return readJsonSafe(path.join(fixturesDir, `_dw_runs_${mRun[1]}.json`), { items: [] });
  const mApi = clean.match(/^\/plugins\/([^/]+)\/api\/([^/]+)$/);
  if (mApi) {
    const pid = mApi[1];
    if (pid === "embyusermanager") {
      if (mApi[2] === "widget_status") return { success: true, data: { enabled: true } };
      if (mApi[2] === "dashboard") return { success: true, data: {
        total: 5, allowed: 3, blocked: 1, disabled: 1, registered: 4,
        subscriptions: 6, pending: 2, available: 1, servers: 1,
      } };
    }
    if (pid === "magicflow") {
      return { data: { ready: true, version: "1.1.15", services: [
        { id: "s1", name: "订阅检索", cron: "*/30 * * * *", running: false },
        { id: "s2", name: "自动整理", cron: "*/5 * * * *", running: true },
      ] } };
    }
    return readJsonSafe(path.join(fixturesDir, `_dw_${pid}.json`), {});
  }
  return {};
}

function collectText(node, out = []) {
  if (node == null || typeof node === "boolean") return out;
  if (typeof node === "string" || typeof node === "number") {
    out.push(String(node));
    return out;
  }
  if (Array.isArray(node)) {
    for (const c of node) collectText(c, out);
    return out;
  }
  if (typeof node === "object") {
    if (node.children !== undefined) collectText(node.children, out);
  }
  return out;
}

const selected = new Set(process.argv.slice(3));
const manifestDirs = fs.readdirSync(path.join(repoRoot, "plugins"))
  .filter((d) => !selected.size || selected.has(d))
  .filter((d) => fs.existsSync(path.join(repoRoot, "plugins", d, "manifest.json")))
  .sort();

let tested = 0;
const failures = [...selected].filter(id => !manifestDirs.includes(id)).map(id => `Unknown plugin: ${id}`);

for (const pid of manifestDirs) {
  const mp = path.join(repoRoot, "plugins", pid, "manifest.json");
  const manifest = readJsonSafe(mp, {});
  const switchField = (manifest.config_schema?.fields || []).find((f) => f.key === "dashboard_widget");
  // Standalone configuration editors need no dashboard or widget toggle.
  if (!switchField && manifest.capabilities?.length === 1 && manifest.capabilities[0] === "configuration_only") continue;
  if (!switchField || switchField.input_type !== "switch" || switchField.default !== false) {
    failures.push(`${pid}: missing or invalid dashboard_widget switch in manifest`);
    continue;
  }
  if (manifest.frontend_module !== "frontend.js") {
    failures.push(`${pid}: frontend_module not set`);
    continue;
  }

  const registered = [];
  const mountedFns = [];
  const baseSdk = {
    request: async (url) => fixtureFor(url, pid),
    registerContribution: (c) => registered.push(c),
    ui: { components: {}, tokens: {} },
    vue: {
      ref: (v) => ({ value: v }),
      computed: (fn) => ({ get value() { return fn(); } }),
      defineComponent: (o) => o,
      h: (type, props, children) => ({ type, props, children }),
      resolveComponent: (name) => name,
      onMounted: (fn) => mountedFns.push(fn),
      onUnmounted: () => {},
      nextTick: (fn) => Promise.resolve().then(() => (fn ? fn() : null)),
      watch: () => () => {},
    },
  };
  const sdk = new Proxy(baseSdk, {
    get(t, k) {
      if (k in t) return t[k];
      return (...args) => ({ on: () => () => {}, dispose: () => {} });
    },
  });

  globalThis.__CINECIRCUIT_PLUGIN_VUE_RUNTIME__ = sdk.vue;
  const modPath = path.join(repoRoot, "plugins", pid, "frontend.js");
  const mod = await import(pathToFileURL(modPath).href + "?v=" + Date.now() + "_" + pid);
  if (typeof mod.install !== "function") {
    failures.push(`${pid}: install export missing`);
    continue;
  }
  mod.install(sdk);
  const contrib = registered.find((c) => c.slot === "dashboard.widget");
  if (!contrib) {
    failures.push(`${pid}: dashboard.widget contribution not registered`);
    continue;
  }
  await new Promise((r) => setTimeout(r, 30));
  if (typeof contrib.when !== "function" || contrib.when() !== true) {
    failures.push(`${pid}: contribution when() did not enable with switch on`);
    continue;
  }

  const setup = contrib.component.setup;
  const renderFn = setup ? setup({ context: {} }) : null;
  // Render BEFORE data resolves (initial loading state must not throw)
  const earlyTree = typeof renderFn === "function" ? renderFn() : null;
  collectText(earlyTree);
  for (const fn of mountedFns) await fn();
  await new Promise((r) => setTimeout(r, 50));
  const tree = typeof renderFn === "function" ? renderFn() : null;
  const texts = collectText(tree).filter((s) => !s.includes("mdi-"));
  const joined = texts.join(" | ");
  if (joined.includes("undefined") || joined.includes("NaN") || joined.includes("[object Object]")) {
    failures.push(`${pid}: rendered text contains bad token -> ${joined.slice(0, 240)}`);
    continue;
  }
  const hero = tree?.children?.[0]?.children?.[1];
  const hmain = hero?.children?.[0];
  const hrow = Array.isArray(hmain?.children) ? hmain.children[1] : null;
  const hval = hrow?.children?.[0]?.children ?? hmain?.children?.[1]?.children ?? "?";
  const sideRows = Array.isArray(hero?.children?.[1]?.children) ? hero.children[1].children : [];
  const metricVals = pid === "embyusermanager"
    ? texts.filter(text => /^\d+$/.test(text))
    : [hval ?? "?", ...sideRows.map((r) => (r?.children?.[1]?.children) ?? "?")];
  if (pid === "embyusermanager" && metricVals.join(",") !== "5,3,1,1,4,6,2") {
    failures.push(pid + ": unexpected user distribution or totals");
    continue;
  }
  console.log(`OK ${pid.padEnd(28)} metrics=[${metricVals.join(", ")}] rowsSample=${texts.slice(-6).join(" / ").slice(0, 90)}`);
  tested++;
}

if (failures.length) {
  console.error("FAILURES:\n" + failures.join("\n"));
  process.exit(1);
}
console.log(`ALL ${tested} dashboard widgets passed`);
process.exit(0);
