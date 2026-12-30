import { controls } from '../../ui/controls';
import { notice } from '../../ui/notice';
import { ready, visitMatches } from '../../runtime/dom';
import { readValue, writeValue } from '../../runtime/config';
import { packageName } from '../../runtime/npm';
import { defaults, loadConfig, saveConfig } from './config';
import { installRedirect } from './intercept';
import { createIndex, type RegistryObject, type Snapshot } from './registry';
import { installLinks } from './links';
import { showSettings } from './settings';
import { initLayout, showMirror, timestampView } from './view';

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


function run()
{
  const skip = 'disableMarketRedirectorOnce';
  if (readValue(skip, true) === 'true')
  {
    writeValue(skip, null, true);
    return;
  }
  if (location.pathname.startsWith('/market'))
  {
    location.replace('/zh-CN' + location.pathname + location.search + location.hash);
    return;
  }
  const config = loadConfig();
  let snapshot: Snapshot | undefined;
  let find: (name: string) => RegistryObject | null = () => null;
  const timestamp = timestampView();

  // document-start 时先装载拦截器，页面视图等 DOM 就绪后再挂载。
  installRedirect(config, result =>
  {
    snapshot = result;
    find = createIndex(result.data);
    if (config.debug) console.info('[Koishi Market]', result.url, result.elapsed, 'ms');
    const info = document.querySelector('.info');
    if (info) showMirror(info, config, snapshot);
  });

  const keywords = new URLSearchParams(location.search).get('keyword')?.split(/[+\s]+/).filter(Boolean) || [];
  let searching = false;
  function search()
  {
    if (!keywords.length || searching) return;
    const input = document.querySelector<HTMLInputElement>('.search-box input');
    if (!input) return;
    searching = true;
    input.focus();
    input.value = keywords.shift()!;
    input.dispatchEvent(new Event('input', { bubbles:true }));
    for (const type of ['keydown', 'keypress', 'keyup'])
      input.dispatchEvent(new KeyboardEvent(type, { key:'Enter', code:'Enter', keyCode:13, which:13, bubbles:true }));
    if (keywords.length) window.setTimeout(() => { searching = false; search(); }, 300);
  }

  function attach()
  {
    const loading = document.querySelector('.market-loading');
    if (loading && !loading.querySelector('.market-failure-controls'))
    {
      const buttons = document.createElement('div');
      controls(buttons);
      buttons.className = 'market-failure-controls';
      buttons.innerHTML = '<button type="button">恢复默认配置</button><button type="button">单次禁用此脚本</button>';
      const [reset, disable] = buttons.querySelectorAll('button');
      reset.onclick = () =>
      {
        if (!confirm('确定恢复默认镜像与高级配置？')) return;
        if (saveConfig(defaults)) location.reload();
        else notice('无法保存设置', 'error');
      };
      disable.onclick = () =>
      {
        if (writeValue(skip, 'true', true)) location.reload();
        else notice('站点会话存储不可用', 'error');
      };
      loading.append(buttons);
    }
    const heading = Array.from(document.querySelectorAll('h1')).find(h => h.textContent.trim() === '插件市场');
    if (heading && !document.querySelector('.market-config-button'))
    {
      const button = document.createElement('button');
      controls(button, 'var(--vp-c-brand,#7155c7)');
      button.type = 'button';
      button.className = 'market-config-button';
      button.textContent = '配置镜像源';
      button.onclick = () => showSettings(button, config, defaults);
      heading.replaceChildren(button);
    }
    const info = document.querySelector('.info');
    if (info) showMirror(info, config, snapshot);
    timestamp(info);
    search();
  }

  function tooltip(node: Element)
  {
    const text = node.textContent;
    if (!text || !/(\{0\}|小时前|分钟前|天前)/.test(text)) return;
    const anchor = document.querySelector<HTMLAnchorElement>('a[href*="npmjs.com"]:hover');
    const label = node.querySelector('span');
    if (!anchor || !label) return;
    const name = packageName(anchor.pathname.startsWith('/@') ? '/package' + anchor.pathname : anchor.pathname);
    const date = name && find(name)?.package.date;
    if (date && Number.isFinite(Date.parse(date))) label.textContent = formatTimeDiff(date);
  }

  ready(() =>
  {
    installLinks(name => find(name));
    initLayout();
    attach();
    const selector = '.info,.timestamp,.market-loading,h1,.search-box,.search-box input,.el-popper';
    let frame = 0;
    function changed(element: Element)
    {
      if (element.classList.contains('el-popper')) return tooltip(element);
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; attach(); });
    }
    const observer = new MutationObserver(records =>
    {
      for (const record of records)
      {
        const target = record.target instanceof Element ? record.target : record.target.parentElement;
        if (target?.matches('h1,.timestamp')) changed(target);
        for (const node of record.addedNodes) visitMatches(node, selector, changed);
      }
    });
    observer.observe(document.body, { childList:true, subtree:true, characterData:true });
  });
}

run();
