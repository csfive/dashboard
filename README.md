# 自学看板 · CS Five

[CS Five](https://csfive.org) 个人 CS 自学进度看板（CS50x Final Project），在线访问：[dash.csfive.org](https://dash.csfive.org)。

- 自动解析 [csfive](https://github.com/csfive) 各课程仓库的 README 进度表与个人提交记录（过滤机器人及其他贡献者）。
- 单屏极简排版，点击课程展开章节清单与代码/笔记入口，随浏览器语言自动切换中英文。

## 本地运行

```bash
bun install
bun run sync    # 同步最新课程进度与提交快照（支持 --source github）
bun run dev     # 本地预览
bun run test    # 运行前端 bun test 与后端 pytest
bun run build   # 类型检查 + 生产构建
cf deploy       # 部署到 Cloudflare Workers
```
