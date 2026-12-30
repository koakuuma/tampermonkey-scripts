import parse from 'json5/lib/parse';
import { abortError, request } from '../../runtime/request';

interface SidebarLeaf {
  href: string;
  title: string;
  groups: string[];
}

export interface DownloadRecord {
  title: string;
  folders: string[];
  outputPath: string;
  url: string;
}

interface AppPage {
  regularPath: string;
  relativePath: string;
  title?: string;
}

interface SidebarGroup {
  title?: string;
  path?: string;
  children?: SidebarItem[];
}

type SidebarItem = string | SidebarGroup | [string, string] | SidebarItem[];

interface SidebarWalkLeaf {
  rel: string;
  base: string;
  folders: string[];
  titleOverride?: string;
}

interface SidebarWalkOutput {
  leaves: SidebarWalkLeaf[];
  unknown: unknown[];
}

export const ROOT_FOLDER = 'QQ机器人开发文档';

function sanitizeName(name: string)
{
  const value = String(name || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ')
    .trim().slice(0, 100).replace(/^[. ]+|[. ]+$/g, '');
  if (!value) return '未命名';
  return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(value) ? '_' + value : value;
}

function extractBalanced(text: string, openIndex: number, openChar: string, closeChar: string): string | null
{
  if (openIndex < 0) return null;

  let depth = 0;
  let inString = false;
  let quote = '';
  let escaped = false;

  for (let i = openIndex; i < text.length; i += 1)
  {
    const char = text[i];

    if (inString)
    {
      if (escaped)
      {
        escaped = false;
      }
      else if (char === '\\')
      {
        escaped = true;
      }
      else if (char === quote)
      {
        inString = false;
      }
      continue;
    }

    if (char === '"' || char === "'" || char === '`')
    {
      inString = true;
      quote = char;
      continue;
    }

    if (char === openChar)
    {
      depth += 1;
    }
    else if (char === closeChar)
    {
      depth -= 1;
      if (depth === 0) return text.slice(openIndex, i + 1);
    }
  }

  return null;
}

function literal<T>(text: string, marker: RegExp, start: string, end: string, accept: (value: T) => boolean): T
{
  // 同名字段也可能属于路由或主题配置，只接受指向开发文档的静态数据。
  while (marker.exec(text))
  {
    const data = extractBalanced(text, marker.lastIndex - 1, start, end);
    if (!data || !data.includes('develop/api-v2/')) continue;
    // 只转换字符串外的压缩布尔值。拒绝函数、引用和执行表达式。
    const normalized = data.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|![01]\b/g,
      word => word === '!0' ? 'true' : word === '!1' ? 'false' : word);
    try
    {
      const value = parse<T>(normalized);
      if (accept(value)) return value;
    }
    catch { /* 继续尝试下一个静态字段，全部失败时回退侧栏。 */ }
  }
  throw new Error('未找到静态文档索引');
}

function isPlainObject(value: unknown): value is Record<string, unknown>
{
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function walkSidebar(items: SidebarItem[], base: string, output: SidebarWalkOutput, groups?: string[]): SidebarWalkOutput
{
  const currentGroups = groups || [];

  for (const item of items || [])
  {
    if (typeof item === 'string')
    {
      output.leaves.push({
        rel: item,
        base,
        folders: currentGroups.slice()
      });
      continue;
    }

    if (Array.isArray(item))
    {
      if (item.length >= 2 && typeof item[0] === 'string')
      {
        output.leaves.push({
          rel: item[0],
          titleOverride: typeof item[1] === 'string' ? item[1] : undefined,
          base,
          folders: currentGroups.slice()
        });
      }
      else if (Array.isArray(item[0]))
      {
        walkSidebar(item as SidebarItem[], base, output, currentGroups);
      }
      else
      {
        output.unknown.push({ type: 'array', item, groups: currentGroups.slice() });
      }
      continue;
    }

    if (isPlainObject(item))
    {
      const group = item as unknown as SidebarGroup;
      if (Array.isArray(group.children))
      {
        const nextGroups = currentGroups.concat(String(group.title || group.path || ''));
        walkSidebar(group.children, base, output, nextGroups);
      }
      else if (typeof group.path === 'string')
      {
        output.leaves.push({
          rel: group.path,
          titleOverride: group.title,
          base,
          folders: currentGroups.slice()
        });
      }
      else if (typeof group.title === 'string')
      {
        output.unknown.push({ type: 'group-without-children', item, groups: currentGroups.slice() });
      }
      else
      {
        output.unknown.push({ type: 'object', item, groups: currentGroups.slice() });
      }
      continue;
    }

    output.unknown.push({ type: 'other', item, groups: currentGroups.slice() });
  }

  return output;
}

function normalizeRel(rel: string, base: string): string
{
  const value = String(rel);
  if (value.startsWith('develop/api-v2/')) return value;
  if (value.startsWith('/develop/api-v2/')) return value.slice(1);
  if (value.startsWith('/wiki/')) return value.slice(6);
  return base + value;
}

async function expandSidebar(signal: AbortSignal)
{
  for (let i = 0; i < 80; i++)
  {
    if (signal.aborted) throw abortError();
    const arrow = document.querySelector<HTMLElement>('.sidebar-group.collapsable > .sidebar-heading:not(.open) .arrow');
    if (!arrow) return;
    arrow.click();
    await new Promise(resolve => setTimeout(resolve, 30));
  }
}

function collectSidebarLeaves(container: Element, groups: string[], output: SidebarLeaf[]): void
{
  for (const li of Array.from(container.children))
  {
    if (li.tagName !== 'LI') continue;

    const section = Array.from(li.children).find((el) => (
      el.tagName === 'SECTION' && el.classList.contains('sidebar-group')
    ));
    const link = Array.from(li.children).find((el) => (
      el.tagName === 'A' && el.classList.contains('sidebar-link')
    ));

    if (section)
    {
      const heading = Array.from(section.children).find((el) => (
        el.tagName === 'P' && el.classList.contains('sidebar-heading')
      ));
      const childList = Array.from(section.children).find((el) => (
        el.tagName === 'UL' && el.classList.contains('sidebar-group-items')
      ));
      const title = heading ? heading.textContent.trim().replace(/\s+/g, ' ') : '';
      if (childList)
      {
        collectSidebarLeaves(
          childList,
          title ? groups.concat(title) : groups,
          output
        );
      }
    }
    else if (link)
    {
      const href = link.getAttribute('href');
      if (!href) continue;
      output.push({
        href,
        title: link.textContent.trim().replace(/\s+/g, ' '),
        groups: groups.slice()
      });
    }
  }
}

function plan(leaves: SidebarLeaf[])
{
  const paths = new Set<string>();
  const urls = new Set<string>();
  const records: DownloadRecord[] = [];
  for (const leaf of leaves)
  {
    let url: URL;
    try { url = new URL(leaf.href, location.href); }
    catch { continue; }
    if (url.origin !== location.origin || !url.pathname.startsWith('/wiki/develop/api-v2/') || urls.has(url.pathname)) continue;
    urls.add(url.pathname);
    url.hash = '';
    const title = leaf.title || url.pathname.split('/').pop()?.replace(/\.html$/, '') || '未命名';
    const folders = leaf.groups.filter(Boolean).map(sanitizeName);
    const base = [ROOT_FOLDER, ...folders, sanitizeName(title)].join('/');
    let outputPath = base + '.md';
    let n = 2;
    while (paths.has(outputPath.toLowerCase())) outputPath = `${base} (${n++}).md`;
    paths.add(outputPath.toLowerCase());
    records.push({ title, folders, outputPath, url:url.href });
  }
  return records;
}

function readIndex(text: string)
{
  const sidebar = literal<Record<string, SidebarItem[]>>(text, /\bsidebar["']?\s*:\s*\{/g, '{', '}',
    data => Array.isArray(data['/develop/api-v2/']) && data['/develop/api-v2/'].length > 0);
  const isDoc = (page: AppPage) => typeof page?.regularPath === 'string' &&
    typeof page.relativePath === 'string' && page.relativePath.startsWith('develop/api-v2/');
  const pages = literal<AppPage[]>(text, /\bpages["']?\s*:\s*\[/g, '[', ']', data => data.some(isDoc));
  const byPath = new Map(pages.filter(isDoc)
    .map(page => [page.relativePath, page]));
  const items = sidebar['/develop/api-v2/'];
  const walked = walkSidebar(items, 'develop/api-v2/', { leaves:[], unknown:[] });
  const leaves: SidebarLeaf[] = [];
  for (const leaf of walked.leaves)
  {
    const rel = normalizeRel(leaf.rel, leaf.base);
    const page = byPath.get(rel);
    if (!page?.regularPath) continue;
    const href = page.regularPath.startsWith('/wiki/') ? page.regularPath : '/wiki' + page.regularPath;
    leaves.push({ href, title:page.title || leaf.titleOverride || rel.split('/').pop()?.replace(/\.md$/, '') || '',
      groups:leaf.folders });
  }
  return plan(leaves);
}

export async function discover(signal: AbortSignal)
{
  const app = Array.from(document.scripts).find(s => /\/assets\/js\/app(?:\.[\w-]+)?\.js(?:\?|$)/.test(s.src));
  if (app)
  {
    try
    {
      const text = await request(app.src, 60000, signal, response => response.text());
      const records = readIndex(text);
      if (records.length) return records;
    }
    catch { if (signal.aborted) throw abortError(); }
  }
  await expandSidebar(signal);
  const root = document.querySelector('.sidebar-links');
  if (!root) throw new Error('未找到左侧文档目录，请打开 QQ 机器人开发文档页面。');
  const leaves: SidebarLeaf[] = [];
  collectSidebarLeaves(root, [], leaves);
  const records = plan(leaves);
  if (!records.length) throw new Error('该目录没有可识别的 API v2 开发文档。');
  return records;
}
