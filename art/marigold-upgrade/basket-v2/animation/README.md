# 万寿菊花篮 · 单茎组件版

以确认的亡灵节花篮和附带的叶组为参考，用内置 ImageGen 逐件绘制组件。主花由中央一根粗茎承托。紫、奶白和珊瑚粉小花作为篮口点缀，跟随花束轻摆。篮子和烛身固定，两侧烛火分别闪动。

## 预览与素材

- [场内 1× 双状态动画](game-size-loop.gif) · [五种嘴型 1×](singing-mouths-1x.png) · [1× 静帧](game-size-still.png) · [3× 表情对照](expressions-3x.png)
- [唱歌时的白色五线谱与七音环绕](melody/README.md)
- [普通透明合成](normal-composite.png) · [闭眼唱歌透明合成](singing-composite.png) · [普通 1×](normal-composite-1x.png) · [唱歌 1×](singing-composite-1x.png)
- [粗茎和叶片](components/single-stem-and-leaves.png) · [主花](components/main-bloom.png) · [篮子](components/basket.png)
- [紫色侧花](components/side-purple.png) · [奶白侧花](components/side-cream.png) · [珊瑚粉侧花](components/side-pink.png)
- [左烛身](components/candle-left.png)与[右烛身](components/candle-right.png)共用同一新绘蜡烛的两个大小。[左火焰](components/flame-left.png)与[右火焰](components/flame-right.png)共用火焰原画，分别设置支点与节奏。
- [普通表情](expressions/normal.png)睁眼微笑。[唱歌眼线](expressions/singing-eyelids.png)全程闭合，分别与 [收口](expressions/mouth-closed.png)、[AA](expressions/mouth-aa.png)、[EE](expressions/mouth-ee.png)、[AW](expressions/mouth-aw.png)、[OH](expressions/mouth-oh.png) 叠放。

## 动画定位

组件和表情共用 416 × 400 透明画布。场内单帧为 104 × 100，坐标原点是 `(10, 14)`，落地点为第 91 行，从 0 开始计数。[定位表](animation.json)记录缩放、叠放顺序和支点。

[待机图集](idle-sheet.png)和[唱歌图集](singing-sheet.png)均为 8 列 × 6 行的透明 PNG。两段循环均为 48 帧、20 fps、每圈 2.4 秒。
主花比花束稍晚回摆，两者每圈各摆动一次。场内帧图的左右回摆各约 24 帧。
呼吸起伏以篮口和花头连接处为支点。叶组轻微伸缩，花头的变化更明显，侧花跟随叶组。花篮与烛身保持刚性和原来的落点。

唱歌时，花束绕篮口前探和后仰。前探时花头略降、略宽，后仰时抬起、收窄。各拍的摆幅和时长不同，靠近折返点减速，离开时重新加速。

唱歌口形参考 GOTY 片尾向日葵的 `CreditScreen.cpp` 中的 `gCreditsTiming` 及其五张口形映射。取原版 173–205 帧的一段，重采样到现有 48 帧循环，每个有声节拍用一帧收口起头。万寿菊口形使用单独生成的透明组件。
[唱歌组件生成提示词](singing-imagegen-prompts.md)

## 内置 ImageGen 提示词

### 通用约束

~~~text
The input is the approved assembled original mod sprite and is a REFERENCE for this newly drawn component, not a whole sprite to reproduce. It is for a roughly 80x85 px complete video game plant. Maintain its mildly elevated nearly front-on view, matte hand-painted broad 2D shapes, upper-left light, compact contours, selective dark brown/olive varying-weight outlines, just a few broad irregular strokes, and legibility at game size. Deliver ONE independent graphic centered with generous transparent margins, true RGBA PNG, all other pixels transparent. No text, labels, shadow on the ground, props, checkerboard, frame or background.
~~~

### main-bloom

~~~text
Design ONLY the largest orange-gold cempasúchil marigold head for this Día de Muertos basket, with a new slightly asymmetric rounded pompom silhouette at about 1.18:1 width to height. Keep two or three tiers of broad rolling ruffled petal groups, dark amber undersides, ochre-gold left highlights, like the central flower in the reference. The low-center short rounded slightly right-looking golden oval FACE PLANE is painted blank, clean and softly lit, sized roughly one third of the bloom width, centered at about 60% head width and 55% head height. This blank face will receive an independent overlay later. Do not paint eyes, mouth, marks or expressions. No leaves, stems, basket, candles, side flowers or ground.
~~~

### side-purple

~~~text
Design ONLY ONE very small ornamental plum-purple five-petal side blossom like the back-left accent of the reference. Compact silhouette with five rounded asymmetric petals, few quiet color planes, golden ochre tiny inset center, deeper plum back petals, mildly elevated front with a slight turn to screen left. It will be only around 15 px across. This is one blossom head with its full petal silhouette, no foliage, sprig, stem, expression, other blossom, or accessory.
~~~

### side-cream

~~~text
Design ONLY ONE very small warm ivory/cream side blossom like the front-left accent of the reference. Five or six broad plump petals with buttery shade, one tiny amber center, shot slightly from above near-front with a slight turn to screen right. Strong cream-yellow light and quiet beige shade, no pure white outline. It will be only around 17 px across; full individual blossom silhouette, no face, green parts, stem, other bloom or accessory.
~~~

### side-pink

~~~text
Design ONLY ONE small muted cochineal coral-pink side blossom like the reference's right accent. Group five broad irregular rounded coral petals around a small marigold-yellow center, rich warm brick red shadows and upper-left brush lights, slightly elevated mostly front facing. It will be only around 18 px across; full flower perimeter with no greenery, face, stem, additional flower or accessories.
~~~

### basket

~~~text
Design ONLY ONE empty squat handleless woven wicker basket, the exact kind of low urn-shaped basket shown at the base of the example. Near-frontal slightly elevated 2D perspective so the shallow dark oval opening and thick warm ochre rim are visible. Firm stable flat or subtly curved bottom. The entire front face, rim and dark hollow are visible. Basket outer width roughly 2.4x its height. Broad stylized lit straps of painted chestnut-gold and dark umber, three broad weave rows, worn matte strokes only, no hyperfine fibers. No handle and no contents, flowers, leaves, soil, candles, shadow or face.
~~~

### candle

~~~text
Design ONLY ONE short pale warm-ivory unlit wax pillar candle body like those at the foot of the reference. No flame or halo; the single small upright dark wick is visible and ends at top center for an independent flame overlay. Round silhouette with two big simple asymmetrical dripped wax shapes, matte antique ivory top lit from top left, warm amber ochre shadow, dark varied edging. Subtle oval top and a broad level base, near-frontal camera. Candle body's visible width slightly narrower than height; will be only about 10 px tall. No other object.
~~~

### flame

~~~text
Design ONLY ONE tiny isolated candle FLAME, no candle, wick, attached base or surrounding glow. Compact upright asymmetrical warm gold teardrop, tapered lean toward screen-left at the very tip, broad bottom with a small pale butter-yellow inner flame, two amber outer shades and a restrained deep warm amber rim. Use a soft alpha edge only immediately along the contour. Icon width ~55% of height, rich warm orange art like the reference candle fire. Matte paint, clear silhouette. No spark, candle body, wick, halo, or multiple flames. Will be composited as ~4 by 8 game pixels.
~~~

### normal-face

~~~text
Design ONLY the three facial INK MARKS as loose paint on absolute transparency: two tiny warm-black bean eyes, each with one minute golden-white glint, and one short dark brown upward curved smile. No surrounding orange face fill or disk, no cheek shading, no background color whatsoever, no external dark eyebrows. Match the reference's same small friendly expression. Left eye a little larger and about half an eye lower than right. Eyes separated horizontally by about 3 eye widths. Smile roughly centered 60% across, beneath the two eyes, small and thin. Keep all three shapes disconnected. Wide compact arrangement, roughly 2:1 overall width to height. True transparent negative space between marks.
~~~

### singing-face

~~~text
Design ONLY three disconnected facial INK MARKS on true transparent background: two tiny closed eyelid arches, plus one small dark open singing mouth. BOTH eyes are softly CLOSED as two near-black brown upward-curving arcs, with no pupils or eye highlights at all. Left closed eye slightly lower, eyes apart by about three of their widths. The happy warm open vowel mouth under them is a compact slightly round oval with a small muted vermilion tongue, no teeth. Mouth centered around 60% from left, a bit below the eyes; overall expression around 2:1 width to height and can read clearly from 14 pixels wide. Draw only those three little separate expression marks, absolutely no golden face field, face disk, skin, petals, objects, blush, musical notes or backing. Use the warm near-black ink and style of the reference.
~~~

### 单茎叶组

~~~text
Precise redesign of this individual foliage-only hand-painted 2D game sprite. The supplied image's silhouette, exact broad crescent foreground leaves, jagged asymmetrical rear leaves, warm olive-green palette, center of the roots, game perspective and directional matte brushwork should carry over. Correct only the visible flower-stalk structure in the very center. Remove both diverging cut stalks and replace them with EXACTLY ONE visibly thick SINGLE solid green stalk, an unbranched straight-to-slightly-curved upright cylinder with one top endpoint, growing from the exact center where the leaves meet. It rises a little taller than the leaves, so one single large flower will cover its top later. The top endpoint has only one small shallow dark green oval, never a fork, two endpoints or visible secondary trunks. Exactly one stalk in the entire output. The side leaves connect at the root cluster only. Keep the broad foliage and full single stalk as one complete sprite without other components. Isolated actual transparent RGBA background with complete transparent margin, no flowers, pots, candles, soil, stones, labels or floor shadow. Top-left light and variable deep green-brown matte outline like the input.
~~~

