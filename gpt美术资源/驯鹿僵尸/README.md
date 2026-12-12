# 驯鹿僵尸美术资源

同一只僵尸穿驯鹿皮套的设定。僵尸脸露在兜帽外，外轮廓为粗黑描边。断角前四足奔跑，断角后双足慢走，双臂下垂。

## 设定与拆层

- [两姿态透明设定图](reindeer-zombie-concept.png) · [设定与场内缩放预览](预览/reindeer-zombie-look-preview.png)
- 四足奔跑姿态有 [无角本体](reindeer-zombie-run-body.png) 和 [完整鹿角](reindeer-zombie-run-antlers.png)。
- 断角后站立姿态有 [无角本体](reindeer-zombie-upright-body.png) 和 [断角残根](reindeer-zombie-upright-antlers.png)。
- 两组设定分层都是 **1088 × 864** 透明 PNG，本体和对应鹿角共用左上角原点。设定图和下方关节动画各自使用对应的鹿角贴图。

## 动作与预览

| 动作 | 场内 1× 动图 | 透明图集与逐帧数据 |
| --- | --- | --- |
| 四足奔跑 | [奔跑](run-cycle/reindeer-zombie-run-preview.gif) | [图集](run-cycle/reindeer-zombie-run-atlas.png) · [关节数据](run-cycle/reindeer-zombie-run-rig.json) |
| 四足跳跃 | [越过普通坚果](jump/reindeer-zombie-jump-preview.gif) | [图集](jump/reindeer-zombie-jump-atlas.png) · [关节与根位移](jump/reindeer-zombie-jump-rig.json) |
| 砸击与起身 v2 | [砸扁高坚果、双角折断、起身接慢走](smash/reindeer-zombie-smash-preview-v2.gif) | [图集](smash/reindeer-zombie-smash-and-walk-atlas-v2.png) · [命中与断角数据](smash/reindeer-zombie-smash-rig-v2.json) |
| 慢走与啃食 | [停步、低头啃食、恢复慢走](actions/reindeer-zombie-chew-preview.gif) | [图集](actions/reindeer-zombie-walk-chew-atlas.png) · [动作数据](actions/reindeer-zombie-actions-rig.json) |
| 部位脱落 | [奔跑时头部脱落](actions/reindeer-zombie-run-head-drop-preview.gif) · [行走时手部脱落](actions/reindeer-zombie-walk-hand-drop-preview.gif) · [行走时头部脱落](actions/reindeer-zombie-walk-head-drop-preview.gif) | [受击图集](actions/reindeer-zombie-damage-atlas.png) · [动作数据](actions/reindeer-zombie-actions-rig.json) |

砸击与起身以 **v2** 为当前版本。v2 和啃食共用新版慢走，双臂自然下垂，**16 帧 × 100 ms**，预览横移速度为 **14 个游戏像素/秒**。同目录内 [v1 图集](smash/reindeer-zombie-smash-and-walk-atlas.png)、[v1 数据](smash/reindeer-zombie-smash-rig.json) 和 [v1 预览](smash/reindeer-zombie-smash-preview.gif) 记录早期的伸臂慢走。

## 关节、画布与事件

- `run-cycle/` 的 **11 张关节 PNG** 共用 **640 × 512** 的 4× 透明画布。头和躯干各一层，近侧与远侧的前肢在肩、肘分开，后肢在髋、膝分开，鹿角为第 11 层。按 JSON 的 `drawOrder` 从后往前绘制，原位保留透明留白。
- [完整鹿角层](run-cycle/antlers.png)、[断角残根层](smash/antler-stumps.png)、[左角断片](smash/antler-fragment-left.png) 和 [右角断片](smash/antler-fragment-right.png) 沿用同一张 4× 关节画布。完整角和残根跟头部转动。两个飞出断片各自有枢轴、旋转和透明度。
- 啃食用 [闭嘴覆盖层](actions/mouth-closed.png)。手部脱落时把近侧前臂切换为 [空袖口](actions/near-forearm-no-mitt.png)，用 [独立蹄套](actions/hoof-mitt-detached.png) 播放飞落。奔跑时脱落的头带完整角，慢走时脱落的头带断角残根。
- 奔跑和跳跃图集的帧格为 **160 × 128**。砸击、慢走与啃食、部位脱落的帧格为 **208 × 160**，`layerOrigin` 为 **(22, 20)**。枢轴和根位移使用 1× 游戏像素，图集帧从 JSON 中的 `atlas` 坐标取图。跳跃的场景位移由 `rootOffset` 单独记录。
- 起跳由奔跑第 **4** 帧接入，落地接回奔跑第 **2** 帧。砸击第 **12** 帧同时记录压扁高坚果、切换断角残根和抛出两片鹿角。以上帧号均从 **0** 开始。启停、咬合、部位脱落和各帧时长记录在 `actions` 的 JSON 中，GIF 用于查看场内动作。

## 受击状态接入参考

黄油可复用普通僵尸的停帧逻辑和黄油图，挂在兜帽前缘并给鹿角留出空间。泛用爆炸死亡可复用普通僵尸焦黑崩散动画，若要保留驯鹿四足或皮套剪影，可替换焦黑体图层。魅惑可复用粒子、转向和目标切换，完整角、残根和已脱落部位随当前状态保留。

## 生成记录

[两姿态设定](提示词/reindeer-zombie-imagegen-prompts.txt) · [奔跑躯干和关节](提示词/reindeer-zombie-run-imagegen-prompts.txt) · [啃食闭嘴和空袖口](提示词/reindeer-zombie-actions-imagegen-prompts.txt)
