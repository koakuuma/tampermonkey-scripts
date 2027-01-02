# Tampermonkey Scripts

一组可独立安装的用户脚本，使用 TypeScript 开发，由 Webpack 生成单文件。只需安装自己用到的脚本。

## 安装与更新

在 [Tampermonkey](https://www.tampermonkey.net/) 中打开下表对应的安装链接。若浏览器仅显示源码，复制整个文件到用户脚本编辑器并保存。更新已有脚本时建议直接替换原内容，避免重复运行。

**本地验收**请使用 [dist](dist/) 中的文件。表格的安装链接指向 GitHub 主分支，本地未发布的修改不会出现在这些链接中。每项的说明页包含使用步骤和限制。

<!-- scripts:start -->
| 脚本与说明 | 版本 | 功能 | 支持域名 | 脚本权限 | 安装 |
| --- | --- | --- | --- | --- | --- |
| [ASMR音频声道反转](src/scripts/asmr-channel-swap/readme.md) | 1.4.0 | 左右声道独立音量、平衡与互换，支持多播放器切换、原声对比和限制增益。 | www.asmr.one | none | [安装](https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/asmr-channel-swap.js) |
| [Bilibili专栏原图链接提取2024改版](src/scripts/bilibili-img-extract/readme.md) | 5.6.0 | 提取 B 站专栏、Opus 和动态原图。支持选择、复制链接或 Markdown、批量下载、重试与文章导出。 | www.bilibili.com<br>t.bilibili.com<br>space.bilibili.com | none | [安装](https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/bilibili-img-extract.js) |
| [网关自动登录](src/scripts/gateway-auto-login/readme.md) | 3.6.0 | 双网关自动登录，可选择由用户脚本记住密码，支持手动接管和有限次数重试。 | 172.19.0.1<br>192.168.255.4 | GM_getValue<br>GM_setValue | [安装](https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/gateway-auto-login.js) |
| [Koishi Forum Discourse Reacter](src/scripts/koishi-forum-discourse-reacter/readme.md) | 0.7.0 | 短按查看未读内容，长按处理当前话题的可点赞帖子，支持取消、去重和计数。 | forum.koishi.xyz | none | [安装](https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/koishi-forum-discourse-reacter.js) |
| [Koishi Market Registry Redirector](src/scripts/koishi-market-redirector/readme.md) | 4.10.0 | 校验 Koishi 市场镜像，支持竞速或按序请求、代理总开关、来源状态、搜索增强和时间显示优化。 | koishi.chat | none | [安装](https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/koishi-market-redirector.js) |
| [米游社帖子图片链接提取](src/scripts/miyoushe-img-extract/readme.md) | 1.6.0 | 按正文顺序去重提取米游社原图，支持懒加载、复制链接、Markdown 和 TXT 下载。 | www.miyoushe.com | none | [安装](https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/miyoushe-img-extract.js) |
| [NPM Code Tab Redirector](src/scripts/npm-code-redirector/readme.md) | 1.2.0 | 点击 npm 的 Code 标签进入包编辑器，正确处理作用域与版本路径，保留浏览器组合键。 | www.npmjs.com | none | [安装](https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/npm-code-redirector.js) |
| [QQ 机器人开发文档一键下载](src/scripts/qq-bot-docs-downloader/readme.md) | 1.3.0 | 按目录或章节下载 QQ 机器人开发文档为 Markdown 压缩包，支持取消、失败重试和链接修复。 | bot.q.qq.com | GM_addStyle | [安装](https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/qq-bot-docs-downloader.js) |
| [网页存储清理器](src/scripts/storage-cleaner/readme.md) | 1.1.0 | 按类别预览并清理当前站点存储，核对删除状态，支持摘要或手动选择原始数据导出。 | 所有站点 | GM_registerMenuCommand | [安装](https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/storage-cleaner.js) |
| [X (Twitter) 视频双击全屏](src/scripts/x-video-fullscreen/readme.md) | 1.7.2 | 双击视频全屏开声、退出静音。首页自动开播和自动播放声音可分别设置，默认静音，单独记住暂停。图片与 GIF 支持滑动、缩放、拖出关闭及可调预加载，侧栏推荐可选隐藏。 | x.com<br>twitter.com | none | [安装](https://raw.githubusercontent.com/koakuuma/tampermonkey-scripts/refs/heads/main/dist/x-video-fullscreen.js) |
<!-- scripts:end -->

清理器只通过脚本菜单执行操作。网关脚本提供独立的密码保存选项，升级前请阅读[旧配置迁移说明](src/scripts/gateway-auto-login/readme.md)。更新与权限变化见[变更记录](CHANGELOG.md)。

## 开发

采用 [.nvmrc](.nvmrc) 指定的 Node.js 和 Yarn Classic 1.22.22。

```sh
yarn install --frozen-lockfile
yarn dev
```

开发文件放入 `dist-dev/`。生产构建、文档生成与本地检查分别执行以下命令。首次运行浏览器测试前需要安装 Chromium 无头版。

```sh
yarn build
yarn docs
yarn playwright-core install --only-shell chromium
yarn run check
```

[构建说明](BUILD.md) 包含单脚本构建、目录结构、测试方法和发布检查。欢迎通过 [GitHub Issues](https://github.com/koakuuma/tampermonkey-scripts/issues) 反馈问题或提交 Pull Request。反馈时请去除密码、Cookie 和原始存储导出文件。

## 许可

项目采用 [MIT 许可证](LICENSE)。生产文件会附上实际使用的第三方运行库许可。脚本原作者与参考项目见对应说明页。
