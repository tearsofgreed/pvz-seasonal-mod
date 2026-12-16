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
 g.save();g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;g.scale(29.8/1019,37.5/1254);g.translate(-618.5,-627);
 for(const [cx,cy,rx,ry,c1,c2] of [[589,627,36,55,'#ffde73','#ffc239'],[736.5,631,24,43,'#ffca43','#f7ae1e']]){
  g.save();g.translate(cx,cy);g.beginPath();g.ellipse(0,0,rx+3,ry+3,0,0,tau);g.clip();
  let paint=g.createLinearGradient(-rx,-ry,rx,ry);paint.addColorStop(0,c1);paint.addColorStop(1,c2);
  g.fillStyle=paint;g.fillRect(-rx-4,-ry-4,2*rx+8,2*ry+8);
  const open=1-blink;
  if(open>.21){
   g.beginPath();g.ellipse(0,1,rx*.935,ry*.96*open,0,0,tau);g.fillStyle='#140c00';g.fill();
   if(open>.58)ellipse(-rx*.13,-ry*.55*open,rx*.195,rx*.195,'white')
  }else{
   g.beginPath();g.moveTo(-rx*.8,5);g.quadraticCurveTo(0,-10,rx*.8,5);g.strokeStyle='#492309';g.lineCap='round';g.lineWidth=9;g.stroke()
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

async function main(){
 const [stem,leaves,left,face,right]=await Promise.all(['stem','leaves','left','face','right'].map(n=>loadImage(path.join(__dirname,n+'.png'))))
 petals=[left,face,right]
 fs.mkdirSync(out,{recursive:true})
 const base=createCanvas(1280,1536)
 g=base.getContext('2d');g.imageSmoothingQuality='high'
 for(let k=0;k<64;k++){
  const ph=tau*(k%32)/32,L=109-.9*c(ph*2),sway=.047*s(ph)+.016*s(2*ph+.2)+(k<32?.032:0)
  g.save();g.translate(k%8*160+80,Math.floor(k/8)*192+176);g.scale(1.38,1.38)
  g.save();g.translate(0,-15);g.rotate(sway);stamp(stem,0,0,28,L,.59,1);g.restore()
  if(k<32)flower(8.4+.564*L*s(sway),-15-.564*L*c(sway)+8*s(sway),T*k/32,0,.055*s(ph))
  g.rotate(-.016*s(ph+.3));stamp(leaves,0,0,83,36-1.1*c(ph-.5),.5,1)
  g.restore()
 }
 fs.writeFileSync(path.join(out,'base.png'),base.toBuffer('image/png'))
 const flight=createCanvas(896,192)
 g=flight.getContext('2d');g.imageSmoothingQuality='high'
 for(let k=0;k<12;k++)flower(k%8*112+56,Math.floor(k/8)*96+48,1.45+k/(12*4.5),1,0,1.64)
 fs.writeFileSync(path.join(out,'flight.png'),flight.toBuffer('image/png'))
}
main().catch(e=>{console.error(e);process.exitCode=1})
