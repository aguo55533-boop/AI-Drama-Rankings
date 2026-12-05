#!/usr/bin/env node
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const label = "com.overseas-drama-rank.fetch";
const plistPath = path.join(
  os.homedir(),
  "Library",
  "LaunchAgents",
  `${label}.plist`,
);

spawnSync("launchctl", ["unload", plistPath], { stdio: "ignore" });
try {
  await fs.unlink(plistPath);
  console.log(`已卸载定时任务：${plistPath}`);
} catch {
  console.log("未找到已安装的定时任务，或已卸载。");
}
