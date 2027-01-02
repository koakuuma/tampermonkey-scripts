import { onStorageChange, readValue, writeValue } from '../../runtime/config';

// 只同步明确选择的偏好。音量、手势和每条推文的暂停状态属于当前标签页。
const keys = {
  autoplay: 'x-media.autoplay',
  autosound: 'x-media.auto-sound',
  sidebar: 'x-media.hide-sidebar',
  preload: 'x-media.preload',
};
const switches = ['autoplay', 'autosound', 'sidebar'] as const;
type Key = keyof typeof keys;
const changes = new EventTarget();
type Range = 'all' | 'adjacent' | 'current';

function parseRange(value: string | null): Range
{
  return value === 'current' || value === 'adjacent' ? value : 'all';
}

function readSwitch(key: typeof switches[number]): 'on' | 'off'
{
  const value = readValue(keys[key]);
  if (value === 'on' || value === 'off') return value;
  // 首次使用、存储被禁用或配置损坏时，首页都保持静音。
  return key === 'autosound' ? 'off' : 'on';
}

const state = {
  autoplay: readSwitch('autoplay'),
  autosound: readSwitch('autosound'),
  sidebar: readSwitch('sidebar'),
  preload: parseRange(readValue(keys.preload)),
};

function update<K extends Key>(key: K, value: typeof state[K], persist = false)
{
  if (state[key] === value) return;
  state[key] = value;
  if (persist) writeValue(keys[key], value);
  changes.dispatchEvent(new Event(key));
}

onStorageChange(changed =>
{
  for (const key of switches)
    if (changed === null || changed === keys[key]) update(key, readSwitch(key));
  if (changed === null || changed === keys.preload) update('preload', parseRange(readValue(keys.preload)));
});

export const autoplayEnabled = () => state.autoplay === 'on';
export const autoSoundEnabled = () => state.autosound === 'on';
export const hideSidebar = () => state.sidebar === 'on';
export const preloadDistance = () => state.preload === 'current' ? 0 : state.preload === 'adjacent' ? 1 : Infinity;

export function onPreferenceChange(key: Key, listener: () => void, signal?: AbortSignal)
{
  changes.addEventListener(key, listener, { signal });
}

export const settingsRows = `
  <button type="button" role="switch" class="autoplay">自动开播</button>
  <button type="button" role="switch" class="autosound" aria-label="首页自动播放声音" title="只影响首页视频，双击全屏仍会开声">自动播放声音</button>
  <button type="button" role="switch" class="sidebar">隐藏侧栏推荐</button>
  <div class="preload" role="group" aria-label="图片预加载">
    <div>图片预加载</div>
    <div class="ranges">
      <button type="button" value="all" title="按距离从近到远加载本帖图片">全部</button>
      <button type="button" value="adjacent" title="只预加载相邻的前一张和后一张">相邻</button>
      <button type="button" value="current" title="仅加载当前图片">当前</button>
    </div>
  </div>`;

export function bindSettings(menu: HTMLElement, signal: AbortSignal)
{
  for (const key of switches)
  {
    const button = menu.querySelector<HTMLButtonElement>('.' + key)!;
    const sync = () => button.setAttribute('aria-checked', String(state[key] === 'on'));
    button.onclick = () => update(key, state[key] === 'on' ? 'off' : 'on', true);
    sync();
    onPreferenceChange(key, sync, signal);
  }
  const buttons = menu.querySelectorAll<HTMLButtonElement>('.ranges button');
  for (const button of buttons) button.onclick = () => update('preload', parseRange(button.value), true);
  function syncRange()
  {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.value === state.preload));
  }
  syncRange();
  onPreferenceChange('preload', syncRange, signal);
}
