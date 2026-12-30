// ==UserScript==
// @name         米游社帖子图片链接提取
// @namespace    https://github.com/shangxueink
// @version      1.6.0
// @description  按正文顺序去重提取米游社原图，支持懒加载、复制链接、Markdown 和 TXT 下载。
// @author       shangxueink
// @match        https://www.miyoushe.com/*
// @license      MIT
// @grant        none
// @run-at       document-end
// @homepageURL  https://github.com/koakuuma/tampermonkey-scripts
// @supportURL   https://github.com/koakuuma/tampermonkey-scripts/issues
// @downloadURL  https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/miyoushe-img-extract.js
// @updateURL    https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/miyoushe-img-extract.js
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
;// ./src/runtime/images.ts
const placeholders = ['placeholder', 'loading', 'transparent', 'blank'];
const transforms = ['x-oss-process=image', 'imagemogr2/', 'imageview2/', 'x-image-process='];
function placeholder(part) {
  return placeholders.some(name => part === name || part.startsWith(name) && '._-'.indexOf(part.charAt(name.length)) !== -1);
}

// 分隔片段后原样保留签名、空格编码及重复参数，避免重新序列化使签名失效。
function restoreOriginal(url) {
  const hashAt = url.href.indexOf('#');
  const base = hashAt < 0 ? url.href : url.href.slice(0, hashAt);
  const start = base.indexOf('?');
  if (start < 0) return url.href;
  const parts = base.slice(start + 1).split('&');
  const keep = parts.filter(part => !transforms.some(prefix => part.toLowerCase().startsWith(prefix)));
  if (keep.length === parts.length) return url.href;
  return base.slice(0, start) + (keep.length ? '?' + keep.join('&') : '') + url.hash;
}
function originalImage(image, site) {
  const sources = [image.dataset.original, image.dataset.src, image.dataset.lazySrc, image.dataset.url, image.getAttribute('src'), image.currentSrc];
  for (const source of sources) {
    if (!(source !== null && source !== void 0 && source.trim()) || source.startsWith('#')) continue;
    let url;
    try {
      url = new URL(source, image.baseURI);
    } catch {
      continue;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
    const parts = url.pathname.toLowerCase().split('/');
    if (parts.some(placeholder)) continue;
    if (site === 'mhy') return restoreOriginal(url);
    if (parts.some(part => ['face', 'garb', 'emote', 'emoji'].indexOf(part) !== -1)) continue;
    const suffix = url.pathname.lastIndexOf('@');
    if (suffix > url.pathname.lastIndexOf('/')) url.pathname = url.pathname.slice(0, suffix);
    return url.href;
  }
  return '';
}
function uniqueImages(images) {
  const seen = new Set();
  return images.filter(({
    url
  }) => {
    if (!url || seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}
function imageList(urls, markdown = false) {
  return markdown ? urls.map((url, i) => `![图片 ${i + 1}](<${url}>)`).join('\n\n') : urls.join('\n');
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
;// ./src/ui/notice.ts


let current;
function notice(message, tone = 'info') {
  var _current;
  const box = document.createElement('div');
  (_current = current) === null || _current === void 0 || _current.remove();
  current = box;
  box.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  box.textContent = message;
  const color = {
    info: '#2362bd',
    error: '#b92f3a',
    success: '#16764f'
  }[tone];
  box.style.cssText = `position:fixed;inset:18px auto auto 50%;transform:translateX(-50%);z-index:2147483647;
    width:max-content;max-width:calc(100vw - 40px);padding:11px 18px;border-radius:16px;color:#fff;
    background:${color};box-shadow:0 6px 24px #0002;font:500 14px/1.5 system-ui;overflow-wrap:anywhere;pointer-events:none`;
  const hosts = document.querySelectorAll('dialog[open][data-tm-ui]:not([inert])');
  (hosts[hosts.length - 1] || document.body).append(box);
  animate(box, [{
    translate: '0 -12px',
    opacity: 0
  }, {
    translate: '0 0',
    opacity: 1
  }]);
  const timer = window.setTimeout(dismiss, 3200);
  function dismiss() {
    window.clearTimeout(timer);
    if (current === box) current = undefined;
    if (!box.isConnected) return;
    const exit = animate(box, [{
      opacity: 1
    }, {
      opacity: 0
    }], base_motion.exit);
    if (exit) exit.onfinish = () => box.remove();else box.remove();
  }
  return dismiss;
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
;// ./src/ui/image-actions.ts






function imageActions(trigger, entries, filename, excluded = new Set(), onChange) {
  const items = uniqueImages(entries);
  if (!items.length) return notice('没有找到可提取的图片', 'error');
  base_sheet('tm-pictures-css', `
    .tm-pictures {box-sizing:border-box;padding:22px;border:1px solid var(--tm-line);border-radius:20px;
      max-height:90vh;overflow:auto;overscroll-behavior:contain;margin:auto;width:min(470px,94vw);
      font:14px/1.5 var(--tm-font);color:var(--tm-fg);background:var(--tm-bg);box-shadow:var(--tm-shadow)}
    .tm-pictures::backdrop {background:#11132570}
    .tm-pictures header,.tm-pictures footer {display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    .tm-pictures strong {margin-right:auto;font-size:16px}
    .tm-pictures button {background:var(--tm-soft);color:inherit;min-height:38px;min-width:38px;
      padding:6px 12px;border:none;border-radius:12px;font:inherit}
    .tm-pictures .photos {display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));
      gap:9px;margin:15px 0;max-height:42vh;overflow:auto;padding:4px}
    .tm-pictures .photos button {position:relative;overflow:hidden;height:78px;padding:0}
    .tm-pictures .photos img {object-fit:cover;display:block;width:100%;height:100%}
    .tm-pictures .photos span {position:absolute;bottom:4px;right:4px;padding:1px 7px;border-radius:16px;color:white;background:#171c29bc}
    .tm-pictures .photos [aria-pressed=true] {outline:2px solid var(--tm-accent);outline-offset:-2px}
    .tm-pictures .photos [aria-pressed=true] span,.tm-pictures footer button:last-child {background:var(--tm-accent);color:white}
    .tm-pictures footer button {flex:1 0 auto}
  `);
  const dialog = document.createElement('dialog');
  dialog.className = 'tm-pictures';
  dialog.setAttribute('aria-label', '提取图片链接');
  controls_controls(dialog, onChange ? '#12744f' : '#53489c');
  dialog.innerHTML = `<header><strong aria-live="polite"></strong><button type="button">全选</button>
    <button type="button">反选</button><button type="button" aria-label="关闭">×</button></header>
    <div class="photos"></div>
    <footer><button type="button">复制链接</button><button type="button">复制 Markdown</button>
    <button type="button">下载链接</button></footer>`;
  const photos = dialog.querySelector('.photos');
  const [all, invert, cancel] = dialog.querySelectorAll('header button');
  const thumbs = items.map(({
    image,
    url
  }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', '选择第 ' + (index + 1) + ' 张图片');
    const preview = document.createElement('img');
    preview.alt = '';
    preview.loading = 'lazy';
    preview.referrerPolicy = 'no-referrer';
    preview.src = image.currentSrc || image.src || url;
    button.append(preview, document.createElement('span'));
    button.onclick = () => {
      toggle(url);
      sync();
    };
    photos.append(button);
    return button;
  });
  const selection = () => items.map(item => item.url).filter(url => !excluded.has(url));
  function toggle(url) {
    if (!excluded.delete(url)) excluded.add(url);
  }
  function sync() {
    thumbs.forEach((button, i) => {
      const selected = !excluded.has(items[i].url);
      button.setAttribute('aria-pressed', String(selected));
      button.querySelector('span').textContent = (selected ? '✓ ' : '') + (i + 1);
    });
    dialog.querySelector('strong').textContent = `已选 ${selection().length} / ${items.length}`;
    onChange === null || onChange === void 0 || onChange();
  }
  all.onclick = () => {
    items.forEach(item => excluded.delete(item.url));
    sync();
  };
  invert.onclick = () => {
    items.forEach(item => toggle(item.url));
    sync();
  };
  sync();
  const close = modal(dialog, trigger);
  cancel.onclick = close;
  dialog.querySelectorAll('footer button').forEach((button, i) => {
    button.onclick = async () => {
      const urls = selection();
      if (!urls.length) return notice('请先选择图片');
      button.disabled = true;
      try {
        if (i === 2) saveText(imageList(urls), filename);else await copyText(imageList(urls, i === 1));
        close();
        notice(i === 2 ? '已请求下载链接' : `已复制 ${urls.length} 张图片的链接`, 'success');
      } catch (error) {
        notice(errorText(error), 'error');
      } finally {
        button.disabled = false;
      }
    };
  });
}
;// ./src/scripts/miyoushe-img-extract/index.ts





ready(() => {
  const button = document.createElement('button');
  button.textContent = '提取图片链接';
  button.id = 'mhy-extract-links';
  button.type = 'button';
  controls_controls(button, '#6756bb');
  base_sheet('tm-mhy', `
    #mhy-extract-links { position:fixed;top:70px;left:clamp(12px,calc(15% - 62px),200px);z-index:1000;
      border-radius:24px;padding:12px 20px;box-shadow:0 5px 18px #53489c40;background:#53489c;
      color:#fff;border:0;font:600 14px/1.5 var(--tm-font); }
    @media(max-width:600px){ #mhy-extract-links {top:auto;bottom:calc(18px + env(safe-area-inset-bottom))} }
  `);
  button.onclick = () => {
    const images = Array.from(document.querySelectorAll('.mhy-img-article img'));
    imageActions(button, images.map(image => ({
      image,
      url: originalImage(image, 'mhy')
    })), 'miyoushe_img_urls.txt');
  };
  const disconnect = observeLayout(document.body, () => {
    if (!document.querySelector('.mhy-img-article')) button.remove();else if (!button.isConnected) document.body.append(button);
  });
  window.addEventListener('pagehide', event => {
    if (!event.persisted) disconnect();
  });
});
/******/ })()
;