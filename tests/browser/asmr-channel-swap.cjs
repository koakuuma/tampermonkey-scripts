module.exports = (test, assert) => {
  const html = '<div class="row flex-center"><audio id="a" muted></audio><audio id="b" muted></audio></div>';
  test('A → B → A 只创建两个真实媒体源', {html, init:() => {
    const base = AudioContext.prototype.createMediaElementSource;
    window.created=0;
    AudioContext.prototype.createMediaElementSource = function (element) {
      created++;
      return base.call(this,element);
    };
  }}, async ({ page, logs }) => {
    await page.evaluate(() => {
      for (const id of ['a','b','a','a']) document.getElementById(id).dispatchEvent(new Event('play'));
    });
    assert.equal(await page.evaluate(() => created), 2);
    assert.ok(!logs.some(entry => entry.includes('InvalidStateError')));
  });
  const options = { html, init:() => {
    window.AudioContext = function () {
      const context = window.offline = new OfflineAudioContext(2,1024,48000);
      context.createMediaElementSource = () => {
        const marks = context.createBuffer(2,1024,48000);
        marks.getChannelData(0)[20]=.5;
        marks.getChannelData(1)[52]=-.25;
        const source=context.createBufferSource();
        source.buffer=marks;
        source.start();
        return source;
      };
      context.close = async () => {};
      return context;
    };
  }};
  const normal=[[.5,0],[0,-.25]];
  for(const [mode,expected] of [
    ['原声',normal], ['反转',[[0,-.25],[.5,0]]], ['重置',normal],
    ['对比',normal], ['恢复调节',[[0,-.25],[.5,0]]], ['平衡限制',[[.5,0],[0,0]]],
    ['原增益',[[.75,0],[0,0]]],
  ]) test('离线双声道标记 · '+mode,options,async ({page})=>{
    const frames=await page.evaluate(async mode=>{
      document.querySelector('audio').dispatchEvent(new Event('play'));
      if (['反转','重置','对比','恢复调节'].includes(mode)) document.querySelector('#swap-channel-btn').click();
      if (mode==='重置') document.querySelector('#channel-control-panel footer button:last-child').click();
      if (mode==='对比'||mode==='恢复调节') document.querySelector('#compare-original').click();
      if (mode==='恢复调节') document.querySelector('#compare-original').click();
      if (mode==='平衡限制'||mode==='原增益') {
        const balance=document.querySelector('#balance-slider');
        balance.value='-100';
        balance.dispatchEvent(new Event('input'));
        if (mode==='平衡限制') document.querySelector('#no-boost').click();
      }
      const result=await offline.startRendering();
      return [0,1].map(c=>{
        const x=result.getChannelData(c);
        if(x.some((v,i)=>v!==0&&i!==20&&i!==52))throw new Error('多余非零采样');
        // 负采样乘零后为 IEEE -0，与 +0 都代表静音。
        return [x[20],x[52]].map(value => value === 0 ? 0 : value);
      });
    },mode);
    assert.deepEqual(frames,expected);
  });
};
