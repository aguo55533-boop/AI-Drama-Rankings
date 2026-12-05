#!/usr/bin/env node
/**
 * 安装 macOS launchd 定时任务：每天本地时间 07:00 抓取一次。
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT } from "./lib.mjs";

const label = "com.overseas-drama-rank.fetch";
const nodePath = process.execPath;
const fetchScript = path.join(ROOT, "scripts", "fetch.mjs");
const logDir = path.join(ROOT, "data");
const plistPath = path.join(
  os.homedir(),
  "Library",
  "LaunchAgents",
  `${label}.plist`,
);

const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${label}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${nodePath}</string>
    <string>${fetchScript}</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${ROOT}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PLAYWRIGHT_BROWSERS_PATH</key>
    <string>${path.join(os.homedir(), "Library", "Caches", "ms-playwright")}</string>
    <key>PATH</key>
    <string>/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin</string>
  </dict>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>7</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>${path.join(logDir, "cron-stdout.log")}</string>
  <key>StandardErrorPath</key>
  <string>${path.join(logDir, "cron-stderr.log")}</string>
  <key>RunAtLoad</key>
  <false/>
</dict>
</plist>
`;

await fs.mkdir(path.dirname(plistPath), { recursive: true });
await fs.mkdir(logDir, { recursive: true });

// unload if exists
spawnSync("launchctl", ["unload", plistPath], { stdio: "ignore" });
await fs.writeFile(plistPath, plist, "utf8");
const loaded = spawnSync("launchctl", ["load", plistPath], { encoding: "utf8" });
if (loaded.status !== 0) {
  console.error(loaded.stderr || loaded.stdout || "launchctl load 失败");
  process.exit(1);
}

console.log(`已安装定时任务：每天 07:00 自动抓取`);
console.log(`plist: ${plistPath}`);
console.log(`日志: ${path.join(logDir, "cron-*.log")}`);
console.log(`可手动试跑: npm run fetch`);
