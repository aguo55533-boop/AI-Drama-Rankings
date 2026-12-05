#!/usr/bin/env node
/**
 * 抓取 14 个平台英语热门榜，写入 data/latest.json。
 */
import fs from "node:fs/promises";
import path from "node:path";
import {
  COVERS_DIR,
  HISTORY_DIR,
  LATEST_PATH,
  PAGE_URL,
  PLATFORMS,
  SITE_ORIGIN,
  STATUS_PATH,
  STORAGE_STATE,
  ensureDirs,
  platformApiUrl,
  platformPageUrl,
  readJson,
  writeJson,
} from "./lib.mjs";

await ensureDirs();

async function fail(message, extra = {}) {
  const status = {
    ok: false,
    at: new Date().toISOString(),
    message,
    ...extra,
  };
  await writeJson(STATUS_PATH, status);
  console.error(message);
  process.exitCode = 1;
  return status;
}

function cookiesToHeader(cookies) {
  return cookies
    .filter((c) => c.name && c.value != null)
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
}

async function loadCookieHeader() {
  if (process.env.JUCHAICHAI_COOKIE?.trim()) {
    return process.env.JUCHAICHAI_COOKIE.trim();
  }
  const state = await readJson(STORAGE_STATE);
  if (!state?.cookies?.length) return null;
  const relevant = state.cookies.filter((c) =>
    String(c.domain || "").includes("juchaichai.com"),
  );
  return cookiesToHeader(relevant.length ? relevant : state.cookies);
}

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function apiFetch(cookieHeader, platform, language) {
  const url = platformApiUrl(platform, language);
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      Cookie: cookieHeader,
      "User-Agent": UA,
      Referer: platformPageUrl(platform, language),
    },
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${platform} API ${res.status}: ${text.slice(0, 200)}`);
  }
  return JSON.parse(text);
}

async function downloadCover(cookieHeader, item) {
  if (!item.coverUrl) return null;
  const url = item.coverUrl.startsWith("http")
    ? item.coverUrl
    : `${SITE_ORIGIN}${item.coverUrl}`;
  const res = await fetch(url, {
    headers: {
      Cookie: cookieHeader,
      Referer: PAGE_URL,
      "User-Agent": UA,
    },
  });
  if (!res.ok) return null;
  const ct = res.headers.get("content-type") || "image/webp";
  let ext = "webp";
  if (ct.includes("jpeg") || ct.includes("jpg")) ext = "jpg";
  else if (ct.includes("png")) ext = "png";
  const buf = Buffer.from(await res.arrayBuffer());
  const fileName = `${item.platform}-${item.sourceId}.${ext}`;
  await fs.writeFile(path.join(COVERS_DIR, fileName), buf);
  return `/data/covers/${fileName}`;
}

function normalizeItem(item, platformMeta) {
  const enTags = item.tags || [];
  const zhTags = item.chinese?.tags || [];
  const tagPairs = [];
  const max = Math.max(enTags.length, zhTags.length);
  for (let i = 0; i < max; i += 1) {
    const en = enTags[i];
    const zh = zhTags[i];
    if (en && zh) tagPairs.push(`${en} · ${zh}`);
    else if (en) tagPairs.push(en);
    else if (zh) tagPairs.push(zh);
  }

  return {
    platform: item.platform || platformMeta.id,
    platformName: platformMeta.name,
    sourceId: item.sourceId,
    position: item.position,
    title: item.title,
    titleZh: item.chinese?.title || "",
    tagsEn: enTags,
    tagsZh: zhTags,
    tagLabel: tagPairs.join(" · "),
    episodes: item.episodes,
    metric: item.metric,
    shortSynopsis: item.chinese?.shortSynopsis || "",
    synopsisEn: item.synopsis || "",
    synopsisZh: item.chinese?.synopsis || "",
    coverUrl: item.coverUrl || null,
    localCoverUrl: item.localCoverUrl || null,
    language: item.language || platformMeta.language,
    lastRankedAt: item.lastRankedAt || null,
  };
}

const cookieHeader = await loadCookieHeader();
if (!cookieHeader) {
  await fail("缺少登录凭证。请先运行 npm run login，或设置 JUCHAICHAI_COOKIE");
  process.exit(1);
}

try {
  const fetchedAt = new Date().toISOString();
  const boards = [];
  const allItems = [];
  const errors = [];

  for (const platform of PLATFORMS) {
    try {
      process.stdout.write(`抓取 ${platform.name}… `);
      const popular = await apiFetch(
        cookieHeader,
        platform.id,
        platform.language,
      );
      const items = [];
      for (const raw of popular.items || []) {
        const withCover = {
          ...raw,
          platform: raw.platform || platform.id,
          localCoverUrl: await downloadCover(cookieHeader, {
            ...raw,
            platform: raw.platform || platform.id,
          }),
        };
        const normalized = normalizeItem(withCover, platform);
        items.push(normalized);
        allItems.push(normalized);
      }
      boards.push({
        platform: platform.id,
        platformName: platform.name,
        language: popular.language || platform.language,
        syncedAt: popular.syncedAt,
        delayed: popular.delayed,
        total: popular.total ?? items.length,
        itemCount: items.length,
        tags: popular.tags || [],
        items,
      });
      console.log(`${items.length} 部`);
    } catch (err) {
      const message = err?.message || String(err);
      errors.push({ platform: platform.id, message });
      console.log(`失败：${message}`);
    }
  }

  if (!boards.length) {
    await fail("全部平台抓取失败", { errors });
    process.exit(1);
  }

  const syncedAt =
    boards
      .map((b) => b.syncedAt)
      .filter(Boolean)
      .sort()
      .at(-1) || fetchedAt;

  const payload = {
    fetchedAt,
    syncedAt,
    category: "popular",
    scope: "current",
    language: "en",
    platforms: PLATFORMS.map((p) => {
      const board = boards.find((b) => b.platform === p.id);
      return {
        id: p.id,
        name: p.name,
        language: p.language,
        itemCount: board?.itemCount ?? 0,
        syncedAt: board?.syncedAt ?? null,
      };
    }),
    boards,
    itemCount: allItems.length,
    errors,
  };

  await writeJson(LATEST_PATH, payload);
  const day = String(syncedAt).slice(0, 10);
  await writeJson(path.join(HISTORY_DIR, `${day}.json`), payload);
  await writeJson(STATUS_PATH, {
    ok: errors.length === 0,
    at: fetchedAt,
    syncedAt,
    itemCount: allItems.length,
    platformCount: boards.length,
    day,
    errors,
  });

  console.log(
    `完成：${boards.length}/${PLATFORMS.length} 平台 · 共 ${allItems.length} 部 · 已写入 data/latest.json`,
  );
  if (errors.length) {
    console.error(`其中 ${errors.length} 个平台失败`);
    process.exitCode = 1;
  }
} catch (err) {
  await fail(err?.message || String(err));
  process.exit(1);
}
