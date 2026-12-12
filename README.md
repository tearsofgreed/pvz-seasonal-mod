# 植物大战僵尸 GOTY 节日 Mod

面向 Windows《植物大战僵尸》一代 GOTY。冒险路线为圣诞冻土（第 6 章）、亡灵节（第 7 章）、复活节太阳雨（第 8 章）和万圣节雾霭（9-1 至 9-5）。项目包含节日植物、僵尸和天气，以及中文冒险关卡编辑器。

当前整合版的游戏补丁为 `F4F9BF1BD35D`。冒险路线、版本变化和试玩入口见 [说明文件](说明文件.md)。

## 从这里开始

- **玩中文版长线冒险**　打开 [简体中文 1-4 至 9-5 一键包](release/PvZ-Seasonal-Mod-zh-CN-1-4-to-9-5.exe)。新档从 1-4 开始，共 67 关，使用独立存档。
- **玩新版一键包**　双击 [PvZ-Seasonal-Mod-6-1-to-9-5.exe](release/PvZ-Seasonal-Mod-6-1-to-9-5.exe)。可开始或继续正式冒险，也可自由选择 6-1 至 9-5 的 20 个关卡。
- **玩开发快照**　双击 [current/Start-Mod.cmd](current/Start-Mod.cmd)，在主菜单选择「冒险模式」。开发快照的构建方式见 [构建与启动](docs/构建与启动.md)。
- **编辑快照或单关试玩**　双击根目录的 [Start-AdventureEditor.cmd](Start-AdventureEditor.cmd)，在标题带有 `current` 的编辑器里选择关卡并点「保存并试玩」。
- **试玩鬼火花**　双击 [current/Start-Ghostfire-Test.cmd](current/Start-Ghostfire-Test.cmd)，在雾霭关观察鬼火照明和南瓜灯引导，并比较普通燃烧豌豆与青焰豌豆。
- **试玩旋翼莴苣**　双击 [current/Start-FlyingUmbrella-Test.cmd](current/Start-FlyingUmbrella-Test.cmd)，升级预种的莴苣，点击底座并选一格派遣。
- **试玩蒲公英与风**　用 [三叶草阵风](current/Start-Dandelion-Test.cmd)或[自然大风](current/Start-Dandelion-Wind-Test.cmd)吹散蒲公英的种子，也可打开[屋顶大风](current/Start-Wind-Test.cmd)。
- **试玩王莲**　双击 [current/Start-RoyalWaterLily-Test.cmd](current/Start-RoyalWaterLily-Test.cmd)。选王莲卡，点击左侧四株空睡莲的左上角，再用两株横向相邻的玉米投手升级玉米加农炮。第二波起会出现海豚骑士僵尸。
- **试玩小鸡僵尸**　双击 [current/Start-ChickZombie-Test.cmd](current/Start-ChickZombie-Test.cmd)。第一波会出一只小鸡僵尸，用仙人掌或香蒲打它坠地。
- **试玩圣诞老人雪橇**　双击 [current/Start-SantaSleigh-Test.cmd](current/Start-SantaSleigh-Test.cmd)。雪天单关只出一支四驯鹿车队。
- **试玩圣诞地精僵尸**　双击 [current/Start-ChristmasImp-Test.cmd](current/Start-ChristmasImp-Test.cmd)，在雪天击破随身礼物盒并拾取掉落。
- **打开本机副本**　从 `游戏mod-副本` 里的 `Start-AdventureEditor.cmd` 编辑副本关卡，或用副本里的 `Start-Mod.cmd` 继续该目录的正式冒险存档。
- **试玩历史发布包**　打开 [9C174CF0A4EE 测试包](release/PvZ-Seasonal-Mod-Test-9C174CF0A4EE.exe)，也可用配套的 [8-3 启动器](release/Start-PvZ-Seasonal-Mod-8-3.exe) 进入独立进度。这版 8-5 奖励为万圣节南瓜灯，当前路线的 8-5 奖励为丰阳百合。

## 项目说明

| 文档 | 内容 |
| --- | --- |
| [模组现状](docs/模组现状.md) | 当前玩法、植物与僵尸、七种彩蛋、天气，以及历史版本差异 |
| [冒险与关卡编辑](docs/冒险与关卡编辑.md) | 6-1 至 9-5 的开局格、波次、奖励和编辑器操作 |
| [构建与启动](docs/构建与启动.md) | 目录关联、构建命令、产物位置、存档和排障 |
| [代码维护](docs/代码维护.md) | 补丁、C++ 和 C# 的维护入口，存档与关卡格式 |
| [美术与资源](docs/美术与资源.md) | 运行图、概念稿、分层动画和替换检查 |
| [测试与发布](docs/测试与发布.md) | 试玩入口、回归项目、历史测试包和打包材料 |
| [后续开发](docs/后续开发.md) | 已发现的版本差异、待定内容和下一轮验收目标 |

已有的原画与提示词说明可从 [art/README.md](art/README.md) 进入。复活节的设计稿见 [祈阳百合](design/easter/祈阳百合.md) 和 [日冕猪笼草](design/easter/日冕猪笼草.md)。
