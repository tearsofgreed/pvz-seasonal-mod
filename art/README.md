# Art sources and previews

This folder holds source layers, alternate designs and previews. For the exported sprites used in the game, see [current/art](../current/art/). For examples that connect a source drawing to its rendering script and game files, see the [design guide](../design/README.md).

## 彩蛋贴图留位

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

- `trellis-front.png` 包含斜顶面、前沿、两条前腿和居中的黑豆眼。
- `trellis-back.png` 包含两条后腿和一道横撑，它们在同格地面植物身后绘制。
- `trellis-preview.png` 是两层合成预览。`trellis-source.png` 是内置 ImageGen 生成的透明源稿。构建脚本会部署前后景两张运行图。

### 生成提示词

以用户给的花盆参考图作为摆放关系和游戏视角参考，使用内置 ImageGen 生成原创四脚竹架，再根据深度拆分图层。

~~~text
Use case: stylized-concept. Generate one original transparent RGBA game sprite for a squat four-legged bamboo trellis, for a hand-painted garden defense game. The attached reference is ONLY for how a flowerpot should fit and the camera perspective. The final sprite contains ONLY the empty trellis. Use a front-facing camera about 35 degrees above the plane, with a clearly deep trapezoid tabletop and mild horizontal perspective. Main form: a broad compact, ochre bamboo deck made of three wide horizontal slats with a raised rim; a plant pot will occupy the middle of the top, and there must be visible deck floor to its left, right, and toward the screen front. Show FOUR DISTINCT short legs placed at the four deck corners and visible in the image. The TWO FRONT legs are at the outer front corners and end at the lowest level in the image, the TWO REAR legs are inset horizontally to about 27% and 73% of the width, their feet end higher on screen; render the rear legs somewhat darker. Keep enough transparent open space under the deck to clearly tell the four feet apart, and keep the rear feet at least a foot-width apart from the front feet in the image. The full height is only around 65% of the width; the above-ground legs are stubby, around the height of the visible deck depth. Keep the front two legs and rear two legs visually separate as distinct masses, with generous gap around each. If using any brace use only one narrow rear bamboo crossbar between the rear legs at their mid-height. On the near face of the deck put exactly two tiny friendly centered near-black oval bean-shaped eyes, very small matte highlights, no mouth, proportioned as real final in-game 4 px by 5 px eyes. Minimal rope wraps at bamboo joints, muted honey/olive bamboo with umber shadows and a little soft worn brushwork, old matte video game sprite, dark assertive but soft painted outline edges, a few broad highlights, no ornate wooden embellishment. Isolated on transparent background, centered, large margins, whole silhouette. No flowerpot, plants, character body, backdrop, detached parts, cast floor shadow, words or frame. Match the perspective of the reference without copying its design. The deck is horizontal in the game world viewed in perspective; the pot will sit on that plane. The four short legs are the visual priority under the large top.
~~~

~~~text
Use case: precise-object-edit. Edit the immediately preceding original transparent bamboo trellis sprite. Preserve the visible empty trapezoid deck in the existing game perspective, amber-brown brushed oil-painted bamboo, centered pair of tiny black eyes, rope lashings, and clean transparent background. PRIMARY CORRECTION: make the four-leg frame visibly mid-low in height instead of an almost flat stand. The open frame BELOW the deck lip now occupies close to half of the complete design's total projected height, with sturdy full sections of all FOUR legs visible. Keep the top moderately deep, a credible seat for a flowerpot with a little room around it, and retain the two distinct depth planes. Front legs are strongly separated toward outermost corners at x~8% and 92%. Rear legs are stout, nearly the same thickness as front legs, clearly visible in the openings at x~27% and 73%, with their distinct feet about 12% of total projected height higher than the front feet, and clearly lighter brown highlights so they read at game sprite size. Extend both rear legs straight down from the visibly attached underdeck down through generous empty space with only a single subtle rear crossbrace halfway. Bright enough that a player can read all four legs at 90px width, while rear legs sit a little deeper in the shadow. Leave true transparent openings to the left and right of and between the rear legs and between the four feet. A rack, sturdy yet compact, overall height about 80-86% of width, not just a flat mat. Preserve deck's near front facing center bean eyes. No pot, foliage, floor shadow, signs, or added objects. Isolated game sprite, true alpha, moderately old painted look, rich warm umber outlines and subdued golden-green highlights.
~~~
