/** 站点存储可能被禁用。读取失败时由调用方沿用当前内存值，不记录原始配置。 */
export function readValue(key: string, session = false): string | null
{
  try { return (session ? sessionStorage : localStorage).getItem(key); }
  catch { return null; }
}

export function writeValue(key: string, value: string | null, session = false): boolean
{
  try
  {
    const storage = session ? sessionStorage : localStorage;
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
    return true;
  }
  catch { return false; }
}

export function parseRecord(raw: string | null): Record<string, unknown>
{
  try
  {
    const data = raw && JSON.parse(raw);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  }
  catch { /* 配置损坏时保留原值，用户保存后再替换。 */ }
  return {};
}

export function integer(value: unknown, fallback: number, min: number, max: number)
{
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}

export function flag(value: unknown, fallback: boolean)
{
  return typeof value === 'boolean' ? value : fallback;
}

export function onStorageChange(update: (key: string | null, value: string | null) => void)
{
  function sync(event: StorageEvent)
  {
    try { if (event.storageArea !== localStorage) return; }
    catch { return; }
    update(event.key, event.newValue);
  }
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}
