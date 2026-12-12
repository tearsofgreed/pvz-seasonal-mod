# 万寿菊

雏菊（原版产币植物）的金卡升级美术。近侧花头偏蜂蜜黄，远侧花头偏橙金，使用内置 ImageGen 绘制。茎叶直接取自 GOTY 原版双生向日葵的贴图与待机轨道。

| PNG | 尺寸 | 用途 |
| --- | --- | --- |
| `marigold-upgrade.png` | 416 × 400 | 透明合成稿 |
| `marigold-upgrade-1x.png` | 104 × 100 | 透明场内 1× 稿，可见区域 89 × 85 |
| `01-rear-leaves-and-stems.png`、`02-front-leaves.png` | 416 × 400 | 后叶和双茎、前地叶 |
| `03-far-bloom.png`、`04-near-bloom.png` | 416 × 400 | 右上远花头、左下近花头 |
| `gold-card-preview.png` | 100 × 140 | 圣诞树同款卡底的 2× 金卡美术预览，价格区留空 |
| `game-size-check.png` | 770 × 369 | 1× 草坪对照、1× 选卡和 3× 像素细节 |

## 对齐与遮挡

四层共用 416 × 400 画布，按编号由后向前绘制。原版重动画坐标 `(0, 0)` 对齐画布 `(40, 56)`，对应 1× 画布 `(10, 14)`。合成稿的像素落地点在 1× 画布第 91 行（从 0 开始），与同姿态的原版双生向日葵共用茎叶。

静态稿取原版 `anim_idle` 的第一帧（从 0 开始编号为 9）。沿用原版 12 fps 待机动作时，右上花头跟随 `Sunflower_double_petals1`，左下花头跟随 `Sunflower_double_petals2`。表中偏移以场内像素记录，基准为各花瓣轨道缩放 0.6 的首帧。后续帧随各自轨道变换。

| 花头 | 相对轨道原点的偏移 | 场内绘制宽 × 高 |
| --- | --- | --- |
| 右上远花头 | (1.1, -3.8) | 47 × 42 |
| 左下近花头 | (0.1, -4.1) | 45 × 39 |

场内尺寸检查用原版草坪、雏菊和双生向日葵并排对照。已按原版待机轨道检查 25 帧内的茎叶连接和前后花头遮挡。金卡预览复用圣诞树采用的金色滤镜参数。

## ImageGen 提示词

~~~text
Use case: stylized-concept. Create two original, independently usable flower-head sprites for a 2009-style hand-painted 2D lawn-game plant mod, in one wide transparent PNG. The provided small yellow original money-flower face establishes game eye scale and the warm friendly character register only. The second reference, original sunflower petals, establishes the compact graphic silhouette and how strongly outlines read in-game only. The third reference, the approved Christmas-tree Mod sprite, establishes old matte brushwork, upper-left light, and small-size readability only. Paint a NEW Tagetes erecta cempasúchil character, with two heads that will be individually attached to the project's already-existing Twin Sunflower stalk forks; please paint exactly two ISOLATED heads only, in a horizontal row with a generous blank gap and full edge padding. Both heads share character design and art scale, but have original different poses and contours. On the left is the lower, slightly smaller, honey-yellow head seen nearly front on, looking very slightly screen right with a small happy crooked smile. On the right, a slightly larger, taller burnt-gold/tangerine head at a mildly elevated near-front three-quarter angle, looking a little more screen right, with a short warm smile. Both heads have their own two tiny dark brown-black bean eyes with one tiny bright dot each, set naturally against a softly rounded warm ochre-gold face integrated into the flower. Maintain a readable floral identity at about 44 by 41 pixels per head. Build a compact full rounded marigold pom-pom silhouette from two overlapping rows of a few deliberately broad, gently ruffled fan-shaped petal masses; characteristic plump lobes and a slightly irregular scalloped contour. Make the face relatively small, keep the upper crown more densely ruffled above it, and let the larger petal groups give the flower its dimensional body. The two posed blossoms should look carefully hand-painted and slightly asymmetrical. Bright saffron/amber ochre base, restrained golden short left-top paint accents, clear rust-orange and warm brown-orange underside. Rim in varying dark walnut-brown contour, a little thinner on the upper left and heavier in shadow or overlap on the lower right, selective internal lines only in true overlaps. Large quiet 3-value matte color planes with a few broad petal-direction strokes, slightly blended at some paint boundaries. Keep old raster-game character art feel, clear tiny expression, no glossy look, no modern vector polish, no thick uniform black contours, no thin daisy or sunflower ray petals, no botanical micro-detail. Use a simple continuous darker petal lip near the lower middle where the existing stalk will meet the flower from behind. Heads only: no green parts, no new stems, leaves, stems underneath, coins, sparkles, glow, accessories, lettering, drop shadow, frames, ground or backdrop. Actual RGBA transparency with no artificial checker, two disconnected silhouettes, no overlap.
~~~
