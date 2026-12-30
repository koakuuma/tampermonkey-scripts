// 只给当前视频到播放器之间的节点做标记，不移动由 X 管理的媒体节点。
export const surfaceStyle = `
  [data-xfs-screen], [data-xfs-screen] [data-xfs-path], [data-xfs-screen] video[data-xfs-media] {
    position:absolute !important; inset:0 !important; width:100% !important; height:100% !important;
    min-width:0 !important; min-height:0 !important; max-width:none !important; max-height:none !important;
    padding:0 !important; margin:0 !important; border:0 !important; border-radius:0 !important;
    transform:none !important; aspect-ratio:auto !important; overflow:hidden !important;
    display:block !important; opacity:1 !important; visibility:visible !important;
  }
  [data-xfs-screen] {
    position:fixed !important; background:#000 !important; color-scheme:dark; pointer-events:auto !important;
    overscroll-behavior:contain; user-select:none; outline:none !important;
  }
  [data-xfs-screen]::backdrop { background:#000; }
  [data-xfs-screen] video[data-xfs-media] { object-fit:contain !important; object-position:center !important; }
  video[data-xfs-media]::-webkit-media-controls { display:none !important; }
  video[data-xfs-media].xfs-flipped { transform:scaleX(-1) !important; }
  :is([data-xfs-return],[data-xfs-screen],[data-xfs-path]) > :not([data-xfs-path],[data-xfs-media],[data-xfs-ui]) {
    visibility:hidden !important; pointer-events:none !important;
  }
`;

// Shadow DOM 内的按钮不继承站点或图片查看器的样式。全屏下进度条中心距底部 76px。
export const chromeStyle = `
  :host {
    all:initial; position:absolute; inset:0; z-index:2147483647; display:block; overflow:hidden;
    pointer-events:auto; user-select:none; color:white; direction:ltr; touch-action:manipulation;
    font:14px/1 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Helvetica,Arial,"PingFang SC","Microsoft YaHei",sans-serif;
    --blue:#00aeec; --slot:54px; --icon:28px; --text:16px; --baseline:37px; --seek:76px;
  }
  * { box-sizing:border-box; }
  [hidden] { display:none !important; }
  button,input { margin:0; border:none; padding:0; background:none; color:inherit; font:inherit; cursor:pointer; }
  button { display:grid; place-items:center; }
  button:focus-visible, input:focus-visible { outline:2px solid var(--blue); outline-offset:2px; }
  svg { display:block; width:var(--icon); height:var(--icon); fill:currentColor; pointer-events:none; }
  .picture { position:absolute; inset:0; outline:none; }
  .top,.bottom { position:absolute; inset-inline:0; transition:opacity .2s ease-in; pointer-events:none; }
  .top { top:0; padding:22px 24px; height:100px; background:linear-gradient(#0009,transparent); }
  .title { font-size:20px; line-height:28px; font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-shadow:0 1px 2px #0007; }
  .bottom { bottom:0; height:100px; background:linear-gradient(transparent,rgba(0,0,0,.18) 40%,rgba(0,0,0,.72)); }
  .paused { position:absolute; right:34px; bottom:calc(var(--seek) + 31px); opacity:.8; pointer-events:none; filter:drop-shadow(0 1px 3px #0005); }
  .paused svg { width:64px; height:64px; }
  .toolbar { position:absolute; left:0; right:0; bottom:0; height:calc(var(--seek) - 10px); padding:0 12px;
    display:flex; align-items:center; padding-bottom:calc(2 * var(--baseline) - var(--seek) + 10px); pointer-events:auto; }
  .slot { position:relative; height:42px; flex:0 0 var(--slot); display:grid; place-items:center; }
  .slot > button { color:#ffffffe6; width:100%; height:100%; }
  .slot > button:is(:hover,:focus-visible,[aria-expanded=true]) { color:white; }
  .slot > button:hover svg { transform:scale(1.06); }
  .slot > button svg { transition:transform .15s ease-out; }
  .speed { flex-basis:66px; font-size:var(--text); font-weight:600; }
  .time { font:500 14px/32px Arial,sans-serif; color:#ffffffe0; white-space:nowrap; margin-left:4px; }
  .time span { padding:0 5px; opacity:.8; }
  .fill { flex:1; }
  .seek { position:absolute; left:12px; right:12px; bottom:calc(var(--seek) - 10px); height:20px; pointer-events:auto; }
  .seek input { appearance:none; position:absolute; inset:0; width:100%; height:100%; opacity:0; touch-action:none; }
  .seek input::-webkit-slider-thumb { appearance:none; width:1px; height:100%; }
  .seek input::-moz-range-thumb { width:1px; }
  .track { position:absolute; top:8px; width:100%; height:4px; background:#fff3; transition:transform .1s ease-out; }
  .seek:focus-within .track,.seek:hover .track { transform:scaleY(1.5); }
  .buffer,.played { position:absolute; inset:0; transform:scaleX(0); transform-origin:left; background:#fff5; }
  .played { background:var(--blue); }
  .seek:focus-within .played::after,.seek:hover .played::after { content:""; position:absolute;
    right:-1px; height:100%; width:2px; background:white; }
  .preview,.tip,.menu,.feedback { background:rgba(0,0,0,.8); border-radius:2px; color:#fff; }
  .preview { position:absolute; bottom:30px; font:12px/18px Arial,sans-serif; padding:0 5px; transform:translateX(-50%); pointer-events:none; }
  .point { position:absolute; bottom:14px; border:4px solid transparent; border-top-color:var(--blue); transform:translateX(-50%); pointer-events:none; }
  .menu,.tip { position:absolute; bottom:calc(var(--seek) - var(--baseline) + 29px); left:50%; transform:translateX(-50%); }
  .tip { padding:0 8px; font-size:12px; line-height:30px; white-space:nowrap; opacity:0; pointer-events:none; }
  .slot:last-child .tip { left:auto; right:-6px; transform:none; }
  .slot:first-child .tip { left:0; transform:none; }
  .slot:hover .tip,.slot:focus-within .tip { opacity:1; transition:opacity .12s .28s; }
  .menu { pointer-events:auto; }
  .menu::after { content:""; position:absolute; top:100%; left:50%; width:max(100%,var(--slot)); transform:translateX(-50%); height:calc(var(--seek) - var(--baseline) - 9px); }
  :host([data-inline]) .menu::after { height:calc(var(--seek) - var(--baseline) - 2px); }
  .rates { width:70px; }
  .rates button { width:100%; height:36px; font-size:14px; font-weight:500; }
  .rates button[aria-pressed=true] { color:var(--blue); }
  .rates button:hover,.options button:hover { background:#ffffff24; }
  .volume { width:32px; height:100px; padding:8px 0; text-align:center; font-size:12px; }
  .volume input { appearance:none; display:block; writing-mode:vertical-lr; direction:rtl; width:24px; height:60px; margin:9px auto 0;
    background:linear-gradient(to top,var(--blue) var(--level),#fffd var(--level)) center/2px 100% no-repeat; touch-action:none; }
  .volume input::-webkit-slider-thumb { appearance:none; background:var(--blue); width:12px; height:12px; border-radius:50%; }
  .volume input::-moz-range-thumb { border:none; background:var(--blue); width:12px; height:12px; border-radius:50%; }
  .options { width:172px; padding:6px 0; border-radius:6px; }
  .options .rows { max-height:max(56px, calc(var(--height, 100vh) - var(--seek) - 36px)); overflow-y:auto;
    scrollbar-width:thin; overscroll-behavior:contain; }
  .options .preload { padding:8px 12px 4px; margin:4px 6px 0; border-top:1px solid #ffffff30; font-size:12px; }
  .ranges { display:flex; padding:2px; margin:8px -8px 0; background:#ffffff17; border-radius:5px; }
  .ranges button { flex:1; min-width:0; height:28px; border-radius:4px; font-size:12px; white-space:nowrap; }
  .ranges button[aria-pressed=true] { background:#007cae; color:white; }
  .options button:focus-visible { outline-offset:-2px; }
  .options button[role=switch] { --travel:10px; --knob:16px; position:relative; width:100%; display:flex; justify-content:space-between;
    align-items:center; padding:0 18px; height:32px; font-size:12px; }
  .options button[role=switch]::before,.options button[role=switch]::after { content:""; border-radius:24px; }
  .options button[role=switch]::before { order:1; width:calc(var(--knob) + var(--travel) + 4px); height:calc(var(--knob) + 4px);
    background:#777; transition:background-color .18s; }
  .options button[role=switch]::after { position:absolute; right:calc(20px + var(--travel)); width:var(--knob); height:var(--knob);
    background:#fff; transition:transform .22s cubic-bezier(.2,.82,.26,1.15); }
  .options button[role=switch][aria-checked=true]::before { background:var(--blue); }
  .options button[role=switch][aria-checked=true]::after { transform:translateX(var(--travel)); }
  .feedback { position:absolute; left:12px; bottom:calc(var(--seek) + 15px); padding:12px; pointer-events:none; font-size:14px; }
  :host([data-idle]) .picture { cursor:none; }
  :host([data-idle]) :is(.top,.bottom) { opacity:0; transition-timing-function:ease-out; }
  :host([data-idle]) .bottom * { pointer-events:none; }
  :host([data-inline]) { --slot:36px; --icon:21px; --text:14px; --baseline:24px; --seek:52px; }
  :host([data-inline]) .top { display:none; }
  :host([data-inline]) .speed { flex-basis:50px; }
  :host([data-inline]) .time { font-size:12px; }
  :host([data-inline]) .paused { bottom:62px; }
  :host([data-inline]) .slot { height:32px; }
  :host([data-inline]) .rates button { height:28px; }
  @media(max-width:600px),(max-height:380px) {
    :host { --slot:38px; --icon:23px; --text:14px; --seek:57px; --baseline:26px; }
    .top { padding:12px; }
    .title { font-size:15px; }
    .speed { flex-basis:48px; }
    .time { font-size:12px; }
    .paused { right:16px; bottom:76px; }
    .paused svg { width:48px; height:48px; }
    .options { left:unset; right:-12px; transform:none; }
    .rates button { height:27px; }
  }
  @media(max-width:400px) { .slot.pip { display:none; } .toolbar { padding:0 6px 5px; } }
  @media(max-height:290px) { .rates { width:112px; display:grid; grid-template-columns:1fr 1fr; } }
  @media(any-pointer:coarse) {
    .tip { display:none; }
    .slot { height:44px; }
    .options { width:186px; border-radius:8px; }
    .options .preload,.ranges button { font-size:14px; }
    .ranges button { height:40px; }
    .options button[role=switch] { --travel:14px; --knob:18px; font-size:14px; height:44px; }
    .rates button { height:clamp(32px, 10vh, 44px); }
    :host([data-inline]) .slot { height:38px; }
    :host([data-inline]) .rates { width:112px; display:grid; grid-template-columns:1fr 1fr; }
    :host([data-inline]) .rates button { height:40px; }
  }
  @media(prefers-reduced-motion:reduce) { *,*::before,*::after { transition:none !important; } }
`;
