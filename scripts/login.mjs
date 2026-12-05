#!/usr/bin/env node
/**
 * 首次登录：打开浏览器，登录剧拆拆后自动保存会话，供每日抓取复用。
 */
import fs from "node:fs/promises";
import { chromium } from "playwright";
import {
  AUTH_DIR,
  PAGE_URL,
  STORAGE_STATE,
  ensureDirs,
  platformApiUrl,
} from "./lib.mjs";

await ensureDirs();

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext({
  locale: "zh-CN",
  viewport: { width: 1280, height: 900 },
});
const page = await context.newPage();

console.log("正在打开剧拆拆海外风向标…");
console.log("请在弹出的浏览器中登录你的账号。");
console.log("登录成功并看到榜单后，回到终端按 Enter 保存会话。\n");

await page.goto(PAGE_URL, { waitUntil: "domcontentloaded", timeout: 120000 });

await new Promise((resolve) => {
  process.stdin.resume();
  process.stdin.once("data", resolve);
});

const current = page.url();
if (current.includes("/login")) {
  console.error("当前仍在登录页，未保存会话。请登录成功后再试。");
  await browser.close();
  process.exit(1);
}

// 验证接口可用
const probe = await page.evaluate(async (apiUrl) => {
  const res = await fetch(apiUrl, { credentials: "include" });
  const text = await res.text();
  return { status: res.status, ok: res.ok, len: text.length };
}, platformApiUrl("reelshort", "en"));

if (!probe.ok) {
  console.error(`接口校验失败（HTTP ${probe.status}），请确认已登录后再保存。`);
  await browser.close();
  process.exit(1);
}

await context.storageState({ path: STORAGE_STATE });
await fs.writeFile(
  `${AUTH_DIR}/saved-at.txt`,
  new Date().toISOString() + "\n",
  "utf8",
);

console.log(`会话已保存：${STORAGE_STATE}`);
console.log("之后可执行：npm run fetch");
await browser.close();
process.exit(0);
