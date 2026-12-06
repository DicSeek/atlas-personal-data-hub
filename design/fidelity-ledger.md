# Atlas — Fidelity Ledger

对照基准：`design/concept-overview.png`、`concept-sources.png`、`concept-tasks.png`、`concept-mobile.png`。
渲染方式：Playwright Chromium（本机内置 Browser/IAB 不可用，使用 fallback），`1536×1024` 与概念图原生 `1024×1536`（移动端）视口；每轮均用 `view_image` 同时检查概念图与最新截图。

## 一、几何与排版对照（overview，impl → concept）

| 检查点 | 概念图 | 实现 | 结果 |
| --- | --- | | --- |
| 图表面板左/右缘 x | 168 / 1480 | 168 / 1479 | ✅ ±1px |
| 图表面板顶/底 y | 328 / 618 | 328 / 617 | ✅ ±1px |
| 下方 band 顶 y | 640 | 640 | ✅ |
| band 分栏 x | 993 / 1015 | 993 / 1015 | ✅ |
| 表格竖线 x | 195/370/683/807/966 | 195/371/683/808/966 | ✅ ±1px |
| 表格横线 y | 714/764/823/881/939 | 714/764/822/880/939 | ✅ ±1px |
| Sources 行线 y | 766/826/885 | 765/825/885 | ✅ ±1px |
| 图表网格 | 434/473/512/552 + 基线 590 | 434/473/512/552/590 | ✅ 完全一致 |
| 标题 / 面板标题 / 图例 / 统计数字 / 表头 / 单元格 / 来源行 | 见 `_m.py` 墨迹框 | 21 个采样点全部 ≤2px，仅 "1,260" 宽 +10px（Inter 与概念描边字差异） | ✅ |

## 二、五项以上具体对照点

1. **色板与表面**：canvas `#f2f2f2`、rail `#ebeaeb`、按钮 `#1457be`、代码蓝 `#236ee7`、阅读黄 `#f9cc1d`、健身绿 `#3eb465`，逐点取样写入 `tokens.css`。✅
2. **图表**：SVG 用户单位与 CSS px 1:1 映射；`preserveAspectRatio="none"` 消除 letterbox；三条曲线的起止 x、峰值位置（code 峰 x≈835、reading 峰 x≈1101、fitness 起点 x≈1027）由概念图逐像素描摹后写入 `chartProfiles.ts`；淡色纯填充（`#d1dbed` / `#f9e7c3` / `#cae5c9`）。✅
3. **字体层级**：page-title 37、panel-title 27、legend 19、stat-label 23、th 20、td 22、source 22、range/btn 22（概念图为 AI 描边字，实现用 Inter 实体字，宽度经 `scaleX` 微调对齐）。✅
4. **左栏**：121px、图标 38px/1.7 描边、18px 标签、≈90px 步进、非激活纯黑；总高与概念一致。✅
5. **容器模型**：圆角面板 + 分隔线 + 无阴影，band 两栏 826px/21px 间距；移动端变为单列 + 底部 tab bar。✅
6. **Tasks 页**：标题 54px、输入框 60px 蓝色 focus 描边、Add 药丸按钮、Open 前 4 条可见（其余滚动）、Done 3 条、底部 All·Open·Done 胶囊。✅
7. **Sources 页**：5 行表格（Name/Type/Status/Last synced/Records + 操作列）、API/CSV/Manual 分段控件、GitHub username 表单与右下主按钮。✅
8. **移动端**：原生 1024×1536 视口下标题、三行统计、图表面板（点状图例 + 10 条竖网格 + 渐变填充）、5 条最近活动、5 格 tab bar 与概念逐项对齐。✅

## 三、首屏文案 diff

概念图首屏可见文案与实现逐条一致：`Overview / Coding* / Reading / Fitness / Finance / Tasks`、`Search`、`Last 30 days`、`Sync now`、`Activity summary`、`428 Commits`、`1,260 min Reading`、`26 Active days`、`Activity across sources`、`Code / Reading / Fitness`、`Recent activity`、`Source / Title / When`、三行活动、`Sources` 及四个来源与同步时间。

唯一差异：概念图 rail 写作 `Ooding`（AI 生成笔误）→ 实现修正为 `Coding`。

## 四、有意偏差（不修）

- 不复刻概念图右下角「AI生成 WORKBUDDY」水印与 OS 窗口 chrome。
- 概念图统计数字为描边空心字（AI 瑕疵）→ 用 Inter 300 实体细体。
- Tasks 概念图按钮写 `And`（笔误）→ 用 `Add`。
- 概念图 overview 的 Sources 面板与 `concept-sources.png` 表格状态自相矛盾（Readwise 一处 attention 一处 connected）→ 统一用 seed 单一数据源（Readwise = Attention）。
- Tasks/Sources 概念图 rail 图标与 overview 不一致 → 统一用 overview 图标。
- 概念图 fitness 面积在 x≈1255 有垂直分界瑕疵 → 不复刻。
- 桌面图表无 x 轴标签（与概念一致）；hover 才显示日期与数值 tooltip。

## 五、交互回归（Playwright，16 项全部通过）

页面身份/非空/无 overlay · 统计数字与 SVG 1:1 比例及 5 条网格 y 坐标 · 7/30/90 天切换与 Esc 关闭 · legend 开关 · hover tooltip 三档边界 · 搜索过滤/清空/空态 · Sync 禁用态+新增活动+断连来源保持 · 四个领域页搜索 · 任务空白拦截/新增/完成/重开/筛选/隐藏行可达 · 刷新持久化 · Sources 连接/断开/API 不重复 · CSV 与 Manual 表单 · 移动端搜索展开/收起 · 五个 tab 与头像入口 · 9 个视口无横向溢出 · 控制台 0 error / 0 warning / 0 失败资源。

## 六、已知限制

- 数据为本地确定性 seed（localStorage 持久化），未接真实 API。
- 概念图为位图，文字边缘存在 AI 抗锯齿差异；实现以字号/字重/字距对齐，未做逐像素字形复刻。
- 浏览器覆盖：Chromium（桌面 1536×1024、移动 390×844 与 1024×1536）；未测 Firefox/Safari 与真实触屏手势。
