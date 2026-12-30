import { sheet } from './base';
import { controls } from './controls';
import { panelMotion } from './motion';

/** 由调用者决定何时开始、结束动画。图库和表单共用模态层的键盘与焦点管理。 */
export function presentDialog(dialog: HTMLDialogElement, dismiss: () => void, transparent = false)
{
  if (typeof dialog.showModal === 'function')
  {
    document.body.append(dialog);
    dialog.showModal();
    return () =>
    {
      if (dialog.open) dialog.close();
      dialog.remove();
    };
  }

  const previous = document.activeElement;
  const backdrop = document.createElement('div');
  backdrop.setAttribute('data-tm-backdrop','');
  backdrop.style.cssText = 'position:fixed;top:0;bottom:0;left:0;right:0;z-index:2147483646;display:flex;overflow:auto';
  if (!transparent) backdrop.style.background = '#11132570';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.open = true;
  dialog.setAttribute('open', '');
  dialog.style.display = 'block';
  backdrop.append(dialog);
  document.body.append(backdrop);
  backdrop.onclick = event => { if (event.target === backdrop) dismiss(); };
  const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(
    'button:enabled,input:enabled,select:enabled,textarea:enabled,a[href],[tabindex="0"]',
  )).filter(el => el.getClientRects().length);
  function onKey(event: KeyboardEvent)
  {
    if (event.key !== 'Escape' && event.key !== 'Tab') return;
    const layers = document.querySelectorAll('[data-tm-backdrop]');
    if (layers[layers.length - 1] !== backdrop) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === 'Escape') return dismiss();
    const items = focusable();
    const current = items.indexOf(document.activeElement as HTMLElement);
    const step = event.shiftKey ? -1 : 1;
    const next = current < 0 ? (event.shiftKey ? items.length - 1 : 0) : (current + step + items.length) % items.length;
    items[next]?.focus({preventScroll:true});
  }
  document.addEventListener('keydown', onKey, true);
  focusable()[0]?.focus({ preventScroll:true });
  return () =>
  {
    document.removeEventListener('keydown', onKey, true);
    dialog.open = false;
    dialog.removeAttribute('open');
    dialog.remove();
    backdrop.remove();
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll:true });
  };
}

export function modal(dialog: HTMLDialogElement, trigger: Element | null, onClosed?: () => void)
{
  let closing = false;
  const release = presentDialog(dialog, close);
  panelMotion(dialog, trigger);
  function close()
  {
    if (closing) return;
    closing = true;
    dialog.inert = true;
    panelMotion(dialog, trigger, true, () =>
    {
      release();
      onClosed?.();
    });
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
