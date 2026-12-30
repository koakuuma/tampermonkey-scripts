import { sheet } from '../../ui/base';
import { controls, spotlight, switches } from '../../ui/controls';
import { confirmAction, modal } from '../../ui/dialogs';
import { animate, reveal } from '../../ui/motion';
import { notice } from '../../ui/notice';
import { type Config, isWebURL, saveConfig } from './config';

export function showSettings(trigger: HTMLElement, config: Config, defaults: Config)
{
  if (document.getElementById('tm-market-settings')) return;
  const panel = document.createElement('dialog');
  panel.id = 'tm-market-settings';
  panel.setAttribute('aria-label', '镜像源设置');
  controls(panel, 'var(--vp-c-brand-1, var(--vp-c-brand, #7155c7))');
  switches(panel);
  sheet('tm-market-styles', `
    #tm-market-settings {
      --surface: var(--vp-c-bg,var(--tm-bg)); --soft: var(--vp-c-bg-soft,var(--tm-soft));
      --sub:var(--vp-c-text-2,var(--tm-muted)); padding:0; margin:auto; width:min(600px,94vw);
      border:1px solid var(--tm-line); border-radius:22px; color:var(--vp-c-text-1,var(--tm-fg));
      background:var(--surface); box-shadow:var(--tm-shadow); font:14px/1.5 var(--tm-font);
      box-sizing:border-box; overflow:clip; max-height:94dvh;
    }
    #tm-market-settings[open] { display:flex; flex-direction:column; }
    #tm-market-settings::backdrop { background:#0f10215e; }
    #tm-market-settings :is(header,footer,.actions,.settings-bar) { display:flex; align-items:center; gap:8px; }
    #tm-market-settings header { padding:20px 22px 14px; }
    #tm-market-settings header strong { font-size:20px; letter-spacing:-.45px; margin-right:auto; }
    #tm-market-settings header small { font-size:12px;color:var(--sub); }
    #tm-market-settings button { background:var(--soft);color:inherit; border:1px solid transparent; padding:0 14px; height:36px; border-radius:10px; font:550 14px var(--tm-font); }
    #tm-market-settings header button { width:32px;height:32px;border-radius:50%;font:22px/1 system-ui;padding:0;display:grid;place-items:center; }
    #tm-market-settings button:hover { border-color:var(--tm-line); }
    #tm-market-settings .settings-bar { margin:0 22px 12px; background:var(--soft); position:relative; padding:4px; border-radius:13px; gap:0; }
    #tm-market-settings .settings-bar button { flex:1; background:transparent; border:none;position:relative; color:var(--sub); }
    #tm-market-settings .settings-bar [aria-pressed=true] { color:inherit; }
    #tm-market-settings .settings-bar::before { content:'';position:absolute;inset:4px auto 4px 4px;width:calc(50% - 4px);
      border-radius:10px;background:var(--surface);box-shadow:0 1px 5px #13142b1f;transition:transform .32s var(--tm-spring); }
    #tm-market-settings .settings-bar.advanced::before { transform:translateX(100%); }
    #tm-market-settings .pages { overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable; padding:2px 18px 16px 22px; height:min(57dvh,472px); }
    #tm-market-settings .mirror-item { padding:14px; background-color:var(--soft); border:1px solid var(--tm-line);border-radius:15px;margin-bottom:10px; }
    #tm-market-settings input:not([type=checkbox]) { color:inherit; background:var(--surface);border:1px solid var(--tm-line);border-radius:9px;font-size:14px;padding:9px 11px;width:100%;text-overflow:ellipsis; }
    #tm-market-settings .mirror-item input[type=text] { margin-bottom:12px; }
    #tm-market-settings .actions button { background:var(--surface);height:32px;width:34px;padding:0;font-size:17px; }
    #tm-market-settings .actions label { margin-right:auto;font-size:13px; }
    #tm-market-settings .remove-mirror { color:#de425b; }
    #tm-market-settings p { color:var(--sub); font-size:13px; margin:5px 0 14px; }
    #tm-market-settings .form-item { padding:10px 0; }
    #tm-market-settings .form-item>label { font-weight:600;display:block;margin-bottom:7px; }
    #tm-market-settings #add-mirror { width:100%; color:var(--tm-accent);height:40px; }
    #tm-market-settings footer { border-top:1px solid var(--tm-line);padding:15px 22px; }
    #tm-market-settings #reset-btn { margin-right:auto; background:transparent; padding:0 4px; color:var(--sub); }
    #tm-market-settings #save-btn { background:var(--tm-accent); color:white; }
    @media(max-width:450px) {
      #tm-market-settings :is(header,footer,.pages) { padding-left:12px; padding-right:12px; }
      #tm-market-settings .mirror-item { padding:10px; }
      #tm-market-settings .actions { gap:5px; flex-wrap:wrap; }
      #tm-market-settings footer button { font-size:13px; padding:0 9px; }
    }
  `);
  panel.innerHTML = `
    <header><strong>镜像源设置</strong><small aria-live="polite"></small><button title="关闭配置" aria-label="关闭配置">×</button></header>
    <div class="settings-bar"><button aria-pressed="true">镜像源列表</button><button aria-pressed="false">高级配置</button></div>
    <div class="pages">
      <section><p>竞速时采用首个有效索引。按顺序时从上到下尝试。代理受高级配置中的总开关控制。</p>
        <div id="mirror-list"></div><button id="add-mirror">＋ 添加镜像源</button></section>
      <section hidden>
        <div class="form-item"><label><input id="ordered" type="checkbox">按列表顺序逐一请求</label><p>关闭时优先尝试上次可用的镜像，响应慢时并行竞速。</p></div>
        <div class="form-item"><label for="timeout">请求超时时间（毫秒）</label><input id="timeout" type="number" min="100" max="120000"><p>包括读取完整响应所需的时间。</p></div>
        <div class="form-item"><label><input id="disableCache" type="checkbox">禁用磁盘缓存</label><p>每次请求镜像时获取最新数据。</p></div>
        <div class="form-item"><label><input id="fallback" type="checkbox">所有镜像不可用时使用上次索引</label><p>单独在本地保存一份有效索引。回退时显示原始更新时间，内容可能过期。</p></div>
        <div class="form-item"><label><input id="useProxy" type="checkbox">启用代理请求</label><p>只对列表中已勾选的镜像生效。</p></div>
        <div class="form-item"><label for="proxyUrl">代理服务器地址</label><input id="proxyUrl" type="text"><p>非开发人员请保留默认地址。</p></div>
        <div class="form-item"><label><input id="debug" type="checkbox">调试模式</label><p>在控制台显示详细日志。</p></div>
      </section>
    </div>
    <footer><button id="reset-btn">恢复默认</button><button id="cancel-btn">关闭</button><button id="save-btn">保存配置</button></footer>`;
  const get = (id: string) => panel.querySelector<HTMLInputElement>('#' + id)!;
  const button = (id: string) => panel.querySelector<HTMLButtonElement>('#' + id)!;
  get('timeout').value = String(config.requestTimeout);
  get('proxyUrl').value = config.proxyUrl;
  for (const key of ['disableCache', 'useProxy', 'debug', 'fallback'] as const) get(key).checked = config[key];
  get('ordered').checked = config.strategy === 'ordered';

  const pages = panel.querySelector<HTMLElement>('.pages')!;
  const sections = pages.querySelectorAll('section');
  const bar = panel.querySelector<HTMLElement>('.settings-bar')!;
  const tabs = bar.querySelectorAll('button');
  const positions = [0,0];
  tabs.forEach((tab, index) => tab.onclick = () =>
  {
    if (!sections[index].hidden) return;
    positions[1 - index] = pages.scrollTop;
    bar.classList.toggle('advanced', index === 1);
    sections.forEach((section, i) =>
    {
      section.hidden = i !== index;
      tabs[i].setAttribute('aria-pressed', String(i === index));
    });
    pages.scrollTop = positions[index];
    reveal(sections[index]);
  });
  const dirty = () => { panel.querySelector('small')!.textContent = '尚未保存'; };
  const list = panel.querySelector<HTMLElement>('#mirror-list')!;
  function updatePaths()
  {
    for (const row of list.querySelectorAll('.mirror-item'))
    {
      const checked = row.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked;
      row.querySelector('output')!.textContent = checked && get('useProxy').checked ? '代理' : '直连';
    }
  }
  panel.oninput = () => { dirty(); updatePaths(); };
  function addRow(url: string, proxy: boolean)
  {
    const row = document.createElement('div');
    row.className = 'mirror-item';
    row.innerHTML = `<input type="text" data-field="url" aria-label="镜像源地址" placeholder="https://">
      <div class="actions"><label><input type="checkbox" data-field="useProxy">使用代理</label><output></output>
      <button class="move-up" title="上移" aria-label="上移">↑</button>
      <button class="move-down" title="下移" aria-label="下移">↓</button>
      <button class="remove-mirror" title="移除" aria-label="移除">×</button></div>`;
    const field = row.querySelector('input')!;
    field.value = url;
    field.title = url;
    field.oninput = () => { field.title = field.value; };
    row.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked = proxy;
    const buttons = row.querySelectorAll('button');
    buttons.forEach((button,i) => button.onclick = () =>
    {
      const remove = i === 2;
      const adjacent = i === 0 ? row.previousElementSibling : row.nextElementSibling;
      if (remove ? list.childElementCount <= 1 : !adjacent)
      {
        animate(row, [0,-4,3,-2,0].map(x => ({ translate: x + 'px 0' })), 230);
        return;
      }
      // 先调整真实节点次序，再按原位置补间，保留未保存的输入。
      const affected = remove ? Array.from(list.children).slice(Array.from(list.children).indexOf(row) + 1) : [row, adjacent!];
      const tops = affected.map(node => node.getBoundingClientRect().top);
      if (remove) row.remove();
      else if (i === 0) adjacent!.before(row);
      else adjacent!.after(row);
      affected.forEach(node => node.getAnimations?.().forEach(effect => effect.cancel()));
      const deltas = affected.map((node,j) => tops[j] - node.getBoundingClientRect().top);
      affected.forEach((node,j) => animate(node, [{translate:'0 ' + deltas[j] + 'px'}, {translate:'0 0'}]));
      dirty();
    });
    spotlight(row);
    list.append(row);
    return field;
  }
  config.mirrorUrls.forEach(item => addRow(item.url,item.useProxy));
  updatePaths();
  button('add-mirror').onclick = () =>
  {
    const field = addRow('', false);
    updatePaths();
    field.focus();
    animate(field.parentElement!, [{opacity:0,translate:'0 -8px'}, {opacity:1,translate:'0 0'}]);
    dirty();
  };
  let saved = false;
  const close = modal(panel, trigger, () => { if (saved) notice('配置已保存，下次请求生效', 'success'); });
  panel.querySelector('header button')!.addEventListener('click', close);
  button('cancel-btn').onclick = close;
  function save(next: Config)
  {
    if (!saveConfig(next)) { panel.querySelector('small')!.textContent = '保存失败，请检查站点存储'; return; }
    Object.assign(config, next);
    saved = true;
    close();
  }
  button('reset-btn').onclick = () => confirmAction('恢复默认配置', '将重置所有镜像地址与高级配置，此操作无法撤销。',
    '确认重置', button('reset-btn'), '#ce3d52', () => save({ ...defaults, mirrorUrls: defaults.mirrorUrls.map(item => ({ ...item })) }));
  button('save-btn').onclick = () =>
  {
    const mirrorUrls = Array.from(list.children).map(row => ({
      url: row.querySelector('input')!.value.trim(),
      useProxy: row.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked,
    }));
    const requestTimeout = get('timeout').valueAsNumber;
    const proxyUrl = get('proxyUrl').value.trim() || defaults.proxyUrl;
    const warn = (text: string) => { panel.querySelector('small')!.textContent = text; };
    if (!mirrorUrls.length || mirrorUrls.some(item => !isWebURL(item.url))) return warn('请检查镜像地址');
    if (!isWebURL(proxyUrl)) return warn('请检查代理地址');
    if (!Number.isInteger(requestTimeout) || requestTimeout < 100 || requestTimeout > 120000) return warn('超时范围 100～120000');
    save({ ...config, mirrorUrls, requestTimeout, currentMirrorIndex:0, lastSuccessAt:0,
      strategy:get('ordered').checked ? 'ordered' : 'fastest', fallback:get('fallback').checked,
      debug: get('debug').checked, disableCache: get('disableCache').checked,
      useProxy: get('useProxy').checked, proxyUrl });
  };
}
