# 黄金间碧竹 · 三联装美术

美术预览版，未注册种子，也未修改冒险、游戏补丁或资源部署。只画了普通竹笋形态。选择一个落点后，三根竹秆按左、中、右依次送出竹笋。这个顺序和时长用于看动作，可独立调整。

## 预览

解压素材包，打开 GoldenBamboo.html。点击草坪格就会手动指定落点。可切换慢动作、自动演示，或用方向键选格后按回车。从仓库重建时，在根目录运行下方命令，需要 Windows 自带的 .NET Framework 4.x 编译器和 Node.js 18 或更新版本。

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\tools\golden-bamboo\Build.ps1
```

脚本重建 sprites、output/GoldenBamboo.html 和 output/GoldenBamboo.zip。图集采用透明 RGBA，按行从左至右排列。[清单](sprites/atlas.json)使用像素坐标，原点为帧左上角。图集最大边 1920 像素，四倍图按 96 × 96 绘制。角色脚点为 (192, 360)，影子由预览单独绘制。

| 文件 | 格数与帧率 | 用法 |
| --- | --- | --- |
| [loads](sprites/loads.png) | 4 × 2，静态 | 帧号为装填掩码。中筒 1、左筒 2、右筒 4，相加取帧。0 为空筒，7 为满装 |
| [idle](sprites/idle.png) | 5 × 4，10 帧/秒 | 满装待机循环 |
| [aim](sprites/aim.png) | 4 × 2，24 帧/秒 | 选定后下压 |
| [volley](sprites/volley.png) | 5 × 4，24 帧/秒 | 从第 0 帧起计，第 0、6、12 帧分别释放左、中、右笋，末帧保持空筒 |
| [reload](sprites/reload.png) | 4 × 4，24 帧/秒 | 三枚笋尖错开长出，结束转待机 |
| [launch](sprites/launch.png) | 4 × 2，24 帧/秒 | 发射气团，锚点 (192, 280) 对齐筒口 |
| [impact](sprites/impact.png) | 4 × 3，24 帧/秒 | 碎笋壳和扬尘，锚点 (192, 292) 对齐落点 |

每格 384 × 384。筒口中心按中、左、右分别为 (191, 91)、(126, 162)、(257, 162)。蓄力末帧下沉 9 像素。[上升](sprites/up.png)与[下落](sprites/down.png)各 56 × 96，中心 (28, 48)。每枚先沿本筒的横坐标上升 440 毫秒，完全离屏 190 毫秒后从指定格正上方出现，400 毫秒落地。屏内无横移。绿色竹环为[选点标记](sprites/target.png)。

## 单图与分层

[满装](sprites/ready.png)、[空筒](sprites/empty.png)、[图鉴头像](sprites/portrait.png)、[普通卡面](sprites/card.png)与[模仿者卡面](sprites/card-imitater.png)均为透明 PNG。卡面为现有卡槽图集的 104 × 144 单格，未写入正式图集。头像为 128 × 128。独立卡面未印费用。

[分件](sprites/parts/)在同一画布上。先画左、右两支，再画中间主竹，最后覆盖前景底叶。各支先画 stem，接着对筒口上方的笋尖做局部裁切，再用 lip 覆盖笋根。图集已处理遮挡，具体装配见仓库 tools/golden-bamboo/Pack.cs。

## 原画

[三筒本体](clump.png) · [竹笋](shoot-source.png) · [落点与特效](effects-source.png) · [绘图提示](prompts.txt)

原画按本项目需求生成。以本机原版坚果的明暗和西瓜投手的斑纹边缘为风格参考，保留三根直立空心秆、中央黑眼表情和黄金间碧竹的绿色纵纹。素材包不含原版贴图。
