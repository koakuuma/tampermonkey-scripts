import { visitMatches } from '../../runtime/dom';
import { readGif } from './gallery-media';
import { autoplayEnabled, autoSoundEnabled, onPreferenceChange } from './playback-settings';
import { mountFeedSettings } from './player-controls';
import { feedPlayer, PICTURE_BUTTON, PLAYER, POST } from './player-dom';

const DIALOG = '[role="dialog"],dialog';
const PLAY = '[data-testid="playButton"]';
const CANDIDATE = 'video,' + PLAY;
const CONTROL = 'button,[role="button"],[role="slider"],input[type="range"],' + PLAY;
const isHome = () => location.pathname === '/home' || location.pathname === '/';

// 优先用推文和媒体位置作键，避免虚拟列表重建后误播同一条，或复用节点时暂停另一条。
function mediaKey(element: Element)
{
  const post = element.closest(POST);
  const link = element.closest<HTMLAnchorElement>('a[href*="/status/"]');
  const status = link || post?.querySelector('time')?.closest('a') ||
    post?.querySelector<HTMLAnchorElement>('a[href*="/status/"]');
  const [id, type, position] = status?.pathname.split('/status/')[1]?.split('/') || [];
  const slot = type === 'video' || type === 'photo' ? position : undefined;
  if (id && slot) return id + ':' + slot;
  const video = element instanceof HTMLVideoElement ? element : undefined;
  if (id && post)
  {
    // 播放按钮会随控制栏显隐，不能把它和同一播放器的 video 算作两条。
    const players = post.querySelectorAll(PLAYER);
    const player = element.closest(PLAYER);
    if (player) return id + ':slot:' + Array.from(players).indexOf(player);
    const entries = post.querySelectorAll(video ? 'video' : PLAY);
    return id + ':slot:' + Array.from(entries).indexOf(element);
  }
  return video?.poster.split('?')[0] || video?.currentSrc || video?.src || element;
}

export function installFeedPlayback(fullscreen: () => Element | undefined)
{
  let current: HTMLVideoElement | undefined;
  let settingsFor: Element | undefined;
  let settings: ReturnType<typeof mountFeedSettings>;
  // 音量可沿用，手动开声或静音只覆盖当前视频，不改变齿轮中的首页偏好。
  let lastVolume = 0;
  let manualSound: boolean | undefined;
  let pinned = false;
  let manuallyPlaying: HTMLVideoElement | undefined;
  let justReturned: HTMLVideoElement | undefined;
  let requested: Promise<void> | undefined;
  let mutedFallback = false;
  let retries = 0;
  let volumeSyncUntil = 0;
  let retryTimer = 0;
  let frame = 0;
  let path = location.pathname;
  const paused = new Set<string | Element>();
  const visible = new Set<Element>();
  const activated = new WeakSet<Element>();
  let clickedCover: { player: Element; key: string | Element; time: number } | undefined;
  let intent: { video: HTMLVideoElement; time: number; volume: boolean; playback: boolean } | undefined;

  function blocked()
  {
    return !isHome() || document.hidden || !!fullscreen() || !!document.getElementById('x-media-photo-viewer');
  }

  function schedule()
  {
    if (!frame) frame = requestAnimationFrame(refresh);
  }

  function rememberPlayback(video: HTMLVideoElement, playing: boolean)
  {
    if (!isHome() || readGif(video)) return;
    const key = mediaKey(video);
    if (playing)
    {
      paused.delete(key);
      manuallyPlaying = video;
    }
    else
    {
      paused.add(key);
      if (manuallyPlaying === video) manuallyPlaying = undefined;
      if (paused.size > 400) paused.delete(paused.values().next().value!);
    }
    if (!blocked())
    {
      if (video !== current) select(video);
      pinned = true;
    }
    window.clearTimeout(retryTimer);
  }

  function rememberSound(video: HTMLVideoElement, on = !video.muted && video.volume > 0)
  {
    if (blocked() || video !== current || readGif(video)) return;
    manualSound = on;
    if (on) lastVolume = video.volume || .25;
    justReturned = undefined;
    mutedFallback = false;
    volumeSyncUntil = performance.now() + 500;
  }

  // 系统可能在首击已经执行后才识别出双击。和播放帧一起恢复首击之前的首页偏好。
  function snapshotClick(video: HTMLVideoElement)
  {
    if (!isHome()) return;
    const key = mediaKey(video);
    const wasPaused = paused.has(key);
    const sound = manualSound;
    const volume = lastVolume;
    const manual = manuallyPlaying;
    const muted = justReturned;
    const fallback = mutedFallback;
    return () =>
    {
      if (key !== mediaKey(video)) return;
      if (wasPaused) paused.add(key);
      else paused.delete(key);
      if (intent?.video === video) intent = undefined;
      manualSound = sound;
      lastVolume = volume;
      manuallyPlaying = manual;
      justReturned = muted;
      mutedFallback = fallback;
    };
  }

  function userIntent(video: HTMLVideoElement)
  {
    if (intent?.video === video && performance.now() - intent.time < 1200) return intent;
  }

  // 只跟随明确的播放器操作，忽略 X 自动静音、滚出屏幕、换源和浏览器缓冲事件。
  function captureIntent(event: Event)
  {
    if (!event.isTrusted || blocked() || !(event.target instanceof Element)) return;
    if (event.target.closest('[data-xfs-gear],[data-xfs-ui],' + DIALOG)) return;
    const control = event.target.closest(CONTROL);
    // 铺满画面的按钮也叫“播放”或“暂停”，由画面单击/双击逻辑处理。
    if (control?.matches(PICTURE_BUTTON) && !(event instanceof KeyboardEvent)) return;
    const root = feedPlayer(event.target);
    if (!root) return;
    const video = root.querySelector('video');
    if (!video)
    {
      if (event.type === 'click' && control?.matches(PLAY))
        clickedCover = { player: root, key: mediaKey(control), time: performance.now() };
      return;
    }
    if (readGif(video)) return;
    const key = event instanceof KeyboardEvent ? event.key.toLowerCase() : '';
    const label = control ? [control.getAttribute('data-testid'),control.getAttribute('aria-label'),
      control.getAttribute('title'),control.textContent].join(' ').toLowerCase() : '';
    const matches = (words: string[]) => words.some(word => label.indexOf(word) !== -1);
    const volume = matches(['volume','mute','音量','静音','靜音','开声','開聲']) || key === 'm' ||
      (control?.matches('input[type=range],[role=slider]') && !control.closest('[data-testid="scrubber"]'));
    const playback = (!volume && matches(['play','pause','播放','暂停','暫停'])) || key === ' ' || key === 'k';
    if (volume || playback)
    {
      if (video !== current) select(video);
      pinned = true;
      intent = { video, time: performance.now(), volume: !!volume, playback };
    }
  }

  // 关闭自动开播后，仍需把用户在封面上的一次点击交给随后挂载的播放器。
  function acceptCover(video: HTMLVideoElement)
  {
    if (!clickedCover || blocked()) return;
    const { player, key, time } = clickedCover;
    if (performance.now() - time > 15000) { clickedCover = undefined; return; }
    if (!player.contains(video) && key !== mediaKey(video)) return;
    clickedCover = undefined;
    rememberPlayback(video, true);
    rememberSound(video, true);
  }

  function applyVolume(video: HTMLVideoElement)
  {
    if (userIntent(video)?.volume) return;
    const audible = video === current && video !== justReturned && !mutedFallback &&
      (manualSound ?? (autoSoundEnabled() && allowed(video)));
    const level = audible ? lastVolume || video.volume || .25 : 0;
    if (level && Math.abs(video.volume - level) > .001) video.volume = level;
    if (video.muted !== !level) video.muted = !level;
  }

  function allowed(video: HTMLVideoElement)
  {
    return current === video && !blocked() && !paused.has(mediaKey(video)) &&
      (manuallyPlaying === video || (autoplayEnabled() && justReturned !== video));
  }

  function retry(video: HTMLVideoElement)
  {
    if (retries >= 2 || !allowed(video)) return;
    retries++;
    window.clearTimeout(retryTimer);
    retryTimer = window.setTimeout(() => attempt(video), 180);
  }

  function attempt(video: HTMLVideoElement)
  {
    if (!allowed(video) || video.ended || requested || !video.isConnected) return;
    if (!video.src && !video.srcObject && !video.querySelector('source[src]'))
    {
      // X 有时先挂空 video 和封面，点击专门的播放键后才会提供媒体源。
      const button = feedPlayer(video)?.querySelector(PLAY);
      if (button) startCover(button);
      return;
    }
    applyVolume(video);
    if (!video.paused || video.error) return;
    video.playsInline = true;
    // 每次请求单独关联，旧请求迟到的回调不能清除新请求。
    const pending = requested = video.play();
    pending.catch(error =>
    {
      if (requested !== pending || !allowed(video)) return;
      // 浏览器尚未允许有声自动播放时，这一条先静音播放，不清除用户的选择。
      if (error.name === 'NotAllowedError' && !video.muted)
      {
        mutedFallback = true;
        video.muted = true;
        requested = undefined;
        attempt(video);
      }
      else if (error.name === 'AbortError') retry(video);
    }).finally(() =>
    {
      if (requested === pending) requested = undefined;
    });
  }

  function startCover(element: Element)
  {
    if (!(element instanceof HTMLElement) || !element.matches('button,[role=button]') ||
        element.closest('a,[hidden]') || activated.has(element) || element.matches(':disabled,[aria-disabled=true]')) return;
    // 只唤醒明确标注的播放键。每次挂载最多一次，不点击帖子、链接或 GIF 封面。
    const cover = feedPlayer(element)?.querySelector('img[src*="tweet_video_thumb/"], [style*="tweet_video_thumb/"]');
    if (cover) return;
    activated.add(element);
    element.click();
  }

  function select(next?: HTMLVideoElement, anchor: Element | undefined = next)
  {
    if (anchor !== settingsFor || (anchor && !settings?.attached()))
    {
      settings?.dispose();
      settingsFor = anchor;
      settings = anchor ? mountFeedSettings(anchor) : undefined;
    }
    if (next === current) return;
    window.clearTimeout(retryTimer);
    const previous = current;
    // 先结束上一条的用户操作，再静音和暂停，防止把离屏静音记成新的音量选择。
    if (intent?.video === previous) intent = undefined;
    current = next;
    manualSound = undefined;
    pinned = false;
    volumeSyncUntil = performance.now() + 700;
    requested = undefined;
    mutedFallback = false;
    retries = 0;
    if (previous && previous !== document.pictureInPictureElement)
    {
      if (previous === manuallyPlaying) manuallyPlaying = undefined;
      if (previous === justReturned) justReturned = undefined;
      if (isHome() && !fullscreen()?.contains(previous))
      {
        if (!previous.muted) previous.muted = true;
        if (!previous.paused) previous.pause();
      }
    }
  }

  function refresh()
  {
    frame = 0;
    if (fullscreen()) return;
    if (blocked()) return select();
    let winner: Element | undefined;
    let best = -Infinity;
    for (const element of visible)
    {
      const player = feedPlayer(element);
      if (!element.isConnected || !player || element.closest(DIALOG)) continue;
      if (element instanceof HTMLVideoElement)
      {
        if (readGif(element) || element === document.pictureInPictureElement) continue;
      }
      else if (!element.matches('button,[role=button]') || element.closest('a') ||
               player.querySelector('video,img[src*="tweet_video_thumb/"],[style*="tweet_video_thumb/"]')) continue;
      const rect = (element instanceof HTMLVideoElement ? element : player).getBoundingClientRect();
      if (rect.width < 48 || rect.height < 44) continue;
      const height = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
      const width = Math.min(rect.right, innerWidth) - Math.max(rect.left, 0);
      const ratio = Math.min(height / Math.min(innerHeight, rect.height), width / Math.min(innerWidth, rect.width));
      if (ratio < (pinned && element === current ? .05 : .45)) continue;
      const distance = Math.abs((rect.top + rect.bottom - innerHeight) / 2) / innerHeight;
      // 同时看见两条时，先响应用户刚选择的那条，滚动后再按可见面积和中心位置选择。
      const score = ratio - distance + (element === current ? (pinned ? 2 : .08) : 0);
      if (score > best) { best = score; winner = element; }
    }
    const arriving = winner !== current;
    select(winner instanceof HTMLVideoElement ? winner : undefined, winner);
    if (current)
    {
      acceptCover(current);
      if (allowed(current))
      {
        // 播完后留在末帧。只有滚走再回来才重播，避免在原地变成单集循环。
        if (arriving && current.ended && Number.isFinite(current.duration)) current.currentTime = 0;
        attempt(current);
      }
      else if (!current.paused && !userIntent(current)?.playback) current.pause();
    }
    else if (winner && autoplayEnabled() && !paused.has(mediaKey(winner))) startCover(winner);
  }

  const observer = new IntersectionObserver(entries =>
  {
    for (const entry of entries)
    {
      if (entry.isIntersecting && entry.target.isConnected) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    schedule();
  }, { threshold: [0, .1, .3, .45, .6, .8, 1] });

  function scan(node: Node, add: boolean)
  {
    if (!(node instanceof Element)) return;
    if (node.id === 'x-media-photo-viewer' || node.hasAttribute('data-tm-backdrop')) schedule();
    function visit(element: Element)
    {
      if (add)
      {
        if (feedPlayer(element)) observer.observe(element);
      }
      else
      {
        visible.delete(element);
        observer.unobserve(element);
        if (element === settingsFor) schedule();
      }
    }
    visitMatches(node, CANDIDATE, visit);
  }

  const changes = new MutationObserver(records =>
  {
    // React 也可能只重绘控制栏，保留原有 video。
    if (settings && !settings.attached()) schedule();
    if (location.pathname !== path)
    {
      path = location.pathname;
      schedule();
    }
    for (const record of records)
    {
      for (const node of record.removedNodes) scan(node, false);
      for (const node of record.addedNodes) scan(node, true);
    }
  });
  changes.observe(document, { childList: true, subtree: true });
  if (document.documentElement) scan(document.documentElement, true);

  for (const type of ['pointerdown', 'click', 'keydown', 'input', 'change'])
    window.addEventListener(type, captureIntent, true);
  window.addEventListener('scroll', () =>
  {
    pinned = false;
    clickedCover = undefined;
    if (visible.size) schedule();
  }, { passive: true });
  for (const type of ['resize', 'popstate', 'pageshow'])
    window.addEventListener(type, schedule, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !fullscreen()) select(); else schedule(); });
  document.addEventListener('fullscreenchange', () =>
  {
    const surface = document.fullscreenElement;
    const video = surface instanceof HTMLVideoElement ? surface : surface?.querySelector('video');
    if (video && feedPlayer(video)) entered(video);
    schedule();
  });
  onPreferenceChange('autoplay', schedule);
  onPreferenceChange('autosound', () =>
  {
    if (blocked() || !current) return;
    manualSound = undefined;
    mutedFallback = false;
    if (current.paused || current.ended) return;
    // 直接调整当前首页视频，不调用 play()，不打断播放进度或改变暂停记录。
    if (intent?.video === current) intent.volume = false;
    justReturned = undefined;
    volumeSyncUntil = performance.now() + 500;
    applyVolume(current);
  });

  function onMedia(event: Event)
  {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || !isHome() || !feedPlayer(video) ||
        video.closest(DIALOG) || video === document.pictureInPictureElement || readGif(video)) return;
    if (event.type === 'emptied')
    {
      if (current === video)
      {
        manuallyPlaying = justReturned = undefined;
        manualSound = undefined;
        requested = undefined;
        mutedFallback = false;
        retries = 0;
      }
      if (intent?.video === video) intent = undefined;
      schedule();
      return;
    }
    if (fullscreen()?.contains(video)) return;
    if (event.type === 'play' || event.type === 'loadstart') acceptCover(video);
    const explicit = userIntent(video);
    if (event.type === 'volumechange')
    {
      if (video !== current) return;
      if (explicit?.volume)
      {
        rememberSound(video);
        explicit.volume = false;
        if (manualSound && video.paused) schedule();
      }
      else if (performance.now() < volumeSyncUntil && allowed(video)) applyVolume(video);
      return;
    }
    if (event.type === 'pause' || event.type === 'play')
    {
      if (explicit?.playback && !video.ended)
      {
        rememberPlayback(video, !video.paused);
        explicit.playback = false;
      }
      if (event.type === 'play')
      {
        if (video === current) volumeSyncUntil = performance.now() + 500;
        applyVolume(video);
        if (!allowed(video) && !video.paused) video.pause();
        schedule();
      }
      else if (video.paused && !video.ended) retry(video);
      return;
    }
    if (event.type === 'loadstart') applyVolume(video);
    if (current === video) schedule();
  }
  for (const type of ['loadstart', 'emptied', 'play', 'pause', 'volumechange', 'loadedmetadata', 'canplay', 'leavepictureinpicture'])
    document.addEventListener(type, onMedia, true);

  function entered(video: HTMLVideoElement)
  {
    if (!isHome() || readGif(video)) return;
    // 两个小视频并排时，放大其中一个必须先停掉另一条的声音。
    select(video);
    pinned = true;
    intent = undefined;
  }

  function returned(video: HTMLVideoElement)
  {
    if (!isHome()) return;
    justReturned = video;
    manuallyPlaying = video.paused ? undefined : video;
    schedule();
  }

  return { rememberPlayback, rememberSound, snapshotClick, entered, returned };
}
