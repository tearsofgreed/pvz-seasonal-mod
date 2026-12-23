# 植物大战僵尸 GOTY · 节日冒险 Mod

这是 Windows 版《植物大战僵尸》GOTY 的节日冒险开发仓库。主线从 6-1 的烟花夜屋顶开始，随后把冰雪草坪、亡灵节墓园、太阳雨泳池、万圣节雾池和大风屋顶串成一条路线。仓库提供玩法补丁、关卡表、运行素材、关卡编辑器和启动器源码。首次运行需要本机已有 GOTY 游戏数据，并完成一次构建。

| 我想做什么 | 从哪里开始 |
| --- | --- |
| 看当前版本和旧包区别 | 打开[说明文件](说明文件.md)，核对开发版路线、中文打包范围和本机历史包。 |
| 接着上次的工作 | 查[待验证事项与设计备选](docs/后续开发.md)，对照[已有测试记录](docs/测试与发布.md)选择复测入口。 |
| 玩正式冒险 | 完成下方「首次构建」，双击根目录的 [Start-Mod.cmd](Start-Mod.cmd)，在主菜单进入「冒险模式」。 |
| 试竹子迫击炮 | 双击 [Start-GoldenBamboo-Test.cmd](current/Start-GoldenBamboo-Test.cmd)。拿第二张爆竹卡点第 3 行第 2 列的黄金间碧竹，每次装一筒，最多三筒。点本体再点目标格，会优先打出一枚爆竹。空筒持续向目标发笋，右键可取消选点。 |
| 试玩蜂兰 | 双击 [Start-BeeOrchid-Test.cmd](current/Start-BeeOrchid-Test.cmd)。点第 3 行第 2 列的蜂兰，再用玉米加农炮准星点击场上任意位置。蜂兰追击离落点最近的僵尸。把第六张卡的红掌种在草坪任意空格，就能测试自动出击和手动接管。 |
| 试玩醒狮红掌 | 双击 [Start-AnthuriumRadar-Test.cmd](current/Start-AnthuriumRadar-Test.cmd)。第八张卡是蜂兰，把蜂兰种在屋顶任意空花盆里，即可让红掌自动指挥。屋顶已摆好玉米加农、黄金间碧竹和日冕猪笼草，把爆竹种进空花盆或装进竹筒就能测试自动选点。 |
| 查看金卡与万寿菊 | 双击 [Start-FestivalMarigold-Test.cmd](current/Start-FestivalMarigold-Test.cmd)。绿底可直接种，紫底需升级。金属包边和循环扫光标识金卡。场上已有同种植物时，对应金卡变暗且无法拿起。 |
| 试玩烟花屋顶 6-1 | 双击 [Start-6-1.cmd](current/Start-6-1.cmd)。第 10 波首旗清完后开始封路，可用叶子保护伞护住阵地。旋翼莴苣在 6-2 通关后解锁。 |
| 直接试玩 11-1 | 双击 [Start-11-1.cmd](current/Start-11-1.cmd)，进入正式关卡表里的「大风屋顶」预览。 |
| 编辑或试玩某一关 | 双击 [Start-AdventureEditor.cmd](Start-AdventureEditor.cmd)，选择目标关卡。正式路线可在[关卡表](current/adventure-editor/adventure-levels.tsv)中核对。 |
| 接手开发或推送更新 | 先读[版本管理原则](docs/版本管理.md)，再按下方「开发与验证」选择入口。 |

## 当前可玩内容

开发版有 **30 个关卡位置，其中 26 关已编排，4 关仍为占位**。6-1 至 6-5 由烟花夜屋顶推进到三头舞龙终战。7-1 至 10-5 共 20 关已有波次编排。11-1 已编排 10 波，并提供独立试玩入口。**11-2 至 11-5 目前是占位关**，每关只有一波。关卡 ID、波次和奖励以正式 TSV 为准。[正式关卡表](current/adventure-editor/adventure-levels.tsv) · [逐关说明](docs/冒险与关卡编辑.md)

| 章节 | 场景和玩法 |
| --- | --- |
| 第 6 章 · 6-1 至 6-5 | 夜间烟花屋顶。首旗后随机封两路，金红色光带持续标出危险行，10 秒后首次落火。每颗大烟花伴随下落啸叫。 |
| 第 7 章 · 7-1 至 7-5 | [7-1](current/Start-7-1.cmd) 起下雪。用 6-5 获得的苔藓清理冻格，逐步解锁支架、雪杉和圣诞树。 |
| 第 8 章 · 8-1 至 8-5 | 亡灵节墓园。应对起尸和抬花篷僵尸，解锁与睡眠、苏醒和旋律有关的植物。 |
| 第 9 章 · 9-1 至 9-5 | 复活节泳池。太阳雨改变阳光供给，祈阳百合与日冕猪笼草参与后续关卡的资源分配。 |
| 第 10 章 · 10-1 至 10-5 | 万圣节雾池。用鬼火照亮水线，应对水陆混编，10-4 解锁蜡烛魔芋，终关解锁棉花。 |
| 第 11 章 · 11-1 起 | 大风屋顶。11-1 奖励蒲公英，后四关的波次和奖励仍待编排。 |

**中文打包配置有独立路线。** 从 1-4 开始，到 10-5 结束，共 72 关。脚本从开发版关卡表中选取 6 至 10 章的 25 个节日关。本机留存的旧版中文 EXE 到旧编号 9-5。查看开发中的第 11 章，请使用上面的源码版入口。[中文关卡清单](release-launcher/zh-CN/level-names.tsv) · [历史发行与实测记录](docs/测试与发布.md)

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

## 文档索引

| 要查的内容 | 对应说明 |
| --- | --- |
| 当前版本、旧包与本机存档 | [版本说明](说明文件.md) · [构建、启动与故障排查](docs/构建与启动.md) |
| 关卡编号、波次、奖励与机制 | [冒险与关卡编辑](docs/冒险与关卡编辑.md) · [植物、敌人和天气](docs/模组现状.md) |
| 修改代码和素材 | [代码入口与存档兼容](docs/代码维护.md) · [美术源稿与运行图](docs/美术与资源.md) |
| 继续开发、复测或恢复旧版 | [后续开发](docs/后续开发.md) · [测试与发布](docs/测试与发布.md) · [版本管理](docs/版本管理.md) |

## 最近更新

- **2026-12-23 · [感染图标](current/Start-Pea-Trip.cmd)**　僵尸头顶的孢子随感染程度变为浅绿、紫色或玫红，替换原有五格标记。

- **2026-12-23 · [远征孢子系](current/Start-Pea-Trip.cmd)**　七种孢子植物可抽取孢子寄生、孢子迸发和寄生防御。感染按层数分为轻、中、重三档，持续侵蚀僵尸本体。

- **2026-12-23 · [远征寒冷与双生祝福](current/Start-Pea-Trip.cmd)**　冻伤改为每十次寒冷爆发一次。冰雕持续三秒，每秒向周围施加寒冷，僵尸可以穿过。新增豌豆与寒冷的双生祝福「冰豆齐发」。

- **2026-12-23 · [远征僵尸强化](current/Start-Pea-Trip.cmd)**　从第二关开始，选卡时可看到本关随机生效的僵尸强化。每三旗重抽，最多同时出现三项。

- **2026-12-23 · [远征随机场地](current/Start-Pea-Trip.cmd)**　白天草坪开局，每三旗领奖后先换场再选卡。原版六种场地随机切换，相邻两关不会重复。

- **2026-12-23 · [远征常驻种子卡](current/Start-Pea-Trip.cmd)**　八张自选卡按原价种植，种下后冷却减半。每三旗重新铺场，继承剩余阳光、祝福和暂存肥料。

- **2026-12-20 · [远征旗后奖励](current/Start-Pea-Trip.cmd)**　每旗拉一次，直接在新祝福、超级肥料和 500 阳光中选一项。暂时没有升级目标时可存下肥料。[11 项祝福可升到三级](说明文件.md#超级肥料等级表)。

- **2026-12-19 · [冒险首遇介绍](docs/冒险与关卡编辑.md#冒险首遇介绍)**　首次遇到新天气、植物、僵尸或首领时，战场暂停，播放循环演示并显示中文机制说明。每个存档分别记录，编辑器和独立试玩不弹窗。
- **2026-12-19 · [盘龙迎春](docs/冒险与关卡编辑.md#正式-6-5-舞龙)**　每颗龙头耐久提高到 16800，恢复原速和正常受伤。用蜂兰瞄准第二节破洞里的司机，击破后车队会倒车，给阵地争取时间。

- **2026-12-19 · 烟花实录**　[烟花屋顶](current/Start-6-1.cmd)改用单发烟花的现场录音。截取爆响之前的啸叫，沿用原来的落地和拦截时机。[素材来源与处理](docs/美术与资源.md#烟花路径与下落音效)

- **2026-12-19 · 蜂兰赠卡与追击**　6-1 戴夫退场后会显示蜂兰的新植物介绍，点「继续」进入选卡。[蜂兰](current/Start-BeeOrchid-Test.cmd)每次击杀后，都会在被击杀者周围九格内随机追击下一只。随时可以手动改点。

- **2026-12-19 · [烟花屋顶](current/Start-6-1.cmd)**　危险行在烟花落下后仍保持发光，金色亮点沿屋瓦滑动，火星向上飘。大烟花临近落地时会发出三种音高的啸叫。

- **2026-12-19 · 春节五关**　[新版 6-1](current/Start-6-1.cmd) 从爆竹迎春开始。戴夫介绍天气后送蜂兰，首关通关获得爆竹。[6-5 盘龙迎春](current/Start-6-5.cmd) 为章末战。夜空烟花在介绍时就会绽放，危险行提前 10 秒亮起，莴苣拦截时只散出星火。

- **2026-12-19 · 前四章逐关测试**　打开[关卡编辑器](Start-AdventureEditor.cmd)，左上角「开始 / 重测」从 6-1 或上次位置进入英文试玩。退出游戏后点击「通过并下一关」，到 9-5 结束。详见[续测说明](docs/冒险与关卡编辑.md#前四章逐关测试)。

- **2026-12-19 · [豌豆远征试玩](current/Start-Pea-Trip.cmd)**　从原版和全部 29 张新增植物卡中选 8 张组成卡组，彩蛋投手参与投掷系强化。「超重负荷」升为传奇，伤害变为 5 倍，攻击间隔变为 2 倍。体系祝福按当前卡组配比抽取。寒冷系有七项普通祝福和传奇「冰雕接力」。投掷系用余震替换蓄势待发。扇形火力向相邻行加射，传奇分裂豌豆命中后沿十字方向分裂。每三旗清场重选卡组，换卡后出怪压力按累计旗数延续。重型豌豆恢复原尺寸，保留增伤和减速。详见[规则和强化表](说明文件.md#豌豆远征)。
- **2026-12-18 · [戴夫的天气预报](docs/冒险与关卡编辑.md#戴夫的天气预报)**　戴夫在选卡前介绍六章天气，8-2 另有起尸提醒。沿用原版出场、说话和退场动画。
- **2026-12-18 · [植物说明](说明文件.md#图鉴与选卡)**　29 株新增植物的选卡提示直接说明怎么用。图鉴补充种植限制、操作风险和趣味故事。
- **2026-12-18 · [图标清晰度](docs/美术与资源.md)**　僵尸图鉴小图随窗口倍率调整清晰度。瞌睡豆种子卡改用高清原稿，保留原有大小和位置。

- **2026-12-18 · [图鉴画面修正](docs/美术与资源.md)**　瞌睡豆恢复原卡面比例。夫人使用带帽发和面妆的造型，兔子采用跑姿，圣诞地精按原尺寸展示。

- **2026-12-18 · [商店与动态图鉴](说明文件.md#图鉴与选卡)**　荆棘支架和王莲上架，各 10,000 金币。拿到槲寄生支架后可购买荆棘支架，王莲暂未开放。旋翼莴苣在图鉴中悬停，新增僵尸详情播放动态预览。

- **2026-12-18 · [图鉴和选卡顺序](说明文件.md#图鉴与选卡)**　新增植物按冒险解锁顺序排列，图鉴和选卡页每行八张。新增僵尸图鉴补齐龙珠旗手、舞龙车队、圣诞地精、圣诞老人、雪地摩托和兔子洞穴领主。

- **2026-12-18 · [舞龙屋顶试玩](current/Start-DragonDance-Test.cmd)**　试玩每颗龙头有 168000 耐久，正式 6-6 仍为 4200。左侧四列已种好。第一列中间的醒狮红掌指挥四株蜂兰和第二列的五株黄金间碧竹，第三、四列用冰瓜和西瓜投手覆盖五路。

- **2026-12-18 · [圣诞老人](current/Start-SantaSleigh-Test.cmd)和[舞狮](current/Start-LionDance-Test.cmd)试玩**　两关开场已种好五行植物。前三列支架上是冰瓜，下层是绯红湿伞，第四列是坚果。圣诞老人试玩本体耐久 4050，卡栏带高坚果、雪杉和苔藓，拉车鹿和普通驯鹿一样跳过普通坚果，撞高坚果、雪杉等高障碍时断角起身，植物不会被鹿撞扁，断角的拉车鹿脱队步行，最后一只脱队时炸橇。圣诞老人落地后轻晃三秒，清醒转身再逃跑。舞狮在夜屋顶开场出两队。
- **2026-12-18 · [卡特里娜夫人 Boss 试玩](current/Start-CatrinaBoss-Test.cmd)**　前三列支架上是冰瓜，下层是绯红湿伞。夫人有 13500 耐久，依次在一行、三行和五行的空格立碑。夫人演唱时逐渐抬手、收手，换阶段时接着做完当前动作。每碑先起一只，倒下后原碑立即补一只。用墓碑吞噬者可切断该格的召唤。[阵容与阶段](docs/冒险与关卡编辑.md#卡特里娜夫人独立试玩)

- **2026-12-17 · [组合僵尸进家](docs/测试与发布.md)**　花篷、舞狮和圣诞雪橇整队进门，屋顶上会一起落入烟囱。舞龙逐节跟进，龙身一直延伸到画面外。

- **2026-12-18 · [兔子洞穴领主泳池试玩](current/Start-RabbitLord-Test.cmd)**　开局已有两株水路日冕猪笼草。等兔子露头后点击笼身开火，钻地停火后可再次点击。底部显示阶段和剩余耐久。兔子随机选一条陆路向左挖入，从所在行向右挖出。钻地时隐藏阴影，跳跃时阴影留在地上。[三阶段规则](docs/模组现状.md#兔子洞穴领主)

<details>
<summary>展开较早的更新记录</summary>

- **2026-12-17 · [雪地摩托试玩](current/Start-Snowmobile-Test.cmd)**　看第 2、3 行的雪地摩托驶离冰面，分别遇到地刺和坚果。第 5 行的苔藓直接在冰上拦车。突破防线的摩托会继续低速行驶，车身和影子随进门逐渐被遮住。编辑器可选「雪地摩托僵尸」。

- **2026-12-17 · [圣诞老人三阶段试玩](current/Start-SantaSleigh-Test.cmd)**　先打掉两只驯鹿，利用炸橇后的 3 秒眩晕攻击本体。圣诞老人逃走会带着剩余血量换路回来。第二、三阶段四鹿拉橇，每 3.2 秒、1.6 秒向冰面投一盒，每盒跳出六只地精。

- **2026-12-17 · 春节六关**　[关卡编辑器](Start-AdventureEditor.cmd)已编排五关植物奖励与[6-6 盘龙迎春](current/Start-6-6.cmd)。第 3 关引入舞狮，第 4 关引入炮仗车，第 5 关混编。第 6 关在首旗清场后进入三阶段舞龙战。

- **2026-12-17 · 春节僵尸轮廓**　[舞狮](current/Start-LionDance-Test.cmd)、[舞龙](current/Start-DragonDance-Test.cmd)和[炮仗车](current/Start-FirecrackerCart-Test.cmd)改用按显示尺寸预处理的分件或飞行图集。动作、碰撞与伤害不变。

- **2026-12-17 · 三头舞龙 Boss**　打开[舞龙试玩](current/Start-DragonDance-Test.cmd)。看底部三条耐久条，先把红、黄、蓝逐个打到第一道刻度，再挡住随机双龙和最后的合攻。点破洞司机能逼退该队，打空三颗龙头才能取胜。

- **2026-12-17 · 三色龙头**　[舞龙试玩](current/Start-DragonDance-Test.cmd) 首阶段依次展示红、黄、蓝龙头。舞龙车队与爆炸烟雾只在本行垫底。上一行的僵尸从龙身后经过，同排和下一行的僵尸挡在龙身前。旗手仍独立引路。

- **2026-12-17 · 烟花封路**　[夜屋顶 6-1](current/Start-6-1.cmd) 清完第一面旗后，烟花轰炸两路。整波僵尸集中从另外三路进场，指定行出怪和蹦极落点也会避开封路。

- **2026-12-17 · 舞龙与龙珠旗手**　打开[舞龙试玩](current/Start-DragonDance-Test.cmd)。先看旗手在哪一行举起纸球。等破洞露出司机，点第 2 行蜂兰，再点司机的脸，观察整队倒车。编辑器编号 109 会自带旗手，110 可单放旗手。

- **2026-12-17 · 炮仗车僵尸**　打开[夜屋顶试玩](current/Start-FirecrackerCart-Test.cmd)，看第 2 行的炮仗落地爆炸、第 4 行的炮仗被莴苣弹走。也可以把叶子保护伞升级成旋翼莴苣，调往另一行。编辑器选「炮仗车僵尸」即可单独编排。

- **2026-12-16 · 舞狮僵尸**　编辑器选「舞狮僵尸（三人）」可投放整队。在[舞狮试玩](current/Start-LionDance-Test.cmd)中可从卡栏种下蜂兰，瞄准破洞里露出的脸，也可以用黄金间碧竹瞄准中排所在格。

- **2026-12-16 · 红掌指挥动效**　在[蜂兰试玩](current/Start-BeeOrchid-Test.cmd)种下红掌。蜂兰自动追击时花冠抬起，穗尖连续发出金弧。手动接管最后一株后，信号停止，花冠落回。叶片始终保持原来的轻摆。
- **2026-12-16 · 金卡限种提示**　[红掌试玩](current/Start-AnthuriumRadar-Test.cmd)开局已有一株红掌，冷却结束后红掌卡仍会保持暗色。铲除红掌后，阳光充足且冷却完毕时即可再次拿起。
- **2026-12-16 · 红掌全场指挥**　红掌种在角落也能指挥全场的蜂兰、爆竹、玉米加农炮、黄金间碧竹和日冕猪笼草。可在[夜间草坪](current/Start-BeeOrchid-Test.cmd)和[夜屋顶](current/Start-AnthuriumRadar-Test.cmd)分开放置测试。
- **2026-12-16 · 红掌指挥蜂兰**　在[蜂兰试玩](current/Start-BeeOrchid-Test.cmd)或[红掌试玩](current/Start-AnthuriumRadar-Test.cmd)中，红掌会给空闲蜂兰指定目标。玩家可以随时改点，手动目标死亡或丢失后红掌再接管。
- **2026-12-16 · 蜂兰围攻**　在[夜间草坪试玩](current/Start-BeeOrchid-Test.cmd)中，指挥多株蜂兰追击同一只僵尸。花朵会错开位置和起伏节奏，俯冲时收拢，命中后重新散开。
- **2026-12-16 · 蜂兰返航**　在[蜂兰试玩](current/Start-BeeOrchid-Test.cmd)中，每次指令只锁定一只僵尸。目标死亡或丢失后，蜂兰会返航待命。返航途中也可以手动改点。
- **2026-12-16 · 蜂兰**　[夜间草坪试玩](current/Start-BeeOrchid-Test.cmd)支持自由瞄准，点选时不再显示九宫格。每株随机开淡紫、桃粉或白花，花苞同色，命中播放豌豆击中声。[玩法与数值](docs/模组现状.md)
- **2026-12-15 · 黄金间碧竹**　支架下层的间碧竹暂停发笋和发射爆竹。拆掉支架后恢复，原来的落点和已装爆竹都会保留。[支架规则](docs/模组现状.md)
- **2026-12-15 · 文档整理**　更新[版本说明](说明文件.md)和[启动指南](docs/构建与启动.md)，按现行章节列出[尚未完成的关卡和实战检查](docs/后续开发.md)。
- **2026-12-15 · 金卡与万寿菊**　绿底直种、紫底升级，两种金卡都保留原版风景并循环扫光。[节日万寿菊](current/Start-FestivalMarigold-Test.cmd)可花 125 阳光直接种下，全场限一株。
- **2026-12-15 · 醒狮红掌**　[夜屋顶试玩](current/Start-AnthuriumRadar-Test.cmd)可观察红掌的发令动画。新版叶座前暖后冷，待机每轮 2.08 秒，发令时穗尖传出三道金色波纹。[分件与图集](design/anthurium-radar/README.md)
- **2026-12-14 · 烟花屋顶与大型泳池**　[6-1](current/Start-6-1.cmd)首旗后随机封两路，旧节日关顺延一章，沿用原有内部 ID。[四水路泳池](current/Start-LargePool-Test.cmd)可独立试玩。

更早的[黄金间碧竹装填与分件](design/golden-bamboo/README.md)、[四株植物材质对照](design/paint-review/four-plants.png)和[历史发行记录](docs/测试与发布.md)仍可查阅。

</details>
