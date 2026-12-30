export type GalleryImage = { url: string; image: HTMLImageElement };

const placeholders = ['placeholder', 'loading', 'transparent', 'blank'];
const transforms = ['x-oss-process=image', 'imagemogr2/', 'imageview2/', 'x-image-process='];

function placeholder(part: string)
{
  return placeholders.some(name => part === name ||
    (part.startsWith(name) && '._-'.indexOf(part.charAt(name.length)) !== -1));
}

// 分隔片段后原样保留签名、空格编码及重复参数，避免重新序列化使签名失效。
function restoreOriginal(url: URL)
{
  const hashAt = url.href.indexOf('#');
  const base = hashAt < 0 ? url.href : url.href.slice(0, hashAt);
  const start = base.indexOf('?');
  if (start < 0) return url.href;
  const parts = base.slice(start + 1).split('&');
  const keep = parts.filter(part => !transforms.some(prefix => part.toLowerCase().startsWith(prefix)));
  if (keep.length === parts.length) return url.href;
  return base.slice(0, start) + (keep.length ? '?' + keep.join('&') : '') + url.hash;
}

export function originalImage(image: HTMLImageElement, site: 'bili' | 'mhy')
{
  const sources = [image.dataset.original, image.dataset.src, image.dataset.lazySrc, image.dataset.url,
    image.getAttribute('src'), image.currentSrc];
  for (const source of sources)
  {
    if (!source?.trim() || source.startsWith('#')) continue;
    let url: URL;
    try { url = new URL(source, image.baseURI); }
    catch { continue; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
    const parts = url.pathname.toLowerCase().split('/');
    if (parts.some(placeholder)) continue;
    if (site === 'mhy') return restoreOriginal(url);
    if (parts.some(part => ['face','garb','emote','emoji'].indexOf(part) !== -1)) continue;
    const suffix = url.pathname.lastIndexOf('@');
    if (suffix > url.pathname.lastIndexOf('/')) url.pathname = url.pathname.slice(0, suffix);
    return url.href;
  }
  return '';
}

export function uniqueImages(images: GalleryImage[])
{
  const seen = new Set<string>();
  return images.filter(({ url }) =>
  {
    if (!url || seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}

export function imageList(urls: string[], markdown = false)
{
  return markdown ? urls.map((url, i) => `![图片 ${i + 1}](<${url}>)`).join('\n\n') : urls.join('\n');
}
