<p align="center">
  <img src="./public/workforest_icon_128.png" width="96" height="96" alt="WorkForest 图标">
</p>

<h1 align="center">WorkForest</h1>

<p align="center">
  <strong>把复杂目标拆成任务树，只看现在能做的下一步。</strong><br>
  <sub>一款面向 Windows 的本地优先任务管理工具：保留项目结构，自动汇总当前行动，并让进展、优先级和任务标签始终可追踪。</sub>
</p>

<p align="center">
  <a href="https://sigerson925.github.io/workforest/">在线产品介绍</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#核心功能">核心功能</a> ·
  <a href="#项目架构">项目架构</a> ·
  <a href="#常见问题">常见问题</a> ·
  <a href="https://github.com/sigerson925/workforest/issues">问题反馈</a>
</p>

<p align="center">
  <a href="https://github.com/sigerson925/workforest/releases/latest"><img src="https://img.shields.io/github/v/release/sigerson925/workforest?style=flat-square&label=release&color=08725c" alt="最新版本"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0--only-08725c?style=flat-square" alt="GPL-3.0-only 许可证"></a>
  <img src="https://img.shields.io/badge/platform-Windows_10%2F11-0078d4?style=flat-square&logo=windows11&logoColor=white" alt="支持 Windows 10 和 Windows 11">
  <img src="https://img.shields.io/badge/data-local--first-475467?style=flat-square" alt="本地优先">
  <a href="https://github.com/sigerson925/workforest/actions/workflows/deploy-pages.yml"><img src="https://github.com/sigerson925/workforest/actions/workflows/deploy-pages.yml/badge.svg" alt="宣传页部署状态"></a>
</p>

## 为什么选择 WorkForest？

普通待办清单适合一次性事项，但多步骤项目很快会遇到结构丢失、下一步不清楚和过程难追踪的问题。WorkForest 把“规划”和“执行”放在同一个任务树中：拆分时保留上下文，执行时只呈现真正可行动的叶子任务。

| 常见阻力                       | WorkForest 的处理方式                            |
| ------------------------------ | ------------------------------------------------ |
| 项目与子任务混在平铺列表中     | 用递归工作树保留目标、任务和子任务之间的关系     |
| 每次开始工作都要重新判断下一步 | 自动汇总仍在进行且没有子任务的活跃叶子任务       |
| 优先级写了却不直观             | 通过当前行动队列的顺序映射 P0–P3，并支持拖拽调整 |
| 任务完成后过程随之消失         | 进展记录和任务事件采用只追加模型，保留推进轨迹   |
| 标签体系难以贴合自己的工作     | 六种稳定任务类型可统一修改标题、颜色和排列顺序   |
| 不希望任务数据上传到第三方服务 | 数据默认保存在当前设备的 IndexedDB 中，无需账号  |

## 核心功能

| 能力                     | 说明                                                                     |
| ------------------------ | ------------------------------------------------------------------------ |
| **递归任务树**           | 按工作树、任务和任意层级子任务组织复杂项目。                             |
| **当前行动队列**         | 从所有可见工作树中派生可执行叶子任务，支持搜索、筛选、分类、分组和排序。 |
| **拖拽优先级**           | 调整队列位置即可更新 P0–P3 优先级，变更通过领域服务持久化。              |
| **自定义任务标签**       | 保持六种类型标识稳定，同时自定义标题、颜色和显示顺序。                   |
| **进展与事件历史**       | 为任务追加进展记录，并保留创建、修改、关闭和重新打开等事件。             |
| **关闭、归档与重新打开** | 关闭状态按任务树规则传播；重新打开子任务时恢复必要的上层路径。           |
| **到期日期与负责人**     | 为执行事项补充时间和责任信息，集中在任务详情与当前行动中查看。           |
| **本地桌面体验**         | React 前端运行在 Tauri 2 桌面壳中，提供 Windows 原生窗口与 NSIS 打包。   |

## 快速开始

### 先体验产品思路

打开 [WorkForest 在线产品介绍](https://sigerson925.github.io/workforest/)，可以直接体验任务拆分、当前行动变化以及任务标签标题和颜色编辑。演示数据只存在于当前页面，不会保存或上传。

### 在浏览器中运行源码

需要 Node.js `20.19+` 或 `22.13+`，以及 npm `10+`。

```bash
git clone https://github.com/sigerson925/workforest.git
cd workforest
npm ci
npm run dev
```

开发服务器固定运行在 `http://localhost:5173`。

### 运行 Windows 桌面版

先安装 Rust stable（MSVC toolchain）、Microsoft C++ Build Tools、Windows SDK 和 Microsoft Edge WebView2 Runtime，然后运行：

```bash
npm ci
npm run tauri:dev
```

Tauri 的 Windows 环境准备可参考官方 [Prerequisites](https://v2.tauri.app/start/prerequisites/) 文档。

> [!NOTE]
> 当前最新版本 v0.1.1 是源码发布，尚未附加新的 Windows 安装包。若要使用当前 GPL 版本，请按上述步骤从源码运行或构建。v0.1.0 的历史安装包仍保留在 [Releases](https://github.com/sigerson925/workforest/releases)，并继续适用其发布时的 MIT License。

## 一次典型的工作流

1. **创建工作树**：用一个清晰目标表示项目，例如“准备项目周会”。
2. **逐层拆分**：把目标拆成“汇总本周进展”“整理待讨论事项”等子任务。
3. **查看当前行动**：父任务自动退出执行队列，仍在进行且没有子任务的事项自动进入。
4. **记录推进过程**：追加进展、调整优先级、设置标签、负责人或到期日期。
5. **完成或重新打开**：关闭叶子任务后沿树更新状态；需要继续时可重新打开，并恢复必要的上层路径。

活跃叶子任务是实时派生视图，不会作为重复数据持久化。这让任务树始终是唯一事实来源，也避免队列与项目结构失去同步。

## 项目架构

```mermaid
flowchart LR
  UI[React UI] --> Store[Zustand UI 状态]
  Store --> Services[领域服务]
  Services --> Logic[领域模型与算法]
  Services --> Repositories[仓储层]
  Repositories --> Database[(Dexie / IndexedDB)]
  Shell[Tauri 2 / Rust] --> UI
```

核心约束：

- 任务状态严格限定为 `in_progress` 或 `closed`。
- 活跃叶子任务按需以 O(n) 计算，绝不单独持久化。
- `ProgressEntry` 与 `TaskEvent` 采用只追加模型。
- 关闭、重新打开和祖先状态传播由领域服务统一处理。
- UI 组件和 Zustand store 不直接写仓储，业务变更必须经过服务层。
- 已发布的 IndexedDB 名称和迁移历史保持稳定，新增结构使用新的 Dexie 版本。

### 技术栈

| 层级         | 技术                          |
| ------------ | ----------------------------- |
| 界面         | React、TypeScript、Vite       |
| UI 状态      | Zustand                       |
| 本地持久化   | Dexie、IndexedDB              |
| 拖拽交互     | dnd-kit                       |
| 桌面壳与打包 | Tauri 2、Rust、NSIS           |
| 测试         | Vitest、jsdom、fake-indexeddb |

### 目录结构

```text
src/
  domain/models/          领域模型
  domain/logic/           纯算法与业务规则
  domain/services/        业务变更与事务边界
  persistence/            Dexie 数据库与仓储实现
  store/                  Zustand UI 状态
  components/             React 界面组件
  styles/                 视觉变量与样式
  tests/                  领域与 UI 测试
src-tauri/                Tauri 2 / Rust 桌面壳与打包配置
public/                   Web 与桌面应用图标
landing/                  独立产品宣传页
.github/workflows/        GitHub Pages 自动部署
```

根目录的 `index.html` 是 Vite 应用入口；`landing/index.html` 是独立宣传页，两者不会互相影响。

## 开发与验证

### 环境要求

- Windows 10/11 x64
- Node.js `20.19+` 或 `22.13+`
- npm `10+`
- Rust stable，使用 MSVC toolchain
- Microsoft C++ Build Tools（“使用 C++ 的桌面开发”）
- Windows SDK
- Microsoft Edge WebView2 Runtime

### 常用命令

| 命令                  | 用途                     |
| --------------------- | ------------------------ |
| `npm ci`              | 按锁文件安装依赖         |
| `npm run dev`         | 启动 Web 开发服务器      |
| `npm run test`        | 运行全部 Vitest 测试     |
| `npm run lint`        | 执行 ESLint 检查         |
| `npm run build`       | 类型检查并构建 Web 应用  |
| `npm run tauri:dev`   | 启动桌面开发模式         |
| `npm run tauri:build` | 构建 Windows NSIS 安装包 |

桌面构建产物位于：

```text
src-tauri/target/release/workforest.exe
src-tauri/target/release/bundle/nsis/WorkForest_<version>_x64-setup.exe
```

当前 NSIS 安装模式为 `perMachine`，运行安装器时需要管理员权限。生成的 EXE 和安装器属于发布产物，不应提交进源码仓库。

## 参与贡献

欢迎通过 [Issues](https://github.com/sigerson925/workforest/issues) 报告问题、讨论改进建议，也欢迎提交 Pull Request。

1. Fork 仓库并基于 `main` 创建功能分支。
2. 使用 `npm ci` 安装锁定依赖。
3. 按现有分层放置代码，并保持上述领域约束。
4. 为行为变更补充回归测试。
5. 提交前至少运行：

```bash
npm run test
npm run lint
npm run build
```

如果修改了 Tauri 配置、Rust 桌面壳或打包资源，还需要运行 `npm run tauri:build`。

## 隐私与数据

- 任务数据默认保存在当前设备的 IndexedDB 中。
- 当前源码不包含账号系统、云同步、广告、分析脚本或遥测请求。
- 产品宣传页不会上传或持久化访客输入，也不加载第三方跟踪脚本。
- GitHub Pages 只发布 `landing/`，不会把本地数据或桌面应用构建产物上传为网站内容。

## 资源导航

| 需求                 | 链接                                                                  |
| -------------------- | --------------------------------------------------------------------- |
| 了解产品与交互演示   | [在线产品介绍](https://sigerson925.github.io/workforest/)             |
| 查看版本与历史文件   | [GitHub Releases](https://github.com/sigerson925/workforest/releases) |
| 查看版本变化         | [CHANGELOG.md](./CHANGELOG.md)                                        |
| 报告问题或提出建议   | [GitHub Issues](https://github.com/sigerson925/workforest/issues)     |
| 查看第三方依赖许可证 | [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md)                  |
| 查看宣传页部署配置   | [deploy-pages.yml](./.github/workflows/deploy-pages.yml)              |

## 常见问题

<details>
<summary><strong>为什么当前行动只显示部分任务？</strong></summary>

当前行动只汇总仍在进行、可见且没有任何子任务的任务；工作树根节点不进入队列。它代表现在可以直接执行的叶子事项，而不是整个项目清单。

</details>

<details>
<summary><strong>为什么只有“进行中”和“已关闭”两种状态？</strong></summary>

WorkForest 把工作流状态保持在最小集合，把“紧急程度、类型、负责人和时间”交给优先级、任务标签、负责人和到期日期表达，避免状态字段承担过多含义。

</details>

<details>
<summary><strong>数据会同步到云端吗？</strong></summary>

不会。当前版本是本地优先应用，没有账号系统和云同步。任务数据保存在当前设备的 IndexedDB 中。

</details>

<details>
<summary><strong>可以在 macOS 或 Linux 上运行吗？</strong></summary>

Web 开发模式可以在支持 Node.js 的环境中运行，但当前桌面配置、安装器和验证流程以 Windows 10/11 x64 为目标。

</details>

<details>
<summary><strong>为什么最新版没有 Windows 安装包？</strong></summary>

v0.1.1 更换为 GPL-3.0-only 后，二进制发布需要同时满足对应源码和第三方许可材料要求。当前先提供完整仓库源码；准备好合规的二进制发布材料后再附加新版安装包。

</details>

<details>
<summary><strong>GPLv3 是否禁止商业使用？</strong></summary>

不禁止。GPLv3 允许商业使用，但如果分发 WorkForest 或其衍生版本，需要按照 GPLv3 提供对应源码并保留相同许可。具体义务请以许可证原文为准。

</details>

## 许可证

WorkForest 自 v0.1.1 起以 [GNU General Public License v3.0](./LICENSE) 开源，对应 SPDX 标识 `GPL-3.0-only`。

v0.1.0 仍适用其发布时附带的 MIT License；已经授予的 MIT 权利不会被追溯撤销。第三方组件继续适用各自的许可证，详见 [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md)。

<p align="center">
  <a href="https://sigerson925.github.io/workforest/">在线产品介绍</a> ·
  <a href="https://github.com/sigerson925/workforest/releases">版本发布</a> ·
  <a href="https://github.com/sigerson925/workforest/issues">问题反馈</a> ·
  <a href="./LICENSE">GPL-3.0-only</a>
</p>
