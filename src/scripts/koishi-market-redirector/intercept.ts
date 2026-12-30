import { type Config, isWebURL, proxied, saveLastSuccess, syncConfig } from './config';
import { loadRegistry, type Snapshot } from './registry';

export function installRedirect(config: Config, onData: (result: Snapshot) => void)
{
  const disconnect = syncConfig(config);
  window.addEventListener('pagehide', event => { if (!event.persisted) disconnect(); });
  const trim = (path: string) => path.endsWith('/') ? path.slice(0, -1) : path;
  function matches(input: string | URL)
  {
    try
    {
      const url = new URL(String(input), location.href);
      const source = new URL(isWebURL(config.sourceUrl) ? config.sourceUrl : 'https://' + config.sourceUrl);
      return url.origin === source.origin && trim(url.pathname) === trim(source.pathname);
    }
    catch { return false; }
  }

  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method: string, url: string | URL, ...args: unknown[])
  {
    // XHR 只能在 open 时同步选择直连地址，不把带代理约束的行降级为直连。
    const mirror = config.mirrorUrls[config.currentMirrorIndex];
    if (method.toUpperCase() === 'GET' && matches(url) && mirror && !proxied(config, mirror)) url = mirror.url;
    Reflect.apply(originalOpen, this, [method, url, ...args]);
  };

  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async (input, init) =>
  {
    const req = input instanceof Request ? input : undefined;
    const url = req ? req.url : String(input);
    if ((init?.method || req?.method || 'GET').toUpperCase() !== 'GET' || !matches(url))
      return fetchOriginal(input, init);
    const snapshot = { ...config };
    const result = await loadRegistry(snapshot, fetchOriginal, init?.signal ?? req?.signal);
    // 旧请求不能覆盖请求中途刚保存的配置。
    if (config.mirrorUrls === snapshot.mirrorUrls)
    {
      if (!result.cached && result.time >= config.lastSuccessAt)
      {
        config.currentMirrorIndex = snapshot.mirrorUrls.findIndex(row => row.url === result.url && proxied(config, row) === result.proxy);
        if (config.currentMirrorIndex < 0) config.currentMirrorIndex = 0;
        config.lastSuccessAt = result.time;
        saveLastSuccess(config);
      }
      onData(result);
    }
    return new Response(JSON.stringify(result.data), { headers:{ 'Content-Type':'application/json' } });
  };

  // 某些隐私设置下读取 serviceWorker 属性就会抛错。
  try
  {
    navigator.serviceWorker?.addEventListener('message', event =>
    {
      if (event.data?.type !== 'FETCH' || !matches(event.data.url) ||
          (event.data.method && event.data.method !== 'GET')) return;
      const mirror = config.mirrorUrls[config.currentMirrorIndex];
      if (mirror && !proxied(config, mirror)) event.data.url = mirror.url;
    });
  }
  catch { /* 不影响 fetch 和设置入口。 */ }
}
