# QianYuan1437.github.io

[项目导航](https://143709123.xyz/)面向日常访问。[公开仓库目录](https://qianyuan1437.github.io/)可按来源、类型、名称和最近推送时间检索。

目录沿用[项目导航界面规范](https://github.com/QianYuan1437/143709123.xyz/blob/main/DESIGN.md)，在右上角「设置」切换外观、强调色、项目链接打开方式和 Fork 排序规则。默认在新标签页打开项目，原生仓库排在 Fork 前面。两站分别保存偏好。

按 `/` 聚焦搜索。来源和排序菜单支持方向键、Home、End、回车、空格和 Esc。点击项目打开站点或仓库，点击书签加入「收藏」。卡片或列表视图、排序方式、设置和收藏都保存在当前浏览器，收藏不会同步到 GitHub。恢复默认设置会保留收藏。

页面先读 `docs/repos-data.json`，再尝试更新 GitHub 公开数据。浏览器无需令牌。定时任务在每小时第 23 分钟排队，GitHub 可能延迟执行。只有目录内容改变时才提交快照。Pages 从 main 的 /docs 发布。

在仓库根目录使用 Node.js 22 或更高版本执行 `node --test scripts/catalog.test.mjs` 和 `node scripts/generate_repo_data.mjs`。站点地址例外在 `docs/catalog.mjs` 中维护。

在已安装 Chrome 和 `playwright-core` 的环境执行 `node scripts/catalog.browser.mjs`，可离线检查 17 种宽度下的布局和菜单边界，以及键盘操作、筛选排序、视图切换、收藏和设置持久化、快照回退和新增项目。可用环境变量 `PLAYWRIGHT_CORE` 指定已有模块目录。
