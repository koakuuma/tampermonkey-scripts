import { controls } from '../../ui/controls';
import { animate } from '../../ui/motion';
import { counter } from '../../ui/counter';
import { modal } from '../../ui/dialogs';
import { errorText, saveBlob, saveText } from '../../runtime/export';
import { ready } from '../../runtime/dom';
import { abortError, request, runBatch } from '../../runtime/request';
import { ROOT_FOLDER, discover, type DownloadRecord } from './discovery';
import { type PreparedPage, preparePage, renderPage } from './markdown';
import { createZip, type ZipFile } from './zip';

declare function GM_addStyle(css: string): void;
interface Job
{
  records: DownloadRecord[];
  pages: Map<DownloadRecord, PreparedPage>;
  failures: Map<DownloadRecord, string>;
}

const completedCount = counter();
const progress = document.createElement('progress');
progress.setAttribute('aria-label', '文档下载进度');
const summary = document.createElement('span');
GM_addStyle(`
  #qq-bot-doc-downloader {
    position: fixed;
    top: 66px;
    right: 14px;
    z-index: 2147483647;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei", sans-serif;
  }

  #qq-bot-doc-downloader .qq-bot-doc-btn {
    display:flex;gap:8px;justify-content:center;align-items:center;width:128px;height:42px;
    color:white;background:#1268d8;border:0;border-radius:24px;box-shadow:0 4px 14px #075cd033;font:600 14px var(--tm-font);
  }
  #qq-bot-doc-downloader .qq-bot-doc-btn:hover { background:#075cd0; }
  #qq-bot-doc-downloader .qq-bot-doc-btn:disabled { cursor:wait; }
  #qq-bot-doc-downloader .qq-bot-doc-status {
    display:none;box-sizing:border-box;width:min(310px,calc(100vw - 28px));padding:15px 17px;
    border:1px solid var(--tm-line);border-radius:16px;background:var(--tm-bg);color:var(--tm-fg);
    box-shadow:var(--tm-shadow);font:14px/1.55 var(--tm-font);overflow-wrap:anywhere;
  }
  #qq-bot-doc-downloader progress { appearance:none; display:block; border:0; border-radius:8px; background:var(--tm-soft); margin-top:10px;width:100%;height:7px;accent-color:#1268d8; }
  #qq-bot-doc-downloader progress::-webkit-progress-bar { background:var(--tm-soft);border-radius:8px; }
  #qq-bot-doc-downloader progress::-webkit-progress-value { background:#1677ff;border-radius:8px;transition:width .2s; }
  #qq-bot-doc-downloader progress::-moz-progress-bar { background:#1677ff;border-radius:8px; }
  @media (prefers-reduced-motion:reduce) {
    #qq-bot-doc-downloader progress::-webkit-progress-value { transition:none; }
  }
  #qq-bot-doc-downloader .is-error { border-color:#ea6565; }
  #qq-bot-doc-downloader .is-error::before { content:'!';color:#df4444;font-weight:700;margin-right:8px; }
  #qq-bot-doc-downloader .doc-row {display:flex;gap:6px;max-width:calc(100vw - 28px);flex-wrap:wrap;justify-content:flex-end}
  #qq-bot-doc-downloader button:not(.qq-bot-doc-btn), #tm-qq-chapters button {
    padding:8px 12px;border:1px solid var(--tm-line);background:var(--tm-bg);color:var(--tm-fg);font:14px var(--tm-font);border-radius:20px}
  #qq-bot-doc-downloader button:disabled {opacity:.65}
  #tm-qq-chapters {width:min(480px,94vw);max-height:86vh;box-sizing:border-box;overflow:auto;
    background:var(--tm-bg);color:var(--tm-fg);padding:22px;border-radius:20px;box-shadow:var(--tm-shadow);font:14px/1.55 var(--tm-font);border:1px solid var(--tm-line)}
  #tm-qq-chapters::backdrop {background:#11132570}
  #tm-qq-chapters h2 {margin:0;font-size:18px}
  #tm-qq-chapters .items {margin:14px 0;max-height:50vh;overflow:auto}
  #tm-qq-chapters label {display:flex;gap:10px;align-items:center;min-height:40px;overflow-wrap:anywhere}
  #tm-qq-chapters input {width:18px;height:18px;accent-color:var(--tm-accent);flex-shrink:0}
  #tm-qq-chapters footer {display:flex;gap:6px;flex-wrap:wrap}
  #tm-qq-chapters footer button:last-child {margin-left:auto;color:white;background:#1268d8}
`);

function choose(records: DownloadRecord[], trigger: HTMLElement)
{
  const groups = new Map<string, DownloadRecord[]>();
  for (const record of records)
  {
    const name = record.folders.join(' / ') || record.title;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name)!.push(record);
  }
  return new Promise<DownloadRecord[]>(resolve =>
  {
    const dialog = document.createElement('dialog');
    dialog.id = 'tm-qq-chapters';
    controls(dialog, '#1268d8');
    dialog.setAttribute('aria-label', '选择下载章节');
    dialog.innerHTML = '<h2>选择下载章节</h2><div class="items"></div><footer><button>全选</button><button>取消</button><button>下载所选</button></footer>';
    const [all, cancel, confirm] = dialog.querySelectorAll('button');
    const boxes = new Map<HTMLInputElement, DownloadRecord[]>();
    const selected = new Set<DownloadRecord>();
    function update()
    {
      selected.clear();
      for (const [box, items] of boxes) if (box.checked) for (const item of items) selected.add(item);
      confirm.textContent = '下载所选 ' + selected.size + ' 篇';
      confirm.disabled = !selected.size;
      all.textContent = selected.size === records.length ? '全不选' : '全选';
    }
    for (const [name, group] of groups)
    {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.onchange = update;
      boxes.set(box, group);
      label.append(box, name + '（' + group.length + ' 篇）');
      dialog.querySelector('.items')!.append(label);
    }
    let result: DownloadRecord[] = [];
    const close = modal(dialog, trigger, () => resolve(result));
    cancel.onclick = close;
    all.onclick = () =>
    {
      for (const box of boxes.keys()) box.checked = selected.size !== records.length;
      update();
    };
    confirm.onclick = () =>
    {
      result = records.filter(item => selected.has(item));
      close();
    };
    update();
  });
}

function failureList(job: Job)
{
  return job.records.filter(item => job.failures.has(item))
    .map(item => [item.title, item.url, job.failures.get(item)].join('\n')).join('\n\n');
}

async function saveArchive(job: Job, signal: AbortSignal)
{
  const routes = new Map<string, string>();
  for (const item of job.pages.keys()) routes.set(new URL(item.url).pathname, item.outputPath);
  const files: ZipFile[] = [];
  for (const record of job.records)
  {
    const page = job.pages.get(record);
    if (page) files.push({ path:record.outputPath, content:renderPage(page, record, routes) });
  }
  if (job.failures.size) files.push({ path:ROOT_FOLDER + '/下载失败清单.txt', content:failureList(job) });
  const blob = await createZip(files, signal);
  if (signal.aborted) throw abortError();
  const stamp = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = stamp.getFullYear() + pad(stamp.getMonth() + 1) + pad(stamp.getDate());
  const time = pad(stamp.getHours()) + pad(stamp.getMinutes()) + pad(stamp.getSeconds());
  saveBlob(blob, `${ROOT_FOLDER}_${date}_${time}.zip`);
}

ready(() =>
{
  const container = document.createElement('div');
  container.id = 'qq-bot-doc-downloader';
  controls(container, '#1268d8');
  container.innerHTML = `<div class="doc-row">
      <button type="button" class="chapters">自选章节</button>
      <button type="button" class="qq-bot-doc-btn"><svg width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M10 2v11m-4-4 4 4 4-4M3 14v3h14v-3"/></svg><span>下载文档</span></button>
    </div><div class="qq-bot-doc-status" role="status"></div>
    <div class="doc-row"><button type="button" class="list" hidden>失败清单</button>
    <button type="button" class="retry" hidden>仅重试失败项</button>
    <button type="button" class="cancel" hidden>取消下载</button></div>`;
  const [all, button, list, retry, cancel] = container.querySelectorAll('button');
  const box = container.querySelector<HTMLElement>('.qq-bot-doc-status')!;
  let active: AbortController | undefined;
  let previous: Job | undefined;
  function status(message: string, failed = false)
  {
    if (box.style.display !== 'block') animate(box, [{opacity:0,translate:'0 -6px'}, {opacity:1,translate:'0 0'}]);
    box.style.display = message ? 'block' : 'none';
    box.textContent = message;
    box.classList.toggle('is-error', failed);
    if (active && !failed) { progress.removeAttribute('value'); box.append(progress); }
  }

  async function start(mode: 'all' | 'chapters' | 'retry')
  {
    if (active) return;
    const controller = active = new AbortController();
    const { signal } = controller;
    all.disabled = button.disabled = true;
    button.querySelector('span')!.textContent = '下载中…';
    list.hidden = retry.hidden = true;
    cancel.hidden = false;
    try
    {
      let job = mode === 'retry' ? previous : undefined;
      if (!job)
      {
        status('正在读取文档目录…');
        let records = await discover(signal);
        if (signal.aborted) throw abortError();
        if (mode === 'chapters') records = await choose(records, all);
        if (!records.length) { status(''); return; }
        job = { records, pages:new Map(), failures:new Map() };
      }
      previous = job;
      const pending = job.records.filter(item => !job.pages.has(item));
      status(`待下载 ${pending.length} 篇文档`);
      const result = await runBatch(pending, 4, signal, async record =>
      {
        const html = await request(record.url, 30000, signal, response => response.text());
        if (signal.aborted) throw abortError();
        return preparePage(html, record.url);
      }, (done, failed) =>
      {
        if (!box.contains(summary)) box.replaceChildren('下载中　', completedCount.el, summary, progress);
        completedCount.set(done);
        summary.textContent = ` / ${pending.length}${failed ? '　失败 ' + failed : ''}`;
        progress.max = pending.length;
        progress.value = done;
      });
      job.failures.clear();
      for (const { item, value, error } of result)
      {
        if (value) job.pages.set(item, value);
        else job.failures.set(item, error || '下载失败');
      }
      if (signal.aborted) throw abortError();
      if (!job.pages.size) throw new Error('所有文档下载失败，可以重试或查看清单');
      status('正在生成压缩包…');
      await saveArchive(job, signal);
      status(`下载完成，成功 ${job.pages.size} 篇，失败 ${job.failures.size} 篇。`, !!job.failures.size);
      if (!job.failures.size) previous = undefined;
    }
    catch (error)
    {
      status(signal.aborted ? '已取消，未生成新的压缩包。' : errorText(error), !signal.aborted);
    }
    finally
    {
      active = undefined;
      button.disabled = all.disabled = false;
      button.querySelector('span')!.textContent = '下载文档';
      progress.remove();
      cancel.hidden = true;
      retry.hidden = !previous;
      retry.textContent = previous && !previous.failures.size ? '重新打包' : signal.aborted ? '继续未完成项' : '仅重试失败项';
      list.hidden = !previous?.failures.size;
    }
  }

  button.onclick = () => void start('all');
  all.onclick = () => void start('chapters');
  retry.onclick = () => void start('retry');
  list.onclick = () => { if (previous) saveText(failureList(previous), ROOT_FOLDER + '_下载失败清单.txt'); };
  cancel.onclick = () => active?.abort();
  window.addEventListener('pagehide', () => active?.abort());
  document.body.append(container);
});
