/**
 * 打包 Netlify 纯静态站点：public + 榜单/封面数据。
 * 不含 history（体积大且线上只读 latest）。
 */
import fs from "node:fs/promises";
import path from "node:path";
import { ROOT, DATA_DIR, COVERS_DIR, LATEST_PATH, STATUS_PATH } from "./lib.mjs";

const DIST = path.join(ROOT, "dist");
const PUBLIC = path.join(ROOT, "public");

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST, "data", "covers"), { recursive: true });

  await fs.cp(PUBLIC, DIST, { recursive: true });

  if (!(await exists(LATEST_PATH))) {
    throw new Error("缺少 data/latest.json，请先 npm run fetch");
  }
  await fs.copyFile(LATEST_PATH, path.join(DIST, "data", "latest.json"));

  if (await exists(STATUS_PATH)) {
    await fs.copyFile(STATUS_PATH, path.join(DIST, "data", "fetch-status.json"));
  } else {
    await fs.writeFile(
      path.join(DIST, "data", "fetch-status.json"),
      JSON.stringify({ ok: null, message: "尚未抓取" }),
      "utf8",
    );
  }

  if (await exists(COVERS_DIR)) {
    await fs.cp(COVERS_DIR, path.join(DIST, "data", "covers"), { recursive: true });
  }

  const files = await fs.readdir(path.join(DIST, "data", "covers")).catch(() => []);
  console.log(
    `[build-netlify] dist ready · covers=${files.length} · from ${path.relative(ROOT, DATA_DIR)}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
