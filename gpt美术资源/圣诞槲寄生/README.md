# 圣诞槲寄生美术资源

槲寄生绕在测试版的中空环形竹支架上。茎蔓绕过竹腿和竹箍，留下花盆口。植物采用独立叶片、奶白色果簇和小红结。

## 当前版本

| 文件 | 内容 |
| --- | --- |
| [无果本体](christmas-mistletoe-fruitless.png) | 支架、茎蔓和已经补绘连接处的无果叶片。 |
| [白果层](christmas-mistletoe-berries.png) | 四簇原位白果，共 11 颗。 |
| [带果合成图](christmas-mistletoe-fruit-composite.png) | 当前的无果本体与白果层叠加效果。 |
| [无果叶片层](christmas-mistletoe-leaves-fruitless.png) | 独立叶团与短叶柄。 |
| [茎蔓层](christmas-mistletoe-stems.png) | 缠绕竹腿和竹箍的茎蔓与红结。 |
| [测试版支架后景](支架/trellis-back.png) · [测试版支架前景](支架/trellis-front.png) | 用于重新合成的 192 × 152 支架原始图层。 |

## 对齐与绘制

所有当前版植物图层和合成图使用 **208 × 174** 的透明画布，左上角原点相同。快速叠合时，先画无果本体，再把白果放在同一个原点上。按部件重组时，将两张 **192 × 152** 的支架图的左上角都放到 **(8, 12)**，再按 **支架后景 → 支架前景 → 茎蔓 → 无果叶片 → 白果** 的顺序叠放。茎蔓、叶片和白果的画布左上角都放在 **(0, 0)**。

场内检查采用 **104 × 87** 预览画布。合成缩放时，各层使用相同的比例和原点。导入时保留原透明边距。

## 前一版参考

[前一版合成图](christmas-mistletoe.png) 与 [前一版 1× PNG](christmas-mistletoe-game-size.png) 用于外观对照，[前一版叶片层](christmas-mistletoe-leaves.png) 自带白果。分别控制白果显隐时使用上表里的无果叶片层和白果层。

[前一版的场内尺寸预览](预览/mistletoe-eyeless-size-check.png) · [试用支架参考图](预览/mistletoe-runtime-trellis-reference.png) · [生成提示词](提示词/mistletoe-runtime-imagegen-prompts.txt) · [无果本体补绘提示词](提示词/mistletoe-fruitless-imagegen-prompt.txt)

![无果本体、独立白果和合成效果](预览/mistletoe-fruit-split-preview.png)
