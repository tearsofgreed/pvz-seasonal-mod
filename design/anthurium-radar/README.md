# 红掌

[醒狮红掌合成稿](source.png)保留金眉、珊瑚红眼纹和白色狮鬃。两片宽前叶在小脸下交叠，后排叶偏冷青绿，中层为翠绿，前叶亮面转向黄绿，两侧卷尖带少量琥珀色。花盘每轮抬起两次，整轮 2.08 秒。

[图集生成工具](../../tools/anthurium-radar/BuildFrames.cs)使用[对齐后的叶座、花盘和花穗](parts/)。三张运行图集都是 8 列，每 4 个逻辑帧换一格。

| 图集 | 单格尺寸 | 播放方式 |
| --- | --- | --- |
| `idle.png` | 160 × 160 | 原有完整待机 52 格，循环 2.08 秒。图鉴和卡片沿用待机。 |
| `foliage.png` | 160 × 160 | 复用待机叶座的 52 格轻摆和呼吸。按同一游戏时钟换帧，指挥开始和结束时都不重置。 |
| `control.png` | 192 × 192 | 前 8 格是抬头动作，收回时倒放。后 52 格保持抬头，花穗每 1.04 秒发出一组三道金弧。上方和右方各留 32 像素空间。 |

花冠绕与叶座相接的位置整体转动，花穗随花冠上扬。控制状态只叠加花冠，不对叶片和小脸施加额外形变。植物成功接到自动指令后记录红掌的实例编号。场上所有植物更新完毕后，检查仍在执行的指令。最后一项结束时立即停发信号，沿原轨迹放下花冠。

```powershell
$csc = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
New-Item -ItemType Directory -Path tmp -Force | Out-Null
& $csc /nologo /optimize+ /r:System.Drawing.dll '/out:.\tmp\BuildAnthuriumFrames.exe' '.\tools\anthurium-radar\BuildFrames.cs'
& .\tmp\BuildAnthuriumFrames.exe .\design\anthurium-radar\parts .\current\art\anthurium-radar
```
