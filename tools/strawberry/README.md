# 旋翼草莓美术生成

使用 Node.js 22 或更新版，在本目录安装 package.json 中的依赖。原始果身和两片叶子位于 design/strawberry/Berry/parts。脚本写入仓库根目录下的 output/strawberry，不覆盖已选定的图层。

```powershell
npm install --no-package-lock
node render.cjs pack
node render.cjs close
node render.cjs alpha
node render.cjs roof 'D:\Art\roof.png'
```

pack 生成含特效的图集、图层和 atlas.json。close 输出近景动画，alpha 输出透明预览。roof 接受本地的横向背景图片，默认使用 output/roof.png。预览背景和运行依赖不进仓库。确认效果后才将选定的变动同步回 design/strawberry。

