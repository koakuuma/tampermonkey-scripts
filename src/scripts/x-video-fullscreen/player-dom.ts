export const POST = 'article, [role="article"], [data-testid="tweet"]';
export const PLAYER = '[data-testid="videoPlayer"]';
export const MEDIA_LINK = 'a[href*="/photo/"], a[href*="/video/"]';
export const TILE = `[data-testid="tweetPhoto"], ${MEDIA_LINK}`;
export const PICTURE_BUTTON = 'button[aria-hidden="true"][tabindex="-1"]';
const GROUP = '[role="group"][data-press-control], [role="group"][aria-label]';

// 新版时间线的 video 和透明点击层并排挂在同一个容器内。只认当前帖中
// 包含事件目标的那一层，不能把整条推文或同帖的另一个视频放大全屏。
export function groupPlayer(target: Element)
{
  const group = target.closest(GROUP);
  if (!group?.closest(POST)) return null;
  const video = target instanceof HTMLVideoElement ? target :
    Array.from(group.querySelectorAll('video')).find(item => item.parentElement?.contains(target));
  const root = video?.parentElement;
  if (!root || (!group.hasAttribute('data-press-control') && !root.querySelector(PICTURE_BUTTON))) return null;
  return root;
}

export function findPlayer(target: Element)
{
  return target.closest<HTMLElement>(PLAYER) ||
    target.closest<HTMLElement>('[data-testid="videoComponent"]') || groupPlayer(target);
}

export function feedPlayer(target: Element)
{
  return findPlayer(target) || target.closest<HTMLElement>(TILE);
}
