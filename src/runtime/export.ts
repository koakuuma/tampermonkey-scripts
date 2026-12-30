/** 浏览器没有通知下载完成的统一接口。这里只保证已请求下载。 */
export function saveBlob(blob: Blob, filename: string)
{
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  try
  {
    document.body.append(link);
    link.click();
  }
  finally
  {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}

export function saveText(text: string, filename: string, type = 'text/plain')
{
  saveBlob(new Blob([text], { type: type + ';charset=utf-8' }), filename);
}

export async function copyText(text: string)
{
  if (!navigator.clipboard?.writeText) throw new Error('当前页面不支持复制，请改用下载');
  try { await navigator.clipboard.writeText(text); }
  catch { throw new Error('无法写入剪贴板，请允许复制或改用下载'); }
}

export function errorText(error: unknown)
{
  return error instanceof Error ? error.message : '操作失败，请重试';
}
