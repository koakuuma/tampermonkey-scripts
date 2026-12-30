import { originalImage } from '../../runtime/images';

export function convertArticleToMarkdown(): string
{
  const title = (document.querySelector('.opus-module-title__text') as HTMLElement)?.innerText ||
    (document.querySelector('.title') as HTMLElement)?.innerText || 'Untitled';
  let markdown = `# ${title}\n\n`;

  const authorEl = document.querySelector('.opus-module-author__name');
  const pubDateEl = document.querySelector('.opus-module-author__pub__text');
  if (authorEl)
  {
    markdown += `> 作者：${authorEl.textContent}\n`;
  }
  if (pubDateEl)
  {
    markdown += `> ${pubDateEl.textContent}\n`;
  }
  if (authorEl || pubDateEl)
  {
    markdown += '\n';
  }

  const articleContainer = document.querySelector('.opus-module-content') ||
    document.querySelector('#article-content');
  if (!articleContainer) throw new Error('没有找到文章正文');

  const processInlines = (element: Element): string =>
  {
    let content = '';
    for (const child of element.childNodes)
    {
      if (child.nodeType === Node.TEXT_NODE)
      {
        content += child.textContent;
      } else if (child.nodeType === Node.ELEMENT_NODE)
      {
        const childEl = child as Element;
        if (childEl.matches('[data-tm-ui], .image-overlay')) continue;
        const tagName = childEl.tagName.toLowerCase();
        const innerContent = processInlines(childEl);

        if (innerContent.trim() === '' && !['br', 'img'].includes(tagName))
        {
          continue;
        }

        switch (tagName)
        {
          case 'strong':
          case 's':
          case 'em':
          case 'i': {
            const marker = { strong: '**', s: '~~', em: '*', i: '*' }[tagName] || '';
            const leadSpace = innerContent.match(/^\s*/)?.[0] || '';
            const trailSpace = innerContent.match(/\s*$/)?.[0] || '';
            const trimmed = innerContent.trim();

            if (trimmed)
            {
              const finalLeadSpace = leadSpace.length > 0 ? leadSpace : ' ';
              const finalTrailSpace = trailSpace.length > 0 ? trailSpace : ' ';
              content += `${finalLeadSpace}${marker}${trimmed}${marker}${finalTrailSpace}`;
            } else
            {
              content += innerContent;
            }
            break;
          }
          case 'a':
            if (childEl.querySelector('img'))
            {
              content += innerContent;
            } else
            {
              content += `[${innerContent}](${(childEl as HTMLAnchorElement).href})`;
            }
            break;
          case 'br':
            content += '  \n';
            break;
          case 'img': {
            const src = originalImage(childEl as HTMLImageElement, 'bili');
            if (src)
            {
              content += `<center><img src="${src}" alt="${((childEl as HTMLImageElement).alt || 'image').replace(/"/g, '&quot;')}" referrerpolicy="no-referrer"></center>`;
            }
            break;
          }
          case 'p':
          case 'span':
          case 'div':
          default:
            content += innerContent;
            break;
        }
      }
    }
    return content;
  };

  for (const node of articleContainer.children)
  {
    const tagName = node.tagName.toLowerCase();
    if (node.matches('[data-tm-ui], .image-overlay')) continue;
    const nodeContent = processInlines(node).replace(/\*\*\s*\*\*/g, '');

    switch (tagName)
    {
      case 'h1':
        markdown += `## ${nodeContent}\n\n`;
        break;
      case 'h2':
        markdown += `### ${nodeContent}\n\n`;
        break;
      case 'h3':
        markdown += `#### ${nodeContent}\n\n`;
        break;
      case 'h4':
        markdown += `##### ${nodeContent}\n\n`;
        break;
      case 'h5':
      case 'h6':
        markdown += `###### ${nodeContent}\n\n`;
        break;
      case 'p':
        if (nodeContent.trim() === '')
        {
          if (!markdown.endsWith('\n\n') && !markdown.endsWith('\n'))
          {
            markdown += '\n';
          }
        } else
        {
          if ((node as HTMLElement).style.textAlign === 'center')
          {
            markdown += `<center>${nodeContent}</center>\n\n`;
          } else
          {
            markdown += `${nodeContent}\n\n`;
          }
        }
        break;
      case 'figure':
        if (node.classList.contains('opus-para-line'))
        {
          markdown += '---\n\n';
        } else
        {
          if (nodeContent.trim())
          {
            markdown += `${nodeContent}\n\n`;
          }
        }
        break;
      case 'div':
        if (nodeContent.trim())
        {
          markdown += `${nodeContent}\n\n`;
        }
        break;
      case 'ul': {
        let listContent = '';
        for (const li of node.querySelectorAll('li'))
        {
          listContent += `- ${processInlines(li).replace(/\*\*\s*\*\*/g, '')}\n`;
        }
        markdown += `${listContent}\n`;
        break;
      }
      default:
        if (nodeContent.trim())
        {
          markdown += `${nodeContent}\n\n`;
        }
        break;
    }
  }
  return markdown.replace(/(\n{3,})/g, '\n\n').trim();
}
