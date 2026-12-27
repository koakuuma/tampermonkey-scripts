import { sheet, canAnimate } from '../../ui/base';
import { controls } from '../../ui/controls';
import { modal } from '../../ui/dialogs';
import { counter } from '../../ui/counter';
import { showSettings } from './settings';

// Koishi Market Registry Redirector
// 将 Koishi 市场注册表请求重定向到多个备用镜像源

// 类型定义
interface MirrorConfig
{
  url: string;
  useProxy: boolean;
}

export interface Config
{
  sourceUrl: string;
  mirrorUrls: MirrorConfig[];
  currentMirrorIndex: number;
  debug: boolean;
  requestTimeout: number;
  disableCache: boolean;
  useProxy: boolean;
  proxyUrl: string;
}

interface RegistryPackage
{
  name: string;
  date: string;
  keywords?: string[];
  description?: string;
  links?: {
    repository?: string;
    homepage?: string;
  };
}

interface RegistryObject
{
  package: RegistryPackage;
}

interface RegistryData
{
  objects: RegistryObject[];
}

interface NPMMirror
{
  name: string;
  url: string;
}

interface FetchResult
{
  response: Response;
  index: number;
}

(function ()
{
  'use strict';

  const normalizeUrl = (url: string): string =>
  {
    return url.replace(/\/+$/, '');
  };

  const enhanceRegistrySearchability = (data: RegistryData): RegistryData =>
  {
    if (!data || !Array.isArray(data.objects))
    {
      return data;
    }

    return {
      ...data,
      objects: data.objects.map((item) =>
      {
        const pkg = item?.package;
        if (!pkg || typeof pkg.name !== 'string')
        {
          return item;
        }

        const keywords = Array.isArray(pkg.keywords) ? pkg.keywords : [];
        if (keywords.includes(pkg.name))
        {
          return item;
        }

        return {
          ...item,
          package: {
            ...pkg,
            keywords: [...keywords, pkg.name]
          }
        };
      })
    };
  };

  const DEFAULT_CONFIG: Config = {
    sourceUrl: normalizeUrl('registry.koishi.chat/index.json'),
    mirrorUrls: [
      { url: "https://registry.koishi.chat", useProxy: false },
      // useProxy 这个代理地址不可用了
      // { url: "https://gitee.com/shangxueink/koishi-registry-aggregator/raw/gh-pages/market.json", useProxy: true },
      { url: "https://koishi-shangxue-plugins.github.io/koishi-registry-aggregator/market.json", useProxy: false },
      { url: 'https://koishi-registry.yumetsuki.moe/index.json', useProxy: false },
      // 这两个有时候更新也太慢了
      // { url: "https://cdn.jsdmirror.com/gh/koishi-shangxue-plugins/koishi-registry-aggregator@gh-pages/market.json", useProxy: false },
      // { url: "https://cdn.jsdelivr.net/gh/koishi-shangxue-plugins/koishi-registry-aggregator@gh-pages/market.json", useProxy: false },
    ],
    currentMirrorIndex: 0,
    debug: false,
    requestTimeout: 5000,
    disableCache: true,
    useProxy: true,
    proxyUrl: 'https://web-proxy.apifox.cn/api/v1/request'
  };

  let savedConfig: Partial<Config> = JSON.parse(localStorage.getItem('koishiMarketConfig') || '{}');
  let CONFIG: Config = { ...DEFAULT_CONFIG, ...savedConfig };

  let registryData: RegistryData | null = null;

  let configButtonAdded: boolean = false;

  // 声明 log 和 error 函数
  const log = function (...args: any[]): void
  {
    if (CONFIG.debug)
    {
      console.log('[Koishi Market Registry Redirector]', ...args);
    }
  };

  const error = function (...args: any[]): void
  {
    console.error('[Koishi Market Registry Redirector ERROR]', ...args);
  };

  // Check if the script should be disabled for this session
  if (sessionStorage.getItem('disableMarketRedirectorOnce') === 'true')
  {
    sessionStorage.removeItem('disableMarketRedirectorOnce');
    log('[Koishi Market Registry Redirector] Script disabled for this session. It will be re-enabled on the next navigation.');
    return; // Stop script execution
  }

  const currentPath: string = window.location.pathname;
  const currentSearch: string = window.location.search;

  if (currentPath.startsWith('/market') && !currentPath.startsWith('/zh-CN/market'))
  {
    const newUrl: string = window.location.origin + '/zh-CN' + currentPath + currentSearch;
    window.location.replace(newUrl);
    return;
  }

  function showFailureUI()
  {
    const loadingElement = document.querySelector('.market-loading');
    // 检查加载元素是否存在，以及是否已经添加了按钮
    if (!loadingElement || loadingElement.querySelector('.market-failure-controls'))
    {
      return;
    }

    const controlsContainer = document.createElement('div');
    controlsContainer.className = 'market-failure-controls';
    controls(controlsContainer);
    controlsContainer.style.textAlign = 'center';
    controlsContainer.style.marginTop = '1rem';

    const resetButton = document.createElement('button');
    resetButton.textContent = '恢复默认配置';
    resetButton.className = 'VPLink link button';
    resetButton.style.marginRight = '1rem';
    resetButton.style.border = '1px solid var(--vp-c-divider)';
    resetButton.style.padding = '8px 16px';
    resetButton.style.borderRadius = '8px';
    resetButton.onclick = () =>
    {
      localStorage.setItem('koishiMarketConfig', JSON.stringify(DEFAULT_CONFIG));
      window.location.reload();
    };

    const disableButton = document.createElement('button');
    disableButton.textContent = '单次禁用此脚本';
    disableButton.className = 'VPLink link button';
    disableButton.style.border = '1px solid var(--vp-c-divider)';
    disableButton.style.padding = '8px 16px';
    disableButton.style.borderRadius = '8px';
    disableButton.onclick = () =>
    {
      sessionStorage.setItem('disableMarketRedirectorOnce', 'true');
      window.location.reload();
    };

    controlsContainer.appendChild(resetButton);
    controlsContainer.appendChild(disableButton);

    // 将按钮添加到 .market-loading 元素内部，使其显示在文字下方
    loadingElement.appendChild(controlsContainer);
    log('显示加载失败的UI控件');
  }

  function addConfigButton()
  {
    // 如果按钮已经添加，则直接返回
    if (configButtonAdded)
    {
      return;
    }

    const tryAddButton = () =>
    {
      // 如果按钮已经添加，则直接返回 true
      if (configButtonAdded)
      {
        return true;
      }

      // 尝试查找已添加的配置按钮
      const existingButton = document.querySelector('.market-config-button');
      if (existingButton)
      {
        configButtonAdded = true;
        return true;
      }

      // 尝试直接查找包含 "插件市场" 文本的 <h1> 元素
      const marketTitle = Array.from(document.querySelectorAll('h1')).find(h1 => h1.textContent.trim() === '插件市场');

      if (!marketTitle)
      {
        log('[Koishi Market Registry Redirector] 未找到包含 "插件市场" 文本的标题元素，正在重试...');
        return false; // 返回 false 表示未找到元素
      }

      // 创建按钮元素
      const configButton = document.createElement('button');
      controls(configButton, 'var(--vp-c-brand,#7155c7)');
      configButton.className = 'market-config-button'; // 使用新的类名
      configButton.textContent = '配置镜像源'; // 设置按钮文字

      // 复制原始标题的样式
      const titleStyle = getComputedStyle(marketTitle);
      configButton.style.fontSize = titleStyle.fontSize;
      configButton.style.fontWeight = titleStyle.fontWeight;
      configButton.style.fontFamily = titleStyle.fontFamily;
      configButton.style.color = 'var(--vp-c-text)'; // 使用主题文字颜色变量
      configButton.style.textAlign = titleStyle.textAlign; // 保持文本对齐方式
      configButton.style.lineHeight = titleStyle.lineHeight; // 保持行高
      configButton.style.letterSpacing = titleStyle.letterSpacing; // 保持字符间距

      configButton.style.border = 'none'; // 移除边框
      configButton.style.backgroundColor = 'transparent'; // 透明背景
      configButton.style.cursor = 'pointer'; // 鼠标悬停时显示手型
      configButton.style.padding = '0'; // 移除内边距
      configButton.style.margin = '0'; // 移除外边距
      configButton.style.width = '100%'; // 占据父容器的宽度
      configButton.style.display = 'block'; // 使按钮成为块级元素

      configButton.addEventListener('click', (e) =>
      {
        e.preventDefault();
        showSettings(configButton, CONFIG, DEFAULT_CONFIG);
      });

      // 替换标题为按钮
      marketTitle.parentNode?.replaceChild(configButton, marketTitle);
      configButtonAdded = true; // 设置标志，表示按钮已添加

      // 添加样式
      const style = document.createElement('style');
      style.textContent = `
            .market-config-button {
                color: var(--vp-c-text) !important; /* 强制使用主题文字颜色 */
            }
            .market-config-button:hover {
                opacity: 0.8; /* 鼠标悬停时稍微改变透明度 */
                color: var(--vp-c-text) !important; /* 悬停时也保持主题颜色 */
            }
            .market-config-button:focus-visible {
                outline-offset: 3px; /* 移除焦点时的轮廓线 */
                color: var(--vp-c-text) !important; /* 焦点时也保持主题颜色 */
            }
        `;
      document.head.appendChild(style);

      log('[Koishi Market Registry Redirector] 成功添加配置按钮');
      return true; // 返回 true 表示已成功找到并替换元素
    };

    // 尝试立即添加按钮
    if (tryAddButton()) return;

    // 如果立即添加失败，则使用 MutationObserver 监听元素出现
    const observer = new MutationObserver((mutations) =>
    {
      // 如果按钮已经添加，则停止监听
      if (configButtonAdded)
      {
        observer.disconnect();
        return;
      }

      if (tryAddButton())
      {
        observer.disconnect(); // 停止监听
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  function initLoadingObserver()
  {
    const observer = new MutationObserver(() =>
    {
      const loadingElement = document.querySelector('.market-loading');
      if (loadingElement)
      {
        showFailureUI();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
    log('已初始化加载界面观察器');
  }

  // 在 DOMContentLoaded 事件触发后立即尝试添加按钮
  document.addEventListener('DOMContentLoaded', () =>
  {
    addConfigButton();
    initLoadingObserver();
  });

  // 处理URL参数搜索功能 
  function handleUrlSearch()
  {
    const urlParams = new URLSearchParams(window.location.search);
    const keyword = urlParams.get('keyword');

    if (!keyword) return;

    log('检测到URL搜索参数:', keyword);

    // 将关键词按+或空格分割
    const keywords = keyword.split(/[\+\s]+/).filter(k => k.trim());
    if (keywords.length === 0) return;

    log('解析到的关键词:', keywords);

    // 等待搜索框出现
    const waitForSearchBox = function ()
    {
      const searchBox = document.querySelector('.search-box');
      const searchInput = searchBox ? searchBox.querySelector('input') : null;

      if (searchInput)
      {
        log('找到搜索框，开始快速模拟搜索操作');

        // 模拟输入和确认每个关键词
        const simulateSearch = function (index: number): void
        {
          if (index >= keywords.length)
          {
            log('所有关键词处理完毕');
            return;
          }

          const kw = keywords[index];
          log(`快速处理关键词 ${index + 1}/${keywords.length}: "${kw}"`);

          // 模拟点击搜索框获取焦点
          searchInput.focus();

          // 清空输入框（以防万一）
          searchInput.value = '';

          // 直接设置值并触发输入事件
          searchInput.value = kw;
          searchInput.dispatchEvent(new Event('input', { bubbles: true }));

          // 立即模拟Enter键序列
          // 模拟按下Enter键 (keydown)
          searchInput.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true
          }));

          // 模拟按下Enter键 (keypress)
          searchInput.dispatchEvent(new KeyboardEvent('keypress', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true
          }));

          // 模拟释放Enter键 (keyup)
          searchInput.dispatchEvent(new KeyboardEvent('keyup', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true
          }));

          // 缩短等待时间，加快处理下一个关键词
          setTimeout(() =>
          {
            simulateSearch(index + 1);
          }, 300); // 减少到300ms
        };

        // 开始模拟搜索
        simulateSearch(0);
      } else
      {
        // 如果元素还没出现，继续等待
        setTimeout(waitForSearchBox, 100); // 减少等待时间
      }
    };

    // 开始等待搜索框
    waitForSearchBox();
  }

  // NPM镜像站配置
  const NPM_MIRRORS = [
    { name: 'NPM 官方', url: 'https://www.npmjs.com/package/' },
    { name: 'NPM Mirror (淘宝)', url: 'https://npmmirror.com/package/' }
  ];

  // 创建增强的镜像选择器
  function createEnhancedMirrorSelector(packageName: string, marketPackage: Element | null, githubLink: HTMLAnchorElement | null): void
  {
    const selector = document.createElement('dialog');
    selector.setAttribute('aria-label', '选择软件包链接');
    selector.className = 'tm-market-links';
    controls(selector, 'var(--vp-c-brand,#7155c7)');
    sheet('tm-market-link-style', `
      dialog.tm-market-links { box-sizing:border-box; width:min(500px,92vw); max-height:84dvh; overflow:auto; overscroll-behavior:contain;
        margin:auto; padding:24px; border-radius:22px; border:1px solid var(--tm-line);
        background:var(--vp-c-bg,var(--tm-bg));color:var(--vp-c-text-1,var(--tm-fg));box-shadow:var(--tm-shadow); }
      dialog.tm-market-links::backdrop {background:#11132570}
      dialog.tm-market-links h3 { margin:0;font:650 20px/1.4 var(--tm-font); }
      dialog.tm-market-links p { margin:6px 0 20px;word-break:break-all;color:var(--vp-c-text-2,var(--tm-muted)); }
      dialog.tm-market-links button { display:flex;align-items:center;width:100%;margin-top:8px;border-radius:12px;
        gap:12px;padding:12px 15px;min-height:46px;color:inherit; background:var(--vp-c-bg-soft,var(--tm-soft));border:1px solid transparent; }
      dialog.tm-market-links button:hover { border-color:var(--tm-accent); }
      dialog.tm-market-links button:last-child { margin-top:18px;justify-content:center;background:none;border-color:var(--tm-line); }
      dialog.tm-market-links button span { margin-left:auto;color:var(--tm-accent);font-size:18px; }
    `);
    selector.innerHTML = '<h3>选择打开方式</h3><p></p>';
    selector.querySelector('p')!.textContent = packageName;
    function addLink(label: string, url: string)
    {
      const button = document.createElement('button');
      button.textContent = label;
      const arrow = document.createElement('span');
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden', 'true');
      button.append(arrow);
      button.onclick = () => { window.open(url, '_blank', 'noopener'); dismiss(); };
      selector.append(button);
    }
    for (const mirror of NPM_MIRRORS) addLink(mirror.name, mirror.url + packageName);
    const links = findPluginData(packageName)?.package.links;
    const repository = links?.repository || githubLink?.href;
    if (repository) addLink('GitHub 仓库', repository);
    if (links?.homepage) addLink('项目主页', links.homepage);
    const cancel = document.createElement('button');
    cancel.textContent = '取消';
    selector.append(cancel);
    const dismiss = modal(selector, document.activeElement === document.body ? marketPackage : document.activeElement);
    cancel.onclick = dismiss;
  }

  // 检查是否为标准npm包地址
  function isStandardNpmPackageUrl(url: string): boolean
  {
    try
    {
      const urlObj = new URL(url);

      // 检查域名是否为 www.npmjs.com
      if (urlObj.hostname !== 'www.npmjs.com')
      {
        return false;
      }

      // 1. /package/包名
      // 2. /package/@scope/包名  
      // 3. /@scope/包名 (直接的@scope格式)
      const pathMatch = urlObj.pathname.match(/^(\/package\/(@[^\/]+\/[^\/]+|[^\/]+)|\/(@[^\/]+\/[^\/]+))$/);
      if (!pathMatch)
      {
        return false;
      }

      // 检查是否有查询参数或hash
      if (urlObj.search || urlObj.hash)
      {
        return false;
      }

      return true;
    } catch (error)
    {
      return false;
    }
  }

  // 拦截版本号链接点击和整个插件卡片点击
  function interceptVersionLinks(): void
  {
    // 使用事件委托监听所有点击事件
    document.addEventListener('click', (e: MouseEvent) =>
    {
      const target = e.target as HTMLElement;
      if (!target) return;

      // 首先检查点击的目标元素是否在头像区域内
      const avatarContainer = target.closest('.avatars');
      if (avatarContainer)
      {
        // 如果点击的是头像区域，直接返回，不进行拦截
        return;
      }

      // 检查是否点击了整个插件卡片
      const marketPackage = target.closest('.market-package');
      if (marketPackage)
      {
        // 查找插件卡片中的所有链接
        const allLinks = marketPackage.querySelectorAll('a');
        let npmLink = null;
        let githubLink = null;

        // 查找npm链接和github链接
        allLinks.forEach((link: Element) =>
        {
          const anchorLink = link as HTMLAnchorElement;
          if (anchorLink.href && isStandardNpmPackageUrl(anchorLink.href))
          {
            npmLink = anchorLink;
          } else if (anchorLink.href && anchorLink.href.includes('github.com'))
          {
            githubLink = anchorLink;
          }
        });

        // 如果找到了npm链接，拦截点击
        if (npmLink)
        {
          e.preventDefault();
          e.stopPropagation();

          // 提取包名
          let packageName = (npmLink as HTMLAnchorElement).href;
          if (packageName.includes('/package/'))
          {
            packageName = packageName.replace(/^https?:\/\/www\.npmjs\.com\/package\//, '');
          } else
          {
            // 处理直接的@scope格式：https://www.npmjs.com/@scope/package
            packageName = packageName.replace(/^https?:\/\/www\.npmjs\.com\//, '');
          }

          log('拦截插件卡片点击:', packageName);

          // 显示增强的镜像选择器
          createEnhancedMirrorSelector(packageName, marketPackage, githubLink);
        }
        return;
      }

      // 检查点击的元素是否是版本号链接或其直接子元素
      let linkTarget: HTMLElement | null = target;

      // 如果点击的是 SVG 或其子元素，向上查找到 <a> 标签
      if (linkTarget.tagName === 'svg' || linkTarget.tagName === 'path' || linkTarget.closest('svg'))
      {
        linkTarget = linkTarget.closest('a');
      } else if (linkTarget.tagName === 'A')
      {
        // 如果直接点击的就是 <a> 标签，使用它
        linkTarget = linkTarget;
      } else
      {
        // 如果点击的是其他元素，检查是否是版本号链接的直接文本内容
        const parentA = linkTarget.closest('a') as HTMLAnchorElement | null;
        if (parentA && parentA.href && isStandardNpmPackageUrl(parentA.href))
        {
          // 检查是否是版本号链接的文本部分（不是图标）
          const hasVersionIcon = parentA.querySelector('svg path[d*="M0 252.118V48C0 21.49"]');
          if (hasVersionIcon && linkTarget.nodeType === Node.TEXT_NODE ||
            (linkTarget.tagName && !linkTarget.closest('svg') && parentA.contains(linkTarget)))
          {
            linkTarget = parentA;
          } else
          {
            return; // 不是我们要拦截的元素
          }
        } else
        {
          return; // 不是链接元素
        }
      }

      // 检查是否是标准npm包链接
      const anchorTarget = linkTarget as HTMLAnchorElement | null;
      if (anchorTarget && anchorTarget.href && isStandardNpmPackageUrl(anchorTarget.href))
      {
        // 检查是否是版本号链接（包含特定的版本图标）
        const hasVersionIcon = anchorTarget.querySelector('svg path[d*="M0 252.118V48C0 21.49"]');

        if (hasVersionIcon)
        {
          e.preventDefault();
          e.stopPropagation();

          // 提取包名
          let packageName = anchorTarget.href;
          if (packageName.includes('/package/'))
          {
            packageName = packageName.replace(/^https?:\/\/www\.npmjs\.com\/package\//, '');
          } else
          {
            // 处理直接的@scope格式：https://www.npmjs.com/@scope/package
            packageName = packageName.replace(/^https?:\/\/www\.npmjs\.com\//, '');
          }

          log('拦截版本号链接点击:', packageName);

          // 查找插件卡片中的github链接
          const marketPackage = anchorTarget.closest('.market-package');
          let githubLink = null;
          if (marketPackage)
          {
            const githubLinks = marketPackage.querySelectorAll('a[href*="github.com"]');
            if (githubLinks.length > 0)
            {
              githubLink = githubLinks[0] as HTMLAnchorElement;
            }
          }

          // 显示增强的镜像选择器
          createEnhancedMirrorSelector(packageName, marketPackage, githubLink);
        }
      }
    }, true); // 使用捕获阶段确保优先处理
  }

  // 显示当前使用的镜像源
  function showCurrentMirror()
  {
    const observer = new MutationObserver((mutations) =>
    {
      mutations.forEach((mutation) =>
      {
        if (mutation.addedNodes.length)
        {
          mutation.addedNodes.forEach((node) =>
          {
            if (node.nodeType === 1 && (node as Element).classList && (node as Element).querySelector && (node as Element).querySelector('.info'))
            {
              const infoDiv = (node as Element).querySelector('.info');
              if (infoDiv && !document.querySelector('.mirror-info'))
              {
                const mirrorInfo = document.createElement('div');
                mirrorInfo.className = 'mirror-info';
                mirrorInfo.style.cssText = `
                                    margin-top: 8px;
                                    font-family: monospace;
                                    font-size: 0.9em;
                                    color: var(--vp-c-text-2);
                                    text-align: center;
                                    width: 100%;
                                    cursor: pointer;
                                    transition: color 0.2s ease;
                                `;
                const currentMirror = CONFIG.mirrorUrls[CONFIG.currentMirrorIndex];
                const mirrorUrl = currentMirror ? currentMirror.url : '';
                const proxyStatus = currentMirror && currentMirror.useProxy ? ' (代理)' : '';
                const fullText = `${mirrorUrl}${proxyStatus}`;
                const originalHTML = `<code>${fullText}</code>`;
                mirrorInfo.innerHTML = originalHTML;

                let revertTimeout: ReturnType<typeof setTimeout> | null = null;

                mirrorInfo.addEventListener('click', () =>
                {
                  if (revertTimeout)
                  {
                    clearTimeout(revertTimeout);
                    revertTimeout = null;
                    mirrorInfo.innerHTML = originalHTML;
                    mirrorInfo.style.color = 'var(--vp-c-text-2)';
                    return;
                  }

                  navigator.clipboard.writeText(mirrorUrl).then(() =>
                  {
                    mirrorInfo.innerHTML = `<code>已复制到剪贴板!</code>`;
                    mirrorInfo.style.color = 'var(--vp-c-brand)';
                    revertTimeout = setTimeout(() =>
                    {
                      mirrorInfo.innerHTML = originalHTML;
                      mirrorInfo.style.color = 'var(--vp-c-text-2)';
                      revertTimeout = null;
                    }, 2000);
                  }).catch(err =>
                  {
                    error('无法复制到剪贴板:', err);
                    mirrorInfo.innerHTML = `<code>复制失败!</code>`;
                    mirrorInfo.style.color = 'var(--vp-c-danger)';
                    revertTimeout = setTimeout(() =>
                    {
                      mirrorInfo.innerHTML = originalHTML;
                      mirrorInfo.style.color = 'var(--vp-c-text-2)';
                      revertTimeout = null;
                    }, 2000);
                  });
                });

                infoDiv.parentNode?.insertBefore(mirrorInfo, infoDiv.nextSibling);
                log('已添加镜像源信息并附加点击复制功能');
                observer.disconnect();
              }
            }
          });
        }
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // 添加动态返回顶部按钮
  function addBackToTopButton()
  {
    if (document.querySelector('.dynamic-back-to-top'))
    {
      return;
    }

    const backToTopBtn = document.createElement('button');
    backToTopBtn.type = 'button';
    backToTopBtn.title = '返回顶部';
    backToTopBtn.setAttribute('aria-label', '返回顶部');
    controls(backToTopBtn);
    backToTopBtn.className = 'dynamic-back-to-top';
    backToTopBtn.style.cssText = `
            position: fixed;
            right: 20px;
            border: 0;
            padding: 0;
            bottom: 20px;
            width: 50px;
            height: 50px;
            border-radius: 50%;
            background-color: var(--vp-c-brand);
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            font-weight: bold;
            cursor: pointer;
            z-index: 100;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
            opacity: 0;
            transform: scale(0.8);
            transition: opacity 0.3s ease, transform 0.3s ease;
            user-select: none;
        `;

    const progressText = document.createElement('span');
    progressText.className = 'progress-text';

    const arrowSvg = `
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 19V5M5 12l7-7 7 7"/>
            </svg>
        `;

    const scrolled = counter('%');
    progressText.append(scrolled.el);
    backToTopBtn.appendChild(progressText);
    document.body.appendChild(backToTopBtn);

    backToTopBtn.addEventListener('click', () =>
    {
      window.scrollTo({ top: 0, behavior: canAnimate() ? 'smooth' : 'instant' });
    });

    const handleScroll = () =>
    {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const scrollHeight = document.documentElement.scrollHeight;
      const clientHeight = document.documentElement.clientHeight;
      const scrollableHeight = scrollHeight - clientHeight;

      backToTopBtn.inert = scrollableHeight <= 0 || scrollTop <= clientHeight / 2;
      if (scrollableHeight <= 0)
      {
        backToTopBtn.style.opacity = '0';
        backToTopBtn.style.transform = 'scale(0.8)';
        return;
      }

      if (scrollTop > clientHeight / 2)
      {
        backToTopBtn.style.opacity = '1';
        backToTopBtn.style.transform = 'scale(1)';
      } else
      {
        backToTopBtn.style.opacity = '0';
        backToTopBtn.style.transform = 'scale(0.8)';
      }

      const percentage = Math.min(100, Math.round((scrollTop / scrollableHeight) * 100));

      if (percentage >= 98)
      {
        if (!backToTopBtn.querySelector('svg')) backToTopBtn.innerHTML = arrowSvg;
      }
      else if (!backToTopBtn.inert)
      {
        if (progressText.parentNode !== backToTopBtn) backToTopBtn.replaceChildren(progressText);
        scrolled.set(percentage);
      }
    };
    let frame = 0;
    window.addEventListener('scroll', () =>
    {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; handleScroll(); });
    }, { passive: true });
    handleScroll(); // Initial check

    log('已添加动态返回顶部按钮');
  }

  // 在页面加载完成后初始化
  window.addEventListener('load', () =>
  {
    log('页面加载完成，准备初始化时间修复功能');
    if (registryData)
    {
      initTimeFixing();
    } else
    {
      log('注册表数据尚未加载，将在数据加载后自动初始化时间修复功能');
    }

    // 添加配置按钮
    addConfigButton();

    // 处理URL搜索参数
    handleUrlSearch();

    // 初始化版本号链接拦截
    interceptVersionLinks();
    log('已初始化版本号链接拦截功能');

    // 显示当前使用的镜像源
    showCurrentMirror();

    // 添加返回顶部按钮
    addBackToTopButton();

    // 初始化新的头像布局
    initNewAvatarLayout();

    // 修复时间戳可见性
    fixTimestampVisibility();
  });

  // 新的头像布局功能
  function initNewAvatarLayout()
  {
    log('初始化新的头像布局');

    // 添加CSS样式
    const newAvatarStyle = document.createElement('style');
    newAvatarStyle.textContent = `
            /* 头像容器新布局 */
            .avatars {
                display: flex;
                flex-wrap: wrap;
                justify-content: flex-end; /* 在容器内靠右对齐 */
                gap: 4px; /* 头像间距 */
                width: 52px; /* 宽度恰好容纳两个24px的头像和一个4px的间距 */
                margin-left: auto; /* 容器本身在.footer里靠右 */
            }

            /* 覆盖原有的负边距样式 */
            .avatars .avatar {
                margin-left: 0 !important;
            }
            
            /* 确保父元素不会裁剪掉换行的头像 */
            .market-package .footer, .market-package {
                overflow: visible !important;
            }

            /* 当鼠标悬停在卡片上时，提升其层级以显示溢出的头像 */
            .market-package {
                position: relative; /* z-index 生效需要 position */
                transition: transform 0.2s ease, box-shadow 0.2s ease;
            }

            .market-package:hover {
                z-index: 10;
                transform: translateY(-2px); /* 轻微上浮效果 */
                box-shadow: var(--k-shadow-3); /* 使用主题的悬浮阴影效果 */
            }

            /* 确保Element UI的tooltip始终显示在最上层 */
            .el-popper[role="tooltip"] {
                z-index: 10000 !important;
            }
        `;
    document.head.appendChild(newAvatarStyle);

    log('新的头像布局样式已添加');
  }


  // 获取当前使用的镜像源URL
  const getCurrentMirrorUrl = function (): string
  {
    const currentMirror = CONFIG.mirrorUrls[CONFIG.currentMirrorIndex];
    return currentMirror ? currentMirror.url : 'N/A';
  };

  // 代理请求函数
  const requestWithProxy = async function (targetUrl: string, options: RequestInit): Promise<Response>
  {
    log('[Concurrent] 使用代理请求:', targetUrl);
    try
    {
      const response = await originalFetch.call(window, CONFIG.proxyUrl, {
        method: 'POST',
        headers: {
          'api-u': targetUrl,
          'api-o0': `method=GET, timings=true, timeout=${CONFIG.requestTimeout}`,
          'Content-Type': 'application/json'
        },
        cache: 'no-store',
        signal: options.signal
      });

      if (!response.ok)
      {
        throw new Error(`代理请求失败: ${response.status} ${response.statusText}`);
      }

      const proxyData = await response.text();
      const mockResponse = new Response(proxyData, {
        status: 200,
        statusText: 'OK',
        headers: { 'Content-Type': 'application/json' }
      });

      log('[Concurrent] 代理请求成功:', targetUrl);
      return mockResponse;
    } catch (e)
    {
      error('[Concurrent] 代理请求失败:', targetUrl, e);
      throw e;
    }
  };

  // 并发请求最快的镜像源
  const fetchFromFastestMirror = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> =>
  {
    const promises = CONFIG.mirrorUrls.map((mirror, index): Promise<FetchResult> =>
    {
      return new Promise<FetchResult>(async (resolve, reject) =>
      {
        const controller = new AbortController();
        const timeoutId = setTimeout(() =>
        {
          controller.abort();
          reject(new Error(`Request to ${mirror.url} timed out`));
        }, CONFIG.requestTimeout);

        const { url, useProxy } = mirror;
        try
        {
          const fetchOptions: RequestInit = {
            ...(init || {}),
            cache: (CONFIG.disableCache ? 'no-store' : 'default') as RequestCache,
            signal: controller.signal,
          };

          const response = useProxy
            ? await requestWithProxy(url, fetchOptions)
            : await originalFetch.call(window, url, fetchOptions);

          clearTimeout(timeoutId);

          if (!response.ok)
          {
            throw new Error(`Request to ${url} failed with status: ${response.status}`);
          }

          log(`[Concurrent] Success from: ${url}`);
          resolve({ response, index });
        } catch (err)
        {
          clearTimeout(timeoutId);
          const errorMessage = err instanceof Error ? err.message : String(err);
          error(`[Concurrent] Failed for ${url}:`, errorMessage);
          reject(err);
        }
      });
    });

    return Promise.any(promises)
      .then((result) =>
      {
        const { response, index } = result as FetchResult;
        const winningMirror = CONFIG.mirrorUrls[index];
        log(`Fastest mirror was: ${winningMirror.url}`);

        CONFIG.currentMirrorIndex = index;
        localStorage.setItem('koishiMarketConfig', JSON.stringify(CONFIG));

        const clonedResponse = response.clone();
        return clonedResponse.text().then((text) =>
        {
          let enhancedData: RegistryData | null = null;

          try
          {
            const parsedData = JSON.parse(text) as RegistryData;
            enhancedData = enhanceRegistrySearchability(parsedData);
            registryData = enhancedData;
            log('Cached registry data from fastest mirror.');
          } catch (err)
          {
            error('Failed to parse registry data from fastest mirror:', err);
          }

          const mirrorInfoEl = document.querySelector('.mirror-info code');
          if (mirrorInfoEl)
          {
            const proxyStatus = winningMirror.useProxy ? ' (代理)' : '';
            mirrorInfoEl.textContent = `${winningMirror.url}${proxyStatus}`;
          }
          setTimeout(initTimeFixing, 1000);

          if (!enhancedData)
          {
            return response;
          }

          const headers = new Headers(response.headers);
          headers.delete('content-length');
          headers.set('content-type', 'application/json');

          return new Response(JSON.stringify(enhancedData), {
            status: response.status,
            statusText: response.statusText,
            headers
          });
        });
      })
      .catch((aggregateError: AggregateError) =>
      {
        error('All mirror requests failed.', aggregateError.errors);
        // 返回一个失败的Promise，以便调用者可以处理
        return Promise.reject(new Error('All mirror requests failed.'));
      });
  };

  // 创建一个 XMLHttpRequest 代理
  const originalXHROpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method: string, url: string | URL, async?: boolean, user?: string | null, password?: string | null): void
  {
    // 检查 URL 是否是我们想要重定向的
    const urlString = typeof url === 'string' ? url : url.toString();
    if (urlString.includes(CONFIG.sourceUrl))
    {
      log('拦截到 XHR 请求:', urlString);
      // 替换为上次最快的镜像源 URL
      const newUrl = getCurrentMirrorUrl();
      log('重定向到:', newUrl);
      // 使用新的URL调用原始方法
      return originalXHROpen.call(this, method, newUrl, async ?? true, user, password);
    }

    return originalXHROpen.call(this, method, url, async ?? true, user, password);
  };

  // 拦截 fetch 请求
  const originalFetch = window.fetch;
  window.fetch = function (input: RequestInfo | URL, init?: RequestInit): Promise<Response>
  {
    const url = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : (input as Request).url);
    if (url && normalizeUrl(url).includes(CONFIG.sourceUrl))
    {
      log('拦截到 fetch 请求:', url);
      return fetchFromFastestMirror(input, init);
    }

    // 调用原始 fetch 方法
    return originalFetch.call(this, input, init);
  };

  // 监听 Service Worker 请求
  if (navigator.serviceWorker)
  {
    log('检测到 Service Worker 支持，添加消息监听器');
    navigator.serviceWorker.addEventListener('message', function (event)
    {
      if (event.data && event.data.type === 'FETCH' && event.data.url && event.data.url.includes(CONFIG.sourceUrl))
      {
        log('拦截到 Service Worker 请求:', event.data.url);
        event.data.url = getCurrentMirrorUrl();
        log('重定向到:', event.data.url);
      }
    });
  }

  // 格式化时间差
  function formatTimeDiff(date: string | Date): string
  {
    const now = new Date();
    const targetDate = new Date(date);
    const diff = now.getTime() - targetDate.getTime();

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const months = Math.floor(days / 30);
    const years = Math.floor(months / 12);

    if (years > 0) return `${years} 年前`;
    if (months > 0) return `${months} 个月前`;
    if (days > 0) return `${days} 天前`;
    if (hours > 0) return `${hours} 小时前`;
    if (minutes > 0) return `${minutes} 分钟前`;
    return `${seconds} 秒前`;
  }

  // 查找插件数据
  function findPluginData(packageName: string): RegistryObject | null
  {
    if (!registryData || !registryData.objects || !Array.isArray(registryData.objects))
    {
      error('注册表数据不可用或格式不正确');
      return null;
    }

    // 从 URL 中提取包名
    let shortPackageName = packageName;
    if (typeof packageName === 'string')
    {
      shortPackageName = packageName
        .replace('https://www.npmjs.com/package/', '')
        .replace('https://www.npmjs.com/', '');
    }

    // 在 objects 数组中查找匹配的插件
    for (const item of registryData.objects)
    {
      if (item && item.package && item.package.name === shortPackageName)
      {
        return item;
      }
    }

    // 如果没有找到完全匹配的
    for (const item of registryData.objects)
    {
      if (item && item.package && item.package.name)
      {
        // 检查是否是 scoped 包，并进行匹配
        if (item.package.name === shortPackageName || item.package.name.endsWith('/' + shortPackageName))
        {
          return item;
        }
      }
    }

    error('未找到插件数据:', shortPackageName);
    return null;
  }

  // 修复时间显示功能
  function fixTimeDisplay(tooltipElement: HTMLElement, packageName: string): void
  {
    try
    {
      // 查找对应的插件数据
      const pluginData = findPluginData(packageName);

      if (pluginData && pluginData.package && pluginData.package.date)
      {
        const formattedTime = formatTimeDiff(pluginData.package.date);
        tooltipElement.textContent = formattedTime;
      } else
      {
        error('未找到有效的时间数据');
      }
    } catch (err)
    {
      error('修复时间显示时发生错误:', err);
    }
  }

  // 监听工具提示的显示
  function initTimeFixing()
  {
    log('开始初始化时间修复功能');

    // 创建一个 MutationObserver 来监听 DOM 变化
    const observer = new MutationObserver((mutations) =>
    {
      mutations.forEach((mutation) =>
      {
        if (mutation.addedNodes.length)
        {
          mutation.addedNodes.forEach((node) =>
          {
            // 检查是否是工具提示元素
            if (node.nodeType === 1 && (node as Element).classList && (node as Element).classList.contains('el-popper'))
            {
              // 检查是否包含 "{0} 小时前" 这样的文本
              const tooltipContent = node.textContent;
              if (tooltipContent && (tooltipContent.includes('{0}') || tooltipContent.includes('小时前') || tooltipContent.includes('分钟前') || tooltipContent.includes('天前')))
              {
                // 查找当前悬停的元素
                const hoveredElements = document.querySelectorAll(':hover');
                for (const element of hoveredElements)
                {
                  const anchorElement = element as HTMLAnchorElement;
                  if (anchorElement.tagName === 'A' && anchorElement.href && anchorElement.href.includes('npmjs.com'))
                  { // 修改为更宽泛的匹配
                    const tooltipSpan = (node as Element).querySelector('span');
                    if (tooltipSpan)
                    {
                      fixTimeDisplay(tooltipSpan as HTMLElement, anchorElement.href);
                    } else
                    {
                      error('未找到工具提示内的span元素');
                    }
                    break;
                  }
                }
              }
            }
          });
        }
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });
    log('已初始化时间修复功能');
  }

  // 修复并优化时间戳显示
  function fixTimestampVisibility()
  {
    let intervalId: ReturnType<typeof setInterval> | null = null; // 用于存储定时器ID，以便在需要时清除

    const observer = new MutationObserver((mutations, obs) =>
    {
      const infoElement = document.querySelector('.info');

      // 确保 infoElement 存在且尚未处理
      if (infoElement && !(infoElement as HTMLElement).dataset.timestampFixed)
      {
        const timestampElement = infoElement.querySelector('.timestamp');

        if (timestampElement)
        {
          // 标记为已处理，防止重复执行
          (infoElement as HTMLElement).dataset.timestampFixed = 'true';

          const timestampText = timestampElement.textContent.match(/\((.*)\)/);
          if (!timestampText || !timestampText[1])
          {
            log('无法从.info元素中解析时间戳');
            return;
          }

          const timeString = timestampText[1];
          // 将 yyyy/MM/dd HH:mm:ss 格式转换为 Date 对象
          const lastUpdateTime = new Date(timeString.replace(/\//g, '-'));

          if (isNaN(lastUpdateTime.getTime()))
          {
            error('解析时间失败:', timeString);
            return;
          }

          // 隐藏原始时间戳而不是移除，以备后用
          (timestampElement as HTMLElement).style.display = 'none';

          // 创建新的容器来展示优化后的时间信息
          const timeInfoContainer = document.createElement('div');
          timeInfoContainer.className = 'time-info-container';
          timeInfoContainer.style.cssText = `
                        margin-top: 4px;
                        font-size: 0.9em;
                        color: var(--vp-c-text-2);
                        text-align: center;
                    `;

          const lastUpdateElement = document.createElement('div');
          lastUpdateElement.className = 'last-update';
          lastUpdateElement.textContent = `最后更新时间 ${timeString}`;

          const timeDiffElement = document.createElement('div');
          timeDiffElement.className = 'time-diff';
          timeDiffElement.style.marginTop = '2px';

          timeInfoContainer.appendChild(lastUpdateElement);
          timeInfoContainer.appendChild(timeDiffElement);

          // 将新容器插入到 .info 元素之后
          infoElement.insertAdjacentElement('afterend', timeInfoContainer);


          // 清除之前的定时器（如果有）
          if (intervalId)
          {
            clearInterval(intervalId);
          }

          const values = [counter('',2),counter('',2),counter('',2)];
          for (const value of values) value.el.format = { minimumIntegerDigits: 2, useGrouping: false };
          const updateTimeDiff = (): void =>
          {
            if (!timeDiffElement.isConnected && intervalId) { clearInterval(intervalId); return; }
            if (document.hidden) return;
            const now = new Date();
            const diff = now.getTime() - lastUpdateTime.getTime();

            // 确保时间差为正值
            if (diff < 0)
            {
              timeDiffElement.textContent = '更新时间在未来';
              return;
            }

            const totalSeconds = Math.floor(diff / 1000);
            if (!timeDiffElement.contains(values[0].el))
              timeDiffElement.replaceChildren('距离上次更新已经过去 ', values[0].el,' 小时 ',values[1].el,' 分钟 ',values[2].el,' 秒');
            values[0].set(Math.floor(totalSeconds / 3600));
            values[1].set(Math.floor(totalSeconds / 60) % 60);
            values[2].set(totalSeconds % 60);
          };

          updateTimeDiff();
          intervalId = setInterval(updateTimeDiff, 1000);

          log('时间戳显示已优化');

          // 成功处理后，可以断开观察以节省资源
          obs.disconnect();
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    log('已启动时间戳优化观察器');
  }

  log('脚本已启动 —————— 将', CONFIG.sourceUrl, '重定向到多个备用镜像源，当前使用:', getCurrentMirrorUrl());
})();
