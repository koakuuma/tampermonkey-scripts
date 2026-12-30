// ==UserScript==
// @name         NPM Code Tab Redirector
// @namespace    https://github.com/shangxueink
// @version      1.2.0
// @description  点击 npm 的 Code 标签进入包编辑器，正确处理作用域与版本路径，保留浏览器组合键。
// @author       shangxueink
// @license      MIT
// @match        https://www.npmjs.com/package/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=npmjs.com
// @grant        none
// @run-at       document-end
// @homepageURL  https://github.com/koakuuma/tampermonkey-scripts
// @supportURL   https://github.com/koakuuma/tampermonkey-scripts/issues
// @downloadURL  https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/npm-code-redirector.js
// @updateURL    https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/npm-code-redirector.js
// ==/UserScript==
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";

;// ./src/runtime/npm.ts
/** 只解析包名。版本是页面路由的一部分，不能作为包名传给编辑器。 */
function packageName(path) {
  if (!path.startsWith('/package/')) return null;
  let name = path.slice(9);
  if (name.endsWith('/')) name = name.slice(0, -1);
  try {
    name = decodeURIComponent(name);
  } catch {
    return null;
  }
  const parts = name.split('/');
  const count = name.startsWith('@') ? 2 : 1;
  if (parts.length === count + 2 && parts[count] === 'v' && parts[count + 1]) parts.length = count;
  if (parts.length !== count || !parts[0] || parts[0] === '@' || count === 2 && !parts[1]) return null;
  return parts.join('/');
}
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
;// ./src/scripts/npm-code-redirector/index.ts



// NPM Code Tab Redirector
// 在 npmjs.com 的 package 页面点击 Code 按钮时自动跳转到 npm-package-editor

(function () {
  'use strict';

  // 保留 npm 自己的标签和选中状态，仅为实际接管的 Code 链接添加反馈。
  if (location.pathname.startsWith('/package/')) sheet('tm-npm-code', `
      a[href*="activeTab=code"]:focus-visible { outline-offset: 4px; }
      @media (prefers-reduced-motion:no-preference) {
        a[href*="activeTab=code"] {
          transition: background-color .18s, scale .24s cubic-bezier(.2,1.32,.35,1);
        }
        a[href*="activeTab=code"]:hover { background-color: #cb383710; }
        a[href*="activeTab=code"]:active { scale: .965; transition-duration: .11s; }
      }
    `);
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') || link.target && link.target !== '_self' || link.origin !== location.origin || link.username || link.password) return;

    // 浏览器已经分离了查询和片段，避免匹配其他参数里嵌套的 Code 地址。
    if (new URL(link.href).searchParams.get('activeTab') !== 'code') return;
    const name = packageName(location.pathname);
    if (!name || packageName(link.pathname) !== name) return;
    event.preventDefault();
    event.stopPropagation();
    location.href = 'https://koakuuma.github.io/npm-package-editor/?npmpackagename=' + encodeURIComponent(name);
  }, true);
})();
/******/ })()
;