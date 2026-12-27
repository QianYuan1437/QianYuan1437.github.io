# QianYuan1437.github.io

[项目导航](https://143709123.xyz/)面向日常访问。[公开仓库目录](https://qianyuan1437.github.io/)可按来源、类型、名称和最近推送时间检索。

页面先读 `docs/repos-data.json`，再尝试更新 GitHub 公开数据。浏览器无需令牌。定时任务在每小时第 23 分钟排队，GitHub 可能延迟执行。只有目录内容改变时才提交快照。Pages 从 main 的 /docs 发布。

在仓库根目录使用 Node.js 22 或更高版本执行 `node --test scripts/catalog.test.mjs` 和 `node scripts/generate_repo_data.mjs`。站点地址例外在 `docs/catalog.mjs` 中维护。
