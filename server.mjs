#!/usr/bin/env node
import { createApp } from "./app.mjs";
import { ensureDirs } from "./scripts/lib.mjs";

const PORT = Number(process.env.PORT || 3780);

await ensureDirs();
const app = createApp();

app.listen(PORT, () => {
  console.log(`NG海外风向标已启动：http://127.0.0.1:${PORT}`);
});
