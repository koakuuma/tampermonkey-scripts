import { PHOTO, type Photo, getGallery, getHit } from './gallery-media';
import { galleryStyle } from './gallery-style';
import { rememberPosition, trackMedia } from './media-history';
import { galleryGestures } from './gallery-gestures';
import { createPhotoQueue } from './photo-preload';
import { onPreferenceChange, preloadDistance } from './playback-settings';
import { counter } from '../../ui/counter';
import { motion } from '../../ui/base';
import { presentDialog } from '../../ui/dialogs';

const timing = { zoom: 300, wheel: 140, open: motion.enter, close: motion.exit, page: 360 };
const ease = motion.ease;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let dismissViewer: (() => void) | undefined;

function showGallery(items: Photo[], index: number, source: Element)
{
  // 保留页面滚动条，避免时间线因可用宽度变化而重新计算帖子高度。
  const anchor = source.closest(PHOTO) || source;
  let restorePosition: () => void;
  let release: () => void;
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
  let image: HTMLImageElement | HTMLVideoElement;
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
  let zoom: Animation | undefined;
  let transition: Animation | undefined;
  let slide: Animation | undefined;
  let preferences: AbortController | undefined;
  const updatePreload = () => originals.select(index, preloadDistance());
  const originals = createPhotoQueue(items, (i, url) =>
  {
    if (!dialog.open || dialog.hasAttribute('data-closing')) return;
    if (index === i && image instanceof HTMLImageElement)
    {
      error.hidden = true;
      status.hidden = items.length <= 1;
      image.src = url;
    }
    if (neighbor?.index === i && neighbor.media instanceof HTMLImageElement) neighbor.media.src = url;
  });
  let neighbor: ReturnType<typeof makePane> | undefined;
  let swipeX = 0;
  let pullScale = 1;
  let veilMotion: Animation | undefined;

  function makePane(i: number)
  {
    const photo = items[i];
    const media = photo.animated ? document.createElement('video') : document.createElement('img');
    media.draggable = false;
    media.style.transform = 'translate(-50%, -50%)';
    const pane = document.createElement('div');
    pane.className = 'media-slide';
    pane.dataset.index = String(i);
    pane.append(media);
    if (media instanceof HTMLVideoElement)
    {
      media.muted = true;
      media.playsInline = true;
      media.setAttribute('aria-label', photo.alt);
      if (photo.preview) media.poster = photo.preview;
    }
    else
    {
      media.alt = photo.alt || '帖子配图';
      media.src = originals.get(i) || photo.preview;
    }
    return { index: i, pane, media };
  }

  function motionEnabled()
  {
    return !reducedMotion.matches && !document.hidden && typeof dialog.animate === 'function';
  }

  function paint()
  {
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
    const size = Math.min(pullScale, Math.max(rect.width / dialog.clientWidth, rect.height / dialog.clientHeight));
    return `translate(${dx}px, ${dy}px) scale(${size})`;
  }

  function removeSlide(pane: Element)
  {
    const media = pane.querySelector('img, video');
    if (media instanceof HTMLVideoElement || media instanceof HTMLImageElement)
    {
      media.onerror = null;
      media.getAnimations?.().forEach(animation => animation.cancel());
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
    if (!pane.hidden || image.parentElement !== pane || !dialog.open || dialog.hasAttribute('data-closing')) return;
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

  function render(next: number, initial = false, swiped = false)
  {
    if (dialog.hasAttribute('data-closing')) return;
    const direction = Math.sign(next - index);
    index = (next + items.length) % items.length;
    const photo = items[index];
    zoom?.cancel();
    if (image?.parentElement?.hidden) removeSlide(image.parentElement);
    if (initial) clearTrack();
    else image.setAttribute('aria-hidden', 'true');
    const { pane, media } = swiped && neighbor ? neighbor : makePane(index);
    neighbor = undefined;
    if (!swiped)
    {
      pane.hidden = true;
      track.append(pane);
    }
    image = media;
    scale = 1;
    x = y = 0;
    paint();
    error.hidden = true;
    status.hidden = items.length <= 1;
    if (!status.hidden)
    {
      status.title = `${index + 1} / ${items.length}`;
      count.set(index + 1, !initial);
    }
    stage.setAttribute('aria-busy', 'true');
    if (swiped)
    {
      // 手指松开时沿用相邻页已显示的位置，避免重新载入或从屏幕外重播动画。
      stage.removeAttribute('aria-busy');
      pane.style.left = '0';
      for (const other of Array.from(track.children))
        if (other instanceof HTMLElement && other !== pane) other.style.left = -direction * 100 + '%';
      settle(pane, swipeX + direction * dialog.clientWidth);
    }
    else
    {
      media.addEventListener(photo.animated ? 'loadeddata' : 'load', () => reveal(pane, direction), { once: true });
    }
    media.onerror = () =>
    {
      if (media !== image || !dialog.open) return;
      stage.removeAttribute('aria-busy');
      clearTrack(pane);
      status.hidden = true;
      error.hidden = false;
      error.textContent = photo.animated ? 'GIF 加载失败' : '图片加载失败';
    };
    if (media instanceof HTMLVideoElement)
    {
      media.preload = 'auto';
      media.loop = true;
      media.autoplay = true;
      media.src = photo.original;
    }
    else if (!swiped && media.complete && media.naturalWidth) reveal(pane, direction);
    updatePreload();
  }

  function settle(pane: HTMLElement, offset: number)
  {
    track.style.transform = '';
    swipeX = 0;
    if (!motionEnabled() || !offset) return clearTrack(pane);
    slide = track.animate([
      { transform: `translateX(${offset}px)` }, { transform: 'translateX(0px)' },
    ], { duration: 250, easing: ease });
    slide.onfinish = event => { if (event.target === slide) clearTrack(pane); };
  }

  function swipe(distance: number)
  {
    const width = dialog.clientWidth;
    swipeX = Math.max(-width, Math.min(width, distance));
    if (items.length === 1) swipeX *= .16;
    else if (distance)
    {
      const direction = distance < 0 ? 1 : -1;
      const i = (index + direction + items.length) % items.length;
      if (neighbor?.index !== i)
      {
        if (neighbor) removeSlide(neighbor.pane);
        neighbor = makePane(i);
        track.append(neighbor.pane);
      }
      neighbor.pane.style.left = direction * 100 + '%';
    }
    track.style.transform = `translateX(${swipeX}px)`;
  }

  function pull(dx: number, dy: number)
  {
    const amount = Math.min(1, Math.hypot(dx, dy) / Math.max(1, dialog.clientHeight * .48));
    pullScale = 1 - amount * .58;
    stage.style.transform = `translate(${dx}px, ${dy}px) scale(${pullScale})`;
    veil.style.opacity = String(1 - amount * .95);
    dialog.setAttribute('data-pulling', '');
  }

  function releasePull()
  {
    const transform = stage.style.transform;
    const opacity = veil.style.opacity;
    stage.style.transform = '';
    veil.style.opacity = '';
    dialog.removeAttribute('data-pulling');
    pullScale = 1;
    if (!motionEnabled() || !transform) return;
    const timing = { duration: 260, easing: 'cubic-bezier(.2,.82,.24,1)' };
    transition = stage.animate([{ transform }, { transform: 'none' }], timing);
    veilMotion = veil.animate([{ opacity }, { opacity: 1 }], timing);
  }

  function unmount()
  {
    if (!dialog.isConnected) return;
    transition?.cancel();
    veilMotion?.cancel();
    stage.style.transform = track.style.transform = veil.style.opacity = '';
    pullScale = 1;
    dialog.removeAttribute('data-pulling');
    dismissViewer = undefined;
    if (image.parentElement?.hidden) removeSlide(image.parentElement);
    clearTrack();
    count.el.animated = false;
    release();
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
    gestures.cancel();
    transition?.finish();
    veilMotion?.finish();
    slide?.finish();
    image.getAnimations?.().forEach(animation => animation.finish());
    count.el.animated = false;
  }

  function close()
  {
    if (!dialog.isConnected || dialog.hasAttribute('data-closing')) return;
    dialog.setAttribute('data-closing', '');
    gestures.cancel();
    preferences?.abort();
    originals.stop();
    finishHistory();
    if (!dialog.open || !motionEnabled() || location.href !== originalUrl) return unmount();
    const from = getComputedStyle(stage);
    const current = { transform: from.transform, opacity: from.opacity };
    transition?.cancel();
    const opacity = getComputedStyle(veil).opacity;
    veilMotion?.cancel();
    veilMotion = veil.animate([{ opacity }, { opacity: 0 }], { duration: timing.close, easing: ease, fill: 'forwards' });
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
    if (event.target === dialog && !gestures.moved()) close();
  };
  const gestures = galleryGestures(dialog, {
    ready: () => dialog.open && !dialog.hasAttribute('data-closing') && !image.parentElement?.hidden,
    start()
    {
      if (zoom?.playState === 'running')
      {
        const matrix = new DOMMatrixReadOnly(getComputedStyle(image).transform);
        scale = matrix.a;
        x = matrix.e + image.offsetWidth / 2;
        y = matrix.f + image.offsetHeight / 2;
        paint();
      }
      zoom?.cancel();
      transition?.cancel();
      veilMotion?.cancel();
      clearTrack(image.parentElement!);
      neighbor = undefined;
      return { scale, x, y };
    },
    pan(next, left, top)
    {
      scale = next;
      const { limitX, limitY } = panLimits();
      x = Math.max(-limitX, Math.min(limitX, left));
      y = Math.max(-limitY, Math.min(limitY, top));
      paint();
    },
    swipe,
    pull,
    release(mode, commit)
    {
      if (mode === 'page')
      {
        if (commit && neighbor && swipeX) render(index - Math.sign(swipeX), false, true);
        else
        {
          neighbor = undefined;
          settle(image.parentElement!, swipeX);
        }
      }
      if (mode === 'dismiss')
      {
        if (commit) close();
        else releasePull();
      }
    },
    zoom()
    {
      x = y = 0;
      zoomTo(scale > 1 ? 1 : 2, timing.zoom);
    },
  });
  dialog.onwheel = event =>
  {
    if (event.ctrlKey) return;
    event.preventDefault();
    if (event.target !== image || !event.deltaY || dialog.hasAttribute('data-closing')) return;
    zoomTo(Math.max(1, Math.min(8, scale * (event.deltaY < 0 ? 1.2 : 1 / 1.2))), timing.wheel);
  };

  function open()
  {
    transition?.cancel();
    veilMotion?.cancel();
    stage.style.transform = track.style.transform = veil.style.opacity = '';
    pullScale = 1;
    dialog.removeAttribute('data-pulling');
    dialog.removeAttribute('data-closing');
    restorePosition = rememberPosition(anchor);
    if (!dialog.open) release = presentDialog(dialog, close, true);
    preferences?.abort();
    preferences = new AbortController();
    onPreferenceChange('preload', updatePreload, preferences.signal);
    dismissViewer = close;
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onVisibility);
    render(index, true);
    if (motionEnabled())
    {
      veilMotion = veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: timing.close, easing: ease });
      transition = stage.animate([{ transform: sourceTransform(), opacity: .3 }, { transform: 'none', opacity: 1 }],
        { duration: timing.open, easing: ease });
    }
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
