const fs=require('fs'),sharp=require('sharp'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const root=__dirname+'/',out=root+'../../current/art/santa-yeti/runtime/'
const A={},pi=Math.PI,{sin,cos}=Math
let g
const clamp=x=>Math.max(0,Math.min(1,x)),e=x=>(x=clamp(x),x*x*(3-2*x)),r=(t,a,b)=>e((t-a)/(b-a)),mix=(a,b,f)=>a+(b-a)*f
function local(x,y,theta,fn,sx=1,sy=1){g.save();g.translate(x,y);g.rotate(theta);g.scale(sx,sy);fn();g.restore()}
function img(k,...p){g.drawImage(A[k],...p)}
function oval(x,y,w,h,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,pi*2);g.fill()}
function limb(k,x,y,u,v,w,top,bot){local(x,y,Math.atan2(v-y,u-x)-pi/2,()=>img(k,-w/2,-top,w,Math.hypot(u-x,v-y)+top+bot))}
async function init(){
 for(let d of ['parts','sleigh'])for(let f of fs.readdirSync(root+d).filter(f=>f.endsWith('.png')))A[f.slice(0,-4)]=await loadImage(root+d+'/'+f)
 let h=createCanvas(536,414),ctx=h.getContext('2d');ctx.beginPath()
 for(let [x,y] of [[150,50],[315,36],[311,139],[278,139],[272,131],[269,156],[259,181],[257,190],[245,178],[233,191],[224,198],[209,197],[203,200],[188,189],[181,177],[183,165],[155,150]])ctx.lineTo(x,y)
 ctx.closePath();ctx.clip();ctx.drawImage(A['ride-reference'],0,0);A.head=h
}
function star(x,y,a,s){local(x,y,a,()=>{g.beginPath();for(let i=0;i<10;i++){let b=i*pi/5-pi/2,d=i%2?7:16;g.lineTo(d*cos(b),d*sin(b))}g.closePath();g.fillStyle='#ffdb3a';g.strokeStyle='#542d14';g.lineWidth=3;g.stroke();g.fill();g.fillStyle='#fff7ac';g.beginPath();g.moveTo(0,-12);g.lineTo(0,0);g.lineTo(-9,-3);g.lineTo(-3,-4);g.fill()},s,s)}
function starRing(t,x,y,front){let a=t*4.35,size=.81*r(t,.39,.6)*(1-r(t,3.04,3.35));if(size<=0)return
 for(let i=0;i<3;i++){let b=a+i*pi*2/3;if((sin(b)>0)!==front)continue
 for(let j=4;j>0;j--){let l=b-j*.10;oval(x+75*cos(l),y+15*sin(l),size*(5-j),size*(5-j),'#ffed81aa')}
 star(x+75*cos(b),y+15*sin(b),b*.7,size*(1+.18*sin(b))) }}
function sleigh(t,front){if(t>.77)return
 let k=front?'santa-sleigh-foreground':'santa-sleigh'
 if(t<0){img(k,-204,-188,355,188);return}
 for(let i=0;i<3;i++){
 let p=clamp(t/.73),d=[-1,-.16,1][i],x=[-204,-79,47][i],cx=x+61,cy=-72
 g.save();g.globalAlpha=1-r(t,.22,.50)
 local(cx+d*(154*p-45*p*p),Math.min(-52,cy-(i===1?130:195)*p+320*p*p),(i-1.2)*p*1.24,()=>{
 g.beginPath();g.rect(-61,-145,i===2?125:126,230);g.clip();img(k,-204-cx,-188-cy,355,188)})
 g.restore()}}
function boom(t,front){
 if(t<0||t>.85)return
 if(!front&&t<.14){let u=t/.14;local(-16,-73,.4,()=>{g.globalAlpha=1-u;for(let n=0;n<3;n++){g.beginPath();for(let i=0;i<34;i++){let b=i*pi/17,d=(i%2?96:145+sin(i*83)*60)*(.65+u*.9)*(1-.24*n);g.lineTo(d*cos(b),d*.78*sin(b))}g.closePath();g.fillStyle=['#722b19','#ff9326','#ffec8b'][n];g.fill()}})}
 for(let i=0;i<36;i++){if((i%3===0)!==front)continue;let u=clamp((t-i%4*.024)/(.52+i%5*.07));if(!u||u>=1)continue
 let a=i*2.4,v=(90+i%7*16),x=cos(a)*(30+v*u),y=-65+sin(a)*u*v*.47-100*u+132*u*u
 g.save();g.globalAlpha=(1-u)**1.35*(front?.69:.9);let rad=(21+i%4*7)*sin(pi*u)**.5
 oval(x,y,rad,rad*.9,'#78665b');oval(x,y-5,rad*.94,rad*.83,i%2?'#e5d1ae':'#fff0ca');g.restore()
 if(i%2===0){let f=t/.65;g.save();g.globalAlpha=1-r(f,.34,.52);local(cos(a)*218*f,-65-((i*73)%200+85)*f+480*f*f,13*f+a,()=>{g.fillStyle=i%4?'#803e22':'#ffb83b';g.fillRect(-9,-4,18,8)});g.restore()}
 }}

function actor(t){
 let u=t-.48,launch=r(t,.07,.46),air=sin(pi*clamp((t-.03)/.42)),hit=r(t,.37,.52)*(1-r(t,.52,.86)),rest=r(t,.48,.85)*(1-r(t,2.94,3.39)),shake=r(t,2.98,3.11)*(1-r(t,3.22,3.39)),ready=r(t,3.20,3.44),turn=r(t,3.47,3.74),run=r(t,3.65,3.84),theta=(t-3.68)*pi*2/.66
 let settle=r(t,3.58,3.76)
 let x=-18*launch-4*sin(pi*turn)+3*rest*sin(3.85*u)+turn*8
 let drift=sin(u*3.85+.15)+.18*sin(u*6.2)
 let hy=12*settle-92-22*launch-air*13+hit*10+rest*(5+1.7*cos(6.1*u))-ready*2+6*sin(pi*turn)+1.4*sin(t*7)*(1-launch)
 let lean=.012*sin(t*7)*(1-launch)+air*.062-.085*hit+rest*(-.052+.051*drift)+.019*shake*sin(23*t)+.045*ready*(1-turn)+.086*turn+.06*settle
 let nod=.035*air-.072*hit+rest*(.054*sin(3.85*u-.96)-.069+.012*sin(7*u))+.077*shake*sin(25*(t-3.02))-.088*sin(pi*turn)+.10*settle
 let sign=turn<.5?1:-1,headSign=turn<.27?1:-1
 let face=cos(pi*turn),spread=sin(pi*turn)
 function at(a,b){return [x+a*cos(lean)-b*sin(lean),hy+a*sin(lean)+b*cos(lean)]}
 const [nx,ny]=at(-21*cos(pi*r(t,3.42,3.65))+rest*3*sin(u*3.85-.8)+shake*4*sin(25*(t-3.02)),-83+rest*2*cos(3.85*u-.3))
 starRing(t,nx,ny-133,false)
 function leg(near){
 let j=near?1:-1,k=near?'near-':'far-',p=theta+(near?0:pi)
 let footX=-18*launch+j*27*face+turn*8+settle*(12+j*38)+run*(-12*sin(p)-j*6*face)
 let footY=-29-60*(1-launch)-air*(near?17:7)-settle*(near?0:15)-11*spread*(near?1:0)
 let hip=x+j*25*face,knee=(hip+footX)/2-sign*(12+hit*9+air*12+run*20),ky=(hy+footY)/2-11-air*9
 limb(k+'thigh',hip,hy+4,knee,ky,near?54:47,13,14);limb(k+'shin',knee,ky,footX,footY,near?50:45,13,10)
 local(footX,footY,air*(near?.20:-.11)+settle*(near?0:-.68),()=>img(k+'boot',-49,-8,67,38),sign,1)}
 function arm(near){let j=near?1:-1,k=near?'near-':'far-',side=j*face,fling=.27*sin(pi*clamp(t/.69)),dangle=.39*rest*sin(3.85*u-1.28+j*.26)
 let [sx,sy]=at(side*48,-66),swing=.48*run*sin(theta+(near?0:pi))
 let ex=sx+side*(8+fling*26)-dangle*18+swing*47,ey=sy+48-24*fling-24*Math.abs(swing)
 let wx=ex+side*(4+fling*31)-dangle*14+swing*44-sign*(11+26*run),wy=ey+42-fling*42-32*Math.abs(swing)
 let stand=r(t,.01,.41);ex=mix(near?11:-58,ex,stand);ey=mix(hy-41,ey,stand);wx=mix(near?-30:-106,wx,stand);wy=mix(hy-27,wy,stand)
 limb(k+'upper-sleeve',sx,sy,ex,ey,near?61:51,22,15);limb(k+'lower-sleeve',ex,ey,wx,wy,near?46:40,14,8)
 local(wx,wy,Math.atan2(wy-ey,wx-ex)-pi/2+.12*dangle,()=>img(k+'glove',-19,-8,40,43),sign,1)}
 leg(false);leg(true);arm(false)
 local(x,hy,lean,()=>img('santa-coat',-86,-117,165,169),sign*(1-.05*spread),1)
 local(nx,ny,lean+nod,()=>img('head',-224,-168),headSign,1)
 sleigh(t,true);arm(true);starRing(t,nx,ny-133,true)
}

// Times in centiseconds. The game draws its own shadow and takes over the run at 376.
async function atlas(name,w,h,cols,ground,ticks){
 const c=createCanvas(w*cols,h*Math.ceil(ticks.length/cols))
 g=c.getContext('2d')
 for(const [i,tick] of ticks.entries()){
  const x=i%cols*w,y=Math.floor(i/cols)*h,t=tick/100
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x+w/2,y+ground)
  boom(t,false);sleigh(t,false);actor(t);boom(t,true);g.restore()
 }
 await sharp(c.toBuffer("image/png")).resize(c.width/2,c.height/2,{kernel:"cubic"}).png({compressionLevel:7}).toFile(out+name+'.png')
}
;(async()=>{
 await init()
 const range=(start,end,step)=>Array.from({length:(end-start)/step},(_,i)=>start+i*step)
 await atlas('wreck-v3',660,576,6,408,range(0,84,2))
 await atlas('stun-v3',360,440,10,380,[...range(84,300,4),...range(300,376,2)])
})()
