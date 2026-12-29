/* 泪眸湿韶华 · 界面运行时 UI v2.2（2026-12-01）
   由 泪眸湿韶华_界面预览_MVU.html 拆分，便于在 GitHub/jsDelivr 上单独更新。
   素材基址常量在 ASSET_BASE。 */
console.log('[泪眸湿韶华] UI v2.2 已加载');

/* ============================================================
   泪眸湿韶华 · 界面（MVU Zod 对接版）
   所有展示内容均来自 stat_data，不内置任何剧情/人物数据。
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- 基础工具 ---------------- */
  const $ = (sel, root = document) => (root || document).querySelector(sel);
  const qa = (sel, root = document) => Array.from((root || document).querySelectorAll(sel));
  const esc = s => String(s === null || s === undefined ? '' : s)
    .replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const arr = v => (Array.isArray(v) ? v : []);

  const DATA = { value: null };
  let HIST_CACHE = null;
  const UI = { selectedChar: null, selectedRel: null, tab: 'act' };

  const stat = () => DATA.value || {};
  function get(path, def) {
    let cur = stat();
    const parts = String(path).split('.');
    for (let i = 0; i < parts.length; i++) {
      if (!isObj(cur)) return def;
      cur = cur[parts[i]];
      if (cur === undefined || cur === null) return def;
    }
    return cur;
  }
  function setPath(root, path, value) {
    const parts = String(path).split('.');
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!isObj(cur[parts[i]])) cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
  }

  /* ---------------- 字体 ---------------- */
  const FONTS = [
    { id: 'sans', label: '黑体', css: '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif' },
    { id: 'serif', label: '宋体', css: '"Noto Serif SC","Source Han Serif SC","Songti SC",STSong,SimSun,serif' },
    { id: 'kai', label: '楷体', css: 'KaiTi,STKaiti,"Kaiti SC","楷体",serif' },
    { id: 'round', label: '圆体', css: '"Yuanti SC","YouYuan","PingFang SC","Microsoft YaHei",sans-serif' }
  ];
  const SIZES = [9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24];
  const SCALES = [70, 75, 80, 85, 90, 95, 100, 105, 110, 120];

  /* ---------------- 素材源（本地 / GitHub CDN） ----------------
     留空 = 用相对路径（本地预览、同目录打开图片时可用）
     上线时填 CDN 前缀，例如：
       'https://cdn.jsdelivr.net/gh/你的用户名/leimou-assets@main/'
       'https://raw.githubusercontent.com/你的用户名/leimou-assets/main/'
     也可在酒馆里预先定义 window.LEIMOU_ASSET_BASE 覆盖此值 */
  const ASSET_BASE = (typeof window !== 'undefined' && window.LEIMOU_ASSET_BASE)
    ? String(window.LEIMOU_ASSET_BASE)
    : 'https://cdn.jsdelivr.net/gh/stickalwwe/Plan_Leaf@main/';
  function assetUrl(p) {
    if (!p) return '';
    if (/^(https?:)?\/\//i.test(p) || p.indexOf('data:') === 0) return p;
    let rel = String(p);
    /* 旧存档里存的是 .png，场景图已统一压缩为 .jpg，这里自动兼容 */
    if (rel.indexOf('场景图/') === 0 && /\.png$/i.test(rel)) rel = rel.replace(/\.png$/i, '.jpg');
    const base = String(ASSET_BASE || '').replace(/\/+$/, '');
    if (!base) return rel;
    return base + '/' + rel.split('/').map(encodeURIComponent).join('/');
  }

  /* ---------------- MVU 读取（酒馆助手运行时） ---------------- */
  let MSG_ID = 'latest';

  function getMvu() {
    try { if (typeof Mvu !== 'undefined' && Mvu && typeof Mvu.getMvuData === 'function') return Mvu; } catch (e) {}
    try {
      if (window.parent && window.parent !== window && window.parent.Mvu && typeof window.parent.Mvu.getMvuData === 'function') return window.parent.Mvu;
    } catch (e) {}
    return null;
  }
  /* 当前楼层 ID：优先用酒馆助手注入的 getCurrentMessageId()，保证读写的是本条消息自己的变量 */
  function resolveMsgId() {
    try {
      if (typeof getCurrentMessageId === 'function') {
        const id = getCurrentMessageId();
        if (id !== null && id !== undefined && id !== '') return id;
      }
    } catch (e) {}
    try {
      const host = window.frameElement && window.frameElement.closest ? window.frameElement.closest('.mes') : null;
      const mid = host && host.getAttribute('mesid');
      if (mid !== null && mid !== undefined && mid !== '') return Number(mid);
    } catch (e) {}
    try {
      const p = (window.parent && window.parent !== window) ? window.parent : null;
      if (p && typeof p.getCurrentMessageId === 'function') {
        const id = p.getCurrentMessageId();
        if (id !== null && id !== undefined && id !== '') return id;
      }
    } catch (e) {}
    return 'latest';
  }
  async function waitMvu(timeout = 6000) {
    const begin = Date.now();
    try {
      if (typeof waitGlobalInitialized === 'function') {
        await Promise.race([
          waitGlobalInitialized('Mvu'),
          new Promise(r => setTimeout(r, timeout)),
        ]);
      }
    } catch (e) {}
    while (Date.now() - begin < timeout) {
      const m = getMvu();
      if (m) return m;
      await new Promise(r => setTimeout(r, 100));
    }
    return getMvu();
  }
  async function readStat() {
    const m = getMvu();
    if (!m) return null;
    for (const id of [MSG_ID, 'latest', -1]) {
      try {
        const d = await m.getMvuData({ type: 'message', message_id: id });
        if (d && isObj(d.stat_data)) return d.stat_data;
        if (isObj(d) && Object.keys(d).length) return d.stat_data || d;
      } catch (e) {}
    }
    return null;
  }
  async function writeStat(mutator) {
    const m = getMvu();
    if (!m) return false;
    try {
      const raw = (await m.getMvuData({ type: 'message', message_id: MSG_ID })) || {};
      if (!isObj(raw.stat_data)) raw.stat_data = {};
      mutator(raw.stat_data);
      DATA.value = raw.stat_data;
      await m.replaceMvuData(raw, { type: 'message', message_id: MSG_ID });
      return true;
    } catch (e) {
      console.warn('[泪眸湿韶华] 变量写回失败', e);
      return false;
    }
  }

  /* ---------------- 全屏阅读 ---------------- */
  const FS = { on: false, mode: null, host: null, style: null, savedScroll: 0, ancestors: [], resizeBound: false, pwin: null, vvBound: false, vvResize: null, scale: 1 };
  let fsHinted = false;
  let fsScaleHinted = false;

  function parentDoc() {
    try {
      if (window.parent && window.parent !== window) {
        void window.parent.document.documentElement;
        return window.parent.document;
      }
    } catch (e) {}
    return null;
  }
  function frameEl() {
    try { return window.frameElement || null; } catch (e) { return null; }
  }
  function fsHeight() {
    const vv = window.visualViewport;
    return Math.max(320, Math.round((vv && vv.height) || window.innerHeight || 780));
  }
  /* 按父页面的可视视口铺满：兼容手机浏览器缩放、地址栏伸缩与双指捏合 */
  function applyHostViewport() {
    if (!FS.host) return 1;
    const win = FS.pwin || (FS.host.ownerDocument && FS.host.ownerDocument.defaultView);
    if (!win) return 1;
    const vv = win.visualViewport;
    const w = Math.round(vv ? vv.width : win.innerWidth);
    const h = Math.round(vv ? vv.height : win.innerHeight);
    const x = Math.round(vv ? vv.offsetLeft : 0);
    const y = Math.round(vv ? vv.offsetTop : 0);
    FS.host.style.setProperty('--lm-fs-w', w + 'px');
    FS.host.style.setProperty('--lm-fs-h', h + 'px');
    FS.host.style.setProperty('--lm-fs-x', x + 'px');
    FS.host.style.setProperty('--lm-fs-y', y + 'px');
    FS.scale = vv ? (vv.scale || 1) : 1;
    return FS.scale;
  }
  function bindHostViewport() {
    const win = FS.pwin;
    if (!win || FS.vvBound) return;
    FS.vvBound = true;
    FS.vvResize = function () { applyHostViewport(); };
    if (win.visualViewport) {
      win.visualViewport.addEventListener('resize', FS.vvResize);
      win.visualViewport.addEventListener('scroll', FS.vvResize);
    }
    win.addEventListener('resize', FS.vvResize);
  }
  function unbindHostViewport() {
    const win = FS.pwin;
    if (!win || !FS.vvBound) return;
    FS.vvBound = false;
    if (win.visualViewport && FS.vvResize) {
      win.visualViewport.removeEventListener('resize', FS.vvResize);
      win.visualViewport.removeEventListener('scroll', FS.vvResize);
    }
    if (FS.vvResize) win.removeEventListener('resize', FS.vvResize);
    FS.vvResize = null;
  }
  function syncFsSize() {
    if (!FS.on) return;
    applyUiMetrics();
  }
  function onFsResize() { syncFsSize(); }
  function bindFsResize(on) {
    if (on && !FS.resizeBound) {
      window.addEventListener('resize', onFsResize);
      window.addEventListener('orientationchange', onFsResize);
      if (window.visualViewport) window.visualViewport.addEventListener('resize', onFsResize);
      FS.resizeBound = true;
    } else if (!on && FS.resizeBound) {
      window.removeEventListener('resize', onFsResize);
      window.removeEventListener('orientationchange', onFsResize);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', onFsResize);
      FS.resizeBound = false;
    }
  }
  function tryOrientationLock() {
    try {
      const o = window.screen && screen.orientation;
      if (o && typeof o.lock === 'function') {
        const p = o.lock('landscape');
        if (p && typeof p.catch === 'function') p.catch(function () {});
      }
    } catch (e) {}
  }
  const PARENT_FS_CSS = [
    'html.lm-fs-on,html.lm-fs-on body{overflow:hidden!important}',
    '.lm-fs-host{position:fixed!important;left:var(--lm-fs-x,0px)!important;top:var(--lm-fs-y,0px)!important;',
    'width:var(--lm-fs-w,100vw)!important;height:var(--lm-fs-h,100dvh)!important;max-width:none!important;',
    'min-width:0!important;margin:0!important;border:0!important;border-radius:0!important;',
    'background:#0d0b12!important;z-index:2147483000!important}'
  ].join('');
  function enterParentFs(fe, pdoc) {
    try {
      const win = pdoc.defaultView || window;
      FS.host = fe;
      FS.savedScroll = (pdoc.scrollingElement || pdoc.documentElement).scrollTop || 0;
      let style = pdoc.getElementById('lm-fs-style');
      if (!style) {
        style = pdoc.createElement('style');
        style.id = 'lm-fs-style';
        style.textContent = PARENT_FS_CSS;
        (pdoc.head || pdoc.body).appendChild(style);
      }
      FS.style = style;
      pdoc.documentElement.classList.add('lm-fs-on');
      let el = fe.parentElement || (fe.getRootNode && fe.getRootNode().host);
      let guard = 0;
      while (el && el !== pdoc.documentElement && guard++ < 40) {
        let cs = null;
        try { cs = win.getComputedStyle(el); } catch (e) { break; }
        const wc = String(cs.willChange || '');
        const risky = (cs.transform && cs.transform !== 'none') ||
          (cs.filter && cs.filter !== 'none') ||
          (cs.perspective && cs.perspective !== 'none') ||
          (cs.contain && cs.contain !== 'none') ||
          /transform|filter|perspective/.test(wc);
        if (risky) {
          FS.ancestors.push({ el: el, cssText: el.getAttribute('style') });
          el.style.setProperty('transform', 'none', 'important');
          el.style.setProperty('filter', 'none', 'important');
          el.style.setProperty('perspective', 'none', 'important');
          el.style.setProperty('contain', 'none', 'important');
        }
        el = el.parentElement || (el.getRootNode && el.getRootNode().host);
      }
      fe.classList.add('lm-fs-host');
      fe.setAttribute('allowfullscreen', '');
      fe.setAttribute('allow', 'fullscreen');
      FS.pwin = win;
      applyHostViewport();
      bindHostViewport();
    } catch (e) {
      console.warn('[泪眸湿韶华] 全屏接管失败', e);
    }
  }
  function exitParentFs() {
    if (!FS.host) return;
    const host = FS.host;
    const style = FS.style;
    const scroll = FS.savedScroll;
    unbindHostViewport();
    FS.host = null; FS.style = null; FS.pwin = null; FS.scale = 1;
    try {
      const pdoc = host.ownerDocument;
      pdoc.documentElement.classList.remove('lm-fs-on');
      FS.ancestors.forEach(function (a) {
        if (a.cssText === null) a.el.removeAttribute('style');
        else a.el.setAttribute('style', a.cssText);
      });
      FS.ancestors = [];
      host.classList.remove('lm-fs-host');
      ['--lm-fs-w', '--lm-fs-h', '--lm-fs-x', '--lm-fs-y'].forEach(function (p) { host.style.removeProperty(p); });
      if (style && style.parentNode) style.parentNode.removeChild(style);
      const sc = pdoc.scrollingElement || pdoc.documentElement;
      if (sc) sc.scrollTop = scroll;
    } catch (e) {}
  }
  function updateFsButton(on) {
    const b = $('#fs-toggle');
    if (!b) return;
    const label = $('#fs-label');
    if (label) label.textContent = on ? '退出' : '全屏';
    const small = b.querySelector('small');
    if (small) small.textContent = on ? 'EXIT' : 'FULLSCREEN';
    b.setAttribute('aria-label', on ? '退出全屏' : '全屏阅读');
    b.classList.toggle('on', on);
  }
  async function enterFs() {
    if (FS.on) return;
    const fe = frameEl();
    const pdoc = parentDoc();
    if (fe) {
      try { fe.setAttribute('allowfullscreen', ''); fe.setAttribute('allow', 'fullscreen'); } catch (e) {}
    }
    /* 1) 优先原生全屏：安卓 Chromium 成功后可顺带锁定横屏 */
    let native = false;
    try {
      if (document.documentElement && typeof document.documentElement.requestFullscreen === 'function') {
        await document.documentElement.requestFullscreen();
        native = true;
      }
    } catch (e) { native = false; }

    FS.on = true;
    FS.mode = native ? 'native' : (fe && pdoc ? 'parent' : 'local');
    if (FS.mode === 'parent') enterParentFs(fe, pdoc);
    document.documentElement.classList.add('lm-fs');
    document.body.classList.add('lm-fs');
    closeDock();
    bindFsResize(true);
    syncFsSize();
    updateFsButton(true);
    if (native) {
      tryOrientationLock();
    } else if (FS.mode === 'parent') {
      if (FS.scale > 1.05 && !fsScaleHinted) {
        fsScaleHinted = true;
        toast('检测到页面放大，已按可视区域铺满；双指捏合可恢复正常');
      } else if (!fsHinted) {
        fsHinted = true;
        toast('已铺满可视区域 · 地址栏需用浏览器全屏');
      }
    } else {
      toast('当前环境不支持真正全屏，已铺满界面');
    }
    if (window.innerHeight > window.innerWidth + 40) {
      setTimeout(function () { if (FS.on) toast('竖屏已铺满 · 横屏阅读更舒适'); }, 700);
    }
  }
  async function exitFs() {
    if (!FS.on) return;
    const mode = FS.mode;
    FS.on = false;
    FS.mode = null;
    if (mode === 'native' && document.fullscreenElement) {
      try { await document.exitFullscreen(); } catch (e) {}
    }
    if (mode === 'parent') exitParentFs();
    document.documentElement.classList.remove('lm-fs');
    document.body.classList.remove('lm-fs');
    closeDock();
    applyUiMetrics();
    bindFsResize(false);
    try {
      if (window.screen && screen.orientation && typeof screen.orientation.unlock === 'function') screen.orientation.unlock();
    } catch (e) {}
    updateFsButton(false);
    requestAnimationFrame(function () { syncHudHeight(); });
  }
  document.addEventListener('fullscreenchange', function () {
    if (FS.on && FS.mode === 'native' && !document.fullscreenElement) exitFs();
  });
  window.addEventListener('pagehide', function () {
    if (FS.on && FS.mode === 'parent') exitParentFs();
    try {
      if (window.screen && screen.orientation && typeof screen.orientation.unlock === 'function') screen.orientation.unlock();
    } catch (e) {}
  });

  /* ---------------- 楼层切换 ---------------- */
  const FLOOR = { ownId: null, viewId: null, ids: [], latestId: null, generating: false, busy: false, pollTimer: null, newCount: 0, floorTalkCount: null };
  const GEN = { generating: false };

  function getParentContext() {
    try {
      const p = window.parent;
      if (p && p !== window && p.SillyTavern && typeof p.SillyTavern.getContext === 'function') {
        return p.SillyTavern.getContext();
      }
    } catch (e) {}
    try {
      if (typeof SillyTavern !== 'undefined' && SillyTavern.getContext) return SillyTavern.getContext();
    } catch (e) {}
    return null;
  }
  function isShown(el, doc) {
    try {
      const cs = (doc.defaultView || window).getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0;
    } catch (e) { return false; }
  }
  function detectGenerating() {
    const pdoc = parentDoc();
    if (pdoc) {
      const stop = pdoc.querySelector('#mes_stop');
      if (stop) return isShown(stop, pdoc);
    }
    const ctx = getParentContext();
    if (ctx) {
      try {
        if (typeof ctx.isGenerating === 'function') return !!ctx.isGenerating();
        if (typeof ctx.isGenerating === 'boolean') return ctx.isGenerating;
      } catch (e) {}
    }
    return GEN.generating;
  }
  function isCardFloor(text) {
    return /<StatusPlaceHolderImpl\s*\/?>/i.test(String(text || ''));
  }
  function listFloors() {
    const out = [];
    const ctx = getParentContext();
    if (ctx && Array.isArray(ctx.chat)) {
      ctx.chat.forEach(function (m, i) {
        if (!m || m.is_user || m.is_system) return;
        if (isCardFloor(m.mes)) out.push(i);
      });
      if (out.length) return out;
    }
    try {
      if (typeof getChatMessages === 'function') {
        const list = getChatMessages('0-{{lastMessageId}}') || [];
        list.forEach(function (m) {
          if (!m || m.is_user) return;
          if (isCardFloor(m.message || m.mes)) out.push(Number(m.message_id));
        });
      }
    } catch (e) {}
    if (out.length) return out.sort(function (a, b) { return a - b; });
    const pdoc = parentDoc();
    if (pdoc) {
      qa('#chat .mes', pdoc).forEach(function (el) {
        const id = Number(el.getAttribute('mesid'));
        if (!Number.isFinite(id)) return;
        if (el.getAttribute('is_user') === 'true') return;
        if (el.querySelector('iframe[id^="message-iframe-"]')) out.push(id);
      });
    }
    return out.sort(function (a, b) { return a - b; });
  }
  function renderFloorNav() {
    const nav = $('#floor-nav');
    if (!nav) return;
    const ids = FLOOR.ids;
    nav.style.display = ids.length >= 2 ? '' : 'none';
    const i = ids.indexOf(FLOOR.viewId);
    const label = $('#floor-label');
    if (label) label.textContent = ids.length ? ((i >= 0 ? i + 1 : '—') + ' / ' + ids.length) : '—';
    nav.title = FLOOR.viewId !== null ? '当前第 ' + (FLOOR.viewId + 1) + ' 楼' : '';
    const prev = $('#floor-prev');
    const next = $('#floor-next');
    const last = $('#floor-latest');
    if (prev) prev.disabled = i <= 0;
    const hasNext = i >= 0 && i < ids.length - 1;
    const unread = ids.filter(function (id) { return FLOOR.viewId !== null && id > FLOOR.viewId; }).length;
    if (next) {
      next.disabled = !hasNext;
      const glow = unread > 0 && !FLOOR.generating;
      next.classList.toggle('is-new', glow);
      if (glow) next.setAttribute('data-new', String(Math.min(unread, 99)));
      else next.removeAttribute('data-new');
      next.title = glow ? '有新楼层，点击查看（' + unread + ' 层未读）' : '下一层';
    }
    if (last) last.disabled = !ids.length || FLOOR.viewId === FLOOR.latestId;
    const browsing = FLOOR.latestId !== null && FLOOR.viewId !== FLOOR.latestId;
    document.body.classList.toggle('lm-browsing', browsing);
    if (typeof window.__LM_REVEAL_SYNC__ === 'function') window.__LM_REVEAL_SYNC__();
  }
  function refreshFloors() {
    const ids = listFloors();
    FLOOR.ids = ids;
    FLOOR.latestId = ids.length ? ids[ids.length - 1] : null;
    FLOOR.generating = detectGenerating();
    if (FLOOR.viewId === null) {
      FLOOR.viewId = (FLOOR.ownId !== null && ids.indexOf(FLOOR.ownId) >= 0) ? FLOOR.ownId : FLOOR.latestId;
    }
    if (FLOOR.viewId !== null && ids.length && ids.indexOf(FLOOR.viewId) < 0) {
      const lower = ids.filter(function (id) { return id < FLOOR.viewId; });
      FLOOR.viewId = lower.length ? lower[lower.length - 1] : ids[0];
    }
    renderFloorNav();
  }
  async function readFloorStat(id) {
    const m = getMvu();
    if (!m) return null;
    for (let t = 0; t < 5; t++) {
      try {
        const d = await m.getMvuData({ type: 'message', message_id: id });
        if (d && isObj(d.stat_data) && Object.keys(d.stat_data).length) return d.stat_data;
      } catch (e) {}
      await new Promise(function (r) { setTimeout(r, 400); });
    }
    return null;
  }
  function talkLen(sd) {
    return sd && Array.isArray(sd.谈话) ? sd.谈话.length : 0;
  }
  async function computeNewCount(id, sd) {
    const declared = Number(sd && sd.本轮台词数);
    if (Number.isFinite(declared) && declared > 0) return Math.min(declared, talkLen(sd));
    const curLen = talkLen(sd);
    const idx = FLOOR.ids.indexOf(id);
    if (idx > 0) {
      const prevSd = await readFloorStat(FLOOR.ids[idx - 1]);
      const delta = curLen - talkLen(prevSd);
      if (delta > 0) return delta;
    }
    return curLen;
  }
  function applyFloor(id, sd, delta) {
    const from = FLOOR.viewId;
    FLOOR.viewId = id;
    FLOOR.floorTalkCount = delta;
    const live = FLOOR.latestId !== null && id === FLOOR.latestId;
    FLOOR.newCount = live ? delta : 0;
    MSG_ID = id;
    DATA.value = sd;
    renderAll();
    renderFloorNav();
    window.dispatchEvent(new CustomEvent('lm:floor-changed', {
      detail: { from: from, to: id, latest: FLOOR.latestId, mode: live ? 'live' : 'history', newCount: FLOOR.newCount }
    }));
  }
  async function tryGoFloor(id) {
    if (FLOOR.ids.indexOf(id) < 0 || id === FLOOR.viewId) return false;
    const sd = await readFloorStat(id);
    if (!sd) {
      toast('第 ' + (id + 1) + ' 楼暂无变量快照');
      return false;
    }
    const delta = await computeNewCount(id, sd);
    applyFloor(id, sd, delta);
    return true;
  }
  async function stepFloor(dir) {
    if (FLOOR.busy) return;
    FLOOR.busy = true;
    try {
      let i = FLOOR.ids.indexOf(FLOOR.viewId);
      if (i < 0) i = dir > 0 ? -1 : FLOOR.ids.length;
      for (i += dir; i >= 0 && i < FLOOR.ids.length; i += dir) {
        if (await tryGoFloor(FLOOR.ids[i])) return;
      }
      toast(dir > 0 ? '已经是最新楼层' : '已经是最早楼层');
    } finally {
      FLOOR.busy = false;
    }
  }
  async function goLatestFloor() {
    if (FLOOR.busy || FLOOR.latestId === null || FLOOR.viewId === FLOOR.latestId) return;
    FLOOR.busy = true;
    try { await tryGoFloor(FLOOR.latestId); } finally { FLOOR.busy = false; }
  }
  function watchFloors() {
    const names = [];
    try {
      if (typeof tavern_events !== 'undefined' && tavern_events) {
        ['MESSAGE_RECEIVED', 'MESSAGE_SENT', 'MESSAGE_DELETED', 'MESSAGE_SWIPED', 'MESSAGE_UPDATED', 'CHAT_CHANGED', 'GENERATION_STARTED', 'GENERATION_ENDED'].forEach(function (k) {
          const v = tavern_events[k];
          if (v && names.indexOf(v) < 0) names.push(v);
        });
      }
    } catch (e) {}
    const handler = function (name) {
      try {
        if (typeof tavern_events !== 'undefined' && tavern_events) {
          if (name === tavern_events.GENERATION_STARTED) GEN.generating = true;
          else if (name === tavern_events.GENERATION_ENDED) GEN.generating = false;
          else if (name === tavern_events.CHAT_CHANGED && FS.on) exitFs();
        }
      } catch (e) {}
      setTimeout(refreshFloors, 350);
    };
    names.forEach(function (name) {
      try {
        if (typeof eventOn === 'function') eventOn(name, handler);
        else if (window.parent && typeof window.parent.eventOn === 'function') window.parent.eventOn(name, handler);
      } catch (e) {}
    });
    FLOOR.pollTimer = setInterval(function () {
      if (document.visibilityState === 'visible') refreshFloors();
    }, 2000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') refreshFloors();
    });
    window.addEventListener('beforeunload', function () { clearInterval(FLOOR.pollTimer); });
  }

  /* ---------------- 直接发送到酒馆 ---------------- */
  function runSlash(cmd) {
    try {
      if (window.parent && window.parent !== window && typeof window.parent.triggerSlash === 'function') {
        Promise.resolve(window.parent.triggerSlash(cmd)).catch(() => {});
        return true;
      }
    } catch (e) {}
    try {
      if (typeof triggerSlash === 'function') {
        Promise.resolve(triggerSlash(cmd)).catch(() => {});
        return true;
      }
    } catch (e) {}
    try {
      if (typeof SillyTavern !== 'undefined' && SillyTavern.getContext) {
        const c = SillyTavern.getContext();
        if (c && typeof c.executeSlashCommands === 'function') {
          c.executeSlashCommands(cmd);
          return true;
        }
      }
    } catch (e) {}
    return false;
  }
  function slashSend(text) {
    const t = String(text == null ? '' : text).trim();
    if (!t) return false;
    return runSlash('/send ' + t.replace(/\|/g, '｜').replace(/[\r\n]+/g, ' '));
  }
  /* 部分酒馆/插件下 /send 只发消息不触发生成：稍后检查，未生成则补 /trigger */
  function ensureGeneration() {
    setTimeout(function () {
      if (detectGenerating()) return;
      runSlash('/trigger');
    }, 600);
  }
  function clickSend(text) {
    try {
      const w = (window.parent && window.parent !== window) ? window.parent : window;
      const doc = w.document || document;
      const ta = doc.querySelector('#send_textarea');
      const btn = doc.querySelector('#send_but');
      if (ta) {
        ta.value = String(text);
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        ta.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (btn) {
        btn.click();
        return true;
      }
    } catch (e) {}
    return false;
  }
  function sendAction(text) {
    const t = String(text == null ? '' : text).trim();
    if (!t) return;
    if (slashSend(t)) {
      ensureGeneration();
      toast('已发送');
      return;
    }
    if (clickSend(t)) {
      toast('已发送');
      return;
    }
    try {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(t);
        toast('未连接酒馆，内容已复制');
        return;
      }
    } catch (e) {}
    toast('请手动发送：' + t.slice(0, 24));
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ---------------- 头像 ---------------- */
  function tierValue(key) { return parseInt(String(key).split('-')[0], 10) || 0; }
  function tierRank(key) {
    const p = String(key).split('-');
    const main = parseInt(p[0], 10) || 0;
    const isVariant = p[1] ? 1 : 0;
    const sub = parseInt(p[1], 10) || 0;
    const sub2 = parseInt(p[2], 10) || 0;
    return main * 10000 + isVariant * 1000 + sub * 10 + sub2;
  }
  function tierLabel(key) {
    const p = String(key).split('-');
    if (p.length === 1) return p[0];
    return p[0] + p.slice(1).map(x => (x.charAt(0) === 'b' ? 'ᵇ' : '·' + x)).join('');
  }
  /* ---------- 新头像系统（全人物/新头像）：正常图 / 好感度100色图轮播 / 昔涟三形态通用 ---------- */
  const NEW_AVATAR_ROOT = '全人物/新头像';
  const XI_LIAN_FORMS = ['大昔涟', '小昔涟', '德谬歌'];
  const AVATAR_SPECS = {
    '爱莉希雅': { dir: '爱莉希雅', nsfw: 4 },
    '爱莉希雅（记忆体）': { dir: '爱莉希雅记忆体', nsfw: 2 },
    '大昔涟': { dir: '昔涟', forms: XI_LIAN_FORMS, self: '大昔涟', nsfw: 3 },
    '小昔涟': { dir: '昔涟', forms: XI_LIAN_FORMS, self: '小昔涟', nsfw: 3 },
    '德谬歌': { dir: '昔涟', forms: XI_LIAN_FORMS, self: '德谬歌', nsfw: 3 },
    '暗墓昔': { dir: '暗墓昔', nsfw: 2 },
    '知更鸟': { dir: '知更鸟', nsfw: 2 },
    '爱弥斯': { dir: '爱弥斯', nsfw: 3 },
    '三月七': { dir: '三月七', nsfw: 1 },
    '大黑塔': { dir: '大黑塔', nsfw: 1 },
    '尤诺': { dir: '尤诺', nsfw: 1 },
    '流萤': { dir: '流萤', nsfw: 2 },
    '遐蝶': { dir: '遐蝶', nsfw: 1 },
    '风堇': { dir: '风堇', nsfw: 1 },
    '达妮娅': { dir: '达妮娅', nsfw: 1 },
    '蕾米埃尔·丹': { dir: '蕾米埃尔·丹', nsfw: 2 },
    '今汐': { dir: '今汐', nsfw: 0 },
    '伊甸': { dir: '伊甸', nsfw: 0 },
    '凯文': { dir: '凯文', nsfw: 0 },
    '刻晴': { dir: '刻晴', nsfw: 0 },
    '奥托': { dir: '奥托', nsfw: 0 },
    '灵砂': { dir: '灵砂', nsfw: 0 },
    '神里绫华': { dir: '神里绫华', nsfw: 0 },
    '科斯魔': { dir: '科斯魔', nsfw: 0 },
    '菲比': { dir: '菲比', nsfw: 0 }
  };
  const AVATAR_ALIAS = {
    '爱莉希雅记忆体': '爱莉希雅（记忆体）', '乐土爱莉': '爱莉希雅（记忆体）', '记忆体爱莉': '爱莉希雅（记忆体）',
    '黑塔': '大黑塔', '黑塔人偶': '大黑塔',
    '蕾米埃尔': '蕾米埃尔·丹',
    '神里凌华': '神里绫华', '白鹭公主': '神里绫华',
    '玉衡星': '刻晴', '凯文·卡斯兰娜': '凯文', '奥托·阿波卡利斯': '奥托'
  };
  const AV_STATE = {};
  const AV_TICK_MS = 4500;

  function avatarSpec(name) {
    const key = String(name || '');
    const canonical = AVATAR_ALIAS[key] || key;
    const spec = AVATAR_SPECS[canonical];
    return spec ? { canonical, spec } : null;
  }
  function nsfwKeys(spec) {
    const out = [];
    for (let i = 1; i <= (spec.nsfw || 0); i++) out.push('色图' + i);
    return out;
  }
  function avatarAffinity(name) { return Number(get('人物.' + name + '.好感度', 0)) || 0; }
  function avatarState(name, spec) {
    let st = AV_STATE[name];
    if (!st) st = AV_STATE[name] = { key: '', auto: false, form: spec.forms ? spec.self : '', wasLocked: false };
    if (spec.forms) {
      const savedForm = String(get('人物.' + name + '.头像.形态', '') || '').trim();
      if (!spec.forms.includes(st.form)) st.form = spec.forms.includes(savedForm) ? savedForm : spec.self;
    }
    const aff = avatarAffinity(name);
    const nsfw = nsfwKeys(spec);
    const unlocked = aff >= 100 && nsfw.length > 0;
    if (!st.key) {
      const savedKey = String(get('人物.' + name + '.头像.档位', '') || '').trim();
      if (unlocked) {
        if (savedKey === '正常图') { st.key = '正常图'; st.auto = false; }
        else if (nsfw.includes(savedKey)) { st.key = savedKey; st.auto = true; }
        else { st.key = nsfw[0]; st.auto = true; }
      } else { st.key = '正常图'; st.auto = false; st.wasLocked = true; }
    } else if (!unlocked) {
      st.key = '正常图'; st.auto = false; st.wasLocked = true;
    } else if (st.wasLocked) {
      st.wasLocked = false; st.key = nsfw[0]; st.auto = true;
    } else if (st.key !== '正常图' && !nsfw.includes(st.key)) {
      st.key = nsfw[0]; st.auto = true;
    }
    return { st, aff, nsfw, unlocked, form: spec.forms ? st.form : null };
  }
  function avatarPath(spec, form, key) {
    const sub = spec.forms ? spec.dir + '/' + form : spec.dir;
    return NEW_AVATAR_ROOT + '/' + sub + '/' + key + '.webp';
  }
  function avatarOf(name) {
    const found = avatarSpec(name);
    if (found) {
      const spec = found.spec;
      const info = avatarState(name, spec);
      const key = info.st.key;
      const variantOf = k => {
        const sub = spec.forms ? spec.dir + '/' + info.form : spec.dir;
        return {
          thumb: assetUrl(NEW_AVATAR_ROOT + '/thumbs/' + sub + '/' + k + '.webp'),
          view: assetUrl(NEW_AVATAR_ROOT + '/view/' + sub + '/' + k + '.webp')
        };
      };
      const cur = variantOf(key);
      return {
        mode: 'new', canonical: found.canonical, spec, form: info.form, key,
        auto: info.st.auto, unlocked: info.unlocked, nsfw: info.nsfw, aff: info.aff,
        tier: key, thumb: cur.thumb, view: cur.view, fy: '50%', variantOf
      };
    }
    const av = get('人物.' + name + '.头像', {}) || {};
    const dir = av['目录'] || '';
    const list = arr(av['列表']).map(String).sort((a, b) => tierRank(a) - tierRank(b));
    const affinity = Number(get('人物.' + name + '.好感度', 0)) || 0;
    const unlocked = list.length ? list.filter(k => affinity >= tierValue(k)) : [];
    let tier = av['档位'] ? String(av['档位']) : '10';
    if (unlocked.length && !unlocked.includes(tier)) tier = unlocked[0];
    return {
      mode: 'legacy', dir, list, unlocked, tier,
      thumb: dir ? assetUrl('全人物/thumbs/' + dir + '/' + tier + '.jpg') : '',
      view: dir ? assetUrl('全人物/view/' + dir + '/' + tier + '.jpg') : '',
      fy: av['焦点'] || '22%'
    };
  }
  function avatarHTML(name, cls) {
    if (!name) return '';
    const found = avatarSpec(name);
    const exists = !!get('人物.' + name);
    if (!found && !exists) {
      const mono = esc(String(name).slice(0, 1));
      return `<span class="avatar ${cls || ''} mono" style="background:linear-gradient(145deg,#e0cfe6,#c5b3d1)">${mono}</span>`;
    }
    const av = avatarOf(name);
    if (!av.thumb) {
      return `<span class="avatar ${cls || ''} mono" style="background:linear-gradient(145deg,#e0cfe6,#c5b3d1)">${esc(String(name).slice(0, 1))}</span>`;
    }
    return `<span class="avatar ${cls || ''} zoom" style="--fy:${esc(av.fy)}"
      data-zoom="${esc(av.view)}" data-zoom-name="${esc(name)}" data-zoom-tier="${esc(av.tier)}"
      data-avatar-key="${esc(av.key || av.tier || '')}"
      role="button" tabindex="0" aria-label="查看 ${esc(name)} 大图">
      <img src="${esc(av.thumb)}" alt="${esc(name)}" loading="lazy">
    </span>`;
  }
  function avatarDeckHTML(name, av) {
    if (!av) return '';
    if (av.mode === 'legacy') {
      if (!av.list.length) return '';
      const affinity = Number(get('人物.' + name + '.好感度', 0)) || 0;
      const chips = av.list.map(k => {
        const open = affinity >= tierValue(k);
        const on = k === av.tier;
        return `<button class="tier-chip${on ? ' on' : ''}" type="button" data-tier="${esc(k)}" ${open ? '' : 'disabled'}
          title="${open ? '好感度 ' + esc(k) + ' · 已解锁' : '好感度 ' + esc(k) + ' 解锁'}">${esc(tierLabel(k))}${open ? '' : '<i class="fa-solid fa-lock" aria-hidden="true"></i>'}</button>`;
      }).join('');
      return `<div class="tier-strip">
        <span class="tl"><i class="fa-regular fa-images" aria-hidden="true"></i>头像</span>
        ${chips}
        <span class="tier-note">已解锁 ${av.unlocked.length} / ${av.list.length} 张 · 好感度每提升 10 点解锁下一张</span>
      </div>`;
    }
    const spec = av.spec;
    const parts = [];
    if (spec.forms) {
      parts.push(`<div class="av-row"><span class="tl"><i class="fa-solid fa-shapes" aria-hidden="true"></i>形态</span>${spec.forms.map(f =>
        `<button class="av-chip${av.form === f ? ' on' : ''}" type="button" data-avform="${esc(f)}">${esc(f)}形态</button>`).join('')}</div>`);
    }
    if (av.nsfw.length) {
      const mk = (k, locked) => `<button class="av-chip${av.key === k ? ' on' : ''}" type="button" data-avkey="${esc(k)}"${locked ? ' disabled' : ''}>${esc(k)}${locked ? '<i class="fa-solid fa-lock" aria-hidden="true"></i>' : ''}</button>`;
      const btns = [mk('正常图', false)].concat(av.nsfw.map(k => mk(k, !av.unlocked))).join('');
      parts.push(`<div class="av-row"><span class="tl"><i class="fa-regular fa-images" aria-hidden="true"></i>头像</span>${btns}</div>`);
      parts.push(`<div class="av-note">${av.unlocked ? (av.auto ? '好感度 100 · 色图轮播中，可点击按钮切换' : '好感度 100 · 已暂停轮播，点击色图继续轮播') : '当前显示正常图 · 好感度 100 解锁色图轮播'}</div>`);
    }
    return parts.length ? `<div class="av-deck">${parts.join('')}</div>` : '';
  }
  function syncAvatarDOM(name) {
    const av = avatarOf(name);
    if (av.mode !== 'new') return;
    qa('.avatar[data-zoom-name]').forEach(el => {
      if (el.getAttribute('data-zoom-name') !== name) return;
      const img = el.querySelector('img');
      if (img) img.src = av.thumb;
      el.setAttribute('data-zoom', av.view);
      el.setAttribute('data-zoom-tier', av.key);
      el.setAttribute('data-avatar-key', av.key);
    });
    if (UI.selectedChar === name) {
      const deck = document.querySelector('#present-detail .av-deck');
      if (!deck) return;
      qa('.av-chip[data-avkey]', deck).forEach(b => b.classList.toggle('on', b.getAttribute('data-avkey') === av.key));
      qa('.av-chip[data-avform]', deck).forEach(b => b.classList.toggle('on', b.getAttribute('data-avform') === av.form));
      const note = deck.querySelector('.av-note');
      if (note) note.textContent = av.unlocked ? (av.auto ? '好感度 100 · 色图轮播中，可点击按钮切换' : '好感度 100 · 已暂停轮播，点击色图继续轮播') : '当前显示正常图 · 好感度 100 解锁色图轮播';
    }
  }
  async function handleAvatarKeyClick(name, key) {
    const found = avatarSpec(name);
    if (!found) return;
    const info = avatarState(name, found.spec);
    if (key !== '正常图' && (!info.unlocked || !info.nsfw.includes(key))) return;
    info.st.key = key;
    info.st.auto = key !== '正常图';
    info.st.wasLocked = false;
    setPath(stat(), '人物.' + name + '.头像.档位', key);
    renderPresentList();
    renderDockBar();
    syncAvatarDOM(name);
    const ok = await writeStat(sd => setPath(sd, '人物.' + name + '.头像.档位', key));
    if (ok) toast(key === '正常图' ? '已切换为正常图' : '头像已切换：' + key);
  }
  async function handleAvatarFormClick(name, form) {
    const found = avatarSpec(name);
    if (!found || !found.spec.forms || !found.spec.forms.includes(form)) return;
    let st = AV_STATE[name];
    if (!st) st = AV_STATE[name] = { key: '', auto: false, form, wasLocked: false };
    st.form = form;
    const aff = avatarAffinity(name);
    const nsfw = nsfwKeys(found.spec);
    if (aff >= 100 && nsfw.length) { st.key = nsfw[0]; st.auto = true; st.wasLocked = false; }
    else { st.key = '正常图'; st.auto = false; }
    setPath(stat(), '人物.' + name + '.头像.形态', form);
    setPath(stat(), '人物.' + name + '.头像.档位', st.key);
    renderPresentList();
    renderDockBar();
    syncAvatarDOM(name);
    const ok = await writeStat(sd => {
      setPath(sd, '人物.' + name + '.头像.形态', form);
      setPath(sd, '人物.' + name + '.头像.档位', st.key);
    });
    if (ok) toast('已切换形态：' + form + '形态');
  }
  setInterval(() => {
    Object.keys(AV_STATE).forEach(name => {
      const st = AV_STATE[name];
      if (!st || !st.auto) return;
      const found = avatarSpec(name);
      if (!found) return;
      const aff = avatarAffinity(name);
      const nsfw = nsfwKeys(found.spec);
      if (aff < 100 || !nsfw.length) {
        st.key = '正常图'; st.auto = false; st.wasLocked = true;
        syncAvatarDOM(name);
        return;
      }
      const idx = nsfw.indexOf(st.key);
      st.key = nsfw[(idx + 1) % nsfw.length];
      syncAvatarDOM(name);
    });
  }, AV_TICK_MS);
  window.__LM_AV_SYNC__ = syncAvatarDOM;

  /* ---------------- 抬头 HUD ---------------- */
  function renderHud() {
    const w = get('世界', {}) || {};
    $('#hud-time').textContent = w['时间'] || '--:--';
    $('#hud-date').textContent = [w['日期'], w['时段']].filter(Boolean).join(' · ') || '—';
    $('#hud-loc').textContent = w['地点'] || '—';
    $('#hud-region').textContent = w['区域'] || '—';
    const weather = [w['天气'], w['气温']].filter(Boolean).join(' · ');
    $('#hud-weather').textContent = weather || '—';
    const wind = [w['风力'], w['湿度']].filter(Boolean).join(' / ');
    $('#hud-wind').textContent = wind || '—';

    $('#chat-title').textContent = get('界面.标题', '—');
    $('#chat-subtitle').textContent = get('界面.副标题', '—');

    const talk = arr(get('谈话', []));
    const last = talk[talk.length - 1] || {};
    $('#now-speaker').textContent = w['当前发言人'] || last['说话人'] || '—';
    $('#now-time').textContent = w['时间'] || last['时间'] || '--:--';

    const drawerSub = $('#drawer-sub');
    if (drawerSub) drawerSub.textContent = 'CHAT LOG · ' + [w['日期'], w['时段'], w['地点']].filter(Boolean).join(' · ');
  }

  function renderBackground() {
    const img = $('#bg-img');
    const raw = get('界面.背景图', '');
    const src = assetUrl(raw);
    if (src) {
      if (img.getAttribute('src') !== src) img.src = src;
      img.style.display = '';
    } else {
      img.removeAttribute('src');
      img.style.display = 'none';
    }
    const thumb = $('#set-bg-thumb');
    const nameEl = $('#set-bg-name');
    if (thumb) {
      if (src) { thumb.src = src; thumb.style.display = ''; } else { thumb.style.display = 'none'; }
    }
    if (nameEl) nameEl.textContent = raw || '未设置';
  }

  /* ---------------- 设置 ---------------- */
  function currentFont() {
    const id = get('界面.设置.字体', 'sans');
    return FONTS.find(f => f.id === id) || FONTS[0];
  }
  function currentSize() {
    const n = Number(get('界面.设置.字号', 14));
    return Number.isFinite(n) ? Math.min(24, Math.max(9, Math.round(n))) : 14;
  }
  function currentSfx() {
    const v = get('界面.设置.音效', true);
    return v !== false && v !== 'false' && v !== 0;
  }
  function currentScale() {
    const n = Number(get('界面.设置.缩放', 100));
    return Number.isFinite(n) ? Math.min(130, Math.max(60, Math.round(n))) : 100;
  }
  /* 屏幕缩放：用 html zoom 缩放整个界面，并反向修正 --ui-h，保证仍然铺满 */
  function applyUiMetrics() {
    const z = currentScale() / 100;
    const de = document.documentElement;
    if (Math.abs(z - 1) < 0.001) de.style.removeProperty('zoom');
    else de.style.zoom = String(z);
    const base = FS.on ? fsHeight() : 780;
    de.style.setProperty('--ui-h', Math.round(base / z) + 'px');
    syncHudHeight();
  }
  function applySettings() {
    document.documentElement.style.setProperty('--font-ui', currentFont().css);
    document.documentElement.style.setProperty('--fs', String(currentSize() / 14));
    qa('#font-seg .seg-item').forEach(b => b.classList.toggle('on', b.dataset.font === currentFont().id));
    qa('#size-seg .seg-item').forEach(b => b.classList.toggle('on', Number(b.dataset.size) === currentSize()));
    const now = $('#size-now');
    if (now) now.textContent = currentSize() + ' px';
    const sfxOn = currentSfx();
    window.__LM_SFX_ON = sfxOn;
    qa('#sfx-seg .seg-item').forEach(b => b.classList.toggle('on', (b.dataset.sfx === '1') === sfxOn));
    qa('#scale-seg .seg-item').forEach(b => b.classList.toggle('on', Number(b.dataset.scale) === currentScale()));
    const scaleNow = $('#scale-now');
    if (scaleNow) scaleNow.textContent = currentScale() + ' %';
    applyUiMetrics();
  }
  function renderSettings() {
    const fs = $('#font-seg');
    if (fs && !fs.children.length) {
      fs.innerHTML = FONTS.map(f => `<button class="seg-item" type="button" data-font="${f.id}" style="font-family:${f.css}">${f.label}</button>`).join('');
      fs.addEventListener('click', e => {
        const b = e.target.closest('[data-font]');
        if (!b) return;
        applySetting('界面.设置.字体', b.dataset.font);
      });
    }
    const ss = $('#size-seg');
    if (ss && !ss.children.length) {
      ss.innerHTML = SIZES.map(n => `<button class="seg-item" type="button" data-size="${n}">${n}</button>`).join('');
      ss.addEventListener('click', e => {
        const b = e.target.closest('[data-size]');
        if (!b) return;
        applySetting('界面.设置.字号', Number(b.dataset.size));
      });
    }
    const sc = $('#scale-seg');
    if (sc && !sc.children.length) {
      sc.innerHTML = SCALES.map(n => `<button class="seg-item" type="button" data-scale="${n}">${n}%</button>`).join('');
      sc.addEventListener('click', e => {
        const b = e.target.closest('[data-scale]');
        if (!b) return;
        applySetting('界面.设置.缩放', Number(b.dataset.scale));
      });
    }
    const xs = $('#sfx-seg');
    if (xs && !xs.children.length) {
      xs.innerHTML = `<button class="seg-item" type="button" data-sfx="1">开启</button><button class="seg-item" type="button" data-sfx="0">关闭</button>`;
      xs.addEventListener('click', e => {
        const b = e.target.closest('[data-sfx]');
        if (!b) return;
        applySetting('界面.设置.音效', b.dataset.sfx === '1');
      });
    }
    applySettings();
  }
  async function applySetting(path, value) {
    setPath(stat(), path, value);
    applySettings();
    const ok = await writeStat(sd => setPath(sd, path, value));
    renderSettings();
    if (ok) toast('设置已写入变量');
  }

  /* ---------------- 对话流 ---------------- */
  function speakerAttire(speaker) {
    const char = get('人物.' + speaker);
    if (char) return char['发饰服饰'] || '';
    if (speaker === get('主角.称呼', '你')) return get('主角.服饰', '');
    return '';
  }
  function talkHTML(seg) {
    const type = seg['类型'] || '旁白';
    if (type === '弹幕') {
      const dm = seg['弹幕'] || {};
      const items = arr(dm['内容']);
      if (!items.length) return '';
      const rows = [[], [], []];
      items.forEach((text, i) => rows[i % 3].push({ text: String(text), i }));
      const speeds = [26, 33, 29];
      const delays = [-4, -12, -8];
      const rowsHTML = rows.map((row, r) => {
        const span = row.map(({ text, i }) => {
          const cut = text.indexOf('：');
          const name = cut >= 0 ? text.slice(0, cut) : '';
          const body = cut >= 0 ? text.slice(cut + 1) : text;
          const gap = 8 + ((i * 37) % 26);
          return `<span class="dm" style="--gap:${gap}px">${name ? `<b>${esc(name)}</b>` : ''}${esc(body)}</span>`;
        }).join('');
        return `<div class="dm-row"><div class="dm-track" style="--dur:${speeds[r]}s;--delay:${delays[r]}s">${span}${span}</div></div>`;
      }).join('');
      return `<div class="dm-stage">
        <div class="dm-head">
          <span class="dm-live"><i></i>LIVE</span>
          <span class="dm-title">${esc(dm['标题'] || '直播中')}</span>
          <span class="dm-view">${esc(dm['在线人数'] || '')}</span>
        </div>
        <div class="dm-screen">${rowsHTML}</div>
        <div class="dm-foot"><span>弹幕 · 实时滚动</span><span>${esc(seg['时间'] || '')}</span></div>
      </div>`;
    }
    if (type === '旁白') {
      return `<div class="narration">
        <div class="narr-orn"><i></i><span>旁白</span><i></i></div>
        <p>${esc(seg['内容'] || '')}</p>
      </div>`;
    }
    const speaker = seg['说话人'] || '';
    const isMe = speaker === get('主角.称呼', '你');
    const attire = speakerAttire(speaker);
    const role = speaker + (attire ? '·' + attire : '');
    const dir = [seg['时间'], seg['情绪'], seg['动作']].filter(Boolean).join(' · ');
    return `<div class="msg ${isMe ? 'me' : 'left'}">
      ${isMe ? '<span class="avatar you">你</span>' : avatarHTML(speaker)}
      <div class="msg-body">
        <div class="bubble">
          <p><span class="speaker-tag">（${esc(role)}）</span>${esc(seg['内容'] || '')}</p>
          ${dir ? `<div class="direction">[${esc(dir)}]</div>` : ''}
        </div>
      </div>
    </div>`;
  }
  function feedTalk() {
    const all = arr(get('谈话', []));
    if (!Number.isFinite(FLOOR.floorTalkCount)) return all;
    const n = Math.max(0, Math.min(all.length, FLOOR.floorTalkCount));
    return all.slice(all.length - n);
  }
  function renderFeed() {
    const talk = feedTalk();
    const inner = $('#feed-inner');
    const html = talk.map(talkHTML).filter(Boolean).join('');
    inner.dataset.floorId = FLOOR.viewId === null ? '' : String(FLOOR.viewId);
    inner.dataset.newCount = String(FLOOR.newCount || 0);
    inner.innerHTML = html || `<div class="empty">暂无对话内容。</div>`;
    const feed = $('#feed');
    feed.style.scrollBehavior = 'auto';
    feed.scrollTop = feed.scrollHeight;
  }

  function renderCounter() {
    const talk = feedTalk();
    const present = arr(get('在场人物', []));
    $('#counter').innerHTML = `<b>${talk.length}</b> 条对话 · <b>${present.length}</b> 人在场`;
  }

  /* ---------------- 底部坞 ---------------- */
  function presentNames() {
    const names = arr(get('在场人物', []));
    return names.filter(n => get('人物.' + n) || get('次要人物.' + n));
  }
  function mainPresent() { return presentNames().filter(n => get('人物.' + n)); }
  function minorPresent() { return presentNames().filter(n => !get('人物.' + n) && get('次要人物.' + n)); }

  function renderDockBar() {
    const mains = mainPresent();
    const minors = minorPresent();
    $('#dock-sub').textContent = `${mains.length} 位主要人物 · ${minors.length} 位次要人物`;
    $('#mini-stack').innerHTML = mains.map(n => avatarHTML(n, 'mini')).join('') ||
      '<span class="mini-none">无人在场</span>';
    const fabCount = $('#dock-fab-count');
    if (fabCount) fabCount.textContent = String(mains.length + minors.length);
  }

  function renderPresentList() {
    const mains = mainPresent();
    const minors = minorPresent();
    if (!UI.selectedChar || !presentNames().includes(UI.selectedChar)) {
      UI.selectedChar = mains[0] || minors[0] || null;
    }
    const mainHTML = mains.map(n => {
      const c = get('人物.' + n, {});
      const affinity = Number(c['好感度']) || 0;
      return `<button class="char-item ${UI.selectedChar === n ? 'active' : ''}" type="button" data-char="${esc(n)}">
        ${avatarHTML(n, 'sm')}
        <span class="ci-main">
          <span class="ci-top"><b>${esc(n)}</b><em>${affinity}</em></span>
          <small>${esc(c['关系阶段'] || '')}</small>
          <span class="mini-bar"><i style="width:${affinity}%"></i></span>
        </span>
      </button>`;
    }).join('');

    const minorHTML = minors.map(n => {
      const m = get('次要人物.' + n, {});
      return `<button class="char-item minor ${UI.selectedChar === n ? 'active' : ''}" type="button" data-char="${esc(n)}">
        ${avatarHTML(n, 'sm')}
        <span class="ci-main">
          <span class="ci-top"><b>${esc(n)}</b><em>${esc(m['标签'] || '')}</em></span>
          <small>${esc(m['身份'] || '')}</small>
        </span>
      </button>`;
    }).join('');

    $('#present-list').innerHTML = (mains.length || minors.length)
      ? `${mains.length ? `<div class="list-label">主要人物 · ${mains.length}</div>${mainHTML}` : ''}
         ${minors.length ? `<div class="list-label" style="margin-top:9px">次要人物 · ${minors.length}</div>${minorHTML}` : ''}`
      : '<div class="empty">当前没有在场人物。<br>请等待变量 在场人物 更新。</div>';

    qa('#present-list .char-item').forEach(btn => {
      btn.addEventListener('click', () => {
        UI.selectedChar = btn.dataset.char;
        qa('#present-list .char-item').forEach(b => b.classList.toggle('active', b === btn));
        renderPresentDetail();
      });
    });
    renderPresentDetail();
  }

  function renderPresentDetail() {
    const name = UI.selectedChar;
    const box = $('#present-detail');
    if (!name) { box.innerHTML = ''; return; }
    const c = get('人物.' + name);
    if (!c) {
      const m = get('次要人物.' + name, {});
      box.innerHTML = `<div class="detail-card">
        <div class="detail-top">
          ${avatarHTML(name, 'lg')}
          <div class="dt-id">
            <h4>${esc(name)}<em>MINOR CHARACTER</em></h4>
            <p>${esc(m['身份'] || '')}</p>
            <div class="dt-tags"><span class="gray">${esc(m['标签'] || '次要人物')}</span><span class="gray">${avatarSpec(name) ? '次要人物 · 图鉴头像' : '次要人物 · 无头像'}</span></div>
          </div>
        </div>
        <div class="profile-list">
          <div class="profile-row"><b><i class="fa-solid fa-location-dot" aria-hidden="true"></i>位置</b><span class="pv">${esc(m['位置'] || '—')}</span></div>
          <div class="profile-row"><b><i class="fa-regular fa-note-sticky" aria-hidden="true"></i>备注</b><span class="pv">${esc(m['备注'] || '—')}</span></div>
        </div>
      </div>`;
      return;
    }

    const affinity = Number(c['好感度']) || 0;
    const av = avatarOf(name);

    box.innerHTML = `<div class="detail-card">
      <div class="detail-top">
        ${avatarHTML(name, 'lg')}
        <div class="dt-id">
          <h4>${esc(name)}<em>${esc(c['英文名'] || '')}</em></h4>
          <p>${esc(c['身份'] || '')}</p>
          <div class="dt-tags"><span>${esc(c['标签'] || '主要人物')}</span><span class="gray">${esc(c['阵营'] || '')}</span></div>
        </div>
        <div class="aff-ring" style="--v:${affinity}"><b>${affinity}</b><span>好感度</span></div>
      </div>
      ${avatarDeckHTML(name, av)}
      ${c['语录'] ? `<p class="detail-quote">“${esc(c['语录'])}”</p>` : ''}
      <div class="profile-list">
        <div class="profile-row"><b><i class="fa-regular fa-face-smile" aria-hidden="true"></i>外貌</b><span class="pv">${esc(c['外貌'] || '—')}</span></div>
        <div class="profile-row"><b><i class="fa-solid fa-shirt" aria-hidden="true"></i>服饰</b><span class="pv">${esc(c['服饰'] || '—')}</span></div>
        <div class="profile-row"><b><i class="fa-solid fa-socks" aria-hidden="true"></i>鞋袜</b><span class="pv">${esc(c['鞋袜'] || '—')}</span></div>
        <div class="profile-row"><b><i class="fa-solid fa-person-dress" aria-hidden="true"></i>姿势</b><span class="pv">${esc(c['姿势'] || '—')}</span></div>
        <div class="profile-row"><b><i class="fa-regular fa-comment-dots" aria-hidden="true"></i>好感度评价</b><span class="pv">${esc(c['好感度评价'] || '—')}</span></div>
        <div class="profile-row"><b><i class="fa-solid fa-heart" aria-hidden="true"></i>好感度阶段</b><span class="pv"><span class="stage-pill">${esc(c['关系阶段'] || '—')}</span></span></div>
      </div>
    </div>`;

    qa('#present-detail .tier-chip').forEach(btn => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.tier;
        setPath(stat(), '人物.' + name + '.头像.档位', key);
        renderPresentList();
        renderDockBar();
        const ok = await writeStat(sd => setPath(sd, '人物.' + name + '.头像.档位', key));
        if (ok) toast('头像已切换并写入变量');
      });
    });
    qa('#present-detail .av-chip[data-avkey]').forEach(btn => {
      btn.addEventListener('click', () => { handleAvatarKeyClick(name, btn.dataset.avkey); });
    });
    qa('#present-detail .av-chip[data-avform]').forEach(btn => {
      btn.addEventListener('click', () => { handleAvatarFormClick(name, btn.dataset.avform); });
    });
  }

  /* ---------------- 人际关系 ---------------- */
  function relationNames() {
    return Object.keys(get('人际关系', {}) || {}).filter(n => get('人物.' + n) || get('次要人物.' + n));
  }
  function renderRelations() {
    const names = relationNames();
    const list = $('#relation-list');
    if (!names.length) {
      list.innerHTML = '';
      $('#relation-detail').innerHTML = '<div class="detail-card"><div class="empty">暂无关系记录。<br>请等待变量 人际关系 更新。</div></div>';
      return;
    }
    if (!UI.selectedRel || !names.includes(UI.selectedRel)) UI.selectedRel = names[0];
    list.innerHTML = names.map(n => {
      const c = get('人物.' + n, {});
      const affinity = Number(c['好感度']) || 0;
      return `<button class="rel-item ${UI.selectedRel === n ? 'active' : ''}" type="button" data-rel="${esc(n)}">
        ${avatarHTML(n, 'sm')}
        <span class="ci-main">
          <span class="ci-top"><b>${esc(n)}</b><em>${affinity}</em></span>
          <span class="stage-pill">${esc(c['关系阶段'] || '')}</span>
          <span class="mini-bar" style="margin-top:6px"><i style="width:${affinity}%"></i></span>
        </span>
      </button>`;
    }).join('');
    qa('#relation-list .rel-item').forEach(btn => {
      btn.addEventListener('click', () => {
        UI.selectedRel = btn.dataset.rel;
        qa('#relation-list .rel-item').forEach(b => b.classList.toggle('active', b === btn));
        renderRelationDetail();
      });
    });
    renderRelationDetail();
  }
  function renderRelationDetail() {
    const name = UI.selectedRel;
    if (!name) return;
    const c = get('人物.' + name, {});
    const rel = get('人际关系.' + name, {}) || {};
    const affinity = Number(c['好感度']) || 0;
    const items = arr(rel['变化记录']).map(item => {
      const v = Number(item['变化']) || 0;
      return `<div class="tl-item">
        <div class="tl-top"><b>${esc(item['时间'] || '')}</b><em class="${v >= 0 ? '' : 'down'}">${v >= 0 ? '+' : ''}${v}</em></div>
        <p>${esc(item['描述'] || '')}</p>
      </div>`;
    }).join('');
    $('#relation-detail').innerHTML = `<div class="detail-card">
      <div class="rel-detail-top">
        ${avatarHTML(name, 'lg')}
        <div class="rel-name">
          <h4>${esc(name)}<em style="font-style:normal;font-size:8.5px;letter-spacing:.2em;color:#ad9cb7;font-family:var(--font-ui);font-weight:400;margin-left:7px">${esc(c['英文名'] || '')}</em></h4>
          <p>${esc(c['身份'] || '')}</p>
          <span class="stage-pill" style="margin-top:7px">${esc(c['关系阶段'] || '—')}</span>
        </div>
        <div class="big-aff"><b>${affinity}</b><span>好感度</span></div>
      </div>
      <div class="aff-track"><i style="width:${affinity}%"></i></div>
      <div class="aff-scale"><span>疏离</span><span>初识</span><span>熟识</span><span>亲近</span><span>心动</span></div>
      <p class="rel-eval">${esc(c['好感度评价'] || '—')}</p>
      ${items ? `<div class="timeline">${items}</div>` : '<div class="empty">暂无关系变化记录。</div>'}
    </div>`;
  }

  /* ---------------- 选项建议 ---------------- */
  function renderOptions() {
    const opts = arr(get('行动建议', []));
    const grid = $('#opt-grid');
    if (!opts.length) {
      grid.innerHTML = '<div class="empty">本轮暂无行动建议。<br>请等待变量 行动建议 更新。</div>';
      return;
    }
    grid.innerHTML = opts.map((o, i) => `
      <button class="opt" type="button" data-opt="${i}">
        <span class="opt-idx">${String(i + 1).padStart(2, '0')}</span>
        <span class="opt-body">
          <b>${esc(o['内容'] || '')}</b>
          <span class="opt-tags">
            ${o['对象'] ? `<span class="tone">${esc(o['对象'])}</span>` : ''}
            ${o['方向'] ? `<span class="dir">选项方向 · ${esc(o['方向'])}</span>` : ''}
          </span>
        </span>
        <svg class="opt-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>
      </button>
    `).join('');

    qa('#opt-grid .opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const o = opts[Number(btn.dataset.opt)];
        closeDock();
        sendAction(o['内容'] || '');
      });
    });
  }

  /* ---------------- 历史 ---------------- */
  function histSig(e) {
    e = e || {};
    return [e['类型'], e['说话人'], e['时间'], e['内容']].join('|');
  }
  let histTimer = null;
  function scheduleHistorySync() {
    clearTimeout(histTimer);
    histTimer = setTimeout(syncHistory, 700);
  }
  async function syncHistory() {
    const m = getMvu();
    if (!m || FLOOR.latestId === null) return;
    /* 只在浏览最新楼层时回填，避免把历史楼层的台词乱序追加到记录末尾 */
    if (FLOOR.viewId !== FLOOR.latestId) return;
    /* 逐条显示/打字进行中不写回，等阅读停顿后再落库，避免打断动画 */
    if (window.__LM_REVEAL_BUSY__) { scheduleHistorySync(); return; }
    const shown = document.querySelectorAll('#feed-inner > .lm-shown').length;
    const feed = feedTalk();
    const n = Math.min(shown, feed.length);
    if (!n) return;
    let hist = arr(HIST_CACHE || get('聊天历史', [])).slice();
    const seen = new Set(hist.map(histSig));
    let added = false;
    feed.slice(0, n).forEach(function (e) {
      const k = histSig(e);
      if (!seen.has(k)) { hist.push(e); seen.add(k); added = true; }
    });
    if (!added) return;
    hist = hist.slice(-100);
    HIST_CACHE = hist;
    try {
      const raw = (await m.getMvuData({ type: 'message', message_id: FLOOR.latestId })) || {};
      if (!isObj(raw.stat_data)) raw.stat_data = {};
      raw.stat_data.聊天历史 = hist;
      await m.replaceMvuData(raw, { type: 'message', message_id: FLOOR.latestId });
      if (MSG_ID === FLOOR.latestId && DATA.value) DATA.value.聊天历史 = hist;
      renderHistory();
    } catch (e) {}
  }
  window.__LM_SYNC_HISTORY__ = scheduleHistorySync;

  function renderHistory() {
    const talkAll = HIST_CACHE || arr(get('聊天历史', []));
    const talk = talkAll.slice(-100);
    const list = $('#history-list');
    const histCount = $('#hist-count');
    histCount.textContent = String(talk.length);
    histCount.title = talkAll.length > 100 ? '仅显示最近 100 条' : '';
    if (!talk.length) {
      list.innerHTML = '<div class="empty">还没有记录。</div>';
      return;
    }
    const w = get('世界', {}) || {};
    const dayNote = [w['日期'], w['时段']].filter(Boolean).join(' · ') || '当前场景';
    list.innerHTML = `<div class="hist-day">${esc(dayNote)}${talkAll.length > 100 ? ' · 仅显示最近 100 条' : ''}</div>` +
      talk.map(seg => {
        const type = seg['类型'] || '旁白';
        if (type === '弹幕') {
          const dm = seg['弹幕'] || {};
          const snippets = arr(dm['内容']).slice(0, 6).map(item => {
            const t = String(item);
            const cut = t.indexOf('：');
            return '「' + esc(cut >= 0 ? t.slice(cut + 1) : t) + '」';
          }).join(' ');
          return `<div class="hist-item danmaku"><div class="hi-body">
            <div class="hi-top"><b>弹幕 · ${esc(dm['标题'] || '')}</b><span>${esc(seg['时间'] || '')}</span></div>
            <p class="hi-dm">${snippets} …</p>
          </div></div>`;
        }
        if (type === '旁白') {
          return `<div class="hist-item narr"><div class="hi-body">
            <div class="hi-top"><b>旁白</b><span>${esc(seg['时间'] || '')}</span></div>
            <p>${esc(seg['内容'] || '')}</p>
          </div></div>`;
        }
        const speaker = seg['说话人'] || '';
        const isMe = speaker === get('主角.称呼', '你');
        const attire = speakerAttire(speaker);
        const dir = [seg['时间'], seg['情绪'], seg['动作']].filter(Boolean).join(' · ');
        return `<div class="hist-item ${isMe ? 'me' : ''}"><div class="hi-body">
          <div class="hi-top"><b>（${esc(speaker)}${attire ? '·' + esc(attire) : ''}）</b></div>
          <p>${esc(seg['内容'] || '')}</p>
          ${dir ? `<p class="hi-dir">[${esc(dir)}]</p>` : ''}
        </div></div>`;
      }).join('');
  }

  /* ---------------- 渲染总入口 ---------------- */
  function syncHudHeight() {
    const hud = $('.hud');
    if (!hud) return;
    const z = currentScale() / 100 || 1;
    document.documentElement.style.setProperty('--hud-h', Math.round(hud.getBoundingClientRect().height / z) + 'px');
  }

  function renderAll() {
    syncHudHeight();
    renderSettings();
    renderBackground();
    renderHud();
    syncHudHeight();
    renderFeed();
    renderCounter();
    renderDockBar();
    renderPresentList();
    renderRelations();
    renderOptions();
    renderHistory();
  }

  /* ---------------- 交互 ---------------- */
  function openDock() {
    $('#dock').classList.add('open');
    $('#dock-mask').classList.add('show');
    $('#dock-toggle').setAttribute('aria-expanded', 'true');
    $('#dock-toggle-label').textContent = '收起';
    $('#dock-hint-title').textContent = '点击向下收起';
    document.body.classList.add('dock-open');
  }
  function closeDock() {
    $('#dock').classList.remove('open');
    $('#dock-mask').classList.remove('show');
    $('#dock-toggle').setAttribute('aria-expanded', 'false');
    $('#dock-toggle-label').textContent = '展开';
    $('#dock-hint-title').textContent = '点击向上展开';
    document.body.classList.remove('dock-open');
  }
  function setTab(name) {
    UI.tab = name;
    qa('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    qa('.pane').forEach(p => p.classList.toggle('active', p.dataset.pane === name));
  }
  function openDrawer() { renderHistory(); $('#drawer').classList.add('open'); $('#drawer-mask').classList.add('show'); }
  function closeDrawer() { $('#drawer').classList.remove('open'); $('#drawer-mask').classList.remove('show'); }
  function openSettings() { renderSettings(); renderBackground(); $('#settings').classList.add('open'); $('#settings-mask').classList.add('show'); }
  function closeSettings() { $('#settings').classList.remove('open'); $('#settings-mask').classList.remove('show'); }
  function openLightbox(src, name, tier) {
    if (!src) return;
    $('#lb-img').src = src;
    $('#lb-img').alt = (name || '') + ' 头像';
    $('#lb-name').textContent = name || '';
    const label = tier ? (/^[0-9]/.test(String(tier)) && String(tier).indexOf('-') < 0 ? '好感度 ' + tier : tier) : '';
    $('#lb-tier').textContent = label;
    $('#lightbox').classList.add('show');
  }
  function closeLightbox() { $('#lightbox').classList.remove('show'); }

  function bind() {
    // 花瓣
    const petals = $('#petals');
    for (let i = 0; i < 15; i++) {
      const p = document.createElement('i');
      p.className = 'petal';
      const size = 7 + Math.random() * 8;
      p.style.width = size + 'px';
      p.style.height = (size * 0.82) + 'px';
      p.style.left = (Math.random() * 100) + '%';
      p.style.animationDuration = (12 + Math.random() * 12) + 's';
      p.style.animationDelay = (-Math.random() * 22) + 's';
      p.style.opacity = (0.3 + Math.random() * 0.45).toFixed(2);
      petals.appendChild(p);
    }

    $('#dock-bar').addEventListener('click', () => {
      $('#dock').classList.contains('open') ? closeDock() : openDock();
    });
    $('#dock-toggle').addEventListener('click', e => {
      e.stopPropagation();
      $('#dock').classList.contains('open') ? closeDock() : openDock();
    });
    $('#dock-mask').addEventListener('click', closeDock);
    const dockFab = $('#dock-fab');
    if (dockFab) dockFab.addEventListener('click', openDock);
    qa('.tab').forEach(tab => tab.addEventListener('click', () => setTab(tab.dataset.tab)));

    $('#history-open').addEventListener('click', openDrawer);
    $('#history-close').addEventListener('click', closeDrawer);
    $('#drawer-mask').addEventListener('click', closeDrawer);

    $('#settings-open').addEventListener('click', openSettings);
    $('#settings-close').addEventListener('click', closeSettings);
    $('#settings-mask').addEventListener('click', closeSettings);

    const input = $('#custom-input');
    const send = () => {
      const v = input.value.trim();
      if (!v) return;
      input.value = '';
      closeDock();
      sendAction(v);
    };
    $('#custom-send').addEventListener('click', send);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });

    $('#next-btn').addEventListener('click', () => sendAction('继续'));

    const fsBtn = $('#fs-toggle');
    if (fsBtn) fsBtn.addEventListener('click', () => { FS.on ? exitFs() : enterFs(); });
    const floorPrev = $('#floor-prev');
    if (floorPrev) floorPrev.addEventListener('click', () => stepFloor(-1));
    const floorNext = $('#floor-next');
    if (floorNext) floorNext.addEventListener('click', () => stepFloor(1));
    const floorLatest = $('#floor-latest');
    if (floorLatest) floorLatest.addEventListener('click', goLatestFloor);

    document.addEventListener('click', e => {
      const z = e.target.closest('[data-zoom]');
      if (!z) return;
      e.preventDefault();
      e.stopPropagation();
      openLightbox(z.dataset.zoom, z.dataset.zoomName, z.dataset.zoomTier);
    }, true);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        const openPanel = document.querySelector('.dock.open, .drawer.open, .settings.open, #lightbox.show');
        closeDock(); closeDrawer(); closeSettings(); closeLightbox();
        if (!openPanel && FS.on) exitFs();
      }
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (FS.on && !/input|textarea|select/.test(tag) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        stepFloor(e.key === 'ArrowRight' ? 1 : -1);
      }
      const z = e.target.closest && e.target.closest('[data-zoom]');
      if (z && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        openLightbox(z.dataset.zoom, z.dataset.zoomName, z.dataset.zoomTier);
      }
    });

    $('#lb-close').addEventListener('click', closeLightbox);
    $('#lightbox').addEventListener('click', e => { if (e.target.id === 'lightbox') closeLightbox(); });
  }

  /* ---------------- 启动 ---------------- */
  function sameData(a, b) {
    try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; }
  }
  function applyStat(sd) {
    if (!isObj(sd)) return;
    if (sameData(DATA.value, sd)) return;
    DATA.value = sd;
    renderAll();
  }
  async function refresh() {
    const sd = await readStat();
    if (sd) applyStat(sd);
  }
  /* 订阅酒馆助手事件；拿不到事件时退回低频轮询，保证 AI 更新变量后界面能刷新 */
  function watchUpdates() {
    const names = [];
    const push = n => { if (n && names.indexOf(n) < 0) names.push(n); };
    try {
      const m = getMvu();
      if (m && m.events) {
        push(m.events.VARIABLE_INITIALIZED);
        push(m.events.VARIABLE_UPDATE_ENDED);
      }
    } catch (e) {}
    try {
      if (typeof tavern_events !== 'undefined' && tavern_events) {
        push(tavern_events.MESSAGE_UPDATED);
        push(tavern_events.MESSAGE_RENDERED);
        push(tavern_events.MESSAGE_SWIPED);
        push(tavern_events.MESSAGE_RECEIVED);
      }
    } catch (e) {}
    names.forEach(name => {
      try {
        if (typeof eventOn === 'function') eventOn(name, refresh);
        else if (window.parent && typeof window.parent.eventOn === 'function') window.parent.eventOn(name, refresh);
      } catch (e) {}
    });
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, 4000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refresh();
    });
    window.addEventListener('beforeunload', () => clearInterval(timer));
    window.__LEIMOU_REFRESH = refresh;
  }

  async function boot() {
    bind();
    syncHudHeight();
    window.addEventListener('resize', syncHudHeight);
    window.addEventListener('orientationchange', syncHudHeight);
    MSG_ID = resolveMsgId();
    const own = Number(MSG_ID);
    FLOOR.ownId = Number.isFinite(own) ? own : null;
    FLOOR.viewId = FLOOR.ownId;
    const m = await waitMvu();
    let data = null;
    if (m) {
      data = await readStat();
    } else if (new URLSearchParams(location.search).get('demo') === '1') {
      await new Promise(res => {
        const s = document.createElement('script');
        s.src = '预览数据.js';
        s.onload = res;
        s.onerror = res;
        document.head.appendChild(s);
      });
      data = window.__DEMO_STAT_DATA__ || null;
    }
    DATA.value = data || {};
    if (m) {
      refreshFloors();
      const delta = await computeNewCount(FLOOR.viewId, DATA.value);
      FLOOR.floorTalkCount = delta;
      if (FLOOR.latestId !== null && FLOOR.viewId !== FLOOR.latestId) FLOOR.newCount = 0;
      else FLOOR.newCount = delta;
      try {
        const latestSd = FLOOR.latestId !== null ? await readFloorStat(FLOOR.latestId) : DATA.value;
        HIST_CACHE = arr((latestSd && latestSd.聊天历史) || (DATA.value && DATA.value.聊天历史) || []).slice(-100);
      } catch (e) {
        HIST_CACHE = arr((DATA.value && DATA.value.聊天历史) || []).slice(-100);
      }
    } else {
      FLOOR.floorTalkCount = talkLen(DATA.value);
      FLOOR.newCount = FLOOR.floorTalkCount;
      HIST_CACHE = arr((DATA.value && DATA.value.聊天历史) || []).slice(-100);
    }
    renderAll();
    if (m) {
      if (FLOOR.latestId !== null && FLOOR.viewId !== FLOOR.latestId) {
        setTimeout(function () {
          window.dispatchEvent(new CustomEvent('lm:floor-changed', {
            detail: { from: FLOOR.viewId, to: FLOOR.viewId, initial: true, mode: 'history' }
          }));
        }, 0);
      }
      watchUpdates();
      watchFloors();
    } else {
      const tip = data ? '演示模式（未连接酒馆）' : '未检测到 MVU 变量，界面为空白状态';
      toast(tip);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
