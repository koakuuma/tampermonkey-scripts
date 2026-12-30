// 参考 X/Twitter - Image Viewer 1.0.4（MIT）的原图地址和同帖图片收集逻辑。
// https://greasyfork.org/scripts/602092
export const PHOTO = '[data-testid="tweetPhoto"], a[href*="/photo/"]';
const POST = 'article, [data-testid="tweet"]';
const EXCLUDE = '[data-testid="videoPlayer"], [data-testid="videoComponent"], [data-testid="playButton"], video';
const PLAYER = '[data-testid="videoPlayer"], [data-testid="videoComponent"]';
const GIF_THUMB = 'https://pbs.twimg.com/tweet_video_thumb/';
const GIF_VIDEO = 'https://video.twimg.com/tweet_video/';
const MEDIA = ':is(img, video, [style*="tweet_video_thumb/"])';

export interface Photo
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
export function readGif(element: Element): Photo | undefined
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

export function getHit(target: Element)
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

export function getGallery(element: Element, clicked: Photo)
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
