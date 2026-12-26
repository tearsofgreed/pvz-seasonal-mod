// Export the moving blades at their largest in-game projection. Small facial
// features retain extra pixels so their outlines survive rotation and blinking.
const {createCanvas, loadImage} = require('@napi-rs/canvas')
const {writeAtlas, writeCard} = require('../trap-atlas.cjs')
const sharp = require('sharp')
const path = require('node:path')
const source = path.resolve(__dirname, '../../design/venus-flytrap')
const output = path.resolve(process.argv[2] || path.join(__dirname, '../../current/art/venus-flytrap'))
const layout = {
  back0: [2, 2, 88, 72],
  back1: [94, 2, 80, 64],
  back2: [178, 2, 66, 52],
  cheek0: [2, 78, 82, 46],
  cheek1: [88, 78, 74, 42],
  cheek2: [166, 78, 62, 34],
  eye: [92, 170, 12, 16],
  lid: [108, 170, 16, 11],
  tooth: [128, 170, 11, 18],
  mat: [2, 128, 224, 38],
  shade: [2, 170, 86, 18]
}

// Static V8 first pose, retained for cards, squashes and fallback rendering.
async function card(sheet, foliage) {
  const art = createCanvas(88 * 12, 44 * 12), g = art.getContext('2d')
  const grove = [[0,-8.65,-3.39,30.35,-.015], [1,13.42,-3.24,26.95,.027],
    [2,-28,-.5,22.2,-.037], [2,30.92,-.05,16.61,.045], [1,4.63,.95,15.5,-.024]]
  const leaves = [[212,319],[611,320],[1050,318]].map(([x,y]) => {
    const leaf = createCanvas(404, 370)
    leaf.getContext('2d').drawImage(sheet,x-202,35,404,294,0,385-y,404,294)
    return leaf
  })
  g.scale(12,12)
  g.translate(44,37)
  g.imageSmoothingQuality = 'high'
  g.save()
  g.drawImage(foliage,0,308,2172,301,-43.8,-8.6,87.6,14.1)
  g.globalCompositeOperation = 'source-atop'
  for (const [,x,y,w,angle] of grove) {
    g.save()
    g.translate(x,y-.08)
    g.rotate(angle)
    g.scale(w*.545,Math.max(1.37,w*.107))
    const shade = g.createRadialGradient(0,-.12,0,0,-.12,1)
    shade.addColorStop(0,'#281123c4')
    shade.addColorStop(.51,'#38162582')
    shade.addColorStop(1,'#40222400')
    g.fillStyle = shade
    g.fillRect(-1.1,-1.16,2.2,2.32)
    g.restore()
  }
  g.restore()
  for (const [col,x,y,w,angle] of grove) {
    g.save()
    g.translate(x,y)
    g.rotate(angle)
    g.scale(w/333,w/333)
    g.drawImage(leaves[col],-202,-350)
    g.restore()
  }
  const raw = {width:art.width,height:art.height,channels:4}
  const rgba = g.getImageData(0,0,art.width,art.height).data
  await writeCard(output, await sharp(Buffer.from(rgba),{raw}).resize(176,88).png().toBuffer())
}

async function build() {
  const parts = {}
  const sheet=await loadImage(path.join(source,'dionaea.png'))
  const foliage=await loadImage(path.join(source,'foliage.png'))
  const src=createCanvas(sheet.width,sheet.height),s=src.getContext('2d')
  s.drawImage(sheet,0,0)
  const px=s.getImageData(0,0,sheet.width,sheet.height).data
  function color(x,y){let q=(Math.round(y)*sheet.width+Math.round(x))*4;return [px[q],px[q+1],px[q+2],px[q+3]]}
  function raster(w,h,fn){
    const c=createCanvas(w,h),g=c.getContext('2d'),a=g.createImageData(w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const z=fn(x,y)
        if(z)a.data.set(z,(y*w+x)*4)
    }
    g.putImageData(a,0,0)
    return c
  }
  // Extract the back valve. Replace the occluded area near the hinge with
  // adjacent inner-leaf texture so the original foreground teeth never show.
  for(const [i,[cx,cy,dir]] of [[212,319,0],[611,320,1],[1050,318,-1]].entries()){
    const c=raster(380,288,(x,y)=>{
      x-=190; y-=282
      const u=x*dir
      const cut=dir===0 ? -112+.0015*x*x : -114-.26*u+.0004*u*u
      if(y<cut)return color(cx+x,cy+y)
      const k=Math.max(0,Math.min(1,(y-cut)/(-8-cut)))
      const center=dir* -14
      if(y>-8)return
      const tx=x+Math.pow((x-center)/152,3)*k*k*32+dir*(Math.max(0,u+60)/170)*k*40
      const v=color(cx+tx,cy+cut-1)
      if(!v[3])return
      const d=Math.min(1,k*1.55)*Math.min(1,Math.max(0,(142-Math.abs(tx-center))/28))
      const m=color(212+(x-center)*.75,182+31*k)
      let val=v.slice(0,3).map((ch,j)=>Math.round((ch*(1-d)+m[j]*d)*(1-.30*k)))
      return [...val,v[3]]
    })
    parts['back'+i] = c
  }
  // Extract the unobstructed purple face from the approved closed valve,
  // retouch its two eye sockets, retain the original shading and soft glint.
  function clearEyes(x,y){
    const eyed=x<212?176:254,dx=x-eyed
    if(Math.abs(dx)>24||y<862||y>893)return color(x,y)
    const a=color(x,861),b=color(x,894),t=(y-861)/33
    return a.map((v,j)=>Math.round(v*(1-t)+b[j]*t))
  }
  for (const dir of [0,1,-1]){
    const cv=raster(350,182,(x,y)=>{
      x-=175;y-=177
      const u=x/163
      if(Math.abs(u)>=1)return
      const z=Math.sqrt(1-u*u)
      const top= -61-87*z-dir*26*u*z-dir*29*u
      const bot= -61+61*Math.pow(z,.56)-dir*29*u*(1-z*.85)
      if(y<top||y>bot)return
      const v=(y-top)/(bot-top)
      const sx=210+u*148
      const sy=910-(1-v)*(3+109*z)
      const base=clearEyes(sx,sy)
      const edge=1-Math.min(1,(bot-y)/10,(163-Math.abs(x))/7)
      let rgb=base.slice(0,3).map((v,j)=>v*(1-edge)+[41,15,28][j]*edge)
      const green=Math.min(1,Math.max(0,(Math.abs(u)-.72-.13*v)/.18))*(1-edge)
      rgb=rgb.map((v,j)=>v*(1-green)+[176,187,46][j]*green)
      const a=y-top
      if(a<20){
        const col=a<3?[78,24,39]:a<6?[246,165,151]:[255,156-2*a,143-1.4*a]
        const k=Math.min(1,(20-a)/7)
        const lime=Math.min(1,Math.max(0,(Math.abs(u)-.73)/.24))
        rgb=rgb.map((v,j)=>v*(1-k)+(col[j]*(1-lime)+[176,184,53][j]*lime)*k)
      }
      return [...rgb,255]
    })
    parts['cheek'+(dir===-1?2:dir)] = cv
  }
  // A single central V8 eyelid, eye and curved tooth are shared by every head.
  const eye=raster(30,45,(x,y)=>{
    const c=color(168+x,267+y)
    const u=(x-14.7)/11.4,v=(y-22.5)/18.9
    if(u*u+v*v>1.02)return
    return c
  })
  parts.eye = eye
  const lid=raster(49,30,(x,y)=>{
    const [r,g,b,a]=color(152+x,862+y)
    const alpha=Math.max(0,Math.min(1,(75-r)/38))
    return [30,9,23,a*alpha]
  })
  parts.lid = lid
  const tooth=createCanvas(31,52),g=tooth.getContext('2d')
  g.beginPath();g.moveTo(3,2);g.bezierCurveTo(18,7,24,23,23,41)
  g.bezierCurveTo(22,48,14,48,13,43);g.bezierCurveTo(13,25,10,13,3,2)
  g.clip();g.drawImage(sheet,-156,-222)
  parts.tooth = tooth
  const leaves=createCanvas(2172,301)
  leaves.getContext('2d').drawImage(foliage,0,308,2172,301,0,0,2172,301)
  parts.mat = leaves
  const shadow=createCanvas(144,38),sg=shadow.getContext('2d')
  sg.translate(72,19);sg.scale(70,17)
  const v=sg.createRadialGradient(0,0,0,0,0,1)
  v.addColorStop(0,'#281123be');v.addColorStop(.5,'#38162582');v.addColorStop(1,'#40222400')
  sg.fillStyle=v;sg.fillRect(-1,-1,2,2);parts.shade = shadow
  await writeAtlas(output, 248, 192, layout, parts)
  await card(sheet, foliage)
}
build().catch(e => { console.error(e); process.exitCode = 1 })
