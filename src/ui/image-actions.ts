import { sheet } from './base';
import { controls } from './controls';
import { modal } from './dialogs';
import { notice } from './notice';
import { copyText, errorText, saveText } from '../runtime/export';
import { type GalleryImage, imageList, uniqueImages } from '../runtime/images';

export function imageActions(trigger: HTMLElement, entries: GalleryImage[], filename: string,
  excluded = new Set<string>(), onChange?: () => void)
{
  const items = uniqueImages(entries);
  if (!items.length) return notice('没有找到可提取的图片', 'error');
  sheet('tm-pictures-css', `
    .tm-pictures {box-sizing:border-box;padding:22px;border:1px solid var(--tm-line);border-radius:20px;
      max-height:90vh;overflow:auto;overscroll-behavior:contain;margin:auto;width:min(470px,94vw);
      font:14px/1.5 var(--tm-font);color:var(--tm-fg);background:var(--tm-bg);box-shadow:var(--tm-shadow)}
    .tm-pictures::backdrop {background:#11132570}
    .tm-pictures header,.tm-pictures footer {display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    .tm-pictures strong {margin-right:auto;font-size:16px}
    .tm-pictures button {background:var(--tm-soft);color:inherit;min-height:38px;min-width:38px;
      padding:6px 12px;border:none;border-radius:12px;font:inherit}
    .tm-pictures .photos {display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));
      gap:9px;margin:15px 0;max-height:42vh;overflow:auto;padding:4px}
    .tm-pictures .photos button {position:relative;overflow:hidden;height:78px;padding:0}
    .tm-pictures .photos img {object-fit:cover;display:block;width:100%;height:100%}
    .tm-pictures .photos span {position:absolute;bottom:4px;right:4px;padding:1px 7px;border-radius:16px;color:white;background:#171c29bc}
    .tm-pictures .photos [aria-pressed=true] {outline:2px solid var(--tm-accent);outline-offset:-2px}
    .tm-pictures .photos [aria-pressed=true] span,.tm-pictures footer button:last-child {background:var(--tm-accent);color:white}
    .tm-pictures footer button {flex:1 0 auto}
  `);
  const dialog = document.createElement('dialog');
  dialog.className = 'tm-pictures';
  dialog.setAttribute('aria-label', '提取图片链接');
  controls(dialog, onChange ? '#12744f' : '#53489c');
  dialog.innerHTML = `<header><strong aria-live="polite"></strong><button type="button">全选</button>
    <button type="button">反选</button><button type="button" aria-label="关闭">×</button></header>
    <div class="photos"></div>
    <footer><button type="button">复制链接</button><button type="button">复制 Markdown</button>
    <button type="button">下载链接</button></footer>`;
  const photos = dialog.querySelector('.photos')!;
  const [all, invert, cancel] = dialog.querySelectorAll<HTMLButtonElement>('header button');
  const thumbs = items.map(({image,url}, index) =>
  {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', '选择第 ' + (index + 1) + ' 张图片');
    const preview = document.createElement('img');
    preview.alt = '';
    preview.loading = 'lazy';
    preview.referrerPolicy = 'no-referrer';
    preview.src = image.currentSrc || image.src || url;
    button.append(preview, document.createElement('span'));
    button.onclick = () => { toggle(url); sync(); };
    photos.append(button);
    return button;
  });
  const selection = () => items.map(item => item.url).filter(url => !excluded.has(url));
  function toggle(url: string)
  {
    if (!excluded.delete(url)) excluded.add(url);
  }
  function sync()
  {
    thumbs.forEach((button, i) =>
    {
      const selected = !excluded.has(items[i].url);
      button.setAttribute('aria-pressed', String(selected));
      button.querySelector('span')!.textContent = (selected ? '✓ ' : '') + (i + 1);
    });
    dialog.querySelector('strong')!.textContent = `已选 ${selection().length} / ${items.length}`;
    onChange?.();
  }
  all.onclick = () => { items.forEach(item => excluded.delete(item.url)); sync(); };
  invert.onclick = () => { items.forEach(item => toggle(item.url)); sync(); };
  sync();
  const close = modal(dialog, trigger);
  cancel.onclick = close;
  dialog.querySelectorAll<HTMLButtonElement>('footer button').forEach((button, i) =>
  {
    button.onclick = async () =>
    {
      const urls = selection();
      if (!urls.length) return notice('请先选择图片');
      button.disabled = true;
      try
      {
        if (i === 2) saveText(imageList(urls), filename);
        else await copyText(imageList(urls, i === 1));
        close();
        notice(i === 2 ? '已请求下载链接' : `已复制 ${urls.length} 张图片的链接`, 'success');
      }
      catch (error) { notice(errorText(error), 'error'); }
      finally { button.disabled = false; }
    };
  });
}
