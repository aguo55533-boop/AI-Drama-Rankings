# NG海外风向标 · 部署说明

## 项目技术架构

| 层级 | 技术 |
| --- | --- |
| 前端 | 原生 HTML / CSS / JS（`public/`） |
| 后端 | Express 5（`app.mjs`）；本地 `server.mjs`；云端 `api/index.mjs` |
| 数据 | 文件型：`data/latest.json`、`data/covers/`、`data/fetch-status.json`、`data/history/` |
| 定时抓取 | GitHub Actions（北京时间每天 07:00） |
| 托管 | **首选 Netlify**（国内手机更易打开）；Vercel 可选备用 |

### 云端数据策略

线上只读 Git 里的数据文件：

1. 榜单与封面保存在仓库 `data/`  
2. GitHub Actions 每日抓取后提交 `data/`  
3. Netlify 构建把 `public/` + `data/` 打成静态站（`npm run build:netlify`）  

重新部署不会丢数据（数据在 Git 历史中）。

---

## GitHub 仓库地址

```
https://github.com/aguo55533-boop/AI-Drama-Rankings
```

生产分支：`main`（已与本地同步：`1feec59`）

> 当前仓库为 **Public**。榜单 JSON 与封面会公开可见。建议改为 Private。抓取 Cookie 只放在 GitHub Secrets，切勿写入代码。

## Netlify 正式访问地址（推荐）

```
https://ai-drama-rankings.netlify.app
```

### 首次部署 Netlify

1. 打开 [app.netlify.com](https://app.netlify.com) → Add new site → Import from GitHub  
2. 选择 `aguo55533-boop/AI-Drama-Rankings`  
3. Build command：`npm run build:netlify`  
4. Publish directory：`dist`  
5. Deploy。把生产域名填回上方，并在手机浏览器验证  

或本地：

```bash
npm run build:netlify
npx netlify-cli login
npx netlify-cli sites:create --name ai-drama-rankings
npx netlify-cli deploy --prod
```

> `*.netlify.app` 国内手机通常比 `*.vercel.app` 更容易打开，但仍建议后续绑定自定义域名。

## Vercel 备用地址

```
https://ai-drama-rankings.vercel.app
```

`*.vercel.app` 在大陆手机/微信里常被拦截；若继续用 Vercel，请绑定自定义域名（CNAME → `cname-china.vercel-dns.com`）。

---

## 首次部署流程

### A. 推送代码到 GitHub

本地已初始化 Git，远程应指向：

```bash
cd "/Users/guo/Documents/cursor/创作sop"
git remote -v
# origin  https://github.com/aguo55533-boop/AI-Drama-Rankings.git

git push -u origin main
```

若提示登录，按 GitHub 指引完成浏览器授权或 Personal Access Token。

### B. 配置抓取密钥

仓库 → **Settings → Secrets and variables → Actions** → New repository secret：

| Name | Value |
| --- | --- |
| `JUCHAICHAI_COOKIE` | 剧拆拆登录 Cookie（含 `__Secure-authjs.session-token`） |

### C. 连接 Vercel

1. 打开 [vercel.com](https://vercel.com) ，用 GitHub 登录并授权  
2. **Add New Project** → Import `aguo55533-boop/AI-Drama-Rankings`  
3. Framework Preset：**Other**  
4. Install Command：`npm ci`（已在 `vercel.json`）  
5. Deploy  
6. **Settings → Domains**：确认 Production Domain，作为唯一正式访问地址  

### D. 验证自动部署与定时抓取

- 推送 `main` 后，Vercel Production 应自动更新，正式域名不变  
- GitHub → Actions → **Daily Drama Trends Fetch** → Run workflow（可先手动跑一次）

---

## 后续更新流程

```bash
git checkout main
# 修改代码或数据
git add .
git commit -m "feat: ..."
git push origin main
```

Vercel 自动部署到 Production Domain。

手动刷新榜单：

```bash
export JUCHAICHAI_COOKIE='...'
npm run fetch
git add data
git commit -m "chore: refresh rankings"
git push origin main
```

---

## 环境变量

### 本地 `.env`（勿提交）

见 `.env.example`。

### 每天 07:00 自动更新（已配置）

链路：

1. GitHub Actions 工作流 `.github/workflows/daily-fetch.yml`  
2. 定时：`cron: "0 23 * * *"`（UTC）= **北京时间每天 07:00**  
3. 执行 `npm run fetch` → 提交 `data/` → **自动部署 Netlify**

仓库 → **Settings → Secrets and variables → Actions**，添加：

| Secret | 用途 | 如何获取 |
| --- | --- | --- |
| `JUCHAICHAI_COOKIE` | **必填**。剧拆拆登录 Cookie | 浏览器登录 juchaichai → DevTools → Application → Cookies，复制整段（至少含 `__Secure-authjs.session-token`） |
| `NETLIFY_AUTH_TOKEN` | 抓取后自动发布到 Netlify | [app.netlify.com/user/applications](https://app.netlify.com/user/applications) → Personal access tokens → New access token |
| `NETLIFY_SITE_ID` | Netlify 站点 ID | 填：`0cc6aa87-66a4-40ea-a1d6-d071450a930b` |
| `NETLIFY_BUILD_HOOK` | 可选。已连接 Git 时的 Build Hook | Netlify → Site → Build & deploy → Build hooks |

配好后建议手动跑一次验证：

仓库 → **Actions** → **Daily Drama Trends Fetch** → **Run workflow**

成功后打开 https://ai-drama-rankings.netlify.app 看「最近更新」时间是否变化。

> GitHub 定时任务可能延迟数分钟到十几分钟，属正常现象。

### Vercel

备用站点读取部署包内 `data/`；抓取 Cookie 只放在 GitHub Secrets，不要放进 Vercel。

---

## 数据备份与恢复

- **主备份**：Git 历史中的 `data/`  
- **打包备份**：`tar -czf backup-$(date +%F).tar.gz data/`  
- **恢复**：`git checkout <commit> -- data/` 后推送 `main`

---

## 版本回滚

### Vercel

Deployments → 选择历史成功 Production → **Promote to Production**（域名不变）

### Git

```bash
git revert <bad_commit>
git push origin main
```

---

## 常见错误

| 现象 | 处理 |
| --- | --- |
| push 认证失败 | `gh auth login` 或配置 HTTPS PAT / SSH key |
| Actions 提示缺少凭证 / 401 | 更新 `JUCHAICHAI_COOKIE` Secret |
| 线上封面 404 | 确认 `data/covers` 已推送；检查 `vercel.json` 的 `includeFiles` |
| 误用 Preview URL | 只使用 Production Domain |

---

## 安全

- 不提交 `.env`、`.auth/`、Cookie、Token  
- 建议仓库设为 **Private**（尤其含业务数据时）  
- 正式访问仅使用固定 Production Domain  
