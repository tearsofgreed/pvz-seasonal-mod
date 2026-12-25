// Run with Node, @napi-rs/canvas and sharp. All sheets are 2x logical size.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas')
const path=require('node:path'), fs=require('node:fs'), sharp=require('sharp')
const rig=require('./rig.cjs')
const dest=process.argv[2] || path.resolve(__dirname,'../../current/art/honeydew')
async function sheet(name,size,cols,count,paint,crop=[0,0,size*2,size*2]){
  const [left,top,w,h]=crop
  const width=w*cols,height=h*Math.ceil(count/cols)
  const c=createCanvas(width,height),ctx=c.getContext('2d')
  for(let i=0;i<count;i++){
    const frame=createCanvas(size*4,size*4),g=frame.getContext('2d')
    g.scale(4,4);g.translate(size/2,size/2)
    paint(g,i)
    ctx.drawImage(frame,left*2,top*2,w*2,h*2,i%cols*w,Math.floor(i/cols)*h,w,h)
  }
  await sharp(c.toBuffer('image/png')).png({palette:true,colours:256,dither:0}).toFile(path.join(dest,name+'.png'))
}
async function main(){
  fs.mkdirSync(dest,{recursive:true})
  const vine=await loadImage(path.resolve(__dirname,'../../design/honeydew/vine.png'))
  const m=rig(vine,Path2D)
  // Trim transparent margins, retaining the same board anchor. Each page is 10.75 MiB.
  const crop=[14,12,176,160]
  function pose(g,t,idle){
    g.translate(0,34);g.scale(.066,.066);g.translate(-600,-1160)
    const s=m.frame(t,idle?'idle':'loop')
    m.model(g,s,!idle && s.a>=0 && s.a<.28?m.shot(s.a):null)
  }
  // A 2 s breath at 50 Hz. The second breath only changes the two blink windows.
  await sheet('vine',96,10,100,(g,i)=>pose(g,i/50,true),crop)
  // Attack frames 0..15 reuse every other idle pose, freeing these slots for the blinks.
  await sheet('vine-1',96,10,100,(g,i)=>{
    if(i<8) return pose(g,(114+i)/50,true)
    if(i<16) return pose(g,(130+i-8)/50,true)
    pose(g,i/25,false)
  },crop)
  await sheet('roll',36,8,32,(g,i)=>{
    g.scale(.066,.066);m.fruit(g,0,0,228,Math.PI*i/16)
  })
  await sheet('burst',112,5,15,(g,i)=>{
    g.scale(.066,.066);m.burst(g,0,0,i*.04)
  })
}
main().catch(e=>{console.error(e);process.exitCode=1})
