// Reusable jaws and blink masks. Geometry is measured on the V8 design plate.
const {createCanvas, loadImage, Path2D} = require('@napi-rs/canvas')
const {writeAtlas, writeCard} = require('../trap-atlas.cjs')
const sharp = require('sharp')
const path = require('node:path')
const input = path.resolve(__dirname, '../../design/snap-trap/poses.png')
const output = path.resolve(process.argv[2] || path.join(__dirname, '../../current/art/snap-trap'))
const layout = {
  rear: [2, 2, 204, 82],
  inside: [2, 156, 204, 32],
  blade: [2, 88, 206, 64],
  foot: [2, 280, 52, 14],
  shadow: [2, 192, 210, 24],
  lid1: [2, 220, 100, 26],
  lid2: [106, 220, 100, 26],
  lid3: [2, 250, 100, 26],
  lid4: [106, 250, 100, 26]
}

// Both lids share a (480,238,550,88) overlay on the original rear plate.
function eyelids(amount) {
  const sheet = createCanvas(550, 88), g = sheet.getContext('2d')
  g.translate(-480, -238)
  for (let side = 0; side < 2; ++side) {
    g.save()
    if (side) {g.translate(1510, 2.1); g.scale(-1, 1)}
    g.clip(new Path2D('M490 254 C553 239 619 273 665 284 C625 326 518 327 490 254 Z'))
    const h = amount * 63
    const color = g.createLinearGradient(0, 244, 0, 309)
    color.addColorStop(0, '#731321')
    color.addColorStop(.62, '#961c2a')
    color.addColorStop(1, '#67111c')
    g.beginPath()
    g.moveTo(481, 220)
    g.lineTo(680, 220)
    g.lineTo(670, 275 + h * .56)
    g.bezierCurveTo(588, 269 + h, 542, 239 + h, 483, 248 + h * .43)
    g.closePath()
    g.fillStyle = color
    g.fill()
    g.strokeStyle = '#300b08'
    g.lineWidth = 9
    g.stroke()
    g.restore()
  }
  return sheet
}

function shadow() {
  const c = createCanvas(840, 96), g = c.getContext('2d')
  g.translate(420, 48)
  g.scale(420, 48)
  const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  shade.addColorStop(0, 'rgba(24,18,4,1)')
  shade.addColorStop(.65, 'rgba(26,18,4,.78)')
  shade.addColorStop(1, 'rgba(28,18,3,0)')
  g.fillStyle = shade
  g.fillRect(-1, -1, 2, 2)
  return c
}

async function make() {
  const src = await loadImage(input)
  const parts = {}
  const green='M65 940 L60 543 H130 L151 827 C168 810 219 771 249 760 Q256 706 297 701 Q320 698 341 721 C363 708 411 692 439 689 Q473 639 525 671 Q569 654 602 652 C631 605 698 596 728 650 Q770 643 822 645 C855 591 916 604 946 662 Q1014 675 1063 692 C1091 661 1138 661 1155 721 Q1194 730 1230 745 Q1294 686 1338 785 Q1370 798 1393 858 L1485 882 V999 H910 L869 948 Q825 920 770 947 Q744 940 723 949 Q656 919 607 962 H57 Z'
  const base='M581 992 C605 960 652 913 723 946 Q744 938 767 945 C804 914 868 926 910 983 L910 1012 H581Z'
  const front='M40 315 H1490 V508 L950 512 L904 478 Q854 490 800 476 Q768 467 730 461 Q679 443 636 464 L598 487 L594 509 H40Z'
  const items=[
   ['rear',[60,10,1416,315],null],
   ['inside',[60,315,1416,184],front],
   ['blade',[75,592,1386,384],green],
   ['foot',[578,922,344,85],base],
  ]
  for(const [name,[x,y,w,h],outline] of items){
    const c=createCanvas(w,h),g=c.getContext('2d')
    g.save()
    g.translate(-x,-y)
    if(outline)g.clip(new Path2D(outline))
    g.drawImage(src,0,0)
    // Return to local coordinates before writing the cleaned alpha channel.
    g.restore()
    // Detect and remove the low-alpha matte outside the source paint.
    const p=g.getImageData(0,0,w,h)
    for(let i=3;i<p.data.length;i+=4)p.data[i]=Math.max(0,Math.min(255,(p.data[i]-8)*255/244))
    g.putImageData(p, 0, 0)
    parts[name] = c
  }
  parts.shadow = shadow()
  for (let i = 1; i <= 4; ++i) parts['lid' + i] = eyelids(i / 4)
  await writeAtlas(output, 216, 296, layout, parts)

  // Keep the original V8 open pose as the card and fallback.
  const tile = createCanvas(1536, 768), ctx = tile.getContext('2d')
  ctx.scale(1536 / 176, 768 / 88)
  ctx.fillStyle = 'rgba(30,26,4,.32)'
  ctx.beginPath()
  ctx.ellipse(88, 76, 74, 7, 0, 0, 2 * Math.PI)
  ctx.fill()
  ctx.drawImage(src, 578, 937, 332, 67, 69, 72, 38, 7.6)
  ctx.drawImage(src, 0, 0, 1536, 322, 0, 19, 176, 37)
  ctx.drawImage(src, 0, 316, 1536, 197, 0, 55, 176, 22)
  await writeCard(output, await sharp(tile.toBuffer('image/png')).resize(176, 88).png().toBuffer())
}
make().catch(e => { console.error(e); process.exitCode = 1 })
