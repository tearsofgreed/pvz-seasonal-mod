'use strict';
// V6 hand-keyed posing. Units follow rig.cjs. No screen-space offsets here.
// Ground plane: y=202. Original V5 artwork is reused without recoloring.
const {createCanvas}=require('@napi-rs/canvas');
const {load}=require('./parts.cjs');
const P={},sin=Math.sin,cos=Math.cos,pi=Math.PI;
async function init(){
 await load(P,'count',['teeth', 'neck', 'shoe', 'casting-hand', 'claw', 'head', 'jaw', 'thigh', 'shin', 'collar', 'jacket', 'upper-arm', 'forearm', 'cape']);
 const neck=createCanvas(P['neck'].width,P['neck'].height),ctx=neck.getContext('2d');
 ctx.drawImage(P['neck'],0,0);ctx.globalCompositeOperation='source-atop';
 const sh=ctx.createLinearGradient(110,94,143,6);sh.addColorStop(0,'rgba(22,14,18,.8)');sh.addColorStop(1,'rgba(29,19,20,.34)');
 ctx.fillStyle=sh;ctx.fillRect(0,0,neck.width,neck.height);P['neck']=neck;
}
const blend=(a,b,k)=>a+(b-a)*k;
const clamp=t=>Math.max(0,Math.min(t,1));
function ease(a,b,t){const v=clamp((t-a)/(b-a));return v*v*(3-2*v)}
function key(t,ks){for(let i=1;i<ks.length;i++)if(t<=ks[i][0])return blend(ks[i-1][1],ks[i][1],ease(ks[i-1][0],ks[i][0],t));return ks[ks.length-1][1]}
function tip(x,y,dx,dy,r){return [x+dx*cos(r)-dy*sin(r),y+dy*cos(r)+dx*sin(r)]}
const detach=.175;
function pose(time,died,idle=false){
 const t=died?Math.min(.90,clamp(time)):(time%1+1)%1;
 const a=(died?Math.min(.32,t)*.8:t)*2*pi,w=a*2,hover=sin(w-.45),sway=sin(a-.55);
 const wind=died||idle?0:ease(.025,.198,t)*(1-ease(.2,.294,t));
 const spell=died||idle?0:ease(.202,.287,t)*(1-ease(.54,.705,t));
 const thrust=died||idle?0:ease(.217,.29,t)*(1-ease(.302,.40,t));
 const billow=died||idle?0:ease(.132,.31,t)*(1-ease(.551,.742,t));
 const call=idle?Math.pow((1-cos(a))*.5,4):died?0:spell*.85+wind*.28;
 const shock=died?ease(.015,.12,t)*(1-ease(.205,.365,t)):0;
 const fall=died?ease(.235,.57,t):0;
 const settle=died?ease(.46,.7,t):0;
 const keyD=ks=>key(t,ks);
 let x=101+6*sway+wind*9-spell*7-thrust*5,y=75+10.6*hover-6*wind+2*thrust;
 let r=-.055+.047*sin(w-.56)+.12*wind-.102*spell-.051*thrust;
 if(idle){x-=3*call;y-=4*call;r-=.04*call}
 if(died){
   x=keyD([[0,x],[.088,112],[.17,109],[.224,117],[.33,116],[.55,104],[.625,103],[.715,100]]);
   y=keyD([[0,y],[.093,66],[.154,68],[.21,62],[.29,69],[.38,88],[.49,121],[.552,155.7],[.604,147.5],[.689,155.7]]);
   r=keyD([[0,r],[.10,.20],[.155,.07],[.21,.24],[.342,-.035],[.48,-.68],[.56,-1.20],[.62,-1.07],[.70,-1.17]]);
 }
 let headR=.034*sin(w+.23)-.096*call-.065*thrust+.041*wind+.13*shock-.21*fall;
 let jaw=.02+.043*sin(2*w+.8)+.17*call+.24*shock+.155*fall;
 if(died)jaw+=ease(.15,.19,t)*(1-ease(.20,.32,t))*.11;
 return {t,x,y,r,w,wind,spell,thrust,billow,call,shock,fall,settle,headR,jaw};
}
function denture(t){
 // Pivot is kept identical to the worn upper denture right to the release.
 const p=pose(detach,true),[hx,hy]=tip(p.x,p.y,-10.7,-1.2,p.r);
 const [sx,sy]=tip(hx,hy,-22.8,-1.36,p.r+p.headR);
 const startAngle=p.r+p.headR-.008,ground=192.97;
 const arc=(a,b,from,to,h)=>{const u=clamp((t-a)/(b-a));return blend(from,to,u)-4*h*u*(1-u)};
 if(t<=.55){
   const u=clamp((t-detach)/(.55-detach));
   return [blend(sx,31,1-Math.pow(1-u,2.4)),arc(detach,.55,sy,ground,58),blend(startAngle,-2*pi,u)];
 }
 if(t<=.74)return [blend(31,24,(t-.55)/.19),arc(.55,.74,ground,ground,22),-2*pi-.62*sin(pi*(t-.55)/.19)];
 if(t<=.83)return [blend(24,21,(t-.74)/.09),arc(.74,.83,ground,ground,5),-2*pi+.27*sin(pi*(t-.74)/.09)];
 return [21,ground,-2*pi];
}
function draw(g,time,died,idle=false){
 const p=pose(time,died,idle);
 const {t,x,y,r,w,wind,spell,thrust,billow,call,shock,fall,settle,headR,jaw}=p;
 const loose=died&&t>=detach;
 let source;
 function part(n,x,y,width,height,px=.5,py=.5,r=0){
   g.save();g.translate(x,y);g.rotate(r);
   g.drawImage(P[n],-px*width,-py*height,width,height);g.restore()
 }
 function local(x,y,r,fn){g.save();g.translate(x,y);g.rotate(r);fn();g.restore()}
 function leg(near){
   const lag=w-.82-(near?0:.64);
   let thigh=near?-.32+.14*sin(lag)-.11*call:.65+.12*sin(lag)+.10*call;
   let shin=near?-.42+.17*sin(lag-.8):-.81+.17*sin(lag-.8);
   let shoe=near?-.27+.12*sin(lag-1.4):-.46+.13*sin(lag-1.65);
   if(died){
      const fold=ease(.276,.54,t),drop=ease(.46,.686,t);
      thigh=blend(thigh+shock*(near?-.32:.28),near?-1.05:-.53,fold); if(!near)thigh+=key(t,[[.4,0],[.48,-.136],[.504,-.05],[.536,-.074],[.551,0],[.575,0],[.603,-.154],[.645,-.382],[.673,-.371],[.701,-.222]]);
      shin=blend(shin+shock*(near?.24:.11),near?.41:.13,fold)+drop*(near?.32:.15);
      shoe=blend(shoe,near?-.35:-.67,fold)+drop*(near?.45:.22);
   }
   const hip=[near?14:-1,near?43:40],knee=tip(...hip,-8.4,18.9,thigh),ankle=tip(...knee,-.6,20.8,shin);
   part('shoe',...ankle,near?23:21,near?22:20,.732,.25,shoe);
   part('shin',...knee,12.7,26.7,.5,.15,shin);
   part('thigh',...hip,20.5,29,.685,.18,thigh)
 }
 function arm(near){
   let up=near?-.33+.09*sin(w-.25)-.44*wind+.28*spell+.13*thrust:.38+.10*cos(w)-.22*wind+.88*spell;
   let low=near?.095+.11*sin(w-.55)+.15*wind-.15*spell+.07*thrust:.15+.12*sin(w-.8)+.35*wind-.105*spell;
   let hand=near?low+.12*sin(w-.9)-.29*spell:.035+low*.53+.08*sin(w-1.2)-.17*wind+.18*spell;
   if(idle){
      up+=(near?.14:.30)*call;
      low+=(near?.078:.38)*call;
      hand+=(near?.078:.38*.53)*call;
   }
   if(died){
      up=blend(up+shock*(near?-.76:-.11),near?-.13:.55,fall);
      low=blend(low+shock*(near?-.61:.05),near?-.22:1.18,fall);
      hand=blend(hand+shock*(near?-.56:.04),near?-.43:1.01,fall);
   }
   const shoulder=[near?16:-11,near?13:14],elbow=tip(...shoulder,-6.1,20.8,up);
   const wrist=tip(...elbow,-21.9,4,low);
   part('upper-arm',...shoulder,16.6,28.4,.62,.17,up);
   if(near)part('claw',...wrist,25.2,21.5,.898,.49,hand);
   else{
      part('casting-hand',...wrist,27,20.5,.89,.785,hand);
      const [u,v]=tip(...wrist,-18,-8,hand),[sx,sy]=tip(x,y,u,v,r);
      source={x:sx,y:sy};
   }
   part('forearm',...elbow,30.4,16.1,.84,.375,low)
 }
 function head(){
   local(-10.7,-1.2,headR,()=>{
     g.paint('mouth',-33,-8,34,30,jaw,g=>{
     const mouth=g.createLinearGradient(-20,-1,-20,13);
     mouth.addColorStop(0,'#2c1114');mouth.addColorStop(.58,'#511a1f');mouth.addColorStop(1,'#802f2c');
     g.fillStyle=mouth;g.strokeStyle='#261815';g.lineWidth=1.25;g.beginPath();
     g.moveTo(-31.2,-6);g.lineTo(-29.8,8.1+26*sin(jaw));g.lineTo(-7,8.6);g.lineTo(-2.9,2);g.lineTo(-1.6,-5);g.closePath();g.fill();g.stroke();
     });
     part('jaw',-.5,1.1,36.8,20,.883,.257,-jaw);
     if(!loose || t===detach)part('teeth',-22.8,-1.36,22.1,14.85,.5,.38,-.008);
     part('head',0,0,60,55.2,.661,.933);
   })
 }
 local(x,y,r,()=>{
   let cr=-.13+.143*sin(w-.98)-.085*call-.235*billow;
   if(died)cr=blend(cr-.20*shock,-r+.075,fall);
   part('cape',8,6,88+9*billow+29*settle,84-8*billow-29.55*fall,.115,.078,cr);
   part('collar',1,4,94,58,.5,.566,.005);
   leg(false);leg(true);arm(false);
   part('jacket',1.6,1.5,48,64,.47,.055);
   // Clip the shaded neck once in the fixed collar coordinate system.
   g.paint("neck-fitted",-16,-17,22,27,0,g=>{
   g.beginPath();g.moveTo(-15,-16);g.lineTo(2,-16);g.lineTo(4,1);
   g.bezierCurveTo(4,3.3,-3.5,8.2,-9.1,8.4);g.lineTo(-15,0);g.closePath();g.clip();
   g.translate(-3.25,4.8);g.rotate(Math.PI-.48);
   g.drawImage(P['neck'],-16,-.64,32,16);
   });
   arm(true);head()
 });
 if(loose && t>detach){const [x,y,angle]=denture(t);part('teeth',x,y,22.1,14.85,.5,.38,angle);}
 return source
}
function idle(g,t){return draw(g,t,false,true)}
function cast(g,t){return draw(g,t,false)}
function death(g,t){return draw(g,t,true)}
module.exports={init,idle,cast,death};
