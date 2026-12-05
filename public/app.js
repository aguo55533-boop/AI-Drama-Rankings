const rankList = document.getElementById("rankList");
const syncInfo = document.getElementById("syncInfo");
const boardTitle = document.getElementById("boardTitle");
const boardSub = document.getElementById("boardSub");
const platformNav = document.getElementById("platformNav");
const fetchStatus = document.getElementById("fetchStatus");
const tpl = document.getElementById("rankItemTpl");

let platforms = [];
let currentPlatform = new URLSearchParams(location.search).get("platform") || "";
let latestBundle = null;

function formatViews(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "—");
  if (n >= 1e8) {
    const text = (n / 1e8).toFixed(1).replace(/\.0$/, "");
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

function formatTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

function showFatal(message) {
  syncInfo.textContent = "加载失败";
  boardTitle.textContent = "热门榜";
  boardSub.textContent = "";
  platformNav.innerHTML = "";
  rankList.innerHTML = `<div class="empty">${message}</div>`;
}

async function fetchJson(url) {
  const res = await fetch(url, { credentials: "same-origin", cache: "no-cache" });
  if (!res.ok) {
    throw new Error(`${url} → ${res.status}`);
  }
  return res.json();
}

/** 优先静态 JSON（Netlify / CDN）；兼容旧 /api 路由 */
async function loadLatestBundle() {
  if (latestBundle) return latestBundle;
  try {
    latestBundle = await fetchJson("/data/latest.json");
    return latestBundle;
  } catch (staticErr) {
    console.warn("static latest failed, try api", staticErr);
    const platformsRes = await fetchJson("/api/platforms");
    const firstId =
      platformsRes.platforms?.[0]?.id ||
      currentPlatform ||
      "reelshort";
    const board = await fetchJson(
      `/api/latest?platform=${encodeURIComponent(currentPlatform || firstId)}`,
    );
    latestBundle = {
      platforms: platformsRes.platforms || board.platforms || [],
      boards: board.items
        ? [
            {
              platform: board.platform,
              platformName: board.platformName,
              language: board.language,
              itemCount: board.itemCount,
              syncedAt: board.syncedAt,
              items: board.items,
              tags: board.tags,
              total: board.total,
            },
          ]
        : [],
      fetchedAt: board.fetchedAt || platformsRes.fetchedAt,
      syncedAt: board.syncedAt || platformsRes.syncedAt,
    };
    return latestBundle;
  }
}

function pickBoard(data, platformId) {
  const boards = data?.boards || [];
  if (!boards.length) return null;
  if (!platformId) return boards[0];
  return boards.find((b) => b.platform === platformId) || boards[0];
}

function scrollActivePlatformIntoView() {
  const active = platformNav.querySelector(".platform-btn.is-active");
  if (!active || typeof active.scrollIntoView !== "function") return;
  active.scrollIntoView({
    behavior: "smooth",
    inline: "center",
    block: "nearest",
  });
}

function renderPlatformNav() {
  platformNav.innerHTML = "";
  platforms.forEach((p) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "platform-btn" + (p.id === currentPlatform ? " is-active" : "");
    btn.dataset.platform = p.id;
    btn.innerHTML = `${p.name}<span class="count">${p.itemCount ?? 0}</span>`;
    btn.addEventListener("click", () => {
      if (currentPlatform === p.id) return;
      currentPlatform = p.id;
      const url = new URL(location.href);
      url.searchParams.set("platform", p.id);
      history.replaceState({}, "", url);
      renderPlatformNav();
      loadBoard(p.id).catch((err) => {
        console.error(err);
        showFatal("榜单加载失败，请刷新重试。");
      });
    });
    platformNav.appendChild(btn);
  });
  requestAnimationFrame(scrollActivePlatformIntoView);
}

function renderList(items) {
  rankList.innerHTML = "";
  if (!items?.length) {
    rankList.innerHTML = `<div class="empty">该平台暂无热门榜数据</div>`;
    return;
  }

  items.forEach((item, index) => {
    const node = tpl.content.cloneNode(true);
    const li = node.querySelector(".rank-item");
    li.style.animationDelay = `${0.035 * index}s`;

    node.querySelector(".rank-num").textContent = String(
      item.position ?? index + 1,
    ).padStart(2, "0");

    const img = node.querySelector(".poster");
    img.src = item.localCoverUrl || "";
    img.alt = item.title || "";
    img.decoding = "async";

    node.querySelector(".title-en").textContent = item.title || "—";
    node.querySelector(".title-zh").textContent = item.titleZh
      ? `译名：${item.titleZh}`
      : "";
    node.querySelector(".tag-label").textContent = item.tagLabel
      ? `内容标签：${item.tagLabel}`
      : "";
    node.querySelector(".episodes").textContent = item.episodes
      ? `集数：${item.episodes} 集`
      : "集数：—";
    node.querySelector(".metric-value").textContent = `播放数据：观看 ${formatViews(
      item.metric?.value,
    )}`;
    node.querySelector(".short-synopsis").textContent = item.shortSynopsis
      ? `短简介：${item.shortSynopsis}`
      : "";

    const panel = node.querySelector(".synopsis-panel");
    const enEl = node.querySelector(".synopsis-en");
    const zhEl = node.querySelector(".synopsis-zh");
    const toggle = node.querySelector(".synopsis-toggle");
    const toggleText = node.querySelector(".synopsis-toggle-text");
    const en = (item.synopsisEn || "").trim();
    const zh = (item.synopsisZh || "").trim();

    if (!en && !zh) {
      panel.hidden = true;
    } else {
      panel.classList.add("is-overflow");
      enEl.textContent = en;
      enEl.hidden = !en;
      zhEl.textContent = zh;
      zhEl.hidden = !zh;
      toggle.hidden = false;

      toggle.addEventListener("click", () => {
        const expanded = panel.classList.toggle("is-expanded");
        toggle.setAttribute("aria-expanded", expanded ? "true" : "false");
        toggleText.textContent = expanded ? "收起" : "展开全部";
      });
    }

    rankList.appendChild(node);
  });
}

function renderBoard(data) {
  if (!data?.items) {
    rankList.innerHTML = `<div class="empty">暂无榜单数据。请先执行 <code>npm run login</code> 与 <code>npm run fetch</code>。</div>`;
    syncInfo.textContent = "尚无数据";
    boardTitle.textContent = "热门榜";
    boardSub.textContent = "";
    return;
  }

  renderList(data.items);
  boardTitle.textContent = `${data.platformName || data.platform} · 热门榜`;
  boardSub.textContent = `${data.language || "en"} · ${data.itemCount || data.items.length} 部`;
  syncInfo.textContent = `最近更新 ${formatTime(data.fetchedAt || data.syncedAt)}（北京时间）`;
}

async function loadPlatforms() {
  const data = await loadLatestBundle();
  platforms = data.platforms || [];
  if (!currentPlatform || !platforms.some((p) => p.id === currentPlatform)) {
    currentPlatform = platforms[0]?.id || "reelshort";
  }
  renderPlatformNav();
}

async function loadBoard(platformId) {
  const data = await loadLatestBundle();
  const board = pickBoard(data, platformId);
  if (!board) {
    renderBoard(null);
    return;
  }
  renderBoard({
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
}

async function loadStatus() {
  try {
    let data;
    try {
      data = await fetchJson("/data/fetch-status.json");
    } catch {
      data = await fetchJson("/api/status");
    }
    if (data.ok === true) {
      fetchStatus.dataset.ok = "true";
      fetchStatus.textContent = `最近同步成功 · ${formatTime(data.at)} · ${data.platformCount ?? "?"} 平台 · ${data.itemCount ?? "?"} 部`;
    } else if (data.ok === false) {
      fetchStatus.dataset.ok = "false";
      fetchStatus.textContent = `最近同步异常 · ${data.message || "部分平台失败"}`;
    } else {
      fetchStatus.textContent = "";
    }
  } catch {
    fetchStatus.textContent = "";
  }
}

async function boot() {
  try {
    await loadPlatforms();
    await loadBoard(currentPlatform);
    await loadStatus();
  } catch (err) {
    console.error(err);
    showFatal("页面加载失败，请检查网络后刷新。微信内可点右上角「在浏览器打开」。");
  }
}

boot();
