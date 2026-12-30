# Koishi Forum Discourse Reacter

在 [Koishi 论坛](https://forum.koishi.xyz/latest) 顶部增加爱心按钮。

- **单击**进入按最新时间排序的未读列表，键盘聚焦后也可按 Enter。
- **按住约半秒**后，爱心变红。脚本处理当前话题已挂载且允许点赞的帖子，显示已确认与待确认数量。页面新出现的帖子也会纳入。
- **松开即停**。指针移出、触摸取消、窗口失焦、页面隐藏或离开话题也会停止。已经发出的操作不会撤回。

同一次长按中，相同帖子最多触发一次。帖子按钮重绘时仍按帖子 ID 去重。尚未确认的操作在下一次手动长按时有 10 秒保护时间，脚本不会自动重试。

作者 shangxueink · MIT License · [反馈问题](https://github.com/koakuuma/tampermonkey-scripts/issues)
