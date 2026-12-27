// Run from any folder with @napi-rs/canvas installed. Coordinates are in the source PNGs.
const {createCanvas, loadImage} = require('@napi-rs/canvas')
const fs = require('node:fs')
const path = require('node:path')
async function render() {
  const load = name => loadImage(path.join(__dirname, 'source', name + '.png'))
  const [parts, portrait] = await Promise.all([load('parts'), load('portrait')])
  const atlas = createCanvas(512, 576)
  const g = atlas.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.drawImage(parts, 120, 10, 672, 880, 4, 4, 168, 220)
  // The gold hub is at (1300,516) in the source, (307,135) in the atlas.
  g.drawImage(parts, 800, 0, 992, parts.height, 182, 6, 248, parts.height / 4)
  g.drawImage(portrait, 4, 272, 196, 294)
  fs.writeFileSync(path.join(__dirname, '../../current/art/triplaris.png'), atlas.toBuffer('image/png'))
}
render().catch(error => { console.error(error); process.exitCode = 1 })
