import fs from "node:fs";
globalThis.document = { querySelector: () => null, createElement: () => ({ dataset: {} }), head: { appendChild: () => {} } };
const src = fs.readFileSync("fengchaosignin/frontend.js", "utf8");
const modUrl = "data:text/javascript;base64," + Buffer.from(src).toString("base64");
const mod = await import(modUrl);
const payload = {
  history: [{ date: "2026-12-18 08:30:00", status: "签到成功", reward: 12, currentStreak: 5, siteCount: 2 }],
  status: {
    ptCircle: true, active: true, cachedAt: "2026-12-18T10:00:00Z", checkIn: { currentStreak: 5 },
    account: {
      uid: 1001, username: "tester", displayName: "Tester", avatarPath: "/avatar.png", level: 3, levelName: "Lv3", levelIcon: "🌱", vipLevel: 2,
      points: 100, postCount: 1, commentCount: 2, favoriteCount: 3, likeReceivedCount: 4, followerCount: 5,
      joinedAt: "2025-01-02T00:00:00Z", lastLoginAt: "2026-12-18T00:00:00Z",
      radar: [{ key: "a", label: "活跃", score: 8, displayScore: 8 }, { key: "b", label: "分享", score: 6 }],
      badges: [{ id: "b1", name: "徽章", category: "社区成就", iconText: "🏅" }, { id: "b2", name: "图标", imageUrl: "/b.png" }],
      recentCheckIns: [{ date: "2026-12-17", reward: 8, isMakeUp: true }],
    },
  },
  snapshot: { siteCount: 2, totalUpload: 119894046427578, totalDownload: 1649267441664, ratio: "12.5", totalSeeding: 3, totalSeedingSize: 555555 },
  lastPushTime: "2026-12-18 09:00:00", mpPushEnabled: true, webhook: {},
};
let installed = null;
const sdk = {
  vue: {
    defineComponent: (d) => d,
    h: (type, props, children) => ({ type, props, children }),
    ref: (v) => ({ value: v }),
    computed: (fn) => ({ get value() { return fn(); } }),
    onMounted: (fn) => { sdk._mounted = fn; },
    resolveComponent: (n) => n,
  },
  request: async (path) => { if (path !== "/plugins/fengchaosignin/api/page") throw new Error("bad path " + path); return { success: true, data: payload }; },
  registerPage: (cfg) => { installed = cfg; },
  ui: { tokens: new Proxy({}, { get: () => "#888" }), components: new Proxy({}, { get: (_, k) => k }), notify() {} },
  registerContribution: () => {},
};
mod.install(sdk);
const comp = installed.component;
const render = comp.setup();
await sdk._mounted();
const out = render();
const json = JSON.stringify(out);
for (const needle of ["Tester", "@tester", "UID 1001", "论坛数据", "我的勋章", "签到记录", "2026 年", "连签 5", "PT 人生", "个站点", "论坛记录", "补签", "12.5", "109.04 TiB", "data:image/svg+xml;base64,"]) {
  if (!json.includes(needle)) { console.log("MISSING", needle); process.exitCode = 1; }
}
console.log("route:", installed.route, "title:", installed.title, "section:", installed.section, "order:", installed.order);
console.log("length:", json.length, "ok:", !process.exitCode);
