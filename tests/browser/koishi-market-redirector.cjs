module.exports = (test, assert) => {
  const html = '<h1>插件市场</h1><div class="info"><span class="timestamp">(2025/01/02 10:10:10)</span></div>';
  const setup = {
    html, early:true, url:'https://local.invalid/zh-CN/market/',
    init: () => {
      window.url = 'https://registry.koishi.chat/index.json';
      const mirrorUrls = ['bad','good','slow'].map(id => ({ url:'https://' + id + '.invalid/data', useProxy:false }));
      localStorage.koishiMarketConfig = JSON.stringify({ mirrorUrls, requestTimeout:750, currentMirrorIndex:2 });
      window.calls = [];
      window.fetch = (input, opt = {}) => new Promise((resolve, reject) => {
        const host = new URL(input).hostname.split('.')[0];
        calls.push('start ' + host);
        const timer = setTimeout(() => {
          calls.push('end ' + host);
          const data = { objects:[{ package:{ name:'@demo/plugin', keywords:[] } }] };
          resolve(new Response(host === 'bad' ? '<html>maintenance</html>' : JSON.stringify(data)));
        }, { bad:5, good:54, slow:500 }[host] || 1);
        opt.signal?.addEventListener('abort', () => {
          clearTimeout(timer);
          calls.push('abort ' + host);
          reject(new DOMException('cancel', 'AbortError'));
        });
      });
    },
  };
  test('仅接受有效索引，中止慢源并保留搜索增强', setup, async ({ page }) => {
    const { data, calls, saved } = await page.evaluate(async () => ({
      data:await fetch(url).then(r => r.json()), calls, saved:JSON.parse(localStorage.koishiMarketConfig),
    }));
    assert.equal(saved.currentMirrorIndex, 1);
    assert.deepEqual(data.objects[0].package.keywords, ['@demo/plugin']);
    assert.ok(calls.includes('abort slow') && !calls.includes('end slow'));
    assert.match(await page.locator('.mirror-info').textContent(), /good\.invalid/);
    await page.evaluate(async () => { window.calls=[]; await fetch(url); });
    assert.deepEqual(await page.evaluate(() => calls.filter(s => s.startsWith('start'))), ['start good']);
    assert.equal(await page.locator('.time-info-container').count(), 1);
  });
  test('取消请求不发起竞速，非目标地址直接透传', setup, async ({ page }) => {
    const result = await page.evaluate(async () => {
      const ctrl = new AbortController();
      ctrl.abort();
      const error = await fetch(new Request(url, { signal:ctrl.signal })).catch(e => e.name);
      await fetch('https://other.invalid/?target=' + url);
      await fetch(url + '.map');
      return { error, calls };
    });
    assert.equal(result.error, 'AbortError');
    assert.deepEqual(result.calls.filter(s => s.startsWith('start')), ['start other', 'start registry']);
  });
  test('总开关关闭时单行选中仍直连', { html, early:true, init: () => {
    localStorage.koishiMarketConfig = JSON.stringify({ mirrorUrls:[{ url:'https://direct.invalid', useProxy:true }],
      useProxy:false, proxyUrl:'https://proxy.invalid' });
    window.fetch = async (url, options) => {
      window.sent = [url,options.method || 'GET'];
      return new Response(JSON.stringify({ objects:[{ package:{ name:'demo' } }] }));
    };
  } }, async ({ page }) => {
    await page.evaluate(() => fetch('https://registry.koishi.chat/index.json'));
    assert.deepEqual(await page.evaluate(() => sent), ['https://direct.invalid','GET']);
    await page.click('.market-config-button');
    assert.equal(await page.locator('.mirror-item output').textContent(), '直连');
    await page.fill('.mirror-item input[type=text]', 'not-a-url');
    await page.click('#save-btn');
    assert.match(await page.locator('#tm-market-settings header small').innerText(), /地址/);
  });
  test('按序模式超时覆盖正文，遇到畸形索引继续切换', { early:true, html, init:() => {
    localStorage.koishiMarketConfig = JSON.stringify({ strategy:'ordered', requestTimeout:160,
      mirrorUrls:['hang','invalid','valid'].map(id => ({url:'https://' + id + '.invalid'})) });
    window.traces=[];
    window.fetch = async (url, options) => {
      traces.push(url);
      if (url.includes('hang.')) {
        options.signal.addEventListener('abort', () => traces.push('timeout'));
        return {ok:true,json:() => new Promise(() => {})};
      }
      return new Response(JSON.stringify({objects:url.includes('//valid.') ? [{package:{name:'demo'}}] : [null]}));
    };
  } }, async ({ page }) => {
    const result = await page.evaluate(async () => {
      await fetch('https://registry.koishi.chat/index.json');
      return traces;
    });
    assert.deepEqual(result,['https://hang.invalid','timeout','https://invalid.invalid','https://valid.invalid']);
  });
  test('显式启用旧索引后回退并标明时间', { html, early:true, init:() => {
    localStorage.koishiMarketConfig = JSON.stringify({ fallback:true, mirrorUrls:[{url:'https://test.invalid'}] });
    window.available = true;
    window.fetch = async () => {
      if (!available) throw new Error('offline');
      return new Response(JSON.stringify({objects:[{package:{name:'test'}}]}));
    };
  } }, async ({ page }) => {
    await page.evaluate(async () => { await fetch('https://registry.koishi.chat/index.json');window.available=false; });
    await page.waitForFunction(async () => !!(await caches.match(location.origin+'/.tm-market/last-index')));
    await page.evaluate(() => fetch('https://registry.koishi.chat/index.json'));
    assert.match(await page.locator('.mirror-info').innerText(),/离线索引/);
  });
  test('请求进行中取消立即终止，保留上次选择',setup,async ({page}) => {
    const result = await page.evaluate(async () => {
      const ctrl = new AbortController();
      const job = fetch(url, { signal:ctrl.signal }).catch(e=>e.name);
      ctrl.abort();
      return {error:await job, cancelled:calls.filter(s=>s.startsWith('abort')),saved:JSON.parse(localStorage.koishiMarketConfig)};
    });
    assert.equal(result.error,'AbortError');
    assert.equal(result.cancelled.length,3);
    assert.equal(result.saved.currentMirrorIndex,2);
  });
  test('另一个标签页关代理并换源，旧请求不能覆盖最新设置', setup, async ({page,open}) => {
    const other = await open(false);
    await page.evaluate(() => { window.job = fetch(url).then(r=>r.json()); });
    await other.evaluate(() => {
      localStorage.koishiMarketConfig = JSON.stringify({useProxy:false, mirrorUrls:[{url:'https://new.invalid',useProxy:true}]});
    });
    await page.evaluate(async () => { await window.job; window.calls=[]; await fetch(url); });
    assert.deepEqual(await page.evaluate(() => calls),['start new','end new']);
    const data=await page.evaluate(() => JSON.parse(localStorage.koishiMarketConfig));
    assert.equal(data.useProxy,false);
    assert.equal(data.mirrorUrls[0].url,'https://new.invalid');
    await other.close();
  });
  test('代理请求不转发源请求的头，XHR 与无关请求保持原行为', {
    html, early:true, init:() => {
      localStorage.koishiMarketConfig=JSON.stringify({proxyUrl:'https://proxy.invalid',useProxy:true,
        mirrorUrls:[{url:'https://example.invalid/list',useProxy:true}]});
      window.fetch=async (url,init)=>{
        window.options={url,method:init.method,headers:init.headers,credentials:init.credentials};
        return new Response(JSON.stringify({objects:[{package:{name:'test'}}]}));
      };
      XMLHttpRequest.prototype.open = (_,url) => { window.xhr=url; };
      Object.defineProperty(navigator,'serviceWorker',{get(){throw new Error('disabled');}});
    },
  }, async ({page})=>{
    const result=await page.evaluate(async () => {
      const url='https://registry.koishi.chat/index.json';
      await fetch(url,{headers:{'X-Example':'original'}});
      new XMLHttpRequest().open('GET',url);
      return [options,xhr];
    });
    assert.equal(result[0].url,'https://proxy.invalid');
    assert.equal(result[0].method,'POST');
    assert.equal(result[0].headers['api-u'],'https://example.invalid/list');
    assert.equal(result[0].headers['X-Example'],undefined);
    assert.equal(result[0].credentials,'omit');
    assert.equal(result[1],'https://registry.koishi.chat/index.json');
    assert.equal(await page.locator('.market-config-button').count(),1);
  });
  test('损坏配置回退默认值并重新挂载设置', { html, init:() => { localStorage.koishiMarketConfig='{oops'; } },
    async ({ page }) => {
      await page.waitForSelector('.market-config-button');
      await page.evaluate(() => document.body.innerHTML='<h1>插件市场</h1>');
      await page.click('.market-config-button');
      assert.equal(await page.locator('.mirror-item').count(), 3);
    });
  test('重名包只按完整名称匹配，唯一短名可查找项目主页', {
    html:html + ['demo','@one/demo','@two/demo','unique'].map((name,i) =>
      '<div class="market-package" id="pkg' + i + '"><a href="https://www.npmjs.com/package/' + name + '">' + name + '</a></div>').join(''),
    early:true,
    init:() => {
      const objects = ['@one/demo','@two/demo','@other/unique'].map(name =>
        ({package:{name,links:{homepage:'https://example.invalid/' + name}}}));
      window.fetch = async () => new Response(JSON.stringify({objects}));
      window.open = url => { window.opened = url; };
    },
  }, async ({page}) => {
    await page.evaluate(() => fetch('https://registry.koishi.chat/index.json').then(r => r.json()));
    await page.click('#pkg0 a');
    const dialog = page.locator('.tm-market-links');
    const homepage = dialog.getByRole('button', {name:'项目主页'});
    assert.equal(await homepage.count(), 0);
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});
    for (const [i, name] of ['@one/demo','@two/demo','@other/unique'].entries()) {
      await page.click('#pkg' + (i + 1) + ' a');
      await homepage.click();
      assert.equal(await page.evaluate(() => window.opened), 'https://example.invalid/' + name);
      await dialog.waitFor({state:'detached'});
    }
  });
  test('深色窄屏切换配置并保存，代理总开关保留行选择和直连提示', {
    ...setup, colorScheme:'dark', viewport:{width:360,height:640},
  }, async ({page}) => {
    const row = page.locator('.mirror-item').first();
    const panel = page.locator('#tm-market-settings');
    const tabs = panel.locator('.settings-bar button');
    await page.click('.market-config-button');
    await row.locator('input[type=checkbox]').check();
    assert.equal(await row.locator('output').textContent(), '代理');
    await tabs.nth(1).click();
    await panel.locator('#useProxy').uncheck();
    await panel.locator('#ordered').check();
    await tabs.first().click();
    assert.equal(await row.locator('output').textContent(), '直连');
    await panel.locator('#save-btn').click();
    await panel.waitFor({state:'detached'});
    const saved = await page.evaluate(() => JSON.parse(localStorage.koishiMarketConfig));
    assert.equal(saved.strategy, 'ordered');
    assert.equal(saved.useProxy, false);
    assert.equal(saved.mirrorUrls[0].useProxy, true);
    await page.click('.market-config-button');
    assert.ok(await row.locator('input[type=checkbox]').isChecked());
    assert.equal(await row.locator('output').textContent(), '直连');
    assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth));
  });
};
