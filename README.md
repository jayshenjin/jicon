# JICON · Figma 图标库插件

<img src="icon.png" width="96" alt="JICON" align="right" />

一个**界面中文、纯离线、可自己扩展**的 Figma / FigJam 图标库插件框架：点一下图标就把 SVG 作为矢量图层插入画布，支持搜索、分类、收藏、最近使用、自定义图标、双击改名、自定义取色器、**描边线宽数值可调**、**连续插入自动横向/竖向排列**和可拖拽调整的面板尺寸。

> **本仓库只包含框架代码，不含图标素材；** 图标数据由构建脚本在本机生成（产物已加入 `.gitignore`，不进入 Git）。内置图标来自 **Tabler Icons**（MIT License，可随插件公开分发），来源与许可详见 [NOTICE](NOTICE) 与下文「图标来源与许可」。

<img src="docs/preview.png?v=14" alt="JICON 插件界面预览：左侧为标题、卖点标签与 GitHub 地址，右侧为插件面板实拍" width="100%" />

---

## 功能

| 功能 | 说明 |
| --- | --- |
| 插入图标 | 点击网格中的任意图标，矢量节点出现在视口中心（连续点击时自动错开，见下）并自动选中；带 `myicons:id` / `myicons:name` 来源标记，方便日后批量替换 |
| 连续插入排列 | 底部「排列」可选**横向（默认）/ 竖向**：连续点击多个图标时自动错开摆放，横向排满自动换行、竖向排满自动换列，不再全叠在同一坐标、方便逐个选取；切换排列方式、改尺寸、移动视口、点画布空白处或间隔超过 30 秒后，自动从视口中心重新开始 |
| 流畅加载 | 图标分批渲染（每批 150 个），**下滑到底自动加载**下一批，不用点「加载更多」 |
| 搜索 | 按名称、标签、分类搜索，支持多关键词；按 `/` 快速聚焦搜索框 |
| 分组筛选 | 第一排：全部 N / 描边 5636 / 面性 1373 / 我的图标 N，四者互斥；描边、面性、我的图标均可双击改名、悬停右上角 × 删除标签（只移除标签不删图标，图标仍在「全部」里，可在「管理」→「已删除的标签」恢复），内置图标悬停左上角 × 可删除（「管理」里可单个或全部恢复），添加自定义图标时可选「同时放进」描边/面性，也可在「管理」里随时切换归类。第二排「个人」：★ 收藏 / 最近使用，与第一排互斥 |
| 分类筛选 | 搜索框右端内嵌下拉可选「全部分类」；展开时「我的分组」大类置顶，41 个内置中文分类子类在下（按数量排序，如系统、设计工具、形状…）；也可与第一排分组、搜索叠加筛选。选内置分类时自动退出「我的图标」，选分组时同步高亮对应分组标签 |
| 分组（仅自定义图标） | 第一排「我的图标」后面依次排列自定义分组标签（带数量，单击筛选、再点一次取消；**双击改名**，回车保存 / Esc 取消，重名会提示；**悬停右上角 × 删除分组**，组内图标不删除、自动回到默认「我的图标」），末尾是「＋ 新建分组」；回车后输入框自动收起、新分组标签立刻出现在「我的图标」后，同时出现在搜索框「全部分类」下拉顶部的「我的分组」中。默认「我的图标」不作为单独分组重复展示。添加图标时在「分组」字段选择或输入即可归类。分组列表随图标一起存本地，并写入文档 `pluginData` 兜底，换插件 ID 也不会丢 |
| 管理面板（跟随当前筛选） | 底部「管理」按当前筛选打开（全部 / 描边 / 面性 / 我的图标 / 分组 / 分类 / 收藏 / 最近使用），标题显示范围和数量，只列当前列表的图标：内置图标可点删除隐藏，自定义图标可切换归类或删除，长列表分批「显示更多」。右上角「一键清空」两次确认后清空当前列表里的自定义图标（内置不受影响）；下方「已删除的内置图标」可单个或全部恢复 |
| 双击改名 | 双击「描边 / 面性 / 我的图标」标签直接内联改名，回车 / 失焦保存，Esc 取消，清空恢复默认 |
| Figma 风格取色器 | 点击底部颜色色块弹出：SV 色板 + 色相条 + **Hex 输入框**（打开即聚焦，可直接粘贴 `#FF5733` / `FF5733` / 3 位缩写 `0f0`）；拖动或改色时列表预览实时变色且不跳回顶部 |
| 插入设置 | 尺寸（默认 24）、颜色（默认黑）、**线宽**（留空 = 保持图标原样；填数值覆盖）；描边图标默认 `stroke-width: 2`，可数值调粗细（描边图标与带描边的自定义 SVG 生效）；面性图标为实心无描边 |
| 可拖拽面板 | 拖左边缘改宽、顶部边缘改高、右下角同时改宽高（宽 280–1400、高 400–1600），三处热区透明无角标；尺寸自动记住 |
| 持久化 | 收藏、最近使用、设置、面板尺寸、自定义图标、自定义标签名都保存在本地（`figma.clientStorage`，并用当前文件的 `pluginData` 兜底），关闭重开仍在 |

---

## 快速开始

**前置条件**：Figma 桌面客户端（网页版不能加载本地插件）+ Node.js 18 及以上。

```bash
# 1. 克隆仓库
git clone https://github.com/jayshenjin/jicon.git
cd jicon

# 2. 本地生成图标数据与 code.js（首次会下载 @tabler/icons@3.60.0 到 .cache/）
npm run build
```

在你**本机**构建成功后，终端会打印（这只是本地构建日志，仓库里并没有这些图标文件）：

```
✔ 图标来源：Tabler Icons（MIT License）
✔ 图标数据：描边 5636 个 + 面性 1373 个 = 共 7009 个
✔ 已生成 code.js（6.73 MB）
```

3. 打开 Figma 桌面端 → 顶部菜单 **Plugins → Development → Import plugin from manifest…** → 选择本目录的 `manifest.json`。
4. 之后从 **Plugins → Development → JICON** 启动。

> `code.js` 与 `icons.json` 都在 `.gitignore` 里，属于本地产物，不会、也不应该提交到仓库。

### 构建命令

| 命令 | 作用 |
| --- | --- |
| `npm run build` | 已有 `icons.json` 就复用；没有就下载图标包并提取，然后生成 `code.js` |
| `npm run build -- --fresh` | 忽略已有 `icons.json`，重新下载并提取 |
| `npm run build -- --offline` | 不联网，只用已有的 `icons.json` 或 `.cache/` 缓存 |
| `npm run check` | 语法检查（`code.js` 与构建脚本） |

---

## 目录结构

```
jicon/
├── manifest.json            # Figma 插件声明（main 指向构建生成的 code.js）
├── ui.html                  # 插件界面：搜索、筛选、收藏、添加、管理、设置
├── src/
│   └── code.template.js     # 主线程逻辑模板（SEED_ICONS 为占位符，不含图标数据）
├── scripts/
│   └── build-icons.js       # 构建脚本：本地提取 Tabler 图标 → icons.json → 注入模板生成 code.js
├── icon.png                 # 插件图标 128×128 PNG（发布到 Community 时在发布对话框上传）
├── .github/
│   └── FUNDING.yml          # 仓库顶部 Sponsor 按钮的跳转配置（指向微信 / 支付宝赞赏页）
├── docs/
│   ├── preview.png          # README 展示图（1800×1350）
│   ├── social-preview.png   # GitHub 社交分享预览图（1280×640，在仓库 Settings → Social preview 上传）
│   ├── sponsor-wechat.jpg   # 微信支付赞赏码（640×869）
│   └── sponsor-alipay.jpg   # 支付宝赞赏码（640×959）
├── package.json
├── SPONSOR.md               # 支持作者说明页（仓库顶部 Sponsor 按钮指向这里）
├── LICENSE                  # MIT（仅覆盖本仓库代码）
├── NOTICE                   # 第三方图标来源与许可声明
└── .gitignore               # 忽略 code.js / icons.json / .cache 等本地产物
```

工作方式：`scripts/build-icons.js` 读取 `src/code.template.js`，把 `/*__SEED_ICONS__*/[]` 占位符替换成图标数组，输出到根目录 `code.js`。`manifest.json` 不写 `icon` 字段（Figma manifest 不支持，写了会导致本地开发插件出现 ⚠️ 警告）。

---

## 换成你自己的图标

### 方式 1：直接在插件面板添加（最省事）

点右下角 **+ 添加图标**，粘贴 `<svg>…</svg>`（或只贴内部路径）或批量选择 `.svg` 文件，保存即可。自定义图标保存在 Figma 本地，不改动插件文件。

### 方式 2：写入 `icons.json`（永久内置）

编辑本地的 `icons.json`（由构建生成，已被忽略），每条格式如下，再运行 `npm run build`：

```json
{
  "id": "my-back",
  "name": "Back",
  "original": "back",
  "category": "我的图标",
  "tags": ["箭头", "导航", "back"],
  "style": "line",
  "viewBox": "0 0 24 24",
  "body": "<path d=\"M19 12H5M12 19l-7-7 7-7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
}
```

- `body` 是 `viewBox` 网格内 `<svg>` 的内容；内置 Tabler 图标为 `0 0 24 24`，每个 path 自带 `fill` / `stroke` / `stroke-width` 表现属性。颜色写 `currentColor`（或 `fill="currentColor"` / `stroke="currentColor"`），插入时会替换成你设置的颜色。
- `style` 为 `line`（描边，可数值调 `stroke-width`）或 `bold`（面性实心）；如需接入自己的搜索分类，`tags` 里加中文关键词即可被搜到。
- 你也可以把 `icons.json` 整个替换成任何自己整理的图标集，框架逻辑完全不变。

---

## 图标来源与许可（请先阅读）

- **本仓库不包含图标文件**，`LICENSE` 中的 MIT 许可覆盖插件框架代码（`ui.html`、`src/code.template.js`、`scripts/` 等）。
- 内置图标来自 **[Tabler Icons](https://tabler.io/icons)**（npm 包 `@tabler/icons@3.60.0`），采用 **MIT License**，Copyright (c) 2020-2026 Tabler Icons contributors。MIT 许可允许使用、修改、再分发，包括随插件一起发布到 Figma Community，只需保留版权与许可声明。
- 构建脚本默认提取 Tabler 的 outline（描边，可数值调线宽）与 filled（面性）两种风格，合计 **7009 个**图标（描边 5636 + 面性 1373）；标签包含英文原名、官方英文标签以及由名称逐词翻译出的中文关键词（用于中文搜索）。
- 由于 MIT 允许再分发，**带图标的完整插件可以发布到 Figma Community**；本仓库仍只放框架，`icons.json` / `code.js` 纳入 `.gitignore`，让仓库保持轻量（需要图标时运行 `npm run build` 即可生成）。
- 如果你换成其他图标集，请自行确认其许可是否允许分发；本框架本身可用于任意图标数据。

更多说明见 [NOTICE](NOTICE)。

---

## 参考项目与技术取舍

调研过的现成方案（均为公开仓库）：

| 项目 | 亮点 | 为何没有直接用 |
| --- | --- | --- |
| [Pictogrammers/figma-plugin-generator](https://github.com/Pictogrammers/figma-plugin-generator) | 本地打包图标 + `createNodeFromSvg` 插入，完全离线 | 数据格式只支持单条 path，缺收藏 / 自定义导入 |
| [tabler/tabler-icons-figma](https://github.com/tabler/tabler-icons-figma) | Fuse.js 模糊搜索、分类标签、构建期打包 | 依赖 pnpm + Node 22 + Preact；本插件改用其上游图标数据 `@tabler/icons`，自建更轻的本地打包 |
| [atropical/iconsource](https://github.com/atropical/iconsource) | 用 `pluginData` 记录来源与 hash，支持非破坏性更新 | 强依赖网络与 Iconify |
| [ProCode-Software/proicons-figma](https://github.com/ProCode-Software/proicons-figma) | Svelte + Vite + UI3 | WIP，需 Bun，面向单一图标集 |
| [phosphor-icons/core](https://github.com/phosphor-icons/core) | 6 种字重、MIT 许可 | 曾用于早期版本；其图标为填充路径、无真正 `stroke-width`，无法数值调线宽，已换成描边式的 Tabler Icons |

本插件采用的组合式方案：本地打包 + SVG 插入（零运行时网络）、名称 / 标签 / 分类搜索、`pluginData` 来源标记、分批渲染防卡顿，并补上了原项目没有的插件内自定义图标管理、Hex 取色器和可拖拽面板。

---

## 支持作者 ☕

JICON 是业余时间做出来并开源的，代码保持 MIT，所有功能都不设付费墙。如果它帮你省下了找图标、切图、改色、导 SVG 的时间，欢迎请我喝杯咖啡（金额随意，心意到了就行）：

<table>
  <tr>
    <td align="center"><b>微信支付</b><br /><img src="docs/sponsor-wechat.jpg" width="220" alt="微信支付赞赏码" /></td>
    <td align="center"><b>支付宝</b><br /><img src="docs/sponsor-alipay.jpg" width="220" alt="支付宝赞赏码" /></td>
  </tr>
</table>

不花钱也一样支持：点个 ⭐ **Star**、提 Issue 告诉我哪里不好用、把 JICON 分享给需要的朋友，都是很大的帮助 🙏 更多说明见 [SPONSOR.md](SPONSOR.md)。

> 赞助完全自愿，不影响你使用本仓库的任何代码（MIT），也不改变仓库「只含框架、不含图标数据」的许可说明。

---

## License

代码采用 [MIT License](LICENSE)；内置图标来自 Tabler Icons，同为 MIT License，详见 [NOTICE](NOTICE)。
