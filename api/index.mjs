/**
 * Vercel Serverless 入口：复用同一套 Express 应用。
 * 数据来自部署包内的 data/（由 GitHub Actions 每日更新并提交）。
 */
import { createApp } from "../app.mjs";

const app = createApp();

export default app;
