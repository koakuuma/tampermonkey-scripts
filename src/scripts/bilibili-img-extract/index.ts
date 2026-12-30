import { sheet } from '../../ui/base';
import { controls } from '../../ui/controls';
import { animate } from '../../ui/motion';
import { ready, visitMatches } from '../../runtime/dom';
import { type GalleryImage, originalImage } from '../../runtime/images';
import { toolbar } from './toolbar';

const post = '.bili-dyn-list__item';
const articleImages = [
  '#article-content img.normal-img', '#article-content p.normal-img img', '#article-content figure img',
  '.opus-para-pic img', '.opus-module-content img', '.dyn-card-opus__pics img', '.bili-album__preview__picture__img img',
].join(',');
const pictures = '.bili-album__preview__picture__img img,.dyn-card-opus__pics img,.opus-para-pic img,.bili-album img';
const space = location.hostname === 'space.bilibili.com';
const bars = '.side-toolbar__box,.side-toolbar';
const interested = [post,bars,'.bili-dyn-item__footer','img'].join(',');

function gallery(scope: Document | Element, feed: boolean)
{
  const excluded = new Set<string>();
  const decorations = new Map<HTMLImageElement, { host:HTMLElement; mark: HTMLButtonElement; overlay?: HTMLElement; url: string; positioned: boolean; single: boolean }>();
  let target: HTMLElement | null = null;
  let removeBar: (() => void) | undefined;

  function images()
  {
    const content = feed ? scope : scope.querySelector('#article-content,.opus-module-content') || scope;
    let nodes = content.querySelectorAll<HTMLImageElement>(feed ? pictures : articleImages);
    if (feed && !nodes.length) nodes = scope.querySelectorAll<HTMLImageElement>('img');
    const result: GalleryImage[] = [];
    for (const image of nodes)
    {
      if (image.closest('.tm-bili-tools,.tm-pictures,.bili-avatar,.bili-dyn-avatar,.emoji,.opus-text-rich-emoji,.reply-wrap,.reply-list,.comment-container,.bili-dyn-item__footer')) continue;
      if (feed && image.closest(post) !== scope) continue;
      const url = originalImage(image, 'bili');
      if (url) result.push({ image, url });
    }
    return result;
  }

  function sync()
  {
    for (const { mark, url } of decorations.values())
    {
      const selected = !excluded.has(url);
      if (mark.getAttribute('aria-pressed') === String(selected)) continue;
      mark.setAttribute('aria-pressed', String(selected));
      mark.textContent = selected ? '✓' : '';
    }
  }

  function remove(image: HTMLImageElement)
  {
    const item = decorations.get(image)!;
    item.mark.remove();
    item.overlay?.remove();
    if (item.positioned && item.host.style.position === 'relative') item.host.style.removeProperty('position');
    decorations.delete(image);
  }

  function refresh()
  {
    const next = feed ? scope.querySelector<HTMLElement>('.bili-dyn-item__footer')
      : scope.querySelector<HTMLElement>(location.pathname.includes('/read/cv') ? '.side-toolbar' : '.side-toolbar__box');
    if (target !== next || !target?.querySelector('.tm-bili-tools'))
    {
      removeBar?.();
      target = next;
      removeBar = target ? toolbar(target, feed, images, excluded, sync) : undefined;
    }
    const list = target ? images() : [];
    const current = new Set(list.map(item => item.image));
    for (const image of decorations.keys()) if (!current.has(image)) remove(image);
    for (const { image, url } of list)
    {
      const host = image.closest<HTMLElement>('.opus-para-pic') || image.parentElement;
      if (!host) continue;
      const previous = decorations.get(image);
      const single = host.querySelectorAll('img').length === 1;
      if (previous?.host === host && previous.single === single && previous.mark.isConnected && (!previous.overlay || previous.overlay.isConnected))
      {
        previous.url = url;
        continue;
      }
      if (previous) remove(image);
      const mark = document.createElement('button');
      mark.type = 'button';
      mark.className = 'image-checkbox';
      mark.setAttribute('aria-label', '选择原图');
      controls(mark, '#148459');
      const positioned = single && getComputedStyle(host).position === 'static' && !host.style.position;
      if (positioned) host.style.position = 'relative';
      const toggle = (event: MouseEvent) =>
      {
        event.preventDefault();
        event.stopPropagation();
        const key = decorations.get(image)?.url;
        if (!key) return;
        if (!excluded.delete(key)) excluded.add(key);
        sync();
        animate(mark, [{ scale:'.8' }, { scale:'1.1' }, { scale:'1' }], 220);
      };
      mark.onclick = toggle;
      let overlay: HTMLElement | undefined;
      // 保留专栏整张点选，动态卡片只接管勾选按钮，避免遮挡原站操作。
      if (!feed && single && !host.matches('#article-content,.opus-module-content,.dyn-card-opus__pics'))
      {
        overlay = document.createElement('div');
        overlay.className = 'image-overlay';
        overlay.style.cssText = 'position:absolute;inset:0;z-index:9;cursor:pointer';
        overlay.onclick = toggle;
        host.append(overlay);
      }
      if (single) host.append(mark);
      else
      {
        mark.classList.add('tm-inline-check');
        image.after(mark);
      }
      decorations.set(image, { host, mark, overlay, url, positioned, single });
    }
    sync();
  }
  return {
    refresh,
    dispose()
    {
      removeBar?.();
      for (const image of decorations.keys()) remove(image);
    },
  };
}

ready(() =>
{
  sheet('tm-bili-check', `
    button.image-checkbox[data-tm-ui] {position:absolute;right:9px;bottom:9px;display:grid;place-items:center;
      border:2px solid white;border-radius:50%;width:28px;height:28px;z-index:10;padding:0;
      font:600 17px/1 system-ui;color:white;background:#148459;box-shadow:0 2px 8px #0002}
    button.image-checkbox[data-tm-ui][aria-pressed=false] {background:#20242b8c}
    button.image-checkbox.tm-inline-check[data-tm-ui] {position:relative;display:inline-grid;vertical-align:bottom;margin-left:-28px}
  `);
  const groups = new Map<Document | Element, ReturnType<typeof gallery>>();
  const dirty = new Set<Document | Element>();
  let route = location.pathname;
  let cards = space || !document.querySelector(bars);
  let frame = 0;
  function scan()
  {
    frame = 0;
    const nextCards = space || !document.querySelector(bars);
    const reset = route !== location.pathname || nextCards !== cards;
    cards = nextCards;
    for (const [root, group] of groups)
    {
      if (!root.isConnected || reset)
      {
        group.dispose();
        groups.delete(root);
      }
    }
    if (reset)
    {
      route = location.pathname;
      dirty.add(document);
      document.querySelectorAll(post).forEach(node => dirty.add(node));
    }
    for (const root of dirty)
    {
      if (!root.isConnected || (root === document ? space : !cards)) continue;
      let group = groups.get(root);
      if (!group) groups.set(root, group = gallery(root, root !== document));
      group.refresh();
    }
    dirty.clear();
  }
  function mark(element: Element)
  {
    const item = element.closest(post);
    if (item && cards) dirty.add(item);
    else dirty.add(document);
  }
  const observer = new MutationObserver(records =>
  {
    let clean = false;
    for (const record of records)
    {
      const parent = record.target;
      if (!(parent instanceof Element) || parent.closest('.tm-pictures,.tm-bili-tools,.image-checkbox')) continue;
      if (record.type === 'attributes') { if (parent.matches('img')) mark(parent); continue; }
      for (const added of record.addedNodes) visitMatches(added, interested, mark);
      for (const node of record.removedNodes)
      {
        if (node instanceof Element && (node.matches(interested + ',.tm-bili-tools,.image-checkbox') || node.querySelector(interested)))
        {
          clean = true;
          mark(parent);
        }
      }
    }
    if (!frame && (clean || dirty.size || route !== location.pathname)) frame = requestAnimationFrame(scan);
  });
  observer.observe(document.body, { childList:true, subtree:true, attributes:true,
    attributeFilter:['src','data-src','data-original','data-lazy-src','data-url','srcset'] });
  dirty.add(document);
  if (cards) document.querySelectorAll(post).forEach(node => dirty.add(node));
  scan();
  window.addEventListener('pagehide', event =>
  {
    if (event.persisted) return;
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const group of groups.values()) group.dispose();
  });
});
