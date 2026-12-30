const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const semver = require('semver');
const { root, metadata } = require('./manifest');
const { stagedBuild } = require('./build');
const { catalog } = require('./catalog');

const normalize = text => text.replaceAll('\r\n', '\n');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
function fields(text, key) {
  const header = normalize(text).split('// ==/UserScript==')[0];
  return [...header.matchAll(new RegExp('^// @' + key + '[ \\t]+(.+)$', 'gm'))].map(match => match[1].trim());
}

function describeChanges(id, previous, next) {
  const lines = [];
  for (const key of ['name','namespace','match','grant','run-at']) {
    const before = fields(previous, key);
    const after = fields(next, key);
    for (const item of after) if (!before.includes(item)) lines.push(`${id} + @${key} ${item}`);
    for (const item of before) if (!after.includes(item)) lines.push(`${id} - @${key} ${item}`);
  }
  return lines;
}
function checkVersion(id, previous, next, version) {
  if (normalize(previous) === normalize(next)) return;
  const before = previous.match(/^\/\/ @version\s+(\S+)/m)?.[1];
  if (!semver.valid(before) || !semver.gt(version, before)) {
    throw new Error(`${id} 产物已变更，请将版本提高到 ${before} 以上`);
  }
}

function verify(stage, ids) {
  const output = path.join(root, 'dist');
  const base = process.env.BASE_REVISION || 'HEAD';
  const tracked = new Set();
  if (fs.existsSync(path.join(root, '.git'))) {
    if (!/^(?:HEAD|[a-f0-9]{7,64})$/i.test(base)) throw new Error('无效的基线提交');
    for (const file of git('ls-tree', '-r', '--name-only', base, '--', 'dist').split(/\r?\n/)) tracked.add(file);
  } else console.warn('无 Git 历史，仅检查构建一致性');
  const errors = [];
  for (const entry of fs.readdirSync(output)) {
    if (!ids.some(id => id + '.js' === entry)) errors.push('孤立产物 ' + entry);
  }
  for (const id of ids) {
    const dest = path.join(output, id + '.js');
    const next = fs.readFileSync(path.join(stage, id + '.js'), 'utf8');
    if (!fs.existsSync(dest) || normalize(next) !== normalize(fs.readFileSync(dest, 'utf8'))) {
      errors.push(`${id} 与生产构建不一致，请运行 yarn build`);
    }
    if (tracked.has('dist/' + id + '.js')) {
      try {
        const previous = git('show', base + ':dist/' + id + '.js');
        for (const change of describeChanges(id, previous, next)) console.log(change);
        checkVersion(id, previous, next, metadata(id).version);
      }
      catch (error) { errors.push(error.message); }
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  catalog(true);
}

if (require.main === module) {
  delete process.env.SCRIPT;
  stagedBuild(undefined, verify).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
module.exports = { checkVersion, verify, describeChanges };
