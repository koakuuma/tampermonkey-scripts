import { motion, canAnimate } from './base';

const playing = new WeakMap<Element, Animation>();
export function animate(el: Element, frames: Keyframe[], duration = motion.change, easing = motion.ease)
{
  playing.get(el)?.cancel();
  if (!canAnimate() || !el.animate) return;
  const effect = el.animate(frames, { duration, easing });
  playing.set(el, effect);
  return effect;
}

export function reveal(el: HTMLElement)
{
  const maskImage = 'linear-gradient(to bottom right,black 32%,transparent 68%)';
  animate(el, [
    { maskImage, maskSize: '320% 320%', maskPosition: '100% 100%' },
    { maskImage, maskSize: '320% 320%', maskPosition: '0% 0%' },
  ], motion.page, 'cubic-bezier(.22,.55,.28,1)');
}

// 用独立的 translate / scale 属性保留定位用的 transform。
export function panelMotion(panel: HTMLElement, trigger: Element | null, exiting = false, done?: () => void)
{
  const rect = panel.getBoundingClientRect();
  const from = trigger?.getBoundingClientRect();
  const delta = from?.width
    ? `${from.left + from.width / 2 - rect.left - rect.width / 2}px ${from.top + from.height / 2 - rect.top - rect.height / 2}px`
    : '0 12px';
  const small = { translate: delta, scale: from?.width ? '.18' : '.96', opacity: 0 };
  const large = { translate: '0 0', scale: '1', opacity: 1 };
  const style = getComputedStyle(panel);
  const current = { translate: style.translate, scale: style.scale, opacity: style.opacity };
  const effect = animate(panel, exiting ? [current, small] : [small, large], exiting ? motion.exit : motion.enter);
  if (!effect) done?.();
  else if (done) effect.onfinish = done;
}
