import { sheet } from '../../ui/base';
import { controls } from '../../ui/controls';
import { modal } from '../../ui/dialogs';
import { packageName } from '../../runtime/npm';
import { isWebURL } from './config';
import type { RegistryObject } from './registry';

type Lookup = (name: string) => RegistryObject | null;

// NPM镜像站配置
const NPM_MIRRORS = [
  { name: 'NPM 官方', url: 'https://www.npmjs.com/package/' },
  { name: 'NPM Mirror (淘宝)', url: 'https://npmmirror.com/package/' }
];

// 创建增强的镜像选择器
function createEnhancedMirrorSelector(packageName: string, marketPackage: Element | null, githubLink: HTMLAnchorElement | null, find: Lookup): void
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
    if (!isWebURL(url)) return;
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
  const links = find(packageName)?.package.links;
  const repository = links?.repository || githubLink?.href;
  if (repository) addLink('GitHub 仓库', repository);
  if (links?.homepage) addLink('项目主页', links.homepage);
  const cancel = document.createElement('button');
  cancel.textContent = '取消';
  selector.append(cancel);
  const dismiss = modal(selector, document.activeElement === document.body ? marketPackage : document.activeElement);
  cancel.onclick = dismiss;
}

function readPackage(link: HTMLAnchorElement)
{
  if (link.hostname !== 'www.npmjs.com' || link.search || link.hash) return null;
  return packageName(link.pathname.startsWith('/@') ? '/package' + link.pathname : link.pathname);
}

export function installLinks(find: Lookup)
{
  document.addEventListener('click', event =>
  {
    const target = event.target;
    if (!(target instanceof Element) || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
      target.closest('.avatars,button,input,select,textarea,[role="button"],[contenteditable="true"]')) return;
    const card = target.closest('.market-package');
    const link = card ? Array.from(card.querySelectorAll('a')).find(a => readPackage(a)) : target.closest('a');
    if (!link || (!card && !link.querySelector('svg path[d*="M0 252.118V48C0 21.49"]'))) return;
    const name = readPackage(link);
    if (!name) return;
    event.preventDefault();
    event.stopPropagation();
    createEnhancedMirrorSelector(name, card, card?.querySelector('a[href*="github.com"]') || null, find);
  }, true);
}
