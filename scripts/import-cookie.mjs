#!/usr/bin/env node
/**
 * 从浏览器 Cookie 字符串生成 Playwright storage-state，供 fetch 使用。
 * 用法：
 *   npm run import-cookie -- "__Secure-authjs.session-token=xxx; 其他cookie=yyy"
 * 或：
 *   JUCHAICHAI_COOKIE='...' npm run import-cookie
 */
import fs from "node:fs/promises";
import {
  AUTH_DIR,
  STORAGE_STATE,
  ensureDirs,
  writeJson,
} from "./lib.mjs";

const raw =
  process.env.JUCHAICHAI_COOKIE?.trim() ||
  process.argv.slice(2).join(" ").trim();

if (!raw) {
  console.error(
    "请提供 Cookie。示例：\nnpm run import-cookie -- \"__Secure-authjs.session-token=...\"",
  );
  process.exit(1);
}

await ensureDirs();

const cookies = raw
  .split(";")
  .map((part) => part.trim())
  .filter(Boolean)
  .map((part) => {
    const idx = part.indexOf("=");
    const name = idx === -1 ? part : part.slice(0, idx).trim();
    const value = idx === -1 ? "" : part.slice(idx + 1).trim();
    const hostOnly = name.startsWith("__Host-");
    return {
      name,
      value,
      domain: hostOnly ? "www.juchaichai.com" : ".juchaichai.com",
      path: "/",
      expires: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30,
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    };
  });

await writeJson(STORAGE_STATE, { cookies, origins: [] });
await fs.writeFile(
  `${AUTH_DIR}/saved-at.txt`,
  new Date().toISOString() + "\n",
  "utf8",
);

console.log(`已写入 ${cookies.length} 条 Cookie → ${STORAGE_STATE}`);
console.log("可执行：npm run fetch");
