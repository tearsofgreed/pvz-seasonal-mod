# 植物大战僵尸 GOTY · 节日冒险 Mod

这是 Windows 版《植物大战僵尸》GOTY 的节日冒险开发仓库。主线从 6-1 的烟花夜屋顶开始，随后把冰雪草坪、亡灵节墓园、太阳雨泳池、万圣节雾池和大风屋顶串成一条路线。仓库提供玩法补丁、关卡表、运行素材、关卡编辑器和启动器源码。首次运行需要本机已有 GOTY 游戏数据，并完成一次构建。

| 我想做什么 | 从哪里开始 |
| --- | --- |
| 看当前版本和旧包区别 | 打开[说明文件](说明文件.md)，核对开发版路线、中文打包范围和本机历史包。 |
| 玩正式冒险 | 完成下方「首次构建」，双击根目录的 [Start-Mod.cmd](Start-Mod.cmd)，在主菜单进入「冒险模式」。 |
| 试竹子迫击炮 | 双击 [Start-GoldenBamboo-Test.cmd](current/Start-GoldenBamboo-Test.cmd)。拿第二张爆竹卡点第 3 行第 2 列的黄金间碧竹，每次装一筒，最多三筒。点本体再点目标格，会优先打出一枚爆竹。空筒持续向目标发笋，右键可取消选点。 |
| 试玩醒狮红掌 | 双击 [Start-AnthuriumRadar-Test.cmd](current/Start-AnthuriumRadar-Test.cmd)。红掌会指挥周围九宫格内的武器。屋顶已摆好玉米加农、黄金间碧竹和日冕猪笼草，把爆竹种进范围内或装进竹筒就能测试自动选点。 |
| 试玩烟花屋顶 6-1 | 双击 [Start-6-1.cmd](current/Start-6-1.cmd)。第 10 波首旗清完后开始封路，叶子保护伞及旋翼莴苣可以护住阵地。 |
| 直接试玩 11-1 | 双击 [Start-11-1.cmd](current/Start-11-1.cmd)，进入正式关卡表里的「大风屋顶」预览。 |
| 编辑或试玩某一关 | 双击 [Start-AdventureEditor.cmd](Start-AdventureEditor.cmd)，选择目标关卡。正式路线可在[关卡表](current/adventure-editor/adventure-levels.tsv)中核对。 |
| 接手开发或推送更新 | 先读[版本管理原则](docs/版本管理.md)，再按下方「开发与验证」选择入口。 |

## 当前可玩内容

开发版有 **31 个关卡位置**。6-1 至 6-6 为可编辑烟花屋顶占位关，各有 16 波。7-1 至 10-5 共 20 关已有波次编排。11-1 已编排 10 波，并提供独立试玩入口。**11-2 至 11-5 目前是占位关**，每关只有一波。关卡 ID、波次和奖励以正式 TSV 为准。[正式关卡表](current/adventure-editor/adventure-levels.tsv) · [逐关说明](docs/冒险与关卡编辑.md)

| 章节 | 场景和玩法 |
| --- | --- |
| 第 6 章 · 6-1 至 6-6 | 夜间烟花屋顶。首旗后随机封两路，密集小火星落地熄灭，大火花触发可拦截的爆炸。 |
| 第 7 章 · 7-1 至 7-5 | 冰雪草坪。用苔藓清理冻格，逐步解锁支架、雪杉和圣诞树。 |
| 第 8 章 · 8-1 至 8-5 | 亡灵节墓园。应对起尸和抬花篷僵尸，解锁与睡眠、苏醒和旋律有关的植物。 |
| 第 9 章 · 9-1 至 9-5 | 复活节泳池。太阳雨改变阳光供给，祈阳百合与日冕猪笼草参与后续关卡的资源分配。 |
| 第 10 章 · 10-1 至 10-5 | 万圣节雾池。用鬼火照亮水线，应对水陆混编，终关解锁蜡烛魔芋。 |
| 第 11 章 · 11-1 起 | 大风屋顶。11-1 奖励棉花，后续四关留给编辑器继续编排。 |

**中文打包配置有独立路线。** 从 1-4 开始，到 10-5 结束，共 73 关。脚本从开发版关卡表中选取 6 至 10 章的 26 个节日关。本机留存的旧版中文 EXE 到旧编号 9-5。查看开发中的第 11 章，请使用上面的源码版入口。[中文关卡清单](release-launcher/zh-CN/level-names.tsv) · [历史发行与实测记录](docs/测试与发布.md)

## 首次构建

准备 Windows、Git、Windows PowerShell、`curl.exe` 和 `tar.exe`。安装 Visual Studio 2022 或 Build Tools 的「使用 C++ 的桌面开发」工作负载，包含 MSVC v143、x86 构建工具和 Windows SDK。编辑器使用系统 .NET Framework 自带的 `csc.exe`。

1. 已有本机工作区时，进入其中的 `Seasonal-Mod`。新电脑可用有仓库访问权限的 Git 账户执行以下命令。

   ```powershell
   git clone https://github.com/tearsofgreed/pvz-seasonal-mod.git Seasonal-Mod
   cd Seasonal-Mod
   ```

2. 在仓库根目录打开 PowerShell，将示例路径换成自己的 GOTY 安装目录，里面应同时有 `main.pak` 和 `properties\`。

   ```powershell
   $gameDir = 'D:\Games\PvZ-GOTY'
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\current\Build-EasterEggPult.ps1 -Action Build -GameDir $gameDir
   ```

3. 首次构建会获取固定版本的上游源码及缺少的依赖，应用仓库补丁，然后编译并部署资源。看到 `Built:` 和 `EasterEggPult.exe` 的路径后启动正式冒险。

   ```powershell
   .\Start-Mod.cmd
   ```

游戏使用 `ReleaseGOTY / Win32` 配置，产物在 `current/.pvz-build/`。源码基线为 Stable-Decompile 的 `6d24a221ad641dd9ae8ee8ddd635acd445eadd6f`。修改游戏补丁后重新执行第 2 步，启动脚本会选择对应补丁的构建。[构建脚本](current/Build-EasterEggPult.ps1)

## 开发与验证

| 要改的内容 | 编辑位置 | 怎样验证 |
| --- | --- | --- |
| 游戏规则、植物、僵尸、天气 | [游戏补丁](current/easter-egg-pult.patch) 和[构建脚本](current/Build-EasterEggPult.ps1) | 用 `-Action Prepare` 展开上游源码进行开发，将改动写回补丁，再构建并运行对应试玩关。 |
| 关卡、波次、奖励 | [正式 TSV](current/adventure-editor/adventure-levels.tsv) 和[编辑器源码](current/adventure-editor/) | 在编辑器中保存、重开目标关卡并试玩。涉及奖励或进度时，再用正式冒险验证领取和续档。 |
| 运行素材、设计稿 | [运行素材](current/art/)、[美术源文件](art/) 和[设计稿](design/) | 将采用的素材接入构建脚本，检查游戏中的比例、透明边缘和动画。旋翼草莓的源稿与[生成工具](tools/strawberry/)可独立迭代，目前处于设计阶段。 |
| 中文文本与完整包 | [打包工具](release-launcher/) 和[中文资源](release-launcher/zh-CN/) | 按下方打包步骤生成安装包，检查玩家实际使用的启动、选关和续档入口。 |

只检查编辑器编译时，在仓库根目录执行以下命令。成功后脚本输出编辑器 EXE 路径。要打开界面，可双击根目录的编辑器入口。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\current\adventure-editor\Start-Editor.ps1 -BuildOnly
```

专项试玩可直接选与改动相符的入口，例如[独立大风测试](current/Start-Wind-Test.cmd)、[棉花遇风](current/Start-Cotton-Wind-Test.cmd)、[蒲公英遇风](current/Start-Dandelion-Wind-Test.cmd)或[圣诞地精](current/Start-ChristmasImp-Test.cmd)。正式冒险档案在 `current/mod-adventure-data/userdata/`，关卡预览使用构建 EXE 旁的 `adventure-preview-data/`。切换旧版本前，先单独备份需要保留的档案。

## 中文打包

准备好 GOTY 目录，并把 `NotoSansSC.ttf` 和配套的 `NotoSansSC-OFL.txt` 放在 `current/.pvz-build/chinese-campaign/`。在仓库根目录执行以下命令。两步都需带 `-ChineseCampaign`，使游戏补丁和打包配置使用相同语言。

```powershell
$gameDir = 'D:\Games\PvZ-GOTY'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\current\Build-EasterEggPult.ps1 -Action Build -ChineseCampaign -GameDir $gameDir
New-Item -ItemType Directory -Force -Path .\release | Out-Null
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\release-launcher\Build-CompleteGame.ps1 -ChineseCampaign
```

成功后在 `release/` 生成 `PvZ-Seasonal-Mod-zh-CN-1-4-to-10-5.exe`，脚本会输出文件的 SHA-256。使用该启动器运行中文路线。游戏原始数据由使用者自行准备，生成的 EXE、依赖和个人存档保留在本机。[打包脚本](release-launcher/Build-CompleteGame.ps1)

## 更新、推送和恢复

从最新 `main` 开主题分支，将本次改动和 README 一起提交。验证通过后合入 `main`，推送到 `origin/main` 并核对两端提交号。日常更新用 Git 提交号定位，正式发行另建版本标签并记录包的校验值。分支分叉、推送失败、撤回提交和迁移前旧版的恢复命令见[版本管理原则](docs/版本管理.md)。

| 常见情况 | 处理方法 |
| --- | --- |
| 构建提示找不到 GOTY | 检查 `-GameDir` 是否直接指向含 `main.pak` 和 `properties` 的目录。 |
| 启动提示先构建游戏 | 在当前仓库对当前补丁执行 `-Action Build`，确认输出 `Built:` 后再打开入口。 |
| 游戏里看不到刚改的波次 | 核对试玩入口加载的 TSV。11-1 入口读取正式表，大风专项入口读取独立的 `wind-test-level.tsv`。 |
| 想找旧包或旧副本的某项改动 | 按[归档提交和副本差异](docs/版本管理.md)在独立工作目录查看。历史文档中的测试结果和安装包名对应当时的版本。 |

## 最近更新

- **2026-12-15 · 金卡卡面与万寿菊**　金卡直接复用原版绿色直种卡和紫色升级卡的风景。选卡页与战斗卡槽里的金属包边常驻，斜向扫光自动循环。节日万寿菊改为绿框，可在空地花费 125 阳光直接种下，全场限一株。[红掌试玩](current/Start-AnthuriumRadar-Test.cmd) · [万寿菊试玩](current/Start-FestivalMarigold-Test.cmd)。

- **2026-12-15 · 醒狮红掌**　叶座由后排的冷青绿过渡到前排的暖黄绿，卷起的叶尖带一点琥珀色。待机每轮 2.08 秒，叶尖错开轻晃。发令时叶片继续摆动，花穗点亮，三道金色波纹从穗尖传出。[夜屋顶试玩](current/Start-AnthuriumRadar-Test.cmd) · [美术源稿](design/anthurium-radar/README.md)。

- **2026-12-14 · 红掌**　新增全场限一株的金卡。自动为周围九宫格的爆竹、玉米加农和竹炮选择弹着点，并按日冕原有费用启动它。发出命令时花穗会闪出金色信号。[夜屋顶试玩](current/Start-AnthuriumRadar-Test.cmd) · [玩法与规则](docs/模组现状.md)。

- **2026-12-14 · 当前版本整合**　[说明文件](说明文件.md)汇总烟花屋顶、章节顺延、独立试玩入口和历史发行范围，并注明哪些关卡仍为占位。中文打包的检查已同步到 26 个节日关。

- **2026-12-14 · 烟花夜屋顶**　新增 6-1 至 6-6 六个正式路线占位。第一面旗帜清完后，两条路的火星雨中会持续落下大火花，每路每 0.75 秒起爆一次，两路交错。原新增章节顺延至 7–11 章，通关与奖励 ID 沿用原值。编辑器支持为夜晚屋顶选择「烟花」。[试玩 6-1](current/Start-6-1.cmd)。

- **2026-12-14 · 大型泳池试玩**　沿用原版房门、露台和草坪。上下两段短木栅栏对齐草坪最右一格。上段从后院墙的木托接到池沿，下段收在前墙后面。右侧沿用原院落树篱，四条水路沿用动态水面。五波僵尸走中间四条水路，上下草地最右的第 9 格由围栏占用，第 1 至 8 格可种植。[打开独立试玩](current/Start-LargePool-Test.cmd)。

- **2026-12-14 · 四株植物的材质调整**　黄金间碧竹的筒口和竹节略有起伏，底叶加入浅折面。梦灯芽的茎叶、棉花的花萼与叶片、万圣节南瓜灯的瓜皮与双翼同步调整了局部高光。[查看同尺寸对照](design/paint-review/four-plants.png)。

- **2026-12-13 · 迫击炮爆竹装填**　爆竹按左、中、右入筒，装满后继续点本体不会扣阳光。手动确认落点时打出一枚，其他爆竹留在筒中。炮射爆竹命中沿用爆竹自己的爆炸、音效和震屏。爆竹单独种下时引线为 2 秒。游戏里可从贴着筒口的红帽尖识别装填状态。[查看四档装填对照图](design/golden-bamboo/sprites/firecracker-loads.png)。
- **2026-12-13 · 黄金间碧竹实机试玩**　[独立测试关](current/Start-GoldenBamboo-Test.cmd)预放一株满装迫击炮。用玉米加农和爆竹共用的准星选格，三筒按左、中、右依次出笋，每枚落地触发棉花同尺寸的黄色樱桃爆炸。确认一次目标即可连续发射，中途换点从下一轮生效。游戏卡面和动作取自[这版分件美术](design/golden-bamboo/README.md)。
- **2026-12-13 · 仓库维护**　补全首次构建、试玩、中文打包和恢复说明，建立版本管理原则。后续更新将同步 README，推送后核对远端提交。
- **2026-12-13 · 仓库整合**　统一正式冒险和编辑器的根目录入口，保存旧副本差异，并整理旋翼草莓生成工具。可从[差异表](docs/副本差异.tsv)和[工具说明](tools/strawberry/README.md)追溯。

更多开发资料见[玩法与机制](docs/模组现状.md)、[代码维护](docs/代码维护.md)、[美术与资源](docs/美术与资源.md)和[后续开发记录](docs/后续开发.md)。
