# 构建与验证

## 环境

使用 [.nvmrc](.nvmrc) 指定的 Node.js 和 `package.json` 固定的 Yarn Classic 1.22.22。依赖版本由 `yarn.lock` 管理。首次安装运行 `yarn install --frozen-lockfile`。测试工具 Playwright Core 只在开发环境使用。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `yarn dev` | 监听全部入口，输出到 `dist-dev/` |
| `yarn dev --env script=x-video-fullscreen` | 只监听 X 脚本 |
| `yarn serve` | 在端口 8886 提供开发服务 |
| `yarn typecheck` | 对 `src/` 执行 TypeScript 严格检查，保留 `yarn npx` 别名 |
| `yarn build` | 校验并构建全部生产脚本 |
| `yarn build x-video-fullscreen` | 只替换 `dist/x-video-fullscreen.js` |
| `yarn docs` | 从各入口的 `index.json` 更新首页表格 |
| `yarn test` | 运行构建、发布和纯函数测试，使用隔离副本模拟失败 |
| `yarn test:browser` | 在离线无头 Chromium 中测试现有 `dist/` |
| `yarn test:browser gateway-auto-login` | 只执行一个脚本的浏览器用例 |
| `yarn run check` | 在临时目录重建，核对现有产物、版本、目录，再运行两类测试 |

`yarn run check` 需要保留 `run`，以免误用 Yarn Classic 内置的 `check`。已有 npm 环境也可以执行 `npm run build -- x-video-fullscreen`。Windows 可运行 `build.bat`，后面同样可以加一个脚本名。省略脚本名时也可用环境变量 `SCRIPT` 指定目标，检查命令始终覆盖全部脚本。

脚本名取 [src/scripts](src/scripts/) 下的目录名。版本、功能、安装地址和权限统一维护在[脚本清单](README.md#安装与更新)。

## 新增或修改脚本

1. 在 `src/scripts/<脚本名>/` 下放置 `index.ts`、`index.json` 和 `readme.md`。目录名使用小写字母、数字和连字符。由入口导入本地模块，Babel 和 Webpack 负责转译和打包。
2. 每个安装文件独立运行。通用配置、页面挂载、请求取消、下载和图片处理位于 [src/runtime](src/runtime/)。按钮、弹窗、动效和提示位于 [src/ui](src/ui/)。站点选择器、登录流程、播放器状态等留在各自的脚本目录。增加打包依赖时在 [scripts/licenses.js](scripts/licenses.js) 中登记其许可文件。
3. 脚本头由 [scripts/manifest.js](scripts/manifest.js) 生成。`name` 和 `namespace` 标识已有脚本，升级时保留。填写有效的 `version`、`description`、`match`、`grant`、`run-at`。只有 `prod` 填写与目标文件对应的 `downloadURL` 和 `updateURL`。监听模式会重新读取脚本头。
4. 在 `tests/browser/<脚本名>.cjs` 覆盖核心操作与失败情形。共享工具和链接处理可在 `tests/runtime.test.cjs` 增加纯函数用例。
5. 更新所有实际受影响的入口版本，包括由共享代码间接改变的脚本。依次执行 `yarn docs`、`yarn build`、`yarn run check`，检查 `git status --short` 中新增的模块和测试是否齐全。

## 构建保护

开发文件不包含生产更新地址。即使直接运行 Webpack，默认输出仍是 `dist-dev/`。正式构建先校验脚本名、元数据和全项目类型，在仓库内的独立暂存目录生成文件。核对数量、生产头和语法后再逐个替换目标文件。替换中途失败时恢复本次已改写的文件。删除入口时需显式处理对应的旧产物，检查会报告孤立文件。

检查默认以本地 `HEAD` 为版本基线，忽略文本换行差异。可用 `BASE_REVISION` 指定另一条可访问的 Git 提交哈希。没有 Git 历史的副本仍核对源码、产物和目录，但无法与历史版本比较。CI 使用拉取请求的目标提交或推送前的提交，打印脚本身份、匹配范围、权限与启动时机的变化。

## 离线测试

首次运行 `yarn playwright-core install --only-shell chromium`，也可以通过 `CHROMIUM_PATH` 指定兼容的独立 Chromium 可执行文件。测试在临时、静音、离线上下文中加载本地文件，拦截页面和网络请求，模拟脚本管理器接口。不会使用个人浏览器配置、提交真实登录或执行真实论坛互动。

测试覆盖脚本逻辑与模拟页面。真实网站结构、用户脚本权限隔离、网关表单、跨域策略、耳机听感和系统级触摸手势仍以实际环境验收为准。
