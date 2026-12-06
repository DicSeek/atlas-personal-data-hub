# Atlas — Personal data hub

一个个人数据看板前端：把编码、阅读、健身、财务、任务和数据来源汇总在一个界面里。

## 状态

高保真可交互原型。数据来自本地确定性 seed（`src/data/seed.ts`），通过 `localStorage`
持久化，**尚未接入任何真实 API**——`Sync now` 只是模拟同步。

## 功能

- Overview：活动图表（7 / 30 / 90 天）、图例开关、hover tooltip、统计与最近活动
- Coding / Reading / Fitness / Finance：各领域视图 + 全局搜索过滤
- Tasks：新增、完成、重开、按 All·Open·Done 筛选
- Sources：连接/断开来源、API / CSV / Manual 三种接入表单
- 桌面左栏导航 + 移动端底部 tab bar，9 个视口无横向溢出

## 快速开始

```bash
npm install
npm run dev        # 本地开发
npm run typecheck  # 类型检查
npm run build      # 生产构建，输出到 dist/
```

## 设计稿与验收

`design/` 存放概念图与 `fidelity-ledger.md`（几何/排版对照、文案 diff、交互回归记录）。

## 已知限制

- 未接入真实数据源
- 仅在 Chromium 验证，Firefox / Safari 与真实触屏手势未测
- 仓库内没有自动化测试脚本，回归为手动执行

## 许可证

GNU General Public License v3.0 only — 见 [LICENSE](./LICENSE)。
