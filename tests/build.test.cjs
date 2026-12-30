const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const webpack = require('webpack');
const { root, scripts, metadata, header, validate } = require('../scripts/manifest');
const { publish } = require('../scripts/build');
const { checkVersion, describeChanges } = require('../scripts/verify');
const { renderCatalog } = require('../scripts/catalog');

const read = file => fs.readFileSync(file, 'utf8');
const id = 'npm-code-redirector';

function scratch(t) {
  const dir = fs.mkdtempSync(path.join(root, '.build-test-'));
  t.after(() => {
    const actual = fs.realpathSync(dir);
    assert.equal(path.dirname(actual), fs.realpathSync(root));
    assert.match(path.basename(actual), /^\.build-test-[a-zA-Z0-9]+$/);
    assert.equal(fs.lstatSync(dir).isSymbolicLink(), false);
    fs.rmSync(actual, { recursive:true });
  });
  return dir;
}

test('只接受有效入口，开发头不包含更新地址，生产头一一对应', () => {
  const ids = scripts();
  assert.ok(ids.length);
  for (const name of ids) {
    assert.deepEqual(scripts(name), [name]);
    assert.equal(header(name,true).split('// @version').length,2);
    assert.match(header(name,true), /^\/\/ @updateURL\s+https:\/\//m);
    assert.match(header(name,true), /^\/\/ @downloadURL\s+https:\/\//m);
    assert.doesNotMatch(header(name,false), /@(download|update)URL/);
  }
  for (const bad of ['', 'not-an-entry','..','*','npm-code-redirector; echo']) assert.throws(() => scripts(bad), /未知脚本/);
});

test('校验脚本的版本、权限、运行范围、生产链接和多行注入', () => {
  const data = metadata(id);
  for (const key of ['grant','match','name','namespace','description','version','run-at','prod']) {
    const invalid = {...data};
    delete invalid[key];
    assert.throws(() => validate(id,invalid), /index\.json/);
  }
  for (const values of [
    { version:'1.2' },{ name:'name\n// @grant unsafeWindow' },{ description:'hello\u2028xxx' },
    { match:[] }, { match:'https://*/x x' }, { match:'javascript://example/' },
    { grant:['none','GM_getValue'] }, { grant:['GM_getValue','GM_getValue'] }, {grant:'wrong'},
    { 'run-at':'later' }, {updateURL:'https://local.invalid/'},
    { prod:{...data.prod,grant:'unsafeWindow'} }, { prod:{...data.prod,downloadURL:'https://local.invalid/'} },
  ]) assert.throws(() => validate(id, {...data,...values}), /index\.json/);
});

test('比较构建版本时忽略换行，拒绝业务改动未升版本，显示权限变更', () => {
  const one = header(id,true) + '\n// one';
  const old = metadata(id).version;
  checkVersion(id, one, one.replaceAll('\n','\r\n'), old);
  assert.throws(() => checkVersion(id, one, one + '!', old), /版本/);
  assert.throws(() => checkVersion(id, one, one + '!', '0.1.0'), /版本/);
  assert.throws(() => checkVersion(id, 'no header', one, old), /版本/);
  const two = one.replace(/^\/\/ @grant.+$/m, '// @grant        GM_getValue');
  checkVersion(id, one, two, '99.9.9');
  assert.deepEqual(describeChanges(id,one,two),[id+' + @grant GM_getValue',id+' - @grant none']);
});

test('目录重复生成幂等，保留手写内容，覆盖每个入口和更新地址', () => {
  const src = 'A\n<!-- scripts:start -->\n<!-- scripts:end -->\nB';
  const next = renderCatalog(src);
  assert.equal(renderCatalog(next), next);
  assert.ok(next.startsWith('A\n') && next.endsWith('\nB'));
  assert.throws(() => renderCatalog('no markers'), /目录标记/);
  for (const name of scripts()) {
    const info = metadata(name);
    assert.equal(next.split(info.prod.downloadURL).length, 2);
    assert.ok(next.includes('src/scripts/'+name+'/readme.md'));
  }
});

test('批量替换中途失败会恢复被改写的文件，移除本次新增文件', t => {
  const dir = scratch(t);
  const stage = path.join(dir, 'stage');
  const output = path.join(dir, 'dist');
  fs.mkdirSync(stage);
  fs.mkdirSync(output);
  fs.writeFileSync(path.join(output,'one.js'),'before');
  for (const name of ['one','two']) fs.writeFileSync(path.join(stage,name+'.js'),'after');
  assert.throws(() => publish(stage,['one','two','missing'],output), /ENOENT/);
  assert.deepEqual(fs.readdirSync(output), ['one.js']);
  assert.equal(read(path.join(output,'one.js')),'before');
});

function project(t) {
  const dir = scratch(t);
  const file = name => path.join(dir, name);
  const write = (name, value) => {
    fs.mkdirSync(path.dirname(file(name)), {recursive:true});
    fs.writeFileSync(file(name), value);
  };
  for (const name of ['webpack.config.js', '.babelrc', '.browserslistrc', 'tsconfig.json',
      'scripts/build.js', 'scripts/manifest.js', 'scripts/catalog.js', 'scripts/verify.js', 'scripts/licenses.js'])
    write(name,read(path.join(root,name)));
  write('README.md','<!-- scripts:start -->\n<!-- scripts:end -->');
  const meta = (name,version) => {
    const config = metadata(id);
    config.name = name;
    config.version = version;
    for (const key in config.prod) config.prod[key] = config.prod[key].replace(id+'.js',name+'.js');
    write('src/scripts/'+name+'/index.json',JSON.stringify(config));
  };
  const add = (name,version='1.0.0') => {
    meta(name,version);
    write('src/scripts/'+name+'/index.ts','export const demo: string = "ok"; console.log(demo);');
    write('src/scripts/'+name+'/readme.md','# ' + name);
  };
  add('first');
  add('second');
  const env = {...process.env};
  delete env.SCRIPT;
  const run = (name, args = [], code = 0) => {
    const result = spawnSync(process.execPath,['scripts/'+name+'.js',...args], {cwd:dir,env,encoding:'utf8',timeout:45000});
    assert.equal(result.error, undefined);
    const log = result.stdout + result.stderr;
    assert.equal(result.status, code, log);
    return log;
  };
  const build = (...args) => run('build',args);
  const snapshot = () => Object.fromEntries(fs.readdirSync(file('dist')).map(name=>[name,read(file('dist/'+name))]));
  return {file,write,meta,add,run,build,snapshot};
}

test('开发、单独发布、监听重编译、新增入口、类型失败和产物一致性均在隔离副本执行', {timeout:120000}, async t => {
  const {file,write,meta,add,run,build,snapshot} = project(t);
  build();
  const initial = snapshot();
  assert.deepEqual(Object.keys(initial).sort(), ['first.js','second.js']);
  const config = require(file('webpack.config.js'));
  const compiler = webpack(config({},{mode:'development'}));
  const compile = () => new Promise((resolve,reject) => {
    compiler.run((error,stats) => {
      if (error) return reject(error);
      if (stats.hasErrors()) return reject(new Error(stats.toString()));
      resolve(stats);
    });
  });
  try {
    const result = await compile();
    const json = file('src/scripts/first/index.json');
    assert.ok(result.compilation.fileDependencies.has(json));
    assert.ok(result.compilation.contextDependencies.has(file('src/scripts')));
    assert.doesNotMatch(read(file('dist-dev/first.js')), /@updateURL/);
    assert.deepEqual(snapshot(),initial);
    meta('first','2.0.0');
    await compile();
    assert.match(read(file('dist-dev/first.js')), /@version\s+2\.0\.0/);
    add('third');
    await compile();
    assert.ok(fs.existsSync(file('dist-dev/third.js')));
  } finally {
    await new Promise((resolve,reject) => compiler.close(error => error ? reject(error) : resolve()));
  }
  build('first');
  const single = snapshot();
  assert.equal(single['second.js'],initial['second.js']);
  assert.match(single['first.js'], /@version\s+2\.0\.0/);
  assert.match(single['first.js'], /@updateURL/);
  assert.ok(!single['third.js']);
  for (const args of [['unknown'], ['first','second']]) {
    assert.match(run('build',args,1),/可选项/);
    assert.deepEqual(snapshot(),single);
  }
  write('src/scripts/third/index.ts','const value: number = "wrong";');
  assert.match(run('build',['first'],1),/TS2322/);
  assert.deepEqual(snapshot(),single);
  write('src/scripts/third/index.ts','console.log(1);');
  write('src/scripts/third/index.json','{}');
  assert.match(run('build',[],1),/index.json/);
  assert.deepEqual(snapshot(),single);
  meta('third','1.0.0');
  build();
  run('catalog');
  const {verify} = require(file('scripts/verify.js'));
  const ids = ['first','second','third'];
  for (const [name,content] of Object.entries(snapshot())) write('staged/'+name,content);
  assert.doesNotThrow(() => verify(file('staged'),ids));
  write('dist/unknown.js','leftover');
  assert.throws(() => verify(file('staged'),ids),/孤立产物/);
  fs.unlinkSync(file('dist/unknown.js'));
  write('dist/first.js','no header');
  assert.throws(() => verify(file('staged'),ids),/不一致/);
  assert.ok(!fs.readdirSync(file('.')).some(s=>s.startsWith('.build-')));
});
