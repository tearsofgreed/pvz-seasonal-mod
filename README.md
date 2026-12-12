# 节日冒险 Mod

Windows 版《植物大战僵尸》GOTY 的节日关卡、植物、美术和编辑器。日常开发只在本仓库的 `current/` 中维护游戏版本。第十章已设 10-1 入口，后续关卡编排见 [关卡表](current/adventure-editor/adventure-levels.tsv)。

## 开发入口

| 工作 | 位置 |
| --- | --- |
| 正式冒险 | [Start-Mod.cmd](current/Start-Mod.cmd) |
| 编辑关卡 | [Start-AdventureEditor.cmd](current/Start-AdventureEditor.cmd) |
| 试玩大风 | [Start-Wind-Test.cmd](current/Start-Wind-Test.cmd) |
| 修改玩法 | [C++ 补丁](current/easter-egg-pult.patch) 与 [构建脚本](current/Build-EasterEggPult.ps1) |
| 运行素材与关卡 | [运行图](current/art/) 和 [关卡编辑器](current/adventure-editor/) |
| 设计与美术 | [设计稿](design/)、[美术源文件](art/) 和 [旋翼草莓工具](tools/strawberry/) |
| 中文内容与启动器 | [发布工具](release-launcher/) |
| 迁移与恢复 | [版本管理](docs/版本管理.md) 和 [副本差异](docs/副本差异.tsv) |

## 首次构建

需自行提供 GOTY 的游戏数据。Windows 上安装 Git、Visual Studio 2022 C++ 桌面开发工具、MSVC v143、Windows SDK 以及 .NET Framework。在仓库根目录打开 PowerShell，将游戏目录换为含 main.pak 与 properties 的本机路径。

```powershell
.\current\Build-EasterEggPult.ps1 -Action Build -GameDir 'D:\Games\PvZ-GOTY'
.\current\adventure-editor\Start-Editor.ps1 -BuildOnly
```

构建脚本按固定版本取上游源码和依赖，首次准备需要网络或对应的本地缓存。构建产物在 current/.pvz-build 下。中文打包还需要准备字体和许可证，详见 [构建与启动](docs/构建与启动.md)。本仓库不含原版安装文件和发布 EXE。

## 日常改动

1. 在 main 上执行 `git switch -c feature/主题名`。在同一个功能目录迭代，用提交记录版本。
2. C++ 改动最终写回 current/easter-egg-pult.patch。只修改缓存中的源码会在干净构建时丢失。编辑器、关卡表与资源变更同步提交。
3. 用 `git status --short` 检查范围，按文件暂存，执行 `git diff --cached --stat` 再提交。
4. 先试玩，再合入 main。发布包单独归档。推送目标应保持为个人私有仓库。

[机制说明](docs/模组现状.md) · [关卡编辑](docs/冒险与关卡编辑.md) · [代码维护](docs/代码维护.md) · [美术与资源](docs/美术与资源.md)

