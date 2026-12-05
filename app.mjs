import express from "express";
import path from "node:path";
import {
  DATA_DIR,
  LATEST_PATH,
  PLATFORMS,
  ROOT,
  STATUS_PATH,
  formatViews,
  readJson,
} from "./scripts/lib.mjs";

function pickBoard(data, platformId) {
  if (!data?.boards?.length) return null;
  if (!platformId) return data.boards[0] || null;
  return data.boards.find((b) => b.platform === platformId) || null;
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");

  // 生产环境缓存静态资源；封面与 JSON 属于数据资产
  app.use(
    "/data",
    express.static(DATA_DIR, {
      maxAge: process.env.NODE_ENV === "production" ? "1h" : 0,
      etag: true,
    }),
  );
  app.use(
    express.static(path.join(ROOT, "public"), {
      maxAge: process.env.NODE_ENV === "production" ? "10m" : 0,
      etag: true,
    }),
  );

  app.get("/api/platforms", async (_req, res) => {
    const data = await readJson(LATEST_PATH);
    const fromData = data?.platforms;
    res.json({
      platforms: fromData?.length
        ? fromData
        : PLATFORMS.map((p) => ({
            id: p.id,
            name: p.name,
            language: p.language,
            itemCount: 0,
            syncedAt: null,
          })),
      syncedAt: data?.syncedAt || null,
      fetchedAt: data?.fetchedAt || null,
    });
  });

  app.get("/api/latest", async (req, res) => {
    const data = await readJson(LATEST_PATH);
    if (!data) {
      res.status(404).json({ error: "暂无榜单数据，请先运行 npm run fetch" });
      return;
    }

    const platformId =
      String(req.query.platform || "").trim() ||
      data.platforms?.[0]?.id ||
      "reelshort";
    const board = pickBoard(data, platformId);
    if (!board) {
      res.status(404).json({ error: `未找到平台：${platformId}` });
      return;
    }

    res.json({
      fetchedAt: data.fetchedAt,
      syncedAt: board.syncedAt || data.syncedAt,
      category: data.category,
      scope: data.scope,
      language: board.language || data.language,
      platform: board.platform,
      platformName: board.platformName,
      platforms: data.platforms,
      total: board.total,
      itemCount: board.itemCount,
      tags: board.tags,
      items: board.items,
    });
  });

  app.get("/api/status", async (_req, res) => {
    res.json((await readJson(STATUS_PATH)) || { ok: null, message: "尚未抓取" });
  });

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      env: process.env.VERCEL ? "vercel" : "local",
      formatViewsDemo: formatViews("171150057"),
    });
  });

  app.get("/{*splat}", (_req, res) => {
    res.sendFile(path.join(ROOT, "public", "index.html"));
  });

  return app;
}

export default createApp;
