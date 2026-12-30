const { crc32 } = require('node:zlib');

module.exports = (test, assert) => {
  const url = 'https://local.invalid/wiki/develop/api-v2/guide/home.html';
  const base = '/wiki/develop/api-v2/sub/';
  const root = 'QQ机器人开发文档/';
  const a = '<li><a class="sidebar-link" href="' + base + 'a.html">入门</a></li>';
  const b = '<li><a class="sidebar-link" href="' + base + 'b.html">权限</a></li>';
  const html = '<ul class="sidebar-links">' + a + b + '</ul>';
  const selector = '.qq-bot-doc-btn';
  function init() {
    window.GM_addStyle = css => {
      const style = document.createElement('style');
      style.textContent = css;
      document.head.append(style);
    };
    window.downloads = [];
    URL.createObjectURL = blob => {
      downloads.push(blob);
      return 'blob:local';
    };
    HTMLAnchorElement.prototype.click = function () {};
  }
  async function archive(page, count = 1) {
    await page.waitForFunction(n => downloads.length === n, count);
    const bytes = Buffer.from(await page.evaluate(async () =>
      Array.from(new Uint8Array(await downloads.at(-1).arrayBuffer()))));
    const files = new Map();
    let start = 0;
    while (bytes.readUInt32LE(start) === 0x04034b50) {
      assert.equal(bytes.readUInt16LE(start + 8), 0);
      const length = bytes.readUInt32LE(start + 18);
      const end = start + 30 + bytes.readUInt16LE(start + 26);
      const name = bytes.toString('utf8', start + 30, end);
      const offset = end + bytes.readUInt16LE(start + 28);
      const raw = bytes.subarray(offset, offset + length);
      assert.equal(crc32(raw), bytes.readUInt32LE(start + 14));
      assert.ok(!files.has(name) && name.startsWith(root));
      files.set(name, raw.toString('utf8'));
      start = offset + length;
    }
    assert.equal(bytes.readUInt32LE(start), 0x02014b50);
    assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
    assert.equal(bytes.readUInt16LE(bytes.length - 12), files.size);
    return files;
  }

  const first = '<main><h1>入门</h1><p><a href="' + base + 'b.html#section">参考</a> ' +
    '<a href="./b.html">相对路径</a><img src="./figure.png"></p>' +
    '<ul><li><a href="./b.html#nested">列表</a><ul><li><code>demo</code></li></ul></li></ul><pre><code>[例子](./b.html)</code></pre></main>';
  const second = '<main><h1>权限</h1><p><a href="./a.html#start">开始</a></p></main>';
  let unavailable = true;
  test('下载缺页回退到来源页的在线链接，失败清单和只补失败页', {
    html, url, init, route: r => {
      if (r.request().url().endsWith('a.html')) return r.fulfill({body:first});
      if (r.request().url().endsWith('b.html')) {
        if (unavailable) { unavailable = false; return r.fulfill({status:503}); }
        return r.fulfill({body:second});
      }
      return r.abort();
    },
  }, async ({page, requests}) => {
    await page.click(selector);
    const partial = await archive(page);
    assert.deepEqual([...partial.keys()], [root + '入门.md', root + '下载失败清单.txt']);
    const text = partial.get(root + '入门.md');
    assert.ok(text.includes('](https://local.invalid' + base + 'b.html#section)'));
    assert.ok(text.includes('](https://local.invalid' + base + 'b.html)'));
    assert.ok(text.includes('](https://local.invalid' + base + 'figure.png)'));
    assert.ok(text.includes('[例子](./b.html)'));
    assert.ok(text.includes('- [列表](https://local.invalid' + base + 'b.html#nested)'));
    assert.ok(text.includes('  - `demo`'));
    assert.match(partial.get(root + '下载失败清单.txt'), /503/);
    await page.click('#qq-bot-doc-downloader .list');
    assert.match(await page.evaluate(() => downloads[1].text()), /权限/);
    await page.click('.retry');
    const full = await archive(page, 3);
    assert.deepEqual([...full.keys()], [root + '入门.md', root + '权限.md']);
    assert.ok(decodeURIComponent(full.get(root + '入门.md')).includes('](权限.md#section)'));
    assert.ok(decodeURIComponent(full.get(root + '入门.md')).includes('[列表](权限.md#nested)'));
    assert.ok(decodeURIComponent(full.get(root + '权限.md')).includes('](入门.md#start)'));
    assert.equal(requests.filter(u => u.endsWith('a.html')).length, 1);
    assert.equal(requests.filter(u => u.endsWith('b.html')).length, 2);
  });

  const app = '<script type="application/json" src="/assets/js/app.12.js"></script>';
  const index = `{pages:[{path:'/other'}],sidebar:{bad:'develop/api-v2/'}};{pages:[
    {regularPath:'/develop/api-v2/sub/a.html',relativePath:'develop/api-v2/a.md',title:'入门'},
    {regularPath:'/develop/api-v2/sub/c.html',relativePath:'develop/api-v2/c.md',title:'入门'},
    {regularPath:'/develop/api-v2/sub/b.html',relativePath:'develop/api-v2/b.md',title:'权限'},
    {regularPath:'/develop/api-v2/sub/d.html',relativePath:'develop/api-v2/d.md',title:'其他'}
  ],sidebar:{'/develop/api-v2/':[{title:'教程',collapsable:!0,children:['a.md','c.md','a.md']},
    {title:'文档',children:['b.md']},'d.md']}}`;
  test('跳过同名字段并解析静态索引，自选章节、重名去重与跨目录锚点', {
    url, html:app, init, route:r => {
      const href = r.request().url();
      return r.fulfill({body:href.endsWith('.js') ? index : href.endsWith('a.html') ? first : second});
    },
  }, async ({page, requests}) => {
    await page.click('.chapters');
    await page.locator('#tm-qq-chapters input').nth(0).check();
    await page.locator('#tm-qq-chapters input').nth(1).check();
    await page.getByRole('button', {name:/下载所选 3 篇/}).click();
    const files = await archive(page);
    assert.deepEqual([...files.keys()], ['教程/入门.md','教程/入门 (2).md','文档/权限.md'].map(p => root + p));
    assert.ok(decodeURIComponent(files.get(root + '教程/入门.md')).includes('](../文档/权限.md#section)'));
    assert.equal(requests.filter(u => u.endsWith('a.html')).length, 1);
    assert.ok(!requests.some(u => u.endsWith('d.html')));
  });
  test('包含执行表达式的索引只回退侧栏', {
    html:app + html, url, init, route:r => r.fulfill({
      body:r.request().url().endsWith('.js') ? index.replace('!0', '(window.executed=true)') : second,
    }),
  }, async ({page}) => {
    await page.click(selector);
    const files = await archive(page);
    assert.equal(await page.evaluate(() => window.executed), undefined);
    assert.deepEqual([...files.keys()], [root + '入门.md',root + '权限.md']);
  });
  test('取消后不导出，保留成功页供继续下载', {html, url, init}, async ({page}) => {
    await page.evaluate(() => {
      window.calls = { a:0, b:0 };
      window.fetch = (url, options) => {
        const id = url.endsWith('a.html') ? 'a' : 'b';
        if (++calls[id] === 1 && id === 'b') return new Promise((_, reject) => {
          options.signal.addEventListener('abort', () => { window.stopped = true; reject(new Error('stopped')); });
        });
        return Promise.resolve(new Response('<main><p>测试</p></main>'));
      };
    });
    await page.click(selector);
    await page.waitForFunction(() => document.querySelector('progress')?.value === 1);
    await page.click('#qq-bot-doc-downloader .cancel');
    await page.waitForFunction(() => window.stopped && !document.querySelector('.retry').hidden);
    assert.equal(await page.evaluate(() => downloads.length), 0);
    await page.click('.retry');
    assert.equal((await archive(page)).size, 2);
    assert.deepEqual(await page.evaluate(() => window.calls), {a:1,b:2});
  });
};
