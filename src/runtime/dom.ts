export function ready(start: () => void)
{
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}

/** 在同一帧合并宿主页面的多次重绘。由站点自己保证挂载幂等、指定观察范围。 */
export function observeLayout(root: Node, refresh: () => void, options: MutationObserverInit = { childList: true, subtree: true })
{
  let frame = 0;
  const observer = new MutationObserver(() =>
  {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; refresh(); });
  });
  observer.observe(root, options);
  refresh();
  return () =>
  {
    observer.disconnect();
    if (frame) cancelAnimationFrame(frame);
  };
}

/** 包含新增节点自身。一次只在新增的子树中查找。 */
export function visitMatches(node: Node, selector: string, visit: (element: Element) => void)
{
  if (!(node instanceof Element)) return;
  if (node.matches(selector)) visit(node);
  for (const element of node.querySelectorAll(selector)) visit(element);
}
