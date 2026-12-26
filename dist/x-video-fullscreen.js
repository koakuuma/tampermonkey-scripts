// ==UserScript==
// @name         X (Twitter) 视频双击全屏
// @namespace    https://github.com/shangxueink
// @version      1.0.0
// @description  双击 X 时间线或帖子中的视频画面进入或退出全屏，保持播放或暂停状态。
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
  const PLAYER = '[data-testid="videoPlayer"]';
  const SCRUBBER = '[data-testid="scrubber"]';
  const CONTROLS = `a, input, select, textarea, [role="link"], [role="slider"], [role="menu"], [role^="menuitem"], ${SCRUBBER}`;
  let pending;
  let pressedOnSurface = false;
  let cooldownUntil = 0;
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
    const paused = video.paused;
    const muted = video.muted;
    function restorePlayback() {
      if (!video.isConnected || video.ended) return;
      if (video.muted !== muted) video.muted = muted;
      if (video.paused === paused) return;
      if (paused) video.pause();else video.play().catch(error => console.warn('[X 视频双击全屏] 恢复播放失败', error));
    }

    // X 在全屏切换后的渲染中也可能修改播放状态。
    function onFullscreenChange() {
      restorePlayback();
      requestAnimationFrame(restorePlayback);
    }
    document.addEventListener('fullscreenchange', onFullscreenChange, {
      once: true
    });
    window.setTimeout(() => document.removeEventListener('fullscreenchange', onFullscreenChange), COOLDOWN_MS);

    // 退出时无需等待隐藏的控制栏重新挂载。
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(error => console.warn('[X 视频双击全屏] 退出全屏失败', error));
      return;
    }
    const button = player.querySelector('[aria-label="全屏"], [aria-label="全螢幕"], [aria-label="Full screen" i], [aria-label="Fullscreen" i]');
    if (button) {
      button.click();
      // X 的原生全屏操作可能同时取消静音。
      restorePlayback();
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