# Koishi Market Registry Redirector

打开 [Koishi 插件市场](https://koishi.chat/zh-CN/market/)，点击标题处的“配置镜像源”。可从[仓库安装](../../../README.md#安装与更新)，另有[Greasy Fork 页面](https://greasyfork.org/zh-CN/scripts/533105-koishi-market-registry-redirector)。

## 镜像和代理

- 可新增、删除、上移或下移镜像。至少保留一个有效的 HTTP 或 HTTPS 地址。保存后下次请求生效。
- **默认优先最快有效结果**。上次成功的镜像先启动，响应慢或失败时启动备用源。开启“按列表顺序逐一请求”后依次尝试。
- 只有总开关和当前行都启用代理时才使用代理。每行标出实际路径。默认三项均直连，分别是 `https://registry.koishi.chat`、`https://koishi-shangxue-plugins.github.io/koishi-registry-aggregator/market.json` 和 `https://koishi-registry.yumetsuki.moe/index.json`。
- 镜像请求不带原页面的登录凭据和自定义请求头。代理能看到目标镜像地址，请只使用可信的地址。
- 超时默认 5000 毫秒，覆盖响应正文。HTTP 错误、维护页、无效 JSON 和无有效插件列表的响应会被跳过。成功时停止其他请求，取消时不会启动新请求。

## 查看来源和恢复

页面显示索引来源、直连或代理、耗时和最近一次成功时间。点击来源复制地址。默认禁用普通请求的磁盘缓存。可选开启“所有镜像不可用时使用上次索引”，此时单独保存一份已验证的索引到 Cache Storage。回退时标明“离线索引”及原时间，清理该站点缓存也会删除这份副本。

市场加载失败时可恢复默认配置或单次禁用脚本。插件卡片支持选择 NPM 官方站、NPM Mirror、可用的仓库和主页。头像、原生控件与组合键点击保留原行为。保留搜索增强、URL 关键词、更新时间显示及返回顶部按钮。

## 请求边界

只匹配目标注册表的域名和路径。完整镜像选择与内容校验用于 GET fetch 请求。XHR 的 open 和页面收到的 FETCH 消息只能同步替换直连地址，遇到需代理的行时保留原地址。其他页面请求沿用原行为。

感谢提供镜像的维护者。欢迎[反馈失效镜像](https://github.com/koakuuma/tampermonkey-scripts/issues)。
