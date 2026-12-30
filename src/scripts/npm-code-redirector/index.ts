import { packageName } from '../../runtime/npm';
import { sheet } from '../../ui/base';

// NPM Code Tab Redirector
// 在 npmjs.com 的 package 页面点击 Code 按钮时自动跳转到 npm-package-editor

(function ()
{
  'use strict';

  // 保留 npm 自己的标签和选中状态，仅为实际接管的 Code 链接添加反馈。
  if (location.pathname.startsWith('/package/'))
    sheet('tm-npm-code', `
      a[href*="activeTab=code"]:focus-visible { outline-offset: 4px; }
      @media (prefers-reduced-motion:no-preference) {
        a[href*="activeTab=code"] {
          transition: background-color .18s, scale .24s cubic-bezier(.2,1.32,.35,1);
        }
        a[href*="activeTab=code"]:hover { background-color: #cb383710; }
        a[href*="activeTab=code"]:active { scale: .965; transition-duration: .11s; }
      }
    `);

  document.addEventListener('click', event =>
  {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self') ||
        link.origin !== location.origin || link.username || link.password) return;

    // 浏览器已经分离了查询和片段，避免匹配其他参数里嵌套的 Code 地址。
    if (new URL(link.href).searchParams.get('activeTab') !== 'code') return;
    const name = packageName(location.pathname);
    if (!name || packageName(link.pathname) !== name) return;

    event.preventDefault();
    event.stopPropagation();
    location.href = 'https://koakuuma.github.io/npm-package-editor/?npmpackagename=' + encodeURIComponent(name);
  }, true);
})();
