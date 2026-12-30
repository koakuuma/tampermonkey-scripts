import { flag, integer, parseRecord, readValue, writeValue } from '../../runtime/config';

declare function GM_getValue(key: string, fallback: unknown): unknown;
declare function GM_setValue(key: string, value: unknown): void;

export const legacyKey = 'gatewayAutoLoginConfig';
const key = 'gateway.' + location.origin;
export const privateStorage = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';

export interface GatewayConfig
{
  autologin: boolean;
  loginfo: boolean;
  username: string;
  password: string;
  remember: boolean;
  operator: number;
  typingSpeed: number;
  refreshInterval: number;
  maxRefreshAttempts: number;
}

function normalize(data: Record<string, unknown>): GatewayConfig
{
  return {
    autologin: flag(data.autologin, true),
    loginfo: flag(data.loginfo, false),
    username: typeof data.username === 'string' ? data.username : '',
    password: typeof data.password === 'string' ? data.password : '',
    remember: flag(data.remember, false),
    operator: integer(data.operator, 2, 0, 3),
    typingSpeed: integer(data.typingSpeed, 5, 1, 6),
    refreshInterval: integer(data.refreshInterval, 60, 10, 86400),
    maxRefreshAttempts: integer(data.maxRefreshAttempts, 3, 1, 1000),
  };
}

export function loadConfig()
{
  const old = parseRecord(readValue(legacyKey));
  const legacy = typeof old.password === 'string' && !!old.password;
  if (privateStorage)
  {
    try
    {
      const stored = GM_getValue(key, null);
      if (stored && typeof stored === 'object' && 'version' in stored && stored.version === 1)
      {
        const config = normalize(stored as Record<string, unknown>);
        if (!config.remember) config.password = '';
        return { config, legacy, migrate: false };
      }
    }
    catch { /* 未授权时仍允许手动登录。 */ }
  }
  return { config: normalize({ ...old, remember: false }), legacy, migrate: legacy };
}

export function saveConfig(config: GatewayConfig)
{
  const stored = { ...config, version: 1, password: config.remember ? config.password : '' };
  if (privateStorage)
  {
    GM_setValue(key, stored);
    const check = GM_getValue(key, null);
    if (!check || typeof check !== 'object' ||
        Object.entries(stored).some(([name, value]) => (check as Record<string, unknown>)[name] !== value))
      throw new Error('配置保存未确认，已保留旧设置。');
    // 只有用户主动保存，且新配置写入成功，才移除旧版站点副本。
    if (readValue(legacyKey) !== null && !writeValue(legacyKey, null))
      throw new Error('新配置已保存，但原站点中的旧配置未能移除。');
  }
  else if (config.remember || !writeValue(legacyKey, JSON.stringify(stored)))
    throw new Error('存储不可用，请使用手动登录。');
}
