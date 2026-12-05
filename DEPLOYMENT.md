# NG海外风向标 · 部署说明

## 项目技术架构

| 层级 | 技术 |
| --- | --- |
| 前端 | 原生 HTML / CSS / JS（`public/`） |
| 后端 | Express 5（`app.mjs`）；本地 `server.mjs`；云端 `api/index.mjs` |
| 数据 | 文件型：`data/latest.json`、`data/covers/`、`data/fetch-status.json`、`data/history/` |
| 定时抓取 | GitHub Actions（北京时间每天 07:00） |
| 托管 | GitHub + Vercel Production Domain |

### 云端数据策略

Vercel Serverless **没有持久可写磁盘**。因此：

1. 榜单与封面保存在 Git 仓库的 `data/` 中  
2. GitHub Actions 每日抓取后提交 `data/`  
3. Vercel 随 `main` 自动部署，线上只读这些文件  

重新部署不会丢数据（数据在 Git 历史中）。

---

## GitHub 仓库地址

```
https://github.com/aguo55533-boop/AI-Drama-Rankings
```

生产分支：`main`（已与本地同步：`1feec59`）

> 当前仓库为 **Public**。榜单 JSON 与封面会公开可见。建议改为 Private。抓取 Cookie 只放在 GitHub Secrets，切勿写入代码。

## Vercel 正式访问地址

默认分配域名：

```
https://ai-drama-rankings.vercel.app
```

### 国内手机打不开（必做）

`*.vercel.app` 在中国大陆手机网络 / 微信里**经常被 DNS 污染或拦截**，这不是页面代码问题。要让手机稳定打开，必须绑定**自己的域名**：

1. 购买任意可备案或海外域名（如 `.com`）
2. Vercel 项目 → **Settings → Domains** → Add：例如 `rank.yourdomain.com`
3. 在域名 DNS 添加 CNAME：
   - 主机记录：`rank`（或你选的子域）
   - 目标：`cname-china.vercel-dns.com`（国内优化；也可用 `cname.vercel-dns.com`）
4. 等 DNS 生效后，用新域名在手机浏览器打开，并更新本文件中的正式地址
5. 若在微信内使用，还需在微信公众平台配置「业务域名」并上传校验文件到 `public/`

正式对外请只宣传自定义域名，不要再发 `vercel.app` 链接。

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

### GitHub Actions Secrets

| Secret | 用途 |
| --- | --- |
| `JUCHAICHAI_COOKIE` | 每日抓取剧拆拆榜单与封面 |

### Vercel

当前生产读取部署包内 `data/`，一般无需在 Vercel 配置抓取 Cookie。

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
