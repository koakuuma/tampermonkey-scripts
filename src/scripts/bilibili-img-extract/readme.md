# Bilibili 专栏原图链接提取

打开[专栏](https://search.bilibili.com/article/)中的文章、Opus、动态详情或个人空间的动态列表。脚本在对应工具栏添加操作按钮，鼠标悬停可查看用途。[本地安装文件](../../../dist/bilibili-img-extract.js)与[安装方法](../../../README.md#安装与更新)。也可查看[Greasy Fork 页面](https://greasyfork.org/zh-CN/scripts/521666-bilibili%E4%B8%93%E6%A0%8F%E5%8E%9F%E5%9B%BE%E9%93%BE%E6%8E%A5%E6%8F%90%E5%8F%962024%E6%94%B9%E7%89%88)。

## 选择和导出

- 可识别的正文图片默认选中。勾选按钮切换单张，专栏中独立图片也可点画面切换。懒加载或后来插入的图片会自动加入。
- 点击“•••”打开管理面板，支持全选、反选、逐张选择、复制原图链接、复制 Markdown 图片列表、下载 TXT。相同原图只导出一次，按正文顺序排列。
- 个人动态列表中每条动态单独选择。复制和导出只处理当前动态。
- 专栏、Opus 和动态详情还可逐张下载图片。最多同时请求三张，再次点进度按钮可取消。未完成的图片可单独重试。浏览器可能要求允许多个下载，跨域限制可能导致图片无法获取。
- 专栏与 Opus 可导出整篇 Markdown。正文导出与图片选择独立。

复制需要浏览器允许写入剪贴板。如果复制被拒绝，可改为下载链接文本。另有配套的 [MemeDownloader](https://koishi-shangxue-plugins.github.io/koishi-shangxue-apps/MemeDownloader.html) 可处理已提取的链接。

## 致谢

感谢 [Hui-Shao](https://greasyfork.org/zh-CN/scripts/456497-bilibili%E4%B8%93%E6%A0%8F%E5%8E%9F%E5%9B%BE%E9%93%BE%E6%8E%A5%E6%8F%90%E5%8F%91) 的原始脚本，本脚本在其基础上进行了修改和增强。

## 其他

- 本项目使用 `MIT 许可证`。
- 欢迎提交问题报告和拉取请求。
- 如果遇到任何问题，请在 [GitHub Issues](https://github.com/koakuuma/tampermonkey-scripts/issues/new/choose) 中提交 issue。
- 如果你喜欢这个脚本，欢迎给项目点个 Star!
