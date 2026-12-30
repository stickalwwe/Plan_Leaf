
/* avatar system v4 */
(function () {
  if (window.__LM_AVATAR__) return;
  window.__LM_AVATAR__ = true;
  try { console.log('[lm-avatars] v4 loaded'); } catch (e) {}
  var AVATAR_CDN = 'https://cdn.jsdelivr.net/gh/stickalwwe/Plan_Leaf@cefcea1b17bfda5d0b79a8108f0670915ea97db5/';
  var BASE = window.LEIMOU_AVATAR_BASE || AVATAR_CDN;
  var NEW_ROOT = '全人物/新头像';
  var XI_FORMS = ['大昔涟', '小昔涟', '德谬歌'];
  var SPECS = {
    '爱莉希雅': { dir: '爱莉希雅', nsfw: 4 },
    '爱莉希雅（记忆体）': { dir: '爱莉希雅记忆体', nsfw: 2 },
    '大昔涟': { dir: '昔涟', forms: XI_FORMS, self: '大昔涟', nsfw: 3 },
    '小昔涟': { dir: '昔涟', forms: XI_FORMS, self: '小昔涟', nsfw: 3 },
    '德谬歌': { dir: '昔涟', forms: XI_FORMS, self: '德谬歌', nsfw: 3 },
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
  var ALIAS = {
    '爱莉希雅记忆体': '爱莉希雅（记忆体）', '乐土爱莉': '爱莉希雅（记忆体）', '记忆体爱莉': '爱莉希雅（记忆体）',
    '黑塔': '大黑塔', '黑塔人偶': '大黑塔',
    '蕾米埃尔': '蕾米埃尔·丹',
    '神里凌华': '神里绫华', '白鹭公主': '神里绫华',
    '玉衡星': '刻晴', '凯文·卡斯兰娜': '凯文', '奥托·阿波卡利斯': '奥托'
  };
  var STATE = {};
  var STAT = null;
  var loading = false;
  var toastTimer = null;

  function safe(fn) { try { fn(); } catch (e) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
    });
  }
  function avUrl(p) { return BASE + p.split('/').map(encodeURIComponent).join('/'); }
  function getMvu() {
    try { if (window.Mvu && typeof window.Mvu.getMvuData === 'function') return window.Mvu; } catch (e) {}
    try { if (window.parent && window.parent.Mvu && typeof window.parent.Mvu.getMvuData === 'function') return window.parent.Mvu; } catch (e) {}
    return null;
  }
  function curMid() {
    try { if (typeof getCurrentMessageId === 'function') { var id = getCurrentMessageId(); if (id !== null && id !== undefined && id !== '') return id; } } catch (e) {}
    try { var f = window.frameElement && window.frameElement.closest ? window.frameElement.closest('.mes') : null; var m = f && f.getAttribute('mesid'); if (m !== null && m !== undefined && m !== '') return Number(m); } catch (e) {}
    try { var p = (window.parent && window.parent !== window) ? window.parent : null; if (p && typeof p.getCurrentMessageId === 'function') { var pid = p.getCurrentMessageId(); if (pid !== null && pid !== undefined && pid !== '') return pid; } } catch (e) {}
    return 'latest';
  }
  function curIds() {
    var ids = [];
    [curMid(), 'latest', -1].forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
    return ids;
  }
  function loadStat() {
    if (loading) return Promise.resolve();
    loading = true;
    var m = getMvu();
    if (!m) { loading = false; return Promise.resolve(); }
    var ids = curIds();
    var i = 0;
    function next() {
      if (i >= ids.length) { loading = false; return Promise.resolve(); }
      var id = ids[i++];
      return Promise.resolve().then(function () {
        return m.getMvuData({ type: 'message', message_id: id });
      }).then(function (d) {
        if (d && d.stat_data && typeof d.stat_data === 'object') { STAT = d.stat_data; loading = false; return; }
        if (d && typeof d === 'object' && d['人物']) { STAT = d; loading = false; return; }
        return next();
      }).catch(function () { return next(); });
    }
    return next().catch(function () { loading = false; });
  }
  function charData(name) { return STAT && STAT['人物'] ? STAT['人物'][name] : null; }
  function specOf(name) {
    var key = String(name || '');
    var canonical = ALIAS[key] || key;
    var spec = SPECS[canonical];
    return spec ? { canonical: canonical, spec: spec } : null;
  }
  function nsfwKeys(spec) {
    var out = [];
    for (var i = 1; i <= (spec.nsfw || 0); i++) out.push('色图' + i);
    return out;
  }
  function stateOf(name) {
    var found = specOf(name);
    if (!found) return null;
    var spec = found.spec;
    var st = STATE[name];
    if (!st) st = STATE[name] = { key: '', form: spec.forms ? spec.self : '', wasLocked: false, formTouched: false };
    var cd = charData(name) || {};
    var av = cd['头像'] && typeof cd['头像'] === 'object' ? cd['头像'] : {};
    if (spec.forms) {
      if (!st.formTouched) {
        var savedForm = String(av['形态'] || '').trim();
        st.form = spec.forms.indexOf(savedForm) >= 0 ? savedForm : spec.self;
      }
      if (spec.forms.indexOf(st.form) < 0) st.form = spec.self;
    }
    var aff = Number(cd['好感度']) || 0;
    var nsfw = nsfwKeys(spec);
    var unlocked = aff >= 100 && nsfw.length > 0;
    if (!st.key) {
      var savedKey = String(av['档位'] || '').trim();
      if (unlocked) {
        if (savedKey === '正常图' || nsfw.indexOf(savedKey) >= 0) st.key = savedKey;
        else st.key = nsfw[0];
      } else { st.key = '正常图'; st.wasLocked = true; }
    } else if (!unlocked) {
      st.key = '正常图'; st.wasLocked = true;
    } else if (st.wasLocked) {
      st.wasLocked = false; st.key = nsfw[0];
    } else if (st.key !== '正常图' && nsfw.indexOf(st.key) < 0) {
      st.key = nsfw[0];
    }
    return { found: found, spec: spec, st: st, aff: aff, nsfw: nsfw, unlocked: unlocked, form: spec.forms ? st.form : null, key: st.key };
  }
  function avUrls(info, keyOverride) {
    var spec = info.spec;
    var key = keyOverride || info.key;
    var sub = spec.forms ? spec.dir + '/' + info.form : spec.dir;
    return {
      thumb: avUrl(NEW_ROOT + '/thumbs/' + sub + '/' + key + '.webp'),
      view: avUrl(NEW_ROOT + '/view/' + sub + '/' + key + '.webp')
    };
  }
  function avSpanHTML(name, cls, info) {
    var u = avUrls(info);
    return '<span class="avatar ' + (cls ? cls + ' ' : '') + 'zoom" data-zoom="' + esc(u.view) + '" data-zoom-name="' + esc(name) + '" data-zoom-tier="' + esc(info.key) + '" data-avatar-key="' + esc(info.key) + '" role="button" tabindex="0" aria-label="查看 ' + esc(name) + ' 大图"><img src="' + esc(u.thumb) + '" alt="' + esc(name) + '" loading="lazy"></span>';
  }
  function fadeSwap(img, newSrc) {
    if (!img || img.getAttribute('src') === newSrc) return;
    if (img.getAttribute('data-av-target') === newSrc) return;
    img.setAttribute('data-av-target', newSrc);
    var oldSrc = img.getAttribute('src');
    var host = img.parentElement;
    if (!host || !oldSrc || !host.classList || !host.classList.contains('avatar')) { img.src = newSrc; return; }
    var prev = host.querySelector('.av-ghost');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
    var ghost = document.createElement('img');
    ghost.className = 'av-ghost';
    ghost.alt = '';
    ghost.src = img.currentSrc || oldSrc;
    host.appendChild(ghost);
    img.style.opacity = '0';
    var applied = false;
    function apply() {
      if (applied) return;
      applied = true;
      img.setAttribute('src', newSrc);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          img.style.opacity = '1';
          ghost.style.opacity = '0';
        });
      });
      setTimeout(function () { if (ghost.parentNode) ghost.parentNode.removeChild(ghost); }, 480);
    }
    var pre = new Image();
    pre.onload = apply;
    pre.onerror = apply;
    pre.src = newSrc;
    setTimeout(apply, 700);
  }
  function clsOf(el) {
    return String(el.className || '').replace(/\bavatar\b/, '').replace(/\bmono\b/, '').replace(/\s+/g, ' ').trim();
  }
  function speakerFromTag(text) {
    var t = String(text || '').trim();
    if (t.charAt(0) === '（') t = t.slice(1);
    /* 先按完整角色名 / 别名做最长前缀匹配，兼容名字自带括号（如 爱莉希雅（记忆体））与「名字·服饰」格式 */
    var best = '';
    var cands = Object.keys(SPECS).concat(Object.keys(ALIAS));
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (c.length > best.length && t.indexOf(c) === 0) best = c;
    }
    if (best) return ALIAS[best] || best;
    var m = t.match(/^([^·）]+)/);
    return m ? m[1].trim() : '';
  }
  function ensureMonoAvatars() {
    document.querySelectorAll('#present-list .char-item[data-char] .avatar.mono').forEach(function (mono) {
      var btn = mono.closest('.char-item');
      var name = btn ? btn.getAttribute('data-char') : '';
      var info = name ? stateOf(name) : null;
      if (info) mono.outerHTML = avSpanHTML(name, clsOf(mono), info);
    });
    document.querySelectorAll('.msg .avatar.mono').forEach(function (mono) {
      var msg = mono.closest('.msg');
      var tag = msg ? msg.querySelector('.speaker-tag') : null;
      if (!tag) return;
      var name = speakerFromTag(tag.textContent);
      if (!name) return;
      var info = stateOf(name);
      if (info) mono.outerHTML = avSpanHTML(name, clsOf(mono), info);
    });
    var detail = document.querySelector('#present-detail .detail-card');
    if (detail) {
      var mono = detail.querySelector('.detail-top .avatar.mono');
      if (mono) {
        var active = document.querySelector('#present-list .char-item.active');
        var name = active ? active.getAttribute('data-char') : '';
        var info = name ? stateOf(name) : null;
        if (info) mono.outerHTML = avSpanHTML(name, clsOf(mono), info);
      }
    }
    document.querySelectorAll('#relation-list .rel-item[data-rel] .avatar.mono').forEach(function (mono) {
      var btn = mono.closest('.rel-item');
      var name = btn ? btn.getAttribute('data-rel') : '';
      var info = name ? stateOf(name) : null;
      if (info) mono.outerHTML = avSpanHTML(name, clsOf(mono), info);
    });
    var relTop = document.querySelector('#relation-detail .rel-detail-top');
    if (relTop) {
      var rmono = relTop.querySelector('.avatar.mono');
      if (rmono) {
        var rbtn = document.querySelector('#relation-list .rel-item.active');
        var rname = rbtn ? rbtn.getAttribute('data-rel') : '';
        var rinfo = rname ? stateOf(rname) : null;
        if (rinfo) rmono.outerHTML = avSpanHTML(rname, clsOf(rmono), rinfo);
      }
    }
    var stack = document.getElementById('mini-stack');
    if (stack) {
      var mains = [];
      document.querySelectorAll('#present-list .char-item[data-char]').forEach(function (btn) {
        var n = btn.getAttribute('data-char');
        if (n && charData(n)) mains.push(n);
      });
      Array.prototype.slice.call(stack.children).forEach(function (el, i) {
        if (el.classList && el.classList.contains('mono') && mains[i]) {
          var info = stateOf(mains[i]);
          if (info) el.outerHTML = avSpanHTML(mains[i], clsOf(el), info);
        }
      });
    }
  }
  function syncAllAvatars() {
    document.querySelectorAll('.avatar[data-zoom-name]').forEach(function (el) {
      var name = el.getAttribute('data-zoom-name');
      if (!specOf(name)) return;
      var info = stateOf(name);
      if (!info) return;
      var u = avUrls(info);
      var img = el.querySelector('img');
      if (img && img.getAttribute('src') !== u.thumb) fadeSwap(img, u.thumb);
      if (el.getAttribute('data-zoom') !== u.view) el.setAttribute('data-zoom', u.view);
      if (el.getAttribute('data-zoom-tier') !== info.key) el.setAttribute('data-zoom-tier', info.key);
      if (el.getAttribute('data-avatar-key') !== info.key) el.setAttribute('data-avatar-key', info.key);
    });
  }
  function selectedName() {
    var a = document.querySelector('#present-list .char-item.active');
    return a ? (a.getAttribute('data-char') || '') : '';
  }
  function deckSig(name, info) {
    return [name, info.form || '', info.key, info.unlocked ? 1 : 0, info.aff].join('|');
  }
  function deckHTML(name, info) {
    var spec = info.spec;
    var parts = [];
    if (spec.forms) {
      parts.push('<div class="av-row"><span class="tl"><i class="fa-solid fa-shapes" aria-hidden="true"></i>形态</span>' + spec.forms.map(function (f) {
        return '<button class="av-chip' + (info.form === f ? ' on' : '') + '" type="button" data-avform="' + esc(f) + '">' + esc(f) + '形态</button>';
      }).join('') + '</div>');
    }
    if (info.nsfw.length) {
      var mk = function (k, locked) {
        return '<button class="av-chip' + (info.key === k ? ' on' : '') + '" type="button" data-avkey="' + esc(k) + '"' + (locked ? ' disabled' : '') + '>' + esc(k) + (locked ? '<i class="fa-solid fa-lock" aria-hidden="true"></i>' : '') + '</button>';
      };
      var btns = [mk('正常图', false)].concat(info.nsfw.map(function (k) { return mk(k, !info.unlocked); })).join('');
      parts.push('<div class="av-row"><span class="tl"><i class="fa-regular fa-images" aria-hidden="true"></i>头像</span>' + btns + '</div>');
      parts.push('<div class="av-note">' + (info.unlocked ? '好感度 100 · 点击按钮切换正常图 / 色图' : '当前显示正常图 · 好感度 100 解锁色图') + '</div>');
    }
    return parts.length ? '<div class="av-deck" data-avfor="' + esc(name) + '" data-sig="' + esc(deckSig(name, info)) + '">' + parts.join('') + '</div>' : '';
  }
  function ensureDeck() {
    var detail = document.querySelector('#present-detail .detail-card');
    if (!detail) return;
    var active = document.querySelector('#present-list .char-item.active');
    var name = active ? (active.getAttribute('data-char') || '') : selectedName();
    var old = detail.querySelector('.av-deck');
    var info = name ? stateOf(name) : null;
    if (!info || !info.nsfw.length || !active || active.classList.contains('minor')) {
      if (old) old.remove();
      detail.classList.remove('av-deck-ready');
      return;
    }
    var sig = deckSig(name, info);
    if (old && old.getAttribute('data-avfor') === name && old.getAttribute('data-sig') === sig) {
      detail.classList.add('av-deck-ready');
      return;
    }
    var wrap = document.createElement('div');
    wrap.innerHTML = deckHTML(name, info);
    var deck = wrap.firstChild;
    if (!deck) { if (old) old.remove(); detail.classList.remove('av-deck-ready'); return; }
    var top = detail.querySelector('.detail-top');
    if (old) old.replaceWith(deck);
    else if (top) top.insertAdjacentElement('afterend', deck);
    else detail.appendChild(deck);
    detail.classList.add('av-deck-ready');
  }
  function openScopedLightbox(z) {
    if (!z) return;
    var doc = z.ownerDocument || document;
    var lbs = Array.prototype.slice.call(doc.querySelectorAll('.lightbox'));
    if (!lbs.length) return;
    var lb = lbs[0];
    if (lbs.length > 1) {
      var nodes = Array.prototype.slice.call(doc.querySelectorAll('.stage, .lightbox'));
      var seen = false;
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (el.contains(z)) seen = true;
        else if (seen && el.classList && el.classList.contains('lightbox')) { lb = el; break; }
      }
    }
    var name = z.getAttribute('data-zoom-name') || '';
    var src = z.getAttribute('data-zoom') || '';
    if (!src) return;
    var img = lb.querySelector('#lb-img') || lb.querySelector('img');
    if (img) {
      if (img.getAttribute('src') !== src) img.src = src;
      img.alt = (name || '') + ' 头像';
    }
    var nm = lb.querySelector('#lb-name');
    if (nm) nm.textContent = name;
    var tr = lb.querySelector('#lb-tier');
    if (tr) tr.textContent = z.getAttribute('data-zoom-tier') || '';
    lb.classList.add('show');
  }
  function syncLightbox() {
    Array.prototype.forEach.call(document.querySelectorAll('.lightbox.show'), function (lb) {
      var nameEl = lb.querySelector('#lb-name');
      var name = nameEl ? nameEl.textContent.trim() : '';
      var info = name ? stateOf(name) : null;
      if (!info) return;
      var img = lb.querySelector('#lb-img') || lb.querySelector('img');
      var u = avUrls(info);
      if (img && img.getAttribute('src') !== u.view) {
        img.style.opacity = '0';
        img.src = u.view;
        requestAnimationFrame(function () { img.style.opacity = '1'; });
      }
      var tierEl = lb.querySelector('#lb-tier');
      if (tierEl) tierEl.textContent = info.key;
    });
  }
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }
  function setLocalVar(name, fields) {
    if (!STAT) STAT = {};
    if (!STAT['人物']) STAT['人物'] = {};
    if (!STAT['人物'][name]) STAT['人物'][name] = {};
    var c = STAT['人物'][name];
    if (!c['头像'] || typeof c['头像'] !== 'object') c['头像'] = {};
    Object.keys(fields).forEach(function (k) { c['头像'][k] = fields[k]; });
  }
  function persistVars(name, fields) {
    var m = getMvu();
    if (!m) return Promise.resolve(false);
    var ids = curIds();
    var i = 0;
    function next() {
      if (i >= ids.length) return Promise.resolve(false);
      var mid = ids[i++];
      return Promise.resolve().then(function () {
        return m.getMvuData({ type: 'message', message_id: mid });
      }).then(function (raw) {
        if (!raw || typeof raw !== 'object') return next();
        if (!raw.stat_data || typeof raw.stat_data !== 'object') {
          if (raw['人物']) raw = { stat_data: raw };
          else return next();
        }
        if (!raw.stat_data['人物'] || typeof raw.stat_data['人物'] !== 'object') raw.stat_data['人物'] = {};
        if (!raw.stat_data['人物'][name] || typeof raw.stat_data['人物'][name] !== 'object') raw.stat_data['人物'][name] = {};
        var c = raw.stat_data['人物'][name];
        if (!c['头像'] || typeof c['头像'] !== 'object') c['头像'] = {};
        Object.keys(fields).forEach(function (k) { c['头像'][k] = fields[k]; });
        return Promise.resolve().then(function () {
          return m.replaceMvuData(raw, { type: 'message', message_id: mid });
        }).then(function () { return true; }).catch(function () { return next(); });
      }).catch(function () { return next(); });
    }
    return next();
  }
  function handleKey(key) {
    var name = selectedName();
    if (!name) return;
    var info = stateOf(name);
    if (!info) return;
    if (key !== '正常图' && (!info.unlocked || info.nsfw.indexOf(key) < 0)) return;
    info.st.key = key;
    info.st.wasLocked = false;
    setLocalVar(name, { '档位': key });
    enhance();
    persistVars(name, { '档位': key }).then(function (ok) {
      toast(ok ? (key === '正常图' ? '已切换为正常图' : '头像已切换：' + key) : '头像已切换（未连接变量，本次预览生效）');
    });
  }
  function handleForm(form) {
    var name = selectedName();
    if (!name) return;
    var info = stateOf(name);
    if (!info || !info.spec.forms || info.spec.forms.indexOf(form) < 0) return;
    var st = info.st;
    st.form = form;
    st.formTouched = true;
    if (info.aff >= 100 && info.nsfw.length) {
      st.key = (st.key === '正常图' || info.nsfw.indexOf(st.key) >= 0) ? st.key : info.nsfw[0];
      st.wasLocked = false;
    } else { st.key = '正常图'; }
    setLocalVar(name, { '形态': form, '档位': st.key });
    enhance();
    persistVars(name, { '形态': form, '档位': st.key }).then(function (ok) {
      toast(ok ? '已切换形态：' + form + '形态' : '已切换形态：' + form + '形态（本次预览生效）');
    });
  }
  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; enhance(); }, 60);
  }
  function enhance() {
    safe(ensureMonoAvatars);
    safe(syncAllAvatars);
    safe(ensureDeck);
    safe(syncLightbox);
  }
  function handleClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var lbClose = t.closest('.lb-close');
    if (lbClose) { var closeBox = lbClose.closest('.lightbox'); if (closeBox) closeBox.classList.remove('show'); return; }
    if (t.classList && t.classList.contains('lightbox')) { t.classList.remove('show'); return; }
    var chipK = t.closest('#present-detail .av-chip[data-avkey]');
    if (chipK) { handleKey(chipK.getAttribute('data-avkey')); return; }
    var chipF = t.closest('#present-detail .av-chip[data-avform]');
    if (chipF) { handleForm(chipF.getAttribute('data-avform')); return; }
    var z = t.closest('.avatar[data-zoom]');
    if (z) {
      openScopedLightbox(z);
      setTimeout(function () { openScopedLightbox(z); syncLightbox(); }, 40);
    }
  }
  function handleKeydown(e) {
    if (e.key === 'Escape') {
      Array.prototype.forEach.call(document.querySelectorAll('.lightbox.show'), function (lb) { lb.classList.remove('show'); });
      return;
    }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target;
    var z = t && t.closest && t.closest('.avatar[data-zoom]');
    if (z) {
      openScopedLightbox(z);
      setTimeout(function () { openScopedLightbox(z); syncLightbox(); }, 40);
    }
  }
  function init() {
    enhance();
    loadStat().then(enhance);
    try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    document.addEventListener('click', handleClick, false);
    document.addEventListener('keydown', handleKeydown, false);
    setInterval(function () { loadStat().then(enhance); }, 2000);
    setInterval(function () { safe(ensureDeck); }, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
