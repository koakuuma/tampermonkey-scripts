import { canAnimate, sheet } from '../../ui/base';
import { controls } from '../../ui/controls';
import { counter } from '../../ui/counter';
import { copyText, errorText } from '../../runtime/export';
import { notice } from '../../ui/notice';
import { type Config, proxied } from './config';
import type { Snapshot } from './registry';

export function addBackToTopButton()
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


}

export function initLayout()
{
  sheet('tm-market-layout', `
    .market-package .avatars {display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;width:52px;margin-left:auto}
    .market-package .avatars .avatar {margin-left:0 !important}
    .market-package .footer,.market-package {overflow:visible !important}
    .market-package {position:relative}
    @media (hover:hover) and (prefers-reduced-motion:no-preference) {
      .market-package {transition:transform .2s ease,box-shadow .2s ease}
      .market-package:hover {z-index:10;transform:translateY(-2px);box-shadow:var(--k-shadow-3)}
    }
    .el-popper[role="tooltip"] {z-index:10000!important}
    .market-config-button,.mirror-info {font:inherit;color:inherit;background:none;border:0;cursor:pointer}
    .market-config-button {display:block;width:100%;padding:0}
    .market-config-button:hover {opacity:.8}
    .mirror-info {margin-top:8px;color:var(--vp-c-text-2);text-align:center;width:100%;overflow-wrap:anywhere;font-size:.9em}
    .market-failure-controls {display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:1rem}
    .market-failure-controls button {padding:8px 14px;border:1px solid var(--vp-c-divider);border-radius:10px}
  `);
  addBackToTopButton();
}

export function showMirror(info: Element, config: Config, actual?: Snapshot)
{
  const selected = config.mirrorUrls[config.currentMirrorIndex];
  const url = actual?.url || selected.url;
  const proxy = actual?.proxy ?? proxied(config, selected);
  const when = actual?.time || config.lastSuccessAt;
  const time = when ? ' · ' + new Date(when).toLocaleString() : '';
  const status = actual ? (actual.cached ? '离线索引' : actual.elapsed + ' ms') : when ? '上次成功' : '候选';
  const label = `${url} · ${proxy ? '代理' : '直连'} · ${status}${time}`;
  let button = info.parentElement?.querySelector<HTMLButtonElement>('.mirror-info');
  if (!button)
  {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'mirror-info';
    button.title = '复制镜像地址';
    button.append(document.createElement('code'));
    info.after(button);
  }
  const code = button.querySelector('code')!;
  if (code.textContent === label) return;
  code.textContent = label;
  button.onclick = async () =>
  {
    try { await copyText(url); notice('已复制镜像地址', 'success'); }
    catch (error) { notice(errorText(error), 'error'); }
  };
}

export function timestampView()
{
  let tick = 0;
  let original: HTMLElement | undefined;
  let last = '';
  let container: HTMLElement | undefined;
  return (info: Element | null) =>
  {
    const stamp = info?.querySelector<HTMLElement>('.timestamp');
    const raw = stamp?.textContent?.match(/[（(]([^）)]+)[）)]/)?.[1];
    if (container?.isConnected && original === stamp && last === raw && stamp?.hidden) return;
    if (original) original.hidden = false;
    original = undefined;
    clearInterval(tick);
    container?.remove();
    if (!stamp || !raw || !info) return;
    const time = Date.parse(raw.replace(/\//g, '-'));
    if (!Number.isFinite(time)) return;
    last = raw;
    original = stamp;
    stamp.hidden = true;
    const node = document.createElement('div');
    container = node;
    node.className = 'time-info-container';
    node.style.cssText = 'text-align:center;margin-top:8px;color:var(--vp-c-text-2);font-size:.9em';
    const values = [counter('',2), counter('',2), counter('',2)];
    for (const value of values) value.el.format = { minimumIntegerDigits:2, useGrouping:false };
    node.append('最后更新时间 ' + raw, document.createElement('br'), '距离上次更新 ',
      values[0].el, ' 小时 ', values[1].el, ' 分钟 ', values[2].el, ' 秒');
    info.after(node);
    const update = () =>
    {
      if (!node.isConnected) { clearInterval(tick); return; }
      if (document.hidden) return;
      const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
      values[0].set(Math.floor(seconds / 3600));
      values[1].set(Math.floor(seconds / 60) % 60);
      values[2].set(seconds % 60);
    };
    update();
    tick = window.setInterval(update, 1000);
  };
}
