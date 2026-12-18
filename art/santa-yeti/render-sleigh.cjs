// Run with Node, @napi-rs/canvas and sharp. Frame timing and columns match Lawn/SantaSleigh.h.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require("sharp")
const P=__dirname+'/../../'
const A={},W=836,H=428,C=createCanvas(W,H),g=C.getContext("2d"),PI=Math.PI,{sin,cos}=Math
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>(t=clamp(t),t*t*(3-2*t)),mix=(a,b,t)=>a+(b-a)*t
async function init(){
for(let n of ['near-glove','near-lower-sleeve','near-upper-sleeve','santa-coat'])A[n]=await loadImage(P+'art/santa-yeti/parts/'+n+'.png')
A.ride=await loadImage(__dirname+'/parts/ride-reference.png');A.gift=await loadImage(P+'current/art/christmas-imp/gift-box.png')
}
function present(x,y,w,rot=0,sy=1,lid=0,tilt=0){
 g.save();g.translate(x,y);g.filter="brightness(1.3) saturate(1.36)";g.rotate(rot);g.scale(w/68,w/68*sy)
 g.drawImage(A.gift,0,22,68,24,-34,-1,68,24)
 if(lid>0){g.fillStyle='#351629';g.beginPath();g.ellipse(-1,1,30,4,0,0,PI*2);g.fill()}
 g.translate(0,-lid);g.rotate(tilt);g.drawImage(A.gift,0,0,68,23,-34,-23,68,23);g.restore()
}
function limb(img,x,y,u,v,w,top,bottom){
 let len=Math.hypot(u-x,v-y);g.save();g.translate(x,y);g.rotate(Math.atan2(v-y,u-x)-PI/2)
 g.drawImage(A[img],-w/2,-top,w,len+top+bottom);g.restore()
}
const release=1.64
async function parts(){
 for(let n of ['far-glove','far-lower-sleeve','far-upper-sleeve'])A[n]=await loadImage(P+'art/santa-yeti/parts/'+n+'.png')
 for(let n of ['santa-sleigh','santa-sleigh-foreground'])A[n]=await loadImage(P+'art/santa-yeti/sleigh/'+n+'.png')
 const c=createCanvas(536,414),h=c.getContext('2d')
 h.beginPath()
 h.moveTo(150,50);h.lineTo(315,36);h.lineTo(311,139);h.lineTo(278,139);h.lineTo(272,131);h.lineTo(269,156);h.lineTo(259,181);h.lineTo(257,190);h.lineTo(245,178);h.lineTo(233,191);h.lineTo(224,198);h.lineTo(209,197);h.lineTo(203,200);h.lineTo(188,189);h.lineTo(181,177);h.lineTo(183,165);h.lineTo(155,150);h.closePath();h.clip();h.drawImage(A.ride,0,0,536,414,0,0,536,414)
 A.head=c
}
function curve(k,t){
 let i=0;while(i<k.length-2&&k[i+1][0]<t)i++
 let a=k[i],b=k[i+1],c=k[i-1]||a,d=k[i+2]||b,dt=b[0]-a[0],z=clamp((t-a[0])/dt)
 return a.slice(1).map((v,j)=>{let l=j+1;return mix(v,b[l],smooth(z))+dt*z*(1-z)*((1-z)*(b[l]-c[l])/(b[0]-c[0])-z*(d[l]-a[l])/(d[0]-a[0]))})
}
const torso=[[0,0,0,0,0],[.54,0,0,0,0],[.7,-4,-3,3,4],[.95,13,4,9,-6],[1.16,18,7,13,-7],[1.26,17,6,11,-7],[1.43,11,3,4,-4],[1.52,6,1,-2,0],[1.60,-6,-6,-5,6],[1.67,-16,-14,-1,8],[1.76,-21,-16,5,10],[1.84,-17,-12,6,8],[2.05,2,1,-2,-3],[2.21,0,0,0,0]]
// Elbow, wrist, glove direction, parcel tilt.
const arm=[[0,270,215,214,224,1.17,0],[.56,270,215,214,224,1.17,0],[.72,286,218,244,242,.73,0],[.88,327,213,326,245,-.34,.1],[1.04,351,202,361,231,-.8,.17],[1.15,355,193,373,212,-1.03,.22],[1.24,359,183,378,191,-1.2,.27],[1.37,353,166,372,131,-1.9,.38],[1.48,332,142,353,96,-2.34,.46],[1.54,308,123,327,77,-2.57,.38],[1.595,272,110,273,69,-2.95,.05],[1.64,225,107,216,51,-3.58,-.29],[1.69,184,124,145,75,-4.04,-.6],[1.742,180,189,123,201,-4.93,0],[1.81,188,211,140,241,-5.49,0],[1.96,228,215,187,244,-5.52,0],[2.13,271,212,216,220,-5.09,0],[2.22,270,215,214,224,1.17-PI*2,0]]
function hand(t){let [ex,ey,hx,hy,r,tilt]=curve(arm,t)
 let f=smooth((t-1.28)/.24)
 return {ex,ey,hx,hy,r,tilt,px:hx+mix(-19,36*sin(tilt),f),py:hy-mix(25,36*cos(tilt),f)}}
function santa(X,Y,t,clock=t){
 g.save();g.translate(X-109,Y-171);g.scale(.5,.5)
 const [rot,tx,ty,nod]=curve(torso,t),b=sin(clock*PI*2),a=rot*PI/180,dx=tx+1.2*b,dy=ty+2.7*b
 function at(x,y){return [244+dx+(x-244)*cos(a)-(y-251)*sin(a),251+dy+(x-244)*sin(a)+(y-251)*cos(a)]}
 const [sx,sy]=at(284,175),[fx,fy]=at(190,185)
 let {ex,ey,hx,hy,r,tilt,px,py}=hand(t)
 let ease=1-smooth((t-.56)/.1)+smooth((t-2.1)/.12);ex+=b*ease;ey+=b*2*ease;hy+=b*ease
 const chair=()=>g.drawImage(A['santa-sleigh'],40,155,355,188)
 chair()
 const pick=t>1.12&&t<release,back=t<1.345
 function held(){if(pick)present(px,py,96,tilt)}
 if(back&&pick){g.save();g.beginPath();g.rect(212,0,191,160+Math.max(0,371-px)*.2);g.clip();held();g.restore()}
 limb('far-upper-sleeve',fx,fy,186,211,50,21,15)
 limb('far-lower-sleeve',186,211,138,216,43,12,5)
 g.save();g.translate(138,216);g.rotate(1.23);g.drawImage(A['far-glove'],-17,-7,36,42);g.restore()
 g.save();g.beginPath();g.rect(-30,-60,480,346);g.clip()
 g.translate(244+dx,251+dy);g.rotate(a);g.translate(-244,-251);g.drawImage(A['santa-coat'],158,134,165,169)
 g.translate(224,168);g.rotate(nod*PI/180);g.translate(-224,-168);g.drawImage(A.head,0,0);g.restore()
 g.drawImage(A['santa-sleigh-foreground'],40,155,355,188)
 limb('near-upper-sleeve',sx,sy,ex,ey,63,26,18)
 limb('near-lower-sleeve',ex,ey,hx,hy,50,13,7)
 if(!back)held()
 g.save();g.translate(hx,hy);g.rotate(r);g.drawImage(A['near-glove'],-20,-7,42,44);g.restore()
 g.restore()
}
const intervals=[0,0,320,160],action=160,off=108
function atTick(stage,tick){
 const interval=intervals[stage],age=interval?tick%interval:action
 const pose=age>=action?0:age<=off?.56+age*.01:1.64+(age-off)*.58/(action-off)
 const count=interval&&tick>=off?1+Math.floor((tick-off)/interval):0
 return {pose,count,interval}
}

;(async()=>{await init();await parts()
for(let ride of [true,false]){
 const n=ride?32:56,cols=ride?6:7,h=ride?414:438
 const canvas=createCanvas(536*cols,h*Math.ceil(n/cols)),ctx=canvas.getContext('2d')
 for(let i=0;i<n;i++){
  const tick=ride?i*2:i<16?i*4:i<48?64+(i-16)*2:128+(i-48)*4
  g.clearRect(0,0,W,H);g.save();g.scale(2,2);santa(109,ride?171:183,ride?0:atTick(3,tick).pose,ride?tick/64:tick/80);g.restore()
  ctx.drawImage(C,0,0,536,h,i%cols*536,Math.floor(i/cols)*h,536,h)
 }
 await sharp(canvas.toBuffer('image/png')).png({compressionLevel:7}).toFile(P+'current/art/santa-yeti/runtime/'+(ride?'ride.png':'throw.png'))
}})()