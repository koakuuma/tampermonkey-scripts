module.exports = (test, assert) => {
  const url = 'https://local.invalid/home';
  const video = id => `<article id="post-${id}"><a href="/demo/status/${id}"><time>时间</time></a>
    <div data-testid="videoPlayer" style="position:relative;width:min(650px,100%);height:370px">
      <video muted playsinline data-src="/mock-${id}" style="display:block;width:100%;height:100%"></video>
    </div></article>`;
  // 新首页没有 videoPlayer。video 和拦截整个画面的透明按钮层是兄弟节点。
  const groupVideo = (id, attrs = 'aria-label="视频" data-press-control') => `<div ${attrs} role="group">
    <div id="player-${id}" style="position:relative;width:410px;height:510px;overflow:hidden">
      <video muted playsinline data-src="/mock-${id}" style="display:block;width:100%;height:100%"></video>
      <div data-press-control data-slot="xds-context-menu-trigger" style="position:absolute;inset:0">
        <button type="button" aria-hidden="true" tabindex="-1" aria-label="暂停" class="overlay"
          style="position:absolute;inset:0;background:transparent;border:0;padding:0"
          onpointerup="this.dataset.pressed='yes'" onclick="this.dataset.clicked='yes'"></button>
        <div style="position:absolute;inset:0;pointer-events:none">
          <button aria-label="静音" style="position:absolute;bottom:5px;left:5px;pointer-events:auto"
            onclick="this.dataset.clicked='yes'">音量</button>
          <div role="slider" style="position:absolute;bottom:40px;width:100%;height:12px;pointer-events:auto"
            onpointerdown="this.dataset.pressed='yes'"></div>
        </div>
      </div>
    </div></div>`;
  const sidebar = '<div data-testid="sidebarColumn"><form><input type="search"></form><aside>推荐</aside><footer>页脚</footer></div>';
  const gear = '[data-xfs-gear]';
  const autoplay = gear + ' .autoplay';
  const autosound = gear + ' .autosound';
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
  const timeline = {...setup, html:video(7) + '<div style="height:720px"></div>' + video(8)};
  const checked = (page,selector = autoplay) => page.locator(selector).getAttribute('aria-checked');
  const toggle = (page,selector = autoplay) => page.locator(selector).evaluate(b => b.click());
  const waitPreference = (page, selector, value) => page.locator(gear + ' ' + selector + '[aria-checked="' + value + '"]').waitFor({state:'attached'});
  const frames = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const playing = (page, selector, value) => page.waitForFunction(([q, v]) => document.querySelector(q)?.paused === !v, [selector,value]);
  const isMuted = (page, selector='video') => page.locator(selector).evaluate(v => v.muted);
  test('同源标签页同步设置，保留搜索和页脚，清空设置后恢复默认', setup, async ({page,open}) => {
    const other = await open();
    assert.equal(await checked(page),'true');
    assert.equal(await checked(other),'true');
    assert.equal(await checked(page,autosound),'false');
    assert.equal(await checked(other,autosound),'false');
    assert.equal(await page.locator('aside').isVisible(),false);
    await toggle(page);
    await waitPreference(other,'.autoplay',false);
    await playing(page,'video',false);
    await toggle(other,autosound);
    await waitPreference(page,'.autosound',true);
    await frames(page);
    assert.equal(await page.locator('video').evaluate(v => v.paused),true);
    assert.equal(await checked(page),'false');
    await toggle(other,gear + ' .sidebar');
    await page.locator('aside').waitFor();
    await toggle(other,gear + ' [value="adjacent"]');
    await page.locator(gear + ' [value="adjacent"][aria-pressed=true]').waitFor({state:'attached'});
    assert.equal(await page.evaluate(() => localStorage.getItem('x-media.autoplay')),'off');
    await other.evaluate(() => localStorage.clear());
    await waitPreference(page,'.autoplay',true);
    await waitPreference(page,'.autosound',false);
    await playing(page,'video',true);
    assert.equal(await isMuted(page),true);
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
  test('默认静音，手动开声和暂停只影响当前帖子，虚拟列表重建不误播', timeline, async ({page}) => {
    const a = '#post-7 video', b = '#post-8 video';
    await playing(page,a,true);
    assert.equal(await page.locator(a).evaluate(v => v.muted),true);
    await page.click(a);
    await page.waitForFunction(() => !document.querySelector('video').muted);
    await page.click(a);
    await playing(page,a,false);
    await page.evaluate(() => window.scrollTo(0,document.body.scrollHeight));
    await playing(page,b,true);
    assert.equal(await isMuted(page,b),true);
    assert.equal(await checked(page,autosound),'false');
    await page.locator('#post-7').evaluate(el => el.replaceWith(el.cloneNode(true)));
    await page.evaluate(() => window.scrollTo(0,0));
    await page.locator('#post-7 ' + gear).waitFor({state:'attached'});
    await frames(page);
    assert.equal(await page.locator(a).evaluate(v => v.paused),true);
    assert.equal(await page.locator(b).evaluate(v => v.muted),true);
  });
  test('齿轮开关立即调整当前声音，刷新后保留，损坏的偏好回退静音', setup, async ({page}) => {
    await playing(page,'video',true);
    await page.locator('video').evaluate(v => { v.currentTime=12; });
    await page.hover('video');
    await page.locator(gear + ' [aria-label="播放设置"]').hover();
    await page.getByRole('switch',{name:'首页自动播放声音'}).click();
    assert.equal(await checked(page,autosound),'true');
    assert.equal(await checked(page),'true');
    assert.deepEqual(await page.locator('video').evaluate(v => [v.paused,v.muted,v.currentTime]),[false,false,12]);
    await page.reload();
    await playing(page,'video',true);
    assert.equal(await isMuted(page),false);
    await toggle(page,autosound);
    assert.deepEqual(await page.locator('video').evaluate(v => [v.paused,v.muted]),[false,true]);
    assert.equal(await page.evaluate(() => localStorage.getItem('x-media.auto-sound')),'off');
    await page.evaluate(() => localStorage.setItem('x-media.auto-sound','invalid'));
    await page.reload();
    await playing(page,'video',true);
    assert.equal(await checked(page,autosound),'false');
    assert.equal(await isMuted(page),true);
  });
  test('改变声音设置不会解除手动暂停，关闭自动开播后不会自行播放', timeline, async ({page}) => {
    const a = '#post-7 video', b = '#post-8 video';
    await playing(page,a,true);
    await toggle(page,autosound);
    await page.click(a);
    await playing(page,a,false);
    await toggle(page,autosound);
    await toggle(page,autosound);
    await frames(page);
    assert.equal(await page.locator(a).evaluate(v => v.paused),true);
    await toggle(page);
    await page.evaluate(() => window.scrollTo(0,document.body.scrollHeight));
    await page.locator('#post-8 ' + gear).waitFor({state:'attached'});
    await frames(page);
    assert.deepEqual(await page.locator(b).evaluate(v => [v.paused,v.muted]),[true,true]);
    assert.equal(await checked(page,autosound),'true');
    await toggle(page);
    await playing(page,b,true);
    assert.equal(await isMuted(page,b),false);
    await page.evaluate(() => window.scrollTo(0,0));
    await page.locator('#post-7 ' + gear).waitFor({state:'attached'});
    await frames(page);
    assert.equal(await page.locator(a).evaluate(v => v.paused),true);
  });
  test('首页声音偏好不会接管帖子详情页中的播放器', {
    ...setup, url:'https://local.invalid/demo/status/7',
  }, async ({page}) => {
    await page.evaluate(() => localStorage.setItem('x-media.auto-sound','on'));
    await page.reload();
    await frames(page);
    assert.equal(await page.locator(gear).count(),0);
    assert.equal(await page.locator('video').evaluate(v => v.paused),true);
    await page.locator('video').evaluate(v => v.play());
    await frames(page);
    assert.equal(await isMuted(page),true);
  });
  test('开启后沿用手动音量，当前条静音不修改开关，离屏视频保持静音', timeline, async ({page}) => {
    const a = '#post-7 video', b = '#post-8 video';
    await playing(page,a,true);
    await toggle(page,autosound);
    await page.locator(a).evaluate(v => {
      const button = document.createElement('button');
      button.setAttribute('aria-label','音量');
      button.style.cssText = 'position:absolute;bottom:5px;left:5px';
      button.textContent='调音';
      button.onclick = () => { if (v.volume !== .37) v.volume=.37; else v.muted=true; };
      v.after(button);
    });
    await page.click('[aria-label="音量"]');
    await frames(page);
    await page.click('[aria-label="音量"]');
    await frames(page);
    assert.equal(await isMuted(page,a),true);
    assert.equal(await checked(page,autosound),'true');
    await page.evaluate(() => window.scrollTo(0,document.body.scrollHeight));
    await playing(page,b,true);
    assert.deepEqual(await page.locator(b).evaluate(v => [v.muted,v.volume]),[false,.37]);
    assert.deepEqual(await page.locator(a).evaluate(v => [v.paused,v.muted]),[true,true]);
  });
  test('有声自动播放被拒时仅当前条回退静音，保留偏好并允许单击开声', timeline, async ({page}) => {
    const a = '#post-7 video', b = '#post-8 video';
    await playing(page,a,true);
    await toggle(page,autosound);
    await page.locator(b).evaluate(v => {
      const play = v.play.bind(v);
      v.requests = [];
      v.play = async () => {
        v.requests.push(v.muted);
        if (!v.muted) throw new DOMException('blocked','NotAllowedError');
        return play();
      };
      window.scrollTo(0,document.body.scrollHeight);
    });
    await playing(page,b,true);
    assert.deepEqual(await page.locator(b).evaluate(v => v.requests),[false,true]);
    assert.equal(await isMuted(page,b),true);
    assert.equal(await checked(page,autosound),'true');
    await page.click(b);
    await page.waitForFunction(() => !document.querySelector('#post-8 video').muted);
    await page.evaluate(() => window.scrollTo(0,0));
    await playing(page,a,true);
    assert.equal(await isMuted(page,a),false);
  });
  test('双击开声和退出静音，保留播放，方向键每次 5 秒，全屏齿轮只修改首页偏好', timeline, async ({page}) => {
    const a = '#post-7 video', b = '#post-8 video';
    await playing(page,a,true);
    await page.dblclick(a);
    const host = '[data-xfs-screen] [data-xfs-ui]';
    await page.locator(host).waitFor();
    assert.equal(await isMuted(page,a),false);
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(a).evaluate(v => v.currentTime),5);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator(a).evaluate(v => v.currentTime),0);
    await page.keyboard.press('m');
    await toggle(page,host + ' .autosound');
    assert.equal(await isMuted(page,a),true);
    await page.keyboard.press('m');
    assert.equal(await isMuted(page,a),false);
    await toggle(page,host + ' [value="current"]');
    assert.equal(await page.evaluate(() => localStorage.getItem('x-media.preload')), 'current');
    await page.locator(host + ' .picture').dblclick();
    await page.locator(host).waitFor({state:'detached'});
    assert.deepEqual(await page.locator(a).evaluate(v => [v.paused,v.muted]),[false,true]);
    assert.equal(await checked(page,autosound),'true');
    assert.equal(await page.locator(gear + ' [value="current"]').getAttribute('aria-pressed'),'true');
    await page.evaluate(() => window.scrollTo(0,document.body.scrollHeight));
    await playing(page,b,true);
    assert.equal(await isMuted(page,b),false);
  });
  test('退出全屏后立即滚到下一条，下一帧的位置校正不能把页面拉回去', timeline, async ({page}) => {
    await playing(page,'#post-7 video',true);
    // 排除浏览器后退时自行滚动的影响，只验证脚本的延迟校正。
    await page.evaluate(() => { history.scrollRestoration = 'manual'; });
    await page.dblclick('#post-7 video');
    const screen = page.locator('[data-xfs-screen]');
    await screen.evaluate(root => {
      // 在同步恢复和下一帧之间滚动，避免依赖测试机的帧率。
      const observer = new MutationObserver(() => {
        observer.disconnect();
        window.scrollTo(0,document.body.scrollHeight);
      });
      observer.observe(root,{attributes:true,attributeFilter:['data-xfs-screen']});
    });
    await screen.locator('.picture').dblclick();
    await screen.waitFor({state:'detached'});
    await frames(page);
    assert.equal(await page.locator('#post-8 video').evaluate(v => v.getBoundingClientRect().top < innerHeight),true);
    await playing(page,'#post-8 video',true);
    await playing(page,'#post-7 video',false);
  });
  test('新版首页的透明按钮双击进出全屏，保留播放和声音策略，放行原生控件', {
    ...setup,html:'<article><a href="/demo/status/7"><time>时间</time></a>' + groupVideo(7) + '</article>',
  },async ({page}) => {
    await frames(page);
    await page.dblclick('.overlay',{position:{x:86,y:195}});
    const host = '#player-7[data-xfs-screen] > [data-xfs-ui]';
    await page.locator(host).waitFor();
    assert.deepEqual(await page.locator('video').evaluate(v => [v.paused,v.muted]),[false,false]);
    assert.equal(await page.locator('.overlay[data-pressed],.overlay[data-clicked]').count(),0);
    assert.equal(await page.locator('#player-7 > ' + gear).count(),1);
    await page.locator(host + ' .picture').dblclick();
    await page.locator(host).waitFor({state:'detached'});
    assert.deepEqual(await page.locator('video').evaluate(v => [v.paused,v.muted]),[false,true]);
    await page.click('[aria-label="静音"]');
    await page.click('[role="slider"]');
    assert.equal(await page.locator('[aria-label="静音"]').getAttribute('data-clicked'),'yes');
    assert.equal(await page.locator('[role="slider"]').getAttribute('data-pressed'),'yes');
    assert.equal(page.url(),url);
  });
  test('新版首页动态插入两段视频，单击选中右侧播放再暂停，双击仅放大该段且保持暂停', {
    ...setup,html:'<div role="article"><a href="/demo/status/8"><time>时间</time></a><div id="grid" style="display:flex"></div></div>',
  },async ({page}) => {
    await page.locator('#grid').evaluate((grid,html) => { grid.innerHTML = html; },
      groupVideo(8) + groupVideo(9,'aria-label="Video"'));
    const left = '#player-8 video', right = '#player-9 video';
    const picture = '#player-9 .overlay';
    await playing(page,left,true);
    await page.click(picture);
    await playing(page,right,true);
    assert.equal(await isMuted(page,right),false);
    assert.equal(await isMuted(page,left),true);
    await playing(page,left,false);
    await page.click(picture);
    await playing(page,right,false);
    await page.dblclick(picture);
    const host = '#player-9[data-xfs-screen] > [data-xfs-ui]';
    await page.locator(host).waitFor();
    assert.deepEqual(await page.locator(right).evaluate(v => [v.paused,v.muted]),[true,false]);
    assert.equal(await page.locator('#player-8[data-xfs-screen]').count(),0);
    await page.locator(host + ' .picture').dblclick();
    await page.locator(host).waitFor({state:'detached'});
    await frames(page);
    assert.deepEqual(await page.locator(right).evaluate(v => [v.paused,v.muted]),[true,true]);
    assert.equal(await page.locator('#player-9 > ' + gear).count(),1);
  });
  test('新版首页触屏双击画面进入全屏，帖子外的同类按钮仍可点击', {
    ...setup,touch:true,html:'<article>' + groupVideo(10) + '</article>' + groupVideo(11),
  },async ({page}) => {
    await playing(page,'#player-10 video',true);
    const picture = page.locator('#player-10 .overlay');
    await picture.tap();
    await picture.tap();
    const host = '#player-10[data-xfs-screen] > [data-xfs-ui]';
    await page.locator(host).waitFor();
    await page.locator(host + ' .picture').tap();
    await page.locator(host + ' .picture').tap();
    await page.locator(host).waitFor({state:'detached'});
    const other = page.locator('#player-11 .overlay');
    await other.tap();
    assert.equal(await other.getAttribute('data-pressed'),'yes');
    assert.equal(await other.getAttribute('data-clicked'),'yes');
    assert.equal(await page.locator('#player-11 > ' + gear).count(),0);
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
    await swipe(290,0);
    await page.locator(viewer + ' img[alt="图1"]').waitFor();
    await swipe(28,360);
    await page.locator(viewer).waitFor({state:'detached'});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),768);
  });
  test('窄双列触屏菜单可操作，各档切换不触发视频播放', {
    ...setup,touch:true,viewport:{width:390,height:844},colorScheme:'dark',html:video(7).replace('650px','175px').replace('370px','218px'),
  },async ({page})=>{
    await playing(page,'video',true);
    await page.locator(gear + ' [aria-label="播放设置"]').tap();
    await page.locator(autosound).tap();
    assert.equal(await isMuted(page),false);
    await page.locator(autosound).tap();
    assert.equal(await isMuted(page),true);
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
  test('右方向键或右侧按钮让新图从右侧滑入，左翻反向，首尾和中途折返方向一致', {
    ...pictures,reducedMotion:'no-preference',
  }, async ({page}) => {
    await page.click('#p1');
    const track = page.locator(viewer + ' .media-track');
    await track.locator('.media-slide:not([hidden]) img').waitFor();
    // 冻结真实翻页动画，测量各页在视窗中的位置，避免依赖机器帧率。
    await track.evaluate(el => {
      const animate = el.animate.bind(el);
      el.animate = (...args) => {
        const slide = animate(...args);
        slide.pause();
        slide.currentTime = 0;
        return slide;
      };
    });
    async function positions(active, fraction = 0) {
      await track.locator('.media-slide:not([hidden]) img[alt="图' + active + '"]:not([aria-hidden])').waitFor({state:'attached'});
      return track.evaluate((el,f) => {
        const slide = el.getAnimations()[0];
        slide.currentTime = slide.effect.getTiming().duration * f;
        const stage = el.parentElement.getBoundingClientRect();
        return Array.from(el.children, pane => [
          Number(pane.dataset.index) + 1,
          Math.round(100 * (pane.getBoundingClientRect().left - stage.left) / stage.width),
        ]).sort((a,b) => a[0] - b[0]);
      },fraction);
    }
    async function finishSlide() {
      await track.evaluate(el => el.getAnimations()[0].finish());
      await page.waitForFunction(() => document.querySelectorAll('.media-slide').length === 1);
    }
    await page.click(viewer + ' .next');
    assert.deepEqual(await positions(2),[[1,0],[2,100]]);
    const midway = await positions(2,.25);
    assert.ok(midway[0][1] < 0 && midway[1][1] > 0);
    await page.keyboard.press('ArrowLeft');
    assert.deepEqual(await positions(1),midway);
    await finishSlide();
    await page.click(viewer + ' .previous');
    assert.deepEqual(await positions(5),[[1,0],[5,-100]]);
    await finishSlide();
    await page.keyboard.press('ArrowRight');
    assert.deepEqual(await positions(1),[[1,100],[5,0]]);
    await finishSlide();
    assert.equal(await track.locator('img').getAttribute('alt'),'图1');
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
