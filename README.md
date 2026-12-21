# JICON · Figma 图标库插件

<img src="icon.png" width="96" alt="JICON" align="right" />

一个**界面中文、纯离线、可自己扩展**的 Figma / FigJam 图标库插件框架：点一下图标就把 SVG 作为矢量图层插入画布，支持搜索、分类、收藏、最近使用、自定义添加图标、双击改名、自定义取色器和可拖拽调整的面板尺寸。

> **本仓库只包含框架代码，不包含任何图标素材，在 GitHub 上也不会有图标文件。**  
> 你克隆到**自己的电脑**并运行 `npm run build` 后，脚本才会在本机从 npm 下载 `iconsax-react`，提取 Linear（线性）与 Bold（粗体）两种风格共 1986 个图标（993 + 993）用于生成 `code.js`。这些图标数据只生成在你电脑本地，已被 `.gitignore` 忽略，不会进入 Git，也不会出现在这个仓库里。

<img src="docs/preview.png" alt="JICON 插件界面预览：左侧为标题、卖点标签与 GitHub 地址，右侧为插件面板实拍" width="100%" />

---

## 功能

| 功能 | 说明 |
| --- | --- |
| 插入图标 | 点击网格中的任意图标，矢量节点出现在视口中心并自动选中；带 `myicons:id` / `myicons:name` 来源标记，方便日后批量替换 |
| 流畅加载 | 图标分批渲染（每批 150 个），**下滑到底自动加载**下一批，不用点「加载更多」 |
| 搜索 | 按名称、标签、分类搜索，支持多关键词；按 `/` 快速聚焦搜索框 |
| 来源筛选 | 全部风格 / Iconsax 线性 / Iconsax 粗体 / 自定义添加；分类下拉随来源联动（线性 32 类、粗体 32 类、自定义为自己的分类） |
| 自定义添加 | 面板内「+ 添加图标」：粘贴 SVG 或批量导入 `.svg` 文件；支持收藏、最近使用、导出 JSON |
| 双击改名 | 双击「自定义添加 N」标签直接内联改名，回车 / 失焦保存，Esc 取消，清空恢复默认 |
| Figma 风格取色器 | 点击底部颜色色块弹出：SV 色板 + 色相条 + **Hex 输入框**（打开即聚焦，可直接粘贴 `#FF5733` / `FF5733` / 3 位缩写 `0f0`）；拖动或改色时列表预览实时变色且不跳回顶部 |
| 插入设置 | 尺寸（默认 24）、颜色（默认黑）；线宽默认**保持图标原貌**（线性保留 Iconsax 原始 1.5，粗体为纯填充无描边），只有勾选「改线宽」才覆盖，且只对线性图标生效 |
| 可拖拽面板 | 拖左边缘改宽、顶部边缘改高、右下角同时改宽高（宽 280–1400、高 400–1600），三处热区透明无角标；尺寸自动记住 |
| 持久化 | 收藏、最近使用、设置、面板尺寸、自定义图标、自定义标签名都保存在本地（`figma.clientStorage`，并用当前文件的 `pluginData` 兜底），关闭重开仍在 |

---

## 快速开始

**前置条件**：Figma 桌面客户端（网页版不能加载本地插件）+ Node.js 18 及以上。

```bash
# 1. 克隆仓库
git clone https://github.com/jayshenjin/jicon.git
cd jicon

# 2. 本地生成图标数据与 code.js（首次会下载 iconsax-react@0.0.8 到 .cache/）
npm run build
```

在你**本机**构建成功后，终端会打印（这只是本地构建日志，仓库里并没有这些图标文件）：

```
✔ 图标数据：线性 993 个 + 粗体 993 个 = 共 1986 个
✔ 已生成 code.js（1.62 MB）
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
│   └── build-icons.js       # 构建脚本：本地提取图标 → icons.json → 注入模板生成 code.js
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
  "body": "<path d=\"M19 12H5M12 19l-7-7 7-7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
}
```

- `body` 是 24×24 `viewBox` 内 `<svg>` 的内容；颜色写 `currentColor`，插入时会替换成你设置的颜色。
- `style` 为 `line`（会按需响应线宽覆盖）或 `fill`（纯填充，不改描边）。
- 你也可以把 `icons.json` 整个替换成任何自己整理的图标集，框架逻辑完全不变。

---

## 图标来源与许可（请先阅读）

- **本仓库不包含图标文件**，`LICENSE` 中的 MIT 许可仅覆盖插件框架代码（`ui.html`、`src/code.template.js`、`scripts/` 等）。
- 图标素材版权归 **Iconsax / Lusaxweb** 所有，适用 Iconsax 自有免费许可（<https://docs.iconsax.io/license-and-terms/license>），**不是 MIT / CC0**；`iconsax-react` npm 包的 MIT 许可只覆盖其 React 封装代码，不覆盖图标本身。
- 该许可**允许**个人 / 商业项目集成使用、修改图标，并允许分享「代码中集成了免费图标」的源代码，但要求保留来源声明；**禁止**转售、再授权、再分发图标本体（散图或打包），也禁止把整套图标上传到 GitHub / 网站供公开下载。
- 因此：构建脚本只在你本机下载并生成图标数据用于**个人自用**，产物 `icons.json` / `code.js` 已纳入 `.gitignore`，请**不要**把它们提交到任何公开仓库或分发给他人。如果要在 Figma Community 发布带 Iconsax 全套图标的插件，请先联系 <https://iconsax.io> 取得书面许可。
- 想公开分发带图标的整包插件，建议把 `icons.json` 换成 MIT / Apache-2.0 / ISC 许可的图标集（如 Lucide、Tabler Icons、Phosphor、Remix Icon、Heroicons、Material Symbols 等），框架与体验全部保留。

更多说明见 [NOTICE](NOTICE)。

---

## 参考项目与技术取舍

调研过的现成方案（均为公开仓库）：

| 项目 | 亮点 | 为何没有直接用 |
| --- | --- | --- |
| [Pictogrammers/figma-plugin-generator](https://github.com/Pictogrammers/figma-plugin-generator) | 本地打包图标 + `createNodeFromSvg` 插入，完全离线 | 数据格式只支持单条 path，缺收藏 / 自定义导入 |
| [tabler/tabler-icons-figma](https://github.com/tabler/tabler-icons-figma) | Fuse.js 模糊搜索、分类标签、构建期打包 | 依赖 pnpm + Node 22 + Preact，面向固定开源图标集 |
| [atropical/iconsource](https://github.com/atropical/iconsource) | 用 `pluginData` 记录来源与 hash，支持非破坏性更新 | 强依赖网络与 Iconify |
| [ProCode-Software/proicons-figma](https://github.com/ProCode-Software/proicons-figma) | Svelte + Vite + UI3 | WIP，需 Bun，面向单一图标集 |
| [lusaxweb/iconsax](https://github.com/lusaxweb/iconsax) | 六种风格各约 1000 个图标 | 图标素材适用 Iconsax 自有许可；本仓库通过 `iconsax-react` 在本地提取 Linear + Bold 用于个人自用 |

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

代码采用 [MIT License](LICENSE)。图标素材不在此许可范围内，详见 [NOTICE](NOTICE)。
