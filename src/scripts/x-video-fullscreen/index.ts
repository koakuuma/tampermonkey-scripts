import { installImageViewer } from './image-viewer';
import { trackMedia } from './media-history';
import { installHomeSidebar } from './sidebar';

(function ()
{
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

  interface PendingClick
  {
    video: HTMLVideoElement;
    x: number;
    y: number;
    time: number;
    timer: number;
  }

  let pending: PendingClick | undefined;
  let pressedOnSurface = false;
  let cooldownUntil = 0;
  let fullscreenVideo: HTMLVideoElement | undefined;
  let expanded: HTMLVideoElement | undefined;
  let cleanupPlayer: (() => void) | undefined;

  function activeSurface()
  {
    return document.fullscreenElement || expanded;
  }

  function enableVideoControls(video: HTMLVideoElement)
  {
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
    return () =>
    {
      style.remove();
      video.controls = hadControls;
    };
  }

  // X 在全屏动画期间可能异步写回上一次的静音状态。
  // 只在切换期间纠正，用户操作音量时立即让出控制权。
  function setSound(video: HTMLVideoElement, enabled: boolean)
  {
    function applySound()
    {
      if (!video.isConnected || !!activeSurface()?.contains(video) !== enabled) return;
      if (enabled && video.volume === 0) video.volume = FALLBACK_VOLUME;
      if (video.muted === enabled) video.muted = !enabled;
    }

    function stop()
    {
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
  function muteHomeVideo(event: Event)
  {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || !video.closest(`${PLAYER}, ${COMPONENT}, ${TILE}`)) return;
    if (location.pathname !== '/home' && location.pathname !== '/') return;
    if (!activeSurface()?.contains(video)) video.muted = true;
  }

  document.addEventListener('loadstart', muteHomeVideo, true);
  document.addEventListener('play', muteHomeVideo, true);

  function enablePlayerKeys(video: HTMLVideoElement)
  {
    // 全屏按钮可能随控制栏一起卸载。把焦点交给稳定的 video，让其他按键仍能冒泡到 X 播放器。
    const addedTabIndex = !video.hasAttribute('tabindex');
    if (addedTabIndex) video.tabIndex = -1;
    video.focus({ preventScroll: true });

    function onKey(event: KeyboardEvent)
    {
      if (!activeSurface()?.contains(video) || event.defaultPrevented || event.isComposing ||
          event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      if (expanded === video && event.key === 'Escape')
      {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeExpanded(video);
        return;
      }

      // 用户主动聚焦进度条、音量、菜单或输入框后，保留对应控件自己的键盘操作。
      const target = event.target;
      if (target !== video && target !== document.fullscreenElement &&
          target !== document.body && target !== document.documentElement && target !== document) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;

      // 只处理一次，避免 X 也响应同一个方向键导致进度跳两次。
      event.preventDefault();
      event.stopImmediatePropagation();
      const delta = event.key === 'ArrowLeft' ? -SEEK_SECONDS : SEEK_SECONDS;
      video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta));
    }

    window.addEventListener('keydown', onKey, true);
    return () =>
    {
      window.removeEventListener('keydown', onKey, true);
      if (addedTabIndex && video.tabIndex === -1) video.removeAttribute('tabindex');
    };
  }

  function onPopoverToggle(event: Event)
  {
    if (expanded && event.target === expanded && !expanded.matches(':popover-open')) closeExpanded(expanded);
  }

  function closeExpanded(video: HTMLVideoElement)
  {
    if (expanded !== video) return;
    expanded = undefined;
    video.removeEventListener('toggle', onPopoverToggle);
    if (video.matches(':popover-open')) video.hidePopover();
    video.removeAttribute('popover');
    video.removeAttribute('data-x-expanded');
    onExit();
  }

  function onExit()
  {
    if (fullscreenVideo && !activeSurface()?.contains(fullscreenVideo))
    {
      setSound(fullscreenVideo, false);
      fullscreenVideo = undefined;
      cleanupPlayer?.();
      cleanupPlayer = undefined;
    }
  }
  document.addEventListener('fullscreenchange', onExit);

  function trackFullscreen(video: HTMLVideoElement)
  {
    const src = video.currentSrc || video.src;
    let requested = true;
    function activate()
    {
      fullscreenVideo = video;
      const restoreControls = activeSurface() === video ? enableVideoControls(video) : undefined;
      const restoreKeys = enablePlayerKeys(video);
      setSound(video, true);
      cleanupPlayer = () =>
      {
        requested = false;
        restoreControls?.();
        restoreKeys();
        finishHistory();
      };
    }

    async function reopen()
    {
      if (!video.isConnected || (src && src !== (video.currentSrc || video.src)) || activeSurface())
      {
        finishHistory();
        return;
      }
      requested = true;
      try
      {
        await video.requestFullscreen();
        if (!requested || document.fullscreenElement !== video)
        {
          if (document.fullscreenElement === video) void document.exitFullscreen();
          return;
        }
      }
      catch
      {
        // 浏览器前进通常没有全屏所需的用户激活。用顶层弹出层放大原视频，保留进度。
        if (!requested) return;
        if (!video.isConnected || !video.showPopover || video.hasAttribute('popover') || activeSurface())
        {
          finishHistory();
          return;
        }
        video.setAttribute('popover', 'manual');
        video.setAttribute('data-x-expanded', '');
        try
        {
          video.showPopover();
        }
        catch
        {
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

    const finishHistory = trackMedia(reopen, () =>
    {
      requested = false;
      if (expanded === video) closeExpanded(video);
      else if (document.fullscreenElement?.contains(video)) toggleFullscreen(video, video);
    });
    activate();
  }

  function containsPoint(rect: DOMRect, event: MouseEvent)
  {
    return rect.width > 0 && rect.height > 0 &&
      event.clientX >= rect.left && event.clientX <= rect.right &&
      event.clientY >= rect.top && event.clientY <= rect.bottom;
  }

  function getSurface(target: Element, event: MouseEvent)
  {
    const fullscreen = activeSurface();
    if (fullscreen instanceof HTMLVideoElement && fullscreen === fullscreenVideo && target === fullscreen)
    {
      // 浏览器原生控制栏的事件目标也是 video。
      if (fullscreen.controls && event.clientY >= fullscreen.getBoundingClientRect().bottom - 60) return;
      return { player: fullscreen, video: fullscreen, scope: fullscreen };
    }

    if (target.closest(CONTROLS)) return;
    const container = target.closest<HTMLElement>(PLAYER) || target.closest<HTMLElement>(COMPONENT);
    let scope = container || target.closest<HTMLElement>(TILE);
    let video = container?.querySelector('video');
    // 分栏卡片的链接和播放器可能互为兄弟。只在当前帖内按落点匹配，不能选到相邻视频。
    if (!video && (scope || target.closest(MINI) || target instanceof HTMLVideoElement))
    {
      scope = target.closest<HTMLElement>('article, [data-testid="tweet"]') || scope;
      video = scope && Array.from(scope.querySelectorAll('video')).find(item =>
        containsPoint(item.getBoundingClientRect(), event));
    }
    if (!scope || !video || (fullscreen && !fullscreen.contains(video))) return;
    const player = video.closest<HTMLElement>(PLAYER) || video.closest<HTMLElement>(COMPONENT) || video;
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

  function toggleFullscreen(player: HTMLElement, video: HTMLVideoElement)
  {
    if (expanded === video && !document.fullscreenElement) return closeExpanded(video);
    const entering = !document.fullscreenElement;
    const paused = video.paused;
    function restorePlayback()
    {
      if (!video.isConnected || !!document.fullscreenElement?.contains(video) !== entering) return;
      if (video.ended || video.paused === paused) return;
      if (paused) video.pause();
      else video.play().catch(error => console.warn('[X 视频双击全屏] 恢复播放失败', error));
    }

    // 等浏览器确认切换成功后再开声，避免请求失败时在首页外放。
    function onFullscreenChange()
    {
      if (!!document.fullscreenElement?.contains(video) !== entering) return;
      if (entering)
      {
        trackFullscreen(video);
      }
      restorePlayback();
      // X 会在全屏后的下一帧重新渲染控制栏。
      requestAnimationFrame(restorePlayback);
    }
    document.addEventListener('fullscreenchange', onFullscreenChange, { once: true });
    window.setTimeout(() => document.removeEventListener('fullscreenchange', onFullscreenChange), 2000);

    // 退出时无需等待隐藏的控制栏重新挂载。
    if (!entering)
    {
      // 即使是点击 X 原生按钮进入的全屏，也在双击退出后静音。
      fullscreenVideo = video;
      document.exitFullscreen().catch(error => console.warn('[X 视频双击全屏] 退出全屏失败', error));
      return;
    }

    const button = player.querySelector<HTMLElement>(
      '[aria-label="全屏"], [aria-label="全螢幕"], [aria-label="Full screen" i], [aria-label="Fullscreen" i]'
    );
    if (button)
    {
      // 画面上的 mousedown 已被拦截，单独调用 click() 不会像鼠标点击那样聚焦按钮。
      button.focus({ preventScroll: true });
      button.click();
    }
    else
    {
      // 迷你播放器没有全屏按钮，只放大视频本身，避免把旁边的图片和跳转链接带入全屏。
      const compact = !player.matches(PLAYER) || player.querySelector(MINI) ||
        (!player.querySelector(SCRUBBER) && video.closest(TILE));
      const surface = compact && typeof video.requestFullscreen === 'function' ? video : player;
      surface.requestFullscreen().catch(error => console.warn('[X 视频双击全屏] 进入全屏失败', error));
    }
  }

  function handleClick(event: MouseEvent)
  {
    const target = event.target;
    if (!event.isTrusted || !event.detail || event.button !== 0 || !(target instanceof Element) ||
        event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;

    const surface = getSurface(target, event);
    // X 在 mouseup 时就会切换播放。放行从进度条等控件开始的拖动。
    if (event.type === 'mousedown')
    {
      pressedOnSurface = !!surface;
      // 控制栏由 React 异步挂载，首击时就通知播放器显示它。
      if (surface && !pending && !activeSurface() && !surface.player.querySelector(SCRUBBER))
      {
        target.dispatchEvent(new MouseEvent('mousemove', {
          bubbles: true, view: window, clientX: event.clientX, clientY: event.clientY, movementX: 1,
        }));
      }
    }
    if ((event.type === 'mouseup' || event.type === 'click') && !pressedOnSurface) return;
    if (!surface) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== 'click' || event.timeStamp < cooldownUntil) return;

    const { player, video, scope } = surface;
    const { clientX: x, clientY: y, timeStamp: time } = event;
    if (pending && pending.video === video && time - pending.time <= DOUBLE_CLICK_MS &&
        Math.hypot(x - pending.x, y - pending.y) <= MAX_DISTANCE)
    {
      window.clearTimeout(pending.timer);
      pending = undefined;
      cooldownUntil = time + COOLDOWN_MS;
      toggleFullscreen(player, video);
      return;
    }

    // 首击可能触发播放、取消静音或路由跳转。确认是单击后再交给 X 处理。
    const directFullscreen = activeSurface() === video;
    const timer = window.setTimeout(() =>
    {
      if (pending?.timer === timer) pending = undefined;
      if (!target.isConnected || !scope.contains(video) || !scope.contains(target)) return;
      if (directFullscreen)
      {
        if (activeSurface() !== video) return;
        if (video.paused) video.play().catch(error => console.warn('[X 视频双击全屏] 播放失败', error));
        else video.pause();
        return;
      }
      for (const type of ['mousedown', 'mouseup', 'click'])
      {
        target.dispatchEvent(new MouseEvent(type, {
          bubbles: true, cancelable: true, view: window, detail: 1, clientX: x, clientY: y,
          buttons: type === 'mousedown' ? 1 : 0,
        }));
      }
    }, DOUBLE_CLICK_MS);
    pending = { video, x, y, time, timer };
  }

  for (const type of ['mousedown', 'mouseup', 'click', 'dblclick'] as const)
  {
    document.addEventListener(type, handleClick, true);
  }
})();
