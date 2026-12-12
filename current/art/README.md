# 彩蛋贴图留位

| 文件名 | 对应的弹种 |
| --- | --- |
| easter-egg-ice.png | 冰冻彩蛋 |
| easter-egg-butter.png | 黄油蛋 |
| easter-egg-blast.png | 爆炸蛋 |
| easter-egg-hypno.png | 催眠蛋 |

四张飞行贴图均为 55 × 48 像素的透明 PNG，共用画布中心。用项目脚本启动游戏时，脚本会把贴图复制到测试版的 `extension/images`。缺少对应文件时会使用冰西瓜的飞行贴图。

`easter-egg-pult-body.png`（64 × 43）绑定到彩蛋投手的脸部轨道，`easter-egg-loaded.png`（55 × 48）绑定到篮内待投物轨道。`easter-egg-basket-back.png` 和 `easter-egg-basket-front.png`（各 63 × 40）分别位于待投蛋后方和前方，沿用普通西瓜投手的篮子动作。任何一张缺失时，整套篮子使用普通西瓜投手的原版图。

`easter-egg-blink-half.png` 和 `easter-egg-blink-closed.png`（均为 64 × 43）按脸部坐标对齐，在原眨眼轨道上交替显示。

`easter-egg-chocolate-impact.png` 是冰冻蛋、黄油蛋和催眠蛋共用的碎片图集。透明 PNG 为 333 × 37 像素，一行 9 格，每格 37 × 37。粒子从九格中随机取图，使用普通西瓜的飞散和淡出参数。缺图时使用普通西瓜碎片。

四种彩蛋的金色飞行尾迹使用原版 `particles/Star40.png` 的五角星，发射和淡出由彩蛋专用粒子系统控制。

## 万圣节南瓜灯

场内植物、选卡、种植预览和图鉴共用下方两张透明 PNG。用内置 ImageGen 生成后，按透明轮廓裁切和缩放。

- `halloween-lantern-body.png`（164 × 104）是完整南瓜。保留瓜蒂和锯齿形顶盖。斜切眼孔、锯齿笑口和底部的烛光参考用户提供的万圣节南瓜照片。
- `halloween-lantern-wings.png`（248 × 64）包含左右两片翅膀。场内分别绕靠近瓜身的翼根轻摆，选卡和图鉴展示静止姿态。
- `halloween-lantern.png` 和 `halloween-lantern-wick.png` 保留作旧版参考。

### 主体提示词

~~~text
Redraw the pumpkin body of image 1 as one original transparent 2D game sprite. Image 2 is the user's photo reference for the face, the carved lid, and the candlelit Halloween mood. Image 3 is only a reference for the hand-inked golden-orange garden-defense cartoon rendering of a tiny desktop game sprite. Borrow no existing game pixels or exact game outline. Closely capture the photo's charming expression: larger tilted diamond-shaped hole on screen-left, smaller slanted angular hole on screen-right, a small asymmetrical wedge nose, and the broad upward zigzag grin with its irregular pointed cutout-teeth. These are actual warm lit holes, filled with soft golden butter-yellow merging into ochre at the edges and with a tiny ivory hotspot along the bottom of the mouth. Keep a complete squat orange pumpkin, closed zigzag lid, very short olive stem, entire rounded lumpy bottom visible. Strong broad shallow three-quarter readability, approx 1.5:1 width to height. Use simple golden ochre and warm orange-brown painted fields on broad ribbed planes, asymmetrical tapered near-black brown ink edges and selective narrow curved yellow-orange accents. Slight compact cel shading with restrained brush texture, designed to read at 82px wide. The carved face is clear and friendly-spooky, with golden eyes and a well-lit grin, similar in emotion and cuts to the photo. No large pale-yellow highlights on the outer body, no smooth vector logo finish, no photorealistic orange peel or background, no red lighting wash outside the carving, no lens bloom, no giant detached lid, no wings, no extra decoration, no text or shadow. Preserve genuine alpha around the silhouette.
~~~

### 蝠翼提示词

~~~text
Generate an original transparent 2D sprite overlay depicting ONLY a pair of cartoon bat wings aimed sideways, for a hand-inked 2009 tower-defense garden game. The wings attach behind a wide orange character that will cover the center. Show two balanced matching wings with thick rounded black-brown outlines, two broad scalloped membranes each, gently curved shoulder roots that point toward a completely empty central gap about 38% of the pair's width. Short and squat wing silhouette, distinctive clear hooks, no long pointed spines. Deep charcoal-purple outer ribs and desaturated warm mauve-plum membrane fills with one lighter painted plane; slightly weathered brushy shading and simple chunky shapes. Strong readable at 120 pixels total width. Flat front three-quarter game-sprite perspective, closely mirror the overall wing silhouettes while letting handmade interior strokes vary. Landscape centered composition with transparent margin. Absolutely no pumpkin, face, bat body, connector, text, floor, halo, or ground shadow. Genuine alpha transparency.
~~~

## 支架

支架使用两张 **192 × 152** 的透明 PNG，前后景共用画布和定位。

- `trellis-front.png` 包含近侧竹箍、两条前腿。竹箍盖住少许原版盆底边缘。
- `trellis-back.png` 包含远侧竹箍和两条后腿，绘制在地面植物身后。
- `trellis-preview.png` 是竹架两层的合成预览。`trellis-source.png` 是内置 ImageGen 生成的原始竹架图。
- 画面中的花盆由引擎直接使用原版花盆动画绘制。前后脚分别以各自的落地点为伸缩支点。

### 生成提示词

~~~text
Use case: precise-object-edit. Generate one transparent game sprite of ONLY a rounded four-legged bamboo cradle stand, to be assembled under an original terracotta flowerpot. Reference 1 is the circular stand to repaint: keep its shallow low oval collar, four leg attachment points, moderate spread, and camera. Reference 2, the user's new image of a square bamboo table, is the PRIMARY exact color and painting reference. Replicate its painted MATERIAL APPEARANCE on our original circular stand: earthy ochre-yellow bamboo, slightly olive undertones, visible large smudged daubs and soft broad brushwork, irregular ochre and olive mottling kept sparse, subdued old-straw highlights, rich very dark umber outlines, dense chocolate shadow below the rail. Its low-contrast dry matte pigment and muted aged color are critical. Reference 3 is the original orange clay pot that will sit on top: use it only to judge contact and perspective, and do not draw any pot, orange ceramic, sprout or soil. The central open oval ring looks like a dark shallow seating groove, with a low flush upper lip and gently convex outer silhouette, designed to hug the curve of the original pot's lower round heel. Narrow dark warm seating contact shade on the inside upper edge of the near rim, lit reddish ochre along the lower rim, no high horns, no obvious raised metal clamps or glowing highlights. Four sturdy bamboo legs, front pair very gently splayed with a compact footprint, rear pair slightly darker and inset, negative space transparent and wide enough for lower plant art. Same game viewpoint as the square stand in reference 2. No full tabletop, no board, no flat shelf, no logs across the open bay under the ring, no eyes, no additional things, no backdrop or fake black background, preserve actual alpha. Clean isolated centered stand sprite with ample clear margins. The lower material must look just like the broad oil-painted aged bamboo appearance in reference 2, without adopting its tabletop shape.
~~~

## 槲寄生与冰原苔藓

- `christmas-mistletoe-stems.png`、`christmas-mistletoe-leaves-fruitless.png` 和 `christmas-mistletoe-berries.png` 共用 **208 × 174** 的透明画布，竹架两层在画布中的原点为 **(8, 12)**。引擎先绘制竹架后景和花盆，再绘制竹架前景、枝、叶、独立白果及 `mistletoe-glow.png`。
- `icefield-moss/` 下四张 **160 × 64** 的透明贴图包括本体、睁眼、半闭眼和闭眼。选卡和种植预览绘制睁眼图层，场上和图鉴交替绘制三个眼睛图层。

## 圣诞树

`christmas-tree-layer-body.png`、`christmas-tree-layer-ornaments.png` 和 `christmas-tree-layer-star.png` 共用 **989 × 1590** 的透明画布。引擎从树身到顶星依次绘制，场内画布缩放到 **92 × 146**。三层保留透明留白，树根保持贴地，弹道发射点随顶星一起移动。
