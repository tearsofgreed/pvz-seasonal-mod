# 黄金间碧竹 · 三联装美术

普通竹笋形态已接入游戏。[启动实机测试关](../../current/Start-GoldenBamboo-Test.cmd)后，点击第 3 行第 2 列预放的满装植株，再点击草坪格。三枚笋按左、中、右每隔 0.25 秒发射，在同一格先后落地。装填后会自动开始下一轮，直到植株被移除或关卡结束。再点本体并选新格即可改打下一轮，右键取消换点后继续攻击原格。游戏复用棉花命中的 30% 尺寸樱桃爆炸，染成黄色。下方离线预览保留原画的笋壳扬尘，可用于对照动作。

把爆竹鞭炮卡放在本体上会依次占用左、中、右筒。装入时只露出原版爆竹的红色尖帽，帽沿压在筒口前缘下面。发射后才看得到爆竹的金色筒身和眉眼。每次确认选点优先打一枚，空筒继续发笋。炮射爆竹落地时和单独栽种的爆竹使用同一个爆炸效果。下图从左到右分别装有零、一、二、三枚爆竹。

![零至三枚爆竹的入筒效果](sprites/firecracker-loads.png)

![满装合成图与组件拆解](assembly.png)

中筒最宽 94 像素，左、右筒分别为 85、86 像素。左筒略高，右筒略低，方便在草坪尺寸下辨认三次发射。

2026-12-14 调整了三筒的高光、竹节和底叶笔触。筒口按新切面的内侧明暗交界生成前缘。[调整前后对照](../paint-review/four-plants.png)。

## 预览

解压素材包，打开 GoldenBamboo.html。移动指针即可用玉米加农与爆竹鞭炮共用的准星预选草坪格，点击后确认落点。可切换慢动作、自动演示，或用方向键选格后按回车。从仓库重建时，在根目录运行下方命令，需要 Windows 自带的 .NET Framework 4.x 编译器、Node.js 18 或更新版本，以及本机 GOTY 的 main.pak。脚本默认使用本仓库游戏构建缓存中的资源包，也可追加 `-GameDir 'D:\Games\PvZ-GOTY'` 指定安装目录。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\tools\golden-bamboo\Build.ps1
```

脚本重建 sprites、assembly.png、output/GoldenBamboo.html 和 output/GoldenBamboo.zip。选点使用游戏资源 `IMAGE_COBCANNON_TARGET` 的原图（70 × 63），从 main.pak 读入本机生成的 HTML，解压后可直接离线预览。图集采用透明 RGBA，按行从左至右排列。[清单](sprites/atlas.json)使用像素坐标，原点为帧左上角。图集最大边 1920 像素，四倍图按 96 × 96 绘制。角色脚点为 (192, 360)，影子由预览单独绘制。

| 文件 | 格数与帧率 | 用法 |
| --- | --- | --- |
| [loads](sprites/loads.png) | 4 × 2，静态 | 帧号为装填掩码。中筒 1、左筒 2、右筒 4，相加取帧。0 为空筒，7 为满装 |
| [idle](sprites/idle.png) | 5 × 4，10 帧/秒 | 满装待机循环 |
| [aim](sprites/aim.png) | 4 × 2，24 帧/秒 | 选定后下压 |
| [volley](sprites/volley.png) | 5 × 4，24 帧/秒 | 从第 0 帧起计，第 0、6、12 帧分别释放左、中、右笋，末帧保持空筒 |
| [reload](sprites/reload.png) | 4 × 4，24 帧/秒 | 三枚笋尖错开长出，结束转待机 |
| [launch](sprites/launch.png) | 4 × 2，24 帧/秒 | 发射气团，锚点 (192, 280) 对齐筒口 |
| [impact](sprites/impact.png) | 4 × 3，24 帧/秒 | 碎笋壳和扬尘，锚点 (192, 292) 对齐落点 |

每格 384 × 384。图集清单按中、左、右排列。下表坐标和尺寸为四倍图上的像素值。蓄力末帧三个筒口均下沉 9 像素。

| 竹筒 | 静止筒口中心 | 笋身宽度 | 笋尖高出筒口中心 |
| --- | --- | ---: | ---: |
| 中 | (200, 137) | 47 | 51 |
| 左 | (128, 117) | 42 | 46 |
| 右 | (273, 153) | 42 | 46 |

[上升](sprites/up.png)与[下落](sprites/down.png)各 56 × 96，中心 (28, 48)，其中笋身宽 44 像素。按清单中的 `ammo.shootWidth` 除以 44 做等比缩放。每枚先沿本筒的横坐标上升 440 毫秒，完全离屏 190 毫秒后从指定格正上方出现，400 毫秒落地。屏内无横移。

## 单图与分层

[满装](sprites/ready.png)、[空筒](sprites/empty.png)、[图鉴头像](sprites/portrait.png)、[普通卡面](sprites/card.png)与[模仿者卡面](sprites/card-imitater.png)均为透明 PNG。游戏直接读取 104 × 144 的独立卡面。头像为 128 × 128。独立卡面未印费用。

[14 个透明分件](sprites/parts/)都是 384 × 384。在图像编辑器中新建同尺寸画布，所有 PNG 对齐左上角即可还原[满装合成图](sprites/ready.png)。[清单](sprites/atlas.json)的 `assembly.layers` 按从底到顶排列。

| 从底到顶 | 分件 |
| --- | --- |
| 左侧叶枝 | sprig |
| 左筒 | left-stem、left-shoot、left-lip |
| 右筒 | right-stem、right-shoot、right-lip |
| 中筒 | center-stem、center-shoot、center-lip |
| 中筒表情 | brow、eye-left、eye-right |
| 前景底叶 | base |

每支竹筒都保留完整筒身。shoot 分件保留装填时露出筒口的部分，lip 遮住笋根。[完整竹笋原画](shoot-source.png)用于生成飞行贴图。

## 原画

[分件源稿](components-source.png)沿用[上一版整株参考](clump-reference.png)的金黄竹节、单侧叶枝和中筒表情。装配工具统一筒宽，单独分出筒口前缘与眉眼，再按同一套分件生成卡面和动作图集。[特效源稿](effects-source.png)用于发射气团、落地碎屑和飞叶。[绘图提示](prompts.txt)
