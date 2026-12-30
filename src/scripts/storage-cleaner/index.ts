import { sheet } from '../../ui/base';
import { controls } from '../../ui/controls';
import { modal } from '../../ui/dialogs';
import { ready } from '../../runtime/dom';
import { saveText } from '../../runtime/export';
import { categories, type Category, clearCategory, exportData, inspect, labels } from './storage';

declare function GM_registerMenuCommand(caption: string, action: () => void): void;

let busy = false;
const operations = new EventTarget();
function show(exporting: boolean)
{
  if (document.getElementById('tm-storage')) return;
  sheet('tm-storage-css', `
    #tm-storage {box-sizing:border-box;width:min(460px,94vw);max-height:90vh;overflow:auto;margin:auto;
      border:1px solid var(--tm-line);border-radius:20px;padding:22px;background:var(--tm-bg);color:var(--tm-fg);
      font:14px/1.55 var(--tm-font);box-shadow:var(--tm-shadow)}
    #tm-storage::backdrop {background:#11132570}
    #tm-storage h2 {font-size:20px;margin:0 0 4px}
    #tm-storage p {font-size:13px;margin:6px 0 12px;color:var(--tm-muted);overflow-wrap:anywhere}
    #tm-storage label {display:flex;align-items:center;gap:10px;min-height:40px;cursor:pointer}
    #tm-storage input {accent-color:var(--tm-accent);width:17px;height:17px;flex-shrink:0}
    #tm-storage output {flex:1;text-align:right;font-size:12px;overflow-wrap:anywhere}
    #tm-storage footer {display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
    #tm-storage button {flex:1 0 auto;padding:10px 14px;border-radius:12px;border:none;background:var(--tm-soft);color:inherit}
    #tm-storage button:last-child {background:var(--tm-accent);color:white}
    #tm-storage button:disabled {opacity:.55}
    #tm-storage [hidden] {display:none!important}
    #tm-storage [role=status] {font-weight:500}
  `);
  const dialog = document.createElement('dialog');
  dialog.id = 'tm-storage';
  dialog.setAttribute('aria-labelledby', 'tm-storage-title');
  controls(dialog, exporting ? '#225fc4' : '#b3323d');
  dialog.innerHTML = `<h2 id="tm-storage-title">${exporting ? '导出站点数据' : '按类别清理存储'}</h2>
    <p class="origin"></p><div class="items"></div><p class="info"></p>
    ${exporting ? '' : '<label><input type="checkbox" id="tm-storage-reload" checked>全部成功后刷新页面</label>'}
    <div role="status" aria-live="polite"></div>
    <footer><button type="button" class="cancel">关闭</button>
      ${exporting ? '' : '<button type="button" class="all">全选</button>'}
      <button type="button" class="apply" disabled>${exporting ? '导出摘要' : '清理所选'}</button></footer>`;
  let reopen = false;
  const close = modal(dialog, null, () =>
  {
    operations.removeEventListener('finished', finished);
    if (reopen) show(false);
  });
  dialog.querySelector<HTMLButtonElement>('.cancel')!.onclick = close;
  dialog.querySelector('.origin')!.textContent = location.origin + ' · 大小为估算值';
  dialog.querySelector('.info')!.textContent = exporting
    ? '默认仅导出数量和大小。勾选后会包含原始值，可能含密码或登录凭据。数据库和缓存只统计数量。'
    : '清理不可撤销，可能导致退出登录或丢失离线内容。仅处理当前站点可访问的数据，其他路径或受保护 Cookie 可能保留。';
  const status = dialog.querySelector<HTMLElement>('[role=status]')!;
  const apply = dialog.querySelector<HTMLButtonElement>('.apply')!;
  const all = dialog.querySelector<HTMLButtonElement>('.all');
  const reload = dialog.querySelector<HTMLInputElement>('#tm-storage-reload');
  function finished(event?: Event)
  {
    apply.textContent = '重新检查';
    apply.hidden = false;
    apply.disabled = false;
    apply.onclick = () => { reopen = true; close(); };
    if (event instanceof CustomEvent) status.textContent = event.detail;
  }
  if (busy && !exporting)
  {
    if (all) all.hidden = true;
    if (reload?.parentElement) reload.parentElement.hidden = true;
    apply.hidden = true;
    status.textContent = '上次清理仍在进行。请关闭占用数据库的其他页面，关闭窗口不会取消请求。';
    operations.addEventListener('finished', finished, { once:true });
    return;
  }
  const boxes = new Map<Category, HTMLInputElement>();
  const outputs = new Map<Category, HTMLOutputElement>();
  const summary: Partial<Record<Category, Awaited<ReturnType<typeof inspect>> | null>> = {};
  let loaded = false;
  const selection = () => categories.filter(key => boxes.get(key)?.checked && !boxes.get(key)?.disabled);
  function update()
  {
    const count = selection().length;
    if (exporting) apply.textContent = count ? '导出所选原始数据' : '导出摘要';
    apply.disabled = !loaded || (!exporting && (busy || !count));
    if (all) all.textContent = [...boxes.values()].every(box => box.disabled || box.checked) ? '全不选' : '全选';
  }
  if (all) all.onclick = () =>
  {
    for (const box of boxes.values()) if (!box.disabled) box.checked = all.textContent === '全选';
    update();
  };
  const scanning = categories.map(async key =>
  {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = key;
    box.checked = !exporting && key === 'caches';
    box.disabled = exporting && (key === 'caches' || key === 'indexedDB');
    box.onchange = update;
    const output = document.createElement('output');
    output.textContent = '统计中…';
    boxes.set(key, box);
    outputs.set(key, output);
    label.append(box, labels[key], output);
    dialog.querySelector('.items')!.append(label);
    try
    {
      const info = summary[key] = await inspect(key);
      output.textContent = info.count + ' 项' + (info.bytes === undefined ? '' : ' · ' + (info.bytes / 1024).toFixed(1) + ' KB');
    }
    catch
    {
      box.checked = false;
      box.disabled = true;
      summary[key] = null;
      output.textContent = '不可访问';
    }
  });
  Promise.all(scanning).then(() =>
  {
    loaded = true;
    update();
  });

  apply.onclick = async () =>
  {
    const selected = selection();
    if (exporting)
    {
      if (selected.length && !confirm('原始数据可能含敏感信息。确定将所选类别明文保存到本机？')) return;
      try
      {
        const content = exportData(selected, summary);
        saveText(JSON.stringify(content, null, 2), `storage-backup-${location.hostname}-${Date.now()}.json`, 'application/json');
        status.textContent = '已请求下载';
      }
      catch { status.textContent = '导出失败，请检查站点存储与下载权限。'; }
      return;
    }
    if (busy || !selected.length || !confirm(`将清理 ${location.origin} 的${selected.map(k => labels[k]).join('、')}。操作不可撤销，确定继续？`)) return;
    busy = true;
    let delayed = false;
    for (const box of boxes.values()) box.disabled = true;
    if (all) all.disabled = true;
    apply.disabled = true;
    status.textContent = '正在清理…';
    try
    {
      const results = await Promise.all(selected.map(async key =>
      {
        const output = outputs.get(key)!;
        output.textContent = '正在清理…';
        try
        {
          const { total, failed } = await clearCategory(key, () =>
          {
            delayed = true;
            output.textContent = '等待数据库释放';
            status.textContent = '请关闭正在使用该数据库的其他页面。关闭此窗口也不会取消已发出的删除请求。';
          });
          output.textContent = failed ? `${failed} 项未删除或无法确认` : `已处理 ${total} 项`;
          return !failed;
        }
        catch { output.textContent = '清理失败'; return false; }
      }));
      const complete = results.every(Boolean);
      status.textContent = complete ? '所选项目已处理完毕' : '部分项目未清理，页面不会自动刷新。';
      if (complete && !delayed && reload?.checked && dialog.isConnected && !dialog.inert) location.reload();
    }
    finally
    {
      busy = false;
      finished();
      operations.dispatchEvent(new CustomEvent('finished', { detail:status.textContent }));
    }
  };
}

if (window.top === window.self) ready(() =>
{
  GM_registerMenuCommand('🗑️ 清理存储数据…', () => show(false));
  GM_registerMenuCommand('💾 导出存储数据…', () => show(true));
});
