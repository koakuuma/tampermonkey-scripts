import { sheet } from '../../ui/base';
import { controls } from '../../ui/controls';
import { confirmAction } from '../../ui/dialogs';
import { notice } from '../../ui/notice';

// 米游社帖子图片链接提取
// 提取米游社帖子中的图片链接

(function ()
{
  'use strict';

  function extractAndDownloadUrls()
  {
    // 更新选择器以匹配包含图片的元素
    const imgElements = document.querySelectorAll('div.mhy-img-article img');
    // 提取图片URL并移除查询字符串
    const urls = Array.from(imgElements).map(img =>
    {
      const url = img.getAttribute('src');
      return url ? url.split('?')[0] : '';
    }).filter(url => url !== '');

    if (urls.length === 0)
    {
      notice('没有找到任何图片链接。', 'error');
      return;
    }

    confirmAction('下载图片链接', `找到 ${urls.length} 张图片。将原图链接保存为 TXT 文件。`, '下载链接',
      document.getElementById('mhy-extract-links'), '#53489c', () => downloadUrls(urls));
  }

  function downloadUrls(urls: string[])
  {
    const urlText = urls.join('\n');
    const blob = new Blob([urlText], { type: 'text/plain' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = 'miyoushe_img_urls.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(href);
  }

  function createExtractButton()
  {
    const button = document.createElement('button');
    button.textContent = '提取图片链接';
    button.id = 'mhy-extract-links';
    button.type = 'button';
    controls(button, '#6756bb');
    sheet('tm-mhy', `
      #mhy-extract-links { position:fixed;top:70px;left:clamp(12px,calc(15% - 62px),200px);z-index:1000;
        border-radius:24px;padding:12px 20px;box-shadow:0 5px 18px #53489c40;background:#53489c;
        color:#fff;border:0;font:600 14px/1.4 var(--tm-font); }
    `);
    button.onclick = extractAndDownloadUrls;
    document.body.appendChild(button);
  }

  window.addEventListener('load', createExtractButton);
})();
