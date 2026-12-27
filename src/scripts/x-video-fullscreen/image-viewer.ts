// 参考 X/Twitter - Image Viewer 1.0.4（MIT）的原图地址和同帖图片收集逻辑。
// https://greasyfork.org/scripts/602092
import { trackMedia } from './media-history';
import { counter } from '../../ui/counter';
import { motion } from '../../ui/base';

const timing = { zoom: 300, wheel: 140, open: motion.enter, close: motion.exit, page: 360 };
const ease = motion.ease;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let dismissViewer: (() => void) | undefined;

const PHOTO = '[data-testid="tweetPhoto"], a[href*="/photo/"]';
const POST = 'article, [data-testid="tweet"]';
const EXCLUDE = '[data-testid="videoPlayer"], [data-testid="videoComponent"], [data-testid="playButton"], video';
const PLAYER = '[data-testid="videoPlayer"], [data-testid="videoComponent"]';
const GIF_THUMB = 'https://pbs.twimg.com/tweet_video_thumb/';
const GIF_VIDEO = 'https://video.twimg.com/tweet_video/';
const MEDIA = ':is(img, video, [style*="tweet_video_thumb/"])';

interface Photo
{
  id: string;
  preview: string;
  original: string;
  alt: string;
  animated?: boolean;
}

function thumbnail(element: Element)
{
  if (element instanceof HTMLImageElement) return element.currentSrc || element.src;
  if (element instanceof HTMLVideoElement) return element.poster;
  return element instanceof HTMLElement ? element.style.backgroundImage.split('"')[1] || '' : '';
}

// X 的 GIF 通常是静音 MP4。未播放的相邻卡片可能只有封面，没有 video。
function readGif(element: Element): Photo | undefined
{
  const video = element instanceof HTMLVideoElement ? element : null;
  const src = video?.currentSrc || video?.src || video?.querySelector('source')?.src || '';
  let preview = thumbnail(element);
  // 同一卡片内的 blob 播放器和独立封面共用媒体 ID，防止重复收录或复用已失效的 blob。
  if (video && !preview.startsWith(GIF_THUMB))
  {
    const card = video.closest(PHOTO) || video.closest(PLAYER);
    const cover = card?.querySelector('img[src*="tweet_video_thumb/"], [style*="tweet_video_thumb/"]');
    if (cover) preview = thumbnail(cover);
  }
  const thumb = preview.startsWith(GIF_THUMB);
  const direct = src.startsWith(GIF_VIDEO);
  if (thumb || direct)
  {
    const path = direct ? src.slice(GIF_VIDEO.length) : preview.slice(GIF_THUMB.length);
    const id = path.split('?')[0].split('.')[0].split(':')[0];
    if (!id || id.indexOf('/') !== -1) return;
    return {
      id: 'gif:' + id, preview, original: direct ? src : GIF_VIDEO + id + '.mp4',
      alt: 'GIF', animated: true,
    };
  }

  // 普通短视频也可能循环播放或使用迷你控制栏，必须有明确的 GIF 标记。
  const player = video?.closest('[data-testid="videoPlayer"]') || video?.closest(PLAYER) || video?.closest(PHOTO);
  if (!src || !player) return;
  const badge = player.querySelector('[data-testid^="video-player-mini-ui-"]') || player;
  const marked = player.querySelector('[aria-label="GIF" i], [aria-label$=" GIF" i], [data-testid="video-player-mini-ui-GIF" i]');
  if (!marked && badge.textContent?.trim().toUpperCase() !== 'GIF' &&
      !Array.from(badge.querySelectorAll('span')).some(span => span.textContent?.trim() === 'GIF')) return;
  return { id: 'gif:' + src, preview, original: src, alt: 'GIF', animated: true };
}

function readMedia(element: Element)
{
  if (element instanceof HTMLImageElement && !element.closest(EXCLUDE))
  {
    const photo = readPhoto(element);
    if (photo) return photo;
  }
  return readGif(element);
}

function readPhoto(image: HTMLImageElement): Photo | undefined
{
  const preview = image.currentSrc || image.src;
  if (!preview.startsWith('https://pbs.twimg.com/media/')) return;
  const url = new URL(preview);

  // 兼容 /media/ID.jpg:small 和 /media/ID?format=jpg&name=small。
  const [id, extension] = url.pathname.slice('/media/'.length).split(':')[0].split('.');
  if (!id || id.indexOf('/') !== -1) return;
  url.pathname = '/media/' + id;
  url.searchParams.set('format', url.searchParams.get('format') || extension || 'jpg');
  url.searchParams.set('name', 'orig');
  return { id, preview, original: url.href, alt: image.alt };
}

function postPath(element: Element)
{
  return element.closest<HTMLAnchorElement>('a[href*="/status/"]')?.pathname.split('/photo/')[0].split('/video/')[0];
}

function getHit(target: Element)
{
  const tile = target.closest(PHOTO) || target.closest(PLAYER);
  const control = target.closest('button, [role="button"], [role="slider"], [data-testid="scrubber"]');
  if (control && tile && tile !== control && tile.contains(control)) return;
  if (!tile && !(target instanceof HTMLImageElement && target.closest(POST))) return;
  const candidates = tile ? Array.from(tile.querySelectorAll(MEDIA)) : [target];
  if (tile?.matches(MEDIA)) candidates.push(tile);
  const video = tile?.querySelector('video');
  if (video)
  {
    const clicked = readGif(video);
    return clicked ? { element: video, clicked } : undefined;
  }
  const hasPlayer = tile?.querySelector(EXCLUDE);
  for (const element of candidates)
  {
    const clicked = hasPlayer ? readGif(element) : readMedia(element);
    if (clicked) return { element, clicked };
  }
}

function getGallery(element: Element, clicked: Photo)
{
  const post = element.closest(POST);
  if (!post) return { items: [clicked], index: 0 };
  const path = postPath(element);
  const photos = new Map<string, Photo>();
  for (const item of post.querySelectorAll(MEDIA))
  {
    if (item.closest(POST) !== post || postPath(item) !== path) continue;
    const photo = readMedia(item);
    if (photo && (!photos.has(photo.id) || item instanceof HTMLVideoElement)) photos.set(photo.id, photo);
  }
  photos.set(clicked.id, clicked);
  const items = Array.from(photos.values());
  return { items, index: items.indexOf(clicked) };
}

function showGallery(items: Photo[], index: number, source: Element)
{
  // 保留页面滚动条，避免时间线因可用宽度变化而重新计算帖子高度。
  const anchor = source.closest(PHOTO) || source;
  let originalTop: number, originalX: number, originalY: number;
  const originalUrl = location.href;
  const dialog = document.createElement('dialog');
  dialog.id = 'x-media-photo-viewer';
  dialog.setAttribute('aria-label', '图片查看器');
  const style = document.createElement('style');
  style.textContent = `
    #x-media-photo-viewer {
      --control-gap: clamp(10px, 2vw, 20px);
      position: fixed; inset: 0; box-sizing: border-box; width: auto; height: auto;
      max-width: 100%; max-height: 100%; min-width: 0; min-height: 0;
      margin: 0; padding: 0; border: 0; contain: strict;
      overflow: clip; overscroll-behavior: contain; touch-action: none;
      background: transparent; color: white; font: 14px system-ui, sans-serif;
      user-select: none; cursor: zoom-out;
    }
    #x-media-photo-viewer::backdrop { background: rgba(0, 0, 0, .94); }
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
      #x-media-photo-viewer::backdrop, #x-media-photo-viewer button, #x-media-photo-viewer output {
        transition: opacity ${timing.close}ms ${ease}, background-color .16s, border-color .16s;
      }
      #x-media-photo-viewer[data-closing]::backdrop, #x-media-photo-viewer[data-closing] button,
      #x-media-photo-viewer[data-closing] output { opacity: 0; }
      @starting-style { #x-media-photo-viewer::backdrop { opacity: 0; } }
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
  const stage = document.createElement('div');
  stage.className = 'media-stage';
  const track = document.createElement('div');
  track.className = 'media-track';
  let image: HTMLImageElement | HTMLVideoElement;
  const status = document.createElement('output');
  const count = counter('', String(items.length).length);
  status.append(count.el, ' / ' + items.length);
  const error = document.createElement('output');
  error.hidden = true;
  error.textContent = 'GIF 加载失败';
  stage.append(track);
  dialog.append(style, stage, status, error);

  const icons = {
    close: 'M5.5 5.5 L18.5 18.5 M18.5 5.5 L5.5 18.5',
    previous: 'M15.5 5 L8.5 12 L15.5 19',
    next: 'M8.5 5 L15.5 12 L8.5 19',
  };

  function button(label: string, name: keyof typeof icons, action: () => void)
  {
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
    control.onpointermove = event =>
    {
      if (event.pointerType !== 'mouse' || !motionEnabled()) return;
      control.style.setProperty('--spot-x', event.offsetX + 'px');
      control.style.setProperty('--spot-y', event.offsetY + 'px');
    };
    control.onclick = action;
    dialog.append(control);
  }

  let scale = 1, x = 0, y = 0;
  let drag: { x: number; y: number; limitX: number; limitY: number } | undefined;
  let moved = false;
  let zoom: Animation | undefined;
  let transition: Animation | undefined;
  let frame = 0;
  let slide: Animation | undefined;
  const originals = new Map<string, HTMLImageElement>();

  function preload(photo: Photo, current: boolean)
  {
    let original = originals.get(photo.id);
    if (!original)
    {
      original = new Image();
      original.decoding = 'async';
      original.fetchPriority = current ? 'high' : 'low';
      originals.set(photo.id, original);
      original.src = photo.original;
    }
    else if (current) original.fetchPriority = 'high';
    return original;
  }

  function stopPreloading()
  {
    // 直接移除离屏图片的请求源，在关闭动画开始时取消尚未完成的下载。
    for (const original of originals.values())
    {
      original.onload = null;
      original.removeAttribute('src');
    }
    originals.clear();
  }

  function motionEnabled()
  {
    return !reducedMotion.matches && !document.hidden;
  }

  function paint()
  {
    frame = 0;
    image.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`;
    image.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
  }

  function panLimits()
  {
    return {
      limitX: Math.max(0, (image.offsetWidth * scale - dialog.clientWidth) / 2),
      limitY: Math.max(0, (image.offsetHeight * scale - dialog.clientHeight) / 2),
    };
  }

  // 连续双击和滚轮反向时，从屏幕上的当前帧继续，不跳到上次动画的终点。
  function zoomTo(next: number, duration: number)
  {
    const from = zoom?.playState === 'running' ? getComputedStyle(image).transform : image.style.transform;
    zoom?.cancel();
    cancelAnimationFrame(frame);
    drag = undefined;
    scale = next;
    const { limitX, limitY } = panLimits();
    x = Math.max(-limitX, Math.min(limitX, x));
    y = Math.max(-limitY, Math.min(limitY, y));
    paint();
    if (motionEnabled() && from !== image.style.transform)
      zoom = image.animate([{ transform: from }, { transform: image.style.transform }], { duration, easing: ease });
  }

  function sourceTransform()
  {
    const rect = anchor.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > innerHeight) return 'scale(.95)';
    const dx = rect.left + rect.width / 2 - dialog.clientWidth / 2;
    const dy = rect.top + rect.height / 2 - dialog.clientHeight / 2;
    const size = Math.min(1, Math.max(rect.width / dialog.clientWidth, rect.height / dialog.clientHeight));
    return `translate(${dx}px, ${dy}px) scale(${size})`;
  }

  function removeSlide(pane: Element)
  {
    const media = pane.querySelector('img, video');
    if (media instanceof HTMLVideoElement || media instanceof HTMLImageElement)
    {
      media.onerror = null;
      media.getAnimations().forEach(animation => animation.cancel());
      if (media instanceof HTMLVideoElement) media.pause();
      media.removeAttribute('src');
      if (media instanceof HTMLVideoElement) media.load();
    }
    pane.remove();
  }

  function clearTrack(keep?: Element)
  {
    slide?.cancel();
    slide = undefined;
    // 上一次滑动可能在下一张加载期间结束，保留仍在等待的隐藏页。
    for (const pane of Array.from(track.children))
      if (pane !== keep && !pane.hasAttribute('hidden')) removeSlide(pane);
  }

  function reveal(pane: HTMLElement, direction: number)
  {
    if (image.parentElement !== pane || !dialog.open || dialog.hasAttribute('data-closing')) return;
    stage.removeAttribute('aria-busy');
    pane.hidden = false;
    if (!direction || !motionEnabled() || track.childElementCount === 1) return clearTrack(pane);

    // 用整页宽度作单位。新图在左侧时，轨道向右滑动。翻页与图片自身的缩放互不干扰。
    const offset = slide && track.clientWidth
      ? new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 / track.clientWidth : 0;
    slide?.cancel();
    const visible = new Map<HTMLElement, number>();
    let start = direction > 0 ? Math.floor(-offset) - 1 : Math.ceil(-offset) + 1;
    for (const child of Array.from(track.children))
    {
      if (!(child instanceof HTMLElement) || child === pane) continue;
      const slot = parseFloat(child.style.left || '0') / 100;
      if (Math.abs(slot + offset) >= 1) removeSlide(child);
      else if (child.dataset.index === pane.dataset.index && (slot + offset) * direction <= 0)
      {
        // 中途反向翻页，从仍在画面里的位置接着滑回。
        start = slot;
        removeSlide(child);
      }
      else visible.set(child, slot);
    }
    for (const [child, slot] of visible) child.style.left = (slot - start) * 100 + '%';
    slide = track.animate([
      { transform: `translateX(${(start + offset) * 100}%)` },
      { transform: 'translateX(0%)' },
    ], { duration: timing.page, easing: 'cubic-bezier(.22,.65,.25,1)' });
    slide.onfinish = event => { if (event.target === slide) clearTrack(pane); };
  }

  function render(next: number, initial = false)
  {
    if (dialog.hasAttribute('data-closing')) return;
    const direction = Math.sign(next - index);
    index = (next + items.length) % items.length;
    const photo = items[index];
    cancelAnimationFrame(frame);
    zoom?.cancel();
    if (image?.parentElement?.hidden) removeSlide(image.parentElement);
    if (initial) clearTrack();
    else image.setAttribute('aria-hidden', 'true');
    const media = photo.animated ? document.createElement('video') : document.createElement('img');
    media.draggable = false;
    const pane = document.createElement('div');
    pane.className = 'media-slide';
    pane.dataset.index = String(index);
    pane.hidden = true;
    pane.append(media);
    track.append(pane);
    image = media;
    scale = 1;
    x = y = 0;
    drag = undefined;
    paint();
    error.hidden = true;
    status.hidden = items.length <= 1;
    if (!status.hidden)
    {
      status.title = `${index + 1} / ${items.length}`;
      count.set(index + 1, !initial);
    }
    stage.setAttribute('aria-busy', 'true');
    media.addEventListener(photo.animated ? 'loadeddata' : 'load', () => reveal(pane, direction), { once: true });
    media.onerror = () =>
    {
      if (media !== image || !dialog.open) return;
      stage.removeAttribute('aria-busy');
      clearTrack(pane);
      status.hidden = true;
      error.hidden = false;
      error.textContent = photo.animated ? 'GIF 加载失败' : '图片加载失败';
    };
    if (image instanceof HTMLVideoElement)
    {
      image.preload = 'auto';
      image.muted = true;
      image.loop = true;
      image.autoplay = true;
      image.playsInline = true;
      image.setAttribute('aria-label', photo.alt);
      if (photo.preview) image.poster = photo.preview;
      image.src = photo.original;
      return;
    }
    image.alt = photo.alt || '帖子配图';
    const original = preload(photo, true);
    // 已预载的原图直接入场，网络较慢时先用时间线上的预览。
    image.src = original.complete && original.naturalWidth ? original.src : photo.preview;
    original.onload = () =>
    {
      if (dialog.open && image === media && !dialog.hasAttribute('data-closing'))
      {
        error.hidden = true;
        status.hidden = items.length <= 1;
        image.src = original.src;
      }
    };
  }

  function restorePosition()
  {
    if (location.href !== originalUrl || document.getElementById(dialog.id)) return;
    // 以点开的配图为准，即使上方的帖子在看图时改变高度，也能回到同一处。
    const delta = anchor.isConnected && anchor.getClientRects().length
      ? anchor.getBoundingClientRect().top - originalTop
      : originalY - window.scrollY;
    if (Math.abs(delta) >= 1 || window.scrollX !== originalX)
      window.scrollTo({ left: originalX, top: window.scrollY + delta, behavior: 'instant' });
  }

  function unmount()
  {
    if (!dialog.isConnected) return;
    transition?.cancel();
    cancelAnimationFrame(frame);
    dismissViewer = undefined;
    if (image.parentElement?.hidden) removeSlide(image.parentElement);
    clearTrack();
    count.el.animated = false;
    if (dialog.open) dialog.close();
    dialog.remove();
    window.removeEventListener('keydown', onKey, true);
    document.removeEventListener('visibilitychange', onVisibility);
    restorePosition();
    // 关闭对话框时的焦点恢复和虚拟列表排版可能在下一帧才生效。
    requestAnimationFrame(restorePosition);
  }

  function onVisibility()
  {
    if (!document.hidden) return;
    if (dialog.hasAttribute('data-closing')) return unmount();
    transition?.finish();
    slide?.finish();
    image.getAnimations().forEach(animation => animation.finish());
    count.el.animated = false;
  }

  function close()
  {
    if (!dialog.isConnected || dialog.hasAttribute('data-closing')) return;
    dialog.setAttribute('data-closing', '');
    stopPreloading();
    finishHistory();
    if (!dialog.open || !motionEnabled() || location.href !== originalUrl) return unmount();
    const from = getComputedStyle(stage);
    const current = { transform: from.transform, opacity: from.opacity };
    transition?.cancel();
    zoomTo(1, timing.close);
    transition = stage.animate([current, { transform: sourceTransform(), opacity: 0 }],
      { duration: timing.close, easing: ease, fill: 'forwards' });
    transition.onfinish = unmount;
  }

  function onKey(event: KeyboardEvent)
  {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' && items.length > 1) render(index - 1);
    else if (event.key === 'ArrowRight' && items.length > 1) render(index + 1);
    else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].indexOf(event.key) === -1 &&
             (event.key !== ' ' || event.target instanceof HTMLButtonElement)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  button('关闭', 'close', close);
  if (items.length > 1)
  {
    button('上一张', 'previous', () => render(index - 1));
    button('下一张', 'next', () => render(index + 1));
  }
  dialog.oncancel = event =>
  {
    event.preventDefault();
    close();
  };
  dialog.onclose = () => { if (!dialog.open) close(); };
  dialog.onclick = event =>
  {
    event.stopPropagation();
    if (event.target === dialog && !moved) close();
  };
  dialog.ondblclick = event =>
  {
    event.stopPropagation();
    if (event.target !== image || moved || event.button !== 0 || dialog.hasAttribute('data-closing')) return;
    event.preventDefault();
    x = y = 0;
    zoomTo(scale > 1 ? 1 : 2, timing.zoom);
  };
  dialog.onwheel = event =>
  {
    if (event.ctrlKey) return;
    event.preventDefault();
    if (event.target !== image || !event.deltaY || dialog.hasAttribute('data-closing')) return;
    zoomTo(Math.max(1, Math.min(8, scale * (event.deltaY < 0 ? 1.2 : 1 / 1.2))), timing.wheel);
  };
  dialog.onpointerdown = event =>
  {
    moved = false;
    if (event.target !== image || event.button !== 0 || dialog.hasAttribute('data-closing')) return;
    image.setPointerCapture(event.pointerId);
    if (scale > 1) drag = { x: event.clientX - x, y: event.clientY - y, ...panLimits() };
  };
  dialog.onpointermove = event =>
  {
    if (!drag) return;
    if (!moved && Math.hypot(event.clientX - drag.x - x, event.clientY - drag.y - y) < 4) return;
    if (!moved && zoom?.playState === 'running')
    {
      // 在缩放中途接手拖动，沿用指针按下时已经显示的比例和位置。
      const matrix = new DOMMatrixReadOnly(getComputedStyle(image).transform);
      scale = matrix.a;
      drag.x += x - (matrix.e + image.offsetWidth / 2);
      drag.y += y - (matrix.f + image.offsetHeight / 2);
      Object.assign(drag, panLimits());
      zoom.cancel();
    }
    moved = true;
    x = Math.max(-drag.limitX, Math.min(drag.limitX, event.clientX - drag.x));
    y = Math.max(-drag.limitY, Math.min(drag.limitY, event.clientY - drag.y));
    if (!frame) frame = requestAnimationFrame(paint);
  };
  dialog.onlostpointercapture = () => { drag = undefined; };

  function open()
  {
    transition?.cancel();
    dialog.removeAttribute('data-closing');
    originalTop = anchor.getBoundingClientRect().top;
    originalX = window.scrollX;
    originalY = window.scrollY;
    if (!dialog.open)
    {
      document.body.append(dialog);
      dialog.showModal();
    }
    dismissViewer = close;
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onVisibility);
    render(index, true);
    // 只预载本次查看的同帖静态原图，不提前下载 GIF 视频流。
    for (const photo of items)
      if (!photo.animated && photo !== items[index]) preload(photo, false);
    if (motionEnabled())
      transition = stage.animate([{ transform: sourceTransform(), opacity: .3 }, { transform: 'none', opacity: 1 }],
        { duration: timing.open, easing: ease });
  }

  open();
  const finishHistory = trackMedia(open, close);
}

export function installImageViewer()
{
  // 在 document-start 就注册，优先于站点的悬停快捷键。若按下被拦截，松开时仍可退出。
  function onEscape(event: KeyboardEvent)
  {
    if (!dismissViewer || (event.key !== 'Escape' && event.code !== 'Escape')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    dismissViewer();
  }
  window.addEventListener('keydown', onEscape, true);
  window.addEventListener('keyup', onEscape, true);

  function handleMedia(event: MouseEvent)
  {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (!(event.target instanceof Element) || document.fullscreenElement || document.getElementById('x-media-photo-viewer')) return;
    const hit = getHit(event.target);
    if (!hit || (event.type !== 'click' && !hit.clicked.animated)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== 'click') return;
    const gallery = getGallery(hit.element, hit.clicked);
    showGallery(gallery.items, gallery.index, hit.element);
  }

  // GIF 也会经过 X 的视频遮罩；在视频脚本和站点处理鼠标抬起之前识别。
  for (const type of ['mousedown', 'mouseup', 'click'] as const)
  {
    window.addEventListener(type, handleMedia, true);
  }
}
