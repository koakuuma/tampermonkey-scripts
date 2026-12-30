module.exports = (test, assert) => {
  test('窄屏备用面板可键盘选图，宿主追加节点后仍能用 Esc 关闭', {
    html:'<div class="mhy-img-article"><img data-src="/a"><img data-original="/b"></div>',
    viewport:{width:344,height:660},colorScheme:'dark',reducedMotion:'no-preference',
    init:()=>{HTMLDialogElement.prototype.showModal=undefined;},
  }, async ({page})=>{
    await page.click('#mhy-extract-links');
    await page.waitForSelector('.tm-pictures');
    await page.evaluate(()=>document.body.append(document.createElement('div')));
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('.tm-pictures strong').textContent(),'已选 0 / 2');
    await page.keyboard.press('Escape');
    await page.locator('.tm-pictures').waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>document.activeElement.id),'mhy-extract-links');
    assert.equal(await page.locator('[data-tm-backdrop]').count(),0);
  });
  test('晚注入、图片去重、懒加载地址、保留未知参数与路由切换', {
    html:'<div class="mhy-img-article"><img src="/a.png?x-oss-process=image/resize,w_50"><img src="/a.png"><img data-src="/b.jpg?token=demo%2Ba&amp;imageMogr2/size/5"></div>',
    init:()=>{
      URL.createObjectURL=blob=>{window.output=blob;return 'blob:demo';};
      HTMLAnchorElement.prototype.click=()=>{};
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text;}}});
    },
  }, async ({page})=>{
    await page.click('#mhy-extract-links');
    await page.getByText('下载链接',{exact:true}).click();
    assert.equal(await page.evaluate(()=>output.text()),'https://local.invalid/a.png\nhttps://local.invalid/b.jpg?token=demo%2Ba');
    await page.click('#mhy-extract-links');
    await page.getByText('复制 Markdown',{exact:true}).click();
    assert.match(await page.evaluate(()=>copied),/!\[图片 2\]/);
    await page.evaluate(()=>document.querySelector('.mhy-img-article').remove());
    await page.waitForSelector('#mhy-extract-links',{ state:'detached' });
    await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend','<div class="mhy-img-article"><img data-src="/c"></div>'));
    await page.waitForSelector('#mhy-extract-links');
    assert.equal(await page.locator('#mhy-extract-links').count(),1);
  });
};
