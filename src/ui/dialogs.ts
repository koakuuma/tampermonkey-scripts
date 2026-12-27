import { sheet } from './base';
import { controls } from './controls';
import { panelMotion } from './motion';

/** 原生模态层负责焦点、Esc 与背景隔离，关闭动画结束后再释放焦点。 */
export function modal(dialog: HTMLDialogElement, trigger: Element | null)
{
  document.body.append(dialog);
  dialog.showModal();
  panelMotion(dialog, trigger);
  function close()
  {
    if (dialog.inert || !dialog.open) return;
    dialog.inert = true;
    panelMotion(dialog, trigger, true, () => { dialog.close(); dialog.remove(); });
  }
  dialog.oncancel = event => { event.preventDefault(); close(); };
  dialog.addEventListener('click', event =>
  {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
  });
  return close;
}

export function confirmAction(title: string, message: string, action: string, trigger: Element | null, accent: string, onConfirm: () => void)
{
  const dialog = document.createElement('dialog');
  dialog.className = 'tm-confirm-action';
  dialog.setAttribute('aria-label', title);
  controls(dialog, accent);
  sheet('tm-confirm-style', `
    dialog.tm-confirm-action { box-sizing:border-box; padding:24px; width:min(380px,92vw); margin:auto;
      color:var(--tm-fg);background:var(--tm-bg);border:1px solid var(--tm-line);border-radius:20px;
      box-shadow:var(--tm-shadow);font: 15px/1.6 var(--tm-font); }
    dialog.tm-confirm-action::backdrop { background:#11132570; }
    dialog.tm-confirm-action strong { font-size:19px; }
    dialog.tm-confirm-action p { color:var(--tm-muted);margin:12px 0 20px; }
    dialog.tm-confirm-action footer { display:flex;gap:10px; }
    dialog.tm-confirm-action button { border:0;border-radius:12px;height:42px;flex:1;background:var(--tm-soft);color:inherit; }
    dialog.tm-confirm-action button:last-child { background:var(--tm-accent);color:white; }
  `);
  dialog.innerHTML = '<strong></strong><p></p><footer><button type="button">取消</button><button type="button"></button></footer>';
  dialog.querySelector('strong')!.textContent = title;
  dialog.querySelector('p')!.textContent = message;
  const [cancel, confirm] = dialog.querySelectorAll('button');
  confirm.textContent = action;
  const close = modal(dialog, trigger);
  cancel.onclick = close;
  confirm.onclick = () => { onConfirm(); close(); };
}
