// ==UserScript==
// @name         X (Twitter) 视频双击全屏
// @namespace    https://github.com/shangxueink
// @version      1.3.0
// @description  独立查看图片和 GIF，双击视频全屏开声、退出静音，支持浏览器前进和后退。精简首页右栏，保留搜索和页脚。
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

;// ./src/scripts/x-video-fullscreen/media-history.ts
// 同一时刻只有一个查看器。仅在内存里保存最近一次打开的媒体，历史记录里不存图片或视频地址。
const KEY = '__xMediaViewer';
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
;// ./src/scripts/x-video-fullscreen/image-viewer.ts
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
function showGallery(items, index, source) {
  // 保留页面滚动条，避免时间线因可用宽度变化而重新计算帖子高度。
  const anchor = source.closest(PHOTO) || source;
  let originalTop, originalX, originalY;
  const originalUrl = location.href;
  const dialog = document.createElement('dialog');
  dialog.id = 'x-media-photo-viewer';
  dialog.setAttribute('aria-label', '图片查看器');
  const style = document.createElement('style');
  style.textContent = `
    #x-media-photo-viewer {
      position: fixed; inset: 0; box-sizing: border-box; width: auto; height: auto;
      max-width: 100%; max-height: 100%; min-width: 0; min-height: 0;
      margin: 0; padding: 0; border: 0; contain: strict;
      overflow: clip; overscroll-behavior: contain; touch-action: none;
      background: transparent; color: white; font: 14px system-ui, sans-serif;
      user-select: none; cursor: zoom-out;
    }
    #x-media-photo-viewer::backdrop { background: rgba(0, 0, 0, .94); }
    #x-media-photo-viewer img, #x-media-photo-viewer video {
      position: absolute; top: 50%; left: 50%;
      max-width: calc(100% - 32px); max-height: calc(100% - 32px);
      width: auto; height: auto; min-width: 0; min-height: 0;
      object-fit: contain; touch-action: none; cursor: zoom-in;
    }
    #x-media-photo-viewer button, #x-media-photo-viewer output {
      position: absolute; z-index: 1; color: white; border-radius: 24px;
      background: rgba(20, 23, 27, .82); border: 1px solid #ffffff40;
    }
    #x-media-photo-viewer button {
      cursor: pointer; width: 44px; height: 44px; padding: 0; font: 28px/1 system-ui;
    }
    #x-media-photo-viewer button:hover { background: #383e45; }
    #x-media-photo-viewer output {
      bottom: 16px; left: 50%; transform: translateX(-50%); padding: 6px 14px; pointer-events: none;
    }
  `;
  let image = document.createElement('img');
  const status = document.createElement('output');
  dialog.append(style, image, status);
  function button(label, icon, position, action) {
    const control = document.createElement('button');
    control.type = 'button';
    control.title = label;
    control.setAttribute('aria-label', label);
    control.textContent = icon;
    control.style.cssText = position;
    control.onclick = action;
    dialog.append(control);
  }
  let scale = 1,
    x = 0,
    y = 0;
  let drag;
  let moved = false;
  function transform() {
    const limitX = Math.max(0, (image.offsetWidth * scale - dialog.clientWidth) / 2);
    const limitY = Math.max(0, (image.offsetHeight * scale - dialog.clientHeight) / 2);
    x = Math.max(-limitX, Math.min(limitX, x));
    y = Math.max(-limitY, Math.min(limitY, y));
    image.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`;
    image.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
  }
  function render(next) {
    index = (next + items.length) % items.length;
    const photo = items[index];
    releaseVideo();
    const media = photo.animated ? document.createElement('video') : document.createElement('img');
    media.draggable = false;
    image.replaceWith(media);
    image = media;
    scale = 1;
    x = y = 0;
    drag = undefined;
    transform();
    status.textContent = items.length > 1 ? `${index + 1} / ${items.length}` : '';
    status.hidden = !status.textContent;
    if (image instanceof HTMLVideoElement) {
      image.muted = true;
      image.loop = true;
      image.autoplay = true;
      image.playsInline = true;
      image.setAttribute('aria-label', photo.alt);
      if (photo.preview) image.poster = photo.preview;
      image.onerror = () => {
        status.hidden = false;
        status.textContent = 'GIF 加载失败';
      };
      image.src = photo.original;
      return;
    }
    image.alt = photo.alt || '帖子配图';
    image.src = photo.preview;
    // 先显示页面已有的缩略图。原图加载失败或已翻页时保留当前画面。
    const original = new Image();
    original.onload = () => {
      if (dialog.open && image === media) image.src = original.src;
    };
    original.src = photo.original;
  }
  function releaseVideo() {
    if (!(image instanceof HTMLVideoElement)) return;
    image.onerror = null;
    image.pause();
    image.removeAttribute('src');
    image.load();
  }
  function restorePosition() {
    if (location.href !== originalUrl || document.getElementById(dialog.id)) return;
    // 以点开的配图为准，即使上方的帖子在看图时改变高度，也能回到同一处。
    const delta = anchor.isConnected && anchor.getClientRects().length ? anchor.getBoundingClientRect().top - originalTop : originalY - window.scrollY;
    if (Math.abs(delta) >= 1 || window.scrollX !== originalX) window.scrollTo({
      left: originalX,
      top: window.scrollY + delta,
      behavior: 'instant'
    });
  }
  function close() {
    if (!dialog.open) return;
    releaseVideo();
    image.removeAttribute('src');
    dialog.close();
    dialog.remove();
    window.removeEventListener('keydown', onKey, true);
    finishHistory();
    restorePosition();
    // 关闭对话框时的焦点恢复和虚拟列表排版可能在下一帧才生效。
    requestAnimationFrame(restorePosition);
  }
  function onKey(event) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape') close();else if (event.key === 'ArrowLeft' && items.length > 1) render(index - 1);else if (event.key === 'ArrowRight' && items.length > 1) render(index + 1);else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].indexOf(event.key) === -1 && (event.key !== ' ' || event.target instanceof HTMLButtonElement)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  button('关闭', '×', 'top:16px; right:16px', close);
  if (items.length > 1) {
    button('上一张', '‹', 'left:16px; top:calc(50% - 22px)', () => render(index - 1));
    button('下一张', '›', 'right:16px; top:calc(50% - 22px)', () => render(index + 1));
  }
  dialog.oncancel = event => {
    event.preventDefault();
    close();
  };
  dialog.onclick = event => {
    event.stopPropagation();
    if (event.target === dialog && !moved) close();
    if (event.target !== image || moved) return;
    scale = scale > 1 ? 1 : 2;
    transform();
  };
  dialog.onwheel = event => {
    if (event.ctrlKey) return;
    event.preventDefault();
    if (event.target !== image) return;
    scale = Math.max(1, Math.min(8, scale * (event.deltaY < 0 ? 1.2 : 1 / 1.2)));
    transform();
  };
  dialog.onpointerdown = event => {
    moved = false;
    if (event.target !== image || event.button !== 0) return;
    image.setPointerCapture(event.pointerId);
    if (scale > 1) drag = {
      x: event.clientX - x,
      y: event.clientY - y
    };
  };
  dialog.onpointermove = event => {
    if (!drag) return;
    if (!moved && Math.hypot(event.clientX - drag.x - x, event.clientY - drag.y - y) < 4) return;
    moved = true;
    x = event.clientX - drag.x;
    y = event.clientY - drag.y;
    transform();
  };
  dialog.onlostpointercapture = () => {
    drag = undefined;
  };
  function open() {
    originalTop = anchor.getBoundingClientRect().top;
    originalX = window.scrollX;
    originalY = window.scrollY;
    document.body.append(dialog);
    dialog.showModal();
    window.addEventListener('keydown', onKey, true);
    render(index);
  }
  open();
  const finishHistory = trackMedia(open, close);
}
function installImageViewer() {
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
    var _sidebar;
    if (!window.document) return;
    const home = location.pathname === '/home' || location.pathname === '/';
    if (home && (_sidebar = sidebar) !== null && _sidebar !== void 0 && _sidebar.isConnected) return;
    const next = home ? document.querySelector(column) : null;
    if (next === sidebar) return;
    observer.disconnect();
    style.remove();
    sidebar = next;
    if (!sidebar) return;
    document.head.append(style);
    observer.observe(sidebar, {
      childList: true,
      subtree: true
    });
    filter();
  }
  new MutationObserver(sync).observe(document, {
    childList: true,
    subtree: true
  });
  window.addEventListener('popstate', sync);
  sync();
}
;// ./src/scripts/x-video-fullscreen/index.ts



(function () {
  'use strict';

  const DOUBLE_CLICK_MS = 400;
  const COOLDOWN_MS = 500;
  const MAX_DISTANCE = 12;
  const FALLBACK_VOLUME = 0.25;
  const SEEK_SECONDS = 5;
  const PLAYER = '[data-testid="videoPlayer"]';
  const COMPONENT = '[data-testid="videoComponent"]';
  const MINI = '[data-testid^="video-player-mini-ui-"]';
  const MEDIA_LINK = 'a[href*="/photo/"], a[href*="/video/"]';
  const TILE = `[data-testid="tweetPhoto"], ${MEDIA_LINK}`;
  const SCRUBBER = '[data-testid="scrubber"]';
  const CONTROLS = `input, select, textarea, [role="slider"], [role="menu"], [role^="menuitem"], ${SCRUBBER}`;
  installImageViewer();
  installHomeSidebar();
  let pending;
  let pressedOnSurface = false;
  let cooldownUntil = 0;
  let fullscreenVideo;
  let expanded;
  let cleanupPlayer;
  function activeSurface() {
    return document.fullscreenElement || expanded;
  }
  function enableVideoControls(video) {
    const hadControls = video.controls;
    const style = document.createElement('style');
    style.textContent = `
      video:fullscreen, video[data-x-expanded] {
        object-fit: contain !important; pointer-events: auto !important; background: black !important;
      }
      video[data-x-expanded] {
        position: fixed !important; inset: 0 !important; width: 100% !important; height: 100% !important;
        margin: 0 !important; padding: 0 !important; border: 0 !important; transform: none !important;
      }
    `;
    document.head.append(style);
    video.controls = true;
    return () => {
      style.remove();
      video.controls = hadControls;
    };
  }

  // X 在全屏动画期间可能异步写回上一次的静音状态。
  // 只在切换期间纠正，用户操作音量时立即让出控制权。
  function setSound(video, enabled) {
    function applySound() {
      var _activeSurface;
      if (!video.isConnected || !!((_activeSurface = activeSurface()) !== null && _activeSurface !== void 0 && _activeSurface.contains(video)) !== enabled) return;
      if (enabled && video.volume === 0) video.volume = FALLBACK_VOLUME;
      if (video.muted === enabled) video.muted = !enabled;
    }
    function stop() {
      video.removeEventListener('volumechange', applySound);
      document.removeEventListener('pointerdown', stop, true);
      document.removeEventListener('keydown', stop, true);
    }
    applySound();
    video.addEventListener('volumechange', applySound);
    document.addEventListener('pointerdown', stop, true);
    document.addEventListener('keydown', stop, true);
    window.setTimeout(stop, COOLDOWN_MS);
  }

  // 首页滚动时 X 会复用或重新挂载播放器。
  function muteHomeVideo(event) {
    var _activeSurface2;
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || !video.closest(`${PLAYER}, ${COMPONENT}, ${TILE}`)) return;
    if (location.pathname !== '/home' && location.pathname !== '/') return;
    if (!((_activeSurface2 = activeSurface()) !== null && _activeSurface2 !== void 0 && _activeSurface2.contains(video))) video.muted = true;
  }
  document.addEventListener('loadstart', muteHomeVideo, true);
  document.addEventListener('play', muteHomeVideo, true);
  function enablePlayerKeys(video) {
    // 全屏按钮可能随控制栏一起卸载。把焦点交给稳定的 video，让其他按键仍能冒泡到 X 播放器。
    const addedTabIndex = !video.hasAttribute('tabindex');
    if (addedTabIndex) video.tabIndex = -1;
    video.focus({
      preventScroll: true
    });
    function onKey(event) {
      var _activeSurface3;
      if (!((_activeSurface3 = activeSurface()) !== null && _activeSurface3 !== void 0 && _activeSurface3.contains(video)) || event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      if (expanded === video && event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeExpanded(video);
        return;
      }

      // 用户主动聚焦进度条、音量、菜单或输入框后，保留对应控件自己的键盘操作。
      const target = event.target;
      if (target !== video && target !== document.fullscreenElement && target !== document.body && target !== document.documentElement && target !== document) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;

      // 只处理一次，避免 X 也响应同一个方向键导致进度跳两次。
      event.preventDefault();
      event.stopImmediatePropagation();
      const delta = event.key === 'ArrowLeft' ? -SEEK_SECONDS : SEEK_SECONDS;
      video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta));
    }
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      if (addedTabIndex && video.tabIndex === -1) video.removeAttribute('tabindex');
    };
  }
  function onPopoverToggle(event) {
    if (expanded && event.target === expanded && !expanded.matches(':popover-open')) closeExpanded(expanded);
  }
  function closeExpanded(video) {
    if (expanded !== video) return;
    expanded = undefined;
    video.removeEventListener('toggle', onPopoverToggle);
    if (video.matches(':popover-open')) video.hidePopover();
    video.removeAttribute('popover');
    video.removeAttribute('data-x-expanded');
    onExit();
  }
  function onExit() {
    var _activeSurface4;
    if (fullscreenVideo && !((_activeSurface4 = activeSurface()) !== null && _activeSurface4 !== void 0 && _activeSurface4.contains(fullscreenVideo))) {
      var _cleanupPlayer;
      setSound(fullscreenVideo, false);
      fullscreenVideo = undefined;
      (_cleanupPlayer = cleanupPlayer) === null || _cleanupPlayer === void 0 || _cleanupPlayer();
      cleanupPlayer = undefined;
    }
  }
  document.addEventListener('fullscreenchange', onExit);
  function trackFullscreen(video) {
    const src = video.currentSrc || video.src;
    let requested = true;
    function activate() {
      fullscreenVideo = video;
      const restoreControls = activeSurface() === video ? enableVideoControls(video) : undefined;
      const restoreKeys = enablePlayerKeys(video);
      setSound(video, true);
      cleanupPlayer = () => {
        requested = false;
        restoreControls === null || restoreControls === void 0 || restoreControls();
        restoreKeys();
        finishHistory();
      };
    }
    async function reopen() {
      if (!video.isConnected || src && src !== (video.currentSrc || video.src) || activeSurface()) {
        finishHistory();
        return;
      }
      requested = true;
      try {
        await video.requestFullscreen();
        if (!requested || document.fullscreenElement !== video) {
          if (document.fullscreenElement === video) void document.exitFullscreen();
          return;
        }
      } catch {
        // 浏览器前进通常没有全屏所需的用户激活。用顶层弹出层放大原视频，保留进度。
        if (!requested) return;
        if (!video.isConnected || !video.showPopover || video.hasAttribute('popover') || activeSurface()) {
          finishHistory();
          return;
        }
        video.setAttribute('popover', 'manual');
        video.setAttribute('data-x-expanded', '');
        try {
          video.showPopover();
        } catch {
          video.removeAttribute('popover');
          video.removeAttribute('data-x-expanded');
          finishHistory();
          return;
        }
        expanded = video;
        video.addEventListener('toggle', onPopoverToggle);
      }
      activate();
    }
    const finishHistory = trackMedia(reopen, () => {
      var _document$fullscreenE;
      requested = false;
      if (expanded === video) closeExpanded(video);else if ((_document$fullscreenE = document.fullscreenElement) !== null && _document$fullscreenE !== void 0 && _document$fullscreenE.contains(video)) toggleFullscreen(video, video);
    });
    activate();
  }
  function containsPoint(rect, event) {
    return rect.width > 0 && rect.height > 0 && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
  }
  function getSurface(target, event) {
    var _player$querySelector;
    const fullscreen = activeSurface();
    if (fullscreen instanceof HTMLVideoElement && fullscreen === fullscreenVideo && target === fullscreen) {
      // 浏览器原生控制栏的事件目标也是 video。
      if (fullscreen.controls && event.clientY >= fullscreen.getBoundingClientRect().bottom - 60) return;
      return {
        player: fullscreen,
        video: fullscreen,
        scope: fullscreen
      };
    }
    if (target.closest(CONTROLS)) return;
    const container = target.closest(PLAYER) || target.closest(COMPONENT);
    let scope = container || target.closest(TILE);
    let video = container === null || container === void 0 ? void 0 : container.querySelector('video');
    // 分栏卡片的链接和播放器可能互为兄弟。只在当前帖内按落点匹配，不能选到相邻视频。
    if (!video && (scope || target.closest(MINI) || target instanceof HTMLVideoElement)) {
      scope = target.closest('article, [data-testid="tweet"]') || scope;
      video = scope && Array.from(scope.querySelectorAll('video')).find(item => containsPoint(item.getBoundingClientRect(), event));
    }
    if (!scope || !video || fullscreen && !fullscreen.contains(video)) return;
    const player = video.closest(PLAYER) || video.closest(COMPONENT) || video;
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
  function toggleFullscreen(player, video) {
    if (expanded === video && !document.fullscreenElement) return closeExpanded(video);
    const entering = !document.fullscreenElement;
    const paused = video.paused;
    function restorePlayback() {
      var _document$fullscreenE2;
      if (!video.isConnected || !!((_document$fullscreenE2 = document.fullscreenElement) !== null && _document$fullscreenE2 !== void 0 && _document$fullscreenE2.contains(video)) !== entering) return;
      if (video.ended || video.paused === paused) return;
      if (paused) video.pause();else video.play().catch(error => console.warn('[X 视频双击全屏] 恢复播放失败', error));
    }

    // 等浏览器确认切换成功后再开声，避免请求失败时在首页外放。
    function onFullscreenChange() {
      var _document$fullscreenE3;
      if (!!((_document$fullscreenE3 = document.fullscreenElement) !== null && _document$fullscreenE3 !== void 0 && _document$fullscreenE3.contains(video)) !== entering) return;
      if (entering) {
        trackFullscreen(video);
      }
      restorePlayback();
      // X 会在全屏后的下一帧重新渲染控制栏。
      requestAnimationFrame(restorePlayback);
    }
    document.addEventListener('fullscreenchange', onFullscreenChange, {
      once: true
    });
    window.setTimeout(() => document.removeEventListener('fullscreenchange', onFullscreenChange), 2000);

    // 退出时无需等待隐藏的控制栏重新挂载。
    if (!entering) {
      // 即使是点击 X 原生按钮进入的全屏，也在双击退出后静音。
      fullscreenVideo = video;
      document.exitFullscreen().catch(error => console.warn('[X 视频双击全屏] 退出全屏失败', error));
      return;
    }
    const button = player.querySelector('[aria-label="全屏"], [aria-label="全螢幕"], [aria-label="Full screen" i], [aria-label="Fullscreen" i]');
    if (button) {
      // 画面上的 mousedown 已被拦截，单独调用 click() 不会像鼠标点击那样聚焦按钮。
      button.focus({
        preventScroll: true
      });
      button.click();
    } else {
      // 迷你播放器没有全屏按钮，只放大视频本身，避免把旁边的图片和跳转链接带入全屏。
      const compact = !player.matches(PLAYER) || player.querySelector(MINI) || !player.querySelector(SCRUBBER) && video.closest(TILE);
      const surface = compact && typeof video.requestFullscreen === 'function' ? video : player;
      surface.requestFullscreen().catch(error => console.warn('[X 视频双击全屏] 进入全屏失败', error));
    }
  }
  function handleClick(event) {
    const target = event.target;
    if (!event.isTrusted || !event.detail || event.button !== 0 || !(target instanceof Element) || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    const surface = getSurface(target, event);
    // X 在 mouseup 时就会切换播放。放行从进度条等控件开始的拖动。
    if (event.type === 'mousedown') {
      pressedOnSurface = !!surface;
      // 控制栏由 React 异步挂载，首击时就通知播放器显示它。
      if (surface && !pending && !activeSurface() && !surface.player.querySelector(SCRUBBER)) {
        target.dispatchEvent(new MouseEvent('mousemove', {
          bubbles: true,
          view: window,
          clientX: event.clientX,
          clientY: event.clientY,
          movementX: 1
        }));
      }
    }
    if ((event.type === 'mouseup' || event.type === 'click') && !pressedOnSurface) return;
    if (!surface) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== 'click' || event.timeStamp < cooldownUntil) return;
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
    if (pending && pending.video === video && time - pending.time <= DOUBLE_CLICK_MS && Math.hypot(x - pending.x, y - pending.y) <= MAX_DISTANCE) {
      window.clearTimeout(pending.timer);
      pending = undefined;
      cooldownUntil = time + COOLDOWN_MS;
      toggleFullscreen(player, video);
      return;
    }

    // 首击可能触发播放、取消静音或路由跳转。确认是单击后再交给 X 处理。
    const directFullscreen = activeSurface() === video;
    const timer = window.setTimeout(() => {
      var _pending;
      if (((_pending = pending) === null || _pending === void 0 ? void 0 : _pending.timer) === timer) pending = undefined;
      if (!target.isConnected || !scope.contains(video) || !scope.contains(target)) return;
      if (directFullscreen) {
        if (activeSurface() !== video) return;
        if (video.paused) video.play().catch(error => console.warn('[X 视频双击全屏] 播放失败', error));else video.pause();
        return;
      }
      for (const type of ['mousedown', 'mouseup', 'click']) {
        target.dispatchEvent(new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          view: window,
          detail: 1,
          clientX: x,
          clientY: y,
          buttons: type === 'mousedown' ? 1 : 0
        }));
      }
    }, DOUBLE_CLICK_MS);
    pending = {
      video,
      x,
      y,
      time,
      timer
    };
  }
  for (const type of ['mousedown', 'mouseup', 'click', 'dblclick']) {
    document.addEventListener(type, handleClick, true);
  }
})();
/******/ })()
;