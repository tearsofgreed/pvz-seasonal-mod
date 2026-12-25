// Render the approved V3 palm and coconut as 2x game sprites.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas')
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp')
const dest=process.argv[2]||path.resolve(__dirname,'../../current/art/coconut')
async function sheet(name,w,h,cols,n,paint){
  const canvas=createCanvas(w*2*cols,h*2*Math.ceil(n/cols)),ctx=canvas.getContext('2d')
  const layer=createCanvas(w*4,h*4),g=layer.getContext('2d')
  for(let i=0;i<n;i++){
    g.clearRect(0,0,w*4,h*4)
    g.save();g.scale(4,4);g.translate(w/2,h/2);g.lineCap='round';g.lineJoin='round'
    paint(g,i);g.restore()
    const x=i%cols*w*2,y=Math.floor(i/cols)*h*2
    ctx.drawImage(layer,x,y,w*2,h*2)
    // Keep a transparent gutter between tightly packed palm poses.
    if(name.startsWith('palm')){
      ctx.clearRect(x,y,2,h*2);ctx.clearRect(x+w*2-2,y,2,h*2)
      ctx.clearRect(x,y,w*2,2);ctx.clearRect(x,y+h*2-2,w*2,2)
    }
  }
  await sharp(canvas.toBuffer('image/png')).png({palette:true,colours:256,dither:0}).toFile(path.join(dest,name+'.png'))
}
function split(g,i,m){
  const t=i/15
  for(let j=0;j<15;j++){
    const dir=j%2?1:-1,x=dir*(2+(13+j*1.8)*t),y=26*t-(24+j%5*6)*4*t*(1-t)
    g.save();g.translate(x,y);g.rotate(j*3.5+t*dir*4)
    g.globalAlpha=Math.min(1,(1-t)*3)
    if(j<4){
      const shell=new Path2D('M-10 -5Q-3 11 10 1L4 -5Z')
      g.save();g.clip(shell);m.nut(g,0,0,j*1.5,.82);g.restore()
      g.strokeStyle='#3b1b0a';g.lineWidth=1;g.stroke(shell)
      g.fillStyle='#fff4cc';g.beginPath();g.moveTo(-9,-5);g.quadraticCurveTo(-2,5,9,1);g.lineTo(4,-5);g.fill()
    }else{
      g.fillStyle=j%3?'#fff8e1':'#ba642e';g.beginPath();g.ellipse(0,0,1.6,2.6,0,0,Math.PI*2);g.fill()
    }
    g.restore()
  }
}
// A leaf tip in the sampled material would follow the shell through every angle.
// Check it in isolation, before blue water and green fronds are composited.
function checkHusk(m){
  const g=createCanvas(288,288).getContext('2d')
  g.scale(8,8)
  m.nut(g,18,18,.79)
  const pixels=g.getImageData(0,0,288,288).data
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]>180 && pixels[i+1]>pixels[i]+5)
      throw new Error('Green leaf pixels on coconut. Check the frond mask in rig.cjs.')
  }
}
async function main(){
  fs.mkdirSync(dest,{recursive:true})
  const m=require('./rig.cjs')(await loadImage(path.resolve(__dirname,'../../design/coconut/palm.png')),Path2D)
  checkHusk(m)
  // Keep each Win32 upload below 12 MiB. Only the blink differs on breath two.
  // Slots 0..119 attack, 120..239 idle, 240..259 alternate blink, 260..307 wind-up.
  function drawPose(g,i){
    g.translate(-62,-47)
    if(i>=260){
      const phase=Math.floor((i-260)/6)*.3,dt=(i-260)%6*.04
      return m.plant(g,.56+dt,'roof',null,false,{phase,dt})
    }
    const idle=i>=120,t=i>=240?(i-240+134)*.02:idle?(i-120)*.02:i*.04
    m.plant(g,t,'roof',i<34?m.travel('roof',t):null,idle)
  }
  for(let page=0;page<4;page++){
    const start=page*80
    await sheet(page?'palm-'+page:'palm',106,88,8,Math.min(80,308-start),(g,i)=>drawPose(g,start+i))
  }
  await sheet('roll',36,36,8,32,(g,i)=>m.nut(g,0,0,i*Math.PI/16))
  // First 30 frames cover water entry. Repeat the last 20 for drift.
  await sheet('float',144,88,5,50,(g,i)=>{
    const q=i/25,b=m.travel('pool',1.2+m.contact('pool').t+q)
    g.translate(-b.x,-106);m.splash(g,q,false);m.floats(g,b);m.splash(g,q,true)
  })
  await sheet('split',112,112,5,15,(g,i)=>split(g,i,m))
}
main().catch(e=>{console.error(e);process.exitCode=1})
