// ==UserScript==
// @name         X (Twitter) 视频双击全屏
// @namespace    https://github.com/shangxueink
// @version      1.3.5
// @description  独立查看图片和 GIF。单击视频开声或暂停，双击全屏有声播放、退出静音。支持浏览器前进和后退，精简首页右栏。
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
/******/ 	"use strict";

;// ./src/scripts/x-video-fullscreen/media-history.ts
// 同一时刻只有一个查看器。仅在内存里保存最近一次打开的媒体，历史记录里不存图片或视频地址。
const KEY = '__xMediaViewer';
let serial = 0;
let entry;
function trackMedia(open, close) {
  const id = Date.now() + '-' + ++serial;
  const url = location.href;
  try {
    // 不改变地址，也保留 X 路由自己的 key 和 state。
    history.pushState({
      ...history.state,
      [KEY]: id
    }, '');
    entry = {
      id,
      url,
      open,
      close,
      status: 'open'
    };
  } catch {
    // 浏览器禁用 History API 时仍可正常查看和手动关闭。
  }
  return () => {
    var _entry, _history$state;
    if (((_entry = entry) === null || _entry === void 0 ? void 0 : _entry.id) !== id || entry.status !== 'open') return;
    if (location.href !== url || ((_history$state = history.state) === null || _history$state === void 0 ? void 0 : _history$state[KEY]) !== id) {
      entry = undefined;
      return;
    }
    entry.status = 'closing';
    history.back();
  };
}
window.addEventListener('popstate', event => {
  var _event$state;
  if (!entry) return;
  if (location.href !== entry.url) {
    const previous = entry;
    entry = undefined;
    if (previous.status === 'open') previous.close();
    return;
  }

  // 只消费查看器自己的进退，避免 X 收到同地址的路由事件后重新加载时间线。
  if (((_event$state = event.state) === null || _event$state === void 0 ? void 0 : _event$state[KEY]) === entry.id) {
    event.stopImmediatePropagation();
    if (entry.status === 'closed') {
      entry.status = 'open';
      entry.open();
    }
  } else if (entry.status !== 'closed') {
    event.stopImmediatePropagation();
    const shouldClose = entry.status === 'open';
    entry.status = 'closed';
    if (shouldClose) entry.close();
  }
}, true);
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
function sheet(id, css) {
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  (document.head || document.documentElement).append(style);
}
;// ./src/ui/counter.ts
/*! MIT License

Number Flow, Copyright (c) 2024 Maxwell Barvian
esm-env, Copyright 2022 Benjamin McCann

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



// 保留单位和标签，只更新数值。每个脚本的构建产物都带有上述许可。
function counter(unit = '', digits = 1) {
  const el = document.createElement('number-flow');
  el.transformTiming = {
    duration: motion.count,
    easing: motion.ease
  };
  el.opacityTiming = {
    duration: 200,
    easing: motion.ease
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
;// ./src/scripts/x-video-fullscreen/image-viewer.ts
// 参考 X/Twitter - Image Viewer 1.0.4（MIT）的原图地址和同帖图片收集逻辑。
// https://greasyfork.org/scripts/602092



const timing = {
  zoom: 300,
  wheel: 140,
  open: motion.enter,
  close: motion.exit,
  page: 360
};
const ease = motion.ease;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let dismissViewer;
const PHOTO = '[data-testid="tweetPhoto"], a[href*="/photo/"]';
const POST = 'article, [data-testid="tweet"]';
const EXCLUDE = '[data-testid="videoPlayer"], [data-testid="videoComponent"], [data-testid="playButton"], video';
const PLAYER = '[data-testid="videoPlayer"], [data-testid="videoComponent"]';
const GIF_THUMB = 'https://pbs.twimg.com/tweet_video_thumb/';
const GIF_VIDEO = 'https://video.twimg.com/tweet_video/';
const MEDIA = ':is(img, video, [style*="tweet_video_thumb/"])';
function thumbnail(element) {
  if (element instanceof HTMLImageElement) return element.currentSrc || element.src;
  if (element instanceof HTMLVideoElement) return element.poster;
  return element instanceof HTMLElement ? element.style.backgroundImage.split('"')[1] || '' : '';
}

// X 的 GIF 通常是静音 MP4。未播放的相邻卡片可能只有封面，没有 video。
function readGif(element) {
  var _video$querySelector, _badge$textContent;
  const video = element instanceof HTMLVideoElement ? element : null;
  const src = (video === null || video === void 0 ? void 0 : video.currentSrc) || (video === null || video === void 0 ? void 0 : video.src) || (video === null || video === void 0 || (_video$querySelector = video.querySelector('source')) === null || _video$querySelector === void 0 ? void 0 : _video$querySelector.src) || '';
  let preview = thumbnail(element);
  // 同一卡片内的 blob 播放器和独立封面共用媒体 ID，防止重复收录或复用已失效的 blob。
  if (video && !preview.startsWith(GIF_THUMB)) {
    const card = video.closest(PHOTO) || video.closest(PLAYER);
    const cover = card === null || card === void 0 ? void 0 : card.querySelector('img[src*="tweet_video_thumb/"], [style*="tweet_video_thumb/"]');
    if (cover) preview = thumbnail(cover);
  }
  const thumb = preview.startsWith(GIF_THUMB);
  const direct = src.startsWith(GIF_VIDEO);
  if (thumb || direct) {
    const path = direct ? src.slice(GIF_VIDEO.length) : preview.slice(GIF_THUMB.length);
    const id = path.split('?')[0].split('.')[0].split(':')[0];
    if (!id || id.indexOf('/') !== -1) return;
    return {
      id: 'gif:' + id,
      preview,
      original: direct ? src : GIF_VIDEO + id + '.mp4',
      alt: 'GIF',
      animated: true
    };
  }

  // 普通短视频也可能循环播放或使用迷你控制栏，必须有明确的 GIF 标记。
  const player = (video === null || video === void 0 ? void 0 : video.closest('[data-testid="videoPlayer"]')) || (video === null || video === void 0 ? void 0 : video.closest(PLAYER)) || (video === null || video === void 0 ? void 0 : video.closest(PHOTO));
  if (!src || !player) return;
  const badge = player.querySelector('[data-testid^="video-player-mini-ui-"]') || player;
  const marked = player.querySelector('[aria-label="GIF" i], [aria-label$=" GIF" i], [data-testid="video-player-mini-ui-GIF" i]');
  if (!marked && ((_badge$textContent = badge.textContent) === null || _badge$textContent === void 0 ? void 0 : _badge$textContent.trim().toUpperCase()) !== 'GIF' && !Array.from(badge.querySelectorAll('span')).some(span => {
    var _span$textContent;
    return ((_span$textContent = span.textContent) === null || _span$textContent === void 0 ? void 0 : _span$textContent.trim()) === 'GIF';
  })) return;
  return {
    id: 'gif:' + src,
    preview,
    original: src,
    alt: 'GIF',
    animated: true
  };
}
function readMedia(element) {
  if (element instanceof HTMLImageElement && !element.closest(EXCLUDE)) {
    const photo = readPhoto(element);
    if (photo) return photo;
  }
  return readGif(element);
}
function readPhoto(image) {
  const preview = image.currentSrc || image.src;
  if (!preview.startsWith('https://pbs.twimg.com/media/')) return;
  const url = new URL(preview);

  // 兼容 /media/ID.jpg:small 和 /media/ID?format=jpg&name=small。
  const [id, extension] = url.pathname.slice('/media/'.length).split(':')[0].split('.');
  if (!id || id.indexOf('/') !== -1) return;
  url.pathname = '/media/' + id;
  url.searchParams.set('format', url.searchParams.get('format') || extension || 'jpg');
  url.searchParams.set('name', 'orig');
  return {
    id,
    preview,
    original: url.href,
    alt: image.alt
  };
}
function postPath(element) {
  var _element$closest;
  return (_element$closest = element.closest('a[href*="/status/"]')) === null || _element$closest === void 0 ? void 0 : _element$closest.pathname.split('/photo/')[0].split('/video/')[0];
}
function getHit(target) {
  const tile = target.closest(PHOTO) || target.closest(PLAYER);
  const control = target.closest('button, [role="button"], [role="slider"], [data-testid="scrubber"]');
  if (control && tile && tile !== control && tile.contains(control)) return;
  if (!tile && !(target instanceof HTMLImageElement && target.closest(POST))) return;
  const candidates = tile ? Array.from(tile.querySelectorAll(MEDIA)) : [target];
  if (tile !== null && tile !== void 0 && tile.matches(MEDIA)) candidates.push(tile);
  const video = tile === null || tile === void 0 ? void 0 : tile.querySelector('video');
  if (video) {
    const clicked = readGif(video);
    return clicked ? {
      element: video,
      clicked
    } : undefined;
  }
  const hasPlayer = tile === null || tile === void 0 ? void 0 : tile.querySelector(EXCLUDE);
  for (const element of candidates) {
    const clicked = hasPlayer ? readGif(element) : readMedia(element);
    if (clicked) return {
      element,
      clicked
    };
  }
}
function getGallery(element, clicked) {
  const post = element.closest(POST);
  if (!post) return {
    items: [clicked],
    index: 0
  };
  const path = postPath(element);
  const photos = new Map();
  for (const item of post.querySelectorAll(MEDIA)) {
    if (item.closest(POST) !== post || postPath(item) !== path) continue;
    const photo = readMedia(item);
    if (photo && (!photos.has(photo.id) || item instanceof HTMLVideoElement)) photos.set(photo.id, photo);
  }
  photos.set(clicked.id, clicked);
  const items = Array.from(photos.values());
  return {
    items,
    index: items.indexOf(clicked)
  };
}
function showGallery(items, index, source) {
  // 保留页面滚动条，避免时间线因可用宽度变化而重新计算帖子高度。
  const anchor = source.closest(PHOTO) || source;
  let originalTop, originalX, originalY;
  const originalUrl = location.href;
  const dialog = document.createElement('dialog');
  dialog.id = 'x-media-photo-viewer';
  dialog.setAttribute('aria-label', '图片查看器');
  const style = document.createElement('style');
  style.textContent = `
    #x-media-photo-viewer {
      --control-gap: clamp(10px, 2vw, 20px);
      position: fixed; inset: 0; box-sizing: border-box; width: auto; height: auto;
      max-width: 100%; max-height: 100%; min-width: 0; min-height: 0;
      margin: 0; padding: 0; border: 0; contain: strict;
      overflow: clip; overscroll-behavior: contain; touch-action: none;
      background: transparent; color: white; font: 14px system-ui, sans-serif;
      user-select: none; cursor: zoom-out;
    }
    #x-media-photo-viewer::backdrop { background: rgba(0, 0, 0, .94); }
    #x-media-photo-viewer .media-stage, #x-media-photo-viewer .media-track, #x-media-photo-viewer .media-slide {
      position: absolute; inset: 0; pointer-events: none;
    }
    #x-media-photo-viewer .media-slide { right: auto; width: 100%; overflow: clip; }
    #x-media-photo-viewer .media-slide[hidden] { display: none; }
    #x-media-photo-viewer img, #x-media-photo-viewer video {
      position: absolute; top: 50%; left: 50%;
      max-width: calc(100% - 32px); max-height: calc(100% - 32px);
      width: auto; height: auto; min-width: 0; min-height: 0;
      object-fit: contain; touch-action: none; cursor: zoom-in; pointer-events: auto;
    }
    #x-media-photo-viewer button, #x-media-photo-viewer output {
      position: absolute; z-index: 1; color: white;
      background: rgba(20, 24, 30, .76); border: 1px solid #ffffff38;
      box-shadow: 0 2px 10px #0003; backdrop-filter: blur(10px);
    }
    #x-media-photo-viewer button {
      appearance: none; cursor: pointer; box-sizing: border-box;
      display: grid; place-items: center; justify-content: center; width: 44px; height: 44px;
      margin: 0; padding: 0; border-radius: 50%; line-height: 0;
    }
    #x-media-photo-viewer button svg {
      display: block; width: 24px; height: 24px; pointer-events: none;
      fill: none; stroke: currentColor; stroke-width: 2.25;
      stroke-linecap: round; stroke-linejoin: round;
    }
    #x-media-photo-viewer .close { top: var(--control-gap); right: var(--control-gap); }
    #x-media-photo-viewer .previous, #x-media-photo-viewer .next {
      top: 50%; transform: translateY(-50%);
    }
    #x-media-photo-viewer .previous { left: var(--control-gap); }
    #x-media-photo-viewer .next { right: var(--control-gap); }
    #x-media-photo-viewer button:hover { background: #343b45; border-color: #ffffff70; }
    #x-media-photo-viewer button:focus-visible {
      outline: 2px solid white; outline-offset: 2px; box-shadow: 0 0 0 5px #0009;
    }
    #x-media-photo-viewer button:active { background: #161b22; }
    @media (prefers-reduced-motion: no-preference) {
      #x-media-photo-viewer::backdrop, #x-media-photo-viewer button, #x-media-photo-viewer output {
        transition: opacity ${timing.close}ms ${ease}, background-color .16s, border-color .16s;
      }
      #x-media-photo-viewer[data-closing]::backdrop, #x-media-photo-viewer[data-closing] button,
      #x-media-photo-viewer[data-closing] output { opacity: 0; }
      @starting-style { #x-media-photo-viewer::backdrop { opacity: 0; } }
      #x-media-photo-viewer button svg { transition: transform .24s cubic-bezier(.2,1.5,.4,1); }
      #x-media-photo-viewer button:hover svg { transform: scale(1.06); }
      #x-media-photo-viewer button:active svg { transform: scale(.9); transition-duration: .11s; }
      #x-media-photo-viewer button::before {
        content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
        background: radial-gradient(32px at var(--spot-x, 50%) var(--spot-y, 50%), #ffffff23, transparent);
        opacity: 0; transition: opacity .18s;
      }
      #x-media-photo-viewer button:hover::before { opacity: 1; }
      #x-media-photo-viewer .media-stage[aria-busy=true]::after {
        animation: x-media-pulse 1s ease-in-out .25s infinite alternate;
      }
    }
    @keyframes x-media-pulse { from { opacity: .35; } to { opacity: .9; } }
    #x-media-photo-viewer .media-stage[aria-busy=true]::after {
      content: '•••'; position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
      color: white; text-shadow: 0 1px 5px #000; letter-spacing: 4px; opacity: 0;
    }
    @media (prefers-reduced-motion: reduce) {
      #x-media-photo-viewer .media-stage[aria-busy=true]::after { opacity: .7; }
    }
    #x-media-photo-viewer output {
      border-radius: 24px; font-variant-numeric: tabular-nums;
      bottom: 16px; left: 50%; transform: translateX(-50%); padding: 6px 14px; cursor: default;
    }
    #x-media-photo-viewer number-flow { display: inline-block; vertical-align: middle; text-align: right; }
  `;
  const stage = document.createElement('div');
  stage.className = 'media-stage';
  const track = document.createElement('div');
  track.className = 'media-track';
  let image;
  const status = document.createElement('output');
  const count = counter('', String(items.length).length);
  status.append(count.el, ' / ' + items.length);
  const error = document.createElement('output');
  error.hidden = true;
  error.textContent = 'GIF 加载失败';
  stage.append(track);
  dialog.append(style, stage, status, error);
  const icons = {
    close: 'M5.5 5.5 L18.5 18.5 M18.5 5.5 L5.5 18.5',
    previous: 'M15.5 5 L8.5 12 L15.5 19',
    next: 'M8.5 5 L15.5 12 L8.5 19'
  };
  function button(label, name, action) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = name;
    control.title = label;
    control.setAttribute('aria-label', label);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', icons[name]);
    svg.append(path);
    control.append(svg);
    control.onpointermove = event => {
      if (event.pointerType !== 'mouse' || !motionEnabled()) return;
      control.style.setProperty('--spot-x', event.offsetX + 'px');
      control.style.setProperty('--spot-y', event.offsetY + 'px');
    };
    control.onclick = action;
    dialog.append(control);
  }
  let scale = 1,
    x = 0,
    y = 0;
  let drag;
  let moved = false;
  let zoom;
  let transition;
  let frame = 0;
  let slide;
  const originals = new Map();
  function preload(photo, current) {
    let original = originals.get(photo.id);
    if (!original) {
      original = new Image();
      original.decoding = 'async';
      original.fetchPriority = current ? 'high' : 'low';
      originals.set(photo.id, original);
      original.src = photo.original;
    } else if (current) original.fetchPriority = 'high';
    return original;
  }
  function stopPreloading() {
    // 直接移除离屏图片的请求源，在关闭动画开始时取消尚未完成的下载。
    for (const original of originals.values()) {
      original.onload = null;
      original.removeAttribute('src');
    }
    originals.clear();
  }
  function motionEnabled() {
    return !reducedMotion.matches && !document.hidden;
  }
  function paint() {
    frame = 0;
    image.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`;
    image.style.cursor = scale > 1 ? 'grab' : 'zoom-in';
  }
  function panLimits() {
    return {
      limitX: Math.max(0, (image.offsetWidth * scale - dialog.clientWidth) / 2),
      limitY: Math.max(0, (image.offsetHeight * scale - dialog.clientHeight) / 2)
    };
  }

  // 连续双击和滚轮反向时，从屏幕上的当前帧继续，不跳到上次动画的终点。
  function zoomTo(next, duration) {
    var _zoom, _zoom2;
    const from = ((_zoom = zoom) === null || _zoom === void 0 ? void 0 : _zoom.playState) === 'running' ? getComputedStyle(image).transform : image.style.transform;
    (_zoom2 = zoom) === null || _zoom2 === void 0 || _zoom2.cancel();
    cancelAnimationFrame(frame);
    drag = undefined;
    scale = next;
    const {
      limitX,
      limitY
    } = panLimits();
    x = Math.max(-limitX, Math.min(limitX, x));
    y = Math.max(-limitY, Math.min(limitY, y));
    paint();
    if (motionEnabled() && from !== image.style.transform) zoom = image.animate([{
      transform: from
    }, {
      transform: image.style.transform
    }], {
      duration,
      easing: ease
    });
  }
  function sourceTransform() {
    const rect = anchor.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > innerHeight) return 'scale(.95)';
    const dx = rect.left + rect.width / 2 - dialog.clientWidth / 2;
    const dy = rect.top + rect.height / 2 - dialog.clientHeight / 2;
    const size = Math.min(1, Math.max(rect.width / dialog.clientWidth, rect.height / dialog.clientHeight));
    return `translate(${dx}px, ${dy}px) scale(${size})`;
  }
  function removeSlide(pane) {
    const media = pane.querySelector('img, video');
    if (media instanceof HTMLVideoElement || media instanceof HTMLImageElement) {
      media.onerror = null;
      media.getAnimations().forEach(animation => animation.cancel());
      if (media instanceof HTMLVideoElement) media.pause();
      media.removeAttribute('src');
      if (media instanceof HTMLVideoElement) media.load();
    }
    pane.remove();
  }
  function clearTrack(keep) {
    var _slide;
    (_slide = slide) === null || _slide === void 0 || _slide.cancel();
    slide = undefined;
    // 上一次滑动可能在下一张加载期间结束，保留仍在等待的隐藏页。
    for (const pane of Array.from(track.children)) if (pane !== keep && !pane.hasAttribute('hidden')) removeSlide(pane);
  }
  function reveal(pane, direction) {
    var _slide2;
    if (image.parentElement !== pane || !dialog.open || dialog.hasAttribute('data-closing')) return;
    stage.removeAttribute('aria-busy');
    pane.hidden = false;
    if (!direction || !motionEnabled() || track.childElementCount === 1) return clearTrack(pane);

    // 用整页宽度作单位。新图在左侧时，轨道向右滑动。翻页与图片自身的缩放互不干扰。
    const offset = slide && track.clientWidth ? new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 / track.clientWidth : 0;
    (_slide2 = slide) === null || _slide2 === void 0 || _slide2.cancel();
    const visible = new Map();
    let start = direction > 0 ? Math.floor(-offset) - 1 : Math.ceil(-offset) + 1;
    for (const child of Array.from(track.children)) {
      if (!(child instanceof HTMLElement) || child === pane) continue;
      const slot = parseFloat(child.style.left || '0') / 100;
      if (Math.abs(slot + offset) >= 1) removeSlide(child);else if (child.dataset.index === pane.dataset.index && (slot + offset) * direction <= 0) {
        // 中途反向翻页，从仍在画面里的位置接着滑回。
        start = slot;
        removeSlide(child);
      } else visible.set(child, slot);
    }
    for (const [child, slot] of visible) child.style.left = (slot - start) * 100 + '%';
    slide = track.animate([{
      transform: `translateX(${(start + offset) * 100}%)`
    }, {
      transform: 'translateX(0%)'
    }], {
      duration: timing.page,
      easing: 'cubic-bezier(.22,.65,.25,1)'
    });
    slide.onfinish = event => {
      if (event.target === slide) clearTrack(pane);
    };
  }
  function render(next, initial = false) {
    var _zoom3, _image;
    if (dialog.hasAttribute('data-closing')) return;
    const direction = Math.sign(next - index);
    index = (next + items.length) % items.length;
    const photo = items[index];
    cancelAnimationFrame(frame);
    (_zoom3 = zoom) === null || _zoom3 === void 0 || _zoom3.cancel();
    if ((_image = image) !== null && _image !== void 0 && (_image = _image.parentElement) !== null && _image !== void 0 && _image.hidden) removeSlide(image.parentElement);
    if (initial) clearTrack();else image.setAttribute('aria-hidden', 'true');
    const media = photo.animated ? document.createElement('video') : document.createElement('img');
    media.draggable = false;
    const pane = document.createElement('div');
    pane.className = 'media-slide';
    pane.dataset.index = String(index);
    pane.hidden = true;
    pane.append(media);
    track.append(pane);
    image = media;
    scale = 1;
    x = y = 0;
    drag = undefined;
    paint();
    error.hidden = true;
    status.hidden = items.length <= 1;
    if (!status.hidden) {
      status.title = `${index + 1} / ${items.length}`;
      count.set(index + 1, !initial);
    }
    stage.setAttribute('aria-busy', 'true');
    media.addEventListener(photo.animated ? 'loadeddata' : 'load', () => reveal(pane, direction), {
      once: true
    });
    media.onerror = () => {
      if (media !== image || !dialog.open) return;
      stage.removeAttribute('aria-busy');
      clearTrack(pane);
      status.hidden = true;
      error.hidden = false;
      error.textContent = photo.animated ? 'GIF 加载失败' : '图片加载失败';
    };
    if (image instanceof HTMLVideoElement) {
      image.preload = 'auto';
      image.muted = true;
      image.loop = true;
      image.autoplay = true;
      image.playsInline = true;
      image.setAttribute('aria-label', photo.alt);
      if (photo.preview) image.poster = photo.preview;
      image.src = photo.original;
      return;
    }
    image.alt = photo.alt || '帖子配图';
    const original = preload(photo, true);
    // 已预载的原图直接入场，网络较慢时先用时间线上的预览。
    image.src = original.complete && original.naturalWidth ? original.src : photo.preview;
    original.onload = () => {
      if (dialog.open && image === media && !dialog.hasAttribute('data-closing')) {
        error.hidden = true;
        status.hidden = items.length <= 1;
        image.src = original.src;
      }
    };
  }
  function restorePosition() {
    if (location.href !== originalUrl || document.getElementById(dialog.id)) return;
    // 以点开的配图为准，即使上方的帖子在看图时改变高度，也能回到同一处。
    const delta = anchor.isConnected && anchor.getClientRects().length ? anchor.getBoundingClientRect().top - originalTop : originalY - window.scrollY;
    if (Math.abs(delta) >= 1 || window.scrollX !== originalX) window.scrollTo({
      left: originalX,
      top: window.scrollY + delta,
      behavior: 'instant'
    });
  }
  function unmount() {
    var _transition, _image$parentElement;
    if (!dialog.isConnected) return;
    (_transition = transition) === null || _transition === void 0 || _transition.cancel();
    cancelAnimationFrame(frame);
    dismissViewer = undefined;
    if ((_image$parentElement = image.parentElement) !== null && _image$parentElement !== void 0 && _image$parentElement.hidden) removeSlide(image.parentElement);
    clearTrack();
    count.el.animated = false;
    if (dialog.open) dialog.close();
    dialog.remove();
    window.removeEventListener('keydown', onKey, true);
    document.removeEventListener('visibilitychange', onVisibility);
    restorePosition();
    // 关闭对话框时的焦点恢复和虚拟列表排版可能在下一帧才生效。
    requestAnimationFrame(restorePosition);
  }
  function onVisibility() {
    var _transition2, _slide3;
    if (!document.hidden) return;
    if (dialog.hasAttribute('data-closing')) return unmount();
    (_transition2 = transition) === null || _transition2 === void 0 || _transition2.finish();
    (_slide3 = slide) === null || _slide3 === void 0 || _slide3.finish();
    image.getAnimations().forEach(animation => animation.finish());
    count.el.animated = false;
  }
  function close() {
    var _transition3;
    if (!dialog.isConnected || dialog.hasAttribute('data-closing')) return;
    dialog.setAttribute('data-closing', '');
    stopPreloading();
    finishHistory();
    if (!dialog.open || !motionEnabled() || location.href !== originalUrl) return unmount();
    const from = getComputedStyle(stage);
    const current = {
      transform: from.transform,
      opacity: from.opacity
    };
    (_transition3 = transition) === null || _transition3 === void 0 || _transition3.cancel();
    zoomTo(1, timing.close);
    transition = stage.animate([current, {
      transform: sourceTransform(),
      opacity: 0
    }], {
      duration: timing.close,
      easing: ease,
      fill: 'forwards'
    });
    transition.onfinish = unmount;
  }
  function onKey(event) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' && items.length > 1) render(index - 1);else if (event.key === 'ArrowRight' && items.length > 1) render(index + 1);else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].indexOf(event.key) === -1 && (event.key !== ' ' || event.target instanceof HTMLButtonElement)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  button('关闭', 'close', close);
  if (items.length > 1) {
    button('上一张', 'previous', () => render(index - 1));
    button('下一张', 'next', () => render(index + 1));
  }
  dialog.oncancel = event => {
    event.preventDefault();
    close();
  };
  dialog.onclose = () => {
    if (!dialog.open) close();
  };
  dialog.onclick = event => {
    event.stopPropagation();
    if (event.target === dialog && !moved) close();
  };
  dialog.ondblclick = event => {
    event.stopPropagation();
    if (event.target !== image || moved || event.button !== 0 || dialog.hasAttribute('data-closing')) return;
    event.preventDefault();
    x = y = 0;
    zoomTo(scale > 1 ? 1 : 2, timing.zoom);
  };
  dialog.onwheel = event => {
    if (event.ctrlKey) return;
    event.preventDefault();
    if (event.target !== image || !event.deltaY || dialog.hasAttribute('data-closing')) return;
    zoomTo(Math.max(1, Math.min(8, scale * (event.deltaY < 0 ? 1.2 : 1 / 1.2))), timing.wheel);
  };
  dialog.onpointerdown = event => {
    moved = false;
    if (event.target !== image || event.button !== 0 || dialog.hasAttribute('data-closing')) return;
    image.setPointerCapture(event.pointerId);
    if (scale > 1) drag = {
      x: event.clientX - x,
      y: event.clientY - y,
      ...panLimits()
    };
  };
  dialog.onpointermove = event => {
    var _zoom4;
    if (!drag) return;
    if (!moved && Math.hypot(event.clientX - drag.x - x, event.clientY - drag.y - y) < 4) return;
    if (!moved && ((_zoom4 = zoom) === null || _zoom4 === void 0 ? void 0 : _zoom4.playState) === 'running') {
      // 在缩放中途接手拖动，沿用指针按下时已经显示的比例和位置。
      const matrix = new DOMMatrixReadOnly(getComputedStyle(image).transform);
      scale = matrix.a;
      drag.x += x - (matrix.e + image.offsetWidth / 2);
      drag.y += y - (matrix.f + image.offsetHeight / 2);
      Object.assign(drag, panLimits());
      zoom.cancel();
    }
    moved = true;
    x = Math.max(-drag.limitX, Math.min(drag.limitX, event.clientX - drag.x));
    y = Math.max(-drag.limitY, Math.min(drag.limitY, event.clientY - drag.y));
    if (!frame) frame = requestAnimationFrame(paint);
  };
  dialog.onlostpointercapture = () => {
    drag = undefined;
  };
  function open() {
    var _transition4;
    (_transition4 = transition) === null || _transition4 === void 0 || _transition4.cancel();
    dialog.removeAttribute('data-closing');
    originalTop = anchor.getBoundingClientRect().top;
    originalX = window.scrollX;
    originalY = window.scrollY;
    if (!dialog.open) {
      document.body.append(dialog);
      dialog.showModal();
    }
    dismissViewer = close;
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onVisibility);
    render(index, true);
    // 只预载本次查看的同帖静态原图，不提前下载 GIF 视频流。
    for (const photo of items) if (!photo.animated && photo !== items[index]) preload(photo, false);
    if (motionEnabled()) transition = stage.animate([{
      transform: sourceTransform(),
      opacity: .3
    }, {
      transform: 'none',
      opacity: 1
    }], {
      duration: timing.open,
      easing: ease
    });
  }
  open();
  const finishHistory = trackMedia(open, close);
}
function installImageViewer() {
  // 在 document-start 就注册，优先于站点的悬停快捷键。若按下被拦截，松开时仍可退出。
  function onEscape(event) {
    if (!dismissViewer || event.key !== 'Escape' && event.code !== 'Escape') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    dismissViewer();
  }
  window.addEventListener('keydown', onEscape, true);
  window.addEventListener('keyup', onEscape, true);
  function handleMedia(event) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (!(event.target instanceof Element) || document.fullscreenElement || document.getElementById('x-media-photo-viewer')) return;
    const hit = getHit(event.target);
    if (!hit || event.type !== 'click' && !hit.clicked.animated) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== 'click') return;
    const gallery = getGallery(hit.element, hit.clicked);
    showGallery(gallery.items, gallery.index, hit.element);
  }

  // GIF 也会经过 X 的视频遮罩；在视频脚本和站点处理鼠标抬起之前识别。
  for (const type of ['mousedown', 'mouseup', 'click']) {
    window.addEventListener(type, handleMedia, true);
  }
}
;// ./src/scripts/x-video-fullscreen/sidebar.ts
// 首页侧栏的卡片和顺序会随账号、语言变化。保留搜索和页脚所在分支，不删除 React 节点。
function installHomeSidebar() {
  const column = '[data-testid="sidebarColumn"]';
  const search = 'form, [role="search"], [data-testid="SearchBox_Search_Input"], input[type="search"], [role="searchbox"]';
  const footer = 'footer, nav, [role="contentinfo"], [role="navigation"], a[href*="/tos"], a[href*="/privacy"]';
  const keep = `${search}, ${footer}, [role="listbox"], [data-testid="typeaheadDropdown"]`;
  const cards = 'aside, section, [role="region"], [data-testid="trend"], [data-testid="UserCell"], a[href*="/i/premium_sign_up"]';
  const style = document.createElement('style');
  style.textContent = `${column} [data-x-hide-card] { display: none !important; }`;
  let sidebar = null;
  const observer = new MutationObserver(filter);
  function filter() {
    if (!sidebar) return;
    const first = sidebar.querySelector(search);
    const last = sidebar.querySelector(footer);
    const searchBox = (first === null || first === void 0 ? void 0 : first.closest('form, [role="search"]')) || (first === null || first === void 0 ? void 0 : first.parentElement);
    const links = (last === null || last === void 0 ? void 0 : last.closest('footer, nav, [role="contentinfo"], [role="navigation"]')) || (last === null || last === void 0 ? void 0 : last.parentElement);
    const hide = new Set();
    function visit(parent) {
      for (const child of parent.children) {
        if (child.matches(keep)) continue;
        if ((child === searchBox || child === links) && !child.querySelector(cards) && !(first && last && child.contains(first) && child.contains(last))) continue;
        if (child.querySelector(keep)) {
          visit(child);
          continue;
        }
        // 页脚延迟挂载时，先隐藏能明确识别的推荐卡片。
        const between = first && last && first.compareDocumentPosition(child) & Node.DOCUMENT_POSITION_FOLLOWING && last.compareDocumentPosition(child) & Node.DOCUMENT_POSITION_PRECEDING;
        if (between || child.matches(cards) || child.querySelector(cards)) hide.add(child);
      }
    }
    visit(sidebar);
    for (const node of sidebar.querySelectorAll('[data-x-hide-card]')) if (!hide.has(node)) node.removeAttribute('data-x-hide-card');
    for (const node of hide) node.setAttribute('data-x-hide-card', '');
  }
  function sync() {
    var _sidebar;
    if (!window.document) return;
    const home = location.pathname === '/home' || location.pathname === '/';
    if (home && (_sidebar = sidebar) !== null && _sidebar !== void 0 && _sidebar.isConnected) return;
    const next = home ? document.querySelector(column) : null;
    if (next === sidebar) return;
    observer.disconnect();
    style.remove();
    sidebar = next;
    if (!sidebar) return;
    document.head.append(style);
    observer.observe(sidebar, {
      childList: true,
      subtree: true
    });
    filter();
  }
  new MutationObserver(sync).observe(document, {
    childList: true,
    subtree: true
  });
  window.addEventListener('popstate', sync);
  sync();
}
;// ./src/scripts/x-video-fullscreen/index.ts



(function () {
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
  let pending;
  let pressedOnSurface = false;
  let cooldownUntil = 0;
  let fullscreenVideo;
  let expanded;
  let cleanupPlayer;
  const clickedInline = new WeakSet();
  const startingWithSound = new WeakSet();
  function activeSurface() {
    return document.fullscreenElement || expanded;
  }
  function enableVideoControls(video) {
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
    return () => {
      style.remove();
      video.controls = hadControls;
    };
  }

  // X 在开始播放或全屏动画期间可能异步写回上一次的静音状态。
  // 只在切换期间纠正，用户操作音量时立即让出控制权。
  function setSound(video, enabled) {
    const surface = activeSurface();
    function applySound() {
      if (!video.isConnected || activeSurface() !== surface) return;
      if (enabled && video.volume === 0) video.volume = FALLBACK_VOLUME;
      if (video.muted === enabled) video.muted = !enabled;
    }
    function stop() {
      video.removeEventListener('volumechange', applySound);
      video.removeEventListener('emptied', stop);
      video.removeEventListener('pause', stop);
      document.removeEventListener('pointerdown', stop, true);
      document.removeEventListener('keydown', stop, true);
    }
    applySound();
    video.addEventListener('volumechange', applySound);
    video.addEventListener('emptied', stop);
    if (enabled && !surface) video.addEventListener('pause', stop);
    document.addEventListener('pointerdown', stop, true);
    document.addEventListener('keydown', stop, true);
    window.setTimeout(stop, COOLDOWN_MS);
    return stop;
  }
  function handleInlineClick(video) {
    // 首次点击静音自动播放的画面，只开声，不打断进度。
    const firstMutedClick = !clickedInline.has(video) && (video.muted || video.volume === 0);
    clickedInline.add(video);
    if (!video.paused && !video.ended && !firstMutedClick) {
      video.pause();
      return;
    }
    const stop = setSound(video, true);
    if (!video.paused && !video.ended) return;
    startingWithSound.add(video);
    video.play().catch(error => {
      stop();
      if (video.paused && !activeSurface() && startingWithSound.has(video)) video.muted = true;
      if (error.name !== 'AbortError') console.warn('[X 视频双击全屏] 有声播放失败', error);
    }).finally(() => startingWithSound.delete(video));
  }

  // 首页滚动时 X 会复用或重新挂载播放器。
  function muteHomeVideo(event) {
    var _activeSurface;
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || !video.closest(`${PLAYER}, ${COMPONENT}, ${TILE}`)) return;
    if (location.pathname !== '/home' && location.pathname !== '/') return;
    if (!((_activeSurface = activeSurface()) !== null && _activeSurface !== void 0 && _activeSurface.contains(video)) && !startingWithSound.has(video)) video.muted = true;
  }
  document.addEventListener('emptied', event => {
    if (!(event.target instanceof HTMLVideoElement)) return;
    clickedInline.delete(event.target);
    startingWithSound.delete(event.target);
  }, true);
  document.addEventListener('loadstart', muteHomeVideo, true);
  document.addEventListener('play', muteHomeVideo, true);
  function enablePlayerKeys(video) {
    // 全屏按钮可能随控制栏一起卸载。把焦点交给稳定的 video，让其他按键仍能冒泡到 X 播放器。
    const addedTabIndex = !video.hasAttribute('tabindex');
    if (addedTabIndex) video.tabIndex = -1;
    video.focus({
      preventScroll: true
    });
    function onKey(event) {
      var _activeSurface2;
      if (!((_activeSurface2 = activeSurface()) !== null && _activeSurface2 !== void 0 && _activeSurface2.contains(video)) || event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      if (expanded === video && event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeExpanded(video);
        return;
      }

      // 用户主动聚焦进度条、音量、菜单或输入框后，保留对应控件自己的键盘操作。
      const target = event.target;
      if (target !== video && target !== document.fullscreenElement && target !== document.body && target !== document.documentElement && target !== document) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;

      // 只处理一次，避免 X 也响应同一个方向键导致进度跳两次。
      event.preventDefault();
      event.stopImmediatePropagation();
      const delta = event.key === 'ArrowLeft' ? -SEEK_SECONDS : SEEK_SECONDS;
      video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta));
    }
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      if (addedTabIndex && video.tabIndex === -1) video.removeAttribute('tabindex');
    };
  }
  function onPopoverToggle(event) {
    if (expanded && event.target === expanded && !expanded.matches(':popover-open')) closeExpanded(expanded);
  }
  function closeExpanded(video) {
    if (expanded !== video) return;
    expanded = undefined;
    video.removeEventListener('toggle', onPopoverToggle);
    if (video.matches(':popover-open')) video.hidePopover();
    video.removeAttribute('popover');
    video.removeAttribute('data-x-expanded');
    onExit();
  }
  function onExit() {
    var _activeSurface3;
    if (fullscreenVideo && !((_activeSurface3 = activeSurface()) !== null && _activeSurface3 !== void 0 && _activeSurface3.contains(fullscreenVideo))) {
      var _cleanupPlayer;
      setSound(fullscreenVideo, false);
      fullscreenVideo = undefined;
      (_cleanupPlayer = cleanupPlayer) === null || _cleanupPlayer === void 0 || _cleanupPlayer();
      cleanupPlayer = undefined;
    }
  }
  document.addEventListener('fullscreenchange', onExit);
  function trackFullscreen(video) {
    const src = video.currentSrc || video.src;
    let requested = true;
    function activate() {
      fullscreenVideo = video;
      const restoreControls = activeSurface() === video ? enableVideoControls(video) : undefined;
      const restoreKeys = enablePlayerKeys(video);
      setSound(video, true);
      cleanupPlayer = () => {
        requested = false;
        restoreControls === null || restoreControls === void 0 || restoreControls();
        restoreKeys();
        finishHistory();
      };
    }
    async function reopen() {
      if (!video.isConnected || src && src !== (video.currentSrc || video.src) || activeSurface()) {
        finishHistory();
        return;
      }
      requested = true;
      try {
        await video.requestFullscreen();
        if (!requested || document.fullscreenElement !== video) {
          if (document.fullscreenElement === video) void document.exitFullscreen();
          return;
        }
      } catch {
        // 浏览器前进通常没有全屏所需的用户激活。用顶层弹出层放大原视频，保留进度。
        if (!requested) return;
        if (!video.isConnected || !video.showPopover || video.hasAttribute('popover') || activeSurface()) {
          finishHistory();
          return;
        }
        video.setAttribute('popover', 'manual');
        video.setAttribute('data-x-expanded', '');
        try {
          video.showPopover();
        } catch {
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
    const finishHistory = trackMedia(reopen, () => {
      var _document$fullscreenE;
      requested = false;
      if (expanded === video) closeExpanded(video);else if ((_document$fullscreenE = document.fullscreenElement) !== null && _document$fullscreenE !== void 0 && _document$fullscreenE.contains(video)) toggleFullscreen(video, video);
    });
    activate();
  }
  function containsPoint(rect, event) {
    return rect.width > 0 && rect.height > 0 && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
  }
  function getSurface(target, event) {
    var _player$querySelector;
    const fullscreen = activeSurface();
    if (fullscreen instanceof HTMLVideoElement && fullscreen === fullscreenVideo && target === fullscreen) {
      // 浏览器原生控制栏的事件目标也是 video。
      if (fullscreen.controls && event.clientY >= fullscreen.getBoundingClientRect().bottom - 60) return;
      return {
        player: fullscreen,
        video: fullscreen,
        scope: fullscreen
      };
    }
    if (target.closest(CONTROLS)) return;
    const container = target.closest(PLAYER) || target.closest(COMPONENT);
    let scope = container || target.closest(TILE);
    let video = container === null || container === void 0 ? void 0 : container.querySelector('video');
    // 分栏卡片的链接和播放器可能互为兄弟。只在当前帖内按落点匹配，不能选到相邻视频。
    if (!video && (scope || target.closest(MINI) || target instanceof HTMLVideoElement)) {
      scope = target.closest('article, [data-testid="tweet"]') || scope;
      video = scope && Array.from(scope.querySelectorAll('video')).find(item => containsPoint(item.getBoundingClientRect(), event));
    }
    if (!scope || !video || fullscreen && !fullscreen.contains(video)) return;
    const player = video.closest(PLAYER) || video.closest(COMPONENT) || video;
    const rect = (fullscreen || player).getBoundingClientRect();
    if (!containsPoint(rect, event)) return;
    const link = target.closest('a, [role="link"]');
    if (link && player.contains(link) && !link.matches(MEDIA_LINK) && !link.matches(MINI)) {
      const box = link.getBoundingClientRect();
      if (box.width < rect.width - 4 || box.height < rect.height - 4) return;
    }

    // 也放行控制栏里的时间文字、按钮间隙等没有 role 的节点。
    const bar = (_player$querySelector = player.querySelector(SCRUBBER)) === null || _player$querySelector === void 0 ? void 0 : _player$querySelector.getBoundingClientRect();
    if (bar && bar.height > 0 && event.clientY >= bar.top) return;

    // X 未开始播放时，画面正中也有一个播放按钮。
    const button = target.closest('button, [role="button"]');
    if (button && button !== player && scope.contains(button) && !button.contains(player)) {
      const box = button.getBoundingClientRect();
      if (Math.abs(box.left + box.width / 2 - rect.left - rect.width / 2) > 4 || Math.abs(box.top + box.height / 2 - rect.top - rect.height / 2) > 4) return;
    }
    return {
      player,
      video,
      scope
    };
  }
  function toggleFullscreen(player, video) {
    if (expanded === video && !document.fullscreenElement) return closeExpanded(video);
    const entering = !document.fullscreenElement;
    // 双击进入时即使原来暂停也要开始播放，退出时保留全屏中的播放状态。
    const paused = !entering && video.paused;
    function restorePlayback() {
      var _document$fullscreenE2;
      if (!video.isConnected || !!((_document$fullscreenE2 = document.fullscreenElement) !== null && _document$fullscreenE2 !== void 0 && _document$fullscreenE2.contains(video)) !== entering) return;
      if (!entering && video.ended || video.paused === paused) return;
      if (paused) video.pause();else video.play().catch(error => console.warn('[X 视频双击全屏] 播放失败', error));
    }

    // 等浏览器确认切换成功后再开声，避免请求失败时在首页外放。
    function onFullscreenChange() {
      var _document$fullscreenE3;
      if (!!((_document$fullscreenE3 = document.fullscreenElement) !== null && _document$fullscreenE3 !== void 0 && _document$fullscreenE3.contains(video)) !== entering) return;
      if (entering) {
        trackFullscreen(video);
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
      // 画面上的 mousedown 已被拦截，单独调用 click() 不会像鼠标点击那样聚焦按钮。
      button.focus({
        preventScroll: true
      });
      button.click();
    } else {
      // 迷你播放器没有全屏按钮，只放大视频本身，避免把旁边的图片和跳转链接带入全屏。
      const compact = !player.matches(PLAYER) || player.querySelector(MINI) || !player.querySelector(SCRUBBER) && video.closest(TILE);
      const surface = compact && typeof video.requestFullscreen === 'function' ? video : player;
      surface.requestFullscreen().catch(error => console.warn('[X 视频双击全屏] 进入全屏失败', error));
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
      if (surface && !pending && !activeSurface() && !surface.player.querySelector(SCRUBBER)) {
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
      video,
      scope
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

    // 延迟确认单击。时间线画面由脚本直接控制，避免触发 X 的媒体路由。
    const fullscreen = activeSurface();
    const src = video.currentSrc || video.src;
    const timer = window.setTimeout(() => {
      var _pending;
      if (((_pending = pending) === null || _pending === void 0 ? void 0 : _pending.timer) === timer) pending = undefined;
      if (!video.isConnected || !scope.contains(video) || activeSurface() !== fullscreen || src && src !== (video.currentSrc || video.src)) return;
      if (!fullscreen) {
        if (!document.getElementById('x-media-photo-viewer')) handleInlineClick(video);
        return;
      }
      if (fullscreen === video) {
        if (video.paused) video.play().catch(error => console.warn('[X 视频双击全屏] 播放失败', error));else video.pause();
        return;
      }
      if (!target.isConnected || !scope.contains(target)) return;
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