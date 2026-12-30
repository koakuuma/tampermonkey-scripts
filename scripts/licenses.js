const fs = require('node:fs');
const path = require('node:path');

// 每个安装文件独立分发，随文件保留实际打包进去的库的许可。兼容 Webpack 的模块合并。
const licenses = new Map([
  ['core-js', 'LICENSE'],
  ['esm-env', 'LICENSE'],
  ['json5', 'LICENSE.md'],
  ['number-flow', 'LICENSE.md'],
]);

function addNotices(compilation, webpack) {
  const { ConcatSource } = webpack.sources;
  const stage = webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONS;
  compilation.hooks.processAssets.tap({ name:'BundledNotices', stage }, () => {
    for (const chunk of compilation.chunks) {
      const found = new Map();
      function collect(module) {
        for (const child of module.modules || []) collect(child);
        const match = module.resource?.match(/^(.*[\\/]node_modules[\\/]([^\\/]+))[\\/]/);
        if (!match || found.has(match[2])) return;
        const [, directory, name] = match;
        const license = licenses.get(name);
        if (!license) throw new Error('请在 scripts/licenses.js 中登记运行时依赖许可 ' + name);
        const file = path.join(directory, license);
        compilation.fileDependencies.add(file);
        const text = fs.readFileSync(file, 'utf8').replaceAll('\r\n','\n').trim();
        found.set(name, name + '\n' + text);
      }
      for (const module of compilation.chunkGraph.getChunkModulesIterable(chunk)) collect(module);
      if (!found.size) continue;
      const text = [...found.values()].sort().join('\n\n').replaceAll('*/', '* /');
      for (const name of chunk.files) {
        if (name.endsWith('.js'))
          compilation.updateAsset(name, source => new ConcatSource(source, '\n/*!\n' + text + '\n*/\n'));
      }
    }
  });
}

module.exports = { addNotices };
