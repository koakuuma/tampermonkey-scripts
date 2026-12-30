module.exports = (test, assert) => {
  const init = () => {
    window.cmd = [];
    window.GM_registerMenuCommand = (_, action) => cmd.push(action);
    window.confirm = () => true;
    window.URL.createObjectURL = blob => { window.backup = blob; return 'blob:sample'; };
    HTMLAnchorElement.prototype.click = () => {};
    document.cookie = 'demo=sample-cookie; path=/';
    localStorage.setItem('gatewayAutoLoginConfig', JSON.stringify({ password: 'sample-pass' }));
    sessionStorage.setItem('demo', 'sample-session');
  };
  test('默认导出仅有摘要，手动选择可保留原始数据', { init, url:'https://local.invalid/?demo=sample-query' }, async ({ page }) => {
    await page.evaluate(() => cmd[1]());
    await page.click('#tm-storage .apply');
    const first = await page.evaluate(() => backup.text());
    assert.doesNotMatch(first, /sample-(query|cookie|pass|session)/);
    assert.equal(JSON.parse(first).summary.localStorage.count, 1);
    await page.check('input[value=localStorage]');
    await page.click('#tm-storage .apply');
    const second = await page.evaluate(() => backup.text());
    assert.match(second, /sample-pass/);
    assert.doesNotMatch(second, /sample-(query|cookie|session)/);
  });
  test('缓存删除返回 false 时保留原页面及未勾选数据', { init }, async ({ page, requests }) => {
    await page.evaluate(() => {
      caches.keys = async () => ['demo'];
      caches.delete = async () => false;
      cmd[0]();
    });
    await page.click('#tm-storage .apply');
    await page.waitForFunction(() => document.querySelector('#tm-storage [role=status]')?.textContent.includes('部分'));
    assert.equal(requests.length, 1);
    assert.equal(await page.evaluate(() => localStorage.length), 1);
    assert.equal(await page.evaluate(() => sessionStorage.length), 1);
  });
  test('取消确认不删除，其他路径仍存在的 Cookie 不误报成功', {
    init,url:'https://local.invalid/posts/42',
  },async ({page, requests}) => {
    await page.evaluate(() => {
      document.cookie = 'left=untouched; path=/posts';
      window.confirm = () => false;
      cmd[0]();
    });
    await page.check('#tm-storage input[value=cookies]');
    await page.click('#tm-storage .apply');
    assert.match(await page.evaluate(() => document.cookie),/demo=sample-cookie/);
    await page.evaluate(() => {window.confirm = () => true;});
    await page.click('#tm-storage .apply');
    await page.waitForSelector('#tm-storage output:has-text("1 项未删除")');
    assert.equal(await page.evaluate(() => document.cookie),'left=untouched');
    assert.equal(requests.length,1);
  });
  test('清理面板重新打开后继续跟踪已有请求，完成后允许重新统计', { init }, async ({page}) => {
    await page.evaluate(() => {
      caches.keys = async () => ['demo'];
      caches.delete = () => new Promise(resolve => { window.release = resolve; });
      cmd[0]();
    });
    await page.click('#tm-storage .apply');
    await page.waitForFunction(() => !!window.release);
    await page.click('#tm-storage .cancel');
    await page.waitForSelector('#tm-storage',{state:'detached'});
    await page.evaluate(() => cmd[0]());
    await page.getByText(/上次清理仍在进行/).waitFor();
    await page.evaluate(() => window.release(true));
    await page.getByRole('button',{name:'重新检查'}).click();
    await page.waitForSelector('#tm-storage .apply:enabled');
    assert.equal(await page.locator('#tm-storage').count(),1);
  });
  test('真实 IndexedDB 占用时等待，释放后才报告完成', { init }, async ({ page, open, requests }) => {
    const other = await open(false);
    await other.evaluate(() => new Promise((resolve, reject) => {
      const req = indexedDB.open('audit', 1);
      req.onsuccess = () => { window.db = req.result; resolve(); };
      req.onerror = () => reject(req.error);
    }));
    await page.evaluate(() => cmd[0]());
    await page.check('#tm-storage input[value=indexedDB]');
    await page.click('#tm-storage .apply');
    await page.waitForSelector('#tm-storage output:has-text("等待数据库释放")');
    assert.equal(await other.evaluate(async () => (await indexedDB.databases()).length), 1);
    await other.evaluate(() => db.close());
    await page.waitForSelector('#tm-storage [role=status]:has-text("处理完毕")');
    assert.equal(await other.evaluate(async () => (await indexedDB.databases()).length), 0);
    assert.equal(requests.length, 2);
  });
};
