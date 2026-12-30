import { abortError, withTimeout } from '../../runtime/request';
import { type Config, proxied } from './config';

export interface RegistryObject
{
  package: {
    name: string;
    date: string;
    keywords?: string[];
    links?: { repository?: string; homepage?: string };
  };
}

type Registry = { objects: RegistryObject[] };
export type Snapshot = { data: Registry; url: string; proxy: boolean; time: number; elapsed: number; cached?: boolean };

function validate(data: Registry): Registry
{
  if (!Array.isArray(data?.objects) || !data.objects.length ||
      data.objects.some(item => typeof item?.package?.name !== 'string' || !item.package.name.trim()))
    throw new Error('镜像未返回有效的插件索引');
  for (const { package: pkg } of data.objects)
  {
    const keywords = Array.isArray(pkg.keywords) ? pkg.keywords : [];
    if (!keywords.includes(pkg.name)) pkg.keywords = [...keywords, pkg.name];
  }
  return data;
}

export function createIndex(data: Registry)
{
  const full = new Map<string, RegistryObject>();
  const short = new Map<string, RegistryObject | null>();
  for (const item of data.objects)
  {
    const name = item.package.name;
    full.set(name, item);
    const alias = name.slice(name.lastIndexOf('/') + 1);
    short.set(alias, short.has(alias) ? null : item);
  }
  return (name: string) => full.get(name) ?? short.get(name) ?? null;
}

const key = location.origin + '/.tm-market/last-index';
const cacheName = 'tm-market-v1';

async function remember(result: Snapshot)
{
  try
  {
    const cache = await caches.open(cacheName);
    await cache.put(key, new Response(JSON.stringify(result)));
  }
  catch { /* 隐私模式和容量不足不影响本次成功结果。 */ }
}

async function previous(config: Config): Promise<Snapshot | undefined>
{
  try
  {
    const response = await caches.match(key, { cacheName });
    if (!response) return;
    const saved: Snapshot = await response.json();
    if (!config.mirrorUrls.some(item => item.url === saved.url) || !Number.isFinite(saved.time)) return;
    return { ...saved, data: validate(saved.data), cached:true };
  }
  catch { return; }
}

export async function loadRegistry(config: Config, transport: typeof fetch, outer?: AbortSignal | null): Promise<Snapshot>
{
  if (outer?.aborted) throw abortError();
  const group = new AbortController();
  const cancel = () => group.abort();
  outer?.addEventListener('abort', cancel, { once:true });
  const { mirrorUrls, requestTimeout } = config;
  const request = (index: number) => withTimeout(requestTimeout, group.signal, async signal =>
  {
    const mirror = mirrorUrls[index];
    const proxy = proxied(config, mirror);
    const start = performance.now();
    const response = await transport(proxy ? config.proxyUrl : mirror.url, {
      signal, credentials:'omit', cache: proxy || config.disableCache ? 'no-store' : 'default',
      ...(proxy ? {
        method:'POST',
        headers:{ 'api-u':mirror.url, 'api-o0':`method=GET, timings=true, timeout=${requestTimeout}`, 'Content-Type':'application/json' },
      } : {}),
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = validate(await response.json());
    return { data, url:mirror.url, proxy, time:Date.now(), elapsed:Math.round(performance.now() - start) };
  });

  async function select()
  {
    if (config.strategy === 'ordered')
    {
      for (let index = 0; index < mirrorUrls.length; index++)
      {
        try { return await request(index); }
        catch { if (group.signal.aborted) throw abortError(); }
      }
      throw new Error('按序请求均未成功');
    }
    const indexes = mirrorUrls.map((_, i) => i);
    if (!config.lastSuccessAt || indexes.length === 1) return Promise.any(indexes.map(request));
    // 让上次有效的源先启动。若很快成功，其他镜像不发生网络请求。
    const preferred = request(config.currentMirrorIndex);
    let timer = 0;
    const headStart = new Promise<undefined>(resolve =>
    {
      timer = window.setTimeout(resolve, Math.min(140, requestTimeout / 4));
    });
    const quick = await Promise.race([preferred.catch(() => undefined), headStart]);
    clearTimeout(timer);
    if (quick) return quick;
    if (group.signal.aborted) throw abortError();
    return Promise.any([preferred, ...indexes.filter(i => i !== config.currentMirrorIndex).map(request)]);
  }

  try
  {
    const result = await select();
    if (outer?.aborted) throw abortError();
    if (config.fallback) void remember(result);
    return result;
  }
  catch
  {
    if (outer?.aborted) throw abortError();
    const cached = config.fallback && await previous(config);
    if (outer?.aborted) throw abortError();
    if (cached) return cached;
    throw new Error('所有镜像均未返回可用的插件索引');
  }
  finally
  {
    outer?.removeEventListener('abort', cancel);
    group.abort();
  }
}
