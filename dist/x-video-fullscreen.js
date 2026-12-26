// ==UserScript==
// @name         X (Twitter) 视频双击全屏
// @namespace    https://github.com/shangxueink
// @version      1.1.0
// @description  X 首页视频默认静音，双击画面进入全屏时开声，双击退出时静音，保持播放或暂停状态。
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
(function () {
  'use strict';

  const DOUBLE_CLICK_MS = 400;
  const COOLDOWN_MS = 500;
  const MAX_DISTANCE = 12;
  const FALLBACK_VOLUME = 0.25;
  const PLAYER = '[data-testid="videoPlayer"]';
  const SCRUBBER = '[data-testid="scrubber"]';
  const CONTROLS = `a, input, select, textarea, [role="link"], [role="slider"], [role="menu"], [role^="menuitem"], ${SCRUBBER}`;
  let pending;
  let pressedOnSurface = false;
  let cooldownUntil = 0;
  let fullscreenVideo;

  // X 在全屏动画期间可能异步写回上一次的静音状态。
  // 只在切换期间纠正，用户操作音量时立即让出控制权。
  function setSound(video, enabled) {
    function applySound() {
      var _document$fullscreenE;
      if (!video.isConnected || !!((_document$fullscreenE = document.fullscreenElement) !== null && _document$fullscreenE !== void 0 && _document$fullscreenE.contains(video)) !== enabled) return;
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
    var _document$fullscreenE2;
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || !video.closest(PLAYER)) return;
    if (location.pathname !== '/home' && location.pathname !== '/') return;
    if (!((_document$fullscreenE2 = document.fullscreenElement) !== null && _document$fullscreenE2 !== void 0 && _document$fullscreenE2.contains(video))) video.muted = true;
  }
  document.addEventListener('loadstart', muteHomeVideo, true);
  document.addEventListener('play', muteHomeVideo, true);

  // 双击进入后，用 Esc 或原生按钮退出也要恢复静音。
  document.addEventListener('fullscreenchange', () => {
    var _document$fullscreenE3;
    if (fullscreenVideo && !((_document$fullscreenE3 = document.fullscreenElement) !== null && _document$fullscreenE3 !== void 0 && _document$fullscreenE3.contains(fullscreenVideo))) {
      setSound(fullscreenVideo, false);
      fullscreenVideo = undefined;
    }
  });
  function getSurface(target, event) {
    var _player$querySelector;
    // 透明遮罩也是播放器的子节点。只沿点击目标向上找，避免穿透图片查看器等浮层。
    const player = target.closest(PLAYER);
    const video = player === null || player === void 0 ? void 0 : player.querySelector('video');
    if (!player || !video) return;
    const control = target.closest(CONTROLS);
    if (control && player.contains(control)) return;

    // 原生全屏放大的是 videoPlayer 内层，外层还在时间线原来的位置。
    const fullscreen = document.fullscreenElement;
    if (fullscreen && !fullscreen.contains(video)) return;
    const rect = (fullscreen || player).getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) return;

    // 也放行控制栏里的时间文字、按钮间隙等没有 role 的节点。
    const bar = (_player$querySelector = player.querySelector(SCRUBBER)) === null || _player$querySelector === void 0 ? void 0 : _player$querySelector.getBoundingClientRect();
    if (bar && bar.height > 0 && event.clientY >= bar.top) return;

    // X 未开始播放时，画面正中也有一个播放按钮。
    const button = target.closest('button, [role="button"]');
    if (button && button !== player && player.contains(button)) {
      const box = button.getBoundingClientRect();
      if (Math.abs(box.left + box.width / 2 - rect.left - rect.width / 2) > 4 || Math.abs(box.top + box.height / 2 - rect.top - rect.height / 2) > 4) return;
    }
    return {
      player,
      video
    };
  }
  function toggleFullscreen(player, video) {
    const entering = !document.fullscreenElement;
    const paused = video.paused;
    function restorePlayback() {
      var _document$fullscreenE4;
      if (!video.isConnected || !!((_document$fullscreenE4 = document.fullscreenElement) !== null && _document$fullscreenE4 !== void 0 && _document$fullscreenE4.contains(video)) !== entering) return;
      if (video.ended || video.paused === paused) return;
      if (paused) video.pause();else video.play().catch(error => console.warn('[X 视频双击全屏] 恢复播放失败', error));
    }

    // 等浏览器确认切换成功后再开声，避免请求失败时在首页外放。
    function onFullscreenChange() {
      var _document$fullscreenE5;
      if (!!((_document$fullscreenE5 = document.fullscreenElement) !== null && _document$fullscreenE5 !== void 0 && _document$fullscreenE5.contains(video)) !== entering) return;
      if (entering) {
        fullscreenVideo = video;
        setSound(video, true);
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
      button.click();
    } else {
      player.requestFullscreen().catch(error => console.warn('[X 视频双击全屏] 进入全屏失败', error));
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
      if (surface && !pending && !document.fullscreenElement && !surface.player.querySelector(SCRUBBER)) {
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
      video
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
    const timer = window.setTimeout(() => {
      var _pending;
      if (((_pending = pending) === null || _pending === void 0 ? void 0 : _pending.timer) === timer) pending = undefined;
      if (!target.isConnected || !player.contains(video) || !player.contains(target)) return;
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