// 参考 X/Twitter - Image Viewer 1.0.4（MIT）的原图地址和同帖图片收集逻辑。
// https://greasyfork.org/scripts/602092
import { trackMedia } from './media-history';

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
  let image: HTMLImageElement | HTMLVideoElement = document.createElement('img');
  const status = document.createElement('output');
  dialog.append(style, image, status);

  function button(label: string, icon: string, position: string, action: () => void)
  {
    const control = document.createElement('button');
    control.type = 'button';
    control.title = label;
    control.setAttribute('aria-label', label);
    control.textContent = icon;
    control.style.cssText = position;
    control.onclick = action;
    dialog.append(control);
  }

  let scale = 1, x = 0, y = 0;
  let drag: { x: number; y: number } | undefined;
  let moved = false;
  function transform()
  {
    const limitX = Math.max(0, (image.offsetWidth * scale - dialog.clientWidth) / 2);
    const limitY = Math.max(0, (image.offsetHeight * scale - dialog.clientHeight) / 2);
    x = Math.max(-limitX, Math.min(limitX, x));
    y = Math.max(-limitY, Math.min(limitY, y));
    image.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`;
    image.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
  }

  function render(next: number)
  {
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
    if (image instanceof HTMLVideoElement)
    {
      image.muted = true;
      image.loop = true;
      image.autoplay = true;
      image.playsInline = true;
      image.setAttribute('aria-label', photo.alt);
      if (photo.preview) image.poster = photo.preview;
      image.onerror = () =>
      {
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
    original.onload = () =>
    {
      if (dialog.open && image === media) image.src = original.src;
    };
    original.src = photo.original;
  }

  function releaseVideo()
  {
    if (!(image instanceof HTMLVideoElement)) return;
    image.onerror = null;
    image.pause();
    image.removeAttribute('src');
    image.load();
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

  function close()
  {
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

  function onKey(event: KeyboardEvent)
  {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape') close();
    else if (event.key === 'ArrowLeft' && items.length > 1) render(index - 1);
    else if (event.key === 'ArrowRight' && items.length > 1) render(index + 1);
    else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].indexOf(event.key) === -1 &&
             (event.key !== ' ' || event.target instanceof HTMLButtonElement)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  button('关闭', '×', 'top:16px; right:16px', close);
  if (items.length > 1)
  {
    button('上一张', '‹', 'left:16px; top:calc(50% - 22px)', () => render(index - 1));
    button('下一张', '›', 'right:16px; top:calc(50% - 22px)', () => render(index + 1));
  }
  dialog.oncancel = event =>
  {
    event.preventDefault();
    close();
  };
  dialog.onclick = event =>
  {
    event.stopPropagation();
    if (event.target === dialog && !moved) close();
    if (event.target !== image || moved) return;
    scale = scale > 1 ? 1 : 2;
    transform();
  };
  dialog.onwheel = event =>
  {
    if (event.ctrlKey) return;
    event.preventDefault();
    if (event.target !== image) return;
    scale = Math.max(1, Math.min(8, scale * (event.deltaY < 0 ? 1.2 : 1 / 1.2)));
    transform();
  };
  dialog.onpointerdown = event =>
  {
    moved = false;
    if (event.target !== image || event.button !== 0) return;
    image.setPointerCapture(event.pointerId);
    if (scale > 1) drag = { x: event.clientX - x, y: event.clientY - y };
  };
  dialog.onpointermove = event =>
  {
    if (!drag) return;
    if (!moved && Math.hypot(event.clientX - drag.x - x, event.clientY - drag.y - y) < 4) return;
    moved = true;
    x = event.clientX - drag.x;
    y = event.clientY - drag.y;
    transform();
  };
  dialog.onlostpointercapture = () => { drag = undefined; };

  function open()
  {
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

export function installImageViewer()
{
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
