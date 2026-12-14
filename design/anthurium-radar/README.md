# 红掌

[单姿势源稿](source.png)使用内置 ImageGen 绘制，参考原版贴图的描边和柔和阴影。红苞上的粗弧纹与黄色花穗表现发令。待机参考原版向日葵的两次抬头和一次左右摆动，完整循环 208 个逻辑帧。发令后花穗亮起并逐道发出三条金色弧线。

[图集生成工具](../../tools/anthurium-radar/BuildFrames.cs)从透明源稿生成运行图。两张图均为 8 列，单格 160 × 160。待机 26 格，以 8 个逻辑帧播放一格。命令 16 格，以 4 个逻辑帧播放一格。

```powershell
$csc = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
New-Item -ItemType Directory -Path tmp -Force | Out-Null
& $csc /nologo /optimize+ /r:System.Drawing.dll '/out:.\tmp\BuildAnthuriumFrames.exe' '.\tools\anthurium-radar\BuildFrames.cs'
& .\tmp\BuildAnthuriumFrames.exe .\design\anthurium-radar\source.png .\current\art\anthurium-radar
```
