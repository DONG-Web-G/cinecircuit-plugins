import { chromium } from "playwright-core";
const [token, outPath] = process.argv.slice(2);
const BASE = "http://192.168.137.98:8000";
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const browser = await chromium.launch({ executablePath: EDGE, headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await ctx.addInitScript((t) => { localStorage.setItem("cc_access_token", t); }, token);
const page = await ctx.newPage();
await page.goto(BASE + "/#/plugin-seedcleaner", { waitUntil: "domcontentloaded", timeout: 30000 });
await page.waitForTimeout(5000);
// click 规则配置
await page.evaluate(() => {
  const els = Array.from(document.querySelectorAll("button,[role=button],a"));
  const el = els.find((e) => (e.textContent || "").includes("规则配置"));
  if (el) el.click();
});
await page.waitForTimeout(3000);
await page.screenshot({ path: outPath, fullPage: true });
const diag = await page.evaluate(() => {
  const q = (s) => Array.from(document.querySelectorAll(s)).length;
  return {
    dialog: q(".v-dialog"),
    seedDialog: q(".seed-dialog"),
    seedConfig: q(".seed-config"),
    rulePanel: q(".seed-rule-panel"),
    toggleTile: q(".seed-toggle-tile"),
    vField: q(".v-field"),
    appField: q(".app-field"),
    vBtn: q(".v-btn"),
    vSwitch: q(".v-switch"),
    vExpansionPanel: q(".v-expansion-panel"),
    bodyText: document.body.innerText.slice(-1200),
  };
});
console.log("DIAG:", JSON.stringify(diag, null, 2));
await browser.close();
