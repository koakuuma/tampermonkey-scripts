import type { DownloadRecord } from './discovery';

export function relativePath(fromFile: string, toFile: string): string
{
  const fromParts = fromFile.split('/');
  const toParts = toFile.split('/');
  const fromDir = fromParts.slice(0, -1);
  let commonLength = 0;

  while (
    commonLength < fromDir.length &&
    commonLength < toParts.length &&
    fromDir[commonLength] === toParts[commonLength]
  )
  {
    commonLength += 1;
  }

  const ups = fromDir.slice(commonLength).map(() => '..');
  return ups.concat(toParts.slice(commonLength)).join('/');
}

function encodeLinkPath(path: string): string
{
  return path.split('/').map((segment) => encodeURIComponent(segment)).join('/');
}

export function escapeMarkdownText(text: string): string
{
  return String(text || '').replace(/([\\`*_[\]])/g, '\\$1');
}

function normalizeInlineText(text: string): string
{
  return String(text || '').replace(/\s+/g, ' ');
}

function encodeTarget(target: string)
{
  return target.replace(/\(/g, '%28').replace(/\)/g, '%29');
}

function imageMarkdown(img: HTMLImageElement)
{
  const src = img.getAttribute('src');
  const alt = escapeMarkdownText(img.getAttribute('alt') || '');
  return src ? `![${alt}](${encodeTarget(src)})` : '';
}

function fenceFor(code: string, minimum: number)
{
  let size = minimum;
  for (const run of code.match(/`+/g) || []) size = Math.max(size, run.length + 1);
  return '`'.repeat(size);
}

function inlineMarkdown(node: Node, listItem = false): string
{
  let result = '';

  for (const child of node.childNodes)
  {
    if (child.nodeType === Node.TEXT_NODE)
    {
      result += escapeMarkdownText(normalizeInlineText(child.nodeValue || ''));
      continue;
    }

    if (child.nodeType !== Node.ELEMENT_NODE) continue;

    const element = child as Element;
    const tag = element.tagName;

    if (listItem && (tag === 'UL' || tag === 'OL')) continue;
    if (listItem && tag === 'P') result += inlineMarkdown(element).trim() + ' ';
    else if (tag === 'STRONG' || tag === 'B')
    {
      result += `**${inlineMarkdown(element).trim()}**`;
    }
    else if (tag === 'EM' || tag === 'I')
    {
      result += `*${inlineMarkdown(element).trim()}*`;
    }
    else if (tag === 'CODE')
    {
      if (element.closest('pre')) continue;
      const code = element.textContent || '';
      const fence = fenceFor(code, 1);
      const space = code.startsWith('`') || code.endsWith('`') ? ' ' : '';
      result += fence + space + code + space + fence;
    }
    else if (tag === 'A')
    {
      if (element.classList.contains('header-anchor')) continue;
      const text = inlineMarkdown(element).trim();
      const href = element.getAttribute('href') || '';
      result += href ? `[${text.replace(/\s*\(opens new window\)\s*$/, '')}](${href})` : text;
    }
    else if (tag === 'IMG')
    {
      result += imageMarkdown(element as HTMLImageElement);
    }
    else if (tag === 'BR')
    {
      result += '\n';
    }
    else if (tag === 'DEL' || tag === 'S')
    {
      result += `~~${inlineMarkdown(element).trim()}~~`;
    }
    else if (tag === 'SUP')
    {
      result += `^${inlineMarkdown(element).trim()}^`;
    }
    else if (tag === 'SUB')
    {
      result += `~${inlineMarkdown(element).trim()}~`;
    }
    else
    {
      result += inlineMarkdown(element);
    }
  }

  return result;
}

function listMarkdown(list: HTMLElement, indentLevel?: number): string
{
  const level = indentLevel || 0;
  const ordered = list.tagName === 'OL';
  const lines: string[] = [];
  let itemNumber = 1;

  for (const li of Array.from(list.children))
  {
    if (li.tagName !== 'LI') continue;

    // 处理列表项本身，保留直接嵌套的链接、行内代码、图片和强调。
    const nestedLists = li.querySelectorAll<HTMLElement>(':scope > ul, :scope > ol');
    const content = inlineMarkdown(li, true).trim();
    const indent = '  '.repeat(level);
    const marker = ordered ? `${itemNumber}.` : '-';
    lines.push(`${indent}${marker} ${content}`);

    for (const nestedList of nestedLists)
    {
      lines.push(listMarkdown(nestedList, level + 1));
    }

    if (ordered) itemNumber += 1;
  }

  return lines.join('\n');
}

function tableMarkdown(table: HTMLTableElement): string
{
  const rows = Array.from(table.querySelectorAll('tr'));
  if (!rows.length) return '';

  const normalizedRows = rows.map((row) => (
    Array.from(row.children)
      .filter((cell) => cell.tagName === 'TH' || cell.tagName === 'TD')
      .map((cell) => inlineMarkdown(cell).trim().replace(/\|/g, '\\|'))
  ));

  const columnCount = Math.max(...normalizedRows.map((row) => row.length));
  if (!columnCount) return '';

  const fillRow = (row: string[]) => {
    while (row.length < columnCount) row.push('');
    return row.slice(0, columnCount);
  };

  const header = fillRow(normalizedRows[0]);
  const bodyRows = normalizedRows.slice(1).map(fillRow);
  const lines: string[] = [];

  lines.push(`| ${header.join(' | ')} |`);
  lines.push(`| ${header.map(() => '---').join(' | ')} |`);
  for (const row of bodyRows)
  {
    lines.push(`| ${row.join(' | ')} |`);
  }

  return lines.join('\n');
}

function codeBlockMarkdown(pre: HTMLPreElement): string
{
  const code = pre.querySelector('code');
  const text = (code ? code.textContent : pre.textContent || '').replace(/\n$/, '');
  let language = '';

  if (code)
  {
    const match = String(code.className || '').match(/language-([\w-]+)/);
    language = match ? match[1] : '';
  }

  const fence = fenceFor(text, 3);
  return fence + language + '\n' + text + '\n' + fence;
}

function customBlockMarkdown(div: HTMLElement): string
{
  const clone = div.cloneNode(true) as HTMLElement;
  const titleElement = clone.querySelector('.custom-block-title');
  const title = titleElement ? titleElement.textContent.trim() : '';
  if (titleElement) titleElement.remove();

  const body = blockMarkdown(clone).trim();
  if (!title && !body) return '';

  const lines: string[] = [];
  if (title) lines.push(`> **${title}**`);
  body.split('\n').forEach((line) => lines.push(`> ${line}`));
  return lines.join('\n');
}

function blockMarkdown(element: Element): string
{
  const lines: string[] = [];

  for (const child of element.childNodes)
  {
    if (child.nodeType === Node.TEXT_NODE)
    {
      const text = (child.nodeValue || '').trim();
      if (text) lines.push(text);
      continue;
    }

    if (child.nodeType !== Node.ELEMENT_NODE) continue;

    const childElement = child as HTMLElement;
    const tag = childElement.tagName;

    if (/^H[1-6]$/.test(tag))
    {
      const text = inlineMarkdown(childElement).trim();
      if (text) lines.push(`${'#'.repeat(Number(tag[1]))} ${text}`);
    }
    else if (tag === 'P')
    {
      const text = inlineMarkdown(childElement).trim();
      if (text) lines.push(text);
    }
    else if (tag === 'BLOCKQUOTE')
    {
      const text = blockMarkdown(childElement).trim();
      if (text) lines.push(text.split('\n').map((line) => `> ${line}`).join('\n'));
    }
    else if (tag === 'UL' || tag === 'OL')
    {
      lines.push(listMarkdown(childElement, 0));
    }
    else if (tag === 'TABLE')
    {
      lines.push(tableMarkdown(childElement as HTMLTableElement));
    }
    else if (tag === 'PRE')
    {
      lines.push(codeBlockMarkdown(childElement as HTMLPreElement));
    }
    else if (tag === 'A')
    {
      const href = childElement.getAttribute('href');
      const text = inlineMarkdown(childElement).trim();
      lines.push(href ? '[' + text + '](' + href + ')' : text);
    }
    else if (tag === 'IMG')
    {
      const imageText = imageMarkdown(childElement as HTMLImageElement);
      if (imageText) lines.push(imageText);
    }
    else if (tag === 'FIGURE')
    {
      const image = childElement.querySelector('img');
      if (image)
      {
        const imageText = imageMarkdown(image);
        const caption = childElement.querySelector('figcaption');
        if (caption)
        {
          lines.push(`${imageText}\n*${inlineMarkdown(caption).trim()}*`);
        }
        else
        {
          lines.push(imageText);
        }
      }
      else
      {
        const text = blockMarkdown(childElement).trim();
        if (text) lines.push(text);
      }
    }
    else if (tag === 'DIV' && /custom-block/.test(childElement.className || ''))
    {
      lines.push(customBlockMarkdown(childElement));
    }
    else if (tag === 'HR')
    {
      lines.push('---');
    }
    else
    {
      const text = blockMarkdown(childElement).trim();
      if (text) lines.push(text);
    }
  }

  return lines.filter(Boolean).join('\n\n');
}

function resolve(raw: string | null, pageUrl: string)
{
  if (!raw) return;
  try
  {
    const url = new URL(raw, pageUrl);
    if (['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol)) return url;
  }
  catch { /* 单个坏链接不影响其余正文。 */ }
}

function linkTarget(link: URL, current: DownloadRecord, successful: Map<string, string>)
{
  const address = new URL(current.url);
  const local = link.origin === address.origin && !link.search && successful.get(link.pathname);
  if (!local) return link.href;
  if (local === current.outputPath && link.hash) return link.hash;
  return encodeLinkPath(relativePath(current.outputPath, local)) + link.hash;
}

export type PreparedPage = { text: string; links: URL[]; marker: string };

export function preparePage(html: string, pageUrl: string): PreparedPage
{
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const body = doc.querySelector('.theme-default-content') || doc.querySelector('main');
  if (!body) throw new Error('页面没有正文');
  body.querySelectorAll('script,style,noscript,.header-anchor,.sr-only').forEach(node => node.remove());
  for (const img of body.querySelectorAll('img'))
  {
    const raw = img.dataset.src || img.dataset.original || img.dataset.lazySrc || img.dataset.url || img.getAttribute('src');
    const url = resolve(raw, pageUrl);
    if (url && ['https:', 'http:'].includes(url.protocol)) img.setAttribute('src', url.href);
    else img.removeAttribute('src');
  }

  // 先转换正文。只标记真实链接，避免误改代码块中演示用的 Markdown。
  let marker = '\uE000tm';
  while (html.includes(marker) || body.textContent.includes(marker)) marker += 'x';
  const links: URL[] = [];
  for (const anchor of body.querySelectorAll('a[href]'))
  {
    const url = resolve(anchor.getAttribute('href'), pageUrl);
    if (url) anchor.setAttribute('href', marker + links.push(url) + '\uE001');
    else anchor.removeAttribute('href');
  }
  let text = blockMarkdown(body).trim();
  if (!text) throw new Error('页面正文为空');
  const heading = body.querySelector('h1');
  if (heading && !/^#\s/.test(text)) text = '# ' + heading.textContent.trim() + '\n\n' + text;
  return { text:text + '\n', links, marker };
}

export function renderPage(page: PreparedPage, record: DownloadRecord, successful: Map<string, string>)
{
  return page.text.replace(/\uE000tmx*(\d+)\uE001/g, (original, index) =>
  {
    if (!original.startsWith(page.marker)) return original;
    const url = page.links[Number(index) - 1];
    return url ? encodeTarget(linkTarget(url, record, successful)) : original;
  });
}
