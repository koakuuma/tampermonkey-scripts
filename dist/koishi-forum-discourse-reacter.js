// ==UserScript==
// @name         Koishi Forum Discourse Reacter
// @namespace    https://github.com/shangxueink
// @version      0.6.0
// @description  长按爱心按钮为 Koishi 论坛的当前帖子所有可点赞内容点赞，松开停止
// @author       shangxueink
// @license      MIT
// @match        https://forum.koishi.xyz/*
// @icon         https://koishi.chat/logo.png
// @grant        none
// @homepageURL  https://github.com/koakuuma/tampermonkey-scripts
// @supportURL   https://github.com/koakuuma/tampermonkey-scripts/issues
// @downloadURL  https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/koishi-forum-discourse-reacter.js
// @updateURL    https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/koishi-forum-discourse-reacter.js
// ==/UserScript==
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

;// ./src/ui/base.ts
// 各用户脚本独立构建。选择器只覆盖显式标记的控件，不改写宿主页面的通用样式。
const base_motion = {
  ease: 'cubic-bezier(.2,.8,.25,1)',
  spring: 'cubic-bezier(.2,1.38,.36,1)',
  press: 115,
  hover: 180,
  change: 260,
  enter: 380,
  exit: 180,
  page: 430,
  count: 480
};
function base_canAnimate() {
  return !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function base_sheet(id, css) {
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  (document.head || document.documentElement).append(style);
}
;// ./src/ui/controls.ts

function controls(root, accent = '#326de3') {
  root.dataset.tmUi = '';
  root.style.setProperty('--tm-accent', accent);
  base_sheet('tm-control-style-v1', `
    [data-tm-ui] {
      --tm-ease: ${base_motion.ease}; --tm-spring: ${base_motion.spring};
      --tm-bg: #fff; --tm-fg: #1d2532; --tm-muted: #596679; --tm-soft: #f3f5f8;
      --tm-line: #7d899b40; --tm-shadow: 0 14px 54px #0e192121, 0 2px 9px #0e19210a;
      --tm-font: -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
    }
    @media (prefers-color-scheme: dark) {
      [data-tm-ui] {
        --tm-bg: #1d2026; --tm-fg: #f4f6fb; --tm-muted: #b2bccb; --tm-soft: #292e36;
        --tm-line: #aab4cc3b; --tm-shadow: 0 16px 54px #0005, 0 2px 8px #0002;
      }
    }
    [data-tm-ui] :is(button,select,input), [data-tm-ui][data-tm-action] {
      font-family: var(--tm-font); box-sizing: border-box;
    }
    [data-tm-ui] button:not(:disabled), [data-tm-action] { cursor: pointer; touch-action: manipulation; }
    [data-tm-ui] :is(button,select,input):focus-visible, [data-tm-ui][data-tm-action]:focus-visible {
      outline: 2px solid var(--tm-accent); outline-offset: 3px;
    }
    [data-tm-ui] button:disabled { cursor: default; }
    [data-tm-ui] [data-tm-card] {
      position: relative; isolation:isolate;
    }
    [data-tm-ui] [data-tm-card]::before {
      content:''; position:absolute; inset:0; border-radius:inherit; z-index:-1; pointer-events:none;
      opacity:0; transition:opacity .18s;
      background-image: radial-gradient(180px circle at var(--tm-x,50%) var(--tm-y,50%), var(--tm-glow,transparent), transparent);
    }
    @media (hover:hover) {
      [data-tm-ui] [data-tm-card]:hover::before { opacity:1; --tm-glow: color-mix(in srgb, var(--tm-accent) 7%, transparent); }
    }
    @media (prefers-reduced-motion:no-preference) {
      [data-tm-ui] button, [data-tm-ui][data-tm-action] {
        transition: scale ${base_motion.change}ms var(--tm-spring), background-color ${base_motion.hover}ms, color .18s,
          box-shadow .18s, border-color .18s, opacity .18s, filter .18s !important;
      }
      [data-tm-ui] button:enabled:hover, [data-tm-ui][data-tm-action]:hover { scale: 1.025; filter: brightness(1.045); }
      [data-tm-ui] button:enabled:active, [data-tm-ui][data-tm-action]:active {
        scale: .95; transition-duration: ${base_motion.press}ms !important;
      }
      [data-tm-ui] button svg { transition: scale .26s var(--tm-spring); }
      [data-tm-ui] button:active svg { scale: .9; }
      [data-tm-ui] :is(input,select) { transition: background-color .2s, box-shadow .2s, border-color .2s; }
    }
    @media (prefers-reduced-motion:reduce) {
      [data-tm-ui], [data-tm-ui] *, [data-tm-ui] *::before, [data-tm-ui] *::after {
        animation: none !important; transition: none !important; scroll-behavior: auto !important;
      }
    }
  `);
  if (root.matches('button,input[type=button],a,[role=button]')) root.dataset.tmAction = '';
}
function switches(root) {
  root.dataset.tmSwitches = '';
  sheet('tm-switch-style-v1', `
    [data-tm-switches] input[type=checkbox] {
      appearance: none; position: relative; display: inline-block; flex: none; vertical-align: middle;
      width: 38px; height: 23px; margin: 0 9px 0 0; padding: 0; border: 0; border-radius: 30px;
      background: #8793a578; cursor: pointer; box-shadow: inset 0 0 0 1px #74819533;
    }
    [data-tm-switches] input[type=checkbox]:checked { background: var(--tm-accent); }
    [data-tm-switches] input[type=checkbox]::before {
      content: ''; position: absolute; top: 3px; left: 3px; background: white; width: 17px; height: 17px;
      border-radius: 12px; box-shadow: 0 1px 4px #0003; transform-origin: left center;
      transition: transform .28s var(--tm-spring), scale .24s var(--tm-spring);
    }
    [data-tm-switches] input[type=checkbox]:checked::before { transform: translateX(15px); transform-origin: right center; }
    @media (prefers-reduced-motion:no-preference) {
      [data-tm-switches] input[type=checkbox]:active::before { scale: 1.25 .94; }
    }
    @media (forced-colors:active) {
      [data-tm-switches] input[type=checkbox] { appearance: auto; }
      [data-tm-switches] input[type=checkbox]::before { content: none; }
    }
  `);
}
function spotlight(card) {
  if (card.hasAttribute('data-tm-card')) return;
  card.dataset.tmCard = '';
  let frame = 0;
  card.addEventListener('pointermove', event => {
    if (frame || event.pointerType !== 'mouse' || !canAnimate()) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!card.isConnected) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--tm-x', event.clientX - rect.left + 'px');
      card.style.setProperty('--tm-y', event.clientY - rect.top + 'px');
    });
  });
}
;// ./src/ui/motion.ts

const playing = new WeakMap();
function animate(el, frames, duration = base_motion.change, easing = base_motion.ease) {
  var _playing$get;
  (_playing$get = playing.get(el)) === null || _playing$get === void 0 || _playing$get.cancel();
  if (!base_canAnimate() || !el.animate) return;
  const effect = el.animate(frames, {
    duration,
    easing
  });
  playing.set(el, effect);
  return effect;
}
function reveal(el) {
  const maskImage = 'linear-gradient(to bottom right,black 32%,transparent 68%)';
  animate(el, [{
    maskImage,
    maskSize: '320% 320%',
    maskPosition: '100% 100%'
  }, {
    maskImage,
    maskSize: '320% 320%',
    maskPosition: '0% 0%'
  }], motion.page, 'cubic-bezier(.22,.55,.28,1)');
}

// 用独立的 translate / scale 属性保留定位用的 transform。
function panelMotion(panel, trigger, exiting = false, done) {
  const rect = panel.getBoundingClientRect();
  const from = trigger === null || trigger === void 0 ? void 0 : trigger.getBoundingClientRect();
  const delta = from !== null && from !== void 0 && from.width ? `${from.left + from.width / 2 - rect.left - rect.width / 2}px ${from.top + from.height / 2 - rect.top - rect.height / 2}px` : '0 12px';
  const small = {
    translate: delta,
    scale: from !== null && from !== void 0 && from.width ? '.18' : '.96',
    opacity: 0
  };
  const large = {
    translate: '0 0',
    scale: '1',
    opacity: 1
  };
  const style = getComputedStyle(panel);
  const current = {
    translate: style.translate,
    scale: style.scale,
    opacity: style.opacity
  };
  const effect = animate(panel, exiting ? [current, small] : [small, large], exiting ? motion.exit : motion.enter);
  if (!effect) done === null || done === void 0 || done();else if (done) effect.onfinish = done;
}
;// ./src/scripts/koishi-forum-discourse-reacter/index.ts




// Koishi Forum Discourse Reacter
// 长按爱心按钮为当前帖子所有可点赞内容点赞

(function () {
  'use strict';

  // 状态变量
  let isLongPressing = false;
  let longPressTimer = null;
  let reactInterval = null;
  let heartButton = null;
  let heartPath = null;

  // 长按触发时间（毫秒）
  const LONG_PRESS_DURATION = 500;
  // 点赞间隔时间（毫秒）
  const REACT_INTERVAL = 300;
  base_sheet('tm-forum-heart', `
    #koishi-reacter-heart-button {
      position:relative; display:grid; place-items:center; width:40px; height:40px; padding:0;
      color:inherit; background:transparent; border:0; border-radius:50%; user-select:none;
    }
    #koishi-reacter-heart-button:hover { background:#ff6b6b17; color:#ed5965; }
    #koishi-reacter-heart-button .koishi-heart-svg { width:23px; height:23px; stroke:currentColor; stroke-width:1.8; stroke-linejoin:round; }
    #koishi-reacter-heart-button .koishi-heart-path { fill:transparent; transition:fill .16s,stroke .16s; }
    #koishi-reacter-heart-button .filled { fill:#ff6b6b; stroke:#ff6b6b; }
    #koishi-reacter-heart-button:active { background:#ff6b6b26; }
  `);

  // 显示实心爱心并触发跳动动画
  function showFilledHeart() {
    var _heartButton;
    if (heartPath) {
      heartPath.classList.add('filled');
    }

    // 触发跳动动画
    const heartSvg = (_heartButton = heartButton) === null || _heartButton === void 0 ? void 0 : _heartButton.querySelector('.koishi-heart-svg');
    if (heartSvg) {
      animate(heartSvg, [{
        transform: 'scale(1)'
      }, {
        transform: 'scale(1.2)'
      }, {
        transform: 'scale(1)'
      }], 290);
    }
  }

  // 显示空心爱心
  function showEmptyHeart() {
    if (heartPath) {
      heartPath.classList.remove('filled');
    }
  }

  // 执行点赞操作
  function reactToPosts() {
    if (!window.location.href.startsWith('https://forum.koishi.xyz/t/topic/')) {
      return;
    }
    try {
      // 查找所有未点赞的点赞按钮
      const postControls = document.querySelectorAll('nav.post-controls.collapsed');
      postControls.forEach(control => {
        const reactionButton = control.querySelector('.discourse-reactions-actions:not(.has-reacted) .btn-toggle-reaction-like:not([title="请注册或登录以点赞此帖子"])');
        if (reactionButton) {
          console.log('[Koishi Reacter] 点赞帖子');
          reactionButton.click();
        }
      });
    } catch (error) {
      console.error('[Koishi Reacter] 点赞过程中出错:', error);
    }
  }

  // 开始长按点赞
  function startLongPress() {
    if (isLongPressing) {
      return;
    }
    isLongPressing = true;
    showFilledHeart();

    // 立即执行一次点赞
    reactToPosts();

    // 设置定时器持续点赞
    reactInterval = window.setInterval(() => {
      reactToPosts();
    }, REACT_INTERVAL);
    console.log('[Koishi Reacter] 开始长按点赞');
  }

  // 停止长按点赞
  function stopLongPress() {
    if (!isLongPressing) {
      return;
    }
    isLongPressing = false;
    showEmptyHeart();
    if (reactInterval !== null) {
      clearInterval(reactInterval);
      reactInterval = null;
    }
    console.log('[Koishi Reacter] 停止长按点赞');
  }

  // 处理单击事件
  function handleClick(event) {
    // 如果是长按触发的，不执行单击操作
    if (isLongPressing || longPressTimer !== null) {
      return;
    }

    // 单击跳转到未读帖子页面
    window.location.href = 'https://forum.koishi.xyz/search?q=in%3Aunseen%20order%3Alatest';
  }

  // 处理鼠标按下事件
  function handleMouseDown(event) {
    event.preventDefault();

    // 清除之前的定时器
    if (longPressTimer !== null) {
      clearTimeout(longPressTimer);
    }

    // 设置长按定时器
    longPressTimer = window.setTimeout(() => {
      startLongPress();
      longPressTimer = null;
    }, LONG_PRESS_DURATION);
  }

  // 处理鼠标松开事件
  function handleMouseUp(event) {
    // 如果是长按状态，停止点赞
    if (isLongPressing) {
      stopLongPress();
      event.preventDefault();
      return;
    }

    // 清除长按定时器
    if (longPressTimer !== null) {
      clearTimeout(longPressTimer);
      longPressTimer = null;

      // 如果没有触发长按，执行单击操作
      handleClick(event);
    }
  }

  // 处理触摸开始事件（移动端）
  function handleTouchStart(event) {
    event.preventDefault();
    if (longPressTimer !== null) {
      clearTimeout(longPressTimer);
    }
    longPressTimer = window.setTimeout(() => {
      startLongPress();
      longPressTimer = null;
    }, LONG_PRESS_DURATION);
  }

  // 处理触摸结束事件（移动端）
  function handleTouchEnd(event) {
    // 如果是长按状态，停止点赞
    if (isLongPressing) {
      stopLongPress();
      event.preventDefault();
      return;
    }

    // 清除长按定时器
    if (longPressTimer !== null) {
      clearTimeout(longPressTimer);
      longPressTimer = null;

      // 如果没有触发长按，执行单击操作（跳转）
      window.location.href = 'https://forum.koishi.xyz/search?q=in%3Aunseen%20order%3Alatest';
    }
  }

  // 添加爱心按钮到页面
  function addHeartButton() {
    const headerButtons = document.querySelector('.icons.d-header-icons');
    if (!headerButtons) {
      console.warn('[Koishi Reacter] 未找到页面头部按钮区域');
      return;
    }

    // 检查是否已经添加过按钮
    if (document.getElementById('koishi-reacter-heart-button')) {
      return;
    }
    const buttonContainer = document.createElement('li');
    buttonContainer.innerHTML = `
            <div class="koishi-heart-button-container">
                <button class="btn no-text btn-icon icon btn-flat koishi-heart-button" 
                        id="koishi-reacter-heart-button" 
                        title="单击：打开未读帖子 | 长按：为当前帖子所有内容点赞" 
                        aria-label="点赞按钮" 
                        type="button">
                    <svg class="koishi-heart-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path class="koishi-heart-path" fill-rule="evenodd" clip-rule="evenodd" d="M12 6.00019C10.2006 3.90317 7.19377 3.2551 4.93923 5.17534C2.68468 7.09558 2.36727 10.3061 4.13778 12.5772C5.60984 14.4654 10.0648 18.4479 11.5249 19.7369C11.6882 19.8811 11.7699 19.9532 11.8652 19.9815C11.9483 20.0062 12.0393 20.0062 12.1225 19.9815C12.2178 19.9532 12.2994 19.8811 12.4628 19.7369C13.9229 18.4479 18.3778 14.4654 19.8499 12.5772C21.6204 10.3061 21.3417 7.07538 19.0484 5.17534C16.7551 3.2753 13.7994 3.90317 12 6.00019Z"/>
                    </svg>
                </button>
            </div>
        `;
    headerButtons.insertBefore(buttonContainer, headerButtons.firstChild);

    // 获取按钮元素和爱心路径
    heartButton = document.getElementById('koishi-reacter-heart-button');
    heartPath = buttonContainer.querySelector('.koishi-heart-path');
    if (heartButton) {
      controls(heartButton, '#ff6b6b');
      // 添加鼠标事件监听器
      heartButton.addEventListener('mousedown', handleMouseDown);
      heartButton.addEventListener('mouseup', handleMouseUp);
      heartButton.addEventListener('mouseleave', handleMouseUp);

      // 添加触摸事件监听器（移动端）
      heartButton.addEventListener('touchstart', handleTouchStart, {
        passive: false
      });
      heartButton.addEventListener('touchend', handleTouchEnd);
      heartButton.addEventListener('touchcancel', handleTouchEnd);
      console.log('[Koishi Reacter] 爱心按钮已添加');
    }
  }

  // 初始化
  function init() {
    // 等待页面加载完成后添加按钮
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', addHeartButton);
    } else {
      addHeartButton();
    }

    // 使用 MutationObserver 监听页面变化，确保按钮始终存在
    const observer = new MutationObserver(() => {
      if (!document.getElementById('koishi-reacter-heart-button')) {
        addHeartButton();
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    console.log('[Koishi Reacter] 脚本已初始化');
  }

  // 启动脚本
  init();
})();
/******/ })()
;