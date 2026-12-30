const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { Script } = require('node:vm');
const webpack = require('webpack');
const config = require('../webpack.config');
const { root, scripts, header, metadata } = require('./manifest');

function typecheck() {
  execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '--noEmit'], {
    cwd: root, stdio: 'inherit',
  });
}

function compile(options) {
  return new Promise((resolve, reject) => {
    webpack(options, (error, stats) => {
      if (error) return reject(error);
      if (stats.hasErrors()) return reject(new Error(stats.toString({ all: false, errors: true })));
      if (stats.hasWarnings()) console.warn(stats.toString({ all: false, warnings: true }));
      resolve(stats);
    });
  });
}

// 先完成所有校验，再在同一文件系统中逐个原子替换。写入失败时恢复之前的文件。
function publish(stage, ids, output = path.join(root, 'dist')) {
  fs.mkdirSync(output, { recursive: true });
  const replaced = [];
  try {
    for (const id of ids) {
      const name = id + '.js';
      const dest = path.join(output, name);
      const from = path.join(stage, name);
      const old = fs.existsSync(dest) ? fs.readFileSync(dest) : null;
      if (old && old.equals(fs.readFileSync(from))) continue;
      fs.renameSync(from, dest);
      replaced.push({ dest, old });
    }
  } catch (error) {
    for (const { dest, old } of replaced.reverse()) {
      if (old) fs.writeFileSync(dest, old);
      else fs.unlinkSync(dest);
    }
    throw error;
  }
}

async function stagedBuild(target, useOutput = publish) {
  const ids = scripts(target);
  for (const id of ids) metadata(id);
  typecheck();
  const stage = fs.mkdtempSync(path.join(root, '.build-'));
  try {
    const options = config({ script: target }, { mode: 'production' });
    options.output.path = stage;
    await compile(options);
    const generated = fs.readdirSync(stage);
    if (generated.length !== ids.length) throw new Error('输出与入口数量不一致，请检查额外的资源或分包');
    for (const id of ids) {
      const file = path.join(stage, id + '.js');
      const raw = fs.readFileSync(file, 'utf8');
      // 只去掉 Webpack 启动代码的空注释行缩进，不改动业务代码中的模板字符串。
      const code = raw.replace(/^(\/\*{6}\/)[ \t]+$/gm, '$1');
      if (code !== raw) fs.writeFileSync(file, code);
      const preamble = header(id, true) + '\n';
      if (!code.startsWith(preamble) || !code.slice(preamble.length).trim() ||
          code.includes('webpack-dev-server/client') || code.indexOf('// ==UserScript==', 1) !== -1) {
        throw new Error(`${id} 不是有效的生产脚本`);
      }
      new Script(code, { filename: id + '.js' }); // 只检查语法，不执行页面代码。
    }
    await useOutput(stage, ids);
    console.log(`已验证 ${ids.length} 个生产脚本 · ${ids.join(', ')}`);
  } finally {
    for (const name of fs.readdirSync(stage)) fs.unlinkSync(path.join(stage, name));
    fs.rmdirSync(stage);
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length > 1) {
    console.error('请只指定一个脚本名，省略则构建全部脚本。可选项为 ' + scripts().join(', '));
    process.exitCode = 1;
  } else {
    stagedBuild(args[0] ?? process.env.SCRIPT).catch(error => {
      console.error(error.message);
      process.exitCode = 1;
    });
  }
}

module.exports = { compile, publish, stagedBuild };
