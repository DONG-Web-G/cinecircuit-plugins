import fs from "node:fs";
import { checkPanel } from "./smoke_panel.mjs";

const sample = JSON.parse(fs.readFileSync(new URL("./savept_sites_sample.json", import.meta.url), "utf8"));

await checkPanel("savept", { sites: sample }, ["PT 监护室", "174", "YingHuaPT - 樱花", "病危通知", "监护中", "个站点"]);
