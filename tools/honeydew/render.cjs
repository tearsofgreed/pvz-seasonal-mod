// Run with Node, @napi-rs/canvas and sharp. All sheets are 2x logical size.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas')
const path=require('node:path'), fs=require('node:fs'), sharp=require('sharp')
const rig=require('./rig.cjs')
const dest=process.argv[2] || path.resolve(__dirname,'../../current/art/honeydew')
async function sheet(name,size,cols,count,paint){
  const width=size*2*cols,height=size*2*Math.ceil(count/cols)
  const c=createCanvas(width,height),ctx=c.getContext('2d')
  for(let i=0;i<count;i++){
    const frame=createCanvas(size*4,size*4),g=frame.getContext('2d')
    g.scale(4,4);g.translate(size/2,size/2)
    paint(g,i)
    ctx.drawImage(frame,i%cols*size*2,Math.floor(i/cols)*size*2,size*2,size*2)
  }
  await sharp(c.toBuffer('image/png')).png({palette:true,colours:256,dither:0}).toFile(path.join(dest,name+'.png'))
}
async function main(){
  fs.mkdirSync(dest,{recursive:true})
  const vine=await loadImage(path.resolve(__dirname,'../../design/honeydew/vine.png'))
  const m=rig(vine,Path2D)
  // Root (600,1160) -> (48,82). The last seven falling frames include leaf contact.
  await sheet('vine',96,10,150,(g,i)=>{
    g.translate(0,34);g.scale(.066,.066);g.translate(-600,-1160)
    const s=m.frame(i<100?i/25:(i-100)*.08,i<100?'loop':'idle')
    m.model(g,s,i<100 && s.a>=0 && s.a<.28?m.shot(s.a):null)
  })
  await sheet('roll',36,8,32,(g,i)=>{
    g.scale(.066,.066);m.fruit(g,0,0,228,Math.PI*i/16)
  })
  await sheet('burst',112,5,15,(g,i)=>{
    g.scale(.066,.066);m.burst(g,0,0,i*.04)
  })
}
main().catch(e=>{console.error(e);process.exitCode=1})
