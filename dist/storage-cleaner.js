// ==UserScript==
// @name         网页存储清理器
// @namespace    https://github.com/shangxueink
// @version      1.0.1
// @description  清空当前网页的所有存储数据（localStorage、sessionStorage、IndexedDB、Cookies等）
// @author       shangxueink
// @license      MIT
// @match        *://*/*
// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23ff5252' d='M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z'/%3E%3C/svg%3E
// @grant        GM_registerMenuCommand
// @run-at       document-end
// @homepageURL  https://github.com/koakuuma/tampermonkey-scripts
// @supportURL   https://github.com/koakuuma/tampermonkey-scripts/issues
// @downloadURL  https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/storage-cleaner.js
// @updateURL    https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/storage-cleaner.js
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
  document.body.append(box);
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
;// ./src/scripts/storage-cleaner/index.ts


// 网页存储清理器
// 清空当前网页的所有存储数据（localStorage、sessionStorage、IndexedDB、Cookies等）

// Tampermonkey API 类型声明

(function () {
  'use strict';

  // 计算存储数据大小（估算值，单位：字节）
  function calculateStorageSize() {
    let totalSize = 0;
    try {
      // 计算 localStorage 大小
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          var _localStorage$key;
          totalSize += key.length + (((_localStorage$key = localStorage[key]) === null || _localStorage$key === void 0 ? void 0 : _localStorage$key.length) || 0);
        }
      }

      // 计算 sessionStorage 大小
      for (let key in sessionStorage) {
        if (sessionStorage.hasOwnProperty(key)) {
          var _sessionStorage$key;
          totalSize += key.length + (((_sessionStorage$key = sessionStorage[key]) === null || _sessionStorage$key === void 0 ? void 0 : _sessionStorage$key.length) || 0);
        }
      }

      // 计算 cookies 大小
      totalSize += document.cookie.length;
    } catch (error) {
      console.error('计算存储大小时出错:', error);
    }

    // 每个字符按2字节计算（Unicode）
    return totalSize * 2;
  }

  // 格式化字节大小
  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    if (bytes < 1024) return bytes.toFixed(2) + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  // 清空所有存储
  async function clearAllStorage() {
    let clearedItems = [];
    try {
      // 清空 localStorage
      const localStorageCount = localStorage.length;
      if (localStorageCount > 0) {
        localStorage.clear();
        clearedItems.push(`localStorage (${localStorageCount} 项)`);
      }

      // 清空 sessionStorage
      const sessionStorageCount = sessionStorage.length;
      if (sessionStorageCount > 0) {
        sessionStorage.clear();
        clearedItems.push(`sessionStorage (${sessionStorageCount} 项)`);
      }

      // 清空 cookies
      const cookies = document.cookie.split(';');
      let cookieCount = 0;
      for (let cookie of cookies) {
        const eqPos = cookie.indexOf('=');
        const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
        if (name) {
          // 尝试多种方式删除 cookie
          document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
          document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=' + location.hostname;
          document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=.' + location.hostname;
          cookieCount++;
        }
      }
      if (cookieCount > 0) {
        clearedItems.push(`Cookies (${cookieCount} 项)`);
      }

      // 清空 IndexedDB
      if (window.indexedDB) {
        try {
          const databases = await window.indexedDB.databases();
          if (databases && databases.length > 0) {
            for (let db of databases) {
              if (db.name) {
                window.indexedDB.deleteDatabase(db.name);
              }
            }
            clearedItems.push(`IndexedDB (${databases.length} 个数据库)`);
          }
        } catch (error) {
          console.warn('清空 IndexedDB 时出错:', error);
        }
      }

      // 清空 Cache Storage
      if ('caches' in window) {
        try {
          const cacheNames = await caches.keys();
          if (cacheNames.length > 0) {
            await Promise.all(cacheNames.map(name => caches.delete(name)));
            clearedItems.push(`Cache Storage (${cacheNames.length} 个缓存)`);
          }
        } catch (error) {
          console.warn('清空 Cache Storage 时出错:', error);
        }
      }
      console.log('✅ 存储清理完成:', clearedItems.join(', '));
    } catch (error) {
      console.error('❌ 清空存储时出错:', error);
      throw error;
    }
  }

  // 清空存储的菜单命令
  function registerClearCommand() {
    const size = calculateStorageSize();
    const sizeText = formatBytes(size);
    GM_registerMenuCommand(`🗑️ 清空存储数据 ${sizeText}`, () => {
      const confirmMsg = `即将清空当前网页的所有存储数据！\n\n` + `当前存储大小：${sizeText}\n` + `• localStorage: ${localStorage.length} 项\n` + `• sessionStorage: ${sessionStorage.length} 项\n` + `• Cookies: ${document.cookie.split(';').filter(c => c.trim()).length} 项\n\n` + `⚠️ 此操作不可恢复，确定要继续吗？`;
      if (confirm(confirmMsg)) {
        const dismiss = notice('正在清空此站点的存储…');
        clearAllStorage().then(() => {
          location.reload();
        }).catch(error => {
          dismiss();
          alert('❌ 清空存储时出错：' + error.message);
        });
      }
    });
  }

  // 导出存储数据的菜单命令
  function registerExportCommand() {
    GM_registerMenuCommand('💾 导出存储数据', () => {
      try {
        const exportData = {
          url: location.href,
          timestamp: new Date().toISOString(),
          localStorage: {
            ...localStorage
          },
          sessionStorage: {
            ...sessionStorage
          },
          cookies: document.cookie
        };
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], {
          type: 'application/json'
        });
        const url = URL.createObjectURL(dataBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `storage-backup-${location.hostname}-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        notice('已请求下载存储备份', 'success');
        console.log('✅ 存储数据已导出');
      } catch (error) {
        console.error('❌ 导出存储数据时出错:', error);
        alert('导出失败：' + error.message);
      }
    });
  }

  // 初始化
  function init() {
    try {
      // 注册菜单命令
      registerClearCommand();
      registerExportCommand();
      console.log('🧹 网页存储清理器已加载');
      console.log(`📊 当前存储大小：${formatBytes(calculateStorageSize())}`);
    } catch (error) {
      console.error('初始化存储清理器时出错:', error);
    }
  }

  // 页面加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
/******/ })()
;