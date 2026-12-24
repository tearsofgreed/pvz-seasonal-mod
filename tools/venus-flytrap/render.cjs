const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path')
const sharp=require('sharp')
const design=path.resolve(__dirname,'../../design/venus-flytrap')
const output=path.resolve(process.argv[2]||path.join(__dirname,'../../current/art/venus-flytrap'))
const locations=[
 [[212,319],[611,320],[1050,318]],
 [[212,658],[611,658],[1050,658]],
 [[212,921],[616,922],[1038,921]],
 [[212,1210],[611,1212],[1046,1211]]
]
const boxTop=[35,333,720,976],boxBottom=[329,668,935,1226]
async function parts(){
 const sheet=await loadImage(path.join(design,'dionaea.png')),arr=[]
 for(let i=0;i<4;i++){
  let row=[]
  for(let j=0;j<3;j++){
   const [x,y]=locations[i][j],canvas=createCanvas(404,370),c=canvas.getContext('2d')
   c.drawImage(sheet,x-202,boxTop[i],404,boxBottom[i]-boxTop[i],0,350+boxTop[i]-y,404,boxBottom[i]-boxTop[i])
   row.push(canvas)
  }
  arr.push(row)
 }
 arr.foliage=await loadImage(path.join(design,'foliage.png'))
 return arr
}
const grove=[[0,-8.65,-3.39,30.35,-.015],[1,13.42,-3.24,26.95,.027],[2,-28,-.5,22.2,-.037],[2,30.92,-.05,16.61,.045],[1,4.63,.95,15.5,-.024]]
const activeEyes=[
 [[183,290,251,289],[658,284,714,276],[954,277,1013,284]],
 [[184,629,252,628],[658,624,715,615],[945,615,1006,624]],
 null,
 [[184,1175,252,1174],[658,1174,715,1166],[950,1166,1012,1174]]
]
function blink(g,pose,col,value){
 if(!value||pose===2)return
 const [u,v]=locations[pose][col],a=activeEyes[pose][col]
 for(let h of [0,2]){
  const x=a[h]-u,y=a[h+1]-v
  g.save();g.translate(x,y);g.rotate([-.07,.349,-.326][col])
  g.beginPath();g.ellipse(0,0,12.7,19.7,0,0,Math.PI*2);g.clip()
  let light=g.createLinearGradient(0,-20,0,20);light.addColorStop(0,'#aa3c68');light.addColorStop(.6,'#872948');light.addColorStop(1,'#61213e')
  g.fillStyle=light
  g.fillRect(-14,-20,28,41*value)
  g.lineWidth=4.6;g.strokeStyle='#2e0e1e';g.lineCap='round';g.beginPath()
  let line=Math.min(0,-20+40*value)
  g.moveTo(-10,line);g.quadraticCurveTo(0,line+7,10,line);g.stroke();g.restore()
 }
}
function scene(p,conf,poses,s=12,time=0){
 const cv=createCanvas(88*s,44*s),g=cv.getContext('2d')
 g.scale(s,s);g.translate(44,37);g.imageSmoothingQuality='high'
 if(p.foliage){
  // One stationary pale ground-cover layer, completely behind the five original cels.
  g.save()
  g.drawImage(p.foliage,0,308,2172,301,-43.8,-8.6,87.6,14.1)
  g.globalCompositeOperation='source-atop'
  for(const [,x,y,w,a] of conf){
   g.save();g.translate(x,y-.08);g.rotate(a);g.scale(w*.545,Math.max(1.37,w*.107))
   let gr=g.createRadialGradient(0,-.12,0,0,-.12,1)
   gr.addColorStop(0,'#281123c4');gr.addColorStop(.51,'#38162582');gr.addColorStop(1,'#40222400')
   g.fillStyle=gr;g.fillRect(-1.1,-1.16,2.2,2.32);g.restore()
  }
  g.restore()
 }
 for(let k=0;k<conf.length;k++){
  let [col,x,y,width,tilt]=conf[k],sprite=p[poses[k]][col]
  g.save()
  const turn=time>=64?(time-64)%26:0
  const phase=time<64?Math.PI*2*time/63:0
  const sway=(Math.sin(phase+k*1.9)-Math.sin(k*1.9))*(k===0?.012:.018)
  const recoil=time>=64?[0,0,0,0,-.007,-.014,-.021,.023,.019,.011,.005,0,0,0,-.012,-.008,0,0,0,0,0,0,0,0,0,0][turn]*[1,-1,1,-1,1][k]:0
  g.translate(x,y);g.rotate(tilt+sway+recoil);g.scale(width/333,width/333)
  g.drawImage(sprite,-202,-350)
  const elapsed=Math.abs(time-[23,54,37,17,44][k])
  if(time<64&&elapsed<3)blink(g,poses[k],col,[1,.75,.24][elapsed])
  g.restore()
 }
 return cv
}

const nI=64,nB=26
const id=Array.from({length:nI},(_,i)=>{
 // A different phase for each open leaf. Return exactly to the neutral silhouette.
 const keys=[[9,16,34,41],[3,10,40,48],[13,20,26,33],[19,26,49,57],[6,12,29,36]]
 return keys.map(([a,b,c,d])=>i<a?0:i<b?1:i<c?0:i<d?3:0)
})
const atk=Array.from({length:nB},(_,i)=>[2,0,1,1,2].map((lag,k)=>{
 let f=i-lag
 return f<2?0:f<5?1:f<6?3:f<10+(k%2)?2:f<14+k%2?3:f<17?0:f<20?1:0
}))

async function render() {
  const sprites=await parts()
  fs.mkdirSync(output,{recursive:true})
  for(const [name,poses,start] of [['idle',id,0],['bite',atk,nI]]) {
    const atlas=createCanvas(8*176,Math.ceil(poses.length/8)*88)
    const g=atlas.getContext('2d')
    for(const [i,pose] of poses.entries()) {
      const cell=scene(sprites,grove,pose,12,start+i)
      const raw={width:cell.width,height:cell.height,channels:4}
      const pixels=cell.getContext('2d').getImageData(0,0,cell.width,cell.height).data
      const png=await sharp(Buffer.from(pixels),{raw})
        .resize(176,88,{kernel:sharp.kernel.lanczos3}).png().toBuffer()
      g.drawImage(await loadImage(png),i%8*176,Math.floor(i/8)*88)
    }
    fs.writeFileSync(path.join(output,name+'.png'),atlas.toBuffer('image/png'))
  }
}
render().catch(error=>{console.error(error);process.exitCode=1})
