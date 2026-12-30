const fs = require('node:fs');
const path = require('node:path');
const semver = require('semver');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'src/scripts');
const metaPath = id => path.join(source, id, 'index.json');
const entries = value => Array.isArray(value) ? value : [value];

function scripts(target) {
  const ids = fs.readdirSync(source, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
    .map(entry => entry.name).sort();
  if (!ids.length) throw new Error('src/scripts 下没有脚本');
  if (target !== undefined && !ids.includes(target)) {
    throw new Error(`未知脚本“${target}”。可选项为 ${ids.join(', ')}`);
  }
  const selected = target === undefined ? ids : [target];
  for (const id of selected) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || !fs.existsSync(path.join(source, id, 'index.ts'))) {
      throw new Error(`${id} 的目录名无效或缺少 index.ts`);
    }
  }
  return selected;
}

function validate(id, data) {
  const fail = message => { throw new Error(`${id}/index.json · ${message}`); };
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail('配置应为对象');
  for (const key of ['name', 'namespace', 'version', 'description', 'run-at']) {
    if (typeof data[key] !== 'string' || !data[key].trim()) fail('缺少 ' + key);
  }
  if (semver.valid(data.version) !== data.version) fail('版本号不符合 semver');
  for (const key of ['grant', 'match']) {
    if (!data[key] || !entries(data[key]).length) fail('缺少 ' + key);
    if (new Set(entries(data[key])).size !== entries(data[key]).length) fail('存在重复的 ' + key);
  }
  const grants = entries(data.grant);
  if (grants.includes('none') && grants.length > 1) fail('none 不可与其他授权混用');
  if (!grants.every(grant => /^(?:none|unsafeWindow|GM[_.]\w+|window\.\w+)$/.test(grant))) fail('无效的 grant');
  if (!entries(data.match).every(pattern => /^(?:\*|https?):\/\/(?:\*|(?:\*\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*)\/\S*$/i.test(pattern))) fail('无效的 match');
  if (!['document-start', 'document-body', 'document-end', 'document-idle', 'context-menu'].includes(data['run-at'])) fail('无效的 run-at');
  if (Object.keys(data.prod || {}).some(key => !['downloadURL','updateURL'].includes(key))) fail('prod 只能设置生产更新地址');
  for (const key of ['downloadURL', 'updateURL']) {
    if (data.prod?.[key] !== `https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/${id}.js`) {
      fail(`${key} 必须指向对应的生产文件`);
    }
    if (key in data) fail(`${key} 仅允许出现在 prod 中`);
  }
  for (const [key, value] of [...Object.entries(data).filter(([key]) => key !== 'prod'), ...Object.entries(data.prod)]) {
    if (!/^[a-z][\w:-]*$/i.test(key) || !entries(value).length ||
        !entries(value).every(v => typeof v === 'string' && v.trim() && !/[\x00-\x1f\u2028\u2029]/.test(v))) {
      fail('无效的字段 ' + key);
    }
  }
  return data;
}

function metadata(id) {
  return validate(id, JSON.parse(fs.readFileSync(metaPath(id), 'utf8')));
}

function header(id, production) {
  const { prod, ...base } = metadata(id);
  const lines = ['// ==UserScript=='];
  for (const [key, value] of Object.entries(production ? { ...base, ...prod } : base)) {
    for (const item of entries(value)) lines.push(`// @${key.padEnd(12)} ${item}`);
  }
  return [...lines, '// ==/UserScript=='].join('\n');
}

module.exports = { root, source, scripts, metadata, metaPath, header, validate, entries };
