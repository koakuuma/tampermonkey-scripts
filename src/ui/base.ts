// 各用户脚本独立构建。选择器只覆盖显式标记的控件，不改写宿主页面的通用样式。
export const motion = {
  ease: 'cubic-bezier(.2,.8,.25,1)', spring: 'cubic-bezier(.2,1.38,.36,1)',
  press: 115, hover: 180, change: 260, enter: 380, exit: 180, page: 430, count: 480,
};
export function canAnimate()
{
  return !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function sheet(id: string, css: string)
{
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  (document.head || document.documentElement).append(style);
}
