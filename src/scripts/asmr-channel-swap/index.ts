import { sheet } from '../../ui/base';
import { controls, spotlight } from '../../ui/controls';
import { animate, panelMotion } from '../../ui/motion';
import { counter } from '../../ui/counter';

// ASMR音频声道控制脚本
// 在ASMR网站上添加音频声道控制功能，支持声道平衡、独立音量控制和反转

(function ()
{
  'use strict';

  // 音频处理相关变量
  let audioContext: AudioContext | null = null;
  let sourceNode: MediaElementAudioSourceNode | null = null;
  let splitter: ChannelSplitterNode | null = null;
  let merger: ChannelMergerNode | null = null;
  let gainNodeLeft: GainNode | null = null;
  let gainNodeRight: GainNode | null = null;
  let currentAudioElement: HTMLAudioElement | null = null;

  // 声道控制参数
  let leftVolume = 1.0;    // 左声道音量 (0-1)
  let rightVolume = 1.0;   // 右声道音量 (0-1)
  let balance = 0;         // 平衡值 (-1到1, -1为全左, 0为居中, 1为全右)
  let isSwapped = false;   // 是否反转声道

  // UI状态
  let isPanelVisible = false;
  let panelElement: HTMLElement | null = null;

  let trigger: HTMLButtonElement;
  const leftCount = counter('%', 3);
  const rightCount = counter('%', 3);
  const panCount = counter('%', 3);

  function createTriggerButton()
  {
    trigger = document.createElement('button');
    trigger.id = 'channel-control-trigger';
    trigger.className = 'q-btn q-btn--flat q-btn--round';
    trigger.type = 'button';
    trigger.title = '声道控制';
    trigger.setAttribute('aria-label', trigger.title);
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', 'channel-control-panel-wrapper');
    trigger.style.cssText = 'display:grid;place-items:center;min-width:34px;min-height:34px;border:none;border-radius:50%;padding:0;color:inherit;background:transparent';
    trigger.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 10v4m4-9v14m5-17v20m5-15v10m4-7v4"/></svg>';
    controls(trigger, '#00a890');
    trigger.onclick = event =>
    {
      event.stopPropagation();
      setPanel(!isPanelVisible);
    };
    return trigger;
  }

  function setPanel(open: boolean)
  {
    const panel = panelElement;
    if (!panel || isPanelVisible === open) return;
    isPanelVisible = open;
    trigger.setAttribute('aria-expanded', String(open));
    panel.hidden = false;
    panel.inert = !open;
    panelMotion(panel, trigger, !open, () => { if (!isPanelVisible) panel.hidden = true; });
    if (open) panel.querySelector('input')?.focus({ preventScroll: true });
    else if (trigger.isConnected) trigger.focus({ preventScroll: true });
  }

  function createChannelControlPanel()
  {
    const panel = document.createElement('div');
    panel.id = 'channel-control-panel-wrapper';
    panel.hidden = true;
    controls(panel, '#00a58e');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', '声道控制');
    sheet('channel-control-styles', `
      #channel-control-panel-wrapper {
        position:fixed; right:clamp(12px, 2vw, 24px); bottom:min(118px,16vh); z-index:9999;
        width:min(350px,calc(100vw - 24px)); max-height:80dvh; overflow:auto; overscroll-behavior:contain;
        color:var(--tm-fg); background:var(--tm-bg); box-shadow:var(--tm-shadow); border-radius:22px;
        border:1px solid var(--tm-line); font: 14px/1.5 var(--tm-font); user-select:none;
      }
      #channel-control-panel { padding:20px; display:grid; gap:17px; }
      #channel-control-panel :is(header,label,footer,.routes) { display:flex; justify-content:space-between; align-items:center; gap:10px; }
      #channel-control-panel header { font-size:18px; font-weight:650; }
      #channel-control-panel button { font-weight:600; font-size:14px; padding:0; border:0; color:inherit; background:var(--tm-soft); border-radius:12px; height:40px; flex:1; }
      #channel-control-panel header button { display:grid; place-items:center; flex:none; width:30px; height:30px; border-radius:50%; }
      #channel-control-panel .routes { background-color:var(--tm-soft); border-radius:12px; padding:11px 14px; justify-content:space-around; font-size:13px; font-weight:600; }
      #channel-control-panel .routes b { font-size:16px; margin-right:6px; }
      #channel-control-panel output { color:var(--rail); font-weight:600; }
      #channel-control-panel input[type=range] { appearance:none; display:block; width:100%; margin:6px 0 0; height:22px; padding:0; border:none; cursor:pointer; background:linear-gradient(90deg,var(--rail) var(--value),var(--tm-line) var(--value)) center/100% 5px no-repeat; }
      #channel-control-panel #balance-slider { background:linear-gradient(90deg,#2196f3,#00bfa5,#ff9800) center/100% 5px no-repeat; }
      #channel-control-panel input::-webkit-slider-thumb { appearance:none; width:18px; height:18px; background:white; border:3px solid var(--rail); box-shadow:0 1px 5px #0003; border-radius:50%; transition:scale .2s var(--tm-spring); }
      #channel-control-panel input::-moz-range-thumb { width:14px; height:14px; border:3px solid var(--rail); border-radius:50%; background:white; }
      #channel-control-panel input:active::-webkit-slider-thumb { scale:1.16; }
      #channel-control-panel #swap-channel-btn { flex:1.6; background:#087e71; color:white; }
      #channel-control-panel #swap-channel-btn[aria-pressed=true] { background:#c84050; }
      #channel-control-panel small { color:var(--tm-muted); font-size:12px; }
    `);
    panel.innerHTML = `
      <div id="channel-control-panel">
        <header>声道控制<button type="button" aria-label="关闭"><svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button></header>
        <div class="routes" aria-live="polite"><span><b style="color:#2196f3">L</b><span></span></span><span><b style="color:#ed941b">R</b><span></span></span></div>
        <footer><button id="swap-channel-btn" type="button">交换左右声道</button><button type="button">重置</button></footer>
        <small>平衡与音量按输出耳侧生效。重置后左右等增益。</small>
      </div>`;
    const footer = panel.querySelector('footer')!;
    const routing = panel.querySelector<HTMLElement>('.routes')!;
    const gains = [counter('%'), counter('%')];
    routing.querySelectorAll('b').forEach((label, index) =>
    {
      const gain = document.createElement('small');
      gain.style.cssText = 'display:block;font-weight:500;text-align:center';
      gain.append('增益 ', gains[index].el);
      label.parentElement!.append(gain);
    });
    spotlight(routing);
    panel.querySelector('header button')!.addEventListener('click', () => setPanel(false));
    footer.firstElementChild!.addEventListener('click', () => { isSwapped = !isSwapped; sync(); });
    footer.lastElementChild!.addEventListener('click', () =>
    {
      balance = 0;
      leftVolume = rightVolume = 1;
      isSwapped = false;
      sync();
    });
    const sliders = [
      { id:'balance', text:'声道平衡', color:'#069886', count:panCount, update:(n:number) => balance = n },
      { id:'left-volume', text:'左耳音量', color:'#208ce0', count:leftCount, update:(n:number) => leftVolume = n },
      { id:'right-volume', text:'右耳音量', color:'#d77c08', count:rightCount, update:(n:number) => rightVolume = n },
    ].map(item =>
    {
      const block = document.createElement('div');
      block.style.setProperty('--rail', item.color);
      block.innerHTML = `<label for="${item.id}-slider">${item.text}<output id="${item.id}-value"><span></span></output></label>
        <input id="${item.id}-slider" type="range" min="${item.id === 'balance' ? -100 : 0}" max="100">`;
      const input = block.querySelector('input')!;
      const output = block.querySelector('output')!;
      const label = output.querySelector('span')!;
      output.append(item.count.el);
      input.oninput = () => { item.update(input.valueAsNumber / 100); sync(); };
      footer.before(block);
      return (n: number) =>
      {
        const value = Math.round(n * 100);
        input.value = String(value);
        input.style.setProperty('--value', value + '%');
        const centered = item.id === 'balance' && !value;
        if (item.id === 'balance') label.textContent = centered ? '居中' : value < 0 ? '左 ' : '右 ';
        item.count.el.style.display = centered ? 'none' : 'inline-block';
        item.count.set(Math.abs(value));
        input.setAttribute('aria-valuetext', label.textContent + (centered ? '' : Math.abs(value) + '%'));
      };
    });
    function sync()
    {
      const labels = routing.querySelectorAll('span > span');
      const left = isSwapped ? '→ 右耳' : '→ 左耳';
      if (labels[0].textContent !== left)
      {
        labels[0].textContent = left;
        labels[1].textContent = isSwapped ? '→ 左耳' : '→ 右耳';
        animate(routing, [{ scale: '.96', opacity: .6 }, { scale: '1', opacity: 1 }]);
      }
      const { finalLeftGain, finalRightGain } = outputGains();
      gains[0].set(Math.round((isSwapped ? finalRightGain : finalLeftGain) * 1000) / 10);
      gains[1].set(Math.round((isSwapped ? finalLeftGain : finalRightGain) * 1000) / 10);
      footer.firstElementChild!.setAttribute('aria-pressed', String(isSwapped));
      sliders[0](balance);
      sliders[1](leftVolume);
      sliders[2](rightVolume);
      applyAudioSettings();
    }
    sync();
    document.addEventListener('keydown', e =>
    {
      if (!isPanelVisible || e.key !== 'Escape') return;
      e.preventDefault();
      setPanel(false);
    });
    document.addEventListener('pointerdown', e =>
    {
      if (isPanelVisible && e.target instanceof Node && !panel.contains(e.target) && !trigger.contains(e.target)) setPanel(false);
    }, true);
    return panel;
  }

  // 初始化音频处理
  function initAudioProcessing(audioElement: HTMLAudioElement)
  {
    try
    {
      // 如果已经初始化过，先清理
      if (audioContext && sourceNode)
      {
        cleanupAudioProcessing();
      }

      // 创建音频上下文
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

      // 创建源节点
      sourceNode = audioContext.createMediaElementSource(audioElement);

      // 创建声道分离器（将立体声分离为左右声道）
      splitter = audioContext.createChannelSplitter(2);

      // 创建声道合并器（将左右声道合并回立体声）
      merger = audioContext.createChannelMerger(2);

      // 创建增益节点用于控制音量
      gainNodeLeft = audioContext.createGain();
      gainNodeRight = audioContext.createGain();

      // 连接节点：音频源 -> 分离器
      sourceNode.connect(splitter);

      // 应用当前设置
      applyAudioSettings();

      // 连接到输出
      merger.connect(audioContext.destination);

      currentAudioElement = audioElement;

      console.log('音频处理初始化成功');
    } catch (error)
    {
      console.error('音频处理初始化失败:', error);
    }
  }

  // 应用音频设置
  function applyAudioSettings()
  {
    if (!splitter || !merger || !gainNodeLeft || !gainNodeRight) return;

    // 断开所有连接
    splitter.disconnect();
    gainNodeLeft.disconnect();
    gainNodeRight.disconnect();

    const { finalLeftGain, finalRightGain } = outputGains();
    // 设置增益值
    gainNodeLeft.gain.value = finalLeftGain;
    gainNodeRight.gain.value = finalRightGain;

    // 根据是否反转来连接声道
    if (isSwapped)
    {
      // 反转模式：左->右，右->左
      splitter.connect(gainNodeLeft, 1);  // 右声道数据 -> 左增益节点
      splitter.connect(gainNodeRight, 0); // 左声道数据 -> 右增益节点
      gainNodeLeft.connect(merger, 0, 0);  // 左增益 -> 左输出
      gainNodeRight.connect(merger, 0, 1); // 右增益 -> 右输出
    } else
    {
      // 正常模式：左->左，右->右
      splitter.connect(gainNodeLeft, 0);   // 左声道数据 -> 左增益节点
      splitter.connect(gainNodeRight, 1);  // 右声道数据 -> 右增益节点
      gainNodeLeft.connect(merger, 0, 0);  // 左增益 -> 左输出
      gainNodeRight.connect(merger, 0, 1); // 右增益 -> 右输出
    }

  }

  // 保持原来的平衡曲线。音量按输出端生效，不把两路信号互相混合。
  function outputGains()
  {
    return {
      finalLeftGain: leftVolume * (balance < 0 ? 1 - balance * 0.5 : 1 - balance),
      finalRightGain: rightVolume * (balance > 0 ? 1 + balance * 0.5 : 1 + balance),
    };
  }

  // 清理音频处理
  function cleanupAudioProcessing()
  {
    if (sourceNode)
    {
      sourceNode.disconnect();
      sourceNode = null;
    }
    if (splitter)
    {
      splitter.disconnect();
      splitter = null;
    }
    if (gainNodeLeft)
    {
      gainNodeLeft.disconnect();
      gainNodeLeft = null;
    }
    if (gainNodeRight)
    {
      gainNodeRight.disconnect();
      gainNodeRight = null;
    }
    if (merger)
    {
      merger.disconnect();
      merger = null;
    }
    if (audioContext)
    {
      audioContext.close();
      audioContext = null;
    }
    currentAudioElement = null;
  }

  // 监听音频元素并插入按钮和面板
  function observeAudioElements()
  {
    const triggerButton = createTriggerButton();
    const panel = createChannelControlPanel();
    panelElement = panel;

    let buttonInserted = false;
    let panelInserted = false;

    // 尝试将按钮插入到播放器控制栏
    const insertButtonToPlayer = () =>
    {
      if (buttonInserted && triggerButton.isConnected) return;

      // 查找播放控制按钮组
      let controlRow: Element | null = null;

      // 方法1: 查找包含播放控制按钮的行
      const rows = document.querySelectorAll('[data-v-627ee493].row');
      for (const row of rows)
      {
        const icons = row.querySelectorAll('.material-icons');
        const hasPlayControls = Array.from(icons).some(icon =>
          ['skip_previous', 'skip_next', 'pause', 'play_arrow', 'replay_5', 'forward_30'].includes(icon.textContent?.trim() || '')
        );

        if (hasPlayControls)
        {
          controlRow = row;
          console.log('找到播放控制栏（通过图标匹配）');
          break;
        }
      }

      // 方法2: 使用特定的类名选择器作为备选
      if (!controlRow)
      {
        controlRow =
          document.querySelector('.row.flex-center') ||
          document.querySelector('.row.q-py-md.self-center') ||
          document.querySelector('.row.items-center.q-mx-lg.q-pt-sm') ||
          document.querySelector('.row.items-center.q-gutter-x-sm') ||
          null;
      }

      if (controlRow)
      {
        // 检测是否为移动端布局
        const isMobile = controlRow.classList.contains('q-py-md') ||
          controlRow.classList.contains('self-center');

        if (isMobile)
        {
          // 移动端：创建一个新的居中行来放置按钮
          const centerRow = document.createElement('div');
          centerRow.className = 'row justify-center';
          centerRow.setAttribute('data-v-627ee493', '');
          centerRow.style.cssText = 'margin-top: -36px; margin-bottom: -18px;';
          centerRow.appendChild(triggerButton);

          if (controlRow.parentNode && controlRow.nextSibling)
          {
            controlRow.parentNode.insertBefore(centerRow, controlRow.nextSibling);
          }
          else if (controlRow.parentNode)
          {
            controlRow.parentNode.appendChild(centerRow);
          }

          console.log('声道控制按钮已成功插入到播放器（移动端居中）');
        }
        else
        {
          // PC端：直接追加到播放控制按钮组的最后
          controlRow.appendChild(triggerButton);
          console.log('声道控制按钮已成功插入到播放器（PC端）');
        }

        buttonInserted = true;
      }
    };

    // 插入控制面板到页面
    const insertPanelToPage = () =>
    {
      if (panelInserted && panel.isConnected) return;

      document.body.appendChild(panel);
      panelInserted = true;
      console.log('声道控制面板已成功插入到页面');
    };

    // 检查音频元素的函数
    const checkAudioElements = () =>
    {
      const audioElements = document.querySelectorAll('audio');

      if (audioElements.length > 0)
      {
        // 尝试插入按钮和面板
        insertButtonToPlayer();
        insertPanelToPage();

        audioElements.forEach((audio) =>
        {
          // 监听播放事件
          if (!audio.dataset.channelControlListenerAdded)
          {
            audio.addEventListener('play', () =>
            {
              console.log('检测到音频播放');

              // 初始化音频处理
              if (!sourceNode || currentAudioElement !== audio)
              {
                initAudioProcessing(audio);
              }
            });

            audio.addEventListener('pause', () =>
            {
              console.log('音频暂停');
            });

            audio.addEventListener('ended', () =>
            {
              console.log('音频播放结束');
            });

            audio.dataset.channelControlListenerAdded = 'true';
          }
        });
      }
    };

    // 立即检查一次
    checkAudioElements();

    // 使用 MutationObserver 监听 DOM 变化
    const observer = new MutationObserver(records =>
    {
      if (records.some(record => !panel.contains(record.target))) checkAudioElements();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    // 定期检查（作为备用方案）
    const timer = window.setInterval(() => { if (!document.hidden) checkAudioElements(); }, 2000);
    window.addEventListener('pagehide', event =>
    {
      if (event.persisted) return;
      observer.disconnect();
      clearInterval(timer);
    }, { once: false });
  }

  // 页面加载完成后初始化
  if (document.readyState === 'loading')
  {
    document.addEventListener('DOMContentLoaded', observeAudioElements);
  } else
  {
    observeAudioElements();
  }

  // 页面卸载时清理
  window.addEventListener('beforeunload', () =>
  {
    cleanupAudioProcessing();
  });

  console.log('ASMR声道控制脚本已加载');
})();
