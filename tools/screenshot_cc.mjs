// Screenshot CineCircuit plugin pages using the local Edge via Playwright CDP.
// Usage: node tools/screenshot_cc.mjs <token> <out.png> [pluginId]
import { chromium } from "playwright-core";

const [token, outPath, pluginId = "seedcleaner"] = process.argv.slice(2);
const BASE = "http://192.168.137.98:8000";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
// Inject the auth token into localStorage before the app loads.
await ctx.addInitScript((t) => {
  window.localStorage.setItem("cc_access_token", t);
  window.sessionStorage.setItem("cc_access_token", t);
}, token);

const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE_ERR:", m.text().slice(0, 300)); });
page.on("pageerror", (e) => console.log("PAGE_ERR:", String(e).slice(0, 300)));

// Navigate to the plugin page route. CC uses hash/history routing; try a few.
await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(4000);

// Try to find and click into the plugin via its route.
// CC plugin pages are typically at /#/plugins/<id> or /plugins/<id>.
const candidates = [
  BASE + "/#/plugin-" + pluginId,
  BASE + "/#/" + pluginId,
  BASE + "/#/plugins/" + pluginId,
];
let landed = false;
for (const url of candidates) {
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 15000 });
    await page.waitForTimeout(4000);
    const text = await page.evaluate(() => document.body.innerText.slice(0, 500));
    if (text && text.length > 20) { landed = true; break; }
  } catch (e) { /* try next */ }
}

if (!landed) {
  // Fallback: try clicking the nav item
  try {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(4000);
    const link = await page.evaluate((pid) => {
      const els = Array.from(document.querySelectorAll("a,button,[role=button]"));
      const el = els.find((e) => (e.textContent || "").includes("保种") || (e.getAttribute("href") || "").includes(pid));
      if (el) { el.click(); return true; }
      return false;
    }, pluginId);
    if (link) await page.waitForTimeout(4000);
  } catch (e) { console.log("nav fallback err", String(e).slice(0, 200)); }
}

// Try to click the "页面" tab (as opposed to "配置" tab) to see the plugin's own frontend page.
try {
  const clicked = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll("button,[role=tab],[role=button],a"));
    const el = els.find((e) => (e.textContent || "").trim() === "页面" || (e.textContent || "").trim() === "页面配置");
    if (el) { el.click(); return true; }
    return false;
  });
  if (clicked) await page.waitForTimeout(5000);
} catch (e) { console.log("tab click err", String(e).slice(0, 200)); }

await page.screenshot({ path: outPath, fullPage: true });
console.log("SCREENSHOT_SAVED", outPath);

// Dump some diagnostics about rendered components / classes
const diag = await page.evaluate(() => {
  const q = (s) => Array.from(document.querySelectorAll(s)).length;
  return {
    seedPage: q(".seed-page"),
    seedTopbar: q(".seed-topbar"),
    seedDlCard: q(".seed-dl-card"),
    vField: q(".v-field"),
    appField: q(".app-field"),
    vBtn: q(".v-btn"),
    vSwitch: q(".v-switch"),
    inset: q(".v-switch--inset"),
    bodyText: document.body.innerText.slice(0, 800),
  };
});
console.log("DIAG:", JSON.stringify(diag, null, 2));

await browser.close();
