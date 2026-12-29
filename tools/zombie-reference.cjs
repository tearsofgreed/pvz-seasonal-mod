// Build a private visual index from the owner's local GOTY installation.
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const [source, output] = process.argv.slice(2)
if (!source || !output) throw Error('node tools/zombie-reference.cjs <main.pak> <new directory>')
const data = fs.readFileSync(source)
const sha256 = createHash('sha256').update(data).digest('hex')
for (let i = 0; i < data.length; i++) data[i] ^= 0xf7
if (data.readUInt32LE() !== 0xbac04ac0) throw Error('无法识别 GOTY PAK')
let pos = 8
const files = []
while (data[pos++] === 0) {
  const size = data[pos++]
  const name = data.toString('ascii', pos, pos + size).replaceAll('\\', '/')
  pos += size
  files.push([name, data.readUInt32LE(pos)])
  pos += 12
}

const roles = {
  digger:'矿工', football:'橄榄球', gargantuar:'巨人', imp:'小鬼', ladder:'扶梯',
  bobsled:'雪橇队', backup:'伴舞', balloon:'气球', boss:'僵王机甲', bossdriver:'僵王',
  bungi:'蹦极', catapult:'投篮车', dancer:'舞王', disco:'舞王', jackson:'舞王',
  dolphinrider:'海豚骑士', jackbox:'玩偶匣', paper:'读报', pogo:'跳跳',
  polevaulter:'撑杆', snorkle:'潜水', yeti:'雪人', zamboni:'冰车', zambonidriver:'冰车',
  charred:'灰烬', flag:'旗手', bucket:'铁桶', cone:'路障', screendoor:'铁栅门', duckytube:'鸭子救生圈'
}
const groups = [
  ['帽饰与护具', /hardhat|helmet|hat|bucket|cone|glasses|goggle|armor/],
  ['手与握持', /hand|finger|thumb/],
  ['头与下颌', /head|jaw|mouth|eye|hair|pupil|tongue|mustache|neck|toupe/],
  ['鞋与脚', /foot|fool|toe|shoe|boot/], ['腿与裤装', /leg|pants/],
  ['手臂与衣袖', /arm|sleeve/], ['身体与服装', /body|tie|jacket|shirt/],
  ['武器与道具', /pole|pickaxe|hammer|flag|door|stick|ladder_|basketball|balloon|paper|box|shield|club/]
]
const materials = {
  '布料': /^(body|tie|flag1|flag3|innerarm_upper|outerarm_upper|outerleg_upper|innerleg_upper|digger_body|paper_body)$/,
  '金属': /^(bucket[123]|screendoor[123]|digger_pickaxe|ladder_hammer)$/,
  '皮革': /^(outerleg_foot|innerleg_foot|ladder_innerleg_foot|digger_innerleg_foot)$/,
  '木材': /^(gargantuar_telephonepole|flagpole|digger_pickaxe|ladder_hammer)$/
}
const items = []
const images = new Map()
for (const [name, size] of files) {
  const png = data.subarray(pos, pos + size)
  pos += size
  const match = /^reanim\/zombie(?:_([a-z0-9_ -]+)|(dancerhead_disco))\.png$/.exec(name.toLowerCase())
  if (!match) continue
  if (png.length !== size || png.readUInt32BE() !== 0x89504e47) throw Error(name)
  const key = match[1] || match[2]
  images.set(key, png)
  const role = match[2] ? '舞王' : roles[key.split('_')[0].replace(/\d+$/, '')] ||
    (/^flag/.test(key) ? '旗手' : /^charred/.test(key) ? '灰烬' : '普通与通用')
  const group = groups.find(([, pattern]) => pattern.test(key))?.[0] || '其他与特效'
  const tags = Object.keys(materials).filter(tag => materials[tag].test(key))
  items.push({ name, key, role, group, tags, w:png.readUInt32BE(16), h:png.readUInt32BE(20) })
}
if (pos !== data.length || !items.some(x => x.key === 'head') ||
    new Set(items.map(x => x.key)).size !== items.length) throw Error('资源不完整或重名')
fs.mkdirSync(output)
fs.mkdirSync(path.join(output, 'png'))
for (const [key, png] of images) fs.writeFileSync(path.join(output, 'png', key + '.png'), png)
const json = JSON.stringify({sha256, items}, null, 2)
fs.writeFileSync(path.join(output, 'index.json'), json)
const html = fs.readFileSync(path.join(__dirname, 'zombie-reference.html'), 'utf8')
fs.writeFileSync(path.join(output, 'index.html'), html.replace('/*INDEX*/null', json))
console.log(items.length, sha256)
