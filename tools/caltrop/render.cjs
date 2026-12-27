// node tools/caltrop/render.cjs [output-directory] [CaltropTiles.h]
// Coordinates are from the authored rosette, at 0.101 board pixels per unit.
// All three poses share a single set of illustrated leaves, petals and nuts.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {createCanvas, loadImage} = require('@napi-rs/canvas')
const sharp = require('sharp')
const dest = path.resolve(process.argv[2] || path.join(__dirname, '../../current/art/caltrop'))
const TAU = Math.PI * 2
const ink = '#211307'
const pieces = {}
function piece(name, l, t, w, h, paint, density = .31) {
  const width = 2*Math.ceil(w*density/2), height = 2*Math.ceil(h*density/2)
  const cv = createCanvas(width*4, height*4), g = cv.getContext('2d')
  g.scale(cv.width/w, cv.height/h)
  g.translate(-l,-t)
  paint(g)
  pieces[name] = {cv, l, t, w, h, width, height, name}
}
function oval(g,x,y,w,h,colour) {
  g.fillStyle=colour
  g.beginPath()
  g.ellipse(x,y,w,h,0,0,TAU)
  g.fill()
}

async function paint() {
  const art = {}
  for (const id of ['fan','shield','bloom','nut'])
    art[id] = await loadImage(path.join(__dirname,'source',id+'.png'))
  piece('Blade',-150,-375,300,375,g=>g.drawImage(art.fan,-150,-375,300,375))
  piece('Shield',-197,-6,394,303,g=>g.drawImage(art.shield,-197,-6,394,303))
  piece('Fruit',-101,-44,202,88,g=>g.drawImage(art.nut,-101,-44,202,88),.36)
  piece('Base',-178,-76,356,152,g=>oval(g,0,0,173,71,'#254611'),.19)
  piece('Blossom',-114,-99,228,218,g=>{
    g.save()
    g.translate(0,20); g.scale(112,97)
    const shade=g.createRadialGradient(0,0,0,0,0,1)
    shade.addColorStop(0,'#152f0885');shade.addColorStop(.62,'#17310760');shade.addColorStop(1,'#132d0600')
    g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore()
    g.drawImage(art.bloom,-99,-96,198,192)
  })
  for(const d of [-1,1])piece(d<0?'LeftEye':'RightEye',-21,-28,42,56,g=>{
    const lens=g.createLinearGradient(0,-19,0,25)
    lens.addColorStop(0,'#160e06');lens.addColorStop(.57,'#281303');lens.addColorStop(1,'#77410b')
    oval(g,0,0,16.8,23.6,ink);oval(g,0,0,13.7,20.5,lens)
    oval(g,d*3,-7.5,5.6,7.7,'#fffef6')
  },.48)
  piece('Brow',-39,-6,72,42,g=>{
    g.beginPath();g.moveTo(-31,0);g.bezierCurveTo(-15,-2,5,7,21,23)
    g.quadraticCurveTo(24,29,17,25);g.bezierCurveTo(5,20,-8,9,-31,3)
    g.quadraticCurveTo(-36,1,-31,0);g.fillStyle=ink;g.fill()
  },.48)
  piece('Lid',-22,-5,44,24,g=>{
    g.beginPath();g.moveTo(-17,1);g.quadraticCurveTo(-1,13,16,0)
    g.quadraticCurveTo(0,22,-17,1);g.fillStyle=ink;g.fill()
  },.48)
  piece('Squint',-34,-10,66,28,g=>{
    g.beginPath();g.moveTo(-28,9);g.bezierCurveTo(-18,-2,4,-5,24,5)
    g.quadraticCurveTo(31,13,20,11);g.quadraticCurveTo(1,5,-28,12);g.fillStyle=ink;g.fill()
  },.48)
  piece('Smile',-39,-8,78,32,g=>{
    g.strokeStyle='#211104';g.lineCap='round';g.lineWidth=6.2
    g.beginPath();g.moveTo(-30,0);g.bezierCurveTo(-13,18,13,18,30,0);g.stroke()
  },.5)
  piece('Trail',-124,-124,248,248,g=>{
    g.rotate(-.24)
    for(let i=0;i<2;i++){
      g.rotate(Math.PI);g.save();g.rotate(i===0?-.38:.33)
      g.beginPath();g.moveTo(103,3);g.bezierCurveTo(117,-23,92,-81,30,-96)
      g.bezierCurveTo(88,-74,99,-34,103,3);g.fillStyle='rgba(82,44,24,.78)';g.fill()
      g.beginPath();g.moveTo(115,-12);g.quadraticCurveTo(114,-43,88,-69)
      g.quadraticCurveTo(104,-46,115,-12);g.fillStyle='rgba(255,246,187,.95)';g.fill();g.restore()
    }
  })
  piece('Ripple',-370,-188,740,376,g=>{
    g.lineWidth=8;g.strokeStyle='#f4ffec';g.lineCap='round'
    for (const [a,b] of [[-.5,.86],[1.04,2.36],[2.47,3.68]]) {
      g.beginPath();g.ellipse(0,0,362,181,0,a,b);g.stroke()
    }
  },.2)
}

// The static seed portrait also supplies the fallback on machines missing the atlas.
function portrait(g,x,y,k,dir) {
  const side=dir===0, angle=side?-Math.PI/2:dir<0?Math.PI:0
  const draw=(key,x,y,z=0,sx=1,sy=1)=>{
    const p=pieces[key]
    g.save();g.translate(x,y);g.rotate(z);g.scale(sx,sy)
    g.drawImage(p.cv,p.l,p.t,p.w,p.h);g.restore()
  }
  g.save();g.translate(x,y);g.scale(k*(side?1.15:1),k*(side?.84:1))
  g.rotate(angle);g.translate(0,-250)
  draw('Base',0,364)
  draw('Blade',0,361,0,1,.93)
  for(const d of [-1,1]){
    draw('Blade',d*3,338,d*1.22,.98,.93)
    draw('Fruit',d*97,408,d*.03,1,.97)
  }
  g.save();g.translate(0,208);g.scale(1,.963)
  draw('Shield',0,0)
  g.translate(0,side?172:dir<0?174:185);g.rotate(-angle)
  if (side){g.translate(-8,-13);g.scale(.93,1.12)}
  else if(dir<0)g.scale(.91,.95)
  for(const d of [-1,1]){
    g.save();g.translate(d*(side?43:52),0);g.scale(-d,1)
    draw(d<0?'LeftEye':'RightEye',side?-4*d:0,dir<0?-3:1,-.137)
    draw('Brow',0,-33);g.restore()
  }
  draw('Smile',0,37);g.restore()
  g.translate(0,193);g.scale(1,.85);g.rotate(-angle);draw('Blossom',0,0)
  g.restore()
}
function pack(rowWidth) {
  const sorted=Object.values(pieces).sort((a,b)=>b.height-a.height || b.width-a.width)
  const layout={},rows=[]
  let width=0,height=0
  for(const p of sorted){
    let row=rows.find(v=>v.x+p.width+4<=rowWidth)
    if(!row){
      row={x:0,y:height};rows.push(row);height+=p.height+4
    }
    layout[p.name]={left:row.x+2,top:row.y+2}
    row.x+=p.width+4;width=Math.max(width,row.x)
  }
  return {width,height,layout}
}
async function main() {
  await paint()
  fs.mkdirSync(dest,{recursive:true})
  const {width,height,layout}=Array.from({length:65},(_,i)=>pack(200+4*i))
    .sort((a,b)=>a.width*a.height-b.width*b.height)[0]
  const images=[],entries=Object.values(pieces)
  for(const p of entries){
    const input=await sharp(p.cv.toBuffer('image/png')).resize(p.width,p.height).png().toBuffer()
    const alpha=await sharp(input).extractChannel('alpha').raw().toBuffer()
    assert(alpha.some(a=>a>80),p.name+' is blank')
    images.push({...layout[p.name],input})
  }
  await sharp({create:{width,height,channels:4,background:'#00000000'}})
    .composite(images).png().toFile(path.join(dest,'atlas.png'))
  const card=createCanvas(344*3,256*3),g=card.getContext('2d')
  g.scale(3,3)
  portrait(g,128,128,.363,1)
  portrait(g,300,44,.113,-1)
  portrait(g,300,132,.113,0)
  g.drawImage(pieces.Fruit.cv,262,186,76,34)
  await sharp(card.toBuffer('image/png')).resize(344,256).png().toFile(path.join(dest,'card.png'))
  if(process.argv[3]){
    const header=[
      '#pragma once',
      '// Generated by tools/caltrop/render.cjs. All pivots use local rosette coordinates.',
      'namespace CaltropArt {',
      '    constexpr int SheetW = '+width+', SheetH = '+height+';',
      '    enum Part { '+entries.map(p=>p.name).join(', ')+' };',
      '    struct Tile { int x, y, w, h; float l, t, width, height; };',
      '    constexpr Tile Tiles[] = {',
      ...entries.map(p=>'        {'+[layout[p.name].left,layout[p.name].top,p.width,p.height,p.l,p.t,p.w,p.h].join(', ')+'}, // '+p.name),
      '    };','}',''
    ].join('\n')
    fs.writeFileSync(process.argv[3],header)
  }
  console.log({pieces:entries.length,width,height,rgbaBytes:(width*height+344*256)*4})
}
main().catch(e=>{console.error(e);process.exitCode=1})
