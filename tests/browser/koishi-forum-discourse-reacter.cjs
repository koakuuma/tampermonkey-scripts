module.exports = (test, assert) => {
  const url = 'https://forum.koishi.xyz/t/topic/17';
  const heart = '#koishi-reacter-heart-button';
  const options = { url, html:'<ul class="icons d-header-icons"></ul><article id="post_7"><nav class="post-controls collapsed"><div class="discourse-reactions-actions"><button class="btn-toggle-reaction-like" onclick="window.count=(window.count||0)+1">demo</button></div></nav></article>' };
  test('按住期间即使按钮被重新绘制也只触发一次', options, async ({ page, requests }) => {
    await page.hover(heart);
    await page.mouse.down();
    await page.waitForFunction(() => window.count === 1);
    await page.evaluate(() => { const nav=document.querySelector('nav'); nav.replaceWith(nav.cloneNode(true)); });
    await page.waitForTimeout(760);
    await page.mouse.up();
    assert.equal(await page.evaluate(() => count), 1);
    assert.equal(requests.length, 1);
    assert.equal(await page.locator('.tm-reaction-status').count(), 0);
  });
  test('拖离、失焦不跳转也不处理', options, async ({ page, requests }) => {
    await page.hover(heart);
    await page.mouse.down();
    await page.mouse.move(550, 400);
    await page.mouse.up();
    await page.hover(heart);
    await page.mouse.down();
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.waitForTimeout(600);
    await page.mouse.up();
    assert.equal(await page.evaluate(() => window.count || 0), 0);
    assert.equal(requests.length, 1);
  });
  test('短按仅导航到未读列表', options, async ({ page, requests }) => {
    await page.locator(heart).click({ noWaitAfter:true });
    await page.waitForTimeout(120);
    assert.equal(requests.length, 2);
    assert.match(requests[1], /\/search\?q=in%3Aunseen/);
  });
  test('触屏取消不进入未读页也不提交互动', {...options, touch:true}, async ({page, requests, context}) => {
    const box = await page.locator(heart).boundingBox();
    const client = await context.newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{x:box.x+16,y:box.y+16}] });
    await client.send('Input.dispatchTouchEvent', { type:'touchCancel', touchPoints:[] });
    await page.waitForTimeout(620);
    assert.equal(await page.evaluate(() => window.count || 0), 0);
    assert.equal(requests.length, 1);
    assert.equal(await page.locator('.tm-reaction-status').count(), 0);
  });
  test('同一话题滚动换楼层只处理新增帖子，切到其他话题时停止', options, async ({page}) => {
    await page.hover(heart);
    await page.mouse.down();
    await page.waitForFunction(() => window.count === 1);
    await page.evaluate(() => {
      history.replaceState(null,'','/t/topic/17/8');
      const next = document.querySelector('article').cloneNode(true);
      next.id = 'post_8';
      document.querySelector('.discourse-reactions-actions').classList.add('has-reacted');
      document.body.append(next);
    });
    await page.waitForFunction(() => window.count === 2);
    assert.match(await page.locator('.tm-reaction-status').innerText(), /已确认 1 · 待确认 1/);
    await page.evaluate(() => {
      history.replaceState(null,'','/t/topic/18');
      const next = document.querySelector('#post_8').cloneNode(true);
      next.id = 'post_9';
      document.body.append(next);
    });
    await page.locator('.tm-reaction-status').waitFor({state:'detached'});
    await page.mouse.up();
    assert.equal(await page.evaluate(() => window.count), 2);
  });
};
