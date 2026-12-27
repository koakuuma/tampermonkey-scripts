// 同一时刻只有一个查看器。仅在内存里保存最近一次打开的媒体，历史记录里不存图片或视频地址。
const KEY = '__xMediaViewer';
let serial = 0;
let entry: {
  id: string;
  url: string;
  open: () => void;
  close: () => void;
  status: 'open' | 'closing' | 'closed';
} | undefined;

export function trackMedia(open: () => void, close: () => void)
{
  const id = Date.now() + '-' + ++serial;
  const url = location.href;
  try
  {
    // 不改变地址，也保留 X 路由自己的 key 和 state。
    history.pushState({ ...history.state, [KEY]: id }, '');
    entry = { id, url, open, close, status: 'open' };
  }
  catch
  {
    // 浏览器禁用 History API 时仍可正常查看和手动关闭。
  }

  return () =>
  {
    if (entry?.id !== id || entry.status !== 'open') return;
    if (location.href !== url || history.state?.[KEY] !== id)
    {
      entry = undefined;
      return;
    }
    entry.status = 'closing';
    history.back();
  };
}

window.addEventListener('popstate', event =>
{
  if (!entry) return;
  if (location.href !== entry.url)
  {
    const previous = entry;
    entry = undefined;
    if (previous.status === 'open') previous.close();
    return;
  }

  // 只消费查看器自己的进退，避免 X 收到同地址的路由事件后重新加载时间线。
  if (event.state?.[KEY] === entry.id)
  {
    event.stopImmediatePropagation();
    if (entry.status === 'closed')
    {
      entry.status = 'open';
      entry.open();
    }
  }
  else if (entry.status !== 'closed')
  {
    event.stopImmediatePropagation();
    const shouldClose = entry.status === 'open';
    entry.status = 'closed';
    if (shouldClose) entry.close();
  }
}, true);
