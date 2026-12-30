import { sheet } from '../../ui/base';
import { controls } from '../../ui/controls';
import { animate } from '../../ui/motion';
import { observeLayout, ready } from '../../runtime/dom';

ready(() =>
{
  sheet('tm-forum-heart', `
    #koishi-reacter-heart-button {
      position:relative; display:grid; place-items:center; width:40px; height:40px; padding:0;
      color:inherit; background:transparent; border:0; border-radius:50%; user-select:none;
    }
    #koishi-reacter-heart-button:hover { background:#ff6b6b17; color:#ed5965; }
    #koishi-reacter-heart-button .koishi-heart-svg { width:23px; height:23px; stroke:currentColor; stroke-width:1.8; stroke-linejoin:round; }
    #koishi-reacter-heart-button .koishi-heart-path { fill:transparent; transition:fill .16s,stroke .16s; }
    #koishi-reacter-heart-button .filled { fill:#ff6b6b; stroke:#ff6b6b; }
    #koishi-reacter-heart-button:active { background:#ff6b6b26; }
    #koishi-reacter-heart-button { touch-action:none; -webkit-touch-callout:none; }
    .tm-reaction-status {position:fixed;z-index:2147483640;left:50%;top:18px;transform:translateX(-50%);
      background:var(--tm-bg);color:var(--tm-fg);border:1px solid var(--tm-line);border-radius:16px;
      max-width:calc(100vw - 20px);padding:10px 18px;box-sizing:border-box;box-shadow:var(--tm-shadow);
      pointer-events:none;white-space:nowrap;font:14px/1.5 var(--tm-font)}
  `);
  const unread = '/search?q=in%3Aunseen%20order%3Alatest';
  const status = document.createElement('output');
  controls(status);
  status.className = 'tm-reaction-status';
  status.setAttribute('aria-live', 'polite');
  let pointer: number | undefined;
  let button: HTMLButtonElement | undefined;
  let long = false;
  let timer = 0;
  let interval = 0;
  // Discourse 滚动时会在话题路径后更新楼层号，去重和停止判断按话题本身处理。
  function currentTopic()
  {
    const path = location.pathname;
    const prefix = '/t/topic/';
    const end = path.indexOf('/', prefix.length);
    return path.startsWith(prefix) && end !== -1 ? path.slice(0, end) : path;
  }
  let topic = '';
  type PostKey = string | Element;
  const attempted = new Set<PostKey>();
  const confirmed = new Set<PostKey>();
  const pending = new Map<PostKey, number>();

  function cancel()
  {
    const old = pointer;
    pointer = undefined;
    long = false;
    clearTimeout(timer);
    clearInterval(interval);
    if (old !== undefined && button?.hasPointerCapture(old)) button.releasePointerCapture(old);
    button?.querySelector('path')?.classList.remove('filled');
    status.remove();
    attempted.clear();
    confirmed.clear();
  }

  function react()
  {
    if (!long || !button?.isConnected || document.hidden || currentTopic() !== topic) return cancel();
    if (!topic.startsWith('/t/topic/')) return;
    for (const nav of document.querySelectorAll('nav.post-controls.collapsed'))
    {
      if (!long || currentTopic() !== topic) break;
      const post = nav.closest('[data-post-id],article[id],[id^="post_"]');
      const key = post?.getAttribute('data-post-id') || post?.id || nav;
      const actions = nav.querySelector('.discourse-reactions-actions');
      if (!actions) continue;
      if (actions.classList.contains('has-reacted'))
      {
        pending.delete(key);
        if (attempted.has(key)) confirmed.add(key);
        continue;
      }
      if (attempted.has(key)) continue;
      const target = actions.querySelector<HTMLElement>(
        '.btn-toggle-reaction-like:not([disabled]):not([aria-disabled="true"]):not([title="请注册或登录以点赞此帖子"])');
      if (!target) continue;
      // 同一次手势永不重试。下一次手动长按也给未确认的操作留出响应时间。
      attempted.add(key);
      if (Date.now() - (pending.get(key) || 0) < 10000) continue;
      pending.set(key, Date.now());
      target.click();
    }
    if (!long) return;
    const message = `已确认 ${confirmed.size} · 待确认 ${attempted.size - confirmed.size} · 松开停止`;
    if (status.textContent !== message) status.textContent = message;
    if (!status.isConnected) document.body.append(status);
  }

  function mount()
  {
    if (button?.isConnected) return;
    cancel();
    const headerButtons = document.querySelector('.icons.d-header-icons');
    if (!headerButtons || document.getElementById('koishi-reacter-heart-button')) return;
    const buttonContainer = document.createElement('li');
    buttonContainer.innerHTML = `
            <div class="koishi-heart-button-container">
                <button class="btn no-text btn-icon icon btn-flat koishi-heart-button"
                        id="koishi-reacter-heart-button"
                        title="单击查看未读帖子，长按为当前话题点赞，松开停止"
                        aria-label="单击查看未读帖子，长按为当前话题点赞"
                        type="button">
                    <svg class="koishi-heart-svg" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path class="koishi-heart-path" fill-rule="evenodd" clip-rule="evenodd" d="M12 6.00019C10.2006 3.90317 7.19377 3.2551 4.93923 5.17534C2.68468 7.09558 2.36727 10.3061 4.13778 12.5772C5.60984 14.4654 10.0648 18.4479 11.5249 19.7369C11.6882 19.8811 11.7699 19.9532 11.8652 19.9815C11.9483 20.0062 12.0393 20.0062 12.1225 19.9815C12.2178 19.9532 12.2994 19.8811 12.4628 19.7369C13.9229 18.4479 18.3778 14.4654 19.8499 12.5772C21.6204 10.3061 21.3417 7.07538 19.0484 5.17534C16.7551 3.2753 13.7994 3.90317 12 6.00019Z"/>
                    </svg>
                </button>
            </div>
        `;
    headerButtons.prepend(buttonContainer);
    const heart = buttonContainer.querySelector('button')!;
    button = heart;
    controls(heart, '#ff6b6b');
    const inside = (event: PointerEvent) =>
    {
      const { left, right, top, bottom } = heart.getBoundingClientRect();
      return event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom;
    };
    heart.onpointerdown = event =>
    {
      if (!event.isPrimary || event.button !== 0 || pointer !== undefined) return;
      event.preventDefault();
      if (topic !== currentTopic()) pending.clear();
      for (const [key, started] of pending) if (Date.now() - started >= 10000) pending.delete(key);
      topic = currentTopic();
      pointer = event.pointerId;
      if (heart.hasPointerCapture(pointer) === false && event.isTrusted) heart.setPointerCapture(pointer);
      timer = window.setTimeout(() =>
      {
        if (topic !== currentTopic() || document.hidden || !heart.isConnected) return cancel();
        long = true;
        heart.querySelector('path')?.classList.add('filled');
        animate(heart.querySelector('svg')!, [{ scale: '1' }, { scale: '1.2' }, { scale: '1' }], 290);
        react();
        if (long) interval = window.setInterval(react, 300);
      }, 500);
    };
    heart.onpointermove = event => { if (event.pointerId === pointer && !inside(event)) cancel(); };
    heart.onpointerup = event =>
    {
      if (event.pointerId !== pointer) return;
      const short = !long && inside(event) && topic === location.pathname && !document.hidden;
      cancel();
      if (short) location.assign(unread);
    };
    heart.onpointercancel = heart.onpointerleave = heart.onlostpointercapture = event =>
    {
      if (event.pointerId === pointer) cancel();
    };
    heart.oncontextmenu = event => event.preventDefault();
    heart.onclick = event =>
    {
      event.preventDefault();
      if (event.detail === 0 && pointer === undefined) location.assign(unread);
    };
  }

  const disconnect = observeLayout(document.body, mount);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  window.addEventListener('blur', cancel);
  window.addEventListener('popstate', cancel);
  window.addEventListener('pagehide', event => { cancel(); if (!event.persisted) disconnect(); });
});
