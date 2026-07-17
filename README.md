# WorkForest

WorkForest 是一款面向 Windows 的本地优先任务树应用。它把复杂工作拆成可执行的叶子任务，并以一个始终清晰的行动队列帮助你持续推进。

产品宣传页：[https://sigerson925.github.io/workforest/](https://sigerson925.github.io/workforest/)

## 主要功能

- 递归任务树：按项目、任务和子任务组织工作。
- 活跃叶子队列：自动汇总当前真正可以执行的任务，不额外持久化派生数据。
- 两态工作流：任务只有“进行中”和“已关闭”两种状态，支持关闭传播与重新打开。
- 自定义任务标签：可修改标签标题、颜色和排列顺序，并在新建、拆分、详情和队列中复用。
- 进展记录与事件历史：进展和任务事件采用只追加模型。
- 拖拽优先级：通过队列顺序直观调整 P0–P3 优先级。
- 本地桌面体验：React 前端由 Tauri 2 打包为 Windows 应用。

## 隐私与数据

任务数据默认保存在本机 IndexedDB 中。应用源码目前不包含账号系统、云同步、广告、分析脚本或遥测请求。宣传页代码同样不保存访客数据，也不加载第三方跟踪资源。

## 开发环境

- Windows 10/11 x64
- Node.js 20.19+ 或 22.13+（推荐 Node.js 22 LTS）
- npm 10+
- Rust stable，使用 MSVC toolchain
- Microsoft C++ Build Tools（勾选“使用 C++ 的桌面开发”）
- Windows SDK
- Microsoft Edge WebView2 Runtime

Tauri 的 Windows 前置条件可参考官方文档：[Prerequisites](https://v2.tauri.app/start/prerequisites/)。

## 本地运行

```bash
npm ci
npm run dev
```

开发服务器固定运行在 `http://localhost:5173`。

## 验证

```bash
npm run test
npm run lint
npm run build
```

## 构建 Windows 应用

```bash
npm ci
npm run tauri:build
```

构建完成后主要产物位于：

```text
src-tauri/target/release/workforest.exe
src-tauri/target/release/bundle/nsis/WorkForest_<version>_x64-setup.exe
```

当前 NSIS 安装模式为 `perMachine`，运行安装器时需要管理员权限。生成的 EXE 和安装器应放入 GitHub Releases，不应提交进源码仓库。

## 项目结构

```text
src/                    React / TypeScript 应用与测试
src/domain/             领域模型、算法和服务
src/persistence/        Dexie 数据库与仓储
src/store/              Zustand UI 状态
src-tauri/              Tauri 2 / Rust 桌面壳与打包配置
public/                 Web 应用图标
landing/index.html      独立宣传网页
```

应用入口是根目录的 `index.html`；宣传页单独放在 `landing/index.html`，不会影响 Vite 或 Tauri 构建。

## 许可证

WorkForest 自 v0.1.1 起以 [GNU General Public License v3.0](LICENSE) 开源，对应 SPDX 标识 `GPL-3.0-only`。

GPLv3 允许商业使用；如果分发本软件或其衍生版本，必须按照 GPLv3 提供对应源码并保留相同许可。v0.1.0 仍适用其发布时的 MIT License。

第三方组件继续适用各自的许可证，完整依赖清单见 [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)。
