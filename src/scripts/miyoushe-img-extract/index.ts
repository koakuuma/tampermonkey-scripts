import { sheet } from '../../ui/base';
import { controls } from '../../ui/controls';
import { ready, observeLayout } from '../../runtime/dom';
import { originalImage } from '../../runtime/images';
import { imageActions } from '../../ui/image-actions';

ready(() =>
{
  const button = document.createElement('button');
  button.textContent = '提取图片链接';
  button.id = 'mhy-extract-links';
  button.type = 'button';
  controls(button, '#6756bb');
  sheet('tm-mhy', `
    #mhy-extract-links { position:fixed;top:70px;left:clamp(12px,calc(15% - 62px),200px);z-index:1000;
      border-radius:24px;padding:12px 20px;box-shadow:0 5px 18px #53489c40;background:#53489c;
      color:#fff;border:0;font:600 14px/1.5 var(--tm-font); }
    @media(max-width:600px){ #mhy-extract-links {top:auto;bottom:calc(18px + env(safe-area-inset-bottom))} }
  `);
  button.onclick = () =>
  {
    const images = Array.from(document.querySelectorAll<HTMLImageElement>('.mhy-img-article img'));
    imageActions(button, images.map(image => ({ image, url:originalImage(image, 'mhy') })), 'miyoushe_img_urls.txt');
  };
  const disconnect = observeLayout(document.body, () =>
  {
    if (!document.querySelector('.mhy-img-article')) button.remove();
    else if (!button.isConnected) document.body.append(button);
  });
  window.addEventListener('pagehide', event => { if (!event.persisted) disconnect(); });
});
