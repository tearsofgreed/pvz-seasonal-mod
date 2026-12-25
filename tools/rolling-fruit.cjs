// Both rigs use the very same surface on the plant, in flight and on the ground.
// UVs are relative to the fruit's centre in the approved, fully assembled pose.
const {createCanvas}=require('@napi-rs/canvas')
module.exports=function fruitSurface(art,{cx,cy,rx,ry,edge,light,shadow,hidden}){
  const src=createCanvas(art.width,art.height).getContext('2d')
  src.drawImage(art,0,0)
  const pixels=src.getImageData(0,0,art.width,art.height).data
  const side=256, tile=createCanvas(side,side), ctx=tile.getContext('2d')
  const uv=ctx.createImageData(side,side)
  const sample=(x,y)=>(Math.round(cx+x*rx)+art.width*Math.round(cy+y*ry))*4
  // Extend the visible rind beneath the leaves by reflecting the opposite cap.
  // Cancel the broad light gradient in the painting before spinning the grain.
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const u=(2*i+1)/side-1,v=(2*j+1)/side-1
    if(u*u+v*v>1.025)continue
    const mix=Math.min(1,Math.max(0,(hidden(u)-v)/.12))
    const a=sample(u,v),b=sample(-u,-v),dst=4*(j*side+i)
    const base=1+.14*(u*u+v*v),tilt=.19*u+.27*v
    for(let k=0;k<3;k++){
      uv.data[dst+k]=(1-mix)*pixels[a+k]*(base+tilt)+mix*pixels[b+k]*(base-tilt)
    }
    uv.data[dst+3]=255
  }
  ctx.putImageData(uv,0,0)
  return function draw(g,x,y,r,angle,aspect,unripe=0,occlusion=0){
    g.save()
    g.translate(x,y)
    g.scale(r,r)
    // The ellipse and the grain turn together. The overhead light stays fixed.
    const rx=Math.sqrt(aspect),ry=1/rx
    g.beginPath();g.ellipse(0,0,rx,ry,angle,0,2*Math.PI)
    g.save();g.clip()
    g.save();g.rotate(angle);g.drawImage(tile,-rx,-ry,rx*2,ry*2);g.restore()
    const key=g.createLinearGradient(-.6,-.81,.6,.81)
    key.addColorStop(0,light);key.addColorStop(.41,'rgba(0,0,0,0)');key.addColorStop(1,shadow)
    g.fillStyle=key;g.fillRect(-1.2,-1.2,2.4,2.4)
    if(unripe>0){g.fillStyle='rgba(117,176,22,'+unripe*.75+')';g.fillRect(-1.2,-1.2,2.4,2.4)}
    if(occlusion>0){
      const shade=g.createLinearGradient(0,-1,0,-.4)
      shade.addColorStop(0,'rgba(55,60,0,'+occlusion*.65+')')
      shade.addColorStop(1,'rgba(49,48,0,0)')
      g.fillStyle=shade;g.fillRect(-1.2,-1.2,2.4,2.4)
    }
    g.restore()
    g.lineWidth=.058;g.strokeStyle=edge;g.stroke()
    g.restore()
  }
}
