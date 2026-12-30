/** 只解析包名。版本是页面路由的一部分，不能作为包名传给编辑器。 */
export function packageName(path: string): string | null
{
  if (!path.startsWith('/package/')) return null;
  let name = path.slice(9);
  if (name.endsWith('/')) name = name.slice(0, -1);
  try { name = decodeURIComponent(name); }
  catch { return null; }
  const parts = name.split('/');
  const count = name.startsWith('@') ? 2 : 1;
  if (parts.length === count + 2 && parts[count] === 'v' && parts[count + 1]) parts.length = count;
  if (parts.length !== count || !parts[0] || parts[0] === '@' || (count === 2 && !parts[1])) return null;
  return parts.join('/');
}
