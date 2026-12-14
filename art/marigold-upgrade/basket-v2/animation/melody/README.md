# 五线谱与七音环绕

唱歌时，白色五线谱沿花束前后绕行，亮段随节拍移动。现有的七种梦歌音符缩小后按 Do、Re、Mi、Fa、Sol、La、Si 的顺序分布在谱线上，一圈与唱歌循环同步。绕到后方的谱线和音符由花冠与叶片遮挡，转到前方后再次露出。

每个音符在自己的谱线位置上下轻晃，一圈内晃动两次。场内振幅约为远侧 1.1 像素、近侧 1.4 像素，相邻音符的起伏相差约 154°。谱线中心随花束前后动作小幅移动。

[场内 1× 动画](../game-size-loop.gif) · [2× 前后景检查](depth-check-2x.png) · [唱歌特效合成帧图](singing-with-staff-and-notes-sheet.png)

## 图层

按 [动画定位表](../animation.json) 的顺序，从 [后侧谱线](staff-back-sheet.png)、[后侧音符](notes-back-sheet.png)、[唱歌本体](../singing-sheet.png) 到 [前侧谱线](staff-front-sheet.png)、[前侧音符](notes-front-sheet.png)。五张图共用 104 × 100 的单帧画布，48 帧按 8 列 × 6 行排列，20 fps。特效在唱歌时启用。

`notes/` 中的七张透明图使用 16 × 16 的定位画布。素材来自关联开发副本 `art/dreamsong` 的当前七色音符，近侧尺寸上限为约 15 × 11 像素，远侧随深度缩小。

## 旋律弹

[旋律弹贴图](melody-projectile.png)为 152 × 80 的透明 PNG，场内绘制为 38 × 20。右侧金色音符是弹头，左侧浅色线条交代飞行方向。

万寿菊以零种音符入场，点击场上音符时登记该种类。点击已收集的种类时，万寿菊产出一个可点击的同类音符。返还音符保留原本的点击效果，并跳过再次返还。七种集齐后切到闭眼唱歌动画，并持续发射追踪旋律弹。旋律弹会追踪最近可命中的僵尸，目标消失时重新选择。演奏音高来自当前 BGM 的领奏乐器事件，发射间隔随乐句变化，音乐休止时也会继续发射。

早期方案由原版产币雏菊升级，现行版本可直接种植。当时的试玩参数为 125 阳光、每场限一株、旋律弹单发伤害 30。每次主动产出音符都有 5% 概率额外生成一个紫色音符，万寿菊返还同类音符也走这个判定。额外掉落的紫色音符只占用这一次判定。紫色音符仍计入七种收集，点击时没有额外的单独效果。

### 旋律弹 ImageGen 提示词

~~~text
Create one ORIGINAL aerial 2D game projectile sprite for the attached original Día de Muertos marigold. This is a short packet of melody fired horizontally screen-right from the mouth of the singing marigold. Draw a compact right-pointing golden-ivory musical phrase, one connected high-contrast shape: a prominent warm golden paired musical note at its leading right quarter, with a few SHORT curved pale straw lines sweeping backward to the left, reading as a compact phrase in flight. The note and musical curves should remain readable at roughly 36 × 18 real game pixels. Keep it distinctly different from collectible colored faceted glass notes. Near-frontal old lawn-game camera, strong oval head silhouettes, matte hand-painted warm whites, honey gold, amber and a selective fine dark auburn contour toward the lower right. Light from upper left. Two or three major tonal planes, tiny focused ivory glint only. A controlled crisp tapered silhouette, no distant sparks, no blast halo, no surrounding aura, no flower, no face, no stem, no ground shadow, no lettering, no staff border or backing. Not a beam, not upright, not a coin. One complete isolated projectile aimed right, width about twice its height, transparent RGBA canvas with fully clear margins. The reference supplies only the mod's consistent brushwork and color palette.
~~~
