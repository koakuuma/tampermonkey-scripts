interface Still
{
  original: string;
  animated?: boolean;
}

// 缓存仅属于本次查看。新选中的图片总是第一位，等距时先加载序号小的。
export function createPhotoQueue(items: Still[], ready: (index: number, url: string) => void)
{
  const loaded = new Map<number, HTMLImageElement>();
  const failed = new Set<number>();
  let queue: number[] = [];
  let active: { index: number; image: HTMLImageElement } | undefined;
  let current = -1;

  function cancel()
  {
    if (!active) return;
    const { image } = active;
    active = undefined;
    image.onload = image.onerror = null;
    image.removeAttribute('src');
  }

  function pump()
  {
    if (active || !queue.length) return;
    const index = queue.shift()!;
    const image = new Image();
    active = { index, image };
    image.decoding = 'async';
    image.fetchPriority = index === current ? 'high' : 'low';
    image.onload = image.onerror = () =>
    {
      if (active?.image !== image) return;
      image.onload = image.onerror = null;
      active = undefined;
      if (image.naturalWidth)
      {
        loaded.set(index, image);
        ready(index, image.src);
      }
      else failed.add(index);
      pump();
    };
    image.src = items[index].original;
  }

  function select(index: number, distance = Infinity)
  {
    current = index;
    // 之前后台下载失败的原图，主动翻到它时再尝试一次。
    failed.delete(index);
    queue = items.map((_, i) => i)
      .filter(i => Math.abs(i - index) <= distance && !items[i].animated && !loaded.has(i) && !failed.has(i))
      .sort((a, b) => Math.abs(a - index) - Math.abs(b - index) || a - b);
    if (active && active.index === queue[0])
    {
      queue.shift();
      active.image.fetchPriority = active.index === index ? 'high' : 'low';
    }
    else cancel();
    pump();
  }

  function stop()
  {
    cancel();
    queue = [];
    loaded.clear();
    failed.clear();
  }

  return { select, stop, get: (index: number) => loaded.get(index)?.src };
}
