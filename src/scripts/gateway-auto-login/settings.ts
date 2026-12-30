import { modal } from '../../ui/dialogs';
import { controls, switches, spotlight } from '../../ui/controls';
import { sheet } from '../../ui/base';
import { reveal } from '../../ui/motion';
import { type GatewayConfig, privateStorage, saveConfig } from './config';

export function showSettings(config: GatewayConfig, legacy: boolean, noOperator: boolean,
  trigger: HTMLElement, apply: (config: GatewayConfig) => void)
{
  const panel = document.createElement('dialog');
  panel.id = 'tm-gateway';
  panel.setAttribute('aria-labelledby', 'config-heading');
  controls(panel, '#209353');
  switches(panel);
  panel.innerHTML = `
    <h2 id="config-heading">网关自动登录</h2>
    <div>
      <label>教职工号 / 学号<input id="config-username" autocomplete="off" type="text"></label>
      <label>密码<input id="config-password" type="password" autocomplete="off"></label>
      <label>运营商<select id="config-operator">
        <option>校园网</option><option>中国移动</option><option>中国联通</option><option>中国电信</option>
      </select></label>
      <label>输入速度<select id="config-typing-speed">
        <option>超慢</option><option>慢</option><option>中等</option><option>稍快</option><option>快</option><option>极速</option>
      </select></label>
      <div class="toggle"><label><input id="config-autologin" type="checkbox">启用自动登录</label></div>
      <div class="toggle"><label><input id="config-loginfo" type="checkbox">启用调试日志</label></div>
      <label>刷新间隔（秒）<input id="config-refresh-interval" type="number" min="10" max="86400"></label>
      <label>最大刷新次数<input id="config-max-refresh" type="number" min="1" max="1000"></label>
      <div class="toggle"><label><input id="config-remember" type="checkbox">在脚本中记住密码</label></div>
      <p class="privacy"></p>
      <p role="alert"></p>
      <button type="button" id="cancel-config">本次手动登录</button>
      <button type="button" id="save-config">保存配置</button>
    </div>`;
  sheet('tm-gateway-style', `
    #tm-gateway { position:fixed;inset:0;box-sizing:border-box;padding:clamp(16px,5vh,56px) 16px;overflow:auto;
      color:var(--tm-fg);background:var(--tm-soft);font:14px/1.55 var(--tm-font); }
    #tm-gateway h2 { margin:0 auto 20px;color:inherit;max-width:590px;font-size:26px;letter-spacing:-.6px; }
    #tm-gateway > div { box-sizing:border-box;max-width:590px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
      background-color:var(--tm-bg);border-radius:22px;box-shadow:var(--tm-shadow);margin:auto;padding:clamp(18px,4vw,30px);gap:20px; }
    #tm-gateway label { font-size:14px;font-weight:550;display:block; }
    #tm-gateway .toggle label { display:flex; align-items:center; min-height:32px; cursor:pointer; }
    #tm-gateway :is(input:not([type=checkbox]),select) { display:block; width:100%; height:43px; margin-top:7px;
      border:1px solid var(--tm-line); border-radius:11px; background:var(--tm-soft);color:inherit;padding:0 12px;font-size:16px; }
    #tm-gateway :is(input,select):focus { box-shadow:0 0 0 4px #20935318; }
    @supports (appearance:base-select) and selector(select::picker(select)) {
      #tm-gateway select, #tm-gateway select::picker(select) { appearance:base-select; }
      #tm-gateway select:enabled { display:flex; align-items:center; justify-content:space-between; }
      #tm-gateway select::picker-icon { color:var(--tm-muted); font-size:12px; }
      #tm-gateway select::picker(select) {
        padding:5px; border-radius:14px; border:1px solid var(--tm-line); box-shadow:var(--tm-shadow);
        color:var(--tm-fg); background:var(--tm-bg); margin-block:4px;
        transform-origin:top; transform:scale(.98,.9); opacity:0;
      }
      #tm-gateway select:open::picker(select) { opacity:1; transform:none; }
      #tm-gateway option { border-radius:9px; padding:8px 12px; }
      #tm-gateway option:checked { color:var(--tm-accent); font-weight:600; }
      #tm-gateway option:is(:hover,:focus-visible) { background:var(--tm-soft); }
      @media (prefers-reduced-motion:no-preference) {
        #tm-gateway select::picker(select) {
          transition:opacity .15s, transform .22s var(--tm-ease), overlay .2s allow-discrete, display .2s allow-discrete;
        }
        @starting-style { #tm-gateway select:open::picker(select) { opacity:0; transform:scale(.98,.9); } }
      }
    }
    #tm-gateway #save-config { grid-column:1/-1; border:none; background:#18854b;color:white;height:46px;border-radius:13px;font-size:16px; }
    #tm-gateway p { grid-column:1/-1;margin:0;text-align:center;font-size:13px;color:var(--tm-muted); }
    @media(max-width:520px){ #tm-gateway > div {grid-template-columns:1fr;gap:13px} }
  `);
  sheet('tm-gateway-dialog', `
    dialog#tm-gateway {width:100%;height:100%;border:0;max-width:none;max-height:none;margin:0}
    #tm-gateway > div > .toggle:last-of-type {grid-column:1/-1}
    #tm-gateway p {text-align:left}
    #tm-gateway p[role=alert] {color:#d05243}
    #tm-gateway p:empty {display:none}
    #tm-gateway #cancel-config {background:var(--tm-soft);color:inherit;font-size:15px;border:none;border-radius:13px;height:46px}
    #tm-gateway #save-config {grid-column:auto}
  `);
  const input = (name: string) => panel.querySelector<HTMLInputElement>('#config-' + name)!;
  const operator = panel.querySelector<HTMLSelectElement>('#config-operator')!;
  const speed = panel.querySelector<HTMLSelectElement>('#config-typing-speed')!;
  operator.selectedIndex = config.operator;
  operator.disabled = noOperator;
  speed.selectedIndex = config.typingSpeed - 1;
  input('username').value = config.username;
  input('password').placeholder = config.password ? '留空沿用已有密码' : '请输入密码';
  input('refresh-interval').valueAsNumber = config.refreshInterval;
  input('max-refresh').valueAsNumber = config.maxRefreshAttempts;
  input('autologin').checked = config.autologin;
  input('loginfo').checked = config.loginfo;
  input('remember').disabled = !privateStorage;
  input('remember').checked = privateStorage && config.remember;
  const save = panel.querySelector<HTMLButtonElement>('#save-config')!;
  const explain = () =>
  {
    panel.querySelector('.privacy')!.textContent =
      (legacy ? '检测到旧版站点配置。保存后会移除站点副本，取消则保留。' : '') +
      (input('remember').checked ? '密码保存在用户脚本存储中，下次可自动登录。' : '不记住密码时仅本次使用，刷新后需重新输入。') +
      '当前网关使用 HTTP，请仅在可信网络中使用。';
    save.textContent = input('autologin').checked ? '保存配置并登录' : '保存配置';
  };
  input('remember').onchange = input('autologin').onchange = explain;
  explain();
  let saved: GatewayConfig | undefined;
  const card = panel.querySelector('div')!;
  spotlight(card);
  const theme = matchMedia('(prefers-color-scheme: dark)');
  const refresh = () => reveal(card);
  theme.addEventListener('change', refresh);
  const close = modal(panel, trigger, () =>
  {
    theme.removeEventListener('change', refresh);
    if (saved) apply(saved);
  });
  panel.querySelector<HTMLButtonElement>('#cancel-config')!.onclick = close;
  save.onclick = () =>
  {
    const next = {
      autologin: input('autologin').checked,
      loginfo: input('loginfo').checked,
      username: input('username').value.trim(),
      password: input('password').value || (input('username').value.trim() === config.username ? config.password : ''),
      remember: input('remember').checked,
      operator: operator.selectedIndex, typingSpeed: speed.selectedIndex + 1,
      refreshInterval: input('refresh-interval').valueAsNumber,
      maxRefreshAttempts: input('max-refresh').valueAsNumber,
    };
    const message = panel.querySelector('[role=alert]')!;
    if ((next.autologin || next.remember) && (!next.username || !next.password))
    {
      message.textContent = '请填写账号和密码，或关闭自动登录与记住密码。';
      return;
    }
    if (!(next.refreshInterval >= 10 && next.refreshInterval <= 86400 && Number.isInteger(next.refreshInterval)) ||
        !(next.maxRefreshAttempts >= 1 && next.maxRefreshAttempts <= 1000 && Number.isInteger(next.maxRefreshAttempts)))
    {
      message.textContent = '刷新间隔范围为 10～86400 秒，刷新次数为 1～1000 的整数。';
      return;
    }
    try
    {
      saveConfig(next);
      saved = next;
      close();
    }
    catch { message.textContent = '保存未完成，请检查脚本存储权限及旧配置。'; }
  };
}
