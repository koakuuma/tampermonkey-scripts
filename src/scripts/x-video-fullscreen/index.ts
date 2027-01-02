import { installFeedPlayback } from './feed-playback';
import { readGif } from './gallery-media';
import { mountControls, togglePlay } from './player-controls';
import { findPlayer, groupPlayer, MEDIA_LINK, PICTURE_BUTTON, PLAYER, POST, TILE } from './player-dom';
import { installImageViewer } from './image-viewer';
import { rememberPosition, trackMedia } from './media-history';
import { installHomeSidebar } from './sidebar';

(function ()
{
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

  interface PendingClick
  {
    video: HTMLVideoElement;
    x: number;
    y: number;
    time: number;
    timer: number;
    src: string;
    fullscreen: Element | undefined;
    paused: boolean;
    position: number;
    undo?: () => void;
  }

  let pending: PendingClick | undefined;
  let pressed: HTMLVideoElement | undefined;
  let switching = false;
  let session: { video: HTMLVideoElement; surface: HTMLElement; close: () => void } | undefined;
  let clearInline: (() => void) | undefined;
  const clickedInline = new WeakSet<HTMLVideoElement>();
  const feed = installFeedPlayback(activeSurface);

  function activeSurface()
  {
    return document.fullscreenElement || session?.surface;
  }

  // X 在开始播放或全屏动画期间可能异步写回上一次的静音状态。
  // 只在切换期间纠正，用户操作音量时立即让出控制权。
  function setSound(video: HTMLVideoElement, enabled: boolean)
  {
    const surface = activeSurface();
    let timer = 0;
    function applySound(event?: Event)
    {
      if (event && enabled && !surface && video.paused) return;
      if ((enabled && !video.isConnected) || activeSurface() !== surface) return;
      if (enabled && video.volume === 0) video.volume = FALLBACK_VOLUME;
      if (video.muted === enabled) video.muted = !enabled;
    }

    function stop()
    {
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

  function handleInlineClick(video: HTMLVideoElement)
  {
    // 首次点击静音自动播放的画面，只开声，不打断进度。
    const firstMutedClick = !clickedInline.has(video) && (video.muted || video.volume === 0);
    clickedInline.add(video);
    if (!video.paused && !video.ended && !firstMutedClick)
    {
      feed.rememberPlayback(video, false);
      video.pause();
      return;
    }

    feed.rememberPlayback(video, true);
    feed.rememberSound(video, true);
    const stop = setSound(video, true);
    if (!video.paused && !video.ended) return;
    video.play().catch(error =>
    {
      stop();
      if (video.paused && !activeSurface()) video.muted = true;
      if (error.name !== 'AbortError') console.warn('[X 视频双击全屏] 有声播放失败', error);
    });
  }

  function manualToggle(video: HTMLVideoElement)
  {
    feed.rememberPlayback(video, video.paused || video.ended);
    togglePlay(video);
  }

  document.addEventListener('emptied', event =>
  {
    if (!(event.target instanceof HTMLVideoElement)) return;
    if (pending?.video === event.target) cancelClick();
    clickedInline.delete(event.target);
  }, true);

  function containsPoint(rect: DOMRect, event: MouseEvent)
  {
    return rect.width > 0 && rect.height > 0 &&
      event.clientX >= rect.left && event.clientX <= rect.right &&
      event.clientY >= rect.top && event.clientY <= rect.bottom;
  }

  function getSurface(target: Element, event: MouseEvent)
  {
    const fullscreen = activeSurface();
    if (target.hasAttribute('data-xfs-gear')) return;
    if (target.hasAttribute('data-xfs-ui'))
    {
      const hit = event.composedPath()[0];
      if (!(hit instanceof Element) || !hit.matches('.picture')) return;
      const player = target.parentElement;
      const video = player?.querySelector<HTMLVideoElement>('video[data-xfs-media]');
      return player && video ? { player, video, scope: player } : undefined;
    }
    if (fullscreen instanceof HTMLVideoElement && target === fullscreen)
    {
      // 浏览器原生控制栏的事件目标也是 video。
      if (fullscreen.controls && event.clientY >= fullscreen.getBoundingClientRect().bottom - 60) return;
      return { player: fullscreen, video: fullscreen, scope: fullscreen };
    }

    if (target.closest(CONTROLS)) return;
    const container = findPlayer(target);
    let scope = container || target.closest<HTMLElement>(TILE);
    let video = container?.querySelector('video');
    // 分栏卡片的链接和播放器可能互为兄弟。只在当前帖内按落点匹配，不能选到相邻视频。
    if (!video && (scope || target.closest(MINI) || target instanceof HTMLVideoElement))
    {
      scope = target.closest<HTMLElement>(POST) || scope;
      video = scope && Array.from(scope.querySelectorAll('video')).find(item =>
        containsPoint(item.getBoundingClientRect(), event));
    }
    if (!scope || !video || (fullscreen && !fullscreen.contains(video)) || readGif(video)) return;
    const player = findPlayer(video) || video;
    const rect = (fullscreen || player).getBoundingClientRect();
    if (!containsPoint(rect, event)) return;
    const link = target.closest('a, [role="link"]');
    if (link && player.contains(link) && !link.matches(MEDIA_LINK) && !link.matches(MINI))
    {
      const box = link.getBoundingClientRect();
      if (box.width < rect.width - 4 || box.height < rect.height - 4) return;
    }

    // 也放行控制栏里的时间文字、按钮间隙等没有 role 的节点。
    const bar = player.querySelector(SCRUBBER)?.getBoundingClientRect();
    if (bar && bar.height > 0 && event.clientY >= bar.top) return;

    // X 未开始播放时，画面正中也有一个播放按钮。
    const button = target.closest('button, [role="button"]');
    if (button && button !== player && scope.contains(button) && !button.contains(player))
    {
      const box = button.getBoundingClientRect();
      if (Math.abs(box.left + box.width / 2 - rect.left - rect.width / 2) > 4 ||
          Math.abs(box.top + box.height / 2 - rect.top - rect.height / 2) > 4) return;
    }

    return { player, video, scope };
  }

  function keepPlayback(video: HTMLVideoElement, paused: boolean)
  {
    // X 可能在 fullscreenchange 后一帧同步自己的播放状态。
    const surface = activeSurface();
    const restore = () =>
    {
      if (video.isConnected && activeSurface() === surface && !video.ended && video.paused !== paused) togglePlay(video);
    };
    restore();
    requestAnimationFrame(restore);
  }

  // 收回到正常尺寸时，若鼠标仍在原播放器内，短暂显示同一排紧凑控件。
  // 离开、空闲或切换视频后，立即把时间线交还给 X。
  function returnToFeed(root: HTMLElement, video: HTMLVideoElement)
  {
    if (!root.matches(':hover') || (!root.matches(PLAYER) && root !== groupPlayer(video)) ||
        !root.contains(video) || root.querySelector(MINI) ||
        getComputedStyle(root).position === 'static') return;
    const rect = root.getBoundingClientRect();
    if (rect.width < 440 || rect.height < 260) return;
    const remove = mountControls({
      root, video, inline: true, dismiss, toggle: () => toggleFullscreen(root, video),
      play: () => video.paused || video.ended ? handleInlineClick(video) : manualToggle(video),
      changeSound: () => feed.rememberSound(video),
    });
    function dismiss()
    {
      if (clearInline !== dismiss) return;
      clearInline = undefined;
      video.removeEventListener('emptied', dismiss);
      remove();
    }
    clearInline = dismiss;
    video.addEventListener('emptied', dismiss);
  }

  function toggleFullscreen(player: HTMLElement, video: HTMLVideoElement)
  {
    if (switching) return;
    if (session) return session.close();
    if (document.fullscreenElement)
    {
      // 仍支持从 X 自带的按钮进入全屏后双击退出。
      if (!document.fullscreenElement.contains(video)) return;
      const paused = video.paused;
      switching = true;
      document.exitFullscreen().then(() =>
      {
        feed.returned(video);
        setSound(video, false);
        keepPlayback(video, paused);
      }).catch(reportError).finally(() => { switching = false; });
      return;
    }

    const surface = player === video ? video.parentElement : player;
    if (!surface || surface === document.body || !surface.contains(video)) return;
    const root = surface;
    const src = video.currentSrc || video.src;
    const valid = () => root.isConnected && root.contains(video) && (!src || src === (video.currentSrc || video.src));
    let finishHistory: (() => void) | undefined;
    let requested = false;
    function reportError(error: unknown)
    {
      console.warn('[X 视频双击全屏] 全屏切换失败', error);
    }

    async function enter()
    {
      if (!valid() || activeSurface() || switching)
      {
        finishHistory?.();
        return;
      }
      clearInline?.();
      const restorePosition = rememberPosition(root);
      const paused = video.paused;
      requested = true;
      switching = true;
      let web = false;
      try
      {
        // 对整个播放容器请求全屏，避免直接放大 video 后只能显示浏览器原生控件。
        await root.requestFullscreen();
      }
      catch
      {
        // 浏览器前进或受限页面可能缺少全屏所需的用户激活。
        if (requested && valid() && !activeSurface() && root.showPopover && !root.hasAttribute('popover'))
        {
          root.setAttribute('popover', 'manual');
          try { root.showPopover(); web = true; }
          catch { root.removeAttribute('popover'); }
        }
      }
      switching = false;
      if (!requested || !valid() || (!web && document.fullscreenElement !== root))
      {
        if (web) root.removeAttribute('popover');
        if (document.fullscreenElement === root) void document.exitFullscreen().catch(reportError);
        finishHistory?.();
        return;
      }

      session = { video, surface: root, close };
      feed.entered(video);
      // 音量保护必须先收到按键，避免它把紧接全屏操作的手动静音改回去。
      const stopSound = setSound(video, true);
      const dispose = mountControls({ root, video, inline: false, toggle: close, dismiss: close,
        play: () => manualToggle(video) });
      keepPlayback(video, paused);
      finishHistory ??= trackMedia(enter, () =>
      {
        requested = false;
        if (session?.video === video) session.close();
      });
      document.addEventListener('fullscreenchange', check);
      root.addEventListener('toggle', check);
      video.addEventListener('emptied', close);
      let leaving: boolean | undefined;

      function check()
      {
        if (web ? !root.matches(':popover-open') : document.fullscreenElement !== root) cleanup();
      }
      function cleanup()
      {
        if (session?.close !== close) return;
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
        finishHistory?.();
        if (valid() && !activeSurface())
        {
          restorePosition();
          const { scrollX, scrollY } = window;
          requestAnimationFrame(() =>
          {
            // 只补偿退出全屏后的布局变化。用户已经滚到下一条时尊重新位置。
            if (window.scrollX === scrollX && window.scrollY === scrollY) restorePosition();
          });
          keepPlayback(video, wasPaused);
          returnToFeed(root, video);
        }
      }
      function close()
      {
        if (session?.close !== close || leaving !== undefined) return;
        leaving = video.paused;
        if (web || document.fullscreenElement !== root) return cleanup();
        document.exitFullscreen().then(cleanup).catch(error =>
        {
          leaving = undefined;
          check();
          reportError(error);
        });
      }
    }
    void enter();
  }

  function cancelClick()
  {
    if (pending) window.clearTimeout(pending.timer);
    pending = undefined;
  }

  function handleClick(event: MouseEvent)
  {
    const target = event.target;
    if (!event.isTrusted || event.button !== 0 || !(target instanceof Element) ||
        event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;

    // 新版透明按钮可在 click 之前处理按压。仅阻止画面事件传给站点，
    // 不取消 pointerdown 的默认行为，保留后续鼠标事件和触摸滚动。
    if (event.type === 'pointerdown' || event.type === 'pointerup')
    {
      if (target.closest(PICTURE_BUTTON) && getSurface(target, event)) event.stopImmediatePropagation();
      return;
    }
    if (!event.detail) return;
    const surface = getSurface(target, event);
    if (event.type === 'mousedown')
    {
      pressed = surface?.video;
      if (!surface)
      {
        cancelClick();
        return;
      }
      if (pending && pending.video === surface.video && event.detail % 2 === 0)
      {
        window.clearTimeout(pending.timer);
        pending.timer = window.setTimeout(cancelClick, 800);
      }
    }
    if (!surface || (event.type !== 'dblclick' && pressed !== surface.video)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // 在第二次 click 里完成切换，浏览器随后派发的 dblclick 只拦截，不再次切换。
    if (event.type !== 'click') return;
    pressed = undefined;
    const { player, video, scope } = surface;
    const { clientX: x, clientY: y, timeStamp: time } = event;
    const fullscreen = activeSurface();
    const src = video.currentSrc || video.src;
    const first = pending;
    const touch = event instanceof PointerEvent && event.pointerType === 'touch';
    const delay = touch ? TOUCH_TAP_MS : SINGLE_CLICK_MS;
    cancelClick();
    if (first && first.video === video && first.src === src && first.fullscreen === fullscreen &&
        Math.hypot(x - first.x, y - first.y) <= (touch ? 30 : MAX_DISTANCE) &&
        (event.detail % 2 === 0 || time - first.time <= delay))
    {
      // 系统双击间隔可能长于单击计时器，按首击前的状态切换，避免慢双击反转播放。
      first.undo?.();
      if (!video.ended && first.paused !== video.paused)
      {
        togglePlay(video);
        if (first.paused && Number.isFinite(video.duration)) video.currentTime = first.position;
      }
      toggleFullscreen(player, video);
      return;
    }

    const timer = window.setTimeout(() =>
    {
      if (pending?.timer !== timer) return;
      // 单击已生效后仅短时保留首击快照，以匹配系统判定的慢双击。
      pending.timer = window.setTimeout(cancelClick, 800);
      if (!video.isConnected || !scope.contains(video) ||
          activeSurface() !== fullscreen || switching || (src && src !== (video.currentSrc || video.src))) return;
      if (!fullscreen && !containsPoint(player.getBoundingClientRect(), event)) return;
      const restoreFeed = feed.snapshotClick(video);
      const clicked = clickedInline.has(video);
      pending.undo = () =>
      {
        restoreFeed?.();
        if (!clicked) clickedInline.delete(video);
      };
      if (fullscreen) manualToggle(video);
      else if (!document.getElementById('x-media-photo-viewer')) handleInlineClick(video);
    }, delay);
    pending = { video, src, fullscreen, x, y, time, timer, paused: video.paused, position: video.currentTime };
  }

  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick'] as const)
  {
    window.addEventListener(type, handleClick, true);
  }
})();
