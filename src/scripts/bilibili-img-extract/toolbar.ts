import { sheet } from '../../ui/base';
import { controls } from '../../ui/controls';
import { notice } from '../../ui/notice';
import { imageActions } from '../../ui/image-actions';
import { imageList, uniqueImages, type GalleryImage } from '../../runtime/images';
import { copyText, errorText, saveBlob, saveText } from '../../runtime/export';
import { request, runBatch } from '../../runtime/request';
import { convertArticleToMarkdown } from './markdown';

function icon(d: string)
{
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke="#233447" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${d}"/></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
const iconExtractLink = icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4');
const iconCopyLink = icon('M8 8h12v13H8ZM15 5V3H4v13h1');
const iconDownloadEach = icon('M13 4H3v15h9M3 15l5-6 4 4m6-7v13m-4-4 4 4 4-4');
const iconDownloadMarkdown = icon('M2 5h20v14H2ZM5 15V9l3 4 3-4v6m6-6v6m-2-2 2 2 2-2');
const icons = [iconExtractLink, iconCopyLink, iconDownloadEach, iconDownloadMarkdown];
const labels = ['导出原图链接', '复制原图链接', '逐张下载图片', '下载 Markdown', '管理图片和复制 Markdown'];
const colors = ['#C7EDCC', '#E3EDCD', '#FFD700', '#ADD8E6', '#e3e8ff'];

function suffix()
{
  const part = location.pathname.split('/');
  if (part[1] === 'opus') return '.opus.' + part[2];
  if (part[1] === 'read') return '.read.' + part[2];
  if (location.hostname === 't.bilibili.com') return '.t.' + part[1];
  return '';
}

function downloadArticle()
{
  const markdown = convertArticleToMarkdown();
  const title = document.querySelector<HTMLElement>('.opus-module-title__text,.title')?.innerText.trim()
    .replace(/[\\/:"*?<>|]/g, '_').slice(0, 140);
  saveText(markdown, (title || 'bili_article' + suffix()) + '.md', 'text/markdown');
}

async function download(urls: string[], signal: AbortSignal, progress: (n:number) => void)
{
  const results = await runBatch(urls, 3, signal, async (url, index) =>
  {
    const blob = await request(url, 30000, signal, res => res.blob());
    if (signal.aborted || !blob.size || (blob.type && !blob.type.startsWith('image/') && blob.type !== 'application/octet-stream'))
      throw new Error('未返回图片');
    const name = new URL(url).pathname.split('/').pop() || 'image-' + (index + 1);
    saveBlob(blob, name);
  }, progress);
  return results.filter(item => item.error).map(item => item.item);
}

export function toolbar(target: HTMLElement, feed: boolean, getImages: () => GalleryImage[], excluded: Set<string>, sync: () => void)
{
  if (target.querySelector('.tm-bili-tools')) return;
  const bar = document.createElement('div');
  bar.className = 'tm-bili-tools';
  controls(bar, '#168ac4');
  sheet('tm-bili-tools', `
    .tm-bili-tools {display:flex;gap:5px;align-items:center;flex-wrap:wrap}
    .tm-bili-tools [data-action] {display:grid;place-items:center;box-sizing:border-box;
      border:1px solid #17213212;box-shadow:0 2px 6px #101b2c0d;color:#233447;
      font:600 14px/1.2 system-ui;padding:0;margin:0;border-radius:12px;
      background-repeat:no-repeat;background-position:center;background-size:22px;width:var(--size);height:var(--size)}
    .tm-bili-tools [data-busy] {background-image:none!important;font-size:11px}
  `);
  bar.style.flexDirection = feed ? 'row' : 'column';
  const size = target.querySelector('.toolbar-item, .side-toolbar__action, .bili-dyn-item__action')?.clientHeight || 40;
  bar.style.setProperty('--size', Math.min(46, Math.max(36, size)) + 'px');
  const filename = feed ? 'bili_dyn_img_urls.txt' : 'bili_img_urls' + suffix() + '.txt';
  let outstanding: string[] = [];
  let job: AbortController | undefined;
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.hidden = true;
  retry.className = 'tm-bili-retry';
  retry.style.cssText = 'border:0;border-radius:10px;color:#a53229;background:#fee5e1;padding:7px;font-size:12px';

  const actions = feed ? [0,1,4] : location.hostname === 't.bilibili.com' ? [0,1,2,4] : [0,1,2,3,4];
  for (const action of actions)
  {
    const button = document.createElement('button');
    if (!feed) button.id = 'btn00' + (action + 1);
    button.type = 'button';
    button.dataset.action = String(action);
    button.setAttribute('aria-label', labels[action]);
    button.title = labels[action];
    button.style.backgroundColor = colors[action];
    if (icons[action]) button.style.backgroundImage = 'url(' + icons[action] + ')';
    const reset = () =>
    {
      button.disabled = false;
      button.title = labels[action];
      button.textContent = action === 4 ? '•••' : '';
      button.removeAttribute('data-busy');
      button.setAttribute('aria-label', labels[action]);
    };
    reset();
    const run = async (failedOnly = false) =>
    {
      if (job && action === 2) { job.abort(); return; }
      if (button.disabled) return;
      const entries = getImages();
      if (action === 4)
      {
        imageActions(button, entries, filename, excluded, sync);
        return;
      }
      const urls = failedOnly ? outstanding : uniqueImages(entries).filter(item => !excluded.has(item.url)).map(item => item.url);
      if (action !== 3 && !urls.length) { notice('请先选择要提取的图片'); return; }
      button.disabled = action !== 2;
      button.dataset.busy = '';
      button.textContent = '…';
      try
      {
        if (action === 0) saveText(imageList(urls), filename);
        if (action === 1) await copyText(imageList(urls));
        if (action === 3) downloadArticle();
        if (action === 2)
        {
          retry.hidden = true;
          job = new AbortController();
          button.title = '取消下载';
          button.setAttribute('aria-label', button.title);
          button.textContent = '停止';
          outstanding = await download(urls, job.signal, n => { button.textContent = n + '/' + urls.length; });
          if (outstanding.length)
          {
            retry.hidden = false;
            retry.textContent = '重试 ' + outstanding.length;
            retry.title = '仅重试未下载的图片';
            notice(`${outstanding.length} 张图片未下载，可单独重试`, 'error');
            return;
          }
        }
        notice(action === 1 ? `已复制 ${urls.length} 张图片的链接` : '已请求下载', 'success');
      }
      catch (error) { notice(errorText(error), 'error'); }
      finally
      {
        if (action === 2) job = undefined;
        reset();
      }
    };
    button.onclick = () => void run();
    if (action === 2) retry.onclick = () => void run(true);
    bar.append(button);
  }
  bar.append(retry);
  target.append(bar);
  return () => { job?.abort(); bar.remove(); };
}
