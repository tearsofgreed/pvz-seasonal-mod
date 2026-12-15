# 红掌

[醒狮红掌合成稿](source.png)保留金眉、珊瑚红眼纹和白色狮鬃。两片宽前叶在小脸下交叠，右前叶沿叶脉绘一笔暖金如意云纹，末梢是一枚朱红小芽。纹样画在叶座图层上，待机与发令时随叶片一起摆动。花盘每轮抬起两次，整轮 2.08 秒。

[图集生成工具](../../tools/anthurium-radar/BuildFrames.cs)使用[对齐后的叶座、花盘和花穗](parts/)。两张图集均为 8 列，单格 160 × 160，每 4 个逻辑帧换一格。待机的 52 格连续循环。指挥信号另用 16 格透明叠层，以花穗尖端为中心绘制亮光和三道金弧。游戏按当前待机姿势定位叠层，连续发令时叶片也会接着晃动。

```powershell
$csc = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
New-Item -ItemType Directory -Path tmp -Force | Out-Null
& $csc /nologo /optimize+ /r:System.Drawing.dll '/out:.\tmp\BuildAnthuriumFrames.exe' '.\tools\anthurium-radar\BuildFrames.cs'
& .\tmp\BuildAnthuriumFrames.exe .\design\anthurium-radar\parts .\current\art\anthurium-radar
```
