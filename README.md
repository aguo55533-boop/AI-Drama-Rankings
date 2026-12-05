# AI-Drama-Rankings · NG海外风向标

多平台海外短剧热门榜（ReelShort / DramaBox / NetShort 等 14 个平台），支持按平台筛选浏览。

仓库：https://github.com/aguo55533-boop/AI-Drama-Rankings

## 本地运行

```bash
npm install
npm run login          # 首次：登录剧拆拆并保存会话（或配置 JUCHAICHAI_COOKIE）
npm run fetch          # 抓取全部平台
npm start              # http://127.0.0.1:3780
```

## 云端部署

详见 [DEPLOYMENT.md](./DEPLOYMENT.md)。

- **生产站点**：https://ai-drama-rankings.netlify.app （Netlify）
- **每日更新**：GitHub Actions 北京时间 07:00 抓取 → 提交 `data/` → 自动部署 Netlify  
  需配置 Secrets：`JUCHAICHAI_COOKIE`、`NETLIFY_AUTH_TOKEN`、`NETLIFY_SITE_ID`（详见 DEPLOYMENT.md）
