// Number Flow 和 esm-env 的 MIT 许可由 scripts/licenses.js 随生产文件生成。
import 'number-flow';

import { canAnimate, motion } from './base';

// 保留单位和标签，只更新数值。
export function counter(unit = '', digits = 1)
{
  const el = document.createElement('number-flow');
  el.transformTiming = { duration: motion.count, easing: motion.ease };
  el.opacityTiming = { duration: 200, easing: motion.ease };
  el.numberSuffix = unit;
  el.style.cssText = `display:inline-block;min-width:${digits}ch;text-align:right;font-variant-numeric:tabular-nums;vertical-align:middle`;
  let last: number | undefined;
  function set(value: number, animated = true)
  {
    if (last === value) return;
    last = value;
    el.title = String(value) + unit;
    // 某些用户脚本隔离环境不允许注册自定义元素，仍要显示数值。
    if (typeof el.update !== 'function')
    {
      el.textContent = el.title;
      return;
    }
    el.animated = animated && el.value != null && canAnimate();
    el.update(value);
  }
  return { el, set };
}
