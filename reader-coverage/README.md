# 本地阅读器覆盖清单

首次盘点的仓库版本为 `3cfaa0331a4c353c7338f5744de95ee85bdd2453`。原版离线阅读器及其十章的正文、公式和链接快照保存在本机的 `baseline/`。原版 HTML 的 SHA-256 前 16 位为 `803fbd9763378666`。

`coverage.jsonl` 每行记录一次来源使用或一张卡。用 `key` 恢复，用 `file`、`line`、`canonical` 和 `scope` 定位。公式的 `whole` 是整式解释，`operands` 是数学语法树里实际可点击的子对象。`pages` 记录正文编排位置，`referencedFrom` 还纳入引用它的章节。`sourceHash` 和 `dependencyHash` 用于识别需要重开的条目。`status` 为 `verified` 表示该项的 `evidence` 检查已通过。

`tex.jsonl` 单独记录原稿的每一次公式和图内标记，`matches` 指向阅读器条目。正文公式按原稿顺序一一对应。五处公式调整了网页分行，复核时合并显示块并比较数学内容。图内同一记号可在多幅子图出现，各次使用共同指向该图的图注明细。主定理证明在 TeX 第 7 章，在阅读器中挂在引言的定理下。参考文献按原稿实际引用的 26 部作品核对。

## 复验与恢复

从本地仓库根目录运行。已有比较基线应一直保留。

```sh
node reader-coverage/inventory.mjs
node --test mdx/build/*.test.js
npm run build
PUPPETEER_MODULE=/opt/homebrew/lib/node_modules/@marp-team/marp-cli/node_modules/puppeteer-core node reader-coverage/browser.cjs
python3 reader-coverage/verify.py
python3 reader-coverage/tex-inventory.py
python3 reader-coverage/reconcile.py
```

浏览器脚本在关闭联网的 Chrome 中打开本地 HTML，逐章比较原文、原始 TeX、编号和已有链接。它检查鼠标、键盘、移动触摸模拟和折叠证明定位，再用已访问目标集合遍历浮窗。§6–§7 的比较在内存中按语义锚点重排旧版章节，再逐一比较正文、原始公式、编号和链接。历史基线保持只读。当前截图和可达目标保存在本机的 current/，锚点快照为 browser-targets.json。最后一个脚本独立扫描 MDX 分隔符，并核对生成卡片、编号定义、书目和浏览器可达性。

原有度量模板还支持以 (t) 为形变参数的两种度量和一个共形因子。正文没有调用这三个实例。模板测试和静态引用检查覆盖它们。整数维数、区间端点、求和索引及表示图形延续的省略号，在所在解释已给出含义时结束展开。

英文整式解释位于 `mdx/readings/`，按章节、规范文件和原式组织。相同对象可用已有 ID，局部改义的原式在 MDX 使用位置显式绑定。正文中的整条公式是第一个悬停目标，各成分在浮窗中逐层展开。五幅插图的图注编号可打开对应记号。
