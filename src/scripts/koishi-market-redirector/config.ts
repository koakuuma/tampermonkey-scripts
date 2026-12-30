import { flag, integer, onStorageChange, parseRecord, readValue, writeValue } from '../../runtime/config';

export interface MirrorConfig { url: string; useProxy: boolean; }
export interface Config
{
  sourceUrl: string;
  mirrorUrls: MirrorConfig[];
  currentMirrorIndex: number;
  debug: boolean;
  requestTimeout: number;
  disableCache: boolean;
  useProxy: boolean;
  proxyUrl: string;
  strategy: 'fastest' | 'ordered';
  fallback: boolean;
  lastSuccessAt: number;
}

const key = 'koishiMarketConfig';
export const defaults: Config = {
  sourceUrl: 'registry.koishi.chat/index.json',
  mirrorUrls: [
    { url:'https://registry.koishi.chat', useProxy:false },
    { url:'https://koishi-shangxue-plugins.github.io/koishi-registry-aggregator/market.json', useProxy:false },
    { url:'https://koishi-registry.yumetsuki.moe/index.json', useProxy:false },
  ],
  currentMirrorIndex: 0,
  debug: false,
  requestTimeout: 5000,
  disableCache: true,
  useProxy: true,
  proxyUrl: 'https://web-proxy.apifox.cn/api/v1/request',
  strategy: 'fastest',
  fallback: false,
  lastSuccessAt: 0,
};

export function isWebURL(value: unknown): value is string
{
  if (typeof value !== 'string') return false;
  try
  {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password;
  }
  catch { return false; }
}

export function loadConfig(): Config
{
  const data = parseRecord(readValue(key));
  const urls: MirrorConfig[] = [];
  if (Array.isArray(data.mirrorUrls))
  {
    for (const row of data.mirrorUrls)
    {
      if (row && isWebURL(row.url)) urls.push({ url:row.url.trim(), useProxy:flag(row.useProxy, false) });
    }
  }
  const mirrorUrls = urls.length ? urls : defaults.mirrorUrls.map(item => ({ ...item }));
  const source = typeof data.sourceUrl === 'string' ? data.sourceUrl : '';
  return {
    sourceUrl: isWebURL(source) || (source && isWebURL('https://' + source)) ? source : defaults.sourceUrl,
    mirrorUrls,
    currentMirrorIndex: integer(data.currentMirrorIndex, 0, 0, mirrorUrls.length - 1),
    debug: flag(data.debug, false),
    requestTimeout: integer(data.requestTimeout, 5000, 100, 120000),
    disableCache: flag(data.disableCache, true),
    useProxy: flag(data.useProxy, defaults.useProxy),
    proxyUrl: isWebURL(data.proxyUrl) ? data.proxyUrl : defaults.proxyUrl,
    strategy: data.strategy === 'ordered' ? 'ordered' : 'fastest',
    fallback: flag(data.fallback, false),
    lastSuccessAt: integer(data.lastSuccessAt, 0, 0, Date.now()),
  };
}

export function saveConfig(config: Config)
{
  return writeValue(key, JSON.stringify(config));
}

function sameMirrors(left: Config, right: Config)
{
  return left.sourceUrl === right.sourceUrl && left.useProxy === right.useProxy &&
    left.proxyUrl === right.proxyUrl && JSON.stringify(left.mirrorUrls) === JSON.stringify(right.mirrorUrls);
}

// 镜像结果仅更新索引和时间。另一个标签页保存的代理策略或其他设置优先。
export function saveLastSuccess(config: Config)
{
  const current = readValue(key);
  if (current === null) return saveConfig(config);
  const stored = parseRecord(current);
  if (!Object.keys(stored).length) return false;
  const latest = loadConfig();
  if (!sameMirrors(latest, config) || latest.lastSuccessAt > config.lastSuccessAt) return false;
  stored.currentMirrorIndex = config.currentMirrorIndex;
  stored.lastSuccessAt = config.lastSuccessAt;
  return writeValue(key, JSON.stringify(stored));
}

export function syncConfig(config: Config)
{
  return onStorageChange(changed =>
  {
    if (changed !== null && changed !== key) return;
    const next = loadConfig();
    if (sameMirrors(next, config)) next.mirrorUrls = config.mirrorUrls;
    Object.assign(config, next);
  });
}

export function proxied(config: Config, mirror: MirrorConfig)
{
  return config.useProxy && mirror.useProxy;
}
