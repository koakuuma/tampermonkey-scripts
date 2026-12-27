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

  function extractPackageName(): string | null
  {
    const match = window.location.pathname.match(/^\/package\/(.+)/);
    if (!match) return null;
    // 去掉末尾可能的斜杠，但保留 @scope/package 中的斜杠
    return match[1].replace(/\/$/, '');
  }

  function handleCodeTabClick(e: MouseEvent): void
  {
    const target = e.target as HTMLElement;
    const codeLink = target.closest('a[href*="activeTab=code"]');

    if (codeLink)
    {
      const packageName = extractPackageName();
      if (packageName)
      {
        e.preventDefault();
        e.stopPropagation();
        const redirectUrl = `https://koakuuma.github.io/npm-package-editor/?npmpackagename=${encodeURIComponent(packageName)}`;
        window.location.href = redirectUrl;
      }
    }
  }

  document.addEventListener('click', handleCodeTabClick, true);
})();
