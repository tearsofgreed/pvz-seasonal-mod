// Run with Node and @napi-rs/canvas. All positions are relative to the leaf anchor.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),path=require('path')
const out=path.join(__dirname,'../../current/art/bee-orchid')
const T=1.6,s=Math.sin,c=Math.cos,tau=2*Math.PI
let g,petals
const limit=x=>Math.max(0,Math.min(1,x)),smooth=x=>limit(x)**2*(3-2*limit(x)),ramp=(t,a,b)=>smooth((t-a)/(b-a)),
 range=(t,a,b,d)=>ramp(t,a,a+d)*(1-ramp(t,b-d,b));
function stamp(im,x,y,w,h,ax=.5,ay=.5){g.drawImage(im,x-ax*w,y-ay*h,w,h)}
function ellipse(x,y,w,h,col){g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=col;g.fill()}
function eyelids(t){
 const blink=range(t,1.44-.104,1.44+.144,.094);
 if(blink<=0)return;
 g.save();g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;g.scale(29.8/650,37.5/724);g.translate(-325,-362);
 for(const [cx,cy,rx,ry,c1,c2] of [[300,361,19,29,'#ffda5e','#ffc22c'],[385,363,15,25,'#ffcb38','#f6ab13']]){
  g.save();g.translate(cx,cy);g.beginPath();g.ellipse(0,0,rx+3,ry+3,0,0,tau);g.clip();
  let paint=g.createLinearGradient(-rx,-ry,rx,ry);paint.addColorStop(0,c1);paint.addColorStop(1,c2);
  g.fillStyle=paint;g.fillRect(-rx-4,-ry-4,2*rx+8,2*ry+8);
  const open=1-blink;
  if(open>.21){
   g.beginPath();g.ellipse(0,1,rx*.935,ry*.96*open,0,0,tau);g.fillStyle='#140c00';g.fill();
   if(open>.58)ellipse(-rx*.13,-ry*.55*open,rx*.195,rx*.195,'white')
  }else{
   g.beginPath();g.moveTo(-rx*.8,5);g.quadraticCurveTo(0,-10,rx*.8,5);g.strokeStyle='#492309';g.lineCap='round';g.lineWidth=5;g.stroke()
  }
  g.restore()
 }
 g.restore()
}
function flower(x,y,t=0,air=0,rot=0,sz=1){
 const b={core:[29.8,37.5],w:24.6,h:22.1,dx:2.3,dy:-2.3,dip:.35,amp:.50,pitch:.21},art=petals,phase=(t-1.45)*tau*4.5,cycle=t*tau*3/T;
 g.save();g.translate(x,y);g.rotate(rot);g.scale(sz,sz);
 for(const m of [-1,1]){
  const beat=phase+.08*m,flap=air*(b.amp*s(beat)+.11), angle=(1-air)*(-b.dip+.028*s(cycle-m*.27)) +flap;
  g.save();g.translate(m*b.dx,b.dy);g.rotate(-m*(angle+.018*m));g.scale(1-air*.12*s(beat)**2,1-air*b.pitch*c(beat-.31));
  stamp(art[1+m],0,0,b.w*(m>0?1:.986),b.h,m>0?0:1,.55);
  g.restore()
 }
 stamp(art[1],0,0,b.core[0],b.core[1]);if (!air) eyelids(t);g.restore()
}

// Composite at high resolution before minifying. One bilinear lookup can miss
// most of a thin contour when the source is 8–20 times larger than its cel.
// Average coverage and premultiplied colour separately to avoid dark fringes.
function renderAtlas(width,height,count,draw){
 const samples=8
 const atlas=createCanvas(width*8,height*Math.ceil(count/8))
 const dest=atlas.getContext('2d')
 const tile=createCanvas(width*samples,height*samples)
 g=tile.getContext('2d')
 const cel=dest.createImageData(width,height)
 for(let k=0;k<count;k++){
  g.clearRect(0,0,tile.width,tile.height)
  g.save()
  g.scale(samples,samples)
  draw(k)
  g.restore()
  const src=g.getImageData(0,0,tile.width,tile.height).data
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   let r=0,green=0,b=0,a=0
   for(let j=0;j<samples;j++){
    let i=((y*samples+j)*tile.width+x*samples)*4
    for(let end=i+4*samples;i<end;i+=4){
     const alpha=src[i+3]
     r+=src[i]*alpha;green+=src[i+1]*alpha;b+=src[i+2]*alpha;a+=alpha
    }
   }
   const idx=(y*width+x)*4
   cel.data[idx]=a?r/a:0
   cel.data[idx+1]=a?green/a:0
   cel.data[idx+2]=a?b/a:0
   cel.data[idx+3]=a/(samples*samples)
  }
  dest.putImageData(cel,k%8*width,Math.floor(k/8)*height)
 }
 return atlas
}

// Each ramp maps the existing shadow, midtone and highlight values to one
// flower colour. Tint the closed bud and open petals before frame sampling.
const palettes=[
 {suffix:'',stops:[[55,14,30],[159,42,71],[226,87,115],[255,155,138],[255,207,145],[255,241,202]]},
 {suffix:'-lilac',stops:[[49,19,61],[101,54,143],[153,96,201],[198,151,237],[227,196,255],[252,235,255]]},
 {suffix:'-white',stops:[[46,30,51],[126,109,143],[185,176,202],[222,218,232],[249,246,240],[255,255,253]]}
]

function tintPart(source,part,palette){
 if(part!=='bud' && !palette.suffix)return source
 const {width,height}=source
 const canvas=createCanvas(width,height),ctx=canvas.getContext('2d')
 ctx.drawImage(source,0,0)
 const image=ctx.getImageData(0,0,width,height),pixels=image.data
 // Isolate the upright petal by its dark ink boundary. The yellow head,
 // green crest and brown lip are separate regions and keep their own colours.
 const upper=new Uint8Array(width*height)
 if(part==='face'){
  const queue=[125*width+325]
  while(queue.length){
   const n=queue.pop(),i=n*4
   if(n<0 || n>=upper.length || n>=380*width || upper[n])continue
   if(pixels[i+3]<40 || pixels[i]<84 || pixels[i+2]<54)continue
   upper[n]=1
   if(n%width>0)queue.push(n-1)
   if(n%width<width-1)queue.push(n+1)
   queue.push(n-width,n+width)
  }
 }
 for(let n=0;n<width*height;n++){
  const i=n*4,r=pixels[i],green=pixels[i+1],b=pixels[i+2]
  if(!pixels[i+3] || (part==='face' && !upper[n]))continue
  const bud=part==='bud'
  if(bud && (b<=green || b<=r-18 || n>=height*width*.23))continue
  const light=.30*r+.55*green+.15*b
  const value=Math.min(4.999,Math.max(0,(light-(bud?21:27))/(bud?40:43)))
  const j=Math.floor(value),stops=palette.stops
  for(let c=0;c<3;c++)
   pixels[i+c]=stops[j][c]+(stops[j+1][c]-stops[j][c])*(value-j)
 }
 ctx.putImageData(image,0,0)
 return canvas
}

async function main(){
 const [stalk,leaves,left,face,right]=await Promise.all(['stem','leaves','left','face','right'].map(n=>loadImage(path.join(__dirname,n+'.png'))))
 fs.mkdirSync(out,{recursive:true})
 for(const palette of palettes){
  const stem=tintPart(stalk,'bud',palette)
  petals=[tintPart(left,'side',palette),tintPart(face,'face',palette),tintPart(right,'side',palette)]
  const base=renderAtlas(160,192,64,k=>{
   const ph=tau*(k%32)/32,L=109-.9*c(ph*2),sway=.047*s(ph)+.016*s(2*ph+.2)+(k<32?.032:0)
   g.translate(80,176);g.scale(1.38,1.38)
   g.save();g.translate(0,-15);g.rotate(sway);stamp(stem,0,0,28,L,.59,1);g.restore()
   if(k<32)flower(8.4+.564*L*s(sway),-15-.564*L*c(sway)+8*s(sway),T*k/32,0,.055*s(ph))
   g.rotate(-.016*s(ph+.3));stamp(leaves,0,0,83,36-1.1*c(ph-.5),.5,1)
  })
  fs.writeFileSync(path.join(out,'base'+palette.suffix+'.png'),base.toBuffer('image/png'))
  const flight=renderAtlas(112,96,12,k=>flower(56,48,1.45+k/(12*4.5),1,0,1.64))
  fs.writeFileSync(path.join(out,'flight'+palette.suffix+'.png'),flight.toBuffer('image/png'))
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
