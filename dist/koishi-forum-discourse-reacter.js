// ==UserScript==
// @name         Koishi Forum Discourse Reacter
// @namespace    https://github.com/shangxueink
// @version      0.7.0
// @description  短按查看未读内容，长按处理当前话题的可点赞帖子，支持取消、去重和计数。
// @author       shangxueink
// @license      MIT
// @match        https://forum.koishi.xyz/*
// @icon         https://koishi.chat/logo.png
// @grant        none
// @homepageURL  https://github.com/koakuuma/tampermonkey-scripts
// @supportURL   https://github.com/koakuuma/tampermonkey-scripts/issues
// @run-at       document-idle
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
;// ./src/runtime/dom.ts
function ready(start) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {
    once: true
  });else start();
}

/** 在同一帧合并宿主页面的多次重绘。由站点自己保证挂载幂等、指定观察范围。 */
function observeLayout(root, refresh, options = {
  childList: true,
  subtree: true
}) {
  let frame = 0;
  const observer = new MutationObserver(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      refresh();
    });
  });
  observer.observe(root, options);
  refresh();
  return () => {
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
  };
}

/** 包含新增节点自身。一次只在新增的子树中查找。 */
function visitMatches(node, selector, visit) {
  if (!(node instanceof Element)) return;
  if (node.matches(selector)) visit(node);
  for (const element of node.querySelectorAll(selector)) visit(element);
}
;// ./src/scripts/koishi-forum-discourse-reacter/index.ts




ready(() => {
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
    #koishi-reacter-heart-button { touch-action:none; -webkit-touch-callout:none; }
    .tm-reaction-status {position:fixed;z-index:2147483640;left:50%;top:18px;transform:translateX(-50%);
      background:var(--tm-bg);color:var(--tm-fg);border:1px solid var(--tm-line);border-radius:16px;
      max-width:calc(100vw - 20px);padding:10px 18px;box-sizing:border-box;box-shadow:var(--tm-shadow);
      pointer-events:none;white-space:nowrap;font:14px/1.5 var(--tm-font)}
  `);
  const unread = '/search?q=in%3Aunseen%20order%3Alatest';
  const status = document.createElement('output');
  controls(status);
  status.className = 'tm-reaction-status';
  status.setAttribute('aria-live', 'polite');
  let pointer;
  let button;
  let long = false;
  let timer = 0;
  let interval = 0;
  // Discourse 滚动时会在话题路径后更新楼层号，去重和停止判断按话题本身处理。
  function currentTopic() {
    const path = location.pathname;
    const prefix = '/t/topic/';
    const end = path.indexOf('/', prefix.length);
    return path.startsWith(prefix) && end !== -1 ? path.slice(0, end) : path;
  }
  let topic = '';
  const attempted = new Set();
  const confirmed = new Set();
  const pending = new Map();
  function cancel() {
    var _button, _button2;
    const old = pointer;
    pointer = undefined;
    long = false;
    clearTimeout(timer);
    clearInterval(interval);
    if (old !== undefined && (_button = button) !== null && _button !== void 0 && _button.hasPointerCapture(old)) button.releasePointerCapture(old);
    (_button2 = button) === null || _button2 === void 0 || (_button2 = _button2.querySelector('path')) === null || _button2 === void 0 || _button2.classList.remove('filled');
    status.remove();
    attempted.clear();
    confirmed.clear();
  }
  function react() {
    var _button3;
    if (!long || !((_button3 = button) !== null && _button3 !== void 0 && _button3.isConnected) || document.hidden || currentTopic() !== topic) return cancel();
    if (!topic.startsWith('/t/topic/')) return;
    for (const nav of document.querySelectorAll('nav.post-controls.collapsed')) {
      if (!long || currentTopic() !== topic) break;
      const post = nav.closest('[data-post-id],article[id],[id^="post_"]');
      const key = (post === null || post === void 0 ? void 0 : post.getAttribute('data-post-id')) || (post === null || post === void 0 ? void 0 : post.id) || nav;
      const actions = nav.querySelector('.discourse-reactions-actions');
      if (!actions) continue;
      if (actions.classList.contains('has-reacted')) {
        pending.delete(key);
        if (attempted.has(key)) confirmed.add(key);
        continue;
      }
      if (attempted.has(key)) continue;
      const target = actions.querySelector('.btn-toggle-reaction-like:not([disabled]):not([aria-disabled="true"]):not([title="请注册或登录以点赞此帖子"])');
      if (!target) continue;
      // 同一次手势永不重试。下一次手动长按也给未确认的操作留出响应时间。
      attempted.add(key);
      if (Date.now() - (pending.get(key) || 0) < 10000) continue;
      pending.set(key, Date.now());
      target.click();
    }
    if (!long) return;
    const message = `已确认 ${confirmed.size} · 待确认 ${attempted.size - confirmed.size} · 松开停止`;
    if (status.textContent !== message) status.textContent = message;
    if (!status.isConnected) document.body.append(status);
  }
  function mount() {
    var _button4;
    if ((_button4 = button) !== null && _button4 !== void 0 && _button4.isConnected) return;
    cancel();
    const headerButtons = document.querySelector('.icons.d-header-icons');
    if (!headerButtons || document.getElementById('koishi-reacter-heart-button')) return;
    const buttonContainer = document.createElement('li');
    buttonContainer.innerHTML = `
            <div class="koishi-heart-button-container">
                <button class="btn no-text btn-icon icon btn-flat koishi-heart-button"
                        id="koishi-reacter-heart-button"
                        title="单击查看未读帖子，长按为当前话题点赞，松开停止"
                        aria-label="单击查看未读帖子，长按为当前话题点赞"
                        type="button">
                    <svg class="koishi-heart-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path class="koishi-heart-path" fill-rule="evenodd" clip-rule="evenodd" d="M12 6.00019C10.2006 3.90317 7.19377 3.2551 4.93923 5.17534C2.68468 7.09558 2.36727 10.3061 4.13778 12.5772C5.60984 14.4654 10.0648 18.4479 11.5249 19.7369C11.6882 19.8811 11.7699 19.9532 11.8652 19.9815C11.9483 20.0062 12.0393 20.0062 12.1225 19.9815C12.2178 19.9532 12.2994 19.8811 12.4628 19.7369C13.9229 18.4479 18.3778 14.4654 19.8499 12.5772C21.6204 10.3061 21.3417 7.07538 19.0484 5.17534C16.7551 3.2753 13.7994 3.90317 12 6.00019Z"/>
                    </svg>
                </button>
            </div>
        `;
    headerButtons.prepend(buttonContainer);
    const heart = buttonContainer.querySelector('button');
    button = heart;
    controls(heart, '#ff6b6b');
    const inside = event => {
      const {
        left,
        right,
        top,
        bottom
      } = heart.getBoundingClientRect();
      return event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
    };
    heart.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0 || pointer !== undefined) return;
      event.preventDefault();
      if (topic !== currentTopic()) pending.clear();
      for (const [key, started] of pending) if (Date.now() - started >= 10000) pending.delete(key);
      topic = currentTopic();
      pointer = event.pointerId;
      if (heart.hasPointerCapture(pointer) === false && event.isTrusted) heart.setPointerCapture(pointer);
      timer = window.setTimeout(() => {
        var _heart$querySelector;
        if (topic !== currentTopic() || document.hidden || !heart.isConnected) return cancel();
        long = true;
        (_heart$querySelector = heart.querySelector('path')) === null || _heart$querySelector === void 0 || _heart$querySelector.classList.add('filled');
        animate(heart.querySelector('svg'), [{
          scale: '1'
        }, {
          scale: '1.2'
        }, {
          scale: '1'
        }], 290);
        react();
        if (long) interval = window.setInterval(react, 300);
      }, 500);
    };
    heart.onpointermove = event => {
      if (event.pointerId === pointer && !inside(event)) cancel();
    };
    heart.onpointerup = event => {
      if (event.pointerId !== pointer) return;
      const short = !long && inside(event) && topic === location.pathname && !document.hidden;
      cancel();
      if (short) location.assign(unread);
    };
    heart.onpointercancel = heart.onpointerleave = heart.onlostpointercapture = event => {
      if (event.pointerId === pointer) cancel();
    };
    heart.oncontextmenu = event => event.preventDefault();
    heart.onclick = event => {
      event.preventDefault();
      if (event.detail === 0 && pointer === undefined) location.assign(unread);
    };
  }
  const disconnect = observeLayout(document.body, mount);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel();
  });
  window.addEventListener('blur', cancel);
  window.addEventListener('popstate', cancel);
  window.addEventListener('pagehide', event => {
    cancel();
    if (!event.persisted) disconnect();
  });
});
/******/ })()
;