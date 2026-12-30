import { hideSidebar, onPreferenceChange } from './playback-settings';

// 首页侧栏的卡片和顺序会随账号、语言变化。保留搜索和页脚所在分支，不删除 React 节点。
export function installHomeSidebar()
{
  const column = '[data-testid="sidebarColumn"]';
  const search = 'form, [role="search"], [data-testid="SearchBox_Search_Input"], input[type="search"], [role="searchbox"]';
  const footer = 'footer, nav, [role="contentinfo"], [role="navigation"], a[href*="/tos"], a[href*="/privacy"]';
  const keep = `${search}, ${footer}, [role="listbox"], [data-testid="typeaheadDropdown"]`;
  const cards = 'aside, section, [role="region"], [data-testid="trend"], [data-testid="UserCell"], a[href*="/i/premium_sign_up"]';
  const style = document.createElement('style');
  style.textContent = `${column} [data-x-hide-card] { display: none !important; }`;
  let sidebar: Element | null = null;
  const observer = new MutationObserver(filter);

  function filter()
  {
    if (!sidebar) return;
    const first = sidebar.querySelector(search);
    const last = sidebar.querySelector(footer);
    const searchBox = first?.closest('form, [role="search"]') || first?.parentElement;
    const links = last?.closest('footer, nav, [role="contentinfo"], [role="navigation"]') || last?.parentElement;
    const hide = new Set<Element>();

    function visit(parent: Element)
    {
      for (const child of parent.children)
      {
        if (child.matches(keep)) continue;
        if ((child === searchBox || child === links) && !child.querySelector(cards) &&
            !(first && last && child.contains(first) && child.contains(last))) continue;
        if (child.querySelector(keep))
        {
          visit(child);
          continue;
        }
        // 页脚延迟挂载时，先隐藏能明确识别的推荐卡片。
        const between = first && last &&
          (first.compareDocumentPosition(child) & Node.DOCUMENT_POSITION_FOLLOWING) &&
          (last.compareDocumentPosition(child) & Node.DOCUMENT_POSITION_PRECEDING);
        if (between || child.matches(cards) || child.querySelector(cards)) hide.add(child);
      }
    }
    visit(sidebar);
    for (const node of sidebar.querySelectorAll('[data-x-hide-card]'))
      if (!hide.has(node)) node.removeAttribute('data-x-hide-card');
    for (const node of hide) node.setAttribute('data-x-hide-card', '');
  }

  function sync()
  {
    if (!window.document) return;
    const home = hideSidebar() && (location.pathname === '/home' || location.pathname === '/');
    if (home && sidebar?.isConnected) return;
    const next = home ? document.querySelector(column) : null;
    if (next === sidebar) return;
    observer.disconnect();
    style.remove();
    sidebar?.querySelectorAll('[data-x-hide-card]').forEach(node => node.removeAttribute('data-x-hide-card'));
    sidebar = next;
    if (!sidebar) return;
    document.head.append(style);
    observer.observe(sidebar, { childList: true, subtree: true });
    filter();
  }

  const navigation = new MutationObserver(sync);
  function apply()
  {
    navigation.disconnect();
    if (hideSidebar()) navigation.observe(document, { childList: true, subtree: true });
    sync();
  }
  onPreferenceChange('sidebar', apply);
  window.addEventListener('popstate', sync);
  apply();
}
