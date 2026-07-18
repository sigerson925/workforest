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
  <a href="#核心功能">核心功能</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="https://github.com/sigerson925/workforest/releases">版本发布</a> ·
  <a href="https://github.com/sigerson925/workforest/issues">问题反馈</a>
</p>

<p align="center">
  <a href="https://github.com/sigerson925/workforest/releases/latest"><img src="https://img.shields.io/github/v/release/sigerson925/workforest?style=flat-square&label=release&color=08725c" alt="最新版本"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0--only-08725c?style=flat-square" alt="GPL-3.0-only 许可证"></a>
  <img src="https://img.shields.io/badge/platform-Windows_10%2F11-0078d4?style=flat-square&logo=windows11&logoColor=white" alt="支持 Windows 10 和 Windows 11">
  <img src="https://img.shields.io/badge/data-local--first-475467?style=flat-square" alt="本地优先">
</p>

## 核心功能

| 功能                     | 说明                                                   |
| ------------------------ | ------------------------------------------------------ |
| **递归任务树**           | 按工作树、任务和任意层级子任务组织复杂项目。           |
| **当前行动队列**         | 自动汇总仍在进行且没有子任务的可执行事项。             |
| **搜索、筛选与排序**     | 按关键词、任务类型和优先级快速找到当前工作。           |
| **拖拽优先级**           | 调整队列顺序即可更新 P0–P3 优先级。                    |
| **自定义任务标签**       | 六种任务类型可以修改标题、颜色和显示顺序。             |
| **进展与事件历史**       | 持续记录任务进展以及创建、修改、关闭和重新打开等事件。 |
| **关闭、归档与重新打开** | 完成任务后自动更新任务树，需要继续时可以重新打开。     |
| **到期日期与负责人**     | 为任务补充时间和责任信息。                             |

## 快速开始

### 在线体验

打开 [WorkForest 在线产品介绍](https://sigerson925.github.io/workforest/)，可以直接体验任务拆分、当前行动变化以及任务标签编辑。演示内容不会保存或上传。

### 运行源码

需要 Node.js `20.19+` 或 `22.13+`，以及 npm `10+`。

```bash
git clone https://github.com/sigerson925/workforest.git
cd workforest
npm ci
npm run dev
```

浏览器访问 `http://localhost:5173`。

### 运行 Windows 桌面版

按照 Tauri 官方 [Prerequisites](https://v2.tauri.app/start/prerequisites/) 准备 Rust、Microsoft C++ Build Tools、Windows SDK 和 WebView2 Runtime，然后运行：

```bash
npm ci
npm run tauri:dev
```

构建 Windows 安装包：

```bash
npm run tauri:build
```

> [!NOTE]
> 当前 v0.1.1 为源码发布，尚未附加新的 Windows 安装包。需要使用当前版本时，请从源码运行或构建。版本文件见 [GitHub Releases](https://github.com/sigerson925/workforest/releases)。

## 使用方式

1. **创建工作树**：为项目设定一个清晰目标。
2. **逐层拆分**：把目标拆成可以直接执行的子任务。
3. **查看当前行动**：WorkForest 自动汇总所有可执行叶子任务。
4. **持续推进**：记录进展，调整优先级、标签、负责人或到期日期。
5. **完成或重新打开**：关闭已完成事项，需要继续时恢复任务及其上层路径。

## 隐私与数据

- 任务数据默认保存在当前设备的 IndexedDB 中。
- 当前版本没有账号系统、云同步、广告、分析脚本或遥测请求。
- 在线演示不会上传或持久化访客输入。

## 常见问题

<details>
<summary><strong>为什么当前行动只显示部分任务？</strong></summary>

当前行动只显示仍在进行且没有子任务的可执行事项，而不是整个项目清单。

</details>

<details>
<summary><strong>数据会同步到云端吗？</strong></summary>

不会。当前版本是本地优先应用，任务数据保存在当前设备中。

</details>

<details>
<summary><strong>可以在 macOS 或 Linux 上运行吗？</strong></summary>

Web 开发模式可以在支持 Node.js 的环境中运行，但当前桌面版和安装器以 Windows 10/11 x64 为目标。

</details>

<details>
<summary><strong>为什么最新版没有 Windows 安装包？</strong></summary>

当前版本先提供源码。准备好新版安装包后，会在 [GitHub Releases](https://github.com/sigerson925/workforest/releases) 中发布。

</details>

## 许可证

WorkForest 使用 [GNU General Public License v3.0](./LICENSE)，对应 SPDX 标识 `GPL-3.0-only`。GPLv3 允许商业使用；分发本软件或其衍生版本时，需要按照许可证要求提供对应源码并保留相同许可。

## 鸣谢

感谢 [LinuxDo](https://linux.do/) 社区支持
