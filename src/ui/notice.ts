import { motion } from './base';
import { animate } from './motion';

let current: HTMLElement | undefined;
export function notice(message: string, tone: 'info' | 'success' | 'error' = 'info')
{
  const box = document.createElement('div');
  current?.remove();
  current = box;
  box.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  box.textContent = message;
  const color = { info: '#2362bd', error: '#b92f3a', success: '#16764f' }[tone];
  box.style.cssText = `position:fixed;inset:18px auto auto 50%;transform:translateX(-50%);z-index:2147483647;
    width:max-content;max-width:calc(100vw - 40px);padding:11px 18px;border-radius:16px;color:#fff;
    background:${color};box-shadow:0 6px 24px #0002;font:500 14px/1.5 system-ui;overflow-wrap:anywhere;pointer-events:none`;
  const hosts = document.querySelectorAll('dialog[open][data-tm-ui]:not([inert])');
  (hosts[hosts.length - 1] || document.body).append(box);
  animate(box, [{ translate: '0 -12px', opacity: 0 }, { translate: '0 0', opacity: 1 }]);
  const timer = window.setTimeout(dismiss, 3200);
  function dismiss()
  {
    window.clearTimeout(timer);
    if (current === box) current = undefined;
    if (!box.isConnected) return;
    const exit = animate(box, [{ opacity: 1 }, { opacity: 0 }], motion.exit);
    if (exit) exit.onfinish = () => box.remove();
    else box.remove();
  }
  return dismiss;
}
