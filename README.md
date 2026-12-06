# Moke 内容生产工作台

第一期内容生产工作台与无限画布。本仓库是可运行的界面骨架，不是完整生成管线。界面为中文。

GitHub 仓库与 GitHub Pages 站点都是公开的。

- 仓库：https://github.com/Eric19771203/moke-workbench
- 站点：https://eric19771203.github.io/moke-workbench/

---

## 中文

### 这是什么

面向 5 到 30 分钟超创短剧或电影短片的第一期工作台，以高质量成片为交付目标。高可辨识的视觉与故事性是第一生产力；电影级光影、声效、特技为它们服务。

建项时选择一条轨道。两条轨道的节点图整表替换，不混成一条链。

- **真人电影 / 短片**：11 个节点（意图锁定、研究与参考、结构与剧作、世界观与连续、视觉系统、分镜、提示词编译、生成、检查与迭代、剪辑声音与交付、复盘与沉淀）。硬门禁为 Phase 0、分镜功能检查、生成后检查。对照已安装的 moke 十一阶段与 `director-workflow-70@1.0.0`。
- **高质量日式动画电影 / 短片**：`animation-ai` 18 阶段全集（立项到归档，含建模、绑定、毛发、CFX），不裁短。每阶段保留验收条件；上一节点未完成时不能把本节点标为完成。

主视图是 tldraw 无限画布，预置六块板。侧栏节点与画布板可以互相定位、高亮。

| 画布板 | 用途 |
| --- | --- |
| 参考搜寻板 | 分区参考，每张只写一个职责 |
| 视觉母版 | 媒介域、审美族、材质与光影、禁止风格漂移 |
| 分镜带 | 从左到右的时间顺序镜头卡。拖动后按横向位置重新编号，不覆盖已改的正文 |
| 连续性账本 | 角色、道具、场景不变量 |
| 资产架 | 静帧、镜次、音频、三维资产与命名 |
| 台账 / 版本 | 提示词、参考职责、模型设置、评审与采用决定 |

右侧还有三块面板：

- **知识检索**：只读检索 Skill 索引，可按当前节点关键词过滤，展示名称、版本、摘要，并可把某一版本锁进当前项目。
- **生产台账**：记录提示词、参考职责、模型设置、版本、评审证据与采用 / 不采用 / 迭代。
- **连续性审计与单变量复盘**：身份、空间、接触、道具交接，以及「只改一个机制层」的复盘记录。

画幅和生成平台按每个项目填写，不写死「文案工具 → 某绘图 → 某视频模型」的商业链。Seedance 仅按需，不是唯一生成器。

### 在网页上打开

Pages 部署成功后，用浏览器打开：

https://eric19771203.github.io/moke-workbench/

该地址与仓库一样是公开的，不需要本地开发服务器。站点是静态构建，不能代替 `npm run dev`。

### 本地运行

需要 Node.js 20.19 或更高版本，或 Node.js 22.12 或更高版本（与 Vite 8 的要求一致）。

```bash
npm install
npm run dev
```

浏览器打开 http://localhost:5173/ 。

生产构建与本地预览：

```bash
npm run build
npm run preview
```

预览地址是 http://localhost:4173/moke-workbench/ 。构建使用的公共路径是 `/moke-workbench/`，与 Pages 项目站点一致。`dist` 是构建产物，不要提交。

### 怎么用

1. 建立项目：名称、成片时长（5–30 分钟）、轨道、本项目的画幅、本项目的生成平台，并填写 brief 五事实：叙事职责、主视觉职责、当前状态、运动几何、交付表面。五事实可以先占位；Phase 0 要求五事实齐全，或已显式标注假设与风险。
2. 沿节点往下走。本节点门禁未通过，或上一节点未完成，不能把本节点标为完成。门禁是本地勾选和已填写内容的检查，不是自动质检。
3. 在六块板上整理参考、视觉母版、分镜、连续性、资产和版本。侧栏与画布可以互相跳到对应的板。
4. 在知识面板搜索 Skill，把要用的名称和版本锁在项目里。
5. 在台账里记下提示词、参考职责、模型设置、版本和评审决定；在审计里记下连续性，并做单变量复盘。

项目数据保存在这台浏览器的 `localStorage`（键名 `moke-workbench-v1`）。画布快照按项目另存（键名 `moke-workbench-canvas-<项目 id>`）。换浏览器或清站点数据后，这些记录不会跟着走。

本应用没有接任何生成平台 API，也不另建模型编排。提示词和分镜方案写在工作台里，真正的生成仍在本应用之外完成。

### 知识索引

Pages 上的检索使用打进静态站点的索引快照：`public/api/knowledge/skills.json` 与 `public/api/knowledge/categories.json`。应用按站点根路径请求 `api/knowledge/skills.json` 和 `api/knowledge/categories.json`。

本地 `npm run dev` 和 `npm run preview` 在 `/workspace/moke-knowledge/index/` 存在时，仍只读该目录里的 `skills.json` 与 `categories.json`，不会改写它。该目录不存在时，开发与预览改用仓库里的快照。生产构建不读取这条本机路径。

知识面板不安装、不执行 Skill 包。界面里提到的 MCP 校验（`search_materials` → `get_material` 锁定 version）尚未接入，这里没有实时同步。

### 画布与 tldraw 许可

画布引擎是 tldraw（v5.7.0），按 [tldraw SDK license](https://github.com/tldraw/tldraw/blob/main/LICENSE.md) 授权。未配置官方商业许可密钥时，画布会显示官方许可水印。本工作台不隐藏、不绕过该水印。

若已有官方 license key，可在项目根目录建 `.env.local`，写入 `VITE_TLDRAW_LICENSE_KEY=你的密钥`，然后重启开发服务器。不要把密钥、`.env` 或 `.env.local` 提交进仓库。`.env.example` 里只有注释占位。

### GitHub Pages 如何部署

推送到 `main` 后，`.github/workflows/pages.yml` 用 GitHub Actions 执行 `npm ci` 与 `npm run build`，把 `dist` 部署到 GitHub Pages。Pages 的构建来源是 GitHub Actions，不是分支上的原始文件。也可以在 Actions 里手动运行该工作流。

不要提交 `node_modules`、`dist`、密钥或 tldraw 许可密钥。

### 技术栈

Vite 8、React 19、TypeScript、tldraw、Zustand。

---

## English

### What this is

A first-phase content production workbench and infinite canvas for 5–30 minute high-quality short films and super-short dramas. Recognizable visuals and story come first; cinematic light, sound, and effects support them. This repository is a working interface, not a full generation pipeline. The interface is in Chinese.

Choose one track when you create a project. The node graph is replaced as a whole; the two tracks are not mixed into one chain.

- **Live-action film / short**: 11 nodes (intent lock, research and reference, structure and drama, world and continuity, visual system, storyboard, prompt compile, generation, check and iteration, edit sound and delivery, retrospective). The hard gates are Phase 0, the storyboard function check, and the post-generation check. The graph follows the installed moke eleven-stage handbook and `director-workflow-70@1.0.0`.
- **High-quality Japanese animation film / short**: the full `animation-ai` 18-stage track, from project setup through archive, including modeling, rigging, hair, and CFX. It is not shortened. Each stage keeps its acceptance check. A node cannot be marked complete until the previous node is complete.

The main view is a tldraw infinite canvas with six boards. Sidebar nodes and canvas boards locate and highlight each other.

| Board | Role |
| --- | --- |
| Reference search | Partitioned references, one role per card |
| Visual master | Medium, aesthetic family, material and light, no silent style drift |
| Storyboard strip | Shot cards in left-to-right time order. After a drag, cards are renumbered by horizontal position; edited card text is kept |
| Continuity ledger | Character, prop, and location invariants |
| Asset rack | Stills, shots, audio, 3D assets, and names |
| Ledger / versions | Prompts, reference roles, model settings, review, and adopt / reject / iterate |

The right side has three panels:

- **Knowledge search**: read-only search of the Skill index. It can filter by the current node's keywords, show name, version, and summary, and lock one version onto the current project.
- **Production ledger**: prompts, reference roles, model settings, version, review evidence, and the decision to adopt, reject, or iterate.
- **Continuity audit and single-variable review**: identity, space, contact, and prop handoff, plus a review that changes only one mechanism layer.

Aspect ratio and generation platform are confirmed per project. The app does not hard-code a commercial chain from a writing tool to a particular image tool to a particular video model. Seedance is optional, not the only generator.

### Open it on the web

After the Pages deployment has succeeded, open:

https://eric19771203.github.io/moke-workbench/

The GitHub repository and this Pages site are both public. No local dev server is required. The site is a static build; it does not run the Vite dev server.

### Run it locally

Node.js 20.19 or newer, or Node.js 22.12 or newer (the range Vite 8 requires).

```bash
npm install
npm run dev
```

Open http://localhost:5173/ .

Production build and local preview:

```bash
npm run build
npm run preview
```

Preview is at http://localhost:4173/moke-workbench/ . The production `base` is `/moke-workbench/`, the same path as the GitHub Pages project site. `dist` is build output. Do not commit it.

### How to use it

1. Create a project: name, duration (5–30 minutes), track, aspect ratio for this project, generation platform for this project, and the five-fact brief: narrative role, primary visual role, current state, motion geometry, and delivery surface. The five facts may start as placeholders. Phase 0 requires the five facts to be filled in, or assumptions and risks to be marked explicitly.
2. Walk the nodes. A node cannot be marked complete until its gate passes and the previous node is complete. Gates are local checks of what you recorded, not automatic quality control.
3. Use the six boards for references, the visual master, the storyboard, continuity, assets, and versions. The sidebar and the canvas jump to the related board.
4. Search Skills in the knowledge panel and lock the name and version you intend to use.
5. Record prompts, reference roles, model settings, versions, and review decisions in the ledger. Record continuity in the audit, and write the single-variable review.

Project data stays in this browser's `localStorage` (key `moke-workbench-v1`). The canvas snapshot is stored separately per project (key `moke-workbench-canvas-<project id>`). Another browser, or clearing site data, does not keep those records.

No generation platform API is connected, and the app does not orchestrate models. Prompts and shot plans are written here; generation still happens outside this app.

### Knowledge index

On GitHub Pages, search uses the Skill index snapshot shipped with the static site: `public/api/knowledge/skills.json` and `public/api/knowledge/categories.json`. The app requests `api/knowledge/skills.json` and `api/knowledge/categories.json` relative to the site root.

When `/workspace/moke-knowledge/index/` exists, `npm run dev` and `npm run preview` still read `skills.json` and `categories.json` from that directory and do not modify it. When that path is absent, dev and preview use the snapshot in the repository. The production build does not read that machine path.

The knowledge panel does not install or execute Skill packages. The MCP check mentioned in the interface (`search_materials` → `get_material` to lock a version) is not connected. There is no live sync.

### Canvas and the tldraw license

The canvas is tldraw (v5.7.0), under the [tldraw SDK license](https://github.com/tldraw/tldraw/blob/main/LICENSE.md). Without an official commercial license key, the canvas shows the official license watermark. This workbench does not hide or bypass that watermark.

If you have an official license key, create `.env.local` in the project root with `VITE_TLDRAW_LICENSE_KEY=your-key`, then restart the dev server. Do not commit the key, `.env`, or `.env.local`. `.env.example` contains only a commented placeholder.

### How GitHub Pages is deployed

A push to `main` runs `.github/workflows/pages.yml`. GitHub Actions runs `npm ci` and `npm run build`, then deploys `dist` to GitHub Pages. The Pages source is GitHub Actions, not the raw files on a branch. The same workflow can be run manually from the Actions tab.

Do not commit `node_modules`, `dist`, secrets, or a tldraw license key.

### Stack

Vite 8, React 19, TypeScript, tldraw, and Zustand.
