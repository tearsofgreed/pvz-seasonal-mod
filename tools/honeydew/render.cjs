// Run with Node, @napi-rs/canvas and sharp. Crops are in 2x coordinates.
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas')
const path=require('node:path'), fs=require('node:fs'), sharp=require('sharp')
const rig=require('./rig.cjs')
const dest=process.argv[2] || path.resolve(__dirname,'../../current/art/honeydew')
async function sheet(name,size,cols,count,paint,crop=[0,0,size*2,size*2],scale=2){
  const [left,top,cw,ch]=crop,w=cw*scale/2,h=ch*scale/2
  const width=w*cols,height=h*Math.ceil(count/cols)
  const c=createCanvas(width,height),ctx=c.getContext('2d')
  for(let i=0;i<count;i++){
    const frame=createCanvas(size*4,size*4),g=frame.getContext('2d')
    g.scale(4,4);g.translate(size/2,size/2)
    paint(g,i)
    ctx.drawImage(frame,left*2,top*2,cw*2,ch*2,i%cols*w,Math.floor(i/cols)*h,w,h)
  }
  await sharp(c.toBuffer('image/png')).png({palette:true,colours:256,dither:0}).toFile(path.join(dest,name+'.png'))
}
async function main(){
  fs.mkdirSync(dest,{recursive:true})
  const vine=await loadImage(path.resolve(__dirname,'../../design/honeydew/vine.png'))
  const m=rig(vine,Path2D)
  // Keep the card and idle poses at 2x with their original anchor.
  const crop=[14,12,176,160]
  function pose(g,i,idle){
    g.translate(0,34);g.scale(.066,.066);g.translate(-600,-1160)
    const s=m.frame(i/50,idle?'idle':'loop')
    m.model(g,s,!idle && i>=50 && i<64?m.shot(s.a):null)
  }
  // A 2 s breath at 50 Hz. The second breath only changes the two blink windows.
  await sheet('vine',96,10,100,(g,i)=>pose(g,i,true),crop)
  await sheet('vine-1',96,10,16,(g,i)=>pose(g,i<8?114+i:130+i-8,true),crop)
  // Attack 0..31 reuses idle. Allow extra room for the fruit just before handoff.
  for(let page=0;page<2;page++){
    const start=32+100*page
    await sheet('vine-'+(2+page),104,10,Math.min(100,200-start),
      (g,i)=>pose(g,start+i,false),[14,20,192,160],1.5)
  }
  await sheet('roll',36,8,32,(g,i)=>{
    g.scale(.066,.066);m.fruit(g,0,0,228,Math.PI*i/16)
  })
  await sheet('burst',112,5,15,(g,i)=>{
    g.scale(.066,.066);m.burst(g,0,0,i*.04)
  })
}
main().catch(e=>{console.error(e);process.exitCode=1})
