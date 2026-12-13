# CS Five Dashboard

个人 CS 自学进度看板（CS50x Final Project），用于统一追踪 [CS Five](https://github.com/csfive) 系列课程的章节进度、学习节奏与里程碑记录。

## 设计目标

- **课程优先而非 Git 流水账**：以课程完成度、下一步待推进章节和可展开章节清单为核心，点击任意课程即可直接跳转官方课程页、个人作业代码目录与 [CS Five](https://csfive.org) 笔记。
- **真实数据口径**：只统计本人提交（自动过滤 `dependabot[bot]`、`renovate[bot]` 及其他贡献者），显式区分「在学课程」与「长期项目（笔记站与翻译书）」，并基于快照同步日而非最后提交日计算连续天数。
- **极简自解释 UI**：克制的暗/亮双主题配合双语义色（翠绿表示已完成与学习节奏、琥珀色高亮正在推进的课程），无第三方图表库依赖，一屏聚焦核心进度。

## 项目结构

```text
dashboard/
├── scripts/sync_data.py        # 数据同步脚本（支持本地仓库与 GitHub API）
├── tests/test_sync_data.py     # Python 数据解析与统计单元测试（pytest）
├── public/data/
│   ├── courses.json            # 解析后的课程章节进度与外链快照
│   └── commits.json            # 清洗后的本人提交与里程碑快照
└── src/
    ├── App.tsx                 # 三层看板界面（总览 / 节奏与课程 / 动态）
    ├── index.css               # 暗/亮双主题样式与响应式布局
    └── lib/
        ├── data.ts             # 类型定义、连续天数与状态辅助函数
        └── data.test.ts        # 前端日期与连续天数单元测试（bun test）
```

## 本地运行

```bash
bun install
bun run sync     # 从同级课程仓库（或 GitHub API）刷新 public/data/*.json
bun run dev      # 启动本地开发预览
bun run test     # 运行前端 bun test 与后端 pytest 单元测试
bun run build    # TypeScript 类型检查 + 生产构建
```

如需强制从远端 GitHub API 同步（例如 CI 定时任务），可运行：

```bash
python3 scripts/sync_data.py --source github
```
