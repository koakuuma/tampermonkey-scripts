export const labels = {
  caches: 'Cache Storage 缓存',
  indexedDB: 'IndexedDB 数据库',
  localStorage: '本地存储',
  sessionStorage: '会话存储',
  cookies: '网页可读 Cookie',
};
export type Category = keyof typeof labels;
export const categories = Object.keys(labels) as Category[];

export function cookieNames()
{
  return document.cookie.split(';').map(entry => entry.split('=')[0].trim()).filter(Boolean);
}

async function databases()
{
  if (typeof indexedDB === 'undefined' || !indexedDB.databases) throw new Error('浏览器不支持枚举数据库');
  const entries = await indexedDB.databases();
  if (entries.some(db => db.name === undefined)) throw new Error('有数据库无法识别');
  return entries.map(db => db.name!);
}

export async function inspect(key: Category)
{
  if (key === 'indexedDB') return { count: (await databases()).length };
  if (key === 'caches') return { count: (await caches.keys()).length };
  if (key === 'cookies') return { count: cookieNames().length, bytes: document.cookie.length * 2 };
  const store = window[key];
  let bytes = 0;
  for (let i = 0; i < store.length; i++)
  {
    const name = store.key(i);
    if (name !== null) bytes += 2 * (name.length + (store.getItem(name)?.length || 0));
  }
  return { count: store.length, bytes };
}

export function exportData(selected: Category[], summary: object)
{
  const data: Record<string, unknown> = {
    origin: location.origin,
    timestamp: new Date().toISOString(),
    summary,
    included: selected,
  };
  for (const key of selected)
  {
    if (key === 'cookies') data.cookies = document.cookie;
    else if (key === 'localStorage' || key === 'sessionStorage') data[key] = { ...window[key] };
  }
  return data;
}

function deleteDatabase(name: string, waiting: () => void): Promise<boolean>
{
  return new Promise(resolve =>
  {
    const request = indexedDB.deleteDatabase(name);
    // blocked 并不会取消请求。等最终事件，避免仍有连接时误报成功。
    const slow = window.setTimeout(waiting, 8000);
    request.onblocked = waiting;
    request.onerror = () => { clearTimeout(slow); resolve(false); };
    request.onsuccess = () => { clearTimeout(slow); resolve(true); };
  });
}

export async function clearCategory(key: Category, waiting: () => void)
{
  if (key === 'localStorage' || key === 'sessionStorage')
  {
    const store = window[key];
    const total = store.length;
    store.clear();
    return { total, failed: store.length };
  }
  if (key === 'cookies')
  {
    const names = cookieNames();
    for (const name of new Set(names))
    {
      const expired = name + '=; Max-Age=0; Path=/';
      document.cookie = expired;
      document.cookie = expired + '; Domain=' + location.hostname;
    }
    const remaining = new Set(cookieNames());
    return { total: names.length, failed: names.filter(name => remaining.has(name)).length };
  }
  const names = key === 'caches' ? await caches.keys() : await databases();
  const outcomes = await Promise.all(names.map(async name =>
  {
    try { return key === 'caches' ? await caches.delete(name) : await deleteDatabase(name, waiting); }
    catch { return false; }
  }));
  return { total: names.length, failed: outcomes.filter(ok => !ok).length };
}
