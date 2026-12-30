// ==UserScript==
// @name         Gateway Auto Login
// @name:zh-CN   网关自动登录
// @namespace    https://github.com/shangxueink
// @version      3.6.0
// @description  Automatic sign-in for two campus gateways with optional password storage and bounded retries.
// @description:zh-CN 双网关自动登录，可选择由用户脚本记住密码，支持手动接管和有限次数重试。
// @author       shangxueink
// @license      MIT
// @match        http://172.19.0.1/*
// @match        http://192.168.255.4/*
// @grant        GM_getValue
// @grant        GM_setValue
// @run-at       document-end
// @homepageURL  https://github.com/koakuuma/tampermonkey-scripts
// @supportURL   https://github.com/koakuuma/tampermonkey-scripts/issues
// @downloadURL  https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/gateway-auto-login.js
// @updateURL    https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/gateway-auto-login.js
// ==/UserScript==
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

;// ./src/ui/base.ts
// 各用户脚本独立构建。选择器只覆盖显式标记的控件，不改写宿主页面的通用样式。
const motion = {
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
function canAnimate() {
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

function controls_controls(root, accent = '#326de3') {
  root.dataset.tmUi = '';
  root.style.setProperty('--tm-accent', accent);
  base_sheet('tm-control-style-v1', `
    [data-tm-ui] {
      --tm-ease: ${motion.ease}; --tm-spring: ${motion.spring};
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
        transition: scale ${motion.change}ms var(--tm-spring), background-color ${motion.hover}ms, color .18s,
          box-shadow .18s, border-color .18s, opacity .18s, filter .18s !important;
      }
      [data-tm-ui] button:enabled:hover, [data-tm-ui][data-tm-action]:hover { scale: 1.025; filter: brightness(1.045); }
      [data-tm-ui] button:enabled:active, [data-tm-ui][data-tm-action]:active {
        scale: .95; transition-duration: ${motion.press}ms !important;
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
  base_sheet('tm-switch-style-v1', `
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
function animate(el, frames, duration = motion.change, easing = motion.ease) {
  var _playing$get;
  (_playing$get = playing.get(el)) === null || _playing$get === void 0 || _playing$get.cancel();
  if (!canAnimate() || !el.animate) return;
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
;// ./src/ui/notice.ts


let current;
function notice(message, tone = 'info') {
  var _current;
  const box = document.createElement('div');
  (_current = current) === null || _current === void 0 || _current.remove();
  current = box;
  box.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  box.textContent = message;
  const color = {
    info: '#2362bd',
    error: '#b92f3a',
    success: '#16764f'
  }[tone];
  box.style.cssText = `position:fixed;inset:18px auto auto 50%;transform:translateX(-50%);z-index:2147483647;
    width:max-content;max-width:calc(100vw - 40px);padding:11px 18px;border-radius:16px;color:#fff;
    background:${color};box-shadow:0 6px 24px #0002;font:500 14px/1.5 system-ui;overflow-wrap:anywhere;pointer-events:none`;
  const hosts = document.querySelectorAll('dialog[open][data-tm-ui]:not([inert])');
  (hosts[hosts.length - 1] || document.body).append(box);
  animate(box, [{
    translate: '0 -12px',
    opacity: 0
  }, {
    translate: '0 0',
    opacity: 1
  }]);
  const timer = window.setTimeout(dismiss, 3200);
  function dismiss() {
    window.clearTimeout(timer);
    if (current === box) current = undefined;
    if (!box.isConnected) return;
    const exit = animate(box, [{
      opacity: 1
    }, {
      opacity: 0
    }], motion.exit);
    if (exit) exit.onfinish = () => box.remove();else box.remove();
  }
  return dismiss;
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
;// ./src/runtime/config.ts
/** 站点存储可能被禁用。读取失败时由调用方沿用当前内存值，不记录原始配置。 */
function readValue(key, session = false) {
  try {
    return (session ? sessionStorage : localStorage).getItem(key);
  } catch {
    return null;
  }
}
function writeValue(key, value, session = false) {
  try {
    const storage = session ? sessionStorage : localStorage;
    if (value === null) storage.removeItem(key);else storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
function parseRecord(raw) {
  try {
    const data = raw && JSON.parse(raw);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {/* 配置损坏时保留原值，用户保存后再替换。 */}
  return {};
}
function integer(value, fallback, min, max) {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}
function flag(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}
function onStorageChange(update) {
  function sync(event) {
    try {
      if (event.storageArea !== localStorage) return;
    } catch {
      return;
    }
    update(event.key, event.newValue);
  }
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}
;// ./src/scripts/gateway-auto-login/config.ts

const legacyKey = 'gatewayAutoLoginConfig';
const key = 'gateway.' + location.origin;
const privateStorage = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
function normalize(data) {
  return {
    autologin: flag(data.autologin, true),
    loginfo: flag(data.loginfo, false),
    username: typeof data.username === 'string' ? data.username : '',
    password: typeof data.password === 'string' ? data.password : '',
    remember: flag(data.remember, false),
    operator: integer(data.operator, 2, 0, 3),
    typingSpeed: integer(data.typingSpeed, 5, 1, 6),
    refreshInterval: integer(data.refreshInterval, 60, 10, 86400),
    maxRefreshAttempts: integer(data.maxRefreshAttempts, 3, 1, 1000)
  };
}
function loadConfig() {
  const old = parseRecord(readValue(legacyKey));
  const legacy = typeof old.password === 'string' && !!old.password;
  if (privateStorage) {
    try {
      const stored = GM_getValue(key, null);
      if (stored && typeof stored === 'object' && 'version' in stored && stored.version === 1) {
        const config = normalize(stored);
        if (!config.remember) config.password = '';
        return {
          config,
          legacy,
          migrate: false
        };
      }
    } catch {/* 未授权时仍允许手动登录。 */}
  }
  return {
    config: normalize({
      ...old,
      remember: false
    }),
    legacy,
    migrate: legacy
  };
}
function saveConfig(config) {
  const stored = {
    ...config,
    version: 1,
    password: config.remember ? config.password : ''
  };
  if (privateStorage) {
    GM_setValue(key, stored);
    const check = GM_getValue(key, null);
    if (!check || typeof check !== 'object' || Object.entries(stored).some(([name, value]) => check[name] !== value)) throw new Error('配置保存未确认，已保留旧设置。');
    // 只有用户主动保存，且新配置写入成功，才移除旧版站点副本。
    if (readValue(legacyKey) !== null && !writeValue(legacyKey, null)) throw new Error('新配置已保存，但原站点中的旧配置未能移除。');
  } else if (config.remember || !writeValue(legacyKey, JSON.stringify(stored))) throw new Error('存储不可用，请使用手动登录。');
}
;// ./src/ui/dialogs.ts




/** 由调用者决定何时开始、结束动画。图库和表单共用模态层的键盘与焦点管理。 */
function presentDialog(dialog, dismiss, transparent = false) {
  var _focusable$;
  if (typeof dialog.showModal === 'function') {
    document.body.append(dialog);
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      dialog.remove();
    };
  }
  const previous = document.activeElement;
  const backdrop = document.createElement('div');
  backdrop.setAttribute('data-tm-backdrop', '');
  backdrop.style.cssText = 'position:fixed;top:0;bottom:0;left:0;right:0;z-index:2147483646;display:flex;overflow:auto';
  if (!transparent) backdrop.style.background = '#11132570';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.open = true;
  dialog.setAttribute('open', '');
  dialog.style.display = 'block';
  backdrop.append(dialog);
  document.body.append(backdrop);
  backdrop.onclick = event => {
    if (event.target === backdrop) dismiss();
  };
  const focusable = () => Array.from(dialog.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled,a[href],[tabindex="0"]')).filter(el => el.getClientRects().length);
  function onKey(event) {
    var _items$next;
    if (event.key !== 'Escape' && event.key !== 'Tab') return;
    const layers = document.querySelectorAll('[data-tm-backdrop]');
    if (layers[layers.length - 1] !== backdrop) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === 'Escape') return dismiss();
    const items = focusable();
    const current = items.indexOf(document.activeElement);
    const step = event.shiftKey ? -1 : 1;
    const next = current < 0 ? event.shiftKey ? items.length - 1 : 0 : (current + step + items.length) % items.length;
    (_items$next = items[next]) === null || _items$next === void 0 || _items$next.focus({
      preventScroll: true
    });
  }
  document.addEventListener('keydown', onKey, true);
  (_focusable$ = focusable()[0]) === null || _focusable$ === void 0 || _focusable$.focus({
    preventScroll: true
  });
  return () => {
    document.removeEventListener('keydown', onKey, true);
    dialog.open = false;
    dialog.removeAttribute('open');
    dialog.remove();
    backdrop.remove();
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus({
      preventScroll: true
    });
  };
}
function modal(dialog, trigger, onClosed) {
  let closing = false;
  const release = presentDialog(dialog, close);
  panelMotion(dialog, trigger);
  function close() {
    if (closing) return;
    closing = true;
    dialog.inert = true;
    panelMotion(dialog, trigger, true, () => {
      release();
      onClosed === null || onClosed === void 0 || onClosed();
    });
  }
  dialog.oncancel = event => {
    event.preventDefault();
    close();
  };
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
  });
  return close;
}
function confirmAction(title, message, action, trigger, accent, onConfirm) {
  const dialog = document.createElement('dialog');
  dialog.className = 'tm-confirm-action';
  dialog.setAttribute('aria-label', title);
  controls(dialog, accent);
  sheet('tm-confirm-style', `
    dialog.tm-confirm-action { box-sizing:border-box; padding:24px; width:min(380px,92vw); margin:auto;
      color:var(--tm-fg);background:var(--tm-bg);border:1px solid var(--tm-line);border-radius:20px;
      box-shadow:var(--tm-shadow);font: 15px/1.6 var(--tm-font); }
    dialog.tm-confirm-action::backdrop { background:#11132570; }
    dialog.tm-confirm-action strong { font-size:19px; }
    dialog.tm-confirm-action p { color:var(--tm-muted);margin:12px 0 20px; }
    dialog.tm-confirm-action footer { display:flex;gap:10px; }
    dialog.tm-confirm-action button { border:0;border-radius:12px;height:42px;flex:1;background:var(--tm-soft);color:inherit; }
    dialog.tm-confirm-action button:last-child { background:var(--tm-accent);color:white; }
  `);
  dialog.innerHTML = '<strong></strong><p></p><footer><button type="button">取消</button><button type="button"></button></footer>';
  dialog.querySelector('strong').textContent = title;
  dialog.querySelector('p').textContent = message;
  const [cancel, confirm] = dialog.querySelectorAll('button');
  confirm.textContent = action;
  const close = modal(dialog, trigger);
  cancel.onclick = close;
  confirm.onclick = () => {
    onConfirm();
    close();
  };
}
;// ./src/scripts/gateway-auto-login/settings.ts





function showSettings(config, legacy, noOperator, trigger, apply) {
  const panel = document.createElement('dialog');
  panel.id = 'tm-gateway';
  panel.setAttribute('aria-labelledby', 'config-heading');
  controls_controls(panel, '#209353');
  switches(panel);
  panel.innerHTML = `
    <h2 id="config-heading">网关自动登录</h2>
    <div>
      <label>教职工号 / 学号<input id="config-username" autocomplete="off" type="text"></label>
      <label>密码<input id="config-password" type="password" autocomplete="off"></label>
      <label>运营商<select id="config-operator">
        <option>校园网</option><option>中国移动</option><option>中国联通</option><option>中国电信</option>
      </select></label>
      <label>输入速度<select id="config-typing-speed">
        <option>超慢</option><option>慢</option><option>中等</option><option>稍快</option><option>快</option><option>极速</option>
      </select></label>
      <div class="toggle"><label><input id="config-autologin" type="checkbox">启用自动登录</label></div>
      <div class="toggle"><label><input id="config-loginfo" type="checkbox">启用调试日志</label></div>
      <label>刷新间隔（秒）<input id="config-refresh-interval" type="number" min="10" max="86400"></label>
      <label>最大刷新次数<input id="config-max-refresh" type="number" min="1" max="1000"></label>
      <div class="toggle"><label><input id="config-remember" type="checkbox">在脚本中记住密码</label></div>
      <p class="privacy"></p>
      <p role="alert"></p>
      <button type="button" id="cancel-config">本次手动登录</button>
      <button type="button" id="save-config">保存配置</button>
    </div>`;
  base_sheet('tm-gateway-style', `
    #tm-gateway { position:fixed;inset:0;box-sizing:border-box;padding:clamp(16px,5vh,56px) 16px;overflow:auto;
      color:var(--tm-fg);background:var(--tm-soft);font:14px/1.55 var(--tm-font); }
    #tm-gateway h2 { margin:0 auto 20px;color:inherit;max-width:590px;font-size:26px;letter-spacing:-.6px; }
    #tm-gateway > div { box-sizing:border-box;max-width:590px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
      background-color:var(--tm-bg);border-radius:22px;box-shadow:var(--tm-shadow);margin:auto;padding:clamp(18px,4vw,30px);gap:20px; }
    #tm-gateway label { font-size:14px;font-weight:550;display:block; }
    #tm-gateway .toggle label { display:flex; align-items:center; min-height:32px; cursor:pointer; }
    #tm-gateway :is(input:not([type=checkbox]),select) { display:block; width:100%; height:43px; margin-top:7px;
      border:1px solid var(--tm-line); border-radius:11px; background:var(--tm-soft);color:inherit;padding:0 12px;font-size:16px; }
    #tm-gateway :is(input,select):focus { box-shadow:0 0 0 4px #20935318; }
    @supports (appearance:base-select) and selector(select::picker(select)) {
      #tm-gateway select, #tm-gateway select::picker(select) { appearance:base-select; }
      #tm-gateway select:enabled { display:flex; align-items:center; justify-content:space-between; }
      #tm-gateway select::picker-icon { color:var(--tm-muted); font-size:12px; }
      #tm-gateway select::picker(select) {
        padding:5px; border-radius:14px; border:1px solid var(--tm-line); box-shadow:var(--tm-shadow);
        color:var(--tm-fg); background:var(--tm-bg); margin-block:4px;
        transform-origin:top; transform:scale(.98,.9); opacity:0;
      }
      #tm-gateway select:open::picker(select) { opacity:1; transform:none; }
      #tm-gateway option { border-radius:9px; padding:8px 12px; }
      #tm-gateway option:checked { color:var(--tm-accent); font-weight:600; }
      #tm-gateway option:is(:hover,:focus-visible) { background:var(--tm-soft); }
      @media (prefers-reduced-motion:no-preference) {
        #tm-gateway select::picker(select) {
          transition:opacity .15s, transform .22s var(--tm-ease), overlay .2s allow-discrete, display .2s allow-discrete;
        }
        @starting-style { #tm-gateway select:open::picker(select) { opacity:0; transform:scale(.98,.9); } }
      }
    }
    #tm-gateway #save-config { grid-column:1/-1; border:none; background:#18854b;color:white;height:46px;border-radius:13px;font-size:16px; }
    #tm-gateway p { grid-column:1/-1;margin:0;text-align:center;font-size:13px;color:var(--tm-muted); }
    @media(max-width:520px){ #tm-gateway > div {grid-template-columns:1fr;gap:13px} }
  `);
  base_sheet('tm-gateway-dialog', `
    dialog#tm-gateway {width:100%;height:100%;border:0;max-width:none;max-height:none;margin:0}
    #tm-gateway > div > .toggle:last-of-type {grid-column:1/-1}
    #tm-gateway p {text-align:left}
    #tm-gateway p[role=alert] {color:#d05243}
    #tm-gateway p:empty {display:none}
    #tm-gateway #cancel-config {background:var(--tm-soft);color:inherit;font-size:15px;border:none;border-radius:13px;height:46px}
    #tm-gateway #save-config {grid-column:auto}
  `);
  const input = name => panel.querySelector('#config-' + name);
  const operator = panel.querySelector('#config-operator');
  const speed = panel.querySelector('#config-typing-speed');
  operator.selectedIndex = config.operator;
  operator.disabled = noOperator;
  speed.selectedIndex = config.typingSpeed - 1;
  input('username').value = config.username;
  input('password').placeholder = config.password ? '留空沿用已有密码' : '请输入密码';
  input('refresh-interval').valueAsNumber = config.refreshInterval;
  input('max-refresh').valueAsNumber = config.maxRefreshAttempts;
  input('autologin').checked = config.autologin;
  input('loginfo').checked = config.loginfo;
  input('remember').disabled = !privateStorage;
  input('remember').checked = privateStorage && config.remember;
  const save = panel.querySelector('#save-config');
  const explain = () => {
    panel.querySelector('.privacy').textContent = (legacy ? '检测到旧版站点配置。保存后会移除站点副本，取消则保留。' : '') + (input('remember').checked ? '密码保存在用户脚本存储中，下次可自动登录。' : '不记住密码时仅本次使用，刷新后需重新输入。') + '当前网关使用 HTTP，请仅在可信网络中使用。';
    save.textContent = input('autologin').checked ? '保存配置并登录' : '保存配置';
  };
  input('remember').onchange = input('autologin').onchange = explain;
  explain();
  let saved;
  const card = panel.querySelector('div');
  spotlight(card);
  const theme = matchMedia('(prefers-color-scheme: dark)');
  const refresh = () => reveal(card);
  theme.addEventListener('change', refresh);
  const close = modal(panel, trigger, () => {
    theme.removeEventListener('change', refresh);
    if (saved) apply(saved);
  });
  panel.querySelector('#cancel-config').onclick = close;
  save.onclick = () => {
    const next = {
      autologin: input('autologin').checked,
      loginfo: input('loginfo').checked,
      username: input('username').value.trim(),
      password: input('password').value || (input('username').value.trim() === config.username ? config.password : ''),
      remember: input('remember').checked,
      operator: operator.selectedIndex,
      typingSpeed: speed.selectedIndex + 1,
      refreshInterval: input('refresh-interval').valueAsNumber,
      maxRefreshAttempts: input('max-refresh').valueAsNumber
    };
    const message = panel.querySelector('[role=alert]');
    if ((next.autologin || next.remember) && (!next.username || !next.password)) {
      message.textContent = '请填写账号和密码，或关闭自动登录与记住密码。';
      return;
    }
    if (!(next.refreshInterval >= 10 && next.refreshInterval <= 86400 && Number.isInteger(next.refreshInterval)) || !(next.maxRefreshAttempts >= 1 && next.maxRefreshAttempts <= 1000 && Number.isInteger(next.maxRefreshAttempts))) {
      message.textContent = '刷新间隔范围为 10～86400 秒，刷新次数为 1～1000 的整数。';
      return;
    }
    try {
      saveConfig(next);
      saved = next;
      close();
    } catch {
      message.textContent = '保存未完成，请检查脚本存储权限及旧配置。';
    }
  };
}
;// ./src/scripts/gateway-auto-login/index.ts







const attemptsKey = 'gateway.login.attempts';
const noOperator = location.hostname === '192.168.255.4';
const {
  config,
  legacy,
  migrate
} = loadConfig();
const speeds = [[200, 400], [100, 300], [50, 150], [20, 80], [5, 15], [1, 5]];
let pendingMigration = migrate;
let hasLegacy = legacy;
let active;
const toolbar = document.createElement('div');
// 页面可能在最后一次尝试或手动接管后才异步写入成功状态。
const result = new MutationObserver(() => {
  if (loggedIn()) success();
});
function loggedIn() {
  var _document$querySelect;
  const tips = ((_document$querySelect = document.querySelector('div[name="PageTips"]')) === null || _document$querySelect === void 0 ? void 0 : _document$querySelect.textContent) || '';
  return tips.indexOf('您已经成功登录') !== -1;
}
function resetAttempts() {
  writeValue(attemptsKey, null, true);
}
function stop(message = '') {
  var _active;
  (_active = active) === null || _active === void 0 || _active.abort();
  active = undefined;
  toolbar.querySelector('span').textContent = message;
  toolbar.querySelector('.manual').hidden = true;
}
function success() {
  result.disconnect();
  resetAttempts();
  stop();
  notice('已成功登录', 'success');
}
function configure() {
  if (document.getElementById('tm-gateway')) return;
  stop();
  showSettings(config, hasLegacy, noOperator, toolbar.querySelector('.edit'), next => {
    Object.assign(config, next);
    pendingMigration = hasLegacy = false;
    resetAttempts();
    if (config.autologin && !loggedIn()) start();else notice('已保存设置', 'success');
  });
}
function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    const cancel = () => {
      window.clearTimeout(timer);
      reject(new DOMException('已停止', 'AbortError'));
    };
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', cancel);
      resolve();
    }, ms);
    if (signal.aborted) cancel();else signal.addEventListener('abort', cancel, {
      once: true
    });
  });
}
async function fill(input, value, signal) {
  const [min, max] = speeds[config.typingSpeed - 1];
  input.value = '';
  input.focus();
  input.click();
  for (const text of config.typingSpeed === 6 ? [value] : value) {
    if (signal.aborted || !input.isConnected || loggedIn()) return;
    input.value += text;
    input.dispatchEvent(new InputEvent('input', {
      bubbles: true,
      data: text,
      inputType: 'insertText'
    }));
    await wait(min + Math.random() * (max - min), signal);
  }
  input.dispatchEvent(new Event('change', {
    bubbles: true
  }));
}
function loginForm() {
  const username = document.querySelector(noOperator ? 'input[name="DDDDD"][maxlength="30"][placeholder="账号"]' : 'input[name="DDDDD"][type="text"][maxlength="30"]');
  const password = document.querySelector(noOperator ? 'input[name="upass"][maxlength="30"][placeholder="密码"]' : 'input[name="upass"][type="password"][maxlength="30"]');
  const button = document.querySelector('input[name="0MKKey"][value="登录"]');
  const operator = document.querySelector('select[name="ISP_select"]');
  if (!username || !password || !button || !noOperator && !operator) return;
  return {
    username,
    password,
    button,
    operator
  };
}
async function gateway_auto_login_submit(signal, used) {
  // 网关在 DOM 就绪后才插入表单，等待期间随时允许用户接管。
  await wait(500, signal);
  let form = loginForm();
  for (let i = 0; !form && i < 16; i++) {
    if (loggedIn()) return success();
    await wait(250, signal);
    form = loginForm();
  }
  if (loggedIn()) return success();
  if (!form) return stop('未找到登录表单，请手动登录');
  const {
    username,
    password,
    button,
    operator
  } = form;
  if (config.loginfo) console.info('[Gateway] 正在填写登录表单');
  await fill(username, config.username, signal);
  await wait(100, signal);
  await fill(password, config.password, signal);
  if (operator && !noOperator) {
    const provider = ['校园网', '中国移动', '中国联通', '中国电信'][config.operator];
    const option = Array.from(operator.options).find(item => item.text.trim() === provider);
    if (option) {
      operator.selectedIndex = option.index;
      operator.dispatchEvent(new Event('change', {
        bubbles: true
      }));
    }
  }
  await wait(200, signal);
  if (loggedIn()) return success();
  if (signal.aborted || !button.isConnected || !username.isConnected || !password.isConnected || username.value !== config.username || password.value !== config.password) return stop('表单已变化，请手动登录');

  // 提交可能直接导致页面导航。先记录次数，避免跨刷新重置上限。
  const tracked = writeValue(attemptsKey, String(used + 1), true);
  if (!tracked && config.remember) return stop('无法保存计数，请手动登录');
  button.click();
  if (signal.aborted) return;
  if (loggedIn()) return success();
  if (!tracked || !config.remember || used >= config.maxRefreshAttempts) {
    stop(!tracked ? '无法保存计数，已停用重试' : config.remember ? '已达重试上限' : '本次登录后不自动重试');
    return;
  }
  const until = Date.now() + config.refreshInterval * 1000;
  const tick = () => {
    if (signal.aborted) return;
    if (loggedIn()) return success();
    const seconds = Math.ceil((until - Date.now()) / 1000);
    if (seconds <= 0) {
      stop();
      location.reload();
      return;
    }
    toolbar.querySelector('span').textContent = `${seconds} 秒后重试 · 剩余 ${config.maxRefreshAttempts - used} 次`;
  };
  const timer = window.setInterval(tick, 1000);
  signal.addEventListener('abort', () => clearInterval(timer), {
    once: true
  });
  tick();
}
function start() {
  if (loggedIn()) return success();
  if (pendingMigration) return configure();
  if (!config.autologin) return;
  if (!config.username || !config.password) return configure();
  const stored = Number(readValue(attemptsKey, true));
  const used = Number.isSafeInteger(stored) && stored >= 0 ? stored : 0;
  if (used > config.maxRefreshAttempts) return stop('已达重试上限，保存配置后可重试');
  stop('准备登录…');
  active = new AbortController();
  toolbar.querySelector('.manual').hidden = false;
  const {
    signal
  } = active;
  gateway_auto_login_submit(signal, used).catch(() => {
    if (!signal.aborted) stop('登录未完成，请手动登录');
  });
}
if (window.top === window.self) ready(() => {
  toolbar.id = 'tm-gateway-controls';
  controls_controls(toolbar, '#18854b');
  toolbar.innerHTML = '<span></span><button type="button" class="manual" hidden>本次手动登录</button><button type="button" class="edit">配置自动登录</button>';
  base_sheet('tm-gateway-controls-css', `
    #tm-gateway-controls {position:fixed;inset:12px 12px auto auto;z-index:10000;max-width:calc(100vw - 24px);
      display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end;font:14px/1.4 var(--tm-font)}
    #tm-gateway-controls button,#tm-gateway-controls span:not(:empty) {color:var(--tm-fg);background:var(--tm-bg);
      border:1px solid var(--tm-line);border-radius:22px;padding:9px 14px;box-shadow:var(--tm-shadow)}
    #tm-gateway-controls .edit {background:#176cb6;color:white}
  `);
  document.body.append(toolbar);
  toolbar.querySelector('.edit').onclick = configure;
  const manual = () => stop('本次已停止');
  toolbar.querySelector('.manual').onclick = manual;
  for (const type of ['pointerdown', 'keydown', 'input', 'submit']) {
    document.addEventListener(type, event => {
      if (active && event.isTrusted && event.target instanceof Element && event.target.matches('[name="DDDDD"],[name="upass"],[name="ISP_select"],[name="0MKKey"]')) manual();
    }, true);
  }
  result.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
  window.addEventListener('pagehide', event => {
    stop();
    if (!event.persisted) result.disconnect();
  });
  start();
});
/******/ })()
;