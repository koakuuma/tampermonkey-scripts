// ==UserScript==
// @name         网页存储清理器
// @namespace    https://github.com/shangxueink
// @version      1.1.0
// @description  按类别预览并清理当前站点存储，核对删除状态，支持摘要或手动选择原始数据导出。
// @author       shangxueink
// @license      MIT
// @match        *://*/*
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23ff5252' d='M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z'/%3E%3C/svg%3E
// @grant        GM_registerMenuCommand
// @run-at       document-end
// @homepageURL  https://github.com/koakuuma/tampermonkey-scripts
// @supportURL   https://github.com/koakuuma/tampermonkey-scripts/issues
// @downloadURL  https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/storage-cleaner.js
// @updateURL    https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/storage-cleaner.js
// ==/UserScript==
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

;// ./src/ui/base.ts
// 各用户脚本独立构建。选择器只覆盖显式标记的控件，不改写宿主页面的通用样式。
const base_motion = {
  ease: 'cubic-bezier(.2,.8,.25,1)',
  spring: 'cubic-bezier(.2,1.38,.36,1)',
  press: 115,
  hover: 180,
  change: 260,
  enter: 380,
  exit: 180,
  page: 430,
  count: 480
};
function base_canAnimate() {
  return !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function base_sheet(id, css) {
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  (document.head || document.documentElement).append(style);
}
;// ./src/ui/controls.ts

function controls_controls(root, accent = '#326de3') {
  root.dataset.tmUi = '';
  root.style.setProperty('--tm-accent', accent);
  base_sheet('tm-control-style-v1', `
    [data-tm-ui] {
      --tm-ease: ${base_motion.ease}; --tm-spring: ${base_motion.spring};
      --tm-bg: #fff; --tm-fg: #1d2532; --tm-muted: #596679; --tm-soft: #f3f5f8;
      --tm-line: #7d899b40; --tm-shadow: 0 14px 54px #0e192121, 0 2px 9px #0e19210a;
      --tm-font: -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
    }
    @media (prefers-color-scheme: dark) {
      [data-tm-ui] {
        --tm-bg: #1d2026; --tm-fg: #f4f6fb; --tm-muted: #b2bccb; --tm-soft: #292e36;
        --tm-line: #aab4cc3b; --tm-shadow: 0 16px 54px #0005, 0 2px 8px #0002;
      }
    }
    [data-tm-ui] :is(button,select,input), [data-tm-ui][data-tm-action] {
      font-family: var(--tm-font); box-sizing: border-box;
    }
    [data-tm-ui] button:not(:disabled), [data-tm-action] { cursor: pointer; touch-action: manipulation; }
    [data-tm-ui] :is(button,select,input):focus-visible, [data-tm-ui][data-tm-action]:focus-visible {
      outline: 2px solid var(--tm-accent); outline-offset: 3px;
    }
    [data-tm-ui] button:disabled { cursor: default; }
    [data-tm-ui] [data-tm-card] {
      position: relative; isolation:isolate;
    }
    [data-tm-ui] [data-tm-card]::before {
      content:''; position:absolute; inset:0; border-radius:inherit; z-index:-1; pointer-events:none;
      opacity:0; transition:opacity .18s;
      background-image: radial-gradient(180px circle at var(--tm-x,50%) var(--tm-y,50%), var(--tm-glow,transparent), transparent);
    }
    @media (hover:hover) {
      [data-tm-ui] [data-tm-card]:hover::before { opacity:1; --tm-glow: color-mix(in srgb, var(--tm-accent) 7%, transparent); }
    }
    @media (prefers-reduced-motion:no-preference) {
      [data-tm-ui] button, [data-tm-ui][data-tm-action] {
        transition: scale ${base_motion.change}ms var(--tm-spring), background-color ${base_motion.hover}ms, color .18s,
          box-shadow .18s, border-color .18s, opacity .18s, filter .18s !important;
      }
      [data-tm-ui] button:enabled:hover, [data-tm-ui][data-tm-action]:hover { scale: 1.025; filter: brightness(1.045); }
      [data-tm-ui] button:enabled:active, [data-tm-ui][data-tm-action]:active {
        scale: .95; transition-duration: ${base_motion.press}ms !important;
      }
      [data-tm-ui] button svg { transition: scale .26s var(--tm-spring); }
      [data-tm-ui] button:active svg { scale: .9; }
      [data-tm-ui] :is(input,select) { transition: background-color .2s, box-shadow .2s, border-color .2s; }
    }
    @media (prefers-reduced-motion:reduce) {
      [data-tm-ui], [data-tm-ui] *, [data-tm-ui] *::before, [data-tm-ui] *::after {
        animation: none !important; transition: none !important; scroll-behavior: auto !important;
      }
    }
  `);
  if (root.matches('button,input[type=button],a,[role=button]')) root.dataset.tmAction = '';
}
function switches(root) {
  root.dataset.tmSwitches = '';
  sheet('tm-switch-style-v1', `
    [data-tm-switches] input[type=checkbox] {
      appearance: none; position: relative; display: inline-block; flex: none; vertical-align: middle;
      width: 38px; height: 23px; margin: 0 9px 0 0; padding: 0; border: 0; border-radius: 30px;
      background: #8793a578; cursor: pointer; box-shadow: inset 0 0 0 1px #74819533;
    }
    [data-tm-switches] input[type=checkbox]:checked { background: var(--tm-accent); }
    [data-tm-switches] input[type=checkbox]::before {
      content: ''; position: absolute; top: 3px; left: 3px; background: white; width: 17px; height: 17px;
      border-radius: 12px; box-shadow: 0 1px 4px #0003; transform-origin: left center;
      transition: transform .28s var(--tm-spring), scale .24s var(--tm-spring);
    }
    [data-tm-switches] input[type=checkbox]:checked::before { transform: translateX(15px); transform-origin: right center; }
    @media (prefers-reduced-motion:no-preference) {
      [data-tm-switches] input[type=checkbox]:active::before { scale: 1.25 .94; }
    }
    @media (forced-colors:active) {
      [data-tm-switches] input[type=checkbox] { appearance: auto; }
      [data-tm-switches] input[type=checkbox]::before { content: none; }
    }
  `);
}
function spotlight(card) {
  if (card.hasAttribute('data-tm-card')) return;
  card.dataset.tmCard = '';
  let frame = 0;
  card.addEventListener('pointermove', event => {
    if (frame || event.pointerType !== 'mouse' || !canAnimate()) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!card.isConnected) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--tm-x', event.clientX - rect.left + 'px');
      card.style.setProperty('--tm-y', event.clientY - rect.top + 'px');
    });
  });
}
;// ./src/ui/motion.ts

const playing = new WeakMap();
function animate(el, frames, duration = base_motion.change, easing = base_motion.ease) {
  var _playing$get;
  (_playing$get = playing.get(el)) === null || _playing$get === void 0 || _playing$get.cancel();
  if (!base_canAnimate() || !el.animate) return;
  const effect = el.animate(frames, {
    duration,
    easing
  });
  playing.set(el, effect);
  return effect;
}
function reveal(el) {
  const maskImage = 'linear-gradient(to bottom right,black 32%,transparent 68%)';
  animate(el, [{
    maskImage,
    maskSize: '320% 320%',
    maskPosition: '100% 100%'
  }, {
    maskImage,
    maskSize: '320% 320%',
    maskPosition: '0% 0%'
  }], motion.page, 'cubic-bezier(.22,.55,.28,1)');
}

// 用独立的 translate / scale 属性保留定位用的 transform。
function panelMotion(panel, trigger, exiting = false, done) {
  const rect = panel.getBoundingClientRect();
  const from = trigger === null || trigger === void 0 ? void 0 : trigger.getBoundingClientRect();
  const delta = from !== null && from !== void 0 && from.width ? `${from.left + from.width / 2 - rect.left - rect.width / 2}px ${from.top + from.height / 2 - rect.top - rect.height / 2}px` : '0 12px';
  const small = {
    translate: delta,
    scale: from !== null && from !== void 0 && from.width ? '.18' : '.96',
    opacity: 0
  };
  const large = {
    translate: '0 0',
    scale: '1',
    opacity: 1
  };
  const style = getComputedStyle(panel);
  const current = {
    translate: style.translate,
    scale: style.scale,
    opacity: style.opacity
  };
  const effect = animate(panel, exiting ? [current, small] : [small, large], exiting ? base_motion.exit : base_motion.enter);
  if (!effect) done === null || done === void 0 || done();else if (done) effect.onfinish = done;
}
;// ./src/ui/dialogs.ts




/** 由调用者决定何时开始、结束动画。图库和表单共用模态层的键盘与焦点管理。 */
function presentDialog(dialog, dismiss, transparent = false) {
  var _focusable$;
  if (typeof dialog.showModal === 'function') {
    document.body.append(dialog);
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      dialog.remove();
    };
  }
  const previous = document.activeElement;
  const backdrop = document.createElement('div');
  backdrop.setAttribute('data-tm-backdrop', '');
  backdrop.style.cssText = 'position:fixed;top:0;bottom:0;left:0;right:0;z-index:2147483646;display:flex;overflow:auto';
  if (!transparent) backdrop.style.background = '#11132570';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.open = true;
  dialog.setAttribute('open', '');
  dialog.style.display = 'block';
  backdrop.append(dialog);
  document.body.append(backdrop);
  backdrop.onclick = event => {
    if (event.target === backdrop) dismiss();
  };
  const focusable = () => Array.from(dialog.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled,a[href],[tabindex="0"]')).filter(el => el.getClientRects().length);
  function onKey(event) {
    var _items$next;
    if (event.key !== 'Escape' && event.key !== 'Tab') return;
    const layers = document.querySelectorAll('[data-tm-backdrop]');
    if (layers[layers.length - 1] !== backdrop) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === 'Escape') return dismiss();
    const items = focusable();
    const current = items.indexOf(document.activeElement);
    const step = event.shiftKey ? -1 : 1;
    const next = current < 0 ? event.shiftKey ? items.length - 1 : 0 : (current + step + items.length) % items.length;
    (_items$next = items[next]) === null || _items$next === void 0 || _items$next.focus({
      preventScroll: true
    });
  }
  document.addEventListener('keydown', onKey, true);
  (_focusable$ = focusable()[0]) === null || _focusable$ === void 0 || _focusable$.focus({
    preventScroll: true
  });
  return () => {
    document.removeEventListener('keydown', onKey, true);
    dialog.open = false;
    dialog.removeAttribute('open');
    dialog.remove();
    backdrop.remove();
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus({
      preventScroll: true
    });
  };
}
function modal(dialog, trigger, onClosed) {
  let closing = false;
  const release = presentDialog(dialog, close);
  panelMotion(dialog, trigger);
  function close() {
    if (closing) return;
    closing = true;
    dialog.inert = true;
    panelMotion(dialog, trigger, true, () => {
      release();
      onClosed === null || onClosed === void 0 || onClosed();
    });
  }
  dialog.oncancel = event => {
    event.preventDefault();
    close();
  };
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
  });
  return close;
}
function confirmAction(title, message, action, trigger, accent, onConfirm) {
  const dialog = document.createElement('dialog');
  dialog.className = 'tm-confirm-action';
  dialog.setAttribute('aria-label', title);
  controls(dialog, accent);
  sheet('tm-confirm-style', `
    dialog.tm-confirm-action { box-sizing:border-box; padding:24px; width:min(380px,92vw); margin:auto;
      color:var(--tm-fg);background:var(--tm-bg);border:1px solid var(--tm-line);border-radius:20px;
      box-shadow:var(--tm-shadow);font: 15px/1.6 var(--tm-font); }
    dialog.tm-confirm-action::backdrop { background:#11132570; }
    dialog.tm-confirm-action strong { font-size:19px; }
    dialog.tm-confirm-action p { color:var(--tm-muted);margin:12px 0 20px; }
    dialog.tm-confirm-action footer { display:flex;gap:10px; }
    dialog.tm-confirm-action button { border:0;border-radius:12px;height:42px;flex:1;background:var(--tm-soft);color:inherit; }
    dialog.tm-confirm-action button:last-child { background:var(--tm-accent);color:white; }
  `);
  dialog.innerHTML = '<strong></strong><p></p><footer><button type="button">取消</button><button type="button"></button></footer>';
  dialog.querySelector('strong').textContent = title;
  dialog.querySelector('p').textContent = message;
  const [cancel, confirm] = dialog.querySelectorAll('button');
  confirm.textContent = action;
  const close = modal(dialog, trigger);
  cancel.onclick = close;
  confirm.onclick = () => {
    onConfirm();
    close();
  };
}
;// ./src/runtime/dom.ts
function ready(start) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {
    once: true
  });else start();
}

/** 在同一帧合并宿主页面的多次重绘。由站点自己保证挂载幂等、指定观察范围。 */
function observeLayout(root, refresh, options = {
  childList: true,
  subtree: true
}) {
  let frame = 0;
  const observer = new MutationObserver(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      refresh();
    });
  });
  observer.observe(root, options);
  refresh();
  return () => {
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
  };
}

/** 包含新增节点自身。一次只在新增的子树中查找。 */
function visitMatches(node, selector, visit) {
  if (!(node instanceof Element)) return;
  if (node.matches(selector)) visit(node);
  for (const element of node.querySelectorAll(selector)) visit(element);
}
;// ./src/runtime/export.ts
/** 浏览器没有通知下载完成的统一接口。这里只保证已请求下载。 */
function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  try {
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
function saveText(text, filename, type = 'text/plain') {
  saveBlob(new Blob([text], {
    type: type + ';charset=utf-8'
  }), filename);
}
async function copyText(text) {
  var _navigator$clipboard;
  if (!((_navigator$clipboard = navigator.clipboard) !== null && _navigator$clipboard !== void 0 && _navigator$clipboard.writeText)) throw new Error('当前页面不支持复制，请改用下载');
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    throw new Error('无法写入剪贴板，请允许复制或改用下载');
  }
}
function errorText(error) {
  return error instanceof Error ? error.message : '操作失败，请重试';
}
;// ./src/scripts/storage-cleaner/storage.ts
const labels = {
  caches: 'Cache Storage 缓存',
  indexedDB: 'IndexedDB 数据库',
  localStorage: '本地存储',
  sessionStorage: '会话存储',
  cookies: '网页可读 Cookie'
};
const categories = Object.keys(labels);
function cookieNames() {
  return document.cookie.split(';').map(entry => entry.split('=')[0].trim()).filter(Boolean);
}
async function databases() {
  if (typeof indexedDB === 'undefined' || !indexedDB.databases) throw new Error('浏览器不支持枚举数据库');
  const entries = await indexedDB.databases();
  if (entries.some(db => db.name === undefined)) throw new Error('有数据库无法识别');
  return entries.map(db => db.name);
}
async function inspect(key) {
  if (key === 'indexedDB') return {
    count: (await databases()).length
  };
  if (key === 'caches') return {
    count: (await caches.keys()).length
  };
  if (key === 'cookies') return {
    count: cookieNames().length,
    bytes: document.cookie.length * 2
  };
  const store = window[key];
  let bytes = 0;
  for (let i = 0; i < store.length; i++) {
    var _store$getItem;
    const name = store.key(i);
    if (name !== null) bytes += 2 * (name.length + (((_store$getItem = store.getItem(name)) === null || _store$getItem === void 0 ? void 0 : _store$getItem.length) || 0));
  }
  return {
    count: store.length,
    bytes
  };
}
function exportData(selected, summary) {
  const data = {
    origin: location.origin,
    timestamp: new Date().toISOString(),
    summary,
    included: selected
  };
  for (const key of selected) {
    if (key === 'cookies') data.cookies = document.cookie;else if (key === 'localStorage' || key === 'sessionStorage') data[key] = {
      ...window[key]
    };
  }
  return data;
}
function deleteDatabase(name, waiting) {
  return new Promise(resolve => {
    const request = indexedDB.deleteDatabase(name);
    // blocked 并不会取消请求。等最终事件，避免仍有连接时误报成功。
    const slow = window.setTimeout(waiting, 8000);
    request.onblocked = waiting;
    request.onerror = () => {
      clearTimeout(slow);
      resolve(false);
    };
    request.onsuccess = () => {
      clearTimeout(slow);
      resolve(true);
    };
  });
}
async function clearCategory(key, waiting) {
  if (key === 'localStorage' || key === 'sessionStorage') {
    const store = window[key];
    const total = store.length;
    store.clear();
    return {
      total,
      failed: store.length
    };
  }
  if (key === 'cookies') {
    const names = cookieNames();
    for (const name of new Set(names)) {
      const expired = name + '=; Max-Age=0; Path=/';
      document.cookie = expired;
      document.cookie = expired + '; Domain=' + location.hostname;
    }
    const remaining = new Set(cookieNames());
    return {
      total: names.length,
      failed: names.filter(name => remaining.has(name)).length
    };
  }
  const names = key === 'caches' ? await caches.keys() : await databases();
  const outcomes = await Promise.all(names.map(async name => {
    try {
      return key === 'caches' ? await caches.delete(name) : await deleteDatabase(name, waiting);
    } catch {
      return false;
    }
  }));
  return {
    total: names.length,
    failed: outcomes.filter(ok => !ok).length
  };
}
;// ./src/scripts/storage-cleaner/index.ts






let busy = false;
const operations = new EventTarget();
function show(exporting) {
  if (document.getElementById('tm-storage')) return;
  base_sheet('tm-storage-css', `
    #tm-storage {box-sizing:border-box;width:min(460px,94vw);max-height:90vh;overflow:auto;margin:auto;
      border:1px solid var(--tm-line);border-radius:20px;padding:22px;background:var(--tm-bg);color:var(--tm-fg);
      font:14px/1.55 var(--tm-font);box-shadow:var(--tm-shadow)}
    #tm-storage::backdrop {background:#11132570}
    #tm-storage h2 {font-size:20px;margin:0 0 4px}
    #tm-storage p {font-size:13px;margin:6px 0 12px;color:var(--tm-muted);overflow-wrap:anywhere}
    #tm-storage label {display:flex;align-items:center;gap:10px;min-height:40px;cursor:pointer}
    #tm-storage input {accent-color:var(--tm-accent);width:17px;height:17px;flex-shrink:0}
    #tm-storage output {flex:1;text-align:right;font-size:12px;overflow-wrap:anywhere}
    #tm-storage footer {display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
    #tm-storage button {flex:1 0 auto;padding:10px 14px;border-radius:12px;border:none;background:var(--tm-soft);color:inherit}
    #tm-storage button:last-child {background:var(--tm-accent);color:white}
    #tm-storage button:disabled {opacity:.55}
    #tm-storage [hidden] {display:none!important}
    #tm-storage [role=status] {font-weight:500}
  `);
  const dialog = document.createElement('dialog');
  dialog.id = 'tm-storage';
  dialog.setAttribute('aria-labelledby', 'tm-storage-title');
  controls_controls(dialog, exporting ? '#225fc4' : '#b3323d');
  dialog.innerHTML = `<h2 id="tm-storage-title">${exporting ? '导出站点数据' : '按类别清理存储'}</h2>
    <p class="origin"></p><div class="items"></div><p class="info"></p>
    ${exporting ? '' : '<label><input type="checkbox" id="tm-storage-reload" checked>全部成功后刷新页面</label>'}
    <div role="status" aria-live="polite"></div>
    <footer><button type="button" class="cancel">关闭</button>
      ${exporting ? '' : '<button type="button" class="all">全选</button>'}
      <button type="button" class="apply" disabled>${exporting ? '导出摘要' : '清理所选'}</button></footer>`;
  let reopen = false;
  const close = modal(dialog, null, () => {
    operations.removeEventListener('finished', finished);
    if (reopen) show(false);
  });
  dialog.querySelector('.cancel').onclick = close;
  dialog.querySelector('.origin').textContent = location.origin + ' · 大小为估算值';
  dialog.querySelector('.info').textContent = exporting ? '默认仅导出数量和大小。勾选后会包含原始值，可能含密码或登录凭据。数据库和缓存只统计数量。' : '清理不可撤销，可能导致退出登录或丢失离线内容。仅处理当前站点可访问的数据，其他路径或受保护 Cookie 可能保留。';
  const status = dialog.querySelector('[role=status]');
  const apply = dialog.querySelector('.apply');
  const all = dialog.querySelector('.all');
  const reload = dialog.querySelector('#tm-storage-reload');
  function finished(event) {
    apply.textContent = '重新检查';
    apply.hidden = false;
    apply.disabled = false;
    apply.onclick = () => {
      reopen = true;
      close();
    };
    if (event instanceof CustomEvent) status.textContent = event.detail;
  }
  if (busy && !exporting) {
    if (all) all.hidden = true;
    if (reload !== null && reload !== void 0 && reload.parentElement) reload.parentElement.hidden = true;
    apply.hidden = true;
    status.textContent = '上次清理仍在进行。请关闭占用数据库的其他页面，关闭窗口不会取消请求。';
    operations.addEventListener('finished', finished, {
      once: true
    });
    return;
  }
  const boxes = new Map();
  const outputs = new Map();
  const summary = {};
  let loaded = false;
  const selection = () => categories.filter(key => {
    var _boxes$get, _boxes$get2;
    return ((_boxes$get = boxes.get(key)) === null || _boxes$get === void 0 ? void 0 : _boxes$get.checked) && !((_boxes$get2 = boxes.get(key)) !== null && _boxes$get2 !== void 0 && _boxes$get2.disabled);
  });
  function update() {
    const count = selection().length;
    if (exporting) apply.textContent = count ? '导出所选原始数据' : '导出摘要';
    apply.disabled = !loaded || !exporting && (busy || !count);
    if (all) all.textContent = [...boxes.values()].every(box => box.disabled || box.checked) ? '全不选' : '全选';
  }
  if (all) all.onclick = () => {
    for (const box of boxes.values()) if (!box.disabled) box.checked = all.textContent === '全选';
    update();
  };
  const scanning = categories.map(async key => {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = key;
    box.checked = !exporting && key === 'caches';
    box.disabled = exporting && (key === 'caches' || key === 'indexedDB');
    box.onchange = update;
    const output = document.createElement('output');
    output.textContent = '统计中…';
    boxes.set(key, box);
    outputs.set(key, output);
    label.append(box, labels[key], output);
    dialog.querySelector('.items').append(label);
    try {
      const info = summary[key] = await inspect(key);
      output.textContent = info.count + ' 项' + (info.bytes === undefined ? '' : ' · ' + (info.bytes / 1024).toFixed(1) + ' KB');
    } catch {
      box.checked = false;
      box.disabled = true;
      summary[key] = null;
      output.textContent = '不可访问';
    }
  });
  Promise.all(scanning).then(() => {
    loaded = true;
    update();
  });
  apply.onclick = async () => {
    const selected = selection();
    if (exporting) {
      if (selected.length && !confirm('原始数据可能含敏感信息。确定将所选类别明文保存到本机？')) return;
      try {
        const content = exportData(selected, summary);
        saveText(JSON.stringify(content, null, 2), `storage-backup-${location.hostname}-${Date.now()}.json`, 'application/json');
        status.textContent = '已请求下载';
      } catch {
        status.textContent = '导出失败，请检查站点存储与下载权限。';
      }
      return;
    }
    if (busy || !selected.length || !confirm(`将清理 ${location.origin} 的${selected.map(k => labels[k]).join('、')}。操作不可撤销，确定继续？`)) return;
    busy = true;
    let delayed = false;
    for (const box of boxes.values()) box.disabled = true;
    if (all) all.disabled = true;
    apply.disabled = true;
    status.textContent = '正在清理…';
    try {
      const results = await Promise.all(selected.map(async key => {
        const output = outputs.get(key);
        output.textContent = '正在清理…';
        try {
          const {
            total,
            failed
          } = await clearCategory(key, () => {
            delayed = true;
            output.textContent = '等待数据库释放';
            status.textContent = '请关闭正在使用该数据库的其他页面。关闭此窗口也不会取消已发出的删除请求。';
          });
          output.textContent = failed ? `${failed} 项未删除或无法确认` : `已处理 ${total} 项`;
          return !failed;
        } catch {
          output.textContent = '清理失败';
          return false;
        }
      }));
      const complete = results.every(Boolean);
      status.textContent = complete ? '所选项目已处理完毕' : '部分项目未清理，页面不会自动刷新。';
      if (complete && !delayed && reload !== null && reload !== void 0 && reload.checked && dialog.isConnected && !dialog.inert) location.reload();
    } finally {
      busy = false;
      finished();
      operations.dispatchEvent(new CustomEvent('finished', {
        detail: status.textContent
      }));
    }
  };
}
if (window.top === window.self) ready(() => {
  GM_registerMenuCommand('🗑️ 清理存储数据…', () => show(false));
  GM_registerMenuCommand('💾 导出存储数据…', () => show(true));
});
/******/ })()
;