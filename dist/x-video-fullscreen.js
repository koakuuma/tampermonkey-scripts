// ==UserScript==
// @name         X (Twitter) 视频双击全屏
// @namespace    https://github.com/shangxueink
// @version      1.7.3
// @description  双击视频全屏开声、退出静音。首页自动开播和自动播放声音可分别设置，默认静音，单独记住暂停。图片与 GIF 支持滑动、缩放、拖出关闭及可调预加载，侧栏推荐可选隐藏。
// @author       shangxueink
// @license      MIT
// @match        https://x.com/*
// @match        https://twitter.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=x.com
// @grant        none
// @run-at       document-start
// @homepageURL  https://github.com/koakuuma/tampermonkey-scripts
// @supportURL   https://github.com/koakuuma/tampermonkey-scripts/issues
// @downloadURL  https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/x-video-fullscreen.js
// @updateURL    https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/x-video-fullscreen.js
// ==/UserScript==
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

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
;// ./src/scripts/x-video-fullscreen/gallery-media.ts
// 参考 X/Twitter - Image Viewer 1.0.4（MIT）的原图地址和同帖图片收集逻辑。
// https://greasyfork.org/scripts/602092
const PHOTO = '[data-testid="tweetPhoto"], a[href*="/photo/"]';
const POST = 'article, [data-testid="tweet"]';
const EXCLUDE = '[data-testid="videoPlayer"], [data-testid="videoComponent"], [data-testid="playButton"], video';
const PLAYER = '[data-testid="videoPlayer"], [data-testid="videoComponent"]';
const GIF_THUMB = 'https://pbs.twimg.com/tweet_video_thumb/';
const GIF_VIDEO = 'https://video.twimg.com/tweet_video/';
const MEDIA = ':is(img, video, [style*="tweet_video_thumb/"])';
function thumbnail(element) {
  if (element instanceof HTMLImageElement) return element.currentSrc || element.src;
  if (element instanceof HTMLVideoElement) return element.poster;
  return element instanceof HTMLElement ? element.style.backgroundImage.split('"')[1] || '' : '';
}

// X 的 GIF 通常是静音 MP4。未播放的相邻卡片可能只有封面，没有 video。
function readGif(element) {
  var _video$querySelector, _badge$textContent;
  const video = element instanceof HTMLVideoElement ? element : null;
  const src = (video === null || video === void 0 ? void 0 : video.currentSrc) || (video === null || video === void 0 ? void 0 : video.src) || (video === null || video === void 0 || (_video$querySelector = video.querySelector('source')) === null || _video$querySelector === void 0 ? void 0 : _video$querySelector.src) || '';
  let preview = thumbnail(element);
  // 同一卡片内的 blob 播放器和独立封面共用媒体 ID，防止重复收录或复用已失效的 blob。
  if (video && !preview.startsWith(GIF_THUMB)) {
    const card = video.closest(PHOTO) || video.closest(PLAYER);
    const cover = card === null || card === void 0 ? void 0 : card.querySelector('img[src*="tweet_video_thumb/"], [style*="tweet_video_thumb/"]');
    if (cover) preview = thumbnail(cover);
  }
  const thumb = preview.startsWith(GIF_THUMB);
  const direct = src.startsWith(GIF_VIDEO);
  if (thumb || direct) {
    const path = direct ? src.slice(GIF_VIDEO.length) : preview.slice(GIF_THUMB.length);
    const id = path.split('?')[0].split('.')[0].split(':')[0];
    if (!id || id.indexOf('/') !== -1) return;
    return {
      id: 'gif:' + id,
      preview,
      original: direct ? src : GIF_VIDEO + id + '.mp4',
      alt: 'GIF',
      animated: true
    };
  }

  // 普通短视频也可能循环播放或使用迷你控制栏，必须有明确的 GIF 标记。
  const player = (video === null || video === void 0 ? void 0 : video.closest('[data-testid="videoPlayer"]')) || (video === null || video === void 0 ? void 0 : video.closest(PLAYER)) || (video === null || video === void 0 ? void 0 : video.closest(PHOTO));
  if (!src || !player) return;
  const badge = player.querySelector('[data-testid^="video-player-mini-ui-"]') || player;
  const marked = player.querySelector('[aria-label="GIF" i], [aria-label$=" GIF" i], [data-testid="video-player-mini-ui-GIF" i]');
  if (!marked && ((_badge$textContent = badge.textContent) === null || _badge$textContent === void 0 ? void 0 : _badge$textContent.trim().toUpperCase()) !== 'GIF' && !Array.from(badge.querySelectorAll('span')).some(span => {
    var _span$textContent;
    return ((_span$textContent = span.textContent) === null || _span$textContent === void 0 ? void 0 : _span$textContent.trim()) === 'GIF';
  })) return;
  return {
    id: 'gif:' + src,
    preview,
    original: src,
    alt: 'GIF',
    animated: true
  };
}
function readMedia(element) {
  if (element instanceof HTMLImageElement && !element.closest(EXCLUDE)) {
    const photo = readPhoto(element);
    if (photo) return photo;
  }
  return readGif(element);
}
function readPhoto(image) {
  const preview = image.currentSrc || image.src;
  if (!preview.startsWith('https://pbs.twimg.com/media/')) return;
  const url = new URL(preview);

  // 兼容 /media/ID.jpg:small 和 /media/ID?format=jpg&name=small。
  const [id, extension] = url.pathname.slice('/media/'.length).split(':')[0].split('.');
  if (!id || id.indexOf('/') !== -1) return;
  url.pathname = '/media/' + id;
  url.searchParams.set('format', url.searchParams.get('format') || extension || 'jpg');
  url.searchParams.set('name', 'orig');
  return {
    id,
    preview,
    original: url.href,
    alt: image.alt
  };
}
function postPath(element) {
  var _element$closest;
  return (_element$closest = element.closest('a[href*="/status/"]')) === null || _element$closest === void 0 ? void 0 : _element$closest.pathname.split('/photo/')[0].split('/video/')[0];
}
function getHit(target) {
  const tile = target.closest(PHOTO) || target.closest(PLAYER);
  const control = target.closest('button, [role="button"], [role="slider"], [data-testid="scrubber"]');
  if (control && tile && tile !== control && tile.contains(control)) return;
  if (!tile && !(target instanceof HTMLImageElement && target.closest(POST))) return;
  const candidates = tile ? Array.from(tile.querySelectorAll(MEDIA)) : [target];
  if (tile !== null && tile !== void 0 && tile.matches(MEDIA)) candidates.push(tile);
  const video = tile === null || tile === void 0 ? void 0 : tile.querySelector('video');
  if (video) {
    const clicked = readGif(video);
    return clicked ? {
      element: video,
      clicked
    } : undefined;
  }
  const hasPlayer = tile === null || tile === void 0 ? void 0 : tile.querySelector(EXCLUDE);
  for (const element of candidates) {
    const clicked = hasPlayer ? readGif(element) : readMedia(element);
    if (clicked) return {
      element,
      clicked
    };
  }
}
function getGallery(element, clicked) {
  const post = element.closest(POST);
  if (!post) return {
    items: [clicked],
    index: 0
  };
  const path = postPath(element);
  const photos = new Map();
  for (const item of post.querySelectorAll(MEDIA)) {
    if (item.closest(POST) !== post || postPath(item) !== path) continue;
    const photo = readMedia(item);
    if (photo && (!photos.has(photo.id) || item instanceof HTMLVideoElement)) photos.set(photo.id, photo);
  }
  photos.set(clicked.id, clicked);
  const items = Array.from(photos.values());
  return {
    items,
    index: items.indexOf(clicked)
  };
}
;// ./src/runtime/config.ts
/** 站点存储可能被禁用。读取失败时由调用方沿用当前内存值，不记录原始配置。 */
function readValue(key, session = false) {
  try {
    return (session ? sessionStorage : localStorage).getItem(key);
  } catch {
    return null;
  }
}
function writeValue(key, value, session = false) {
  try {
    const storage = session ? sessionStorage : localStorage;
    if (value === null) storage.removeItem(key);else storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function parseRecord(raw) {
  try {
    const data = raw && JSON.parse(raw);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {/* 配置损坏时保留原值，用户保存后再替换。 */}
  return {};
}
function integer(value, fallback, min, max) {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}
function flag(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}
function onStorageChange(update) {
  function sync(event) {
    try {
      if (event.storageArea !== localStorage) return;
    } catch {
      return;
    }
    update(event.key, event.newValue);
  }
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}
;// ./src/scripts/x-video-fullscreen/playback-settings.ts


// 只同步明确选择的偏好。音量、手势和每条推文的暂停状态属于当前标签页。
const keys = {
  autoplay: 'x-media.autoplay',
  autosound: 'x-media.auto-sound',
  sidebar: 'x-media.hide-sidebar',
  preload: 'x-media.preload'
};
const switches = ['autoplay', 'autosound', 'sidebar'];
const changes = new EventTarget();
function parseRange(value) {
  return value === 'current' || value === 'adjacent' ? value : 'all';
}
function readSwitch(key) {
  const value = readValue(keys[key]);
  if (value === 'on' || value === 'off') return value;
  // 首次使用、存储被禁用或配置损坏时，首页都保持静音。
  return key === 'autosound' ? 'off' : 'on';
}
const state = {
  autoplay: readSwitch('autoplay'),
  autosound: readSwitch('autosound'),
  sidebar: readSwitch('sidebar'),
  preload: parseRange(readValue(keys.preload))
};
function update(key, value, persist = false) {
  if (state[key] === value) return;
  state[key] = value;
  if (persist) writeValue(keys[key], value);
  changes.dispatchEvent(new Event(key));
}
onStorageChange(changed => {
  for (const key of switches) if (changed === null || changed === keys[key]) update(key, readSwitch(key));
  if (changed === null || changed === keys.preload) update('preload', parseRange(readValue(keys.preload)));
});
const autoplayEnabled = () => state.autoplay === 'on';
const autoSoundEnabled = () => state.autosound === 'on';
const hideSidebar = () => state.sidebar === 'on';
const preloadDistance = () => state.preload === 'current' ? 0 : state.preload === 'adjacent' ? 1 : Infinity;
function onPreferenceChange(key, listener, signal) {
  changes.addEventListener(key, listener, {
    signal
  });
}
const settingsRows = `
  <button type="button" role="switch" class="autoplay">自动开播</button>
  <button type="button" role="switch" class="autosound" aria-label="首页自动播放声音" title="只影响首页视频，双击全屏仍会开声">自动播放声音</button>
  <button type="button" role="switch" class="sidebar">隐藏侧栏推荐</button>
  <div class="preload" role="group" aria-label="图片预加载">
    <div>图片预加载</div>
    <div class="ranges">
      <button type="button" value="all" title="按距离从近到远加载本帖图片">全部</button>
      <button type="button" value="adjacent" title="只预加载相邻的前一张和后一张">相邻</button>
      <button type="button" value="current" title="仅加载当前图片">当前</button>
    </div>
  </div>`;
function bindSettings(menu, signal) {
  for (const key of switches) {
    const button = menu.querySelector('.' + key);
    const sync = () => button.setAttribute('aria-checked', String(state[key] === 'on'));
    button.onclick = () => update(key, state[key] === 'on' ? 'off' : 'on', true);
    sync();
    onPreferenceChange(key, sync, signal);
  }
  const buttons = menu.querySelectorAll('.ranges button');
  for (const button of buttons) button.onclick = () => update('preload', parseRange(button.value), true);
  function syncRange() {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.value === state.preload));
  }
  syncRange();
  onPreferenceChange('preload', syncRange, signal);
}
;// ./src/scripts/x-video-fullscreen/player-style.ts
// 只给当前视频到播放器之间的节点做标记，不移动由 X 管理的媒体节点。
const surfaceStyle = `
  [data-xfs-screen], [data-xfs-screen] [data-xfs-path], [data-xfs-screen] video[data-xfs-media] {
    position:absolute !important; inset:0 !important; width:100% !important; height:100% !important;
    min-width:0 !important; min-height:0 !important; max-width:none !important; max-height:none !important;
    padding:0 !important; margin:0 !important; border:0 !important; border-radius:0 !important;
    transform:none !important; aspect-ratio:auto !important; overflow:hidden !important;
    display:block !important; opacity:1 !important; visibility:visible !important;
  }
  [data-xfs-screen] {
    position:fixed !important; background:#000 !important; color-scheme:dark; pointer-events:auto !important;
    overscroll-behavior:contain; user-select:none; outline:none !important;
  }
  [data-xfs-screen]::backdrop { background:#000; }
  [data-xfs-screen] video[data-xfs-media] { object-fit:contain !important; object-position:center !important; }
  video[data-xfs-media]::-webkit-media-controls { display:none !important; }
  video[data-xfs-media].xfs-flipped { transform:scaleX(-1) !important; }
  :is([data-xfs-return],[data-xfs-screen],[data-xfs-path]) > :not([data-xfs-path],[data-xfs-media],[data-xfs-ui]) {
    visibility:hidden !important; pointer-events:none !important;
  }
`;

// Shadow DOM 内的按钮不继承站点或图片查看器的样式。全屏下进度条中心距底部 76px。
const chromeStyle = `
  :host {
    all:initial; position:absolute; inset:0; z-index:2147483647; display:block; overflow:hidden;
    pointer-events:auto; user-select:none; color:white; direction:ltr; touch-action:manipulation;
    font:14px/1 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Helvetica,Arial,"PingFang SC","Microsoft YaHei",sans-serif;
    --blue:#00aeec; --slot:54px; --icon:28px; --text:16px; --baseline:37px; --seek:76px;
  }
  * { box-sizing:border-box; }
  [hidden] { display:none !important; }
  button,input { margin:0; border:none; padding:0; background:none; color:inherit; font:inherit; cursor:pointer; }
  button { display:grid; place-items:center; }
  button:focus-visible, input:focus-visible { outline:2px solid var(--blue); outline-offset:2px; }
  svg { display:block; width:var(--icon); height:var(--icon); fill:currentColor; pointer-events:none; }
  .picture { position:absolute; inset:0; outline:none; }
  .top,.bottom { position:absolute; inset-inline:0; transition:opacity .2s ease-in; pointer-events:none; }
  .top { top:0; padding:22px 24px; height:100px; background:linear-gradient(#0009,transparent); }
  .title { font-size:20px; line-height:28px; font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-shadow:0 1px 2px #0007; }
  .bottom { bottom:0; height:100px; background:linear-gradient(transparent,rgba(0,0,0,.18) 40%,rgba(0,0,0,.72)); }
  .paused { position:absolute; right:34px; bottom:calc(var(--seek) + 31px); opacity:.8; pointer-events:none; filter:drop-shadow(0 1px 3px #0005); }
  .paused svg { width:64px; height:64px; }
  .toolbar { position:absolute; left:0; right:0; bottom:0; height:calc(var(--seek) - 10px); padding:0 12px;
    display:flex; align-items:center; padding-bottom:calc(2 * var(--baseline) - var(--seek) + 10px); pointer-events:auto; }
  .slot { position:relative; height:42px; flex:0 0 var(--slot); display:grid; place-items:center; }
  .slot > button { color:#ffffffe6; width:100%; height:100%; }
  .slot > button:is(:hover,:focus-visible,[aria-expanded=true]) { color:white; }
  .slot > button:hover svg { transform:scale(1.06); }
  .slot > button svg { transition:transform .15s ease-out; }
  .speed { flex-basis:66px; font-size:var(--text); font-weight:600; }
  .time { font:500 14px/32px Arial,sans-serif; color:#ffffffe0; white-space:nowrap; margin-left:4px; }
  .time span { padding:0 5px; opacity:.8; }
  .fill { flex:1; }
  .seek { position:absolute; left:12px; right:12px; bottom:calc(var(--seek) - 10px); height:20px; pointer-events:auto; }
  .seek input { appearance:none; position:absolute; inset:0; width:100%; height:100%; opacity:0; touch-action:none; }
  .seek input::-webkit-slider-thumb { appearance:none; width:1px; height:100%; }
  .seek input::-moz-range-thumb { width:1px; }
  .track { position:absolute; top:8px; width:100%; height:4px; background:#fff3; transition:transform .1s ease-out; }
  .seek:focus-within .track,.seek:hover .track { transform:scaleY(1.5); }
  .buffer,.played { position:absolute; inset:0; transform:scaleX(0); transform-origin:left; background:#fff5; }
  .played { background:var(--blue); }
  .seek:focus-within .played::after,.seek:hover .played::after { content:""; position:absolute;
    right:-1px; height:100%; width:2px; background:white; }
  .preview,.tip,.menu,.feedback { background:rgba(0,0,0,.8); border-radius:2px; color:#fff; }
  .preview { position:absolute; bottom:30px; font:12px/18px Arial,sans-serif; padding:0 5px; transform:translateX(-50%); pointer-events:none; }
  .point { position:absolute; bottom:14px; border:4px solid transparent; border-top-color:var(--blue); transform:translateX(-50%); pointer-events:none; }
  .menu,.tip { position:absolute; bottom:calc(var(--seek) - var(--baseline) + 29px); left:50%; transform:translateX(-50%); }
  .tip { padding:0 8px; font-size:12px; line-height:30px; white-space:nowrap; opacity:0; pointer-events:none; }
  .slot:last-child .tip { left:auto; right:-6px; transform:none; }
  .slot:first-child .tip { left:0; transform:none; }
  .slot:hover .tip,.slot:focus-within .tip { opacity:1; transition:opacity .12s .28s; }
  .menu { pointer-events:auto; }
  .menu::after { content:""; position:absolute; top:100%; left:50%; width:max(100%,var(--slot)); transform:translateX(-50%); height:calc(var(--seek) - var(--baseline) - 9px); }
  :host([data-inline]) .menu::after { height:calc(var(--seek) - var(--baseline) - 2px); }
  .rates { width:70px; }
  .rates button { width:100%; height:36px; font-size:14px; font-weight:500; }
  .rates button[aria-pressed=true] { color:var(--blue); }
  .rates button:hover,.options button:hover { background:#ffffff24; }
  .volume { width:32px; height:100px; padding:8px 0; text-align:center; font-size:12px; }
  .volume input { appearance:none; display:block; writing-mode:vertical-lr; direction:rtl; width:24px; height:60px; margin:9px auto 0;
    background:linear-gradient(to top,var(--blue) var(--level),#fffd var(--level)) center/2px 100% no-repeat; touch-action:none; }
  .volume input::-webkit-slider-thumb { appearance:none; background:var(--blue); width:12px; height:12px; border-radius:50%; }
  .volume input::-moz-range-thumb { border:none; background:var(--blue); width:12px; height:12px; border-radius:50%; }
  .options { width:172px; padding:6px 0; border-radius:6px; }
  .options .rows { max-height:max(56px, calc(var(--height, 100vh) - var(--seek) - 36px)); overflow-y:auto;
    scrollbar-width:thin; overscroll-behavior:contain; }
  .options .preload { padding:8px 12px 4px; margin:4px 6px 0; border-top:1px solid #ffffff30; font-size:12px; }
  .ranges { display:flex; padding:2px; margin:8px -8px 0; background:#ffffff17; border-radius:5px; }
  .ranges button { flex:1; min-width:0; height:28px; border-radius:4px; font-size:12px; white-space:nowrap; }
  .ranges button[aria-pressed=true] { background:#007cae; color:white; }
  .options button:focus-visible { outline-offset:-2px; }
  .options button[role=switch] { --travel:10px; --knob:16px; position:relative; width:100%; display:flex; justify-content:space-between;
    align-items:center; padding:0 18px; height:32px; font-size:12px; }
  .options button[role=switch]::before,.options button[role=switch]::after { content:""; border-radius:24px; }
  .options button[role=switch]::before { order:1; width:calc(var(--knob) + var(--travel) + 4px); height:calc(var(--knob) + 4px);
    background:#777; transition:background-color .18s; }
  .options button[role=switch]::after { position:absolute; right:calc(20px + var(--travel)); width:var(--knob); height:var(--knob);
    background:#fff; transition:transform .22s cubic-bezier(.2,.82,.26,1.15); }
  .options button[role=switch][aria-checked=true]::before { background:var(--blue); }
  .options button[role=switch][aria-checked=true]::after { transform:translateX(var(--travel)); }
  .feedback { position:absolute; left:12px; bottom:calc(var(--seek) + 15px); padding:12px; pointer-events:none; font-size:14px; }
  :host([data-idle]) .picture { cursor:none; }
  :host([data-idle]) :is(.top,.bottom) { opacity:0; transition-timing-function:ease-out; }
  :host([data-idle]) .bottom * { pointer-events:none; }
  :host([data-inline]) { --slot:36px; --icon:21px; --text:14px; --baseline:24px; --seek:52px; }
  :host([data-inline]) .top { display:none; }
  :host([data-inline]) .speed { flex-basis:50px; }
  :host([data-inline]) .time { font-size:12px; }
  :host([data-inline]) .paused { bottom:62px; }
  :host([data-inline]) .slot { height:32px; }
  :host([data-inline]) .rates button { height:28px; }
  @media(max-width:600px),(max-height:380px) {
    :host { --slot:38px; --icon:23px; --text:14px; --seek:57px; --baseline:26px; }
    .top { padding:12px; }
    .title { font-size:15px; }
    .speed { flex-basis:48px; }
    .time { font-size:12px; }
    .paused { right:16px; bottom:76px; }
    .paused svg { width:48px; height:48px; }
    .options { left:unset; right:-12px; transform:none; }
    .rates button { height:27px; }
  }
  @media(max-width:400px) { .slot.pip { display:none; } .toolbar { padding:0 6px 5px; } }
  @media(max-height:290px) { .rates { width:112px; display:grid; grid-template-columns:1fr 1fr; } }
  @media(any-pointer:coarse) {
    .tip { display:none; }
    .slot { height:44px; }
    .options { width:186px; border-radius:8px; }
    .options .preload,.ranges button { font-size:14px; }
    .ranges button { height:40px; }
    .options button[role=switch] { --travel:14px; --knob:18px; font-size:14px; height:44px; }
    .rates button { height:clamp(32px, 10vh, 44px); }
    :host([data-inline]) .slot { height:38px; }
    :host([data-inline]) .rates { width:112px; display:grid; grid-template-columns:1fr 1fr; }
    :host([data-inline]) .rates button { height:40px; }
  }
  @media(prefers-reduced-motion:reduce) { *,*::before,*::after { transition:none !important; } }
`;
;// ./src/scripts/x-video-fullscreen/player-dom.ts
const player_dom_POST = 'article, [role="article"], [data-testid="tweet"]';
const player_dom_PLAYER = '[data-testid="videoPlayer"]';
const MEDIA_LINK = 'a[href*="/photo/"], a[href*="/video/"]';
const TILE = `[data-testid="tweetPhoto"], ${MEDIA_LINK}`;
const PICTURE_BUTTON = 'button[aria-hidden="true"][tabindex="-1"]';
const GROUP = '[role="group"][data-press-control], [role="group"][aria-label]';

// 新版时间线的 video 和透明点击层并排挂在同一个容器内。只认当前帖中
// 包含事件目标的那一层，不能把整条推文或同帖的另一个视频放大全屏。
function groupPlayer(target) {
  const group = target.closest(GROUP);
  if (!(group !== null && group !== void 0 && group.closest(player_dom_POST))) return null;
  const video = target instanceof HTMLVideoElement ? target : Array.from(group.querySelectorAll('video')).find(item => {
    var _item$parentElement;
    return (_item$parentElement = item.parentElement) === null || _item$parentElement === void 0 ? void 0 : _item$parentElement.contains(target);
  });
  const root = video === null || video === void 0 ? void 0 : video.parentElement;
  if (!root || !group.hasAttribute('data-press-control') && !root.querySelector(PICTURE_BUTTON)) return null;
  return root;
}
function findPlayer(target) {
  return target.closest(player_dom_PLAYER) || target.closest('[data-testid="videoComponent"]') || groupPlayer(target);
}
function feedPlayer(target) {
  return findPlayer(target) || target.closest(TILE);
}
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
;// ./src/scripts/x-video-fullscreen/player-controls.ts




const icons = {
  play: '<path d="M5 4.7q0-2.8 2.5-1.4l13 7.3q2.5 1.4 0 2.8l-13 7.3Q5 22.1 5 19.3Z"/>',
  pause: '<rect x="5" y="3.5" width="4" height="17" rx="1.5"/><rect x="15" y="3.5" width="4" height="17" rx="1.5"/>',
  speaker: '<path d="M2 9h4l5-4q1-1 1 .6v12.8q0 1.6-1 .6l-5-4H2Z"/><path d="M15 8q4 4 0 8m2.8-11q7.5 7 0 14" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  muted: '<path d="M2 9h4l6 6v4l-6-4H2Zm7-3 3-2v5Z"/><path d="m4 3 16 18M16 8q2 2 1.5 5M18 5q5 4 3 11" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  expand: '<path d="M4 9V5h5m6 0h5v4M4 15v4h5m6 0h5v-4" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linejoin="round"/>',
  shrink: '<path d="M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linejoin="round"/>',
  settings: '<path fill-rule="evenodd" d="M9.7 2h4.6l.7 2.5 2.2.9 2.3-1.2 2.4 4-2.1 1.9v3.8l2.1 1.9-2.4 4-2.3-1.2-2.2.9-.7 2.5H9.7L9 19.5l-2.2-.9-2.3 1.2-2.4-4 2.1-1.9v-3.8L2.1 8.2l2.4-4 2.3 1.2 2.2-.9ZM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9Z"/>',
  pip: '<path d="M10 18H4q-1 0-1-1V5q0-1 1-1h16q1 0 1 1v6" stroke="currentColor" stroke-width="2" fill="none"/><rect x="12" y="13" width="11" height="8" rx="1.4"/>',
  // 右下角的电视形播放提示，三角形留空，透出当前帧。
  paused: '<path fill-rule="evenodd" d="M9.1 5 7.8 3q-.6-1 .3-1.4 1-.5 1.5.4l1.9 3h1l1.9-3q.5-.9 1.5-.4.9.4.3 1.4l-1.3 2c6.5.2 7.2.7 7.2 8.3s-.8 8.4-10.1 8.4-10.1-.8-10.1-8.4S2.6 5.2 9.1 5Zm0 5.9v4.8q0 2.4 2.1 1.3l4-2.4q2-1.3 0-2.6l-4-2.4q-2.1-1.1-2.1 1.3Z"/>'
};
function svg(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24">${icons[name]}</svg>`;
}
function clock(seconds) {
  if (!Number.isFinite(seconds)) return '--:--';
  const pad = n => String(Math.floor(n)).padStart(2, '0');
  return (seconds >= 3600 ? pad(seconds / 3600) + ':' : '') + pad(seconds / 60 % 60) + ':' + pad(seconds % 60);
}
function togglePlay(video) {
  if (!video.paused && !video.ended) video.pause();else video.play().catch(error => {
    if (error.name !== 'AbortError') console.warn('[X 视频双击全屏] 播放失败', error);
  });
}

// 首页只在当前视频上方挂一个独立设置入口，避开原生进度条、音量、清晰度和全屏按钮。
function mountFeedSettings(anchor) {
  const root = feedPlayer(anchor);
  if (!root || root instanceof HTMLVideoElement) return;
  const host = document.createElement('div');
  const lifetime = new AbortController();
  host.setAttribute('data-xfs-gear', '');
  const shadow = host.attachShadow({
    mode: 'open'
  });
  base_sheet('x-video-feed-settings', `
    [data-testid="videoPlayer"], [data-testid="videoComponent"],
    [role="group"][data-press-control] ${PICTURE_BUTTON} { touch-action:manipulation; }
    [data-xfs-gear] { position:absolute; z-index:5; pointer-events:auto; }
    [data-xfs-return] > [data-xfs-gear], [data-xfs-screen] [data-xfs-gear] { display:none !important; }
    @media (hover:hover) and (pointer:fine) {
      :not(:hover) > [data-xfs-gear]:not(:focus-within) { opacity:0; pointer-events:none; }
    }
  `);
  shadow.innerHTML = `<style>${chromeStyle}
      :host { position:absolute; inset:auto 8px min(64px, calc(100% - 54px)) auto; overflow:visible; --icon:20px; --slot:32px; }
      .slot { width:32px; height:32px; }
      .slot > button { background:#0009; border-radius:50%; }
      .options { top:auto; bottom:-12px; left:auto; right:40px; transform:none; }
      .options .rows { max-height:calc(var(--height) - 78px); }
      .options::after { top:0; left:100%; height:100%; width:20px; }
      @media(any-pointer:coarse) {
        .slot { width:44px; height:44px; }
        .slot > button { --icon:23px; }
        .options { right:50px; }
      }
      :host([data-narrow]) { bottom:8px; }
      :host([data-narrow]) .options .rows { max-height:calc(var(--height) - 75px); }
      :host([data-narrow]) .options { right:0; top:auto; bottom:calc(100% + 6px); transform:none; max-width:var(--space); }
      :host([data-narrow]) .options button[role="switch"] { padding-left:10px; }
      :host([data-narrow]) .options::after { left:50%; top:100%; width:100%; height:8px; }
    </style>
    <div class="slot"><button type="button" aria-label="播放设置" aria-expanded="false">${svg('settings')}</button>
    <div class="menu options" hidden><div class="rows">${settingsRows}</div></div></div>`;
  const button = shadow.querySelector('button');
  const menu = shadow.querySelector('.menu');
  bindSettings(menu, lifetime.signal);
  function show(open) {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  }
  host.onpointerenter = event => {
    if (event.pointerType === 'mouse') show(true);
  };
  host.onpointerleave = event => {
    if (event.pointerType === 'mouse') show(false);
  };
  button.onclick = event => show(menu.hidden || event.pointerType === 'mouse');
  shadow.addEventListener('keydown', event => {
    if (event.key === 'Escape') show(false);
  });
  for (const type of ['pointerdown', 'pointerup', 'click', 'dblclick', 'mousedown', 'mouseup']) {
    shadow.addEventListener(type, event => {
      if (type === 'click') event.preventDefault();
      event.stopPropagation();
    });
  }
  document.addEventListener('pointerdown', event => {
    if (event.target !== host) show(false);
  }, {
    capture: true,
    signal: lifetime.signal
  });
  // 双列小视频的右侧容不下横向菜单，改为在齿轮上方展开。
  const size = new ResizeObserver(([entry]) => {
    host.toggleAttribute('data-narrow', entry.contentRect.width < 250);
    host.style.setProperty('--height', Math.max(128, entry.contentRect.height) + 'px');
    host.style.setProperty('--space', Math.max(0, entry.contentRect.width - 16) + 'px');
  });
  root.append(host);
  size.observe(root);
  return {
    attached: () => host.isConnected && host.parentElement === root && feedPlayer(anchor) === root,
    dispose() {
      size.disconnect();
      lifetime.abort();
      host.remove();
    }
  };
}
// 所有交互都操作原来的 video。退出全屏时可在原位短暂沿用紧凑控制栏，移出后交还给 X。
function mountControls({
  root,
  video,
  inline,
  toggle,
  dismiss,
  changeSound,
  play = () => togglePlay(video)
}) {
  var _post$querySelector, _post$querySelector2;
  const lifetime = new AbortController();
  const {
    signal
  } = lifetime;
  const host = document.createElement('div');
  host.setAttribute('data-xfs-ui', '');
  host.toggleAttribute('data-inline', inline);
  const shadow = host.attachShadow({
    mode: 'open'
  });
  const path = [];
  base_sheet('x-video-surface-style', surfaceStyle);
  for (let node = video.parentElement; node && node !== root; node = node.parentElement) {
    node.setAttribute('data-xfs-path', '');
    path.push(node);
  }
  const marker = inline ? 'data-xfs-return' : 'data-xfs-screen';
  root.setAttribute(marker, '');
  video.setAttribute('data-xfs-media', '');
  const hadControls = video.controls;
  if (hadControls) video.controls = false;
  const speedSteps = [2, 1.5, 1.25, 1, .75, .5];
  const rateLabel = v => (Number.isInteger(v) ? v.toFixed(1) : String(v)) + 'x';
  shadow.innerHTML = `
    <style>${chromeStyle}</style>
    <div class="picture" tabindex="-1" role="group" aria-label="视频画面"></div>
    <div class="top"><div class="title"></div></div>
    <div class="paused" hidden>${svg('paused')}</div>
    <div class="feedback" role="status" hidden></div>
    <div class="bottom">
      <div class="seek">
        <div class="track"><div class="buffer"></div><div class="played"></div></div>
        <input aria-label="播放进度" type="range" min="0" step="any" value="0">
        <div class="point" hidden></div><div class="preview" hidden></div>
      </div>
      <div class="toolbar">
        <div class="slot play"><button type="button"></button><span class="tip"></span></div>
        <div class="time"><time></time><span>/</span><time></time></div>
        <div class="fill"></div>
        <div class="slot speed"><button type="button" aria-label="播放倍速"></button>
          <div class="menu rates" hidden>${speedSteps.map(value => `<button type="button" value="${value}">${rateLabel(value)}</button>`).join('')}</div>
        </div>
        <div class="slot sound"><button type="button" aria-label="静音"></button>
          <div class="menu volume" hidden><output></output><input type="range" min="0" max="100" aria-label="音量"></div>
        </div>
        <div class="slot settings"><button type="button" aria-label="设置">${svg('settings')}</button>
          <div class="menu options" hidden><div class="rows">
            <button type="button" role="switch" class="mirror" aria-checked="false">镜像画面</button>
            <button type="button" role="switch" class="loop">单集循环</button>
            ${settingsRows}
            <button type="button" role="switch" class="captions" hidden>字幕</button>
          </div></div>
        </div>
        <div class="slot pip"><button type="button" aria-label="画中画">${svg('pip')}</button><span class="tip">画中画</span></div>
        <div class="slot screen"><button type="button">${svg(inline ? 'expand' : 'shrink')}</button><span class="tip"></span></div>
      </div>
    </div>`;
  const get = selector => shadow.querySelector(selector);
  const picture = get('.picture');
  const toolbar = get('.bottom');
  const playButton = get('.play button');
  const time = get('time');
  const duration = get('time:last-child');
  const seek = get('.seek input');
  const played = get('.played');
  const buffer = get('.buffer');
  const preview = get('.preview');
  const point = get('.point');
  const volume = get('.volume input');
  const level = get('output');
  const sound = get('.sound button');
  const speed = get('.speed button');
  const feedback = get('.feedback');
  bindSettings(get('.options'), signal);
  const loop = get('.loop');
  const mirror = get('.mirror');
  const captions = get('.captions');
  const screen = get('.screen button');
  const post = root.closest(player_dom_POST);
  const title = (post === null || post === void 0 || (_post$querySelector = post.querySelector('[data-testid="tweetText"]')) === null || _post$querySelector === void 0 ? void 0 : _post$querySelector.textContent) || (post === null || post === void 0 || (_post$querySelector2 = post.querySelector('[data-testid="User-Name"]')) === null || _post$querySelector2 === void 0 ? void 0 : _post$querySelector2.textContent) || video.title;
  get('.title').textContent = (title === null || title === void 0 ? void 0 : title.trim()) || '';
  get('.screen .tip').textContent = (inline ? '全屏' : '退出全屏') + ' (f)';
  screen.setAttribute('aria-label', inline ? '全屏' : '退出全屏');
  screen.onclick = toggle;
  playButton.onclick = play;
  let idleTimer = 0;
  let feedbackTimer = 0;
  let activeMenu;
  let hover = false;
  let dragging = false;
  function wake() {
    host.removeAttribute('data-idle');
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      var _shadow$activeElement;
      if (hover || dragging || activeMenu || (_shadow$activeElement = shadow.activeElement) !== null && _shadow$activeElement !== void 0 && _shadow$activeElement.matches('button:focus-visible,input:focus-visible')) return;
      if (inline) dismiss();else host.setAttribute('data-idle', '');
    }, 1000);
  }
  function showMessage(text) {
    feedback.hidden = false;
    feedback.textContent = text;
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(() => {
      feedback.hidden = true;
    }, 1100);
  }
  function showMenu(menu) {
    if (activeMenu) {
      activeMenu.hidden = true;
      activeMenu.previousElementSibling.setAttribute('aria-expanded', 'false');
    }
    activeMenu = menu;
    if (menu) {
      menu.hidden = false;
      menu.previousElementSibling.setAttribute('aria-expanded', 'true');
    }
    wake();
  }
  for (const menu of shadow.querySelectorAll('.menu')) {
    const slot = menu.parentElement;
    const button = slot.querySelector('button');
    button.setAttribute('aria-expanded', 'false');
    slot.onpointerenter = event => {
      if (event.pointerType === 'mouse') showMenu(menu);
    };
    slot.onpointerleave = event => {
      if (event.pointerType === 'mouse' && activeMenu === menu && !dragging) showMenu();
    };
    if (button !== sound) button.onclick = event => showMenu(activeMenu === menu && event.pointerType !== 'mouse' ? undefined : menu);
    slot.addEventListener('focusout', event => {
      if (activeMenu === menu && !slot.contains(event.relatedTarget) && !slot.matches(':hover')) showMenu();
    });
  }
  toolbar.onpointerenter = () => {
    hover = true;
    wake();
  };
  toolbar.onpointerleave = () => {
    hover = false;
    wake();
  };
  host.onpointermove = wake;
  host.addEventListener('focusin', wake);
  if (inline) root.addEventListener('pointerleave', dismiss, {
    signal
  });
  picture.onpointerdown = () => {
    showMenu();
    picture.focus({
      preventScroll: true
    });
  };
  // 防止播放器外层的链接和 React 代理再次响应点击。只把画面手势交给文档捕获监听。
  shadow.addEventListener('click', event => {
    // 图文混排里最外层可能就是 <a>。阻止冒泡仍然会触发链接的默认跳转。
    event.preventDefault();
    event.stopPropagation();
  });
  for (const type of ['dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'contextmenu']) {
    shadow.addEventListener(type, event => event.stopPropagation());
  }
  function syncPlay() {
    const paused = video.paused || video.ended;
    playButton.innerHTML = svg(paused ? 'play' : 'pause');
    playButton.setAttribute('aria-label', paused ? '播放' : '暂停');
    get('.play .tip').textContent = (paused ? '播放' : '暂停') + ' (空格)';
    get('.paused').hidden = !paused;
  }
  function syncTime() {
    const length = video.duration;
    const elapsed = video.currentTime;
    const available = Number.isFinite(length) && length > 0;
    seek.disabled = !available;
    time.textContent = clock(elapsed);
    duration.textContent = length === Infinity ? '直播' : clock(length);
    if (!available) return;
    seek.max = String(length);
    if (!dragging) seek.value = String(elapsed);
    seek.setAttribute('aria-valuetext', clock(elapsed) + ' / ' + clock(length));
    played.style.transform = 'scaleX(' + Math.min(1, elapsed / length) + ')';
    const ranges = video.buffered;
    let end = 0;
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.start(i) <= elapsed + .1 && ranges.end(i) >= elapsed) end = ranges.end(i);
    }
    buffer.style.transform = 'scaleX(' + Math.min(1, end / length) + ')';
  }
  seek.oninput = () => {
    if (Number.isFinite(video.duration)) video.currentTime = seek.valueAsNumber;
    syncTime();
  };
  seek.onpointermove = event => {
    if (seek.disabled) return;
    const rect = seek.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    preview.hidden = point.hidden = false;
    point.style.left = x + 'px';
    preview.style.left = Math.max(28, Math.min(rect.width - 28, x)) + 'px';
    preview.textContent = clock(video.duration * x / rect.width);
  };
  seek.onpointerleave = () => {
    preview.hidden = point.hidden = true;
  };
  for (const input of [seek, volume]) {
    input.onpointerdown = () => {
      dragging = true;
    };
    input.onlostpointercapture = () => {
      dragging = false;
      if (!hover) showMenu();
      syncTime();
      wake();
    };
  }
  function syncVolume() {
    const percent = video.muted ? 0 : Math.round(video.volume * 100);
    volume.value = String(percent);
    volume.style.setProperty('--level', percent + '%');
    level.textContent = String(percent);
    const label = percent ? '静音' : '取消静音';
    if (sound.getAttribute('aria-label') !== label || !sound.firstChild) {
      sound.setAttribute('aria-label', label);
      sound.innerHTML = svg(percent ? 'speaker' : 'muted');
    }
  }
  function setVolume(value, notify = true) {
    video.volume = Math.max(0, Math.min(1, value));
    video.muted = !video.volume;
    syncVolume();
    changeSound === null || changeSound === void 0 || changeSound();
    if (notify) showMessage('音量 ' + level.textContent + '%');
  }
  function mute() {
    if (!video.volume) setVolume(.25, false);else {
      video.muted = !video.muted;
      changeSound === null || changeSound === void 0 || changeSound();
    }
    syncVolume();
  }
  volume.oninput = () => setVolume(volume.valueAsNumber / 100, false);
  sound.onclick = mute;
  function syncRate() {
    speed.textContent = video.playbackRate === 1 ? '倍速' : rateLabel(video.playbackRate);
    for (const button of shadow.querySelectorAll('.rates button')) {
      button.setAttribute('aria-pressed', String(Number(button.value) === video.playbackRate));
    }
  }
  for (const button of shadow.querySelectorAll('.rates button')) {
    button.onclick = () => {
      video.playbackRate = Number(button.value);
      showMenu();
    };
  }
  const track = Array.from(video.textTracks).find(t => t.kind === 'subtitles' || t.kind === 'captions');
  captions.hidden = !track;
  if (track) {
    captions.setAttribute('aria-checked', String(track.mode === 'showing'));
    captions.onclick = () => {
      track.mode = track.mode === 'showing' ? 'disabled' : 'showing';
      captions.setAttribute('aria-checked', String(track.mode === 'showing'));
    };
  }
  loop.setAttribute('aria-checked', String(video.loop));
  loop.onclick = () => {
    video.loop = !video.loop;
    loop.setAttribute('aria-checked', String(video.loop));
  };
  mirror.onclick = () => mirror.setAttribute('aria-checked', String(video.classList.toggle('xfs-flipped')));
  get('.pip').hidden = !document.pictureInPictureEnabled || video.disablePictureInPicture || !video.requestPictureInPicture;
  get('.pip button').onclick = async () => {
    try {
      if (document.pictureInPictureElement === video) await document.exitPictureInPicture();else await video.requestPictureInPicture();
    } catch {
      showMessage('当前视频无法使用画中画');
    }
  };
  function onKey(event) {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    const origin = event.composedPath()[0];
    if (inline && !host.matches(':focus-within') && !(event.key.toLowerCase() === 'f' && host.matches(':hover'))) return;
    if (origin instanceof Element && origin.closest('input,textarea,select,[contenteditable=true]') && event.key !== 'Escape') return;
    if (origin instanceof HTMLButtonElement && (event.key === ' ' || event.key === 'Enter')) return;
    const key = event.key.toLowerCase();
    if (key === 'escape') dismiss();else if (key === 'f') toggle();else if (key === ' ') play();else if (key === 'm') mute();else if (key === 'arrowup' || key === 'arrowdown') setVolume(video.volume + (key === 'arrowup' ? .1 : -.1));else if (key === 'arrowleft' || key === 'arrowright') {
      if (!Number.isFinite(video.duration)) return;
      video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + (key === 'arrowleft' ? -5 : 5)));
      if (!inline && video.paused && video.currentTime < video.duration) play();
      wake();
    } else return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  if (!inline) host.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || !event.deltaY) return;
    event.preventDefault();
    event.stopPropagation();
    setVolume(video.volume - Math.sign(event.deltaY) * .015);
  }, {
    passive: false
  });
  for (const type of ['pause', 'play', 'ended']) video.addEventListener(type, syncPlay, {
    signal
  });
  for (const type of ['durationchange', 'timeupdate', 'progress', 'seeked']) video.addEventListener(type, syncTime, {
    signal
  });
  video.addEventListener('ratechange', syncRate, {
    signal
  });
  video.addEventListener('volumechange', syncVolume, {
    signal
  });
  window.addEventListener('keydown', onKey, {
    capture: true,
    signal
  });
  root.append(host);
  const bounds = new ResizeObserver(([entry]) => host.style.setProperty('--height', entry.contentRect.height + 'px'));
  bounds.observe(root);
  // 虚拟列表可能一次移除整条帖子。只观察当前节点链上直接子项的变化，
  // 无需遍历整条时间线；网页全屏被移除时浏览器不一定派发 toggle。
  const observer = new MutationObserver(() => {
    if (!host.isConnected || host.parentNode !== root || !root.contains(video) || !inline && document.fullscreenElement !== root && !(root.hasAttribute('popover') && root.matches(':popover-open'))) dismiss();
  });
  for (let node = video.parentNode; node; node = node.parentNode) {
    observer.observe(node, {
      childList: true
    });
  }
  syncPlay();
  syncTime();
  syncVolume();
  syncRate();
  if (!inline) picture.focus({
    preventScroll: true
  });
  wake();
  return () => {
    observer.disconnect();
    bounds.disconnect();
    lifetime.abort();
    window.clearTimeout(idleTimer);
    window.clearTimeout(feedbackTimer);
    host.remove();
    root.removeAttribute(marker);
    for (const node of path) node.removeAttribute('data-xfs-path');
    video.removeAttribute('data-xfs-media');
    video.classList.remove('xfs-flipped');
    if (hadControls) video.controls = true;
  };
}
;// ./src/scripts/x-video-fullscreen/feed-playback.ts





const DIALOG = '[role="dialog"],dialog';
const PLAY = '[data-testid="playButton"]';
const CANDIDATE = 'video,' + PLAY;
const CONTROL = 'button,[role="button"],[role="slider"],input[type="range"],' + PLAY;
const isHome = () => location.pathname === '/home' || location.pathname === '/';

// 优先用推文和媒体位置作键，避免虚拟列表重建后误播同一条，或复用节点时暂停另一条。
function mediaKey(element) {
  var _post$querySelector, _status$pathname$spli;
  const post = element.closest(player_dom_POST);
  const link = element.closest('a[href*="/status/"]');
  const status = link || (post === null || post === void 0 || (_post$querySelector = post.querySelector('time')) === null || _post$querySelector === void 0 ? void 0 : _post$querySelector.closest('a')) || (post === null || post === void 0 ? void 0 : post.querySelector('a[href*="/status/"]'));
  const [id, type, position] = (status === null || status === void 0 || (_status$pathname$spli = status.pathname.split('/status/')[1]) === null || _status$pathname$spli === void 0 ? void 0 : _status$pathname$spli.split('/')) || [];
  const slot = type === 'video' || type === 'photo' ? position : undefined;
  if (id && slot) return id + ':' + slot;
  const video = element instanceof HTMLVideoElement ? element : undefined;
  if (id && post) {
    // 播放按钮会随控制栏显隐，不能把它和同一播放器的 video 算作两条。
    const players = post.querySelectorAll(player_dom_PLAYER);
    const player = element.closest(player_dom_PLAYER);
    if (player) return id + ':slot:' + Array.from(players).indexOf(player);
    const entries = post.querySelectorAll(video ? 'video' : PLAY);
    return id + ':slot:' + Array.from(entries).indexOf(element);
  }
  return (video === null || video === void 0 ? void 0 : video.poster.split('?')[0]) || (video === null || video === void 0 ? void 0 : video.currentSrc) || (video === null || video === void 0 ? void 0 : video.src) || element;
}
function installFeedPlayback(fullscreen) {
  let current;
  let settingsFor;
  let settings;
  // 音量可沿用，手动开声或静音只覆盖当前视频，不改变齿轮中的首页偏好。
  let lastVolume = 0;
  let manualSound;
  let pinned = false;
  let manuallyPlaying;
  let justReturned;
  let requested;
  let mutedFallback = false;
  let retries = 0;
  let volumeSyncUntil = 0;
  let retryTimer = 0;
  let frame = 0;
  let path = location.pathname;
  const paused = new Set();
  const visible = new Set();
  const activated = new WeakSet();
  let clickedCover;
  let intent;
  function blocked() {
    return !isHome() || document.hidden || !!fullscreen() || !!document.getElementById('x-media-photo-viewer');
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(refresh);
  }
  function rememberPlayback(video, playing) {
    if (!isHome() || readGif(video)) return;
    const key = mediaKey(video);
    if (playing) {
      paused.delete(key);
      manuallyPlaying = video;
    } else {
      paused.add(key);
      if (manuallyPlaying === video) manuallyPlaying = undefined;
      if (paused.size > 400) paused.delete(paused.values().next().value);
    }
    if (!blocked()) {
      if (video !== current) select(video);
      pinned = true;
    }
    window.clearTimeout(retryTimer);
  }
  function rememberSound(video, on = !video.muted && video.volume > 0) {
    if (blocked() || video !== current || readGif(video)) return;
    manualSound = on;
    if (on) lastVolume = video.volume || .25;
    justReturned = undefined;
    mutedFallback = false;
    volumeSyncUntil = performance.now() + 500;
  }

  // 系统可能在首击已经执行后才识别出双击。和播放帧一起恢复首击之前的首页偏好。
  function snapshotClick(video) {
    if (!isHome()) return;
    const key = mediaKey(video);
    const wasPaused = paused.has(key);
    const sound = manualSound;
    const volume = lastVolume;
    const manual = manuallyPlaying;
    const muted = justReturned;
    const fallback = mutedFallback;
    return () => {
      var _intent;
      if (key !== mediaKey(video)) return;
      if (wasPaused) paused.add(key);else paused.delete(key);
      if (((_intent = intent) === null || _intent === void 0 ? void 0 : _intent.video) === video) intent = undefined;
      manualSound = sound;
      lastVolume = volume;
      manuallyPlaying = manual;
      justReturned = muted;
      mutedFallback = fallback;
    };
  }
  function userIntent(video) {
    var _intent2;
    if (((_intent2 = intent) === null || _intent2 === void 0 ? void 0 : _intent2.video) === video && performance.now() - intent.time < 1200) return intent;
  }

  // 只跟随明确的播放器操作，忽略 X 自动静音、滚出屏幕、换源和浏览器缓冲事件。
  function captureIntent(event) {
    if (!event.isTrusted || blocked() || !(event.target instanceof Element)) return;
    if (event.target.closest('[data-xfs-gear],[data-xfs-ui],' + DIALOG)) return;
    const control = event.target.closest(CONTROL);
    // 铺满画面的按钮也叫“播放”或“暂停”，由画面单击/双击逻辑处理。
    if (control !== null && control !== void 0 && control.matches(PICTURE_BUTTON) && !(event instanceof KeyboardEvent)) return;
    const root = feedPlayer(event.target);
    if (!root) return;
    const video = root.querySelector('video');
    if (!video) {
      if (event.type === 'click' && control !== null && control !== void 0 && control.matches(PLAY)) clickedCover = {
        player: root,
        key: mediaKey(control),
        time: performance.now()
      };
      return;
    }
    if (readGif(video)) return;
    const key = event instanceof KeyboardEvent ? event.key.toLowerCase() : '';
    const label = control ? [control.getAttribute('data-testid'), control.getAttribute('aria-label'), control.getAttribute('title'), control.textContent].join(' ').toLowerCase() : '';
    const matches = words => words.some(word => label.indexOf(word) !== -1);
    const volume = matches(['volume', 'mute', '音量', '静音', '靜音', '开声', '開聲']) || key === 'm' || (control === null || control === void 0 ? void 0 : control.matches('input[type=range],[role=slider]')) && !control.closest('[data-testid="scrubber"]');
    const playback = !volume && matches(['play', 'pause', '播放', '暂停', '暫停']) || key === ' ' || key === 'k';
    if (volume || playback) {
      if (video !== current) select(video);
      pinned = true;
      intent = {
        video,
        time: performance.now(),
        volume: !!volume,
        playback
      };
    }
  }

  // 关闭自动开播后，仍需把用户在封面上的一次点击交给随后挂载的播放器。
  function acceptCover(video) {
    if (!clickedCover || blocked()) return;
    const {
      player,
      key,
      time
    } = clickedCover;
    if (performance.now() - time > 15000) {
      clickedCover = undefined;
      return;
    }
    if (!player.contains(video) && key !== mediaKey(video)) return;
    clickedCover = undefined;
    rememberPlayback(video, true);
    rememberSound(video, true);
  }
  function applyVolume(video) {
    var _userIntent;
    if ((_userIntent = userIntent(video)) !== null && _userIntent !== void 0 && _userIntent.volume) return;
    const audible = video === current && video !== justReturned && !mutedFallback && (manualSound ?? (autoSoundEnabled() && allowed(video)));
    const level = audible ? lastVolume || video.volume || .25 : 0;
    if (level && Math.abs(video.volume - level) > .001) video.volume = level;
    if (video.muted !== !level) video.muted = !level;
  }
  function allowed(video) {
    return current === video && !blocked() && !paused.has(mediaKey(video)) && (manuallyPlaying === video || autoplayEnabled() && justReturned !== video);
  }
  function retry(video) {
    if (retries >= 2 || !allowed(video)) return;
    retries++;
    window.clearTimeout(retryTimer);
    retryTimer = window.setTimeout(() => attempt(video), 180);
  }
  function attempt(video) {
    if (!allowed(video) || video.ended || requested || !video.isConnected) return;
    if (!video.src && !video.srcObject && !video.querySelector('source[src]')) {
      var _feedPlayer;
      // X 有时先挂空 video 和封面，点击专门的播放键后才会提供媒体源。
      const button = (_feedPlayer = feedPlayer(video)) === null || _feedPlayer === void 0 ? void 0 : _feedPlayer.querySelector(PLAY);
      if (button) startCover(button);
      return;
    }
    applyVolume(video);
    if (!video.paused || video.error) return;
    video.playsInline = true;
    // 每次请求单独关联，旧请求迟到的回调不能清除新请求。
    const pending = requested = video.play();
    pending.catch(error => {
      if (requested !== pending || !allowed(video)) return;
      // 浏览器尚未允许有声自动播放时，这一条先静音播放，不清除用户的选择。
      if (error.name === 'NotAllowedError' && !video.muted) {
        mutedFallback = true;
        video.muted = true;
        requested = undefined;
        attempt(video);
      } else if (error.name === 'AbortError') retry(video);
    }).finally(() => {
      if (requested === pending) requested = undefined;
    });
  }
  function startCover(element) {
    var _feedPlayer2;
    if (!(element instanceof HTMLElement) || !element.matches('button,[role=button]') || element.closest('a,[hidden]') || activated.has(element) || element.matches(':disabled,[aria-disabled=true]')) return;
    // 只唤醒明确标注的播放键。每次挂载最多一次，不点击帖子、链接或 GIF 封面。
    const cover = (_feedPlayer2 = feedPlayer(element)) === null || _feedPlayer2 === void 0 ? void 0 : _feedPlayer2.querySelector('img[src*="tweet_video_thumb/"], [style*="tweet_video_thumb/"]');
    if (cover) return;
    activated.add(element);
    element.click();
  }
  function select(next, anchor = next) {
    var _settings, _intent3;
    if (anchor !== settingsFor || anchor && !((_settings = settings) !== null && _settings !== void 0 && _settings.attached())) {
      var _settings2;
      (_settings2 = settings) === null || _settings2 === void 0 || _settings2.dispose();
      settingsFor = anchor;
      settings = anchor ? mountFeedSettings(anchor) : undefined;
    }
    if (next === current) return;
    window.clearTimeout(retryTimer);
    const previous = current;
    // 先结束上一条的用户操作，再静音和暂停，防止把离屏静音记成新的音量选择。
    if (((_intent3 = intent) === null || _intent3 === void 0 ? void 0 : _intent3.video) === previous) intent = undefined;
    current = next;
    manualSound = undefined;
    pinned = false;
    volumeSyncUntil = performance.now() + 700;
    requested = undefined;
    mutedFallback = false;
    retries = 0;
    if (previous && previous !== document.pictureInPictureElement) {
      var _fullscreen;
      if (previous === manuallyPlaying) manuallyPlaying = undefined;
      if (previous === justReturned) justReturned = undefined;
      if (isHome() && !((_fullscreen = fullscreen()) !== null && _fullscreen !== void 0 && _fullscreen.contains(previous))) {
        if (!previous.muted) previous.muted = true;
        if (!previous.paused) previous.pause();
      }
    }
  }
  function refresh() {
    frame = 0;
    if (fullscreen()) return;
    if (blocked()) return select();
    let winner;
    let best = -Infinity;
    for (const element of visible) {
      const player = feedPlayer(element);
      if (!element.isConnected || !player || element.closest(DIALOG)) continue;
      if (element instanceof HTMLVideoElement) {
        if (readGif(element) || element === document.pictureInPictureElement) continue;
      } else if (!element.matches('button,[role=button]') || element.closest('a') || player.querySelector('video,img[src*="tweet_video_thumb/"],[style*="tweet_video_thumb/"]')) continue;
      const rect = (element instanceof HTMLVideoElement ? element : player).getBoundingClientRect();
      if (rect.width < 48 || rect.height < 44) continue;
      const height = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
      const width = Math.min(rect.right, innerWidth) - Math.max(rect.left, 0);
      const ratio = Math.min(height / Math.min(innerHeight, rect.height), width / Math.min(innerWidth, rect.width));
      if (ratio < (pinned && element === current ? .05 : .45)) continue;
      const distance = Math.abs((rect.top + rect.bottom - innerHeight) / 2) / innerHeight;
      // 同时看见两条时，先响应用户刚选择的那条，滚动后再按可见面积和中心位置选择。
      const score = ratio - distance + (element === current ? pinned ? 2 : .08 : 0);
      if (score > best) {
        best = score;
        winner = element;
      }
    }
    const arriving = winner !== current;
    select(winner instanceof HTMLVideoElement ? winner : undefined, winner);
    if (current) {
      var _userIntent2;
      acceptCover(current);
      if (allowed(current)) {
        // 播完后留在末帧。只有滚走再回来才重播，避免在原地变成单集循环。
        if (arriving && current.ended && Number.isFinite(current.duration)) current.currentTime = 0;
        attempt(current);
      } else if (!current.paused && !((_userIntent2 = userIntent(current)) !== null && _userIntent2 !== void 0 && _userIntent2.playback)) current.pause();
    } else if (winner && autoplayEnabled() && !paused.has(mediaKey(winner))) startCover(winner);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.target.isConnected) visible.add(entry.target);else visible.delete(entry.target);
    }
    schedule();
  }, {
    threshold: [0, .1, .3, .45, .6, .8, 1]
  });
  function scan(node, add) {
    if (!(node instanceof Element)) return;
    if (node.id === 'x-media-photo-viewer' || node.hasAttribute('data-tm-backdrop')) schedule();
    function visit(element) {
      if (add) {
        if (feedPlayer(element)) observer.observe(element);
      } else {
        visible.delete(element);
        observer.unobserve(element);
        if (element === settingsFor) schedule();
      }
    }
    visitMatches(node, CANDIDATE, visit);
  }
  const changes = new MutationObserver(records => {
    // React 也可能只重绘控制栏，保留原有 video。
    if (settings && !settings.attached()) schedule();
    if (location.pathname !== path) {
      path = location.pathname;
      schedule();
    }
    for (const record of records) {
      for (const node of record.removedNodes) scan(node, false);
      for (const node of record.addedNodes) scan(node, true);
    }
  });
  changes.observe(document, {
    childList: true,
    subtree: true
  });
  if (document.documentElement) scan(document.documentElement, true);
  for (const type of ['pointerdown', 'click', 'keydown', 'input', 'change']) window.addEventListener(type, captureIntent, true);
  window.addEventListener('scroll', () => {
    pinned = false;
    clickedCover = undefined;
    if (visible.size) schedule();
  }, {
    passive: true
  });
  for (const type of ['resize', 'popstate', 'pageshow']) window.addEventListener(type, schedule, {
    passive: true
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !fullscreen()) select();else schedule();
  });
  document.addEventListener('fullscreenchange', () => {
    const surface = document.fullscreenElement;
    const video = surface instanceof HTMLVideoElement ? surface : surface === null || surface === void 0 ? void 0 : surface.querySelector('video');
    if (video && feedPlayer(video)) entered(video);
    schedule();
  });
  onPreferenceChange('autoplay', schedule);
  onPreferenceChange('autosound', () => {
    var _intent4;
    if (blocked() || !current) return;
    manualSound = undefined;
    mutedFallback = false;
    if (current.paused || current.ended) return;
    // 直接调整当前首页视频，不调用 play()，不打断播放进度或改变暂停记录。
    if (((_intent4 = intent) === null || _intent4 === void 0 ? void 0 : _intent4.video) === current) intent.volume = false;
    justReturned = undefined;
    volumeSyncUntil = performance.now() + 500;
    applyVolume(current);
  });
  function onMedia(event) {
    var _fullscreen2;
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || !isHome() || !feedPlayer(video) || video.closest(DIALOG) || video === document.pictureInPictureElement || readGif(video)) return;
    if (event.type === 'emptied') {
      var _intent5;
      if (current === video) {
        manuallyPlaying = justReturned = undefined;
        manualSound = undefined;
        requested = undefined;
        mutedFallback = false;
        retries = 0;
      }
      if (((_intent5 = intent) === null || _intent5 === void 0 ? void 0 : _intent5.video) === video) intent = undefined;
      schedule();
      return;
    }
    if ((_fullscreen2 = fullscreen()) !== null && _fullscreen2 !== void 0 && _fullscreen2.contains(video)) return;
    if (event.type === 'play' || event.type === 'loadstart') acceptCover(video);
    const explicit = userIntent(video);
    if (event.type === 'volumechange') {
      if (video !== current) return;
      if (explicit !== null && explicit !== void 0 && explicit.volume) {
        rememberSound(video);
        explicit.volume = false;
        if (manualSound && video.paused) schedule();
      } else if (performance.now() < volumeSyncUntil && allowed(video)) applyVolume(video);
      return;
    }
    if (event.type === 'pause' || event.type === 'play') {
      if (explicit !== null && explicit !== void 0 && explicit.playback && !video.ended) {
        rememberPlayback(video, !video.paused);
        explicit.playback = false;
      }
      if (event.type === 'play') {
        if (video === current) volumeSyncUntil = performance.now() + 500;
        applyVolume(video);
        if (!allowed(video) && !video.paused) video.pause();
        schedule();
      } else if (video.paused && !video.ended) retry(video);
      return;
    }
    if (event.type === 'loadstart') applyVolume(video);
    if (current === video) schedule();
  }
  for (const type of ['loadstart', 'emptied', 'play', 'pause', 'volumechange', 'loadedmetadata', 'canplay', 'leavepictureinpicture']) document.addEventListener(type, onMedia, true);
  function entered(video) {
    if (!isHome() || readGif(video)) return;
    // 两个小视频并排时，放大其中一个必须先停掉另一条的声音。
    select(video);
    pinned = true;
    intent = undefined;
  }
  function returned(video) {
    if (!isHome()) return;
    justReturned = video;
    manuallyPlaying = video.paused ? undefined : video;
    schedule();
  }
  return {
    rememberPlayback,
    rememberSound,
    snapshotClick,
    entered,
    returned
  };
}
;// ./src/scripts/x-video-fullscreen/gallery-style.ts

const galleryStyle = `
  #x-media-photo-viewer {
    --control-gap: clamp(10px, 2vw, 20px);
    position: fixed; inset: 0; box-sizing: border-box; width: auto; height: auto;
    max-width: 100%; max-height: 100%; min-width: 0; min-height: 0;
    margin: 0; padding: 0; border: 0; contain: strict;
    overflow: hidden; overflow: clip; overscroll-behavior: contain; touch-action: none;
    background: transparent; color: white; font: 14px system-ui, sans-serif;
    user-select: none; cursor: zoom-out;
  }
  #x-media-photo-viewer::backdrop { background: transparent; }
  #x-media-photo-viewer .media-veil {
    position: absolute; inset: 0; background: rgba(0, 0, 0, .94); pointer-events: none;
  }
  #x-media-photo-viewer[data-pulling] :is(button, output) { opacity: 0; pointer-events: none; }
  #x-media-photo-viewer .media-stage, #x-media-photo-viewer .media-track, #x-media-photo-viewer .media-slide {
    position: absolute; inset: 0; pointer-events: none;
  }
  #x-media-photo-viewer .media-slide { right: auto; width: 100%; overflow: clip; }
  #x-media-photo-viewer .media-slide[hidden] { display: none; }
  #x-media-photo-viewer img, #x-media-photo-viewer video {
    position: absolute; top: 50%; left: 50%;
    max-width: calc(100% - 32px); max-height: calc(100% - 32px);
    width: auto; height: auto; min-width: 0; min-height: 0;
    object-fit: contain; touch-action: none; cursor: zoom-in; pointer-events: auto;
  }
  #x-media-photo-viewer button, #x-media-photo-viewer output {
    position: absolute; z-index: 1; color: white;
    background: rgba(20, 24, 30, .76); border: 1px solid #ffffff38;
    box-shadow: 0 2px 10px #0003; backdrop-filter: blur(10px);
  }
  #x-media-photo-viewer button {
    appearance: none; cursor: pointer; box-sizing: border-box;
    display: grid; place-items: center; justify-content: center; width: 44px; height: 44px;
    margin: 0; padding: 0; border-radius: 50%; line-height: 0;
  }
  #x-media-photo-viewer button svg {
    display: block; width: 24px; height: 24px; pointer-events: none;
    fill: none; stroke: currentColor; stroke-width: 2.25;
    stroke-linecap: round; stroke-linejoin: round;
  }
  #x-media-photo-viewer .close { top: var(--control-gap); right: var(--control-gap); }
  #x-media-photo-viewer .previous, #x-media-photo-viewer .next {
    top: 50%; transform: translateY(-50%);
  }
  #x-media-photo-viewer .previous { left: var(--control-gap); }
  #x-media-photo-viewer .next { right: var(--control-gap); }
  #x-media-photo-viewer button:hover { background: #343b45; border-color: #ffffff70; }
  #x-media-photo-viewer button:focus-visible {
    outline: 2px solid white; outline-offset: 2px; box-shadow: 0 0 0 5px #0009;
  }
  #x-media-photo-viewer button:active { background: #161b22; }
  @media (prefers-reduced-motion: no-preference) {
    #x-media-photo-viewer button, #x-media-photo-viewer output {
      transition: opacity ${base_motion.exit}ms ${base_motion.ease}, background-color .16s, border-color .16s;
    }
    #x-media-photo-viewer[data-closing] button,
    #x-media-photo-viewer[data-closing] output { opacity: 0; }
    #x-media-photo-viewer button svg { transition: transform .24s cubic-bezier(.2,1.5,.4,1); }
    #x-media-photo-viewer button:hover svg { transform: scale(1.06); }
    #x-media-photo-viewer button:active svg { transform: scale(.9); transition-duration: .11s; }
    #x-media-photo-viewer button::before {
      content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
      background: radial-gradient(32px at var(--spot-x, 50%) var(--spot-y, 50%), #ffffff23, transparent);
      opacity: 0; transition: opacity .18s;
    }
    #x-media-photo-viewer button:hover::before { opacity: 1; }
    #x-media-photo-viewer .media-stage[aria-busy=true]::after {
      animation: x-media-pulse 1s ease-in-out .25s infinite alternate;
    }
  }
  @keyframes x-media-pulse { from { opacity: .35; } to { opacity: .9; } }
  #x-media-photo-viewer .media-stage[aria-busy=true]::after {
    content: '•••'; position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    color: white; text-shadow: 0 1px 5px #000; letter-spacing: 4px; opacity: 0;
  }
  @media (prefers-reduced-motion: reduce) {
    #x-media-photo-viewer .media-stage[aria-busy=true]::after { opacity: .7; }
  }
  #x-media-photo-viewer output {
    border-radius: 24px; font-variant-numeric: tabular-nums;
    bottom: 16px; left: 50%; transform: translateX(-50%); padding: 6px 14px; cursor: default;
  }
  #x-media-photo-viewer number-flow { display: inline-block; vertical-align: middle; text-align: right; }
`;
;// ./src/scripts/x-video-fullscreen/media-history.ts
// 同一时刻只有一个查看器。仅在内存里保存最近一次打开的媒体，历史记录里不存图片或视频地址。
const KEY = '__xMediaViewer';

// 全屏时原播放器可能脱离文档流，浏览器会把滚动位置限制到临时变短的页面底部。
// 按原媒体在视口中的位置校正，也能兼容查看期间上方帖子发生高度变化。
function rememberPosition(anchor) {
  const url = location.href;
  const top = anchor.getBoundingClientRect().top;
  const x = window.scrollX;
  const y = window.scrollY;
  return () => {
    if (location.href !== url || document.fullscreenElement || document.querySelector('#x-media-photo-viewer,[data-xfs-screen]')) return;
    const delta = anchor.isConnected && anchor.getClientRects().length ? anchor.getBoundingClientRect().top - top : y - window.scrollY;
    if (Math.abs(delta) >= 1 || window.scrollX !== x) window.scrollTo({
      left: x,
      top: window.scrollY + delta,
      behavior: 'instant'
    });
  };
}
let serial = 0;
let entry;
function trackMedia(open, close) {
  const id = Date.now() + '-' + ++serial;
  const url = location.href;
  try {
    // 不改变地址，也保留 X 路由自己的 key 和 state。
    history.pushState({
      ...history.state,
      [KEY]: id
    }, '');
    entry = {
      id,
      url,
      open,
      close,
      status: 'open'
    };
  } catch {
    // 浏览器禁用 History API 时仍可正常查看和手动关闭。
  }
  return () => {
    var _entry, _history$state;
    if (((_entry = entry) === null || _entry === void 0 ? void 0 : _entry.id) !== id || entry.status !== 'open') return;
    if (location.href !== url || ((_history$state = history.state) === null || _history$state === void 0 ? void 0 : _history$state[KEY]) !== id) {
      entry = undefined;
      return;
    }
    entry.status = 'closing';
    history.back();
  };
}
window.addEventListener('popstate', event => {
  var _event$state;
  if (!entry) return;
  if (location.href !== entry.url) {
    const previous = entry;
    entry = undefined;
    if (previous.status === 'open') previous.close();
    return;
  }

  // 只消费查看器自己的进退，避免 X 收到同地址的路由事件后重新加载时间线。
  if (((_event$state = event.state) === null || _event$state === void 0 ? void 0 : _event$state[KEY]) === entry.id) {
    event.stopImmediatePropagation();
    if (entry.status === 'closed') {
      entry.status = 'open';
      entry.open();
    }
  } else if (entry.status !== 'closed') {
    event.stopImmediatePropagation();
    const shouldClose = entry.status === 'open';
    entry.status = 'closed';
    if (shouldClose) entry.close();
  }
}, true);
;// ./src/scripts/x-video-fullscreen/gallery-gestures.ts
function pinchPosition(a, b) {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y))
  };
}

// 鼠标、触笔和触屏共用一套方向锁。只锁图片查看器内部的手势，不接管时间线滚动。
function galleryGestures(dialog, actions) {
  const points = new Map();
  let start, previous;
  let base;
  let pinch;
  let direction;
  let lastTap;
  let width = 0,
    height = 0,
    previousTime = 0;
  let speedX = 0,
    speedY = 0;
  let moved = false;
  let frame = 0;
  let touchZoomTime = -Infinity;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    direction = undefined;
    pinch = undefined;
    points.clear();
  }
  function draw() {
    frame = 0;
    const [a, b] = points.values();
    if (!a || !direction) return;
    if (pinch && b) {
      const now = pinchPosition(a, b);
      const scale = Math.max(1, Math.min(8, base.scale * now.distance / pinch.distance));
      const ratio = scale / base.scale;
      actions.pan(scale, now.x - width / 2 - (pinch.x - width / 2 - base.x) * ratio, now.y - height / 2 - (pinch.y - height / 2 - base.y) * ratio);
      return;
    }
    const dx = a.x - start.x,
      dy = a.y - start.y;
    if (direction === 'page') actions.swipe(dx);else if (direction === 'dismiss') actions.pull(dx, dy);else actions.pan(base.scale, base.x + dx, base.y + dy);
  }
  dialog.onpointerdown = event => {
    if (!points.size) moved = false;
    const target = event.target;
    if (event.button !== 0 || !(target instanceof HTMLElement) || target.closest('button,output') || points.size >= 2 || !actions.ready()) return;
    const point = {
      x: event.clientX,
      y: event.clientY
    };
    target.setPointerCapture(event.pointerId);
    points.set(event.pointerId, point);
    if (points.size === 1) {
      width = dialog.clientWidth;
      height = dialog.clientHeight;
      start = previous = point;
      previousTime = event.timeStamp;
      speedX = speedY = 0;
      return;
    }
    if (direction) actions.release(direction, false);
    moved = true;
    lastTap = undefined;
    direction = 'pan';
    base = actions.start();
    const [a, b] = points.values();
    pinch = pinchPosition(a, b);
  };
  dialog.onpointermove = event => {
    if (!points.has(event.pointerId)) return;
    const point = {
      x: event.clientX,
      y: event.clientY
    };
    points.set(event.pointerId, point);
    if (!direction) {
      const dx = Math.abs(point.x - start.x),
        dy = Math.abs(point.y - start.y);
      if (Math.hypot(dx, dy) < (event.pointerType === 'mouse' ? 4 : 9)) return;
      moved = true;
      lastTap = undefined;
      base = actions.start();
      direction = base.scale > 1 ? 'pan' : dx > dy * 1.25 ? 'page' : 'dismiss';
    }
    const elapsed = Math.max(8, event.timeStamp - previousTime);
    speedX = (point.x - previous.x) / elapsed;
    speedY = (point.y - previous.y) / elapsed;
    previous = point;
    previousTime = event.timeStamp;
    if (!frame) frame = requestAnimationFrame(draw);
  };
  function finish(event) {
    const point = points.get(event.pointerId);
    if (!point) return;
    const cancelled = event.type !== 'pointerup';
    cancelAnimationFrame(frame);
    frame = 0;
    if (direction && !cancelled) draw();
    points.delete(event.pointerId);
    if (pinch && points.size && !cancelled) {
      // 抬起一指后，剩下的手指只平移，不会突然翻页或关闭。
      pinch = undefined;
      start = points.values().next().value;
      base = actions.start();
      return;
    }
    const mode = direction;
    reset();
    if (mode) {
      const dx = point.x - start.x,
        dy = point.y - start.y;
      const recent = event.timeStamp - previousTime < 100;
      const flick = (distance, velocity) => recent && Math.abs(distance) > 32 && velocity * Math.sign(distance) > .55;
      const page = Math.abs(dx) >= Math.min(width * .22, 160) || flick(dx, speedX);
      const edge = (dy < 0 ? point.y : height - point.y) < height * .1 || Math.abs(dx) > 42 && (dx < 0 ? point.x : width - point.x) < 24;
      const dismiss = Math.hypot(dx, dy) >= Math.min(height * .28, 260) || edge && Math.abs(dy) > 48 || Math.abs(dy) > Math.min(height * .15, 130) && flick(dy, speedY);
      actions.release(mode, !cancelled && (mode === 'page' ? page : mode === 'dismiss' && dismiss));
    } else if (!cancelled && event.pointerType === 'touch' && event.target !== dialog) {
      if (lastTap && event.timeStamp - lastTap.time < 330 && Math.hypot(point.x - lastTap.x, point.y - lastTap.y) < 32) {
        lastTap = undefined;
        touchZoomTime = event.timeStamp;
        actions.zoom();
      } else lastTap = {
        ...point,
        time: event.timeStamp
      };
    }
  }

  // 部分触屏浏览器会把一次快速拖动当作页面惯性滚动，吞掉回到时间线后的首次点按。
  // 只在对话框接管手势时阻止这一默认行为，普通点按仍由浏览器派发 click。
  dialog.addEventListener('touchmove', event => {
    if (points.size && event.cancelable) event.preventDefault();
  }, {
    passive: false
  });
  dialog.onpointerup = dialog.onpointercancel = dialog.onlostpointercapture = finish;
  dialog.ondblclick = event => {
    event.stopPropagation();
    if (moved || event.target === dialog || !(event.target instanceof Element) || !event.target.matches('img,video') || event.button !== 0 || !actions.ready() || event.timeStamp - touchZoomTime < 400) return;
    event.preventDefault();
    actions.zoom();
  };
  return {
    moved: () => moved,
    cancel: () => {
      const mode = direction;
      reset();
      lastTap = undefined;
      if (mode) actions.release(mode, false);
    }
  };
}
;// ./src/scripts/x-video-fullscreen/photo-preload.ts
// 缓存仅属于本次查看。新选中的图片总是第一位，等距时先加载序号小的。
function createPhotoQueue(items, ready) {
  const loaded = new Map();
  const failed = new Set();
  let queue = [];
  let active;
  let current = -1;
  function cancel() {
    if (!active) return;
    const {
      image
    } = active;
    active = undefined;
    image.onload = image.onerror = null;
    image.removeAttribute('src');
  }
  function pump() {
    if (active || !queue.length) return;
    const index = queue.shift();
    const image = new Image();
    active = {
      index,
      image
    };
    image.decoding = 'async';
    image.fetchPriority = index === current ? 'high' : 'low';
    image.onload = image.onerror = () => {
      var _active;
      if (((_active = active) === null || _active === void 0 ? void 0 : _active.image) !== image) return;
      image.onload = image.onerror = null;
      active = undefined;
      if (image.naturalWidth) {
        loaded.set(index, image);
        ready(index, image.src);
      } else failed.add(index);
      pump();
    };
    image.src = items[index].original;
  }
  function select(index, distance = Infinity) {
    current = index;
    // 之前后台下载失败的原图，主动翻到它时再尝试一次。
    failed.delete(index);
    queue = items.map((_, i) => i).filter(i => Math.abs(i - index) <= distance && !items[i].animated && !loaded.has(i) && !failed.has(i)).sort((a, b) => Math.abs(a - index) - Math.abs(b - index) || a - b);
    if (active && active.index === queue[0]) {
      queue.shift();
      active.image.fetchPriority = active.index === index ? 'high' : 'low';
    } else cancel();
    pump();
  }
  function stop() {
    cancel();
    queue = [];
    loaded.clear();
    failed.clear();
  }
  return {
    select,
    stop,
    get: index => {
      var _loaded$get;
      return (_loaded$get = loaded.get(index)) === null || _loaded$get === void 0 ? void 0 : _loaded$get.src;
    }
  };
}
;// ./node_modules/esm-env/true.js
/* harmony default export */ const esm_env_true = (true);

;// ./node_modules/number-flow/dist/ssr-DvIINv8w.mjs

const h = String.raw, ssr_DvIINv8w_m = String.raw, v = esm_env_true && (() => {
  try {
    document.createElement("div").animate({ opacity: 0 }, { easing: "linear(0, 1)" });
  } catch {
    return !1;
  }
  return !0;
})(), k = esm_env_true && typeof CSS < "u" && CSS.supports && CSS.supports("line-height", "mod(1,1)"), S = esm_env_true && typeof matchMedia < "u" ? matchMedia("(prefers-reduced-motion: reduce)") : null, d = "--_number-flow-d-opacity", g = "--_number-flow-d-width", c = "--_number-flow-dx", u = "--_number-flow-d", _ = (() => {
  try {
    return CSS.registerProperty({
      name: d,
      syntax: "<number>",
      inherits: !1,
      initialValue: "0"
    }), CSS.registerProperty({
      name: c,
      syntax: "<length>",
      inherits: !0,
      initialValue: "0px"
    }), CSS.registerProperty({
      name: g,
      syntax: "<number>",
      inherits: !1,
      initialValue: "0"
    }), CSS.registerProperty({
      name: u,
      syntax: "<number>",
      inherits: !0,
      initialValue: "0"
    }), !0;
  } catch {
    return !1;
  }
})(), s = "round(nearest, calc(var(--number-flow-mask-height, 0.25em) / 2), 1px)", t = `calc(${s} * 2)`, p = "var(--number-flow-mask-width, 0.5em)", n = `calc(${p} / var(--scale-x))`, ssr_DvIINv8w_r = "#000 0, transparent 71%", x = ssr_DvIINv8w_m`:host{display:inline-block;direction:ltr;white-space:nowrap;isolation:isolate;line-height:1}.number,.number__inner{display:inline-block;transform-origin:left top}:host([data-will-change]) :is(.number,.number__inner,.section,.digit,.digit__num,.symbol){will-change:transform}.number{--scale-x:calc(1 + var(${g}) / var(--width));transform:translateX(var(${c})) scaleX(var(--scale-x));margin:0 calc(-1 * ${p});position:relative;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 ${n},#000 calc(100% - ${n}),transparent ),linear-gradient(to bottom,transparent 0,#000 ${t},#000 calc(100% - ${t}),transparent 100% ),radial-gradient(at bottom right,${ssr_DvIINv8w_r}),radial-gradient(at bottom left,${ssr_DvIINv8w_r}),radial-gradient(at top left,${ssr_DvIINv8w_r}),radial-gradient(at top right,${ssr_DvIINv8w_r});-webkit-mask-size:100% calc(100% - ${t} * 2),calc(100% - ${n} * 2) 100%,${n} ${t},${n} ${t},${n} ${t},${n} ${t};-webkit-mask-position:center,center,top left,top right,bottom right,bottom left;-webkit-mask-repeat:no-repeat}.number__inner{padding:${s} ${p};transform:scaleX(calc(1 / var(--scale-x))) translateX(calc(-1 * var(${c})))}:host > :not(.number){z-index:5}.section,.symbol{display:inline-block;position:relative;isolation:isolate}.section::after{content:'\200b';display:inline-block}.section--justify-left{transform-origin:center left}.section--justify-right{transform-origin:center right}.section > [inert],.symbol > [inert]{margin:0 !important;position:absolute !important;z-index:-1}.digit{display:inline-block;position:relative;--c:var(--current) + var(${u})}.digit__num,.number .section::after{padding:${s} 0}.digit__num{display:inline-block;--offset-raw:mod(var(--length) + var(--n) - mod(var(--c),var(--length)),var(--length));--offset:calc( var(--offset-raw) - var(--length) * round(down,var(--offset-raw) / (var(--length) / 2),1) );--y:clamp(-100%,var(--offset) * 100%,100%);transform:translateY(var(--y))}.digit__num[inert]{position:absolute;top:0;left:50%;transform:translateX(-50%) translateY(var(--y))}.digit:not(.is-spinning) .digit__num[inert]{display:none}.symbol__value{display:inline-block;mix-blend-mode:plus-lighter;white-space:pre}.section--justify-left .symbol > [inert]{left:0}.section--justify-right .symbol > [inert]{right:0}.animate-presence{opacity:calc(1 + var(${d}))}`, M = esm_env_true && typeof HTMLElement < "u" ? HTMLElement : class {
}, y = ssr_DvIINv8w_m`:host{display:inline-block;direction:ltr;white-space:nowrap;line-height:1}span{display:inline-block}:host([data-will-change]) span{will-change:transform}.number,.digit{padding:${s} 0}.symbol{white-space:pre}`, b = (e) => `<span class="${e.type === "integer" || e.type === "fraction" ? "digit" : "symbol"}" part="${e.type === "integer" || e.type === "fraction" ? `digit ${e.type}-digit` : `symbol ${e.type}`}">${e.value}</span>`, i = (e, a) => `<span part="${a}">${e.reduce((l, f) => l + b(f), "")}</span>`, $ = (e = "") => ssr_DvIINv8w_m`:where(number-flow${e}){line-height:1}number-flow${e} > span{font-kerning:none;display:inline-block;padding:${t} 0}`, V = (e, { nonce: a, elementSuffix: l } = {}) => (
  // shadowroot="open" non-standard attribute for old Chrome:
  h`<template shadowroot="open" shadowrootmode="open"
			><style${a ? ` nonce="${a}"` : ""}>${y}</style
			><span role="img" aria-label="${e.valueAsString}"
				>${i(e.pre, "left")}<span part="number" class="number"
					>${i(e.integer, "integer")}${i(e.fraction, "fraction")}</span
				>${i(e.post, "right")}</span
			></template
		><style${a ? ` nonce="${a}"` : ""}>${$(l)}</style
		><span>${e.valueAsString}</span>`
);


;// ./node_modules/number-flow/dist/plugins.mjs
const f = (e, n) => e == null ? n : n == null ? e : Math.max(e, n), plugins_i = /* @__PURE__ */ new WeakMap(), l = {
  onUpdate(e, n, o) {
    if (plugins_i.set(o, void 0), !o.computedTrend)
      return;
    const s = n.integer.concat(n.fraction).filter((t) => t.type === "integer" || t.type === "fraction"), r = e.integer.concat(e.fraction).filter((t) => t.type === "integer" || t.type === "fraction"), u = s.find((t) => !r.find((c) => c.pos === t.pos && c.value === t.value)), a = r.find((t) => !s.find((c) => t.pos === c.pos && t.value === c.value));
    plugins_i.set(o, f(u == null ? void 0 : u.pos, a == null ? void 0 : a.pos));
  },
  getDelta(e, n, o) {
    const s = e - n, r = plugins_i.get(o.flow);
    if (!s && r != null && r >= o.pos)
      return o.length * o.flow.computedTrend;
  }
};


;// ./node_modules/number-flow/dist/lite.mjs




const lite_f = (n, t, e) => {
  const i = document.createElement(n), [s, o] = Array.isArray(t) ? [void 0, t] : [t, e];
  return s && Object.assign(i, s), o == null || o.forEach((a) => i.appendChild(a)), i;
}, D = (n, t) => {
  var e;
  return t === "left" ? n.offsetLeft : (((e = n.offsetParent instanceof HTMLElement ? n.offsetParent : null) == null ? void 0 : e.offsetWidth) ?? 0) - n.offsetWidth - n.offsetLeft;
}, W = (n) => n.offsetWidth > 0 && n.offsetHeight > 0, X = (n, t) => {
  esm_env_true && typeof HTMLElement < "u" && typeof customElements < "u" && !customElements.get(n) && customElements.define(n, t);
};
function lite_k(n, t, { reverse: e = !1 } = {}) {
  const i = n.length;
  for (let s = e ? i - 1 : 0; e ? s >= 0 : s < i; e ? s-- : s++)
    t(n[s], s);
}
function z(n, t, e, i) {
  const s = t.formatToParts(n);
  e && s.unshift({ type: "prefix", value: e }), i && s.push({ type: "suffix", value: i });
  const o = [], a = [], r = [], d = [], c = {}, p = (l) => `${l}:${c[l] = (c[l] ?? -1) + 1}`;
  let u = "", m = !1, g = !1;
  for (const l of s) {
    u += l.value;
    const h = l.type === "minusSign" || l.type === "plusSign" ? "sign" : l.type;
    h === "integer" ? (m = !0, a.push(...l.value.split("").map((_) => ({ type: h, value: parseInt(_) })))) : h === "group" ? a.push({ type: h, value: l.value }) : h === "decimal" ? (g = !0, r.push({ type: h, value: l.value, key: p(h) })) : h === "fraction" ? r.push(...l.value.split("").map((_) => ({
      type: h,
      value: parseInt(_),
      key: p(h),
      pos: -1 - c[h]
    }))) : (m || g ? d : o).push({
      type: h,
      value: l.value,
      key: p(h)
    });
  }
  const v = [];
  for (let l = a.length - 1; l >= 0; l--) {
    const h = a[l];
    v.unshift(h.type === "integer" ? {
      ...h,
      key: p(h.type),
      pos: c[h.type]
    } : {
      ...h,
      key: p(h.type)
    });
  }
  return {
    pre: o,
    integer: v,
    fraction: r,
    post: d,
    valueAsString: u,
    value: typeof n == "string" ? parseFloat(n) : n
  };
}
const E = k && v && _;
class B extends M {
  constructor() {
    super(), this.created = !1, this.batched = !1, this._preUpdated = !1;
    const { animated: t, ...e } = this.constructor.defaultProps;
    this._animated = this.computedAnimated = t, Object.assign(this, e);
  }
  get animated() {
    return this._animated;
  }
  set animated(t) {
    var e;
    this.animated !== t && (this._animated = t, (e = this.shadowRoot) == null || e.getAnimations().forEach((i) => i.finish()));
  }
  /**
   * @internal
   */
  set data(t) {
    var r, d;
    if (t == null || t === this._data)
      return;
    const { pre: e, integer: i, fraction: s, post: o, value: a } = t;
    if (this.created) {
      const c = this._data;
      this._data = t, this.computedTrend = typeof this.trend == "function" ? this.trend(c.value, a) : this.trend, this.computedAnimated = E && this._animated && (!this.respectMotionPreference || !((r = S) != null && r.matches)) && // https://github.com/barvian/number-flow/issues/9
      W(this) && // https://github.com/barvian/number-flow/issues/165
      this.ownerDocument.visibilityState === "visible", (d = this.plugins) == null || d.forEach((p) => {
        var u;
        return (u = p.onUpdate) == null ? void 0 : u.call(p, t, c, this);
      }), this.batched || this.willUpdate(), this._pre.update(e), this._num.update({ integer: i, fraction: s }), this._post.update(o), this.batched || this.didUpdate();
    } else {
      this._data = t, this.attachShadow({ mode: "open" });
      try {
        this._internals ?? (this._internals = this.attachInternals()), this._internals.role = "img";
      } catch {
      }
      const c = document.createElement("style");
      this.nonce && (c.nonce = this.nonce), c.textContent = x, this.shadowRoot.appendChild(c), this._pre = new U(this, e, {
        justify: "right",
        part: "left"
      }), this.shadowRoot.appendChild(this._pre.el), this._num = new F(this, i, s), this.shadowRoot.appendChild(this._num.el), this._post = new U(this, o, {
        justify: "left",
        part: "right"
      }), this.shadowRoot.appendChild(this._post.el), this.created = !0;
    }
    try {
      this._internals.ariaLabel = t.valueAsString;
    } catch {
    }
  }
  /**
   * @internal
   */
  willUpdate() {
    var t;
    this._preUpdated = E && this._animated && (!this.respectMotionPreference || !((t = S) != null && t.matches)) && this.ownerDocument.visibilityState === "visible", this._preUpdated && (this._pre.willUpdate(), this._num.willUpdate(), this._post.willUpdate());
  }
  /**
   * @internal
   */
  didUpdate() {
    if (!this.computedAnimated || !this._preUpdated)
      return;
    this._abortAnimationsFinish ? this._abortAnimationsFinish.abort() : this.dispatchEvent(new Event("animationsstart")), this._pre.didUpdate(), this._num.didUpdate(), this._post.didUpdate();
    const t = new AbortController();
    Promise.all(this.shadowRoot.getAnimations().map((e) => e.finished)).then(() => {
      t.signal.aborted || (this.dispatchEvent(new Event("animationsfinish")), this._abortAnimationsFinish = void 0);
    }), this._abortAnimationsFinish = t;
  }
}
B.defaultProps = {
  transformTiming: {
    duration: 900,
    // Make sure to keep this minified:
    easing: "linear(0,.005,.019,.039,.066,.096,.129,.165,.202,.24,.278,.316,.354,.39,.426,.461,.494,.526,.557,.586,.614,.64,.665,.689,.711,.731,.751,.769,.786,.802,.817,.831,.844,.856,.867,.877,.887,.896,.904,.912,.919,.925,.931,.937,.942,.947,.951,.955,.959,.962,.965,.968,.971,.973,.976,.978,.98,.981,.983,.984,.986,.987,.988,.989,.99,.991,.992,.992,.993,.994,.994,.995,.995,.996,.996,.9963,.9967,.9969,.9972,.9975,.9977,.9979,.9981,.9982,.9984,.9985,.9987,.9988,.9989,1)"
  },
  spinTiming: void 0,
  opacityTiming: { duration: 450, easing: "ease-out" },
  animated: !0,
  trend: (n, t) => Math.sign(t - n),
  respectMotionPreference: !0,
  plugins: void 0,
  digits: void 0
};
class F {
  constructor(t, e, i, { className: s, ...o } = {}) {
    this.flow = t, this._integer = new A(t, e, {
      justify: "right",
      part: "integer"
    }), this._fraction = new A(t, i, {
      justify: "left",
      part: "fraction"
    }), this._inner = lite_f("span", {
      className: "number__inner"
    }, [this._integer.el, this._fraction.el]), this.el = lite_f("span", {
      ...o,
      part: "number",
      className: `number ${s ?? ""}`
    }, [this._inner]);
  }
  willUpdate() {
    this._prevWidth = this.el.offsetWidth, this._prevLeft = this.el.getBoundingClientRect().left, this._integer.willUpdate(), this._fraction.willUpdate();
  }
  update({ integer: t, fraction: e }) {
    this._integer.update(t), this._fraction.update(e);
  }
  didUpdate() {
    const t = this.el.getBoundingClientRect();
    this._integer.didUpdate(), this._fraction.didUpdate();
    const e = this._prevLeft - t.left, i = this.el.offsetWidth, s = this._prevWidth - i;
    this.el.style.setProperty("--width", String(i)), this.el.animate({
      [c]: [`${e}px`, "0px"],
      [g]: [s, 0]
    }, {
      ...this.flow.transformTiming,
      composite: "accumulate"
    });
  }
}
class R {
  constructor(t, e, { justify: i, className: s, ...o }, a) {
    this.flow = t, this.children = /* @__PURE__ */ new Map(), this.onCharRemove = (d) => () => {
      this.children.delete(d);
    }, this.justify = i;
    const r = e.map((d) => this.addChar(d).el);
    this.el = lite_f("span", {
      ...o,
      className: `section section--justify-${i} ${s ?? ""}`
    }, a ? a(r) : r);
  }
  addChar(t, { startDigitsAtZero: e = !1, ...i } = {}) {
    const s = t.type === "integer" || t.type === "fraction" ? new C(this, t.type, e ? 0 : t.value, t.pos, {
      ...i,
      onRemove: this.onCharRemove(t.key)
    }) : new I(this, t.type, t.value, {
      ...i,
      onRemove: this.onCharRemove(t.key)
    });
    return this.children.set(t.key, s), s;
  }
  unpop(t) {
    t.el.removeAttribute("inert"), t.el.style.top = "", t.el.style[this.justify] = "";
  }
  pop(t) {
    t.forEach((e) => {
      e.el.style.top = `${e.el.offsetTop}px`, e.el.style[this.justify] = `${D(e.el, this.justify)}px`;
    }), t.forEach((e) => {
      e.el.setAttribute("inert", ""), e.present = !1;
    });
  }
  addNewAndUpdateExisting(t) {
    const e = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), s = this.justify === "left", o = s ? "prepend" : "append";
    if (lite_k(t, (a) => {
      let r;
      this.children.has(a.key) ? (r = this.children.get(a.key), i.set(a, r), this.unpop(r), r.present = !0) : (r = this.addChar(a, { startDigitsAtZero: !0, animateIn: !0 }), e.set(a, r)), this.el[o](r.el);
    }, { reverse: s }), this.flow.computedAnimated) {
      const a = this.el.getBoundingClientRect();
      e.forEach((r) => {
        r.willUpdate(a);
      });
    }
    e.forEach((a, r) => {
      a.update(r.value);
    }), i.forEach((a, r) => {
      a.update(r.value);
    });
  }
  willUpdate() {
    const t = this.el.getBoundingClientRect();
    this._prevOffset = t[this.justify], this.children.forEach((e) => e.willUpdate(t));
  }
  didUpdate() {
    const t = this.el.getBoundingClientRect();
    this.children.forEach((s) => s.didUpdate(t));
    const e = t[this.justify], i = this._prevOffset - e;
    i && this.children.size && this.el.animate({
      transform: [`translateX(${i}px)`, "none"]
    }, {
      ...this.flow.transformTiming,
      composite: "accumulate"
    });
  }
}
class A extends R {
  update(t) {
    const e = /* @__PURE__ */ new Map();
    this.children.forEach((i, s) => {
      t.find((o) => o.key === s) || e.set(s, i), this.unpop(i);
    }), this.addNewAndUpdateExisting(t), e.forEach((i) => {
      i instanceof C && i.update(0);
    }), this.pop(e);
  }
}
class U extends R {
  update(t) {
    const e = /* @__PURE__ */ new Map();
    this.children.forEach((i, s) => {
      t.find((o) => o.key === s) || e.set(s, i);
    }), this.pop(e), this.addNewAndUpdateExisting(t);
  }
}
class lite_y {
  constructor(t, e, { onRemove: i, animateIn: s = !1 } = {}) {
    this.flow = t, this.el = e, this._present = !0, this._remove = () => {
      var o;
      this.el.remove(), (o = this._onRemove) == null || o.call(this);
    }, this.el.classList.add("animate-presence"), this.flow.computedAnimated && s && this.el.animate({
      [d]: [-0.9999, 0]
    }, {
      ...this.flow.opacityTiming,
      composite: "accumulate"
    }), this._onRemove = i;
  }
  get present() {
    return this._present;
  }
  set present(t) {
    if (this._present !== t) {
      if (this._present = t, t ? this.el.removeAttribute("inert") : this.el.setAttribute("inert", ""), !this.flow.computedAnimated) {
        t || this._remove();
        return;
      }
      this.el.style.setProperty("--_number-flow-d-opacity", t ? "0" : "-.999"), this.el.animate({
        [d]: t ? [-0.9999, 0] : [0.999, 0]
      }, {
        ...this.flow.opacityTiming,
        composite: "accumulate"
      }), t ? this.flow.removeEventListener("animationsfinish", this._remove) : this.flow.addEventListener("animationsfinish", this._remove, {
        once: !0
      });
    }
  }
}
class lite_x extends lite_y {
  constructor(t, e, i, s) {
    super(t.flow, i, s), this.section = t, this.value = e, this.el = i;
  }
}
class C extends lite_x {
  constructor(t, e, i, s, o) {
    var c, p;
    const a = (((p = (c = t.flow.digits) == null ? void 0 : c[s]) == null ? void 0 : p.max) ?? 9) + 1, r = Array.from({ length: a }).map((u, m) => {
      const g = lite_f("span", { className: "digit__num" }, [
        document.createTextNode(String(m))
      ]);
      return m !== i && g.setAttribute("inert", ""), g.style.setProperty("--n", String(m)), g;
    }), d = lite_f("span", {
      part: `digit ${e}-digit`,
      className: "digit"
    }, r);
    d.style.setProperty("--current", String(i)), d.style.setProperty("--length", String(a)), super(t, i, d, o), this.pos = s, this._onAnimationsFinish = () => {
      this.el.classList.remove("is-spinning");
    }, this._numbers = r, this.length = a;
  }
  willUpdate(t) {
    const e = this.el.getBoundingClientRect();
    this._prevValue = this.value;
    const i = e[this.section.justify] - t[this.section.justify], s = e.width / 2;
    this._prevCenter = this.section.justify === "left" ? i + s : i - s;
  }
  update(t) {
    this.el.style.setProperty("--current", String(t)), this._numbers.forEach((e, i) => i === t ? e.removeAttribute("inert") : e.setAttribute("inert", "")), this.value = t;
  }
  didUpdate(t) {
    const e = this.el.getBoundingClientRect(), i = e[this.section.justify] - t[this.section.justify], s = e.width / 2, o = this.section.justify === "left" ? i + s : i - s, a = this._prevCenter - o;
    a && this.el.animate({
      transform: [`translateX(${a}px)`, "none"]
    }, {
      ...this.flow.transformTiming,
      composite: "accumulate"
    });
    const r = this.getDelta();
    r && (this.el.classList.add("is-spinning"), this.el.animate({
      [u]: [-r, 0]
    }, {
      ...this.flow.spinTiming ?? this.flow.transformTiming,
      composite: "accumulate"
    }), this.flow.addEventListener("animationsfinish", this._onAnimationsFinish, { once: !0 }));
  }
  getDelta() {
    var i;
    if (this.flow.plugins)
      for (const s of this.flow.plugins) {
        const o = (i = s.getDelta) == null ? void 0 : i.call(s, this.value, this._prevValue, this);
        if (o != null)
          return o;
      }
    const t = this.value - this._prevValue, e = this.flow.computedTrend || Math.sign(t);
    return e < 0 && this.value > this._prevValue ? this.value - this.length - this._prevValue : e > 0 && this.value < this._prevValue ? this.length - this._prevValue + this.value : t;
  }
}
class I extends lite_x {
  constructor(t, e, i, s) {
    const o = lite_f("span", {
      className: "symbol__value",
      textContent: i
    });
    super(t, i, lite_f("span", {
      part: `symbol ${e}`,
      className: "symbol"
    }, [o]), s), this.type = e, this._children = /* @__PURE__ */ new Map(), this._onChildRemove = (a) => () => {
      this._children.delete(a);
    }, this._children.set(i, new lite_y(this.flow, o, {
      onRemove: this._onChildRemove(i)
    }));
  }
  willUpdate(t) {
    if (this.type === "decimal")
      return;
    const e = this.el.getBoundingClientRect();
    this._prevOffset = e[this.section.justify] - t[this.section.justify];
  }
  update(t) {
    if (this.value !== t) {
      const e = this._children.get(this.value);
      e && (e.present = !1);
      const i = this._children.get(t);
      if (i)
        i.present = !0;
      else {
        const s = lite_f("span", {
          className: "symbol__value",
          textContent: t
        });
        this.el.appendChild(s), this._children.set(t, new lite_y(this.flow, s, {
          animateIn: !0,
          onRemove: this._onChildRemove(t)
        }));
      }
    }
    this.value = t;
  }
  didUpdate(t) {
    if (this.type === "decimal")
      return;
    const i = this.el.getBoundingClientRect()[this.section.justify] - t[this.section.justify], s = this._prevOffset - i;
    s && this.el.animate({
      transform: [`translateX(${s}px)`, "none"]
    }, { ...this.flow.transformTiming, composite: "accumulate" });
  }
}


;// ./node_modules/number-flow/dist/csp.mjs

const csp_r = (s) => [y, $(s), x];


;// ./node_modules/number-flow/dist/index.mjs






const dist_v = csp_r(), dist_f = "number-flow-connect", dist_h = "number-flow-update", dist_E = (e, { locales: t, format: s, numberPrefix: n, numberSuffix: o, nonce: i } = {}) => {
  const a = r(e, new Intl.NumberFormat(t, s), n, o);
  return m(a, { nonce: i });
};
class dist_b extends B {
  constructor() {
    super(...arguments), this.connected = !1;
  }
  connectedCallback() {
    this.connected = !0, this.dispatchEvent(new Event(dist_f, { bubbles: !0 }));
  }
  disconnectedCallback() {
    this.connected = !1;
  }
  get value() {
    return this._value;
  }
  update(t) {
    (!this._formatter || this._prevFormat !== this.format || this._prevLocales !== this.locales) && (this._formatter = new Intl.NumberFormat(this.locales, this.format), this._prevFormat = this.format, this._prevLocales = this.locales), t != null && (this._value = t), this.dispatchEvent(new Event(dist_h, { bubbles: !0 })), this.data = z(this._value, this._formatter, this.numberPrefix, this.numberSuffix);
  }
}
X("number-flow", dist_b);


;// ./src/ui/counter.ts
// Number Flow 和 esm-env 的 MIT 许可由 scripts/licenses.js 随生产文件生成。



// 保留单位和标签，只更新数值。
function counter(unit = '', digits = 1) {
  const el = document.createElement('number-flow');
  el.transformTiming = {
    duration: base_motion.count,
    easing: base_motion.ease
  };
  el.opacityTiming = {
    duration: 200,
    easing: base_motion.ease
  };
  el.numberSuffix = unit;
  el.style.cssText = `display:inline-block;min-width:${digits}ch;text-align:right;font-variant-numeric:tabular-nums;vertical-align:middle`;
  let last;
  function set(value, animated = true) {
    if (last === value) return;
    last = value;
    el.title = String(value) + unit;
    // 某些用户脚本隔离环境不允许注册自定义元素，仍要显示数值。
    if (typeof el.update !== 'function') {
      el.textContent = el.title;
      return;
    }
    el.animated = animated && el.value != null && base_canAnimate();
    el.update(value);
  }
  return {
    el,
    set
  };
}
;// ./src/ui/controls.ts

function controls_controls(root, accent = '#326de3') {
  root.dataset.tmUi = '';
  root.style.setProperty('--tm-accent', accent);
  sheet('tm-control-style-v1', `
    [data-tm-ui] {
      --tm-ease: ${motion.ease}; --tm-spring: ${motion.spring};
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
        transition: scale ${motion.change}ms var(--tm-spring), background-color ${motion.hover}ms, color .18s,
          box-shadow .18s, border-color .18s, opacity .18s, filter .18s !important;
      }
      [data-tm-ui] button:enabled:hover, [data-tm-ui][data-tm-action]:hover { scale: 1.025; filter: brightness(1.045); }
      [data-tm-ui] button:enabled:active, [data-tm-ui][data-tm-action]:active {
        scale: .95; transition-duration: ${motion.press}ms !important;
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
function controls_switches(root) {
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
function animate(el, frames, duration = motion.change, easing = motion.ease) {
  var _playing$get;
  (_playing$get = playing.get(el)) === null || _playing$get === void 0 || _playing$get.cancel();
  if (!canAnimate() || !el.animate) return;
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
function motion_panelMotion(panel, trigger, exiting = false, done) {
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
  const effect = animate(panel, exiting ? [current, small] : [small, large], exiting ? motion.exit : motion.enter);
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
;// ./src/scripts/x-video-fullscreen/image-viewer.ts









const timing = {
  zoom: 300,
  wheel: 140,
  open: base_motion.enter,
  close: base_motion.exit,
  page: 360
};
const ease = base_motion.ease;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let dismissViewer;
function showGallery(items, index, source) {
  // 保留页面滚动条，避免时间线因可用宽度变化而重新计算帖子高度。
  const anchor = source.closest(PHOTO) || source;
  let restorePosition;
  let release;
  const originalUrl = location.href;
  const dialog = document.createElement('dialog');
  dialog.id = 'x-media-photo-viewer';
  dialog.setAttribute('aria-label', '图片查看器');
  const style = document.createElement('style');
  style.textContent = galleryStyle;
  const veil = document.createElement('div');
  veil.className = 'media-veil';
  const stage = document.createElement('div');
  stage.className = 'media-stage';
  const track = document.createElement('div');
  track.className = 'media-track';
  let image;
  const status = document.createElement('output');
  const count = counter('', String(items.length).length);
  status.append(count.el, ' / ' + items.length);
  const error = document.createElement('output');
  error.hidden = true;
  error.textContent = 'GIF 加载失败';
  stage.append(track);
  dialog.append(style, veil, stage, status, error);
  const icons = {
    close: 'M5.5 5.5 L18.5 18.5 M18.5 5.5 L5.5 18.5',
    previous: 'M15.5 5 L8.5 12 L15.5 19',
    next: 'M8.5 5 L15.5 12 L8.5 19'
  };
  function button(label, name, action) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = name;
    control.title = label;
    control.setAttribute('aria-label', label);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', icons[name]);
    svg.append(path);
    control.append(svg);
    control.onpointermove = event => {
      if (event.pointerType !== 'mouse' || !motionEnabled()) return;
      control.style.setProperty('--spot-x', event.offsetX + 'px');
      control.style.setProperty('--spot-y', event.offsetY + 'px');
    };
    control.onclick = action;
    dialog.append(control);
  }
  let scale = 1,
    x = 0,
    y = 0;
  let zoom;
  let transition;
  let slide;
  let preferences;
  const updatePreload = () => originals.select(index, preloadDistance());
  const originals = createPhotoQueue(items, (i, url) => {
    var _neighbor;
    if (!dialog.open || dialog.hasAttribute('data-closing')) return;
    if (index === i && image instanceof HTMLImageElement) {
      error.hidden = true;
      status.hidden = items.length <= 1;
      image.src = url;
    }
    if (((_neighbor = neighbor) === null || _neighbor === void 0 ? void 0 : _neighbor.index) === i && neighbor.media instanceof HTMLImageElement) neighbor.media.src = url;
  });
  let neighbor;
  let swipeX = 0;
  let pullScale = 1;
  let veilMotion;
  function makePane(i) {
    const photo = items[i];
    const media = photo.animated ? document.createElement('video') : document.createElement('img');
    media.draggable = false;
    media.style.transform = 'translate(-50%, -50%)';
    const pane = document.createElement('div');
    pane.className = 'media-slide';
    pane.dataset.index = String(i);
    pane.append(media);
    if (media instanceof HTMLVideoElement) {
      media.muted = true;
      media.playsInline = true;
      media.setAttribute('aria-label', photo.alt);
      if (photo.preview) media.poster = photo.preview;
    } else {
      media.alt = photo.alt || '帖子配图';
      media.src = originals.get(i) || photo.preview;
    }
    return {
      index: i,
      pane,
      media
    };
  }
  function motionEnabled() {
    return !reducedMotion.matches && !document.hidden && typeof dialog.animate === 'function';
  }
  function paint() {
    image.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`;
    image.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
  }
  function panLimits() {
    return {
      limitX: Math.max(0, (image.offsetWidth * scale - dialog.clientWidth) / 2),
      limitY: Math.max(0, (image.offsetHeight * scale - dialog.clientHeight) / 2)
    };
  }

  // 连续双击和滚轮反向时，从屏幕上的当前帧继续，不跳到上次动画的终点。
  function zoomTo(next, duration) {
    var _zoom, _zoom2;
    const from = ((_zoom = zoom) === null || _zoom === void 0 ? void 0 : _zoom.playState) === 'running' ? getComputedStyle(image).transform : image.style.transform;
    (_zoom2 = zoom) === null || _zoom2 === void 0 || _zoom2.cancel();
    scale = next;
    const {
      limitX,
      limitY
    } = panLimits();
    x = Math.max(-limitX, Math.min(limitX, x));
    y = Math.max(-limitY, Math.min(limitY, y));
    paint();
    if (motionEnabled() && from !== image.style.transform) zoom = image.animate([{
      transform: from
    }, {
      transform: image.style.transform
    }], {
      duration,
      easing: ease
    });
  }
  function sourceTransform() {
    const rect = anchor.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > innerHeight) return 'scale(.95)';
    const dx = rect.left + rect.width / 2 - dialog.clientWidth / 2;
    const dy = rect.top + rect.height / 2 - dialog.clientHeight / 2;
    const size = Math.min(pullScale, Math.max(rect.width / dialog.clientWidth, rect.height / dialog.clientHeight));
    return `translate(${dx}px, ${dy}px) scale(${size})`;
  }
  function removeSlide(pane) {
    const media = pane.querySelector('img, video');
    if (media instanceof HTMLVideoElement || media instanceof HTMLImageElement) {
      var _media$getAnimations;
      media.onerror = null;
      (_media$getAnimations = media.getAnimations) === null || _media$getAnimations === void 0 || _media$getAnimations.call(media).forEach(animation => animation.cancel());
      if (media instanceof HTMLVideoElement) media.pause();
      media.removeAttribute('src');
      if (media instanceof HTMLVideoElement) media.load();
    }
    pane.remove();
  }
  function clearTrack(keep) {
    var _slide;
    (_slide = slide) === null || _slide === void 0 || _slide.cancel();
    slide = undefined;
    // 上一次滑动可能在下一张加载期间结束，保留仍在等待的隐藏页。
    for (const pane of Array.from(track.children)) if (pane !== keep && !pane.hasAttribute('hidden')) removeSlide(pane);
  }
  function reveal(pane, direction) {
    var _slide2;
    if (!pane.hidden || image.parentElement !== pane || !dialog.open || dialog.hasAttribute('data-closing')) return;
    stage.removeAttribute('aria-busy');
    pane.hidden = false;
    if (!direction || !motionEnabled() || track.childElementCount === 1) return clearTrack(pane);

    // 以整页宽度为单位，下一张放在右侧，上一张放在左侧。轨道向相反方向移回原点。
    const offset = slide && track.clientWidth ? new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 / track.clientWidth : 0;
    (_slide2 = slide) === null || _slide2 === void 0 || _slide2.cancel();
    const visible = new Map();
    let start = direction > 0 ? Math.ceil(-offset) + 1 : Math.floor(-offset) - 1;
    for (const child of Array.from(track.children)) {
      if (!(child instanceof HTMLElement) || child === pane) continue;
      const slot = parseFloat(child.style.left || '0') / 100;
      if (Math.abs(slot + offset) >= 1) removeSlide(child);else if (child.dataset.index === pane.dataset.index && (slot + offset) * direction >= 0) {
        // 中途反向翻页，从仍在画面里的位置接着滑回。
        start = slot;
        removeSlide(child);
      } else visible.set(child, slot);
    }
    for (const [child, slot] of visible) child.style.left = (slot - start) * 100 + '%';
    slide = track.animate([{
      transform: `translateX(${(start + offset) * 100}%)`
    }, {
      transform: 'translateX(0%)'
    }], {
      duration: timing.page,
      easing: 'cubic-bezier(.22,.65,.25,1)'
    });
    slide.onfinish = event => {
      if (event.target === slide) clearTrack(pane);
    };
  }
  function render(next, initial = false, swiped = false) {
    var _zoom3, _image;
    if (dialog.hasAttribute('data-closing')) return;
    const direction = Math.sign(next - index);
    index = (next + items.length) % items.length;
    const photo = items[index];
    (_zoom3 = zoom) === null || _zoom3 === void 0 || _zoom3.cancel();
    if ((_image = image) !== null && _image !== void 0 && (_image = _image.parentElement) !== null && _image !== void 0 && _image.hidden) removeSlide(image.parentElement);
    if (initial) clearTrack();else image.setAttribute('aria-hidden', 'true');
    const {
      pane,
      media
    } = swiped && neighbor ? neighbor : makePane(index);
    neighbor = undefined;
    if (!swiped) {
      pane.hidden = true;
      track.append(pane);
    }
    image = media;
    scale = 1;
    x = y = 0;
    paint();
    error.hidden = true;
    status.hidden = items.length <= 1;
    if (!status.hidden) {
      status.title = `${index + 1} / ${items.length}`;
      count.set(index + 1, !initial);
    }
    stage.setAttribute('aria-busy', 'true');
    if (swiped) {
      // 手指松开时沿用相邻页已显示的位置，避免重新载入或从屏幕外重播动画。
      stage.removeAttribute('aria-busy');
      pane.style.left = '0';
      for (const other of Array.from(track.children)) if (other instanceof HTMLElement && other !== pane) other.style.left = -direction * 100 + '%';
      settle(pane, swipeX + direction * dialog.clientWidth);
    } else {
      media.addEventListener(photo.animated ? 'loadeddata' : 'load', () => reveal(pane, direction), {
        once: true
      });
    }
    media.onerror = () => {
      if (media !== image || !dialog.open) return;
      stage.removeAttribute('aria-busy');
      clearTrack(pane);
      status.hidden = true;
      error.hidden = false;
      error.textContent = photo.animated ? 'GIF 加载失败' : '图片加载失败';
    };
    if (media instanceof HTMLVideoElement) {
      media.preload = 'auto';
      media.loop = true;
      media.autoplay = true;
      media.src = photo.original;
    } else if (!swiped && media.complete && media.naturalWidth) reveal(pane, direction);
    updatePreload();
  }
  function settle(pane, offset) {
    track.style.transform = '';
    swipeX = 0;
    if (!motionEnabled() || !offset) return clearTrack(pane);
    slide = track.animate([{
      transform: `translateX(${offset}px)`
    }, {
      transform: 'translateX(0px)'
    }], {
      duration: 250,
      easing: ease
    });
    slide.onfinish = event => {
      if (event.target === slide) clearTrack(pane);
    };
  }
  function swipe(distance) {
    const width = dialog.clientWidth;
    swipeX = Math.max(-width, Math.min(width, distance));
    if (items.length === 1) swipeX *= .16;else if (distance) {
      var _neighbor2;
      const direction = distance < 0 ? 1 : -1;
      const i = (index + direction + items.length) % items.length;
      if (((_neighbor2 = neighbor) === null || _neighbor2 === void 0 ? void 0 : _neighbor2.index) !== i) {
        if (neighbor) removeSlide(neighbor.pane);
        neighbor = makePane(i);
        track.append(neighbor.pane);
      }
      neighbor.pane.style.left = direction * 100 + '%';
    }
    track.style.transform = `translateX(${swipeX}px)`;
  }
  function pull(dx, dy) {
    const amount = Math.min(1, Math.hypot(dx, dy) / Math.max(1, dialog.clientHeight * .48));
    pullScale = 1 - amount * .58;
    stage.style.transform = `translate(${dx}px, ${dy}px) scale(${pullScale})`;
    veil.style.opacity = String(1 - amount * .95);
    dialog.setAttribute('data-pulling', '');
  }
  function releasePull() {
    const transform = stage.style.transform;
    const opacity = veil.style.opacity;
    stage.style.transform = '';
    veil.style.opacity = '';
    dialog.removeAttribute('data-pulling');
    pullScale = 1;
    if (!motionEnabled() || !transform) return;
    const timing = {
      duration: 260,
      easing: 'cubic-bezier(.2,.82,.24,1)'
    };
    transition = stage.animate([{
      transform
    }, {
      transform: 'none'
    }], timing);
    veilMotion = veil.animate([{
      opacity
    }, {
      opacity: 1
    }], timing);
  }
  function unmount() {
    var _transition, _veilMotion, _image$parentElement;
    if (!dialog.isConnected) return;
    (_transition = transition) === null || _transition === void 0 || _transition.cancel();
    (_veilMotion = veilMotion) === null || _veilMotion === void 0 || _veilMotion.cancel();
    stage.style.transform = track.style.transform = veil.style.opacity = '';
    pullScale = 1;
    dialog.removeAttribute('data-pulling');
    dismissViewer = undefined;
    if ((_image$parentElement = image.parentElement) !== null && _image$parentElement !== void 0 && _image$parentElement.hidden) removeSlide(image.parentElement);
    clearTrack();
    count.el.animated = false;
    release();
    window.removeEventListener('keydown', onKey, true);
    document.removeEventListener('visibilitychange', onVisibility);
    restorePosition();
    // 关闭对话框时的焦点恢复和虚拟列表排版可能在下一帧才生效。
    requestAnimationFrame(restorePosition);
  }
  function onVisibility() {
    var _transition2, _veilMotion2, _slide3, _image$getAnimations, _image2;
    if (!document.hidden) return;
    if (dialog.hasAttribute('data-closing')) return unmount();
    gestures.cancel();
    (_transition2 = transition) === null || _transition2 === void 0 || _transition2.finish();
    (_veilMotion2 = veilMotion) === null || _veilMotion2 === void 0 || _veilMotion2.finish();
    (_slide3 = slide) === null || _slide3 === void 0 || _slide3.finish();
    (_image$getAnimations = (_image2 = image).getAnimations) === null || _image$getAnimations === void 0 || _image$getAnimations.call(_image2).forEach(animation => animation.finish());
    count.el.animated = false;
  }
  function close() {
    var _preferences, _transition3, _veilMotion3;
    if (!dialog.isConnected || dialog.hasAttribute('data-closing')) return;
    dialog.setAttribute('data-closing', '');
    gestures.cancel();
    (_preferences = preferences) === null || _preferences === void 0 || _preferences.abort();
    originals.stop();
    finishHistory();
    if (!dialog.open || !motionEnabled() || location.href !== originalUrl) return unmount();
    const from = getComputedStyle(stage);
    const current = {
      transform: from.transform,
      opacity: from.opacity
    };
    (_transition3 = transition) === null || _transition3 === void 0 || _transition3.cancel();
    const opacity = getComputedStyle(veil).opacity;
    (_veilMotion3 = veilMotion) === null || _veilMotion3 === void 0 || _veilMotion3.cancel();
    veilMotion = veil.animate([{
      opacity
    }, {
      opacity: 0
    }], {
      duration: timing.close,
      easing: ease,
      fill: 'forwards'
    });
    zoomTo(1, timing.close);
    transition = stage.animate([current, {
      transform: sourceTransform(),
      opacity: 0
    }], {
      duration: timing.close,
      easing: ease,
      fill: 'forwards'
    });
    transition.onfinish = unmount;
  }
  function onKey(event) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' && items.length > 1) render(index - 1);else if (event.key === 'ArrowRight' && items.length > 1) render(index + 1);else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].indexOf(event.key) === -1 && (event.key !== ' ' || event.target instanceof HTMLButtonElement)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  button('关闭', 'close', close);
  if (items.length > 1) {
    button('上一张', 'previous', () => render(index - 1));
    button('下一张', 'next', () => render(index + 1));
  }
  dialog.oncancel = event => {
    event.preventDefault();
    close();
  };
  dialog.onclose = () => {
    if (!dialog.open) close();
  };
  dialog.onclick = event => {
    event.stopPropagation();
    if (event.target === dialog && !gestures.moved()) close();
  };
  const gestures = galleryGestures(dialog, {
    ready: () => {
      var _image$parentElement2;
      return dialog.open && !dialog.hasAttribute('data-closing') && !((_image$parentElement2 = image.parentElement) !== null && _image$parentElement2 !== void 0 && _image$parentElement2.hidden);
    },
    start() {
      var _zoom4, _zoom5, _transition4, _veilMotion4;
      if (((_zoom4 = zoom) === null || _zoom4 === void 0 ? void 0 : _zoom4.playState) === 'running') {
        const matrix = new DOMMatrixReadOnly(getComputedStyle(image).transform);
        scale = matrix.a;
        x = matrix.e + image.offsetWidth / 2;
        y = matrix.f + image.offsetHeight / 2;
        paint();
      }
      (_zoom5 = zoom) === null || _zoom5 === void 0 || _zoom5.cancel();
      (_transition4 = transition) === null || _transition4 === void 0 || _transition4.cancel();
      (_veilMotion4 = veilMotion) === null || _veilMotion4 === void 0 || _veilMotion4.cancel();
      clearTrack(image.parentElement);
      neighbor = undefined;
      return {
        scale,
        x,
        y
      };
    },
    pan(next, left, top) {
      scale = next;
      const {
        limitX,
        limitY
      } = panLimits();
      x = Math.max(-limitX, Math.min(limitX, left));
      y = Math.max(-limitY, Math.min(limitY, top));
      paint();
    },
    swipe,
    pull,
    release(mode, commit) {
      if (mode === 'page') {
        if (commit && neighbor && swipeX) render(index - Math.sign(swipeX), false, true);else {
          neighbor = undefined;
          settle(image.parentElement, swipeX);
        }
      }
      if (mode === 'dismiss') {
        if (commit) close();else releasePull();
      }
    },
    zoom() {
      x = y = 0;
      zoomTo(scale > 1 ? 1 : 2, timing.zoom);
    }
  });
  dialog.onwheel = event => {
    if (event.ctrlKey) return;
    event.preventDefault();
    if (event.target !== image || !event.deltaY || dialog.hasAttribute('data-closing')) return;
    zoomTo(Math.max(1, Math.min(8, scale * (event.deltaY < 0 ? 1.2 : 1 / 1.2))), timing.wheel);
  };
  function open() {
    var _transition5, _veilMotion5, _preferences2;
    (_transition5 = transition) === null || _transition5 === void 0 || _transition5.cancel();
    (_veilMotion5 = veilMotion) === null || _veilMotion5 === void 0 || _veilMotion5.cancel();
    stage.style.transform = track.style.transform = veil.style.opacity = '';
    pullScale = 1;
    dialog.removeAttribute('data-pulling');
    dialog.removeAttribute('data-closing');
    restorePosition = rememberPosition(anchor);
    if (!dialog.open) release = presentDialog(dialog, close, true);
    (_preferences2 = preferences) === null || _preferences2 === void 0 || _preferences2.abort();
    preferences = new AbortController();
    onPreferenceChange('preload', updatePreload, preferences.signal);
    dismissViewer = close;
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onVisibility);
    render(index, true);
    if (motionEnabled()) {
      veilMotion = veil.animate([{
        opacity: 0
      }, {
        opacity: 1
      }], {
        duration: timing.close,
        easing: ease
      });
      transition = stage.animate([{
        transform: sourceTransform(),
        opacity: .3
      }, {
        transform: 'none',
        opacity: 1
      }], {
        duration: timing.open,
        easing: ease
      });
    }
  }
  open();
  const finishHistory = trackMedia(open, close);
}
function installImageViewer() {
  // 在 document-start 就注册，优先于站点的悬停快捷键。若按下被拦截，松开时仍可退出。
  function onEscape(event) {
    if (!dismissViewer || event.key !== 'Escape' && event.code !== 'Escape') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    dismissViewer();
  }
  window.addEventListener('keydown', onEscape, true);
  window.addEventListener('keyup', onEscape, true);
  function handleMedia(event) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (!(event.target instanceof Element) || document.fullscreenElement || document.getElementById('x-media-photo-viewer')) return;
    const hit = getHit(event.target);
    if (!hit || event.type !== 'click' && !hit.clicked.animated) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== 'click') return;
    const gallery = getGallery(hit.element, hit.clicked);
    showGallery(gallery.items, gallery.index, hit.element);
  }

  // GIF 也会经过 X 的视频遮罩；在视频脚本和站点处理鼠标抬起之前识别。
  for (const type of ['mousedown', 'mouseup', 'click']) {
    window.addEventListener(type, handleMedia, true);
  }
}
;// ./src/scripts/x-video-fullscreen/sidebar.ts


// 首页侧栏的卡片和顺序会随账号、语言变化。保留搜索和页脚所在分支，不删除 React 节点。
function installHomeSidebar() {
  const column = '[data-testid="sidebarColumn"]';
  const search = 'form, [role="search"], [data-testid="SearchBox_Search_Input"], input[type="search"], [role="searchbox"]';
  const footer = 'footer, nav, [role="contentinfo"], [role="navigation"], a[href*="/tos"], a[href*="/privacy"]';
  const keep = `${search}, ${footer}, [role="listbox"], [data-testid="typeaheadDropdown"]`;
  const cards = 'aside, section, [role="region"], [data-testid="trend"], [data-testid="UserCell"], a[href*="/i/premium_sign_up"]';
  const style = document.createElement('style');
  style.textContent = `${column} [data-x-hide-card] { display: none !important; }`;
  let sidebar = null;
  const observer = new MutationObserver(filter);
  function filter() {
    if (!sidebar) return;
    const first = sidebar.querySelector(search);
    const last = sidebar.querySelector(footer);
    const searchBox = (first === null || first === void 0 ? void 0 : first.closest('form, [role="search"]')) || (first === null || first === void 0 ? void 0 : first.parentElement);
    const links = (last === null || last === void 0 ? void 0 : last.closest('footer, nav, [role="contentinfo"], [role="navigation"]')) || (last === null || last === void 0 ? void 0 : last.parentElement);
    const hide = new Set();
    function visit(parent) {
      for (const child of parent.children) {
        if (child.matches(keep)) continue;
        if ((child === searchBox || child === links) && !child.querySelector(cards) && !(first && last && child.contains(first) && child.contains(last))) continue;
        if (child.querySelector(keep)) {
          visit(child);
          continue;
        }
        // 页脚延迟挂载时，先隐藏能明确识别的推荐卡片。
        const between = first && last && first.compareDocumentPosition(child) & Node.DOCUMENT_POSITION_FOLLOWING && last.compareDocumentPosition(child) & Node.DOCUMENT_POSITION_PRECEDING;
        if (between || child.matches(cards) || child.querySelector(cards)) hide.add(child);
      }
    }
    visit(sidebar);
    for (const node of sidebar.querySelectorAll('[data-x-hide-card]')) if (!hide.has(node)) node.removeAttribute('data-x-hide-card');
    for (const node of hide) node.setAttribute('data-x-hide-card', '');
  }
  function sync() {
    var _sidebar, _sidebar2;
    if (!window.document) return;
    const home = hideSidebar() && (location.pathname === '/home' || location.pathname === '/');
    if (home && (_sidebar = sidebar) !== null && _sidebar !== void 0 && _sidebar.isConnected) return;
    const next = home ? document.querySelector(column) : null;
    if (next === sidebar) return;
    observer.disconnect();
    style.remove();
    (_sidebar2 = sidebar) === null || _sidebar2 === void 0 || _sidebar2.querySelectorAll('[data-x-hide-card]').forEach(node => node.removeAttribute('data-x-hide-card'));
    sidebar = next;
    if (!sidebar) return;
    document.head.append(style);
    observer.observe(sidebar, {
      childList: true,
      subtree: true
    });
    filter();
  }
  const navigation = new MutationObserver(sync);
  function apply() {
    navigation.disconnect();
    if (hideSidebar()) navigation.observe(document, {
      childList: true,
      subtree: true
    });
    sync();
  }
  onPreferenceChange('sidebar', apply);
  window.addEventListener('popstate', sync);
  apply();
}
;// ./src/scripts/x-video-fullscreen/index.ts







(function () {
  'use strict';

  const SINGLE_CLICK_MS = 200;
  const TOUCH_TAP_MS = 320;
  const SOUND_SYNC_MS = 500;
  const MAX_DISTANCE = 12;
  const FALLBACK_VOLUME = 0.25;
  const MINI = '[data-testid^="video-player-mini-ui-"]';
  const SCRUBBER = '[data-testid="scrubber"]';
  const CONTROLS = `input, select, textarea, [role="slider"], [role="menu"], [role^="menuitem"], ${SCRUBBER}`;
  installImageViewer();
  installHomeSidebar();
  let pending;
  let pressed;
  let switching = false;
  let session;
  let clearInline;
  const clickedInline = new WeakSet();
  const feed = installFeedPlayback(activeSurface);
  function activeSurface() {
    var _session;
    return document.fullscreenElement || ((_session = session) === null || _session === void 0 ? void 0 : _session.surface);
  }

  // X 在开始播放或全屏动画期间可能异步写回上一次的静音状态。
  // 只在切换期间纠正，用户操作音量时立即让出控制权。
  function setSound(video, enabled) {
    const surface = activeSurface();
    let timer = 0;
    function applySound(event) {
      if (event && enabled && !surface && video.paused) return;
      if (enabled && !video.isConnected || activeSurface() !== surface) return;
      if (enabled && video.volume === 0) video.volume = FALLBACK_VOLUME;
      if (video.muted === enabled) video.muted = !enabled;
    }
    function stop() {
      window.clearTimeout(timer);
      video.removeEventListener('volumechange', applySound);
      video.removeEventListener('emptied', stop);
      video.removeEventListener('pause', stop);
      document.removeEventListener('pointerdown', stop, true);
      window.removeEventListener('keydown', stop, true);
      document.removeEventListener('wheel', stop, true);
    }
    applySound();
    video.addEventListener('volumechange', applySound);
    video.addEventListener('emptied', stop);
    if (enabled && !surface) video.addEventListener('pause', stop);
    document.addEventListener('pointerdown', stop, true);
    window.addEventListener('keydown', stop, true);
    document.addEventListener('wheel', stop, true);
    timer = window.setTimeout(stop, SOUND_SYNC_MS);
    return stop;
  }
  function handleInlineClick(video) {
    // 首次点击静音自动播放的画面，只开声，不打断进度。
    const firstMutedClick = !clickedInline.has(video) && (video.muted || video.volume === 0);
    clickedInline.add(video);
    if (!video.paused && !video.ended && !firstMutedClick) {
      feed.rememberPlayback(video, false);
      video.pause();
      return;
    }
    feed.rememberPlayback(video, true);
    feed.rememberSound(video, true);
    const stop = setSound(video, true);
    if (!video.paused && !video.ended) return;
    video.play().catch(error => {
      stop();
      if (video.paused && !activeSurface()) video.muted = true;
      if (error.name !== 'AbortError') console.warn('[X 视频双击全屏] 有声播放失败', error);
    });
  }
  function manualToggle(video) {
    feed.rememberPlayback(video, video.paused || video.ended);
    togglePlay(video);
  }
  document.addEventListener('emptied', event => {
    var _pending;
    if (!(event.target instanceof HTMLVideoElement)) return;
    if (((_pending = pending) === null || _pending === void 0 ? void 0 : _pending.video) === event.target) cancelClick();
    clickedInline.delete(event.target);
  }, true);
  function containsPoint(rect, event) {
    return rect.width > 0 && rect.height > 0 && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
  }
  function getSurface(target, event) {
    var _player$querySelector;
    const fullscreen = activeSurface();
    if (target.hasAttribute('data-xfs-gear')) return;
    if (target.hasAttribute('data-xfs-ui')) {
      const hit = event.composedPath()[0];
      if (!(hit instanceof Element) || !hit.matches('.picture')) return;
      const player = target.parentElement;
      const video = player === null || player === void 0 ? void 0 : player.querySelector('video[data-xfs-media]');
      return player && video ? {
        player,
        video,
        scope: player
      } : undefined;
    }
    if (fullscreen instanceof HTMLVideoElement && target === fullscreen) {
      // 浏览器原生控制栏的事件目标也是 video。
      if (fullscreen.controls && event.clientY >= fullscreen.getBoundingClientRect().bottom - 60) return;
      return {
        player: fullscreen,
        video: fullscreen,
        scope: fullscreen
      };
    }
    if (target.closest(CONTROLS)) return;
    const container = findPlayer(target);
    let scope = container || target.closest(TILE);
    let video = container === null || container === void 0 ? void 0 : container.querySelector('video');
    // 分栏卡片的链接和播放器可能互为兄弟。只在当前帖内按落点匹配，不能选到相邻视频。
    if (!video && (scope || target.closest(MINI) || target instanceof HTMLVideoElement)) {
      scope = target.closest(player_dom_POST) || scope;
      video = scope && Array.from(scope.querySelectorAll('video')).find(item => containsPoint(item.getBoundingClientRect(), event));
    }
    if (!scope || !video || fullscreen && !fullscreen.contains(video) || readGif(video)) return;
    const player = findPlayer(video) || video;
    const rect = (fullscreen || player).getBoundingClientRect();
    if (!containsPoint(rect, event)) return;
    const link = target.closest('a, [role="link"]');
    if (link && player.contains(link) && !link.matches(MEDIA_LINK) && !link.matches(MINI)) {
      const box = link.getBoundingClientRect();
      if (box.width < rect.width - 4 || box.height < rect.height - 4) return;
    }

    // 也放行控制栏里的时间文字、按钮间隙等没有 role 的节点。
    const bar = (_player$querySelector = player.querySelector(SCRUBBER)) === null || _player$querySelector === void 0 ? void 0 : _player$querySelector.getBoundingClientRect();
    if (bar && bar.height > 0 && event.clientY >= bar.top) return;

    // X 未开始播放时，画面正中也有一个播放按钮。
    const button = target.closest('button, [role="button"]');
    if (button && button !== player && scope.contains(button) && !button.contains(player)) {
      const box = button.getBoundingClientRect();
      if (Math.abs(box.left + box.width / 2 - rect.left - rect.width / 2) > 4 || Math.abs(box.top + box.height / 2 - rect.top - rect.height / 2) > 4) return;
    }
    return {
      player,
      video,
      scope
    };
  }
  function keepPlayback(video, paused) {
    // X 可能在 fullscreenchange 后一帧同步自己的播放状态。
    const surface = activeSurface();
    const restore = () => {
      if (video.isConnected && activeSurface() === surface && !video.ended && video.paused !== paused) togglePlay(video);
    };
    restore();
    requestAnimationFrame(restore);
  }

  // 收回到正常尺寸时，若鼠标仍在原播放器内，短暂显示同一排紧凑控件。
  // 离开、空闲或切换视频后，立即把时间线交还给 X。
  function returnToFeed(root, video) {
    if (!root.matches(':hover') || !root.matches(player_dom_PLAYER) && root !== groupPlayer(video) || !root.contains(video) || root.querySelector(MINI) || getComputedStyle(root).position === 'static') return;
    const rect = root.getBoundingClientRect();
    if (rect.width < 440 || rect.height < 260) return;
    const remove = mountControls({
      root,
      video,
      inline: true,
      dismiss,
      toggle: () => toggleFullscreen(root, video),
      play: () => video.paused || video.ended ? handleInlineClick(video) : manualToggle(video),
      changeSound: () => feed.rememberSound(video)
    });
    function dismiss() {
      if (clearInline !== dismiss) return;
      clearInline = undefined;
      video.removeEventListener('emptied', dismiss);
      remove();
    }
    clearInline = dismiss;
    video.addEventListener('emptied', dismiss);
  }
  function toggleFullscreen(player, video) {
    if (switching) return;
    if (session) return session.close();
    if (document.fullscreenElement) {
      // 仍支持从 X 自带的按钮进入全屏后双击退出。
      if (!document.fullscreenElement.contains(video)) return;
      const paused = video.paused;
      switching = true;
      document.exitFullscreen().then(() => {
        feed.returned(video);
        setSound(video, false);
        keepPlayback(video, paused);
      }).catch(reportError).finally(() => {
        switching = false;
      });
      return;
    }
    const surface = player === video ? video.parentElement : player;
    if (!surface || surface === document.body || !surface.contains(video)) return;
    const root = surface;
    const src = video.currentSrc || video.src;
    const valid = () => root.isConnected && root.contains(video) && (!src || src === (video.currentSrc || video.src));
    let finishHistory;
    let requested = false;
    function reportError(error) {
      console.warn('[X 视频双击全屏] 全屏切换失败', error);
    }
    async function enter() {
      var _clearInline;
      if (!valid() || activeSurface() || switching) {
        var _finishHistory;
        (_finishHistory = finishHistory) === null || _finishHistory === void 0 || _finishHistory();
        return;
      }
      (_clearInline = clearInline) === null || _clearInline === void 0 || _clearInline();
      const restorePosition = rememberPosition(root);
      const paused = video.paused;
      requested = true;
      switching = true;
      let web = false;
      try {
        // 对整个播放容器请求全屏，避免直接放大 video 后只能显示浏览器原生控件。
        await root.requestFullscreen();
      } catch {
        // 浏览器前进或受限页面可能缺少全屏所需的用户激活。
        if (requested && valid() && !activeSurface() && root.showPopover && !root.hasAttribute('popover')) {
          root.setAttribute('popover', 'manual');
          try {
            root.showPopover();
            web = true;
          } catch {
            root.removeAttribute('popover');
          }
        }
      }
      switching = false;
      if (!requested || !valid() || !web && document.fullscreenElement !== root) {
        var _finishHistory2;
        if (web) root.removeAttribute('popover');
        if (document.fullscreenElement === root) void document.exitFullscreen().catch(reportError);
        (_finishHistory2 = finishHistory) === null || _finishHistory2 === void 0 || _finishHistory2();
        return;
      }
      session = {
        video,
        surface: root,
        close
      };
      feed.entered(video);
      // 音量保护必须先收到按键，避免它把紧接全屏操作的手动静音改回去。
      const stopSound = setSound(video, true);
      const dispose = mountControls({
        root,
        video,
        inline: false,
        toggle: close,
        dismiss: close,
        play: () => manualToggle(video)
      });
      keepPlayback(video, paused);
      finishHistory ?? (finishHistory = trackMedia(enter, () => {
        var _session2;
        requested = false;
        if (((_session2 = session) === null || _session2 === void 0 ? void 0 : _session2.video) === video) session.close();
      }));
      document.addEventListener('fullscreenchange', check);
      root.addEventListener('toggle', check);
      video.addEventListener('emptied', close);
      let leaving;
      function check() {
        if (web ? !root.matches(':popover-open') : document.fullscreenElement !== root) cleanup();
      }
      function cleanup() {
        var _session3, _finishHistory3;
        if (((_session3 = session) === null || _session3 === void 0 ? void 0 : _session3.close) !== close) return;
        const wasPaused = leaving ?? video.paused;
        requested = false;
        session = undefined;
        document.removeEventListener('fullscreenchange', check);
        root.removeEventListener('toggle', check);
        video.removeEventListener('emptied', close);
        if (web) root.removeAttribute('popover');
        stopSound();
        dispose();
        feed.returned(video);
        setSound(video, false);
        (_finishHistory3 = finishHistory) === null || _finishHistory3 === void 0 || _finishHistory3();
        if (valid() && !activeSurface()) {
          restorePosition();
          const {
            scrollX,
            scrollY
          } = window;
          requestAnimationFrame(() => {
            // 只补偿退出全屏后的布局变化。用户已经滚到下一条时尊重新位置。
            if (window.scrollX === scrollX && window.scrollY === scrollY) restorePosition();
          });
          keepPlayback(video, wasPaused);
          returnToFeed(root, video);
        }
      }
      function close() {
        var _session4;
        if (((_session4 = session) === null || _session4 === void 0 ? void 0 : _session4.close) !== close || leaving !== undefined) return;
        leaving = video.paused;
        if (web || document.fullscreenElement !== root) return cleanup();
        document.exitFullscreen().then(cleanup).catch(error => {
          leaving = undefined;
          check();
          reportError(error);
        });
      }
    }
    void enter();
  }
  function cancelClick() {
    if (pending) window.clearTimeout(pending.timer);
    pending = undefined;
  }
  function handleClick(event) {
    const target = event.target;
    if (!event.isTrusted || event.button !== 0 || !(target instanceof Element) || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;

    // 新版透明按钮可在 click 之前处理按压。仅阻止画面事件传给站点，
    // 不取消 pointerdown 的默认行为，保留后续鼠标事件和触摸滚动。
    if (event.type === 'pointerdown' || event.type === 'pointerup') {
      if (target.closest(PICTURE_BUTTON) && getSurface(target, event)) event.stopImmediatePropagation();
      return;
    }
    if (!event.detail) return;
    const surface = getSurface(target, event);
    if (event.type === 'mousedown') {
      pressed = surface === null || surface === void 0 ? void 0 : surface.video;
      if (!surface) {
        cancelClick();
        return;
      }
      if (pending && pending.video === surface.video && event.detail % 2 === 0) {
        window.clearTimeout(pending.timer);
        pending.timer = window.setTimeout(cancelClick, 800);
      }
    }
    if (!surface || event.type !== 'dblclick' && pressed !== surface.video) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // 在第二次 click 里完成切换，浏览器随后派发的 dblclick 只拦截，不再次切换。
    if (event.type !== 'click') return;
    pressed = undefined;
    const {
      player,
      video,
      scope
    } = surface;
    const {
      clientX: x,
      clientY: y,
      timeStamp: time
    } = event;
    const fullscreen = activeSurface();
    const src = video.currentSrc || video.src;
    const first = pending;
    const touch = event instanceof PointerEvent && event.pointerType === 'touch';
    const delay = touch ? TOUCH_TAP_MS : SINGLE_CLICK_MS;
    cancelClick();
    if (first && first.video === video && first.src === src && first.fullscreen === fullscreen && Math.hypot(x - first.x, y - first.y) <= (touch ? 30 : MAX_DISTANCE) && (event.detail % 2 === 0 || time - first.time <= delay)) {
      var _first$undo;
      // 系统双击间隔可能长于单击计时器，按首击前的状态切换，避免慢双击反转播放。
      (_first$undo = first.undo) === null || _first$undo === void 0 || _first$undo.call(first);
      if (!video.ended && first.paused !== video.paused) {
        togglePlay(video);
        if (first.paused && Number.isFinite(video.duration)) video.currentTime = first.position;
      }
      toggleFullscreen(player, video);
      return;
    }
    const timer = window.setTimeout(() => {
      var _pending2;
      if (((_pending2 = pending) === null || _pending2 === void 0 ? void 0 : _pending2.timer) !== timer) return;
      // 单击已生效后仅短时保留首击快照，以匹配系统判定的慢双击。
      pending.timer = window.setTimeout(cancelClick, 800);
      if (!video.isConnected || !scope.contains(video) || activeSurface() !== fullscreen || switching || src && src !== (video.currentSrc || video.src)) return;
      if (!fullscreen && !containsPoint(player.getBoundingClientRect(), event)) return;
      const restoreFeed = feed.snapshotClick(video);
      const clicked = clickedInline.has(video);
      pending.undo = () => {
        restoreFeed === null || restoreFeed === void 0 || restoreFeed();
        if (!clicked) clickedInline.delete(video);
      };
      if (fullscreen) manualToggle(video);else if (!document.getElementById('x-media-photo-viewer')) handleInlineClick(video);
    }, delay);
    pending = {
      video,
      src,
      fullscreen,
      x,
      y,
      time,
      timer,
      paused: video.paused,
      position: video.currentTime
    };
  }
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick']) {
    window.addEventListener(type, handleClick, true);
  }
})();
/******/ })()
;
/*!
esm-env
Copyright 2022 Benjamin McCann

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

number-flow
MIT License

Copyright (c) 2024 Maxwell Barvian

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
