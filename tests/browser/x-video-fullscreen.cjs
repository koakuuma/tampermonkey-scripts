module.exports = (test, assert) => {
  const url = 'https://local.invalid/home';
  const video = id => `<article id="post-${id}"><a href="/demo/status/${id}"><time>时间</time></a>
    <div data-testid="videoPlayer" style="position:relative;width:min(650px,100%);height:370px">
      <video muted playsinline data-src="/mock-${id}" style="display:block;width:100%;height:100%"></video>
    </div></article>`;
  const sidebar = '<div data-testid="sidebarColumn"><form><input type="search"></form><aside>推荐</aside><footer>页脚</footer></div>';
  const gear = '[data-xfs-gear]';
  const autoplay = gear + ' .autoplay';
  const viewer = '#x-media-photo-viewer';
  const media = '<article>' + [1,2,3,4,5].map(n =>
    `<a href="/demo/status/7/photo/${n}"><img id="p${n}" alt="图${n}" width="60" height="50" src="https://pbs.twimg.com/media/p${n}?format=jpg&name=small"></a>`).join('') + '</article>';
  const route = r => r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><rect width="100%" height="100%" fill="blue"/></svg>'});
  // 无媒体文件，仅在沙箱内模拟播放状态、时间和声量事件。
  function init() {
    const proto = HTMLMediaElement.prototype;
    Object.defineProperties(proto, {
      paused:{get() { return !this.playing; }},
      duration:{get() { return 90; }},
      currentTime:{get() { return this.time || 0; },set(t) { this.time = t; }},
      src:{get() { return this.dataset.src || this.getAttribute('src') || ''; },set(s) { this.dataset.src = s; }},
    });
    proto.play = async function () {
      if (!this.playing) { this.playing = true; this.dispatchEvent(new Event('play')); }
    };
    proto.pause = function () {
      if (this.playing) { this.playing = false; this.dispatchEvent(new Event('pause')); }
    };
    // 独立控制预加载完成时机，缩略图和画面仍由浏览器加载本地 SVG。
    window.pending = [];
    window.Image = class {
      set src(value) {
        this.url = value;
        this.id = new URL(value).pathname.split('/').pop();
        pending.push(this);
      }
      get src() { return this.url; }
      removeAttribute(attr) { if (attr === 'src') this.cancelled = true; }
      finish() { this.naturalWidth = 480; this.onload?.(); }
    };
  }
  const setup = {url, init, early:true, html:video(7) + sidebar};
  const checked = (page,selector = autoplay) => page.locator(selector).getAttribute('aria-checked');
  const toggle = (page,selector = autoplay) => page.locator(selector).evaluate(b => b.click());
  const waitPreference = (page, selector, value) => page.locator(gear + ' ' + selector + '[aria-checked="' + value + '"]').waitFor({state:'attached'});
  const frames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const playing = (page, selector, value) => page.waitForFunction(([q, v]) => document.querySelector(q)?.paused === !v, [selector,value]);
  test('同源标签页同步设置，保留搜索和页脚，清空设置后恢复默认', setup, async ({page,open}) => {
    const other = await open();
    assert.equal(await checked(page),'true');
    assert.equal(await checked(other),'true');
    assert.equal(await page.locator('aside').isVisible(),false);
    await toggle(page);
    await waitPreference(other,'.autoplay',false);
    await toggle(other,gear + ' .sidebar');
    await page.locator('aside').waitFor();
    await toggle(other,gear + ' [value="adjacent"]');
    await page.locator(gear + ' [value="adjacent"][aria-pressed=true]').waitFor({state:'attached'});
    assert.equal(await page.evaluate(() => localStorage.getItem('x-media.autoplay')),'off');
    await other.evaluate(() => localStorage.clear());
    await waitPreference(page,'.autoplay',true);
    await page.locator('aside').waitFor({state:'hidden'});
    assert.equal(await page.locator('input[type=search]').isVisible(),true);
    assert.equal(await page.locator('footer').isVisible(),true);
    assert.equal(await page.locator(gear + ' [value="all"]').getAttribute('aria-pressed'),'true');
    await other.close();
  });
  test('同个视频只重绘齿轮、错放到其他父节点时恢复且不重复', setup, async ({page}) => {
    await toggle(page);
    for (const move of [false,true,false]) {
      await page.locator(gear).evaluate((h, m) => m ? document.body.append(h) : h.remove(),move);
      await page.locator('[data-testid="videoPlayer"] > ' + gear).waitFor({state:'attached'});
      await frames(page);
      assert.equal(await page.locator(gear).count(),1);
      assert.equal(await checked(page),'false');
    }
    await page.hover('video');
    await page.locator(gear + ' [aria-label="播放设置"]').hover();
    await page.locator(gear + ' .autoplay').click();
    assert.equal(await checked(page),'true');
  });
  test('自动播放与音量跟随，手动暂停仅记住当前帖子，虚拟列表重建不误播', {
    ...setup, html:video(7) + '<div style="height:720px"></div>' + video(8),
  }, async ({page}) => {
    const a = '#post-7 video', b = '#post-8 video';
    await playing(page,a,true);
    assert.equal(await page.locator(a).evaluate(v => v.muted),true);
    await page.click(a);
    await page.waitForFunction(() => !document.querySelector('video').muted);
    await page.click(a);
    await playing(page,a,false);
    await page.evaluate(() => window.scrollTo(0,document.body.scrollHeight));
    await playing(page,b,true);
    assert.equal(await page.locator(b).evaluate(v => v.muted),false);
    await page.locator('#post-7').evaluate(el => el.replaceWith(el.cloneNode(true)));
    await page.evaluate(() => window.scrollTo(0,0));
    await page.locator('#post-7 ' + gear).waitFor({state:'attached'});
    await frames(page);
    assert.equal(await page.locator(a).evaluate(v => v.paused),true);
    assert.equal(await page.locator(b).evaluate(v => v.muted),true);
  });
  test('双击开声和退出静音，保留播放，方向键每次 5 秒，全屏齿轮设置一致', setup, async ({page}) => {
    await playing(page,'video',true);
    await page.dblclick('video');
    const host = '[data-xfs-screen] [data-xfs-ui]';
    await page.locator(host).waitFor();
    assert.equal(await page.locator('video').evaluate(v => v.muted),false);
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('video').evaluate(v => v.currentTime),5);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('video').evaluate(v => v.currentTime),0);
    await toggle(page,host + ' [value="current"]');
    assert.equal(await page.evaluate(() => localStorage.getItem('x-media.preload')), 'current');
    await page.locator(host + ' .picture').dblclick();
    await page.locator(host).waitFor({state:'detached'});
    assert.deepEqual(await page.locator('video').evaluate(v => [v.paused,v.muted]),[false,true]);
    assert.equal(await page.locator(gear + ' [value="current"]').getAttribute('aria-pressed'),'true');
  });
  const pictures = {...setup,route,html:media};
  const order = page => page.evaluate(() => pending.map(item => item.id + (item.cancelled ? '-' : '')));
  const finish = page => page.evaluate(() => pending.at(-1).finish());
  test('五图按距离逐张预加载，连续翻页时优先当前，ESC 在图内关闭并停止排队', pictures, async ({page}) => {
    await page.click('#p2');
    await page.locator(viewer + ' img').waitFor();
    assert.deepEqual(await order(page),['p2']);
    await finish(page);
    assert.deepEqual(await order(page),['p2','p1']);
    await page.keyboard.press('ArrowRight');
    assert.deepEqual(await order(page),['p2','p1-','p3']);
    await finish(page);
    assert.deepEqual(await order(page),['p2','p1-','p3','p4']);
    await page.mouse.move(576,360);
    await page.keyboard.press('Escape');
    await page.locator(viewer).waitFor({state:'detached'});
    await finish(page);
    assert.deepEqual(await order(page),['p2','p1-','p3','p4-']);
  });
  test('相邻与仅当前档可在查看时同步切换，前进和后退不改变原地址', pictures, async ({page,open}) => {
    const other = await open(false);
    await other.evaluate(() => localStorage.setItem('x-media.preload','adjacent'));
    await page.click('#p3');
    await page.locator(viewer + ' img').waitFor();
    for (let i = 0; i < 3; i++) await finish(page);
    assert.deepEqual(await order(page),['p3','p2','p4']);
    await other.evaluate(() => localStorage.setItem('x-media.preload','all'));
    await page.waitForFunction(() => pending.length === 4);
    await other.evaluate(() => localStorage.setItem('x-media.preload','current'));
    await page.waitForFunction(() => pending[3].cancelled);
    await page.goBack();
    await page.locator(viewer).waitFor({state:'detached'});
    await page.goForward();
    await page.locator(viewer + ' img').waitFor();
    await finish(page);
    assert.deepEqual(await order(page),['p3','p2','p4','p1-','p3']);
    assert.equal(page.url(),url);
    await page.click(viewer + ' .close');
    await page.locator(viewer).waitFor({state:'detached'});
    await other.close();
  });
  test('平板触摸横滑换页与纵向拖出，关闭后无横向溢出', {
    ...pictures,touch:true,viewport:{width:768,height:960},
  }, async ({page,context}) => {
    await page.tap('#p1');
    await page.locator(viewer + ' img').waitFor();
    const client = await context.newCDPSession(page);
    async function swipe(dx,dy) {
      const fire = (type, x, y) => client.send('Input.dispatchTouchEvent',{type,touchPoints:type === 'touchEnd' ? [] : [{x,y,id:1}]});
      await fire('touchStart',384,480);
      for (let n=1; n<=6; n++) await fire('touchMove',384+dx*n/6,480+dy*n/6);
      await fire('touchEnd');
    }
    await swipe(-290,0);
    await page.locator(viewer + ' img[alt="图2"]').waitFor();
    await swipe(28,360);
    await page.locator(viewer).waitFor({state:'detached'});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),768);
  });
  test('窄双列触屏菜单可操作，各档切换不触发视频播放', {
    ...setup,touch:true,viewport:{width:390,height:844},colorScheme:'dark',html:video(7).replace('650px','175px').replace('370px','218px'),
  },async ({page})=>{
    await playing(page,'video',true);
    await page.locator(gear + ' [aria-label="播放设置"]').tap();
    const control = page.locator(gear + ' [value=current]');
    await control.tap();
    assert.equal(await control.getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(()=>localStorage.getItem('x-media.preload')),'current');
    assert.equal(await page.locator('video').evaluate(v=>v.muted),true);
    const layout = await page.locator(gear + ' .options').evaluate(menu=>{
      const root = menu.getRootNode().host.parentElement.getBoundingClientRect();
      const r=menu.getBoundingClientRect(),rows=menu.querySelector('.rows');
      return [r.left >= root.left, r.right <= root.right, r.top >= root.top, r.bottom <= root.bottom, rows.scrollWidth <= rows.clientWidth];
    });
    assert.deepEqual(layout,[true,true,true,true,true]);
    await page.locator(gear + ' .autoplay').tap();
    await playing(page,'video',false);
    assert.equal(await page.locator('[data-xfs-screen]').count(),0);
  });
  test('动画开启时连续缩放和翻页可中断，关闭后恢复滚动及焦点', {
    ...pictures,reducedMotion:'no-preference',colorScheme:'dark',
    html:'<div style="height:1350px"></div>'+media+'<div style="height:1000px"></div>',
  }, async ({page})=>{
    await page.evaluate(()=>window.scrollTo(0,1030));
    await page.click('#p1');
    const img=page.locator(viewer+' img');
    await img.waitFor();
    await page.locator(viewer).evaluate(d => Promise.allSettled(d.getAnimations({subtree:true}).map(a=>a.finished)));
    const center=[576,360];
    await page.mouse.dblclick(...center);
    assert.equal(await img.evaluate(el => el.style.transform.endsWith('scale(2)')),true);
    await page.mouse.dblclick(...center);
    assert.equal(await img.evaluate(el => el.style.transform.endsWith('scale(1)')),true);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(()=>document.querySelector('.media-slide img[alt="图3"]')?.naturalWidth > 0);
    await page.waitForFunction(()=>document.querySelectorAll('.media-slide').length===1);
    assert.equal(await img.getAttribute('alt'),'图3');
    await page.keyboard.press('Escape');
    await page.locator(viewer).waitFor({state:'detached'});
    await frames(page);
    assert.deepEqual(await page.evaluate(()=>[scrollY,document.documentElement.scrollWidth,document.activeElement?.pathname]),[1030,1152,'/demo/status/7/photo/1']);
  });
  test('原生对话框或 Web Animations 不可用时仍可看图、关闭和返回', {
    ...pictures, reducedMotion:'no-preference',
    init:()=>{
      HTMLDialogElement.prototype.showModal=undefined;
      Element.prototype.animate=undefined;
      Element.prototype.getAnimations=undefined;
    },
  }, async ({page})=>{
    await page.click('#p1');
    await page.locator(viewer+' img').waitFor();
    assert.equal(await page.locator('[data-tm-backdrop]').count(),1);
    await page.keyboard.press('ArrowRight');
    await page.locator(viewer+' img[alt="图2"]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator(viewer).waitFor({state:'detached'});
    assert.equal(await page.locator('[data-tm-backdrop]').count(),0);
    assert.equal(await page.evaluate(()=>document.activeElement.id || document.activeElement.pathname),'/demo/status/7/photo/1');
  });
  test('带 GIF 封面的迷你视频单击只开图库', {
    ...pictures,html:'<article><a href="/demo/status/9/photo/1"><div data-testid="videoPlayer"><video muted width="240" height="120" poster="https://pbs.twimg.com/tweet_video_thumb/clip.jpg"></video></div></a></article>',
  },async ({page}) => {
    await page.click('video');
    const media = page.locator(viewer + ' video');
    await media.waitFor({state:'attached'});
    assert.deepEqual(await media.evaluate(v => [v.src,v.loop,v.muted]),['https://video.twimg.com/tweet_video/clip.mp4',true,true]);
    assert.equal(page.url(),url);
    assert.equal(await page.locator(gear).count(),0);
  });
};
