/*! MIT License

Number Flow, Copyright (c) 2024 Maxwell Barvian
esm-env, Copyright 2022 Benjamin McCann

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
import 'number-flow';

import { canAnimate, motion } from './base';

// 保留单位和标签，只更新数值。每个脚本的构建产物都带有上述许可。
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
