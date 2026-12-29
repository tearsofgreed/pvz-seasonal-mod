const sharp=require('sharp'),fs=require('fs'),{PNG}=require('pngjs')
process.chdir(__dirname)
fs.mkdirSync('parts',{recursive:true})
const source={}, meta={}
async function crop(id,file,w,col=0,row=0,grid=2){
 const p=source[file]??=PNG.sync.read(fs.readFileSync('source/'+file+'.png'))
 let x0=p.width,x1=0,y0=p.height,y1=0
 const mid=file==='pilot'?650:p.width/2
 const xMin=col===0?0:mid,xMax=col===1||grid===1?p.width:mid
 for(let y=row*p.height/grid;y<(row+1)*p.height/grid;y++)for(let x=xMin;x<xMax;x++){
  if(p.data[4*(y*p.width+x)+3]>96){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 }
 const a=new PNG({width:x1-x0+5,height:y1-y0+5});a.data.fill(0)
 PNG.bitblt(p,a,x0,y0,x1-x0+1,y1-y0+1,2,2)
 const out=await sharp(a.data,{raw:{width:a.width,height:a.height,channels:4}}).resize({width:Math.min(a.width,w)}).png().toFile('parts/'+id+'.png')
 meta[id]={file,x0,y0,x1,y1,width:out.width,height:out.height}
}
;(async()=>{
 for(let [id,w,i] of [['sled',266,0],['skull',300,1],['pulley',132,3],['slat',113,4],['drum',147,5],['gear',104,6],['lock',135,7]]){
  await crop(id,i<4?'beam':'shutter',w,i%2,(i>>1)%2)
 }
 for(let id of ['plantshadow','steam'])await crop(id,id,172,0,0,1)
 for(let [id,w,i] of [['cab',385,0],['coat',128,2]])await crop(id,'pilot',w,i%2,i>>1)
 for(let [id,w,i] of [['inventor',212,0],['rolled',76,1],['wrist',57,2],['mitt',64,3]])await crop(id,'inventor',w,i%2,i>>1)
 for(let id of ['valve','throttle','dial','needle','sock','helmet']){
  const src='source/'+id+'.png',p=PNG.sync.read(fs.readFileSync(src))
  fs.copyFileSync(src,'parts/'+id+'.png')
  meta[id]={file:id,x0:0,y0:0,x1:p.width-1,y1:p.height-1,width:p.width,height:p.height}
 }
 for(let [id,w,i] of [['sail',82,0],['bossCap',83,1],['race',150,2],['lightSail',82,3]])await crop(id,'windmill',w,i%2,i>>1)
 fs.writeFileSync('parts.json',JSON.stringify(meta,null,2))
 console.table(meta)
})()
