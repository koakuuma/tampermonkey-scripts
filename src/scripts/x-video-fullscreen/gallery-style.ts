import { motion } from '../../ui/base';

export const galleryStyle = `
  #x-media-photo-viewer {
    --control-gap: clamp(10px, 2vw, 20px);
    position: fixed; inset: 0; box-sizing: border-box; width: auto; height: auto;
    max-width: 100%; max-height: 100%; min-width: 0; min-height: 0;
    margin: 0; padding: 0; border: 0; contain: strict;
    overflow: hidden; overflow: clip; overscroll-behavior: contain; touch-action: none;
    background: transparent; color: white; font: 14px system-ui, sans-serif;
    user-select: none; cursor: zoom-out;
  }
  #x-media-photo-viewer::backdrop { background: transparent; }
  #x-media-photo-viewer .media-veil {
    position: absolute; inset: 0; background: rgba(0, 0, 0, .94); pointer-events: none;
  }
  #x-media-photo-viewer[data-pulling] :is(button, output) { opacity: 0; pointer-events: none; }
  #x-media-photo-viewer .media-stage, #x-media-photo-viewer .media-track, #x-media-photo-viewer .media-slide {
    position: absolute; inset: 0; pointer-events: none;
  }
  #x-media-photo-viewer .media-slide { right: auto; width: 100%; overflow: clip; }
  #x-media-photo-viewer .media-slide[hidden] { display: none; }
  #x-media-photo-viewer img, #x-media-photo-viewer video {
    position: absolute; top: 50%; left: 50%;
    max-width: calc(100% - 32px); max-height: calc(100% - 32px);
    width: auto; height: auto; min-width: 0; min-height: 0;
    object-fit: contain; touch-action: none; cursor: zoom-in; pointer-events: auto;
  }
  #x-media-photo-viewer button, #x-media-photo-viewer output {
    position: absolute; z-index: 1; color: white;
    background: rgba(20, 24, 30, .76); border: 1px solid #ffffff38;
    box-shadow: 0 2px 10px #0003; backdrop-filter: blur(10px);
  }
  #x-media-photo-viewer button {
    appearance: none; cursor: pointer; box-sizing: border-box;
    display: grid; place-items: center; justify-content: center; width: 44px; height: 44px;
    margin: 0; padding: 0; border-radius: 50%; line-height: 0;
  }
  #x-media-photo-viewer button svg {
    display: block; width: 24px; height: 24px; pointer-events: none;
    fill: none; stroke: currentColor; stroke-width: 2.25;
    stroke-linecap: round; stroke-linejoin: round;
  }
  #x-media-photo-viewer .close { top: var(--control-gap); right: var(--control-gap); }
  #x-media-photo-viewer .previous, #x-media-photo-viewer .next {
    top: 50%; transform: translateY(-50%);
  }
  #x-media-photo-viewer .previous { left: var(--control-gap); }
  #x-media-photo-viewer .next { right: var(--control-gap); }
  #x-media-photo-viewer button:hover { background: #343b45; border-color: #ffffff70; }
  #x-media-photo-viewer button:focus-visible {
    outline: 2px solid white; outline-offset: 2px; box-shadow: 0 0 0 5px #0009;
  }
  #x-media-photo-viewer button:active { background: #161b22; }
  @media (prefers-reduced-motion: no-preference) {
    #x-media-photo-viewer button, #x-media-photo-viewer output {
      transition: opacity ${motion.exit}ms ${motion.ease}, background-color .16s, border-color .16s;
    }
    #x-media-photo-viewer[data-closing] button,
    #x-media-photo-viewer[data-closing] output { opacity: 0; }
    #x-media-photo-viewer button svg { transition: transform .24s cubic-bezier(.2,1.5,.4,1); }
    #x-media-photo-viewer button:hover svg { transform: scale(1.06); }
    #x-media-photo-viewer button:active svg { transform: scale(.9); transition-duration: .11s; }
    #x-media-photo-viewer button::before {
      content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
      background: radial-gradient(32px at var(--spot-x, 50%) var(--spot-y, 50%), #ffffff23, transparent);
      opacity: 0; transition: opacity .18s;
    }
    #x-media-photo-viewer button:hover::before { opacity: 1; }
    #x-media-photo-viewer .media-stage[aria-busy=true]::after {
      animation: x-media-pulse 1s ease-in-out .25s infinite alternate;
    }
  }
  @keyframes x-media-pulse { from { opacity: .35; } to { opacity: .9; } }
  #x-media-photo-viewer .media-stage[aria-busy=true]::after {
    content: '•••'; position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    color: white; text-shadow: 0 1px 5px #000; letter-spacing: 4px; opacity: 0;
  }
  @media (prefers-reduced-motion: reduce) {
    #x-media-photo-viewer .media-stage[aria-busy=true]::after { opacity: .7; }
  }
  #x-media-photo-viewer output {
    border-radius: 24px; font-variant-numeric: tabular-nums;
    bottom: 16px; left: 50%; transform: translateX(-50%); padding: 6px 14px; cursor: default;
  }
  #x-media-photo-viewer number-flow { display: inline-block; vertical-align: middle; text-align: right; }
`;
