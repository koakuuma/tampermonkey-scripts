import { chromeStyle, surfaceStyle } from './player-style';
import { bindSettings, settingsRows } from './playback-settings';
import { sheet } from '../../ui/base';

const icons = {
  play: '<path d="M5 4.7q0-2.8 2.5-1.4l13 7.3q2.5 1.4 0 2.8l-13 7.3Q5 22.1 5 19.3Z"/>',
  pause: '<rect x="5" y="3.5" width="4" height="17" rx="1.5"/><rect x="15" y="3.5" width="4" height="17" rx="1.5"/>',
  speaker: '<path d="M2 9h4l5-4q1-1 1 .6v12.8q0 1.6-1 .6l-5-4H2Z"/><path d="M15 8q4 4 0 8m2.8-11q7.5 7 0 14" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  muted: '<path d="M2 9h4l6 6v4l-6-4H2Zm7-3 3-2v5Z"/><path d="m4 3 16 18M16 8q2 2 1.5 5M18 5q5 4 3 11" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  expand: '<path d="M4 9V5h5m6 0h5v4M4 15v4h5m6 0h5v-4" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linejoin="round"/>',
  shrink: '<path d="M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linejoin="round"/>',
  settings: '<path fill-rule="evenodd" d="M9.7 2h4.6l.7 2.5 2.2.9 2.3-1.2 2.4 4-2.1 1.9v3.8l2.1 1.9-2.4 4-2.3-1.2-2.2.9-.7 2.5H9.7L9 19.5l-2.2-.9-2.3 1.2-2.4-4 2.1-1.9v-3.8L2.1 8.2l2.4-4 2.3 1.2 2.2-.9ZM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9Z"/>',
  pip: '<path d="M10 18H4q-1 0-1-1V5q0-1 1-1h16q1 0 1 1v6" stroke="currentColor" stroke-width="2" fill="none"/><rect x="12" y="13" width="11" height="8" rx="1.4"/>',
  // 右下角的电视形播放提示，三角形留空，透出当前帧。
  paused: '<path fill-rule="evenodd" d="M9.1 5 7.8 3q-.6-1 .3-1.4 1-.5 1.5.4l1.9 3h1l1.9-3q.5-.9 1.5-.4.9.4.3 1.4l-1.3 2c6.5.2 7.2.7 7.2 8.3s-.8 8.4-10.1 8.4-10.1-.8-10.1-8.4S2.6 5.2 9.1 5Zm0 5.9v4.8q0 2.4 2.1 1.3l4-2.4q2-1.3 0-2.6l-4-2.4q-2.1-1.1-2.1 1.3Z"/>',
};

function svg(name: keyof typeof icons)
{
  return `<svg aria-hidden="true" viewBox="0 0 24 24">${icons[name]}</svg>`;
}

function clock(seconds: number)
{
  if (!Number.isFinite(seconds)) return '--:--';
  const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return (seconds >= 3600 ? pad(seconds / 3600) + ':' : '') + pad(seconds / 60 % 60) + ':' + pad(seconds % 60);
}

export function togglePlay(video: HTMLVideoElement)
{
  if (!video.paused && !video.ended) video.pause();
  else video.play().catch(error =>
  {
    if (error.name !== 'AbortError') console.warn('[X 视频双击全屏] 播放失败', error);
  });
}

// 首页只在当前视频上方挂一个独立设置入口，避开原生进度条、音量、清晰度和全屏按钮。
function settingsRoot(anchor: Element)
{
  return anchor.closest<HTMLElement>('[data-testid="videoPlayer"]') ||
    anchor.closest<HTMLElement>('[data-testid="videoComponent"], [data-testid="tweetPhoto"], a[href*="/video/"], a[href*="/photo/"]');
}

export function mountFeedSettings(anchor: Element)
{
  const root = settingsRoot(anchor);
  if (!root || root instanceof HTMLVideoElement) return;
  const host = document.createElement('div');
  const lifetime = new AbortController();
  host.setAttribute('data-xfs-gear', '');
  const shadow = host.attachShadow({ mode: 'open' });
  sheet('x-video-feed-settings', `
    [data-testid="videoPlayer"], [data-testid="videoComponent"] { touch-action:manipulation; }
    [data-xfs-gear] { position:absolute; z-index:5; pointer-events:auto; }
    [data-xfs-return] > [data-xfs-gear], [data-xfs-screen] [data-xfs-gear] { display:none !important; }
    @media (hover:hover) and (pointer:fine) {
      :not(:hover) > [data-xfs-gear]:not(:focus-within) { opacity:0; pointer-events:none; }
    }
  `);
  shadow.innerHTML = `<style>${chromeStyle}
      :host { position:absolute; inset:auto 8px min(64px, calc(100% - 54px)) auto; overflow:visible; --icon:20px; --slot:32px; }
      .slot { width:32px; height:32px; }
      .slot > button { background:#0009; border-radius:50%; }
      .options { top:auto; bottom:-12px; left:auto; right:40px; transform:none; }
      .options .rows { max-height:calc(var(--height) - 78px); }
      .options::after { top:0; left:100%; height:100%; width:20px; }
      @media(any-pointer:coarse) {
        .slot { width:44px; height:44px; }
        .slot > button { --icon:23px; }
        .options { right:50px; }
      }
      :host([data-narrow]) { bottom:8px; }
      :host([data-narrow]) .options .rows { max-height:calc(var(--height) - 75px); }
      :host([data-narrow]) .options { right:0; top:auto; bottom:calc(100% + 6px); transform:none; max-width:var(--space); }
      :host([data-narrow]) .options button[role="switch"] { padding-left:10px; }
      :host([data-narrow]) .options::after { left:50%; top:100%; width:100%; height:8px; }
    </style>
    <div class="slot"><button type="button" aria-label="播放设置" aria-expanded="false">${svg('settings')}</button>
    <div class="menu options" hidden><div class="rows">${settingsRows}</div></div></div>`;
  const button = shadow.querySelector('button')!;
  const menu = shadow.querySelector<HTMLElement>('.menu')!;
  bindSettings(menu, lifetime.signal);
  function show(open: boolean)
  {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  }
  host.onpointerenter = event => { if (event.pointerType === 'mouse') show(true); };
  host.onpointerleave = event => { if (event.pointerType === 'mouse') show(false); };
  button.onclick = event => show(menu.hidden || event.pointerType === 'mouse');
  shadow.addEventListener('keydown', event => { if ((event as KeyboardEvent).key === 'Escape') show(false); });
  for (const type of ['pointerdown', 'pointerup', 'click', 'dblclick', 'mousedown', 'mouseup'])
  {
    shadow.addEventListener(type, event =>
    {
      if (type === 'click') event.preventDefault();
      event.stopPropagation();
    });
  }
  document.addEventListener('pointerdown', event => { if (event.target !== host) show(false); },
    { capture: true, signal: lifetime.signal });
  // 双列小视频的右侧容不下横向菜单，改为在齿轮上方展开。
  const size = new ResizeObserver(([entry]) =>
  {
    host.toggleAttribute('data-narrow', entry.contentRect.width < 250);
    host.style.setProperty('--height', Math.max(128, entry.contentRect.height) + 'px');
    host.style.setProperty('--space', Math.max(0, entry.contentRect.width - 16) + 'px');
  });
  root.append(host);
  size.observe(root);
  return {
    attached: () => host.isConnected && host.parentElement === root && settingsRoot(anchor) === root,
    dispose() { size.disconnect(); lifetime.abort(); host.remove(); },
  };
}

interface Controls {
  root: HTMLElement;
  video: HTMLVideoElement;
  inline: boolean;
  toggle: () => void;
  dismiss: () => void;
  play?: () => void;
  changeSound?: () => void;
}

// 所有交互都操作原来的 video。退出全屏时可在原位短暂沿用紧凑控制栏，移出后交还给 X。
export function mountControls({ root, video, inline, toggle, dismiss, changeSound, play = () => togglePlay(video) }: Controls)
{
  const lifetime = new AbortController();
  const { signal } = lifetime;
  const host = document.createElement('div');
  host.setAttribute('data-xfs-ui', '');
  host.toggleAttribute('data-inline', inline);
  const shadow = host.attachShadow({ mode: 'open' });
  const path: HTMLElement[] = [];
  sheet('x-video-surface-style', surfaceStyle);
  for (let node = video.parentElement; node && node !== root; node = node.parentElement)
  {
    node.setAttribute('data-xfs-path', '');
    path.push(node);
  }
  const marker = inline ? 'data-xfs-return' : 'data-xfs-screen';
  root.setAttribute(marker, '');
  video.setAttribute('data-xfs-media', '');
  const hadControls = video.controls;
  if (hadControls) video.controls = false;
  const speedSteps = [2, 1.5, 1.25, 1, .75, .5];
  const rateLabel = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v)) + 'x';
  shadow.innerHTML = `
    <style>${chromeStyle}</style>
    <div class="picture" tabindex="-1" role="group" aria-label="视频画面"></div>
    <div class="top"><div class="title"></div></div>
    <div class="paused" hidden>${svg('paused')}</div>
    <div class="feedback" role="status" hidden></div>
    <div class="bottom">
      <div class="seek">
        <div class="track"><div class="buffer"></div><div class="played"></div></div>
        <input aria-label="播放进度" type="range" min="0" step="any" value="0">
        <div class="point" hidden></div><div class="preview" hidden></div>
      </div>
      <div class="toolbar">
        <div class="slot play"><button type="button"></button><span class="tip"></span></div>
        <div class="time"><time></time><span>/</span><time></time></div>
        <div class="fill"></div>
        <div class="slot speed"><button type="button" aria-label="播放倍速"></button>
          <div class="menu rates" hidden>${speedSteps.map(value => `<button type="button" value="${value}">${rateLabel(value)}</button>`).join('')}</div>
        </div>
        <div class="slot sound"><button type="button" aria-label="静音"></button>
          <div class="menu volume" hidden><output></output><input type="range" min="0" max="100" aria-label="音量"></div>
        </div>
        <div class="slot settings"><button type="button" aria-label="设置">${svg('settings')}</button>
          <div class="menu options" hidden><div class="rows">
            <button type="button" role="switch" class="mirror" aria-checked="false">镜像画面</button>
            <button type="button" role="switch" class="loop">单集循环</button>
            ${settingsRows}
            <button type="button" role="switch" class="captions" hidden>字幕</button>
          </div></div>
        </div>
        <div class="slot pip"><button type="button" aria-label="画中画">${svg('pip')}</button><span class="tip">画中画</span></div>
        <div class="slot screen"><button type="button">${svg(inline ? 'expand' : 'shrink')}</button><span class="tip"></span></div>
      </div>
    </div>`;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => shadow.querySelector<T>(selector)!;
  const picture = get('.picture');
  const toolbar = get('.bottom');
  const playButton = get('.play button');
  const time = get('time');
  const duration = get('time:last-child');
  const seek = get<HTMLInputElement>('.seek input');
  const played = get('.played');
  const buffer = get('.buffer');
  const preview = get('.preview');
  const point = get('.point');
  const volume = get<HTMLInputElement>('.volume input');
  const level = get('output');
  const sound = get('.sound button');
  const speed = get('.speed button');
  const feedback = get('.feedback');
  bindSettings(get('.options'), signal);
  const loop = get('.loop');
  const mirror = get('.mirror');
  const captions = get('.captions');
  const screen = get('.screen button');
  const post = root.closest('article,[data-testid="tweet"]');
  const title = post?.querySelector('[data-testid="tweetText"]')?.textContent ||
    post?.querySelector('[data-testid="User-Name"]')?.textContent || video.title;
  get('.title').textContent = title?.trim() || '';
  get('.screen .tip').textContent = (inline ? '全屏' : '退出全屏') + ' (f)';
  screen.setAttribute('aria-label', inline ? '全屏' : '退出全屏');
  screen.onclick = toggle;
  playButton.onclick = play;

  let idleTimer = 0;
  let feedbackTimer = 0;
  let activeMenu: HTMLElement | undefined;
  let hover = false;
  let dragging = false;
  function wake()
  {
    host.removeAttribute('data-idle');
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() =>
    {
      if (hover || dragging || activeMenu || shadow.activeElement?.matches('button:focus-visible,input:focus-visible')) return;
      if (inline) dismiss();
      else host.setAttribute('data-idle', '');
    }, 1000);
  }
  function showMessage(text: string)
  {
    feedback.hidden = false;
    feedback.textContent = text;
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(() => { feedback.hidden = true; }, 1100);
  }
  function showMenu(menu?: HTMLElement)
  {
    if (activeMenu)
    {
      activeMenu.hidden = true;
      activeMenu.previousElementSibling!.setAttribute('aria-expanded', 'false');
    }
    activeMenu = menu;
    if (menu)
    {
      menu.hidden = false;
      menu.previousElementSibling!.setAttribute('aria-expanded', 'true');
    }
    wake();
  }

  for (const menu of shadow.querySelectorAll<HTMLElement>('.menu'))
  {
    const slot = menu.parentElement!;
    const button = slot.querySelector('button')!;
    button.setAttribute('aria-expanded', 'false');
    slot.onpointerenter = event => { if (event.pointerType === 'mouse') showMenu(menu); };
    slot.onpointerleave = event => { if (event.pointerType === 'mouse' && activeMenu === menu && !dragging) showMenu(); };
    if (button !== sound) button.onclick = event =>
      showMenu(activeMenu === menu && event.pointerType !== 'mouse' ? undefined : menu);
    slot.addEventListener('focusout', event =>
    {
      if (activeMenu === menu && !slot.contains(event.relatedTarget as Node) && !slot.matches(':hover')) showMenu();
    });
  }
  toolbar.onpointerenter = () => { hover = true; wake(); };
  toolbar.onpointerleave = () => { hover = false; wake(); };
  host.onpointermove = wake;
  host.addEventListener('focusin', wake);
  if (inline) root.addEventListener('pointerleave', dismiss, { signal });
  picture.onpointerdown = () => { showMenu(); picture.focus({ preventScroll: true }); };
  // 防止播放器外层的链接和 React 代理再次响应点击。只把画面手势交给文档捕获监听。
  shadow.addEventListener('click', event =>
  {
    // 图文混排里最外层可能就是 <a>。阻止冒泡仍然会触发链接的默认跳转。
    event.preventDefault();
    event.stopPropagation();
  });
  for (const type of ['dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'contextmenu'])
  {
    shadow.addEventListener(type, event => event.stopPropagation());
  }

  function syncPlay()
  {
    const paused = video.paused || video.ended;
    playButton.innerHTML = svg(paused ? 'play' : 'pause');
    playButton.setAttribute('aria-label', paused ? '播放' : '暂停');
    get('.play .tip').textContent = (paused ? '播放' : '暂停') + ' (空格)';
    get('.paused').hidden = !paused;
  }
  function syncTime()
  {
    const length = video.duration;
    const elapsed = video.currentTime;
    const available = Number.isFinite(length) && length > 0;
    seek.disabled = !available;
    time.textContent = clock(elapsed);
    duration.textContent = length === Infinity ? '直播' : clock(length);
    if (!available) return;
    seek.max = String(length);
    if (!dragging) seek.value = String(elapsed);
    seek.setAttribute('aria-valuetext', clock(elapsed) + ' / ' + clock(length));
    played.style.transform = 'scaleX(' + Math.min(1, elapsed / length) + ')';
    const ranges = video.buffered;
    let end = 0;
    for (let i = 0; i < ranges.length; i++)
    {
      if (ranges.start(i) <= elapsed + .1 && ranges.end(i) >= elapsed) end = ranges.end(i);
    }
    buffer.style.transform = 'scaleX(' + Math.min(1, end / length) + ')';
  }
  seek.oninput = () =>
  {
    if (Number.isFinite(video.duration)) video.currentTime = seek.valueAsNumber;
    syncTime();
  };
  seek.onpointermove = event =>
  {
    if (seek.disabled) return;
    const rect = seek.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    preview.hidden = point.hidden = false;
    point.style.left = x + 'px';
    preview.style.left = Math.max(28, Math.min(rect.width - 28, x)) + 'px';
    preview.textContent = clock(video.duration * x / rect.width);
  };
  seek.onpointerleave = () => { preview.hidden = point.hidden = true; };
  for (const input of [seek, volume])
  {
    input.onpointerdown = () => { dragging = true; };
    input.onlostpointercapture = () =>
    {
      dragging = false;
      if (!hover) showMenu();
      syncTime();
      wake();
    };
  }
  function syncVolume()
  {
    const percent = video.muted ? 0 : Math.round(video.volume * 100);
    volume.value = String(percent);
    volume.style.setProperty('--level', percent + '%');
    level.textContent = String(percent);
    const label = percent ? '静音' : '取消静音';
    if (sound.getAttribute('aria-label') !== label || !sound.firstChild)
    {
      sound.setAttribute('aria-label', label);
      sound.innerHTML = svg(percent ? 'speaker' : 'muted');
    }
  }
  function setVolume(value: number, notify = true)
  {
    video.volume = Math.max(0, Math.min(1, value));
    video.muted = !video.volume;
    syncVolume();
    changeSound?.();
    if (notify) showMessage('音量 ' + level.textContent + '%');
  }
  function mute()
  {
    if (!video.volume) setVolume(.25, false);
    else { video.muted = !video.muted; changeSound?.(); }
    syncVolume();
  }
  volume.oninput = () => setVolume(volume.valueAsNumber / 100, false);
  sound.onclick = mute;
  function syncRate()
  {
    speed.textContent = video.playbackRate === 1 ? '倍速' : rateLabel(video.playbackRate);
    for (const button of shadow.querySelectorAll<HTMLButtonElement>('.rates button'))
    {
      button.setAttribute('aria-pressed', String(Number(button.value) === video.playbackRate));
    }
  }
  for (const button of shadow.querySelectorAll<HTMLButtonElement>('.rates button'))
  {
    button.onclick = () => { video.playbackRate = Number(button.value); showMenu(); };
  }

  const track = Array.from(video.textTracks).find(t => t.kind === 'subtitles' || t.kind === 'captions');
  captions.hidden = !track;
  if (track)
  {
    captions.setAttribute('aria-checked', String(track.mode === 'showing'));
    captions.onclick = () =>
    {
      track.mode = track.mode === 'showing' ? 'disabled' : 'showing';
      captions.setAttribute('aria-checked', String(track.mode === 'showing'));
    };
  }
  loop.setAttribute('aria-checked', String(video.loop));
  loop.onclick = () => { video.loop = !video.loop; loop.setAttribute('aria-checked', String(video.loop)); };
  mirror.onclick = () => mirror.setAttribute('aria-checked', String(video.classList.toggle('xfs-flipped')));
  get('.pip').hidden = !document.pictureInPictureEnabled || video.disablePictureInPicture || !video.requestPictureInPicture;
  get('.pip button').onclick = async () =>
  {
    try
    {
      if (document.pictureInPictureElement === video) await document.exitPictureInPicture();
      else await video.requestPictureInPicture();
    }
    catch { showMessage('当前视频无法使用画中画'); }
  };

  function onKey(event: KeyboardEvent)
  {
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    const origin = event.composedPath()[0];
    if (inline && !host.matches(':focus-within') && !(event.key.toLowerCase() === 'f' && host.matches(':hover'))) return;
    if (origin instanceof Element && origin.closest('input,textarea,select,[contenteditable=true]') && event.key !== 'Escape') return;
    if (origin instanceof HTMLButtonElement && (event.key === ' ' || event.key === 'Enter')) return;
    const key = event.key.toLowerCase();
    if (key === 'escape') dismiss();
    else if (key === 'f') toggle();
    else if (key === ' ') play();
    else if (key === 'm') mute();
    else if (key === 'arrowup' || key === 'arrowdown') setVolume(video.volume + (key === 'arrowup' ? .1 : -.1));
    else if (key === 'arrowleft' || key === 'arrowright')
    {
      if (!Number.isFinite(video.duration)) return;
      video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + (key === 'arrowleft' ? -5 : 5)));
      if (!inline && video.paused && video.currentTime < video.duration) play();
      wake();
    }
    else return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  if (!inline) host.addEventListener('wheel', event =>
  {
    if (event.ctrlKey || event.metaKey || !event.deltaY) return;
    event.preventDefault();
    event.stopPropagation();
    setVolume(video.volume - Math.sign(event.deltaY) * .015);
  }, { passive: false });
  for (const type of ['pause','play','ended']) video.addEventListener(type, syncPlay, { signal });
  for (const type of ['durationchange','timeupdate','progress','seeked']) video.addEventListener(type, syncTime, { signal });
  video.addEventListener('ratechange', syncRate, { signal });
  video.addEventListener('volumechange', syncVolume, { signal });
  window.addEventListener('keydown', onKey, { capture: true, signal });
  root.append(host);
  const bounds = new ResizeObserver(([entry]) =>
    host.style.setProperty('--height', entry.contentRect.height + 'px'));
  bounds.observe(root);
  // 虚拟列表可能一次移除整条帖子。只观察当前节点链上直接子项的变化，
  // 无需遍历整条时间线；网页全屏被移除时浏览器不一定派发 toggle。
  const observer = new MutationObserver(() =>
  {
    if (!host.isConnected || host.parentNode !== root || !root.contains(video) ||
        (!inline && document.fullscreenElement !== root && !(root.hasAttribute('popover') && root.matches(':popover-open')))) dismiss();
  });
  for (let node: Node | null = video.parentNode; node; node = node.parentNode)
  {
    observer.observe(node, { childList: true });
  }
  syncPlay();
  syncTime();
  syncVolume();
  syncRate();
  if (!inline) picture.focus({ preventScroll: true });
  wake();

  return () =>
  {
    observer.disconnect();
    bounds.disconnect();
    lifetime.abort();
    window.clearTimeout(idleTimer);
    window.clearTimeout(feedbackTimer);
    host.remove();
    root.removeAttribute(marker);
    for (const node of path) node.removeAttribute('data-xfs-path');
    video.removeAttribute('data-xfs-media');
    video.classList.remove('xfs-flipped');
    if (hadControls) video.controls = true;
  };
}
