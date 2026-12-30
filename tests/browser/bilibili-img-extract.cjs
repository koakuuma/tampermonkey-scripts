module.exports = (test, assert) => {
  const html = '<div class="side-toolbar__box"></div><div class="opus-module-content"><div class="opus-para-pic"><img src="/one.jpg@100w.webp"></div></div>';
  const init = () => {
    window.saved=[];
    window.copied=[];
    URL.createObjectURL = value => { window.blob=value; return 'blob:demo'; };
    HTMLAnchorElement.prototype.click = function () { saved.push({name:this.download,blob}); };
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{
      if(window.deny) throw new Error('rejected');
      copied.push(value);
    }}});
  };
  const options = {
    html,init,url:'https://www.bilibili.com/opus/22',
    route:r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="90" height="50"/>'}),
  };
  test('已有图片、延迟挂载、去重、手动选择和拒绝剪贴板', options,async ({page})=>{
    assert.equal(await page.locator('.image-checkbox').count(),1);
    await page.evaluate(()=>{
      window.deny=true;
      document.querySelector('.opus-module-content').insertAdjacentHTML('beforeend',
        '<div class="opus-para-pic"><img data-src="/two.jpg"></div><div class="opus-para-pic"><img src="/one.jpg"></div>');
    });
    await page.waitForFunction(()=>document.querySelectorAll('.image-checkbox').length===3);
    await page.click('#btn002');
    assert.match(await page.locator('[role=alert]').textContent(),/剪贴板/);
    assert.ok(await page.isEnabled('#btn002'));
    assert.doesNotMatch(await page.locator('#btn002').getAttribute('title'),/已复制/);
    await page.evaluate(()=>{window.deny=false;});
    await page.click('#btn002');
    assert.equal(await page.evaluate(()=>copied[0]),'https://www.bilibili.com/one.jpg\nhttps://www.bilibili.com/two.jpg');
    await page.locator('.image-checkbox').first().click();
    await page.click('#btn002');
    assert.equal(await page.evaluate(()=>copied[1]),'https://www.bilibili.com/two.jpg');
    await page.click('#btn005');
    await page.getByText('反选',{exact:true}).click();
    await page.getByText('复制 Markdown',{exact:true}).click();
    assert.match(await page.evaluate(()=>copied[2]),/^!\[图片 1\].*one\.jpg/);
    assert.doesNotMatch(await page.evaluate(()=>copied[2]),/two\.jpg/);
  });
  test('图组追加和删除时切换覆盖层，相关动态和评论不混入正文', options, async ({page}) => {
    await page.evaluate(() => {
      document.querySelector('.opus-para-pic').insertAdjacentHTML('beforeend','<img src="/two.jpg">');
      document.body.insertAdjacentHTML('beforeend','<div class="dyn-card-opus__pics"><img src="/other.jpg"></div>');
      document.querySelector('.opus-module-content').insertAdjacentHTML('beforeend','<div class="reply-list"><img src="/comment.jpg"></div>');
    });
    await page.waitForFunction(() => document.querySelectorAll('.tm-inline-check').length === 2);
    assert.equal(await page.locator('.image-overlay').count(),0);
    await page.click('#btn002');
    assert.equal(await page.evaluate(()=>copied[0]),'https://www.bilibili.com/one.jpg\nhttps://www.bilibili.com/two.jpg');
    await page.locator('.opus-para-pic img').last().evaluate(img=>img.remove());
    await page.waitForFunction(() => document.querySelectorAll('.image-overlay').length === 1);
  });
  test('动态详情支持初始选择与原图复制', {...options,url:'https://t.bilibili.com/22',
    html:'<div class="side-toolbar__box"></div><div class="dyn-card-opus__pics"><img data-src="/a.jpg"></div>'},
    async ({page})=>{
      await page.click('#btn002');
      assert.equal(await page.evaluate(()=>copied[0]),'https://t.bilibili.com/a.jpg');
      assert.equal(await page.locator('.image-checkbox').count(),1);
    });
  test('旧专栏导出链接及正文 Markdown 不含控件', {...options,url:'https://www.bilibili.com/read/cv17',
    html:'<div class="side-toolbar"></div><h1 class="title">测试文章</h1><div id="article-content"><p>第一段</p><p class="normal-img"><img data-src="//img.invalid/a.png@20w" class="normal-img"></p></div>'},
    async ({page})=>{
      await page.click('#btn001');
      await page.click('#btn004');
      const downloads=await page.evaluate(async()=>Promise.all(saved.map(async d=>[d.name,await d.blob.text()])));
      assert.deepEqual(downloads[0],['bili_img_urls.read.cv17.txt','https://img.invalid/a.png']);
      assert.equal(downloads[1][0],'测试文章.md');
      assert.match(downloads[1][1],/第一段[\s\S]+img\.invalid\/a\.png/);
      assert.doesNotMatch(downloads[1][1],/✓|20w/);
    });
  test('个人动态按帖子隔离，页面替换后无重复工具栏', {...options,url:'https://space.bilibili.com/1/dynamic',
    html:'<aside class="side-toolbar"></aside>'+['first','second'].map(id=>'<div class="bili-dyn-list__item"><div class="bili-album"><img src="/'+id+'.png"></div><div class="bili-dyn-item__footer"><button>原按钮</button></div></div>').join('')},
    async ({page})=>{
      await page.locator('[data-action="1"]').nth(1).click();
      assert.equal(await page.evaluate(()=>copied[0]),'https://space.bilibili.com/second.png');
      await page.evaluate(()=>{document.querySelector('.bili-dyn-item__footer').innerHTML='<span>新工具栏</span>';});
      await page.waitForFunction(()=>document.querySelectorAll('.tm-bili-tools').length===2);
      await page.locator('[data-action="1"]').first().click();
      assert.equal(await page.evaluate(()=>copied[1]),'https://space.bilibili.com/first.png');
    });
  test('503 不保存错误页，成功项不重复下载', {...options,html:html.replace('</div></div>','</div><div class="opus-para-pic"><img src="/two.jpg"></div></div>')},async ({page})=>{
    await page.evaluate(()=>{
      window.calls=[];
      window.fetch=async url=>{
        calls.push(url);
        if(url.endsWith('two.jpg')&&calls.length===2) return new Response('maintenance',{status:503});
        return new Response('demo',{headers:{'Content-Type':'image/jpeg'}});
      };
    });
    await page.click('#btn003');
    await page.waitForSelector('.tm-bili-retry');
    assert.equal(await page.evaluate(()=>saved.length),1);
    await page.click('.tm-bili-retry');
    await page.waitForFunction(()=>saved.length===2);
    assert.deepEqual(await page.evaluate(()=>calls.map(url=>new URL(url).pathname)),['/one.jpg','/two.jpg','/two.jpg']);
  });
};
