// Export the same 50 Hz joint transforms used in the preview. Only distinct
// painted parts occupy texture space. All matrix translations are in board pixels.
const {createCanvas}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
module.exports=async function exportRig(dest,name,pages,count,pose){
  const parts=new Map(),frames=[]
  const canvas=createCanvas(256,256),g=canvas.getContext('2d')
  g.lineCap=g.lineJoin='round'
  // A permanent 2x card / fallback is independent of the motion file.
  g.save();g.scale(2,2);g.translate(24,24);pose(g,0);g.restore()
  await sharp(canvas.toBuffer('image/png')).png().toFile(path.join(dest,name+'.png'))

  function part(ctx,page,key,cx,cy,unit,paint){
    const id=page+'/'+key
    if(!parts.has(id)){
      const hi=createCanvas(512,512),p=hi.getContext('2d')
      p.lineCap=p.lineJoin='round'
      p.translate(256,256);p.scale(4*unit,4*unit);p.translate(-cx,-cy)
      paint(p)
      const tile=createCanvas(256,256),q=tile.getContext('2d')
      q.drawImage(hi,0,0,256,256)
      const pixels=q.getImageData(0,0,256,256).data
      let x0=256,y0=256,x1=0,y1=0
      for(let y=0;y<256;y++)for(let x=0;x<256;x++){
        if(!pixels[4*(y*256+x)+3])continue
        x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1)
      }
      if(x0<2||y0<2||x1>254||y1>254||x1<=x0)throw Error('Empty or cropped part '+id)
      x0-=2;y0-=2;x1+=2;y1+=2
      parts.set(id,{tile,page,x0,y0,w:x1-x0,h:y1-y0})
    }
    const sprite=parts.get(id),m=ctx.getTransform(),scale=.5/unit
    const u=cx+(sprite.x0+sprite.w/2-128)*scale,v=cy+(sprite.y0+sprite.h/2-128)*scale
    frames.at(-1).push({sprite,matrix:[m.a*scale,m.c*scale,m.a*u+m.c*v+m.e,
                                      m.b*scale,m.d*scale,m.b*u+m.d*v+m.f]})
  }
  for(let i=0;i<count;i++){
    frames.push([])
    g.save();pose(g,i,part);g.restore()
    if(!frames[i].length||frames[i].length>8)throw Error('Unexpected part count at '+i)
  }
  // Shelf-pack each layer family, keeping a two-texel gutter on each side.
  for(let n=1;n<pages;n++){
    const group=[...parts.values()].filter(p=>p.page===n).sort((a,b)=>b.h-a.h)
    let x=0,y=0,w=0,h=0
    for(const p of group){
      if(x+p.w>512){x=0;y=h}
      p.x=x;p.y=y;x+=p.w
      h=Math.max(h,y+p.h);w=Math.max(w,x)
    }
    if(!w||h>512)throw Error('Invalid page '+n)
    const atlas=createCanvas(w,h),out=atlas.getContext('2d')
    for(const p of group)out.drawImage(p.tile,p.x0,p.y0,p.w,p.h,p.x,p.y,p.w,p.h)
    await sharp(atlas.toBuffer('image/png')).png().toFile(path.join(dest,name+'-'+n+'.png'))
    console.log(name,n,group.length,'parts',w,h)
  }
  // RIG1: little-endian frame count, then per-frame draw count and ordered
  // (page, source rectangle, affine matrix) records. Read by Lawn/RollingRig.h.
  const chunks=[Buffer.from('RIG1')]
  function word(value){const buf=Buffer.alloc(4);buf.writeUInt32LE(value);chunks.push(buf)}
  word(count)
  for(const frame of frames){
    word(frame.length)
    for(const {sprite:p,matrix} of frame){
      const data=Buffer.alloc(36)
      data.writeUInt32LE(p.page)
      ;[p.x,p.y,p.w,p.h].forEach((v,i)=>data.writeUInt16LE(v,4+i*2))
      matrix.forEach((v,i)=>data.writeFloatLE(v,12+i*4))
      chunks.push(data)
    }
  }
  fs.writeFileSync(path.join(dest,'motion.bin'),Buffer.concat(chunks))
}
