const path = require('node:path');
const webpack = require('webpack');
const { addNotices } = require('./scripts/licenses');
const { root, source, scripts, metadata, metaPath, header } = require('./scripts/manifest');

module.exports = (env = {}, argv = {}) => {
  const production = argv.mode === 'production';
  const target = env.script ?? process.env.SCRIPT;
  const devOutput = path.join(root, 'dist-dev');
  return {
    mode: production ? 'production' : 'development',
    context: root,
    devtool: false,
    entry() {
      return Object.fromEntries(scripts(target).map(id => {
        metadata(id);
        return [id, './src/scripts/' + id + '/index.ts'];
      }));
    },
    // 正式构建由 scripts/build.js 指定独立暂存目录。直接用 webpack 也不触碰 dist。
    output: { path: devOutput, publicPath: '/', filename: '[name].js' },
    resolve: {
      extensions: ['.js', '.ts', '.tsx', '.json'],
      alias: { '@': path.join(root, 'src') },
    },
    module: { rules: [
      { test: /\.[jt]sx?$/, exclude: /node_modules/, loader:'babel-loader', options:{cwd:root} },
    ] },
    plugins: [
      {
        apply(compiler) {
          compiler.hooks.thisCompilation.tap('UserscriptMetadata', compilation => {
            compilation.contextDependencies.add(source);
            if (production) addNotices(compilation, webpack);
            for (const id of scripts(target)) compilation.fileDependencies.add(metaPath(id));
          });
        },
      },
      new webpack.BannerPlugin({
        banner: ({ chunk }) => header(chunk.name, production),
        raw: true, entryOnly: true,
      }),
    ],
    // 保留可读源码，每个用户脚本独立安装。
    optimization: { minimize: false, emitOnErrors: false },
    devServer: { port: 8886, static: { directory: devOutput } },
  };
};
