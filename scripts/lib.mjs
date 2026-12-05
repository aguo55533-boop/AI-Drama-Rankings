import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, "..");
export const DATA_DIR = path.join(ROOT, "data");
export const COVERS_DIR = path.join(DATA_DIR, "covers");
export const HISTORY_DIR = path.join(DATA_DIR, "history");
export const AUTH_DIR = path.join(ROOT, ".auth");
export const STORAGE_STATE = path.join(AUTH_DIR, "storage-state.json");
export const LATEST_PATH = path.join(DATA_DIR, "latest.json");
export const STATUS_PATH = path.join(DATA_DIR, "fetch-status.json");

export const SITE_ORIGIN = "https://www.juchaichai.com";

/** 需要每日抓取的平台热门榜 */
export const PLATFORMS = [
  { id: "reelshort", name: "ReelShort", language: "en" },
  { id: "dramabox", name: "DramaBox", language: "en" },
  { id: "netshort", name: "NetShort", language: "en" },
  { id: "dramawave", name: "DramaWave", language: "en" },
  { id: "goodshort", name: "GoodShort", language: "en" },
  { id: "shortmax", name: "ShortMax", language: "en" },
  { id: "pinedrama", name: "PineDrama", language: "en" },
  { id: "melolo", name: "Melolo", language: "en" },
  { id: "flareflow", name: "FlareFlow", language: "en" },
  { id: "moboreels", name: "MoboReels", language: "en" },
  { id: "flickreels", name: "FlickReels", language: "en" },
  { id: "vigloo", name: "Vigloo", language: "en" },
  { id: "flextv", name: "FlexTV", language: "en" },
  { id: "vibeshort", name: "VibeShort", language: "en" },
];

export function platformPageUrl(platform, language = "en") {
  return `${SITE_ORIGIN}/drama-trends?platform=${platform}&language=${language}&scope=current&category=popular`;
}

export function platformApiUrl(platform, language = "en") {
  return `${SITE_ORIGIN}/api/drama-trends?platform=${platform}&language=${language}&scope=current&category=popular`;
}

export const PAGE_URL = platformPageUrl("reelshort", "en");

export async function ensureDirs() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(COVERS_DIR, { recursive: true });
  await fs.mkdir(HISTORY_DIR, { recursive: true });
  await fs.mkdir(AUTH_DIR, { recursive: true });
}

/** 播放量展示：1.7亿 / 2678万 */
export function formatViews(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "—");
  if (n >= 1e8) {
    const v = n / 1e8;
    const text = (v >= 10 ? v.toFixed(1) : v.toFixed(1)).replace(/\.0$/, "");
    return `${text}亿`;
  }
  if (n >= 1e4) {
    const v = n / 1e4;
    const text = (v >= 100 ? Math.round(v).toString() : v.toFixed(1)).replace(
      /\.0$/,
      "",
    );
    return `${text}万`;
  }
  return n.toLocaleString("zh-CN");
}

export async function writeJson(filePath, data) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
}

export async function readJson(filePath, fallback = null) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}
