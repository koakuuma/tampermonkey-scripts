module.exports = (test, assert) => {
  const site = 'https://www.npmjs.com/package/';
  const editor = 'https://koakuuma.github.io/npm-package-editor/?npmpackagename=';
  const html = '<a href="?x=1&amp;activeTab=code&amp;lang=ts#main"><span>Code</span></a>';
  for (const [path,name] of [['vue','vue'], ['vue/v/1.1.2/','vue'], ['@lab/test/','@lab/test'],
    ['@lab/demo/v/1.2.3','@lab/demo'],['%40lab%2Fdemo','@lab/demo']]) {
    test('Code 只传入包名 ' + path, {
      url:site + path, html,
      route:r => r.fulfill({contentType:'text/html',body:'<h1>本地编辑器桩</h1>'}),
    }, async ({page,requests}) => {
      await page.click('span');
      const expected = editor + encodeURIComponent(name);
      await page.waitForURL(expected);
      assert.ok(requests.includes(expected));
    });
  }
  test('浏览器组合键、中键、下载、跨站、其他包和相似参数不被接管', {
    url:site + 'demo', html,
  }, async ({page,requests,url}) => {
    const results = await page.evaluate(() => {
      const a = document.querySelector('a');
      const rows = [];
      // 记录是否到达原链接，并在本地取消浏览器默认动作。
      a.addEventListener('click',e => { rows.push(!e.defaultPrevented); e.preventDefault(); });
      for (const options of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1}])
        a.firstElementChild.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,...options}));
      for (const href of ['?tab=activeTab=code','?activeTab=codex','?activeTab=readme&activeTab=code',
        '/package/other?activeTab=code','/package/demo/extra?activeTab=code','/help?activeTab=code',
        'https://other.invalid/package/demo?activeTab=code','?a=1#activeTab=code']) {
        a.href = href;
        a.click();
      }
      a.href = '?activeTab=code';
      a.download = 'code';
      a.click();
      a.removeAttribute('download');
      a.target = '_blank';
      a.click();
      return rows;
    });
    assert.deepEqual(results,Array(15).fill(true));
    assert.deepEqual(requests,[url]);
  });
};
