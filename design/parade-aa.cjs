// node design/parade-aa.cjs (requires pngjs). Source art is never overwritten.
const fs = require('node:fs')
const path = require('node:path')
const { PNG } = require('pngjs')
const root = path.resolve(__dirname, '..')

// Area filter in premultiplied alpha. Keep a small guard around subpixel edges
// for the final rotated/slope-adjusted sampling pass. Never cross a cel boundary.
function weights(input, output) {
  const scale = input / output
  return Array.from({ length: output }, (_, i) => {
    const left = i * scale, right = (i + 1) * scale
    const row = []
    for (let j = Math.floor(left); j < Math.min(input, Math.ceil(right)); ++j) {
      row.push([j, (Math.min(j + 1, right) - Math.max(j, left)) / scale])
    }
    return row
  })
}

function render(group, name, width, height, cols = 1, rows = 1) {
  const file = path.join('art', group, name + '.png')
  const src = PNG.sync.read(fs.readFileSync(path.join(root, file)))
  const sw = src.width / cols, sh = src.height / rows
  if (!Number.isInteger(sw) || !Number.isInteger(sh)) throw Error(file)
  const dst = new PNG({ width: width * cols, height: height * rows })
  const wx = weights(sw, width), wy = weights(sh, height)
  for (let cy = 0; cy < rows; ++cy) for (let cx = 0; cx < cols; ++cx) {
    const alpha = new Float64Array(width * height)
    const start = cy * height * dst.width + cx * width
    for (let y = 0; y < height; ++y) for (let x = 0; x < width; ++x) {
      let a = 0, r = 0, g = 0, b = 0
      for (const [sy, fy] of wy[y]) for (const [sx, fx] of wx[x]) {
        const i = 4 * ((cy * sh + sy) * src.width + cx * sw + sx)
        const w = fy * fx * src.data[i + 3]
        a += w
        r += w * src.data[i]
        g += w * src.data[i + 1]
        b += w * src.data[i + 2]
      }
      alpha[y * width + x] = a
      if (!a) continue
      const k = 4 * (start + y * dst.width + x)
      dst.data[k] = Math.round(r / a)
      dst.data[k + 1] = Math.round(g / a)
      dst.data[k + 2] = Math.round(b / a)
    }
    // Soften coverage alone, keeping the paint, eye details and gold lines sharp.
    for (let y = 0; y < height; ++y) for (let x = 0; x < width; ++x) {
      const i = y * width + x, a = alpha[i]
      const near = [x ? i-1 : i, x+1 < width ? i+1 : i, y ? i-width : i, y+1 < height ? i+width : i]
      const k = 4 * (start + y * dst.width + x)
      let total = 0, best = i
      for (const j of near) {
        total += alpha[j]
        if (alpha[j] > alpha[best]) best = j
      }
      if (!a && total) {
        const q = 4 * (start + Math.floor(best / width) * dst.width + best % width)
        dst.data.copy(dst.data, k, q, q + 3)
      }
      dst.data[k + 3] = Math.round(.8 * a + .05 * total)
    }
  }
  fs.writeFileSync(path.join(root, 'current', file), PNG.sync.write(dst))
}

for (const [name, w, h] of [
  ['head',174,132], ['dented',175,133], ['chin',121,74], ['ear',65,68],
  ['cloth',260,110], ['tail',145,151]
]) render('lion-dance', name, w, h)
for (const [name, w, h] of [
  ['head',265,240], ['cloth',160,180], ['hole',160,180], ['band',50,135], ['pearl',75,75]
]) render('dragon-dance', name, w, h)
for (const name of ['flight','reflect']) render('firecracker-cart', name, 64, 64, 6, 4)
