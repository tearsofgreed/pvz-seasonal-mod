// Pixel coordinates are in game units. All components pivot at their own anchor.
function Coconut(art,Path2D){
 const {sin,cos,PI,max,min,hypot,exp,sqrt}=Math,T=2*PI,period=4.8,release=1.2
 const clamp=x=>min(1,max(0,x)),ease=x=>(x=clamp(x),x*x*(3-2*x)),rise=(x,a,b)=>ease((x-a)/(b-a))
 const grad=(f,...cs)=>{cs.forEach((c,i)=>f.addColorStop(i/(cs.length-1),c));return f}
 const oval=(g,x,y,rx,ry,c,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,a,0,T);g.fill()}
 const glow=(g,x,y,rx,ry,rgb,a)=>{g.save();g.translate(x,y);g.scale(rx,ry);const f=g.createRadialGradient(0,0,.02,0,0,1);f.addColorStop(0,'rgba('+rgb+','+a+')');f.addColorStop(1,'rgba('+rgb+',0)');oval(g,0,0,1,1,f);g.restore()}
 const path=d=>new Path2D(d),paint=(g,d,c,w,col)=>{const p=path(d);g.fillStyle=c;g.fill(p);g.lineWidth=w;g.strokeStyle=col;g.stroke(p)}
 const X=52,R=16.8,ground=x=>106+max(0,x-155)*.25,water=106
 const feet=k=>k==='pool'?90:81,bob=(k,t)=>k==='pool'?.9*sin(2*T*t/period):0
 const pivot=(x,y,a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]
 const pose=(t,idle=false)=>{
   const a=idle?-1:t-release,p=T*t/period,breathe=sin(p*2),prep=rise(a,-.53,-.17),snap=rise(a,-.17,.07)
   const q=max(0,a),rebound=sin(17*q)*exp(-5.1*q)
   const bend=.023*sin(p*2-.9)-.122*prep+.221*snap-.099*rise(a,.07,.35)-.056*rebound
   const crown=.042*sin(p*2-.5)-.082*rise(a,-.43,-.08)+.23*rise(a,-.08,.14)-.148*rise(a,.14,.39)+.115*rebound
   const size=a<0?1:rise(a,.73,2.71),cy=-56+1.05*breathe
   const [cx,hy]=pivot(8.5,cy,bend)
   // Grow from the trunk fork. The load is on the tree, not the outer frond.
   const cast=rise(a,-.16,.07), swing=.034*sin(2*p-.3)+.09*prep-.19*cast
   const [hx,hy2]=pivot(5.4,5.4,bend+crown)
   const [armX,armY]=pivot(6.35*size,11.7*size,.37*bend+swing)
   const ox=hx+armX,oy=hy2+armY
   const tilt=.79+swing+.27*bend
   const load=a<0?1:1-rise(a,.008,.19)+size
   const tip=.043*sin(p*2-.9)-.124*load-.092*rebound
   return {cx,hy,bend,crown,breathe,size,ox,oy,tilt,tip,load,blink:max(sin(PI*rise(t,.29,.455)),sin(PI*rise(t,2.84,3.03)),sin(PI*rise(a,-.095,.09)))}
 }
 const start=pose(release-.000001)
 const initial=k=>({x:X+start.cx+start.ox,y:feet(k)+bob(k,release)+start.hy+start.oy})
 const vx=89,vy=4,acc=580
 function contact(k){
   const {x,y}=initial(k),d=sqrt(vy*vy+2*acc*(106-R-y)),t=(d-vy)/acc
   return {x:x+vx*t,y:106-R,t,angle:start.tilt+t*3.6}
 }
 function travel(k,t){
   const a=t-release,c=contact(k),q=a-c.t,o=initial(k)
   if(a<0)return null
   if(q<0)return {x:o.x+vx*a,y:o.y+vy*a+acc*a*a/2,angle:start.tilt+a*3.6,q}
   if(k==='pool'){
      const dx=120*q+5*(1-exp(-q*4))
      const wave=sin(q*T/.8)*1.75*rise(q,0,.5)
      const y=water-4.4-12.4*exp(-q*5.6)*cos(16*q)+wave
      return {x:c.x+dx,y,angle:c.angle+.61*(1-exp(-q*4))+.18*sin(q*T/.8),q}
   }
   const flat=(155-c.x)/vx,s=max(0,q-flat),run=min(s,.82)
   const dx=vx*q+45*run*run+90*run*(s-run),x=c.x+dx
   const hop=6.6*sin(PI*clamp(q/.29))+1.9*sin(PI*rise(q,.29,.46))
   return {x,y:ground(x)-R-hop,angle:c.angle+(dx+max(0,x-155)*.030776)/R,q}
 }
 function nut(g,x,y,rotation,scale=1){
   if(scale<.01)return
   g.save();g.translate(x,y);g.scale(scale,scale)
   g.save();g.rotate(rotation)
   g.drawImage(art,681,684,529,532,-17.25,-17.3,34.5,34.6);g.restore()
   const fill=grad(g.createLinearGradient(-6,-16,6,17),'#fff2832a','#ffefac00','#250e0040')
   oval(g,0,0,16.25,16.35,fill)
   g.restore()
 }
 function trunk(g,s){
   // One continuous trunk with a grounded base and a flexible crown.
   g.save();g.transform(cos(s.bend),.36*sin(s.bend),-sin(s.bend),cos(s.bend),0,0)
   g.scale(1+s.breathe*.007,1-s.breathe*.011)
   g.scale(.076,.076);g.translate(-326,-1221)
   g.drawImage(art,0,540,650,700,0,540,650,700)
   if(s.blink>.02){
    for(const [x,y,rx,ry] of [[377,965,20,41],[433,965,15,38]]){
     g.save();g.beginPath();g.ellipse(x,y,rx,ry,0,0,T);g.clip()
     g.fillStyle=grad(g.createLinearGradient(x-rx,y+ry,x+rx,y-ry),'#fbad2a','#f29b20','#e58818')
     g.fillRect(x-rx,y-ry,rx*2,ry*2)
     const h=ry*(1-s.blink)
     if(h>4)g.drawImage(art,x-rx,y-ry,2*rx,2*ry,x-rx,y-h,2*rx,2*h)
     else oval(g,x,y,rx,6,'#1d0a02')
     g.restore()
    }
   }
   g.restore()
 }
 const frontLeaf=path('M577 204 Q705 213 771 244 L835 277 L909 358 L921 539 H735 L650 419 L564 313Z')
 const fringe=path('M0 0H610L594 211 Q664 227 688 293 Q703 352 656 394 L602 449 L582 440 L526 532 H0Z')
 function canopy(g,s,front){
   g.save();g.translate(s.cx,s.hy);g.rotate(s.crown+s.bend)
   g.scale(.0755,.0775*(1+.015*s.breathe));g.translate(-585,-208)
   const crown=()=>g.drawImage(art,0,0,1254,539,0,0,1254,539)
   if(!front){
     g.save()
     const outer=path('M0 0H1254V539H0Z M585 214 Q700 216 772 245 L842 279 L920 355 L921 539 H620 L610 340Z')
     g.clip(outer,'evenodd');crown();g.restore()
   }else{
     g.save();g.translate(585,208);g.rotate(s.tip);g.scale(1-.24*s.load,1-.21*s.load)
     g.translate(-585,-208);g.clip(frontLeaf);crown();g.restore()
     g.clip(fringe);crown()
   }
   g.restore()
 }
 function plant(g,t,k,ball,idle=false){
   const s=pose(t,idle),y0=feet(k)+bob(k,t)
   g.save();g.translate(X,y0);trunk(g,s);canopy(g,s,false)
   const hanging=s.size>.01
   if(hanging||ball&&ball.q<0){
     const x=hanging?s.cx+s.ox:ball.x-X,y=hanging?s.hy+s.oy:ball.y-y0
     const a=hanging?s.tilt:ball.angle,zoom=hanging?s.size:1
     nut(g,x,y,a,zoom)
     g.save();g.beginPath();g.arc(x,y,16.55*zoom,0,T);g.clip()
     g.translate(s.cx,s.hy);g.rotate(s.crown+s.bend)
     glow(g,8,9,22,15,'31,16,1',.76)
     glow(g,-2,21,10,17,'37,14,0',.46)
     g.rotate(s.tip);g.scale(1-.24*s.load,1-.21*s.load)
     glow(g,11,15,12,6,'27,10,0',.66);glow(g,18.7,22.8,6,7,'30,10,0',.56)
     g.restore()
   }
   canopy(g,s,true);g.restore()
 }
 function wake(g,x,y,r,p,front){
   if(p<=0||p>=1)return
   const a=1-p
   g.save();g.lineWidth=7+14*a;g.lineCap='round'
   for(const [b,e] of (front?[[.08,1.88],[2.05,2.96]]:[[3.26,4.53],[4.77,6.23]])){
     g.beginPath();g.ellipse(x,y,r,r*.27,0,b,e);g.strokeStyle='rgba(6,133,176,'+a*.9+')';g.stroke()
     g.beginPath();g.ellipse(x,y-9,r,r*.27,0,b,e);g.strokeStyle='rgba(235,255,254,'+a+')';g.stroke()
   }
   g.restore()
 }
 function splash(g,q,front){g.save();g.translate(contact("pool").x,water);g.scale(.062,.062);splashLayer(g,q,front);g.restore()} function splashLayer(g,q,front){
   if(q<0||q>1.08)return
   const x=0,y=0
   g.save();g.beginPath();g.rect(-490,-860,2000,2000);g.clip()
   for(let j=0;j<3;j++){const p=(q-.11*j)/.84;wake(g,x,y,100+710*(1-(1-clamp(p))**2),p,front)}
   g.restore()
   if(q>.78)return
   g.save();g.translate(x,y)
   const p=clamp(q/.43),s=sin(PI*Math.pow(p,.7))
   if(p>0&&p<1){
     g.save();g.scale(.45+1.2*p,(front?.59:1)*s);g.translate(0,front?38:-10)
     const shape=front?'M-300 -151 Q-350 -230 -300 -214 Q-182 -132 -151 -88 Q-125 -226 -81 -106 Q-44 -40 6 -64 Q62 -162 99 -169 Q156 -201 127 -63 Q231 -125 288 -222 Q365 -269 300 -149 Q279 -82 232 -16 Q120 102 -156 46 Q-240 12 -300 -151Z':'M-292 1 C-286 -105 -490 -313 -370 -282 Q-235 -237 -183 -174 C-194 -270 -208 -441 -117 -378 Q-15 -252 6 -184 Q56 -302 175 -315 Q251 -332 195 -183 Q305 -259 368 -253 Q414 -226 268 -58 Q247 20 204 24Z'
     g.globalAlpha=.9*(1-ease((p-.7)/.3));paint(g,shape,grad(g.createLinearGradient(0,-290,0,30),'#f4ffff','#98edf9','#26bcea'),11,'#277da3')
     g.lineWidth=6;g.strokeStyle='#ecffff';g.stroke(path(shape))
     g.restore()
   }
   for(let i=front?1:0;i<17;i+=2){
     let a=(q-.012*(i%7))/(.38+.054*(i%6));if(a<0||a>=1)continue
     const side=i%4<2?-1:1,l=side*(108+55*sin(i*13.51)+a*(245+(i*101)%399)),h=-4*a*(1-a)*(159+(i*197)%393)+33*cos(i)
     const r=(14+i%5*4.2)*(1-a*.55)
     oval(g,l,h,r,r*1.52,'#277eaa',side*(1-2*a)*.7);oval(g,l,h-2,r*.87,r*1.36,'#9ceafd',side*(1-2*a)*.7);oval(g,l-4,h-r*.42,r*.41,r*.45,'white')
   }
   g.restore()
 }
 function floats(g,b){
   const {q,x,y}=b
   glow(g,x,water+3,23,6,'6,103,126',.45)
   g.save();g.translate(0,water);g.lineCap='round'
   for(let i=0;i<7;i++){
     const p=(q*1.25+i/7)%1,d=5+48*p
     if(d>x-contact('pool').x+5)continue
     for(const j of [-1,1]){
       g.beginPath();g.moveTo(x-d, j*(3+p*6));g.quadraticCurveTo(x-d-6,j*(4+p*7),x-d-11,j*(3+p*8))
       g.strokeStyle='rgba(237,255,255,'+(.83-p*.74)+')';g.lineWidth=1.4-p;g.stroke()
     }
   }
   g.restore()
   g.save();g.clip(path('M0 0H500V105 Q'+(x+7)+' 104 '+(x+1)+' 107 T0 105Z'))
   nut(g,x,y,b.angle);g.restore()
   g.save();g.globalAlpha=.22;g.beginPath();g.rect(x-19,106,38,20);g.clip();nut(g,x,y,b.angle);g.restore()
   const half=sqrt(max(0,R*R-(water-y)**2))
   if(half>1){
    for(const [color,w,off] of [['#077da4',2,1],['#f2ffff',1.35,0]]){
      g.beginPath();g.moveTo(x-half-3,water+off);g.bezierCurveTo(x-6,water+2.8+off,x+10,water+3+off,x+half+1,water+off-.8);g.strokeStyle=color;g.lineWidth=w;g.stroke()
    }
   }
 }

 return {plant,nut,travel,contact,splash,floats}
}
module.exports=Coconut
