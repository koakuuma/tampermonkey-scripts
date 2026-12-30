type Direction = 'pan' | 'page' | 'dismiss';

interface GalleryActions
{
  ready: () => boolean;
  start: () => { scale: number; x: number; y: number };
  pan: (scale: number, x: number, y: number) => void;
  swipe: (x: number) => void;
  pull: (x: number, y: number) => void;
  release: (direction: Direction, commit: boolean) => void;
  zoom: () => void;
}

interface Point { x: number; y: number }

function pinchPosition(a: Point, b: Point)
{
  return {
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
    distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
  };
}

// 鼠标、触笔和触屏共用一套方向锁。只锁图片查看器内部的手势，不接管时间线滚动。
export function galleryGestures(dialog: HTMLDialogElement, actions: GalleryActions)
{
  const points = new Map<number, Point>();
  let start: Point, previous: Point;
  let base: ReturnType<GalleryActions['start']>;
  let pinch: ReturnType<typeof pinchPosition> | undefined;
  let direction: Direction | undefined;
  let lastTap: { x: number; y: number; time: number } | undefined;
  let width = 0, height = 0, previousTime = 0;
  let speedX = 0, speedY = 0;
  let moved = false;
  let frame = 0;
  let touchZoomTime = -Infinity;

  function reset()
  {
    cancelAnimationFrame(frame);
    frame = 0;
    direction = undefined;
    pinch = undefined;
    points.clear();
  }

  function draw()
  {
    frame = 0;
    const [a, b] = points.values();
    if (!a || !direction) return;
    if (pinch && b)
    {
      const now = pinchPosition(a, b);
      const scale = Math.max(1, Math.min(8, base.scale * now.distance / pinch.distance));
      const ratio = scale / base.scale;
      actions.pan(scale,
        now.x - width / 2 - (pinch.x - width / 2 - base.x) * ratio,
        now.y - height / 2 - (pinch.y - height / 2 - base.y) * ratio);
      return;
    }
    const dx = a.x - start.x, dy = a.y - start.y;
    if (direction === 'page') actions.swipe(dx);
    else if (direction === 'dismiss') actions.pull(dx, dy);
    else actions.pan(base.scale, base.x + dx, base.y + dy);
  }

  dialog.onpointerdown = event =>
  {
    if (!points.size) moved = false;
    const target = event.target;
    if (event.button !== 0 || !(target instanceof HTMLElement) || target.closest('button,output') ||
        points.size >= 2 || !actions.ready()) return;
    const point = { x: event.clientX, y: event.clientY };
    target.setPointerCapture(event.pointerId);
    points.set(event.pointerId, point);
    if (points.size === 1)
    {
      width = dialog.clientWidth;
      height = dialog.clientHeight;
      start = previous = point;
      previousTime = event.timeStamp;
      speedX = speedY = 0;
      return;
    }
    if (direction) actions.release(direction, false);
    moved = true;
    lastTap = undefined;
    direction = 'pan';
    base = actions.start();
    const [a, b] = points.values();
    pinch = pinchPosition(a, b);
  };

  dialog.onpointermove = event =>
  {
    if (!points.has(event.pointerId)) return;
    const point = { x: event.clientX, y: event.clientY };
    points.set(event.pointerId, point);
    if (!direction)
    {
      const dx = Math.abs(point.x - start.x), dy = Math.abs(point.y - start.y);
      if (Math.hypot(dx, dy) < (event.pointerType === 'mouse' ? 4 : 9)) return;
      moved = true;
      lastTap = undefined;
      base = actions.start();
      direction = base.scale > 1 ? 'pan' : dx > dy * 1.25 ? 'page' : 'dismiss';
    }
    const elapsed = Math.max(8, event.timeStamp - previousTime);
    speedX = (point.x - previous.x) / elapsed;
    speedY = (point.y - previous.y) / elapsed;
    previous = point;
    previousTime = event.timeStamp;
    if (!frame) frame = requestAnimationFrame(draw);
  };

  function finish(event: PointerEvent)
  {
    const point = points.get(event.pointerId);
    if (!point) return;
    const cancelled = event.type !== 'pointerup';
    cancelAnimationFrame(frame);
    frame = 0;
    if (direction && !cancelled) draw();
    points.delete(event.pointerId);
    if (pinch && points.size && !cancelled)
    {
      // 抬起一指后，剩下的手指只平移，不会突然翻页或关闭。
      pinch = undefined;
      start = points.values().next().value!;
      base = actions.start();
      return;
    }
    const mode = direction;
    reset();
    if (mode)
    {
      const dx = point.x - start.x, dy = point.y - start.y;
      const recent = event.timeStamp - previousTime < 100;
      const flick = (distance: number, velocity: number) =>
        recent && Math.abs(distance) > 32 && velocity * Math.sign(distance) > .55;
      const page = Math.abs(dx) >= Math.min(width * .22, 160) || flick(dx, speedX);
      const edge = (dy < 0 ? point.y : height - point.y) < height * .1 ||
        (Math.abs(dx) > 42 && (dx < 0 ? point.x : width - point.x) < 24);
      const dismiss = Math.hypot(dx, dy) >= Math.min(height * .28, 260) ||
        (edge && Math.abs(dy) > 48) || (Math.abs(dy) > Math.min(height * .15, 130) && flick(dy, speedY));
      actions.release(mode, !cancelled && (mode === 'page' ? page : mode === 'dismiss' && dismiss));
    }
    else if (!cancelled && event.pointerType === 'touch' && event.target !== dialog)
    {
      if (lastTap && event.timeStamp - lastTap.time < 330 && Math.hypot(point.x - lastTap.x, point.y - lastTap.y) < 32)
      {
        lastTap = undefined;
        touchZoomTime = event.timeStamp;
        actions.zoom();
      }
      else lastTap = { ...point, time: event.timeStamp };
    }
  }

  // 部分触屏浏览器会把一次快速拖动当作页面惯性滚动，吞掉回到时间线后的首次点按。
  // 只在对话框接管手势时阻止这一默认行为，普通点按仍由浏览器派发 click。
  dialog.addEventListener('touchmove', event =>
  {
    if (points.size && event.cancelable) event.preventDefault();
  }, { passive: false });
  dialog.onpointerup = dialog.onpointercancel = dialog.onlostpointercapture = finish;
  dialog.ondblclick = event =>
  {
    event.stopPropagation();
    if (moved || event.target === dialog || !(event.target instanceof Element) || !event.target.matches('img,video') ||
        event.button !== 0 || !actions.ready() || event.timeStamp - touchZoomTime < 400) return;
    event.preventDefault();
    actions.zoom();
  };
  return {
    moved: () => moved,
    cancel: () =>
    {
      const mode = direction;
      reset();
      lastTap = undefined;
      if (mode) actions.release(mode, false);
    },
  };
}
