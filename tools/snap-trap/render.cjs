// Project each jaw about the long midrib. The front face turns edge-on
// before its reverse covers the red interior. Leave the basal leaves planted.
const { createCanvas, loadImage } = require('@napi-rs/canvas')
const path = require('node:path')
const fs = require('node:fs')
const sharp = require('sharp')
const root = path.resolve(__dirname, '../..')
const output = path.join(root, 'current/art/snap-trap')
const smooth = t => (t = Math.min(1, Math.max(0, t)), t*t*(3-2*t))
async function render() {
  const source = await loadImage(path.join(root, 'design/snap-trap/poses.png'))
  const sheet = createCanvas(880,264), g = sheet.getContext('2d')
  for (let frame=0;frame<15;++frame) {
    const t = smooth(Math.min(frame,12)/12)
    const squeeze = frame===13 ? -3 : frame===14 ? 1.5 : 0
    const hinge = 55 + 17*smooth(t/.43)
    const angle = t*Math.PI/2
    const red = Math.max(0, Math.cos(angle) - 1.9*Math.sin(angle))
    const green = Math.max(0, Math.sin(angle) - Math.cos(angle)/1.9)
    const tile = createCanvas(1536,768), ctx = tile.getContext('2d')
    ctx.scale(1536/176,768/88)
    ctx.fillStyle='rgba(30,26,4,.32)'
    ctx.beginPath()
    ctx.ellipse(88,76,74,7-2*t,0,0,2*Math.PI)
    ctx.fill()
    // The short petioles stay on the same pixel throughout the snap.
    ctx.drawImage(source,578,937,332,67,69,72,38,7.6)
    const rearHeight = 36 + 18*smooth(t/.46) - 8*smooth((t-.6)/.4)
    if (t<1) {
      ctx.drawImage(source,0,0,1536,322,0,hinge-rearHeight,176,rearHeight+1)
      if (red>0)
        ctx.drawImage(source,0,316,1536,197,0,hinge,176,22*red)
    }
    if (green>0) {
      const h = 52*green+squeeze
      ctx.drawImage(source,0,533,1536,431,-2,hinge-h,180,h+2)
    }
    // At full closure show the approved silhouette, including the root.
    if (t===1) {
      ctx.clearRect(0,0,176,88)
      ctx.fillStyle='rgba(30,26,4,.32)'
      ctx.beginPath()
      ctx.ellipse(88,76,74,5,0,0,2*Math.PI)
      ctx.fill()
      ctx.drawImage(source,0,533,1536,471,-2,20-squeeze,180,59+squeeze)
    }
    const small=await sharp(tile.toBuffer('image/png')).resize(176,88).png().toBuffer()
    g.drawImage(await loadImage(small),frame%5*176,Math.floor(frame/5)*88)
  }
  fs.mkdirSync(output,{recursive:true})
  fs.writeFileSync(path.join(output,'jaws.png'),sheet.toBuffer('image/png'))
}
render().catch(e=>{console.error(e);process.exitCode=1})
