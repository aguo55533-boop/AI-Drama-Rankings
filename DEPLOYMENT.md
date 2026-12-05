# NG海外风向标 · 部署文档

## 项目技术架构

| 层级 | 技术 |
| --- | --- |
| 前端 | 原生 HTML / CSS / JS（`public/`） |
| 后端 | Express 5（`app.mjs`），本地 `server.mjs`，云端 `api/index.mjs` |
| 数据 | 文件型：`data/latest.json` + `data/covers/` + `data/fetch-status.json` |
| 定时抓取 | GitHub Actions（北京时间 07:00） |
| 托管 | GitHub 私有仓库 + Vercel Production |

### 为何这样设计

- Vercel Serverless **无持久本地磁盘**，不能依赖运行时写入 `data/`。
- 因此采用：**Actions 抓取 → 提交 data/ → Vercel 自动部署只读数据**。
- 重新部署不会丢榜单（数据在 Git 中）。
- 抓取凭证只存在 GitHub Secrets，不进入前端与仓库明文。

---

## GitHub 仓库地址

（首次推送后填写）

```
https://github.com/<YOUR_ORG_OR_USER>/ng-overseas-drama-board
```

## Vercel 正式访问地址

（绑定 Production Domain 后填写，**不要**使用 `*.vercel.app` 临时 Preview URL）

```
https://<YOUR_PRODUCTION_DOMAIN>
```

---

## 首次部署流程

### 1. 准备 GitHub 私有仓库

```bash
cd "/Users/guo/Documents/cursor/创作sop"
git init
git add .
git commit -m "chore: initial commit for NG海外风向标"
gh repo create ng-overseas-drama-board --private --source=. --remote=origin --push
```

若尚未登录 GitHub CLI：

```bash
brew install gh
gh auth login
```

### 2. 配置抓取密钥

在 GitHub 仓库 → **Settings → Secrets and variables → Actions** 新增：

| Name | Value |
| --- | --- |
| `JUCHAICHAI_COOKIE` | 剧拆拆登录 Cookie（含 `__Secure-authjs.session-token`） |

获取方式：浏览器登录 [剧拆拆海外风向标](https://www.juchaichai.com/drama-trends) → DevTools → Application → Cookies → 复制相关 Cookie。

### 3. 连接 Vercel

1. 打开 [vercel.com](https://vercel.com) 并登录（可用 GitHub 授权）。
2. **Add New Project** → Import 该私有仓库。
3. Framework Preset 选 **Other**。
4. 保持默认 Root Directory。
5. 点击 Deploy。
6. 部署成功后进入 **Project → Settings → Domains**：
   - 使用固定 Production Domain（可继续用 Vercel 分配的正式生产域名，或绑定自定义域名）。
   - **正式对外只使用 Production Domain**，不要把 Preview Deployment URL 当正式地址。

### 4. 验证自动部署

```bash
# 任意小改动推送到 main
git commit --allow-empty -m "chore: trigger vercel production deploy"
git push origin main
```

在 Vercel Dashboard 确认 **Production** 部署成功，并用 Production Domain 访问。

### 5. 验证每日抓取

- 打开 GitHub → Actions → **Daily Drama Trends Fetch** → **Run workflow** 手动跑一次。
- 成功后应出现新的 data commit，并触发 Vercel Production 重新部署。

---

## 后续更新流程

### 更新网站代码 / UI

```bash
git checkout main
# 修改代码
git add .
git commit -m "feat: ..."
git push origin main
```

Vercel 会自动 Production 部署，**正式域名不变**。

### 手动刷新榜单数据

```bash
# 本地
export JUCHAICHAI_COOKIE='...'
npm run fetch
git add data
git commit -m "chore: manual ranking refresh"
git push origin main
```

或在 GitHub Actions 中手动 **Run workflow**。

---

## 环境变量配置

### 本地（`.env`，勿提交）

见 `.env.example`。

### GitHub Actions

| Secret | 用途 |
| --- | --- |
| `JUCHAICHAI_COOKIE` | 抓取剧拆拆榜单 API + 封面 |

### Vercel

当前生产读取**部署包内静态 data/**，一般**不需要**在 Vercel 配置抓取 Cookie。  
若未来改为线上即时抓取，再在 Vercel Environment Variables（Production）中添加同名变量。

---

## 数据备份与恢复

### 备份

- Git 历史即主备份：`data/latest.json`、`data/covers/`、`data/history/`、`data/fetch-status.json`。
- 额外备份：

```bash
tar -czf ng-drama-data-$(date +%F).tar.gz data/
```

### 恢复

```bash
# 从某次 commit 恢复 data
git checkout <commit_sha> -- data/
git commit -m "chore: restore ranking data"
git push origin main
```

---

## 版本回滚方法

### 回滚网站代码（Vercel）

1. Vercel → Project → **Deployments**
2. 找到上一个成功的 **Production** 部署
3. **⋯ → Promote to Production**

正式域名不变。

### 回滚 Git

```bash
git revert <bad_commit_sha>
git push origin main
```

或：

```bash
git reset --hard <good_sha>   # 慎用：改写历史，需确认后再 force push
git push --force-with-lease origin main
```

---

## 常见错误及解决方案

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| Actions 抓取失败 `缺少登录凭证` | 未配置 `JUCHAICHAI_COOKIE` | 在仓库 Secrets 添加 |
| Actions 401 / 请先登录 | Cookie 过期 | 重新登录剧拆拆并更新 Secret |
| 线上封面 404 | covers 未提交或 includeFiles 未生效 | 确认 `data/covers` 在仓库；检查 `vercel.json` → `includeFiles` |
| 本地 `npm start` 正常但 Vercel 空白 | rewrite / 入口错误 | 确认 `api/index.mjs` 存在且 `vercel.json` rewrite 到 `/api` |
| Preview URL 能开、正式域名不行 | 看错部署环境 | 只使用 Production Domain；在 Domains 绑定正式域名 |
| Playwright 安装失败 | 仅登录脚本需要 | 日常抓取用 Cookie，不必强制装浏览器；`playwright` 为 optional |

---

## 安全注意

- 禁止把 Cookie / Token 写入前端或提交到 Git。
- `.auth/`、`.env` 已在 `.gitignore`。
- 仓库保持 **Private**。
- 正式访问仅使用 **Production Domain**。
