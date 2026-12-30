const fs = require('node:fs');
const path = require('node:path');
const { root, scripts, metadata, entries } = require('./manifest');

const start = '<!-- scripts:start -->';
const end = '<!-- scripts:end -->';

function renderCatalog(source) {
  const rows = [
    start,
    '| 脚本与说明 | 版本 | 功能 | 支持域名 | 脚本权限 | 安装 |',
    '| --- | --- | --- | --- | --- | --- |',
  ];
  for (const id of scripts()) {
    const data = metadata(id);
    const name = (data['name:zh-CN'] || data.name).replaceAll('|', '\\|');
    const description = (data['description:zh-CN'] || data.description).replaceAll('|', '\\|');
    if (!fs.existsSync(path.join(root, 'src/scripts', id, 'readme.md'))) throw new Error(id + ' 缺少 readme.md');
    const hosts = [...new Set(entries(data.match).map(s => s.split('/')[2]))];
    rows.push(`| [${name}](src/scripts/${id}/readme.md) | ${data.version} | ${description} | ${hosts[0] === '*' ? '所有站点' : hosts.join('<br>')} | ${entries(data.grant).join('<br>')} | [安装](${data.prod.downloadURL}) |`);
  }
  rows.push(end);
  const from = source.indexOf(start);
  const to = source.indexOf(end);
  if (from < 0 || to < from) throw new Error('README.md 缺少脚本目录标记');
  return source.slice(0, from) + rows.join('\n') + source.slice(to + end.length);
}

function catalog(check = false) {
  const file = path.join(root, 'README.md');
  const source = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  const next = renderCatalog(source);
  if (source === next) return;
  if (check) throw new Error('脚本目录需要更新，请运行 yarn docs');
  fs.writeFileSync(file, next);
}

if (require.main === module) catalog();
module.exports = { renderCatalog, catalog };
