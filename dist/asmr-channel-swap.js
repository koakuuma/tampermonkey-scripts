// ==UserScript==
// @name         ASMR音频声道反转
// @namespace    https://github.com/shangxueink
// @version      1.4.0
// @description  左右声道独立音量、平衡与互换，支持多播放器切换、原声对比和限制增益。
// @author       shangxueink
// @license      MIT
// @match        https://www.asmr.one/work/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=asmr.one
// @grant        none
// @run-at       document-end
// @homepageURL  https://github.com/koakuuma/tampermonkey-scripts
// @supportURL   https://github.com/koakuuma/tampermonkey-scripts/issues
// @downloadURL  https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/asmr-channel-swap.js
// @updateURL    https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/asmr-channel-swap.js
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
function canAnimate() {
  return !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function sheet(id, css) {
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
  sheet('tm-control-style-v1', `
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
  const effect = animate(panel, exiting ? [current, small] : [small, large], exiting ? base_motion.exit : base_motion.enter);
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
    }], base_motion.exit);
    if (exit) exit.onfinish = () => box.remove();else box.remove();
  }
  return dismiss;
}
;// ./node_modules/esm-env/true.js
/* harmony default export */ const esm_env_true = (true);

;// ./node_modules/number-flow/dist/ssr-DvIINv8w.mjs

const h = String.raw, ssr_DvIINv8w_m = String.raw, v = esm_env_true && (() => {
  try {
    document.createElement("div").animate({ opacity: 0 }, { easing: "linear(0, 1)" });
  } catch {
    return !1;
  }
  return !0;
})(), k = esm_env_true && typeof CSS < "u" && CSS.supports && CSS.supports("line-height", "mod(1,1)"), S = esm_env_true && typeof matchMedia < "u" ? matchMedia("(prefers-reduced-motion: reduce)") : null, d = "--_number-flow-d-opacity", g = "--_number-flow-d-width", c = "--_number-flow-dx", u = "--_number-flow-d", _ = (() => {
  try {
    return CSS.registerProperty({
      name: d,
      syntax: "<number>",
      inherits: !1,
      initialValue: "0"
    }), CSS.registerProperty({
      name: c,
      syntax: "<length>",
      inherits: !0,
      initialValue: "0px"
    }), CSS.registerProperty({
      name: g,
      syntax: "<number>",
      inherits: !1,
      initialValue: "0"
    }), CSS.registerProperty({
      name: u,
      syntax: "<number>",
      inherits: !0,
      initialValue: "0"
    }), !0;
  } catch {
    return !1;
  }
})(), s = "round(nearest, calc(var(--number-flow-mask-height, 0.25em) / 2), 1px)", t = `calc(${s} * 2)`, p = "var(--number-flow-mask-width, 0.5em)", n = `calc(${p} / var(--scale-x))`, ssr_DvIINv8w_r = "#000 0, transparent 71%", x = ssr_DvIINv8w_m`:host{display:inline-block;direction:ltr;white-space:nowrap;isolation:isolate;line-height:1}.number,.number__inner{display:inline-block;transform-origin:left top}:host([data-will-change]) :is(.number,.number__inner,.section,.digit,.digit__num,.symbol){will-change:transform}.number{--scale-x:calc(1 + var(${g}) / var(--width));transform:translateX(var(${c})) scaleX(var(--scale-x));margin:0 calc(-1 * ${p});position:relative;-webkit-mask-image:linear-gradient(to right,transparent 0,#000 ${n},#000 calc(100% - ${n}),transparent ),linear-gradient(to bottom,transparent 0,#000 ${t},#000 calc(100% - ${t}),transparent 100% ),radial-gradient(at bottom right,${ssr_DvIINv8w_r}),radial-gradient(at bottom left,${ssr_DvIINv8w_r}),radial-gradient(at top left,${ssr_DvIINv8w_r}),radial-gradient(at top right,${ssr_DvIINv8w_r});-webkit-mask-size:100% calc(100% - ${t} * 2),calc(100% - ${n} * 2) 100%,${n} ${t},${n} ${t},${n} ${t},${n} ${t};-webkit-mask-position:center,center,top left,top right,bottom right,bottom left;-webkit-mask-repeat:no-repeat}.number__inner{padding:${s} ${p};transform:scaleX(calc(1 / var(--scale-x))) translateX(calc(-1 * var(${c})))}:host > :not(.number){z-index:5}.section,.symbol{display:inline-block;position:relative;isolation:isolate}.section::after{content:'\200b';display:inline-block}.section--justify-left{transform-origin:center left}.section--justify-right{transform-origin:center right}.section > [inert],.symbol > [inert]{margin:0 !important;position:absolute !important;z-index:-1}.digit{display:inline-block;position:relative;--c:var(--current) + var(${u})}.digit__num,.number .section::after{padding:${s} 0}.digit__num{display:inline-block;--offset-raw:mod(var(--length) + var(--n) - mod(var(--c),var(--length)),var(--length));--offset:calc( var(--offset-raw) - var(--length) * round(down,var(--offset-raw) / (var(--length) / 2),1) );--y:clamp(-100%,var(--offset) * 100%,100%);transform:translateY(var(--y))}.digit__num[inert]{position:absolute;top:0;left:50%;transform:translateX(-50%) translateY(var(--y))}.digit:not(.is-spinning) .digit__num[inert]{display:none}.symbol__value{display:inline-block;mix-blend-mode:plus-lighter;white-space:pre}.section--justify-left .symbol > [inert]{left:0}.section--justify-right .symbol > [inert]{right:0}.animate-presence{opacity:calc(1 + var(${d}))}`, M = esm_env_true && typeof HTMLElement < "u" ? HTMLElement : class {
}, y = ssr_DvIINv8w_m`:host{display:inline-block;direction:ltr;white-space:nowrap;line-height:1}span{display:inline-block}:host([data-will-change]) span{will-change:transform}.number,.digit{padding:${s} 0}.symbol{white-space:pre}`, b = (e) => `<span class="${e.type === "integer" || e.type === "fraction" ? "digit" : "symbol"}" part="${e.type === "integer" || e.type === "fraction" ? `digit ${e.type}-digit` : `symbol ${e.type}`}">${e.value}</span>`, i = (e, a) => `<span part="${a}">${e.reduce((l, f) => l + b(f), "")}</span>`, $ = (e = "") => ssr_DvIINv8w_m`:where(number-flow${e}){line-height:1}number-flow${e} > span{font-kerning:none;display:inline-block;padding:${t} 0}`, V = (e, { nonce: a, elementSuffix: l } = {}) => (
  // shadowroot="open" non-standard attribute for old Chrome:
  h`<template shadowroot="open" shadowrootmode="open"
			><style${a ? ` nonce="${a}"` : ""}>${y}</style
			><span role="img" aria-label="${e.valueAsString}"
				>${i(e.pre, "left")}<span part="number" class="number"
					>${i(e.integer, "integer")}${i(e.fraction, "fraction")}</span
				>${i(e.post, "right")}</span
			></template
		><style${a ? ` nonce="${a}"` : ""}>${$(l)}</style
		><span>${e.valueAsString}</span>`
);


;// ./node_modules/number-flow/dist/plugins.mjs
const f = (e, n) => e == null ? n : n == null ? e : Math.max(e, n), plugins_i = /* @__PURE__ */ new WeakMap(), l = {
  onUpdate(e, n, o) {
    if (plugins_i.set(o, void 0), !o.computedTrend)
      return;
    const s = n.integer.concat(n.fraction).filter((t) => t.type === "integer" || t.type === "fraction"), r = e.integer.concat(e.fraction).filter((t) => t.type === "integer" || t.type === "fraction"), u = s.find((t) => !r.find((c) => c.pos === t.pos && c.value === t.value)), a = r.find((t) => !s.find((c) => t.pos === c.pos && t.value === c.value));
    plugins_i.set(o, f(u == null ? void 0 : u.pos, a == null ? void 0 : a.pos));
  },
  getDelta(e, n, o) {
    const s = e - n, r = plugins_i.get(o.flow);
    if (!s && r != null && r >= o.pos)
      return o.length * o.flow.computedTrend;
  }
};


;// ./node_modules/number-flow/dist/lite.mjs




const lite_f = (n, t, e) => {
  const i = document.createElement(n), [s, o] = Array.isArray(t) ? [void 0, t] : [t, e];
  return s && Object.assign(i, s), o == null || o.forEach((a) => i.appendChild(a)), i;
}, D = (n, t) => {
  var e;
  return t === "left" ? n.offsetLeft : (((e = n.offsetParent instanceof HTMLElement ? n.offsetParent : null) == null ? void 0 : e.offsetWidth) ?? 0) - n.offsetWidth - n.offsetLeft;
}, W = (n) => n.offsetWidth > 0 && n.offsetHeight > 0, X = (n, t) => {
  esm_env_true && typeof HTMLElement < "u" && typeof customElements < "u" && !customElements.get(n) && customElements.define(n, t);
};
function lite_k(n, t, { reverse: e = !1 } = {}) {
  const i = n.length;
  for (let s = e ? i - 1 : 0; e ? s >= 0 : s < i; e ? s-- : s++)
    t(n[s], s);
}
function z(n, t, e, i) {
  const s = t.formatToParts(n);
  e && s.unshift({ type: "prefix", value: e }), i && s.push({ type: "suffix", value: i });
  const o = [], a = [], r = [], d = [], c = {}, p = (l) => `${l}:${c[l] = (c[l] ?? -1) + 1}`;
  let u = "", m = !1, g = !1;
  for (const l of s) {
    u += l.value;
    const h = l.type === "minusSign" || l.type === "plusSign" ? "sign" : l.type;
    h === "integer" ? (m = !0, a.push(...l.value.split("").map((_) => ({ type: h, value: parseInt(_) })))) : h === "group" ? a.push({ type: h, value: l.value }) : h === "decimal" ? (g = !0, r.push({ type: h, value: l.value, key: p(h) })) : h === "fraction" ? r.push(...l.value.split("").map((_) => ({
      type: h,
      value: parseInt(_),
      key: p(h),
      pos: -1 - c[h]
    }))) : (m || g ? d : o).push({
      type: h,
      value: l.value,
      key: p(h)
    });
  }
  const v = [];
  for (let l = a.length - 1; l >= 0; l--) {
    const h = a[l];
    v.unshift(h.type === "integer" ? {
      ...h,
      key: p(h.type),
      pos: c[h.type]
    } : {
      ...h,
      key: p(h.type)
    });
  }
  return {
    pre: o,
    integer: v,
    fraction: r,
    post: d,
    valueAsString: u,
    value: typeof n == "string" ? parseFloat(n) : n
  };
}
const E = k && v && _;
class B extends M {
  constructor() {
    super(), this.created = !1, this.batched = !1, this._preUpdated = !1;
    const { animated: t, ...e } = this.constructor.defaultProps;
    this._animated = this.computedAnimated = t, Object.assign(this, e);
  }
  get animated() {
    return this._animated;
  }
  set animated(t) {
    var e;
    this.animated !== t && (this._animated = t, (e = this.shadowRoot) == null || e.getAnimations().forEach((i) => i.finish()));
  }
  /**
   * @internal
   */
  set data(t) {
    var r, d;
    if (t == null || t === this._data)
      return;
    const { pre: e, integer: i, fraction: s, post: o, value: a } = t;
    if (this.created) {
      const c = this._data;
      this._data = t, this.computedTrend = typeof this.trend == "function" ? this.trend(c.value, a) : this.trend, this.computedAnimated = E && this._animated && (!this.respectMotionPreference || !((r = S) != null && r.matches)) && // https://github.com/barvian/number-flow/issues/9
      W(this) && // https://github.com/barvian/number-flow/issues/165
      this.ownerDocument.visibilityState === "visible", (d = this.plugins) == null || d.forEach((p) => {
        var u;
        return (u = p.onUpdate) == null ? void 0 : u.call(p, t, c, this);
      }), this.batched || this.willUpdate(), this._pre.update(e), this._num.update({ integer: i, fraction: s }), this._post.update(o), this.batched || this.didUpdate();
    } else {
      this._data = t, this.attachShadow({ mode: "open" });
      try {
        this._internals ?? (this._internals = this.attachInternals()), this._internals.role = "img";
      } catch {
      }
      const c = document.createElement("style");
      this.nonce && (c.nonce = this.nonce), c.textContent = x, this.shadowRoot.appendChild(c), this._pre = new U(this, e, {
        justify: "right",
        part: "left"
      }), this.shadowRoot.appendChild(this._pre.el), this._num = new F(this, i, s), this.shadowRoot.appendChild(this._num.el), this._post = new U(this, o, {
        justify: "left",
        part: "right"
      }), this.shadowRoot.appendChild(this._post.el), this.created = !0;
    }
    try {
      this._internals.ariaLabel = t.valueAsString;
    } catch {
    }
  }
  /**
   * @internal
   */
  willUpdate() {
    var t;
    this._preUpdated = E && this._animated && (!this.respectMotionPreference || !((t = S) != null && t.matches)) && this.ownerDocument.visibilityState === "visible", this._preUpdated && (this._pre.willUpdate(), this._num.willUpdate(), this._post.willUpdate());
  }
  /**
   * @internal
   */
  didUpdate() {
    if (!this.computedAnimated || !this._preUpdated)
      return;
    this._abortAnimationsFinish ? this._abortAnimationsFinish.abort() : this.dispatchEvent(new Event("animationsstart")), this._pre.didUpdate(), this._num.didUpdate(), this._post.didUpdate();
    const t = new AbortController();
    Promise.all(this.shadowRoot.getAnimations().map((e) => e.finished)).then(() => {
      t.signal.aborted || (this.dispatchEvent(new Event("animationsfinish")), this._abortAnimationsFinish = void 0);
    }), this._abortAnimationsFinish = t;
  }
}
B.defaultProps = {
  transformTiming: {
    duration: 900,
    // Make sure to keep this minified:
    easing: "linear(0,.005,.019,.039,.066,.096,.129,.165,.202,.24,.278,.316,.354,.39,.426,.461,.494,.526,.557,.586,.614,.64,.665,.689,.711,.731,.751,.769,.786,.802,.817,.831,.844,.856,.867,.877,.887,.896,.904,.912,.919,.925,.931,.937,.942,.947,.951,.955,.959,.962,.965,.968,.971,.973,.976,.978,.98,.981,.983,.984,.986,.987,.988,.989,.99,.991,.992,.992,.993,.994,.994,.995,.995,.996,.996,.9963,.9967,.9969,.9972,.9975,.9977,.9979,.9981,.9982,.9984,.9985,.9987,.9988,.9989,1)"
  },
  spinTiming: void 0,
  opacityTiming: { duration: 450, easing: "ease-out" },
  animated: !0,
  trend: (n, t) => Math.sign(t - n),
  respectMotionPreference: !0,
  plugins: void 0,
  digits: void 0
};
class F {
  constructor(t, e, i, { className: s, ...o } = {}) {
    this.flow = t, this._integer = new A(t, e, {
      justify: "right",
      part: "integer"
    }), this._fraction = new A(t, i, {
      justify: "left",
      part: "fraction"
    }), this._inner = lite_f("span", {
      className: "number__inner"
    }, [this._integer.el, this._fraction.el]), this.el = lite_f("span", {
      ...o,
      part: "number",
      className: `number ${s ?? ""}`
    }, [this._inner]);
  }
  willUpdate() {
    this._prevWidth = this.el.offsetWidth, this._prevLeft = this.el.getBoundingClientRect().left, this._integer.willUpdate(), this._fraction.willUpdate();
  }
  update({ integer: t, fraction: e }) {
    this._integer.update(t), this._fraction.update(e);
  }
  didUpdate() {
    const t = this.el.getBoundingClientRect();
    this._integer.didUpdate(), this._fraction.didUpdate();
    const e = this._prevLeft - t.left, i = this.el.offsetWidth, s = this._prevWidth - i;
    this.el.style.setProperty("--width", String(i)), this.el.animate({
      [c]: [`${e}px`, "0px"],
      [g]: [s, 0]
    }, {
      ...this.flow.transformTiming,
      composite: "accumulate"
    });
  }
}
class R {
  constructor(t, e, { justify: i, className: s, ...o }, a) {
    this.flow = t, this.children = /* @__PURE__ */ new Map(), this.onCharRemove = (d) => () => {
      this.children.delete(d);
    }, this.justify = i;
    const r = e.map((d) => this.addChar(d).el);
    this.el = lite_f("span", {
      ...o,
      className: `section section--justify-${i} ${s ?? ""}`
    }, a ? a(r) : r);
  }
  addChar(t, { startDigitsAtZero: e = !1, ...i } = {}) {
    const s = t.type === "integer" || t.type === "fraction" ? new C(this, t.type, e ? 0 : t.value, t.pos, {
      ...i,
      onRemove: this.onCharRemove(t.key)
    }) : new I(this, t.type, t.value, {
      ...i,
      onRemove: this.onCharRemove(t.key)
    });
    return this.children.set(t.key, s), s;
  }
  unpop(t) {
    t.el.removeAttribute("inert"), t.el.style.top = "", t.el.style[this.justify] = "";
  }
  pop(t) {
    t.forEach((e) => {
      e.el.style.top = `${e.el.offsetTop}px`, e.el.style[this.justify] = `${D(e.el, this.justify)}px`;
    }), t.forEach((e) => {
      e.el.setAttribute("inert", ""), e.present = !1;
    });
  }
  addNewAndUpdateExisting(t) {
    const e = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), s = this.justify === "left", o = s ? "prepend" : "append";
    if (lite_k(t, (a) => {
      let r;
      this.children.has(a.key) ? (r = this.children.get(a.key), i.set(a, r), this.unpop(r), r.present = !0) : (r = this.addChar(a, { startDigitsAtZero: !0, animateIn: !0 }), e.set(a, r)), this.el[o](r.el);
    }, { reverse: s }), this.flow.computedAnimated) {
      const a = this.el.getBoundingClientRect();
      e.forEach((r) => {
        r.willUpdate(a);
      });
    }
    e.forEach((a, r) => {
      a.update(r.value);
    }), i.forEach((a, r) => {
      a.update(r.value);
    });
  }
  willUpdate() {
    const t = this.el.getBoundingClientRect();
    this._prevOffset = t[this.justify], this.children.forEach((e) => e.willUpdate(t));
  }
  didUpdate() {
    const t = this.el.getBoundingClientRect();
    this.children.forEach((s) => s.didUpdate(t));
    const e = t[this.justify], i = this._prevOffset - e;
    i && this.children.size && this.el.animate({
      transform: [`translateX(${i}px)`, "none"]
    }, {
      ...this.flow.transformTiming,
      composite: "accumulate"
    });
  }
}
class A extends R {
  update(t) {
    const e = /* @__PURE__ */ new Map();
    this.children.forEach((i, s) => {
      t.find((o) => o.key === s) || e.set(s, i), this.unpop(i);
    }), this.addNewAndUpdateExisting(t), e.forEach((i) => {
      i instanceof C && i.update(0);
    }), this.pop(e);
  }
}
class U extends R {
  update(t) {
    const e = /* @__PURE__ */ new Map();
    this.children.forEach((i, s) => {
      t.find((o) => o.key === s) || e.set(s, i);
    }), this.pop(e), this.addNewAndUpdateExisting(t);
  }
}
class lite_y {
  constructor(t, e, { onRemove: i, animateIn: s = !1 } = {}) {
    this.flow = t, this.el = e, this._present = !0, this._remove = () => {
      var o;
      this.el.remove(), (o = this._onRemove) == null || o.call(this);
    }, this.el.classList.add("animate-presence"), this.flow.computedAnimated && s && this.el.animate({
      [d]: [-0.9999, 0]
    }, {
      ...this.flow.opacityTiming,
      composite: "accumulate"
    }), this._onRemove = i;
  }
  get present() {
    return this._present;
  }
  set present(t) {
    if (this._present !== t) {
      if (this._present = t, t ? this.el.removeAttribute("inert") : this.el.setAttribute("inert", ""), !this.flow.computedAnimated) {
        t || this._remove();
        return;
      }
      this.el.style.setProperty("--_number-flow-d-opacity", t ? "0" : "-.999"), this.el.animate({
        [d]: t ? [-0.9999, 0] : [0.999, 0]
      }, {
        ...this.flow.opacityTiming,
        composite: "accumulate"
      }), t ? this.flow.removeEventListener("animationsfinish", this._remove) : this.flow.addEventListener("animationsfinish", this._remove, {
        once: !0
      });
    }
  }
}
class lite_x extends lite_y {
  constructor(t, e, i, s) {
    super(t.flow, i, s), this.section = t, this.value = e, this.el = i;
  }
}
class C extends lite_x {
  constructor(t, e, i, s, o) {
    var c, p;
    const a = (((p = (c = t.flow.digits) == null ? void 0 : c[s]) == null ? void 0 : p.max) ?? 9) + 1, r = Array.from({ length: a }).map((u, m) => {
      const g = lite_f("span", { className: "digit__num" }, [
        document.createTextNode(String(m))
      ]);
      return m !== i && g.setAttribute("inert", ""), g.style.setProperty("--n", String(m)), g;
    }), d = lite_f("span", {
      part: `digit ${e}-digit`,
      className: "digit"
    }, r);
    d.style.setProperty("--current", String(i)), d.style.setProperty("--length", String(a)), super(t, i, d, o), this.pos = s, this._onAnimationsFinish = () => {
      this.el.classList.remove("is-spinning");
    }, this._numbers = r, this.length = a;
  }
  willUpdate(t) {
    const e = this.el.getBoundingClientRect();
    this._prevValue = this.value;
    const i = e[this.section.justify] - t[this.section.justify], s = e.width / 2;
    this._prevCenter = this.section.justify === "left" ? i + s : i - s;
  }
  update(t) {
    this.el.style.setProperty("--current", String(t)), this._numbers.forEach((e, i) => i === t ? e.removeAttribute("inert") : e.setAttribute("inert", "")), this.value = t;
  }
  didUpdate(t) {
    const e = this.el.getBoundingClientRect(), i = e[this.section.justify] - t[this.section.justify], s = e.width / 2, o = this.section.justify === "left" ? i + s : i - s, a = this._prevCenter - o;
    a && this.el.animate({
      transform: [`translateX(${a}px)`, "none"]
    }, {
      ...this.flow.transformTiming,
      composite: "accumulate"
    });
    const r = this.getDelta();
    r && (this.el.classList.add("is-spinning"), this.el.animate({
      [u]: [-r, 0]
    }, {
      ...this.flow.spinTiming ?? this.flow.transformTiming,
      composite: "accumulate"
    }), this.flow.addEventListener("animationsfinish", this._onAnimationsFinish, { once: !0 }));
  }
  getDelta() {
    var i;
    if (this.flow.plugins)
      for (const s of this.flow.plugins) {
        const o = (i = s.getDelta) == null ? void 0 : i.call(s, this.value, this._prevValue, this);
        if (o != null)
          return o;
      }
    const t = this.value - this._prevValue, e = this.flow.computedTrend || Math.sign(t);
    return e < 0 && this.value > this._prevValue ? this.value - this.length - this._prevValue : e > 0 && this.value < this._prevValue ? this.length - this._prevValue + this.value : t;
  }
}
class I extends lite_x {
  constructor(t, e, i, s) {
    const o = lite_f("span", {
      className: "symbol__value",
      textContent: i
    });
    super(t, i, lite_f("span", {
      part: `symbol ${e}`,
      className: "symbol"
    }, [o]), s), this.type = e, this._children = /* @__PURE__ */ new Map(), this._onChildRemove = (a) => () => {
      this._children.delete(a);
    }, this._children.set(i, new lite_y(this.flow, o, {
      onRemove: this._onChildRemove(i)
    }));
  }
  willUpdate(t) {
    if (this.type === "decimal")
      return;
    const e = this.el.getBoundingClientRect();
    this._prevOffset = e[this.section.justify] - t[this.section.justify];
  }
  update(t) {
    if (this.value !== t) {
      const e = this._children.get(this.value);
      e && (e.present = !1);
      const i = this._children.get(t);
      if (i)
        i.present = !0;
      else {
        const s = lite_f("span", {
          className: "symbol__value",
          textContent: t
        });
        this.el.appendChild(s), this._children.set(t, new lite_y(this.flow, s, {
          animateIn: !0,
          onRemove: this._onChildRemove(t)
        }));
      }
    }
    this.value = t;
  }
  didUpdate(t) {
    if (this.type === "decimal")
      return;
    const i = this.el.getBoundingClientRect()[this.section.justify] - t[this.section.justify], s = this._prevOffset - i;
    s && this.el.animate({
      transform: [`translateX(${s}px)`, "none"]
    }, { ...this.flow.transformTiming, composite: "accumulate" });
  }
}


;// ./node_modules/number-flow/dist/csp.mjs

const csp_r = (s) => [y, $(s), x];


;// ./node_modules/number-flow/dist/index.mjs






const dist_v = csp_r(), dist_f = "number-flow-connect", dist_h = "number-flow-update", dist_E = (e, { locales: t, format: s, numberPrefix: n, numberSuffix: o, nonce: i } = {}) => {
  const a = r(e, new Intl.NumberFormat(t, s), n, o);
  return m(a, { nonce: i });
};
class dist_b extends B {
  constructor() {
    super(...arguments), this.connected = !1;
  }
  connectedCallback() {
    this.connected = !0, this.dispatchEvent(new Event(dist_f, { bubbles: !0 }));
  }
  disconnectedCallback() {
    this.connected = !1;
  }
  get value() {
    return this._value;
  }
  update(t) {
    (!this._formatter || this._prevFormat !== this.format || this._prevLocales !== this.locales) && (this._formatter = new Intl.NumberFormat(this.locales, this.format), this._prevFormat = this.format, this._prevLocales = this.locales), t != null && (this._value = t), this.dispatchEvent(new Event(dist_h, { bubbles: !0 })), this.data = z(this._value, this._formatter, this.numberPrefix, this.numberSuffix);
  }
}
X("number-flow", dist_b);


;// ./src/ui/counter.ts
// Number Flow 和 esm-env 的 MIT 许可由 scripts/licenses.js 随生产文件生成。



// 保留单位和标签，只更新数值。
function counter(unit = '', digits = 1) {
  const el = document.createElement('number-flow');
  el.transformTiming = {
    duration: base_motion.count,
    easing: base_motion.ease
  };
  el.opacityTiming = {
    duration: 200,
    easing: base_motion.ease
  };
  el.numberSuffix = unit;
  el.style.cssText = `display:inline-block;min-width:${digits}ch;text-align:right;font-variant-numeric:tabular-nums;vertical-align:middle`;
  let last;
  function set(value, animated = true) {
    if (last === value) return;
    last = value;
    el.title = String(value) + unit;
    // 某些用户脚本隔离环境不允许注册自定义元素，仍要显示数值。
    if (typeof el.update !== 'function') {
      el.textContent = el.title;
      return;
    }
    el.animated = animated && el.value != null && canAnimate();
    el.update(value);
  }
  return {
    el,
    set
  };
}
;// ./src/scripts/asmr-channel-swap/index.ts







// ASMR音频声道控制脚本
// 在ASMR网站上添加音频声道控制功能，支持声道平衡、独立音量控制和反转

(function () {
  'use strict';

  // 音频处理相关变量
  let audioContext = null;
  let sourceNode = null;
  let splitter = null;
  let merger = null;
  let gainNodeLeft = null;
  let gainNodeRight = null;
  const sources = new WeakMap();
  let original = false;
  let noBoost = false;
  let reversed;

  // 声道控制参数
  let leftVolume = 1.0; // 左声道音量 (0-1)
  let rightVolume = 1.0; // 右声道音量 (0-1)
  let balance = 0; // 平衡值 (-1到1, -1为全左, 0为居中, 1为全右)
  let isSwapped = false; // 是否反转声道

  // UI状态
  let isPanelVisible = false;
  let panelElement = null;
  let trigger;
  const leftCount = counter('%', 3);
  const rightCount = counter('%', 3);
  const panCount = counter('%', 3);
  function createTriggerButton() {
    trigger = document.createElement('button');
    trigger.id = 'channel-control-trigger';
    trigger.className = 'q-btn q-btn--flat q-btn--round';
    trigger.type = 'button';
    trigger.title = '声道控制';
    trigger.setAttribute('aria-label', trigger.title);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'channel-control-panel-wrapper');
    trigger.style.cssText = 'display:grid;place-items:center;min-width:34px;min-height:34px;border:none;border-radius:50%;padding:0;color:inherit;background:transparent';
    trigger.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 10v4m4-9v14m5-17v20m5-15v10m4-7v4"/></svg>';
    controls(trigger, '#00a890');
    trigger.onclick = event => {
      event.stopPropagation();
      setPanel(!isPanelVisible);
    };
    return trigger;
  }
  function setPanel(open) {
    var _panel$querySelector;
    const panel = panelElement;
    if (!panel || isPanelVisible === open) return;
    isPanelVisible = open;
    trigger.setAttribute('aria-expanded', String(open));
    panel.hidden = false;
    panel.inert = !open;
    panelMotion(panel, trigger, !open, () => {
      if (!isPanelVisible) panel.hidden = true;
    });
    if (open) (_panel$querySelector = panel.querySelector('input')) === null || _panel$querySelector === void 0 || _panel$querySelector.focus({
      preventScroll: true
    });else if (trigger.isConnected) trigger.focus({
      preventScroll: true
    });
  }
  function createChannelControlPanel() {
    const panel = document.createElement('div');
    panel.id = 'channel-control-panel-wrapper';
    panel.hidden = true;
    controls(panel, '#00a58e');
    switches(panel);
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '声道控制');
    sheet('channel-control-styles', `
      #channel-control-panel-wrapper {
        position:fixed; right:clamp(12px, 2vw, 24px); bottom:min(118px,16vh); z-index:9999;
        width:min(350px,calc(100vw - 24px)); max-height:80dvh; overflow:auto; overscroll-behavior:contain;
        color:var(--tm-fg); background:var(--tm-bg); box-shadow:var(--tm-shadow); border-radius:22px;
        border:1px solid var(--tm-line); font: 14px/1.5 var(--tm-font); user-select:none;
      }
      #channel-control-panel { padding:20px; display:grid; gap:17px; }
      #channel-control-panel :is(header,label,footer,.routes) { display:flex; justify-content:space-between; align-items:center; gap:10px; }
      #channel-control-panel header { font-size:18px; font-weight:650; }
      #channel-control-panel button { font-weight:600; font-size:14px; padding:0; border:0; color:inherit; background:var(--tm-soft); border-radius:12px; height:40px; flex:1; }
      #channel-control-panel header button { display:grid; place-items:center; flex:none; width:30px; height:30px; border-radius:50%; }
      #channel-control-panel .routes { background-color:var(--tm-soft); border-radius:12px; padding:11px 14px; justify-content:space-around; font-size:13px; font-weight:600; }
      #channel-control-panel .routes b { font-size:16px; margin-right:6px; }
      #channel-control-panel output { color:var(--rail); font-weight:600; }
      #channel-control-panel input[type=range] { appearance:none; display:block; width:100%; margin:6px 0 0; height:22px; padding:0; border:none; cursor:pointer; background:linear-gradient(90deg,var(--rail) var(--value),var(--tm-line) var(--value)) center/100% 5px no-repeat; }
      #channel-control-panel #balance-slider { background:linear-gradient(90deg,#2196f3,#00bfa5,#ff9800) center/100% 5px no-repeat; }
      #channel-control-panel input::-webkit-slider-thumb { appearance:none; width:18px; height:18px; background:white; border:3px solid var(--rail); box-shadow:0 1px 5px #0003; border-radius:50%; transition:scale .2s var(--tm-spring); }
      #channel-control-panel input::-moz-range-thumb { width:14px; height:14px; border:3px solid var(--rail); border-radius:50%; background:white; }
      #channel-control-panel input:active::-webkit-slider-thumb { scale:1.16; }
      #channel-control-panel #swap-channel-btn { flex:1.6; background:#087e71; color:white; }
      #channel-control-panel #swap-channel-btn[aria-pressed=true] { background:#c84050; }
      #channel-control-panel #compare-original[aria-pressed=true] { background:#1969ab;color:white; }
      #channel-control-panel .options { display:flex; align-items:center; gap:14px; }
      #channel-control-panel .options label { justify-content:flex-start; gap:0; }
      #channel-control-panel small { color:var(--tm-muted); font-size:12px; }
    `);
    panel.innerHTML = `
      <div id="channel-control-panel">
        <header>声道控制<button type="button" aria-label="关闭"><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button></header>
        <div class="routes" aria-live="polite"><span><b style="color:#2196f3">L</b><span></span></span><span><b style="color:#ed941b">R</b><span></span></span></div>
        <footer><button id="swap-channel-btn" type="button">交换左右声道</button><button type="button">重置</button></footer>
        <div class="options"><button type="button" id="compare-original">原声对比</button>
          <label><input id="no-boost" type="checkbox">平衡不放大</label></div>
        <small class="gain-info"></small>
      </div>`;
    const footer = panel.querySelector('footer');
    const routing = panel.querySelector('.routes');
    const gains = [counter('%'), counter('%')];
    routing.querySelectorAll('b').forEach((label, index) => {
      const gain = document.createElement('small');
      gain.style.cssText = 'display:block;font-weight:500;text-align:center';
      gain.append('增益 ', gains[index].el);
      label.parentElement.append(gain);
    });
    spotlight(routing);
    panel.querySelector('header button').addEventListener('click', () => setPanel(false));
    const compare = panel.querySelector('#compare-original');
    const limit = panel.querySelector('#no-boost');
    compare.onclick = () => {
      original = !original;
      sync();
    };
    limit.onchange = () => {
      noBoost = limit.checked;
      original = false;
      sync();
    };
    footer.firstElementChild.addEventListener('click', () => {
      original = false;
      isSwapped = !isSwapped;
      sync();
    });
    footer.lastElementChild.addEventListener('click', () => {
      balance = 0;
      leftVolume = rightVolume = 1;
      isSwapped = original = noBoost = false;
      sync();
    });
    const sliders = [{
      id: 'balance',
      text: '声道平衡',
      color: '#069886',
      count: panCount,
      update: n => balance = n
    }, {
      id: 'left-volume',
      text: '左耳音量',
      color: '#208ce0',
      count: leftCount,
      update: n => leftVolume = n
    }, {
      id: 'right-volume',
      text: '右耳音量',
      color: '#d77c08',
      count: rightCount,
      update: n => rightVolume = n
    }].map(item => {
      const block = document.createElement('div');
      block.style.setProperty('--rail', item.color);
      block.innerHTML = `<label for="${item.id}-slider">${item.text}<output id="${item.id}-value"><span></span></output></label>
        <input id="${item.id}-slider" type="range" min="${item.id === 'balance' ? -100 : 0}" max="100">`;
      const input = block.querySelector('input');
      const output = block.querySelector('output');
      const label = output.querySelector('span');
      output.append(item.count.el);
      input.oninput = () => {
        original = false;
        item.update(input.valueAsNumber / 100);
        sync();
      };
      footer.before(block);
      return n => {
        const value = Math.round(n * 100);
        input.value = String(value);
        input.style.setProperty('--value', value + '%');
        const centered = item.id === 'balance' && !value;
        if (item.id === 'balance') label.textContent = centered ? '居中' : value < 0 ? '左 ' : '右 ';
        item.count.el.style.display = centered ? 'none' : 'inline-block';
        item.count.set(Math.abs(value));
        input.setAttribute('aria-valuetext', label.textContent + (centered ? '' : Math.abs(value) + '%'));
      };
    });
    function sync() {
      const labels = routing.querySelectorAll('span > span');
      const swapped = !original && isSwapped;
      const left = swapped ? '→ 右耳' : '→ 左耳';
      if (labels[0].textContent !== left) {
        labels[0].textContent = left;
        labels[1].textContent = swapped ? '→ 左耳' : '→ 右耳';
        animate(routing, [{
          scale: '.96',
          opacity: .6
        }, {
          scale: '1',
          opacity: 1
        }]);
      }
      const {
        finalLeftGain,
        finalRightGain
      } = outputGains();
      gains[0].set(Math.round((swapped ? finalRightGain : finalLeftGain) * 1000) / 10);
      gains[1].set(Math.round((swapped ? finalLeftGain : finalRightGain) * 1000) / 10);
      footer.firstElementChild.setAttribute('aria-pressed', String(swapped));
      compare.setAttribute('aria-pressed', String(original));
      compare.textContent = original ? '恢复调节' : '原声对比';
      limit.checked = noBoost;
      panel.querySelector('.gain-info').textContent = original ? '正在对比原声，调节值已保留。' : Math.max(finalLeftGain, finalRightGain) > 1 ? '当前增益超过 100%，可开启“平衡不放大”减少峰值失真。' : '平衡与音量按输出耳侧生效。重置后左右等增益。';
      sliders[0](balance);
      sliders[1](leftVolume);
      sliders[2](rightVolume);
      applyAudioSettings();
    }
    sync();
    document.addEventListener('keydown', e => {
      if (!isPanelVisible || e.key !== 'Escape') return;
      e.preventDefault();
      setPanel(false);
    });
    document.addEventListener('pointerdown', e => {
      if (isPanelVisible && e.target instanceof Node && !panel.contains(e.target) && !trigger.contains(e.target)) setPanel(false);
    }, true);
    return panel;
  }
  function initAudioProcessing(element) {
    try {
      if (!audioContext) {
        const context = new (window.AudioContext || window.webkitAudioContext)();
        splitter = context.createChannelSplitter(2);
        merger = context.createChannelMerger(2);
        gainNodeLeft = context.createGain();
        gainNodeRight = context.createGain();
        gainNodeLeft.connect(merger, 0, 0);
        gainNodeRight.connect(merger, 0, 1);
        merger.connect(context.destination);
        audioContext = context;
        applyAudioSettings();
      }
      // 断开节点并不会解除媒体元素和来源的绑定。切回旧元素必须复用首次创建的节点。
      let next = sources.get(element);
      if (!next) {
        next = audioContext.createMediaElementSource(element);
        sources.set(element, next);
      }
      if (next !== sourceNode) {
        var _sourceNode;
        (_sourceNode = sourceNode) === null || _sourceNode === void 0 || _sourceNode.disconnect();
        next.connect(splitter);
        sourceNode = next;
      }
      if (audioContext.state === 'suspended' && 'createMediaStreamSource' in audioContext) void audioContext.resume().catch(() => notice('请点击播放器恢复音频', 'info'));
    } catch (error) {
      console.error('音频处理初始化失败', error);
      notice('音频处理不可用，请检查播放器状态', 'error');
    }
  }
  function outputGains() {
    if (original) return {
      finalLeftGain: 1,
      finalRightGain: 1
    };
    const maximum = noBoost ? 1 : 1.5;
    return {
      finalLeftGain: leftVolume * Math.min(maximum, balance < 0 ? 1 - balance * 0.5 : 1 - balance),
      finalRightGain: rightVolume * Math.min(maximum, balance > 0 ? 1 + balance * 0.5 : 1 + balance)
    };
  }
  function applyAudioSettings() {
    if (!splitter || !gainNodeLeft || !gainNodeRight || !audioContext) return;
    const {
      finalLeftGain,
      finalRightGain
    } = outputGains();
    const swapped = !original && isSwapped;
    const context = audioContext;
    function setGain(param, gain) {
      if (!sourceNode || context.state !== 'running') {
        param.value = gain;
        return;
      }
      const now = context.currentTime;
      const start = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(start, now);
      param.linearRampToValueAtTime(gain, now + .014);
    }
    setGain(gainNodeLeft.gain, finalLeftGain);
    setGain(gainNodeRight.gain, finalRightGain);
    if (swapped === reversed) return;
    splitter.disconnect();
    splitter.connect(gainNodeLeft, swapped ? 1 : 0);
    splitter.connect(gainNodeRight, swapped ? 0 : 1);
    reversed = swapped;
  }
  function observeAudioElements() {
    const triggerButton = createTriggerButton();
    const panel = createChannelControlPanel();
    panelElement = panel;
    let buttonInserted = false;
    let panelInserted = false;

    // 尝试将按钮插入到播放器控制栏
    const insertButtonToPlayer = () => {
      if (buttonInserted && triggerButton.isConnected) return;

      // 查找播放控制按钮组
      let controlRow = null;

      // 方法1: 查找包含播放控制按钮的行
      const rows = document.querySelectorAll('[data-v-627ee493].row');
      for (const row of rows) {
        const icons = row.querySelectorAll('.material-icons');
        const hasPlayControls = Array.from(icons).some(icon => {
          var _icon$textContent;
          return ['skip_previous', 'skip_next', 'pause', 'play_arrow', 'replay_5', 'forward_30'].indexOf(((_icon$textContent = icon.textContent) === null || _icon$textContent === void 0 ? void 0 : _icon$textContent.trim()) || '') !== -1;
        });
        if (hasPlayControls) {
          controlRow = row;
          break;
        }
      }

      // 方法2: 使用特定的类名选择器作为备选
      if (!controlRow) {
        controlRow = document.querySelector('.row.flex-center') || document.querySelector('.row.q-py-md.self-center') || document.querySelector('.row.items-center.q-mx-lg.q-pt-sm') || document.querySelector('.row.items-center.q-gutter-x-sm') || null;
      }
      if (controlRow) {
        // 检测是否为移动端布局
        const isMobile = controlRow.classList.contains('q-py-md') || controlRow.classList.contains('self-center');
        if (isMobile) {
          // 移动端：创建一个新的居中行来放置按钮
          const centerRow = document.createElement('div');
          centerRow.className = 'row justify-center';
          centerRow.setAttribute('data-v-627ee493', '');
          centerRow.style.cssText = 'margin-top: -36px; margin-bottom: -18px;';
          centerRow.appendChild(triggerButton);
          if (controlRow.parentNode && controlRow.nextSibling) {
            controlRow.parentNode.insertBefore(centerRow, controlRow.nextSibling);
          } else if (controlRow.parentNode) {
            controlRow.parentNode.appendChild(centerRow);
          }
        } else {
          // PC端：直接追加到播放控制按钮组的最后
          controlRow.appendChild(triggerButton);
        }
        buttonInserted = true;
      }
    };

    // 插入控制面板到页面
    const insertPanelToPage = () => {
      if (panelInserted && panel.isConnected) return;
      document.body.appendChild(panel);
      panelInserted = true;
    };
    function played(event) {
      if (event.target instanceof HTMLAudioElement) initAudioProcessing(event.target);
    }
    document.addEventListener('play', played, true);
    const disconnect = observeLayout(document.body, () => {
      if (!document.querySelector('audio')) return;
      insertButtonToPlayer();
      insertPanelToPage();
    });
    const playing = Array.from(document.querySelectorAll('audio')).find(audio => !audio.paused);
    if (playing) initAudioProcessing(playing);
    window.addEventListener('pagehide', event => {
      var _sourceNode2, _merger;
      if (event.persisted) return;
      disconnect();
      document.removeEventListener('play', played, true);
      (_sourceNode2 = sourceNode) === null || _sourceNode2 === void 0 || _sourceNode2.disconnect();
      (_merger = merger) === null || _merger === void 0 || _merger.disconnect();
      if (audioContext && audioContext.state !== 'closed') void audioContext.close().catch(() => {});
    });
  }
  ready(observeAudioElements);
})();
/******/ })()
;
/*!
esm-env
Copyright 2022 Benjamin McCann

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

number-flow
MIT License

Copyright (c) 2024 Maxwell Barvian

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
