const test = require('node:test');
const assert = require('node:assert/strict');
const { packageName } = require('../src/runtime/npm.ts');
const { originalImage, uniqueImages, imageList } = require('../src/runtime/images.ts');
const { runBatch, withTimeout } = require('../src/runtime/request.ts');
const { integer, flag, parseRecord } = require('../src/runtime/config.ts');
const { escapeMarkdownText, relativePath, renderPage } = require('../src/scripts/qq-bot-docs-downloader/markdown.ts');
const { createPhotoQueue } = require('../src/scripts/x-video-fullscreen/photo-preload.ts');

test('错误配置回退到默认值，不把字符串当布尔或数字', () => {
  for (const raw of ['bad','[]','null','3',null]) assert.deepEqual(parseRecord(raw),{});
  assert.equal(flag('false',true),true);
  assert.equal(flag(false,true),false);
  assert.equal(integer('1',3,1,10),3);
  assert.equal(integer(0,3,1,10),3);
  assert.equal(integer(10,3,1,10),10);
});

test('作用域和版本路径都能解析，忽略其他路由和非法编码', () => {
  for (const [suffix,expected] of [
    ['demo','demo'],['demo/','demo'],['demo/v/4.2.1','demo'],['@org/demo','@org/demo'],
    ['@org/demo/v/next/','@org/demo'],['%40org%2Fdemo','@org/demo'],
    ['',null],['@',null],['@org',null],['demo/v/',null],['demo/v/v/more',null],['demo%ZZ',null],
  ]) assert.equal(packageName('/package/'+suffix),expected,suffix);
  assert.equal(packageName('/search/demo'),null);
});

test('原图地址保留签名、重复参数和片段，过滤懒加载占位图', () => {
  const item = data => ({dataset:data,baseURI:'https://site.invalid/topic/',getAttribute:()=>'/fallback.jpg'});
  const url = originalImage(item({original:'data:,',src:'./loading.png',lazySrc:'/a.png?k=A%2Fb%20C&imageMogr2/crop&k=B#top'}),'mhy');
  assert.equal(url,'https://site.invalid/a.png?k=A%2Fb%20C&k=B#top');
  assert.equal(originalImage(item({url:'/media/a@b.jpg@320w.webp'}),'bili'),'https://site.invalid/media/a@b.jpg');
  assert.equal(originalImage(item({original:'//cdn.invalid/face/x.jpg'}),'bili'),'https://site.invalid/fallback.jpg');
  assert.equal(originalImage(item({src:'a.jpg?x=https://a.invalid/?q=c'}),'mhy'),'https://site.invalid/topic/a.jpg?x=https://a.invalid/?q=c');
  const ordered = uniqueImages([{url},{url:'x'},{url},{url:''}]).map(item=>item.url);
  assert.deepEqual(ordered,[url,'x']);
  assert.equal(imageList(ordered,true),'![图片 1](<'+url+'>)\n\n![图片 2](<x>)');
});

test('Markdown 的上下级路径、文件名转义与缺页回退', () => {
  const root = 'QQ机器人开发文档';
  const current = {url:'https://site.invalid/guide/a.html',outputPath:root+'/指南/入门.md'};
  const other = root+'/鉴权/用户 (2).md';
  assert.equal(relativePath(current.outputPath,other),'../鉴权/用户 (2).md');
  assert.equal(relativePath(other,root+'/说明.md'),'../说明.md');
  assert.equal(escapeMarkdownText('[a_b]*'), '\\[a\\_b\\]\\*');
  const links = ['a.html#section','../other.html#id','missing.html','https://cdn.invalid/other.html'].map(s=>new URL(s,current.url));
  const successful = new Map([['/guide/a.html',current.outputPath],['/other.html',other]]);
  const marker = '\uE000tm';
  const page = {marker,links,text:links.map((_,i)=>marker+(i+1)+'\uE001').join('\n')};
  const lines = renderPage(page,current,successful).split('\n');
  assert.equal(lines[0],'#section');
  assert.match(lines[1],/%282%29/);
  assert.equal(decodeURIComponent(lines[1]),'../鉴权/用户 (2).md#id');
  assert.equal(lines[2],'https://site.invalid/guide/missing.html');
  assert.equal(lines[3],'https://cdn.invalid/other.html');
});

test('任务组限制并发、保留输入顺序和失败原因，取消后不继续分配',async () => {
  const signal = new AbortController();
  let active = 0, peak = 0;
  const result = await runBatch([3,1,2,4],2,signal.signal,async n => {
    peak = Math.max(peak,++active);
    await new Promise(resolve=>setTimeout(resolve,n));
    active--;
    if (n===2) throw new Error('unavailable');
    return n*n;
  },()=>{});
  assert.equal(peak,2);
  assert.deepEqual(result.map(item=>item.item),[3,1,2,4]);
  assert.deepEqual(result.map(item=>item.value),[9,1,undefined,16]);
  assert.equal(result[2].error,'unavailable');
  const rest = await runBatch([1,2,3],1,signal.signal,async n=>{signal.abort();return n;},()=>{});
  assert.deepEqual(rest.map(item=>item.error),[undefined,'未开始','未开始']);
});

test('即使底层任务没有响应取消，仍能按时结束等待',async t=>{
  global.window=global;
  t.after(()=>{ delete global.window; });
  let child;
  await assert.rejects(withTimeout(20,undefined, signal => {
    child=signal;
    return new Promise(()=>{});
  }),{name:'TimeoutError'});
  assert.ok(child.aborted);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(withTimeout(1000,controller.signal,()=>assert.fail()),{name:'AbortError'});
});

test('预加载跳过 GIF、失败时继续、切页抢占、关闭后忽略旧回调',t=>{
  const pending = [], ready = [];
  global.Image=class {
    constructor() { pending.push(this); this.naturalWidth=1; }
    removeAttribute(name) { delete this[name]; }
  };
  t.after(()=>{ delete global.Image; });
  const items = [0,1,2,3,4].map(i=>({ original:String(i),animated:i===3 }));
  const queue = createPhotoQueue(items,(index)=>ready.push(index));
  queue.select(1);
  pending[0].onload();
  pending[1].naturalWidth=0;
  pending[1].onerror();
  assert.deepEqual(pending.map(item=>item.src),['1','0','2']);
  const late = pending[2].onload;
  queue.select(4);
  assert.equal(pending[2].src,undefined);
  assert.equal(pending[3].src,'4');
  late();
  pending[3].onload();
  const afterClose = pending[4].onload;
  queue.stop();
  afterClose();
  assert.equal(queue.get(1),undefined);
  assert.deepEqual(ready,[1,4]);
});
