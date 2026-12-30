# NPM Code Tab Redirector

在 `www.npmjs.com/package/*` 页面，普通点击当前包的 Code 标签会前往 [npm-package-editor](https://koakuuma.github.io/npm-package-editor/)。只传递包名。

| 当前页面 | 编辑器收到的包名 |
| --- | --- |
| `/package/vue` | `vue` |
| `/package/@lab/demo/` | `@lab/demo` |
| `/package/@lab/demo/v/1.2.3` | `@lab/demo` |

版本页地址中的 `/v/版本` 会被去掉，编辑器展示的版本由编辑器决定。要保留原站 Code 页面，可以用 Ctrl、Cmd、Shift 或鼠标中键打开。其他包、其他站点、下载链接、非 Code 参数与原本指向新窗口的链接沿用浏览器行为。

[安装或更新](../../../README.md#安装与更新)
