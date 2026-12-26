// The game uses fixed source rectangles. Downsample each part separately,
// leaving two fully transparent pixels on all sides for filtered drawing.
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const {createCanvas, loadImage} = require('@napi-rs/canvas')

async function writeAtlas(output, width, height, layout, parts) {
  const atlas = Buffer.alloc(width * height * 4)
  const occupied = new Uint8Array(width * height)
  for (const [name, [x, y, w, h]] of Object.entries(layout)) {
    if (!parts[name] || x < 2 || y < 2 || x + w + 2 > width || y + h + 2 > height)
      throw new Error('Missing or out-of-bounds part ' + name)
    for (let j = y - 2; j < y + h + 2; ++j)
      for (let i = x - 2; i < x + w + 2; ++i)
        if (occupied[j * width + i]++) throw new Error('Overlapping gutter for ' + name)
    const src = parts[name]
    const data = await sharp(src.toBuffer('image/png')).ensureAlpha()
      .resize(w, h, {fit:'fill', kernel:sharp.kernel.lanczos3}).raw().toBuffer()
    for (let row = 0; row < h; ++row)
      data.copy(atlas, 4 * ((y + row) * width + x), 4 * row * w, 4 * (row + 1) * w)
    console.log('Rect(' + [x,y,w,h].join(', ') + '), // ' + name)
  }
  fs.mkdirSync(output, {recursive:true})
  await sharp(atlas, {raw:{width, height, channels:4}}).png().toFile(path.join(output, 'atlas.png'))
}

// Match the original sprite-sheet encoder's alpha round trip for V8 seed art.
async function writeCard(output, png) {
  const card = createCanvas(176, 88)
  card.getContext('2d').drawImage(await loadImage(png), 0, 0)
  fs.writeFileSync(path.join(output, 'card.png'), card.toBuffer('image/png'))
}
module.exports = {writeAtlas, writeCard}
