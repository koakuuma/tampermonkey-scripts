import { controls } from '../../ui/controls';
import { notice } from '../../ui/notice';
import { sheet } from '../../ui/base';
import { ready } from '../../runtime/dom';
import { readValue, writeValue } from '../../runtime/config';
import { loadConfig, type GatewayConfig } from './config';
import { showSettings } from './settings';

const attemptsKey = 'gateway.login.attempts';
const noOperator = location.hostname === '192.168.255.4';
const { config, legacy, migrate } = loadConfig();
const speeds = [[200,400], [100,300], [50,150], [20,80], [5,15], [1,5]];
let pendingMigration = migrate;
let hasLegacy = legacy;
let active: AbortController | undefined;
const toolbar = document.createElement('div');
// 页面可能在最后一次尝试或手动接管后才异步写入成功状态。
const result = new MutationObserver(() => { if (loggedIn()) success(); });

function loggedIn()
{
  const tips = document.querySelector('div[name="PageTips"]')?.textContent || '';
  return tips.indexOf('您已经成功登录') !== -1;
}

function resetAttempts()
{
  writeValue(attemptsKey, null, true);
}

function stop(message = '')
{
  active?.abort();
  active = undefined;
  toolbar.querySelector('span')!.textContent = message;
  toolbar.querySelector<HTMLButtonElement>('.manual')!.hidden = true;
}

function success()
{
  result.disconnect();
  resetAttempts();
  stop();
  notice('已成功登录', 'success');
}

function configure()
{
  if (document.getElementById('tm-gateway')) return;
  stop();
  showSettings(config, hasLegacy, noOperator, toolbar.querySelector('.edit')!, (next: GatewayConfig) =>
  {
    Object.assign(config, next);
    pendingMigration = hasLegacy = false;
    resetAttempts();
    if (config.autologin && !loggedIn()) start();
    else notice('已保存设置', 'success');
  });
}

function wait(ms: number, signal: AbortSignal): Promise<void>
{
  return new Promise((resolve, reject) =>
  {
    const cancel = () =>
    {
      window.clearTimeout(timer);
      reject(new DOMException('已停止', 'AbortError'));
    };
    const timer = window.setTimeout(() =>
    {
      signal.removeEventListener('abort', cancel);
      resolve();
    }, ms);
    if (signal.aborted) cancel();
    else signal.addEventListener('abort', cancel, { once: true });
  });
}

async function fill(input: HTMLInputElement, value: string, signal: AbortSignal)
{
  const [min, max] = speeds[config.typingSpeed - 1];
  input.value = '';
  input.focus();
  input.click();
  for (const text of config.typingSpeed === 6 ? [value] : value)
  {
    if (signal.aborted || !input.isConnected || loggedIn()) return;
    input.value += text;
    input.dispatchEvent(new InputEvent('input', { bubbles:true, data:text, inputType:'insertText' }));
    await wait(min + Math.random() * (max - min), signal);
  }
  input.dispatchEvent(new Event('change', { bubbles:true }));
}

function loginForm()
{
  const username = document.querySelector<HTMLInputElement>(noOperator
    ? 'input[name="DDDDD"][maxlength="30"][placeholder="账号"]'
    : 'input[name="DDDDD"][type="text"][maxlength="30"]');
  const password = document.querySelector<HTMLInputElement>(noOperator
    ? 'input[name="upass"][maxlength="30"][placeholder="密码"]'
    : 'input[name="upass"][type="password"][maxlength="30"]');
  const button = document.querySelector<HTMLInputElement>('input[name="0MKKey"][value="登录"]');
  const operator = document.querySelector<HTMLSelectElement>('select[name="ISP_select"]');
  if (!username || !password || !button || (!noOperator && !operator)) return;
  return { username, password, button, operator };
}

async function submit(signal: AbortSignal, used: number)
{
  // 网关在 DOM 就绪后才插入表单，等待期间随时允许用户接管。
  await wait(500, signal);
  let form = loginForm();
  for (let i = 0; !form && i < 16; i++)
  {
    if (loggedIn()) return success();
    await wait(250, signal);
    form = loginForm();
  }
  if (loggedIn()) return success();
  if (!form) return stop('未找到登录表单，请手动登录');
  const { username, password, button, operator } = form;
  if (config.loginfo) console.info('[Gateway] 正在填写登录表单');
  await fill(username, config.username, signal);
  await wait(100, signal);
  await fill(password, config.password, signal);
  if (operator && !noOperator)
  {
    const provider = ['校园网', '中国移动', '中国联通', '中国电信'][config.operator];
    const option = Array.from(operator.options).find(item => item.text.trim() === provider);
    if (option)
    {
      operator.selectedIndex = option.index;
      operator.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  await wait(200, signal);
  if (loggedIn()) return success();
  if (signal.aborted || !button.isConnected || !username.isConnected || !password.isConnected ||
      username.value !== config.username || password.value !== config.password) return stop('表单已变化，请手动登录');

  // 提交可能直接导致页面导航。先记录次数，避免跨刷新重置上限。
  const tracked = writeValue(attemptsKey, String(used + 1), true);
  if (!tracked && config.remember) return stop('无法保存计数，请手动登录');
  button.click();
  if (signal.aborted) return;
  if (loggedIn()) return success();
  if (!tracked || !config.remember || used >= config.maxRefreshAttempts)
  {
    stop(!tracked ? '无法保存计数，已停用重试' : config.remember ? '已达重试上限' : '本次登录后不自动重试');
    return;
  }

  const until = Date.now() + config.refreshInterval * 1000;
  const tick = () =>
  {
    if (signal.aborted) return;
    if (loggedIn()) return success();
    const seconds = Math.ceil((until - Date.now()) / 1000);
    if (seconds <= 0)
    {
      stop();
      location.reload();
      return;
    }
    toolbar.querySelector('span')!.textContent = `${seconds} 秒后重试 · 剩余 ${config.maxRefreshAttempts - used} 次`;
  };
  const timer = window.setInterval(tick, 1000);
  signal.addEventListener('abort', () => clearInterval(timer), { once:true });
  tick();
}

function start()
{
  if (loggedIn()) return success();
  if (pendingMigration) return configure();
  if (!config.autologin) return;
  if (!config.username || !config.password) return configure();
  const stored = Number(readValue(attemptsKey, true));
  const used = Number.isSafeInteger(stored) && stored >= 0 ? stored : 0;
  if (used > config.maxRefreshAttempts) return stop('已达重试上限，保存配置后可重试');
  stop('准备登录…');
  active = new AbortController();
  toolbar.querySelector<HTMLButtonElement>('.manual')!.hidden = false;
  const { signal } = active;
  submit(signal, used).catch(() =>
  {
    if (!signal.aborted) stop('登录未完成，请手动登录');
  });
}

if (window.top === window.self) ready(() =>
{
  toolbar.id = 'tm-gateway-controls';
  controls(toolbar, '#18854b');
  toolbar.innerHTML = '<span></span><button type="button" class="manual" hidden>本次手动登录</button><button type="button" class="edit">配置自动登录</button>';
  sheet('tm-gateway-controls-css', `
    #tm-gateway-controls {position:fixed;inset:12px 12px auto auto;z-index:10000;max-width:calc(100vw - 24px);
      display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end;font:14px/1.4 var(--tm-font)}
    #tm-gateway-controls button,#tm-gateway-controls span:not(:empty) {color:var(--tm-fg);background:var(--tm-bg);
      border:1px solid var(--tm-line);border-radius:22px;padding:9px 14px;box-shadow:var(--tm-shadow)}
    #tm-gateway-controls .edit {background:#176cb6;color:white}
  `);
  document.body.append(toolbar);
  toolbar.querySelector<HTMLButtonElement>('.edit')!.onclick = configure;
  const manual = () => stop('本次已停止');
  toolbar.querySelector<HTMLButtonElement>('.manual')!.onclick = manual;
  for (const type of ['pointerdown', 'keydown', 'input', 'submit'])
  {
    document.addEventListener(type, event =>
    {
      if (active && event.isTrusted && event.target instanceof Element &&
          event.target.matches('[name="DDDDD"],[name="upass"],[name="ISP_select"],[name="0MKKey"]')) manual();
    }, true);
  }
  result.observe(document.body, { childList:true, subtree:true, characterData:true });
  window.addEventListener('pagehide', event =>
  {
    stop();
    if (!event.persisted) result.disconnect();
  });
  start();
});
