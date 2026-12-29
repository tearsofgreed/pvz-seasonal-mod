'use strict';
// V5 分件与比例，单位为 220 画布的逻辑像素。动作帧从 0 计，25 fps。
// Zombie.reanim 的 anim_eat (138–177) 有两次头颌张合，前后手错时。
// anim_death (178–216) 先弯膝、回弹，再扑地。食尸鬼另做掉头轨迹。
const {createCanvas}=require('@napi-rs/canvas');
const {load}=require('./parts.cjs');
const {sin,cos,PI,hypot,sqrt,min,max,atan2}=Math;
const pts={},img={},floor=202;
const pt=(x,y)=>({x,y}),add=(a,b)=>pt(a.x+b.x,a.y+b.y);
const turn=(x,y,a)=>pt(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a));
const limit=(x,a=0,b=1)=>min(max(x,a),b);
const ease=x=>.5-.5*cos(PI*limit(x));
const mix=(a,b,s)=>a+(b-a)*s;
const tween=(a,b,s)=>pt(mix(a.x,b.x,s),mix(a.y,b.y,s));
// 从每行最外的实像素求凸包，用来计算鞋、爪尖和滚动中整颗头的着地点。
function silhouette(im){
 const w=im.width,h=im.height,c=createCanvas(w,h),g=c.getContext('2d'),p=[];
 g.drawImage(im,0,0);const a=g.getImageData(0,0,w,h).data;
 for(let y=0;y<h;y++){
  let l=0,r=w-1;
  while(l<=r&&a[(y*w+l)*4+3]<128)l++;
  while(l<=r&&a[(y*w+r)*4+3]<128)r--;
  if(l<=r)for(const b of [y/h,(y+1)/h])p.push([l/w,b],[(r+1)/w,b]);
 }
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 function hull(rows){
  const q=[];
  for(const c of rows){
   while(q.length>1){
    const a=q[q.length-2],b=q[q.length-1];
    if((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]))break;
    q.pop()
   }
   q.push(c);
  }
  return q;
 }
 return hull(p).concat(hull(p.reverse()));
}
async function init(){
 await load(img,'ghoul',['head', 'jaw', 'tongue', 'shoe', 'far-shoe', 'thigh', 'torso', 'upper-arm', 'forearm', 'shin', 'claw']);
 for(const n of Object.keys(img))pts[n]=silhouette(img[n]);
}
function support(n,ox,oy,w,h,a){
 const x=w*sin(a),y=h*cos(a);let bottom=-Infinity;
 for(const [u,v] of pts[n])bottom=max(bottom,(u-ox)*x+(v-oy)*y);
 return bottom;
}
function part(g,n,p,ox,oy,w,h,a=0){
 g.save();g.translate(p.x,p.y);g.rotate(a);g.drawImage(img[n],-ox*w,-oy*h,w,h);g.restore();
}
function link(g,n,p,q,x1,y1,x2,y2,w){
 const dx=q.x-p.x,dy=q.y-p.y,dx0=(x2-x1)*w;
 const h=sqrt(max(1,dx*dx+dy*dy-dx0*dx0))/(y2-y1);
 part(g,n,p,x1,y1,w,h,atan2(dy,dx)-atan2(h*(y2-y1),dx0));
}
function bend(p,q,a,b,side){
 const dx=q.x-p.x,dy=q.y-p.y,r=max(.001,hypot(dx,dy)),d=limit(r,Math.abs(a-b)+.05,a+b-.05);
 const u=(a*a-b*b+d*d)/(2*d),v=side*sqrt(max(0,a*a-u*u));
 return pt(p.x+(u*dx-v*dy)/r,p.y+(u*dy+v*dx)/r);
}
// 单调三次插值保留接触帧。无过冲，不把跌落或头部弹跳变成匀速转动。
function track(f,keys){
 let k=0;while(k+2<keys.length&&f>keys[k+1][0])k++;
 const a=keys[k],b=keys[k+1],d=b[0]-a[0],t=limit((f-a[0])/d);
 function slope(j,i){
  if(j<=0||j>=keys.length-1)return 0;
  const l=keys[j-1],m=keys[j],r=keys[j+1];
  const s=(m[i]-l[i])/(m[0]-l[0]),v=(r[i]-m[i])/(r[0]-m[0]);
  return s*v>0?2*s*v/(s+v):0;
 }
 return a.slice(1).map((x,j)=>{
  const i=j+1;
  return mix(x,b[i],t*t*(3-2*t))+d*t*(1-t)*((1-t)*slope(k,i)-t*slope(k+1,i));
 });
}
const lean0=-.035+.033*sin(-.5);
const feet=[114.5,138+(.5/.56-.5)*27];
function pose(x,y,lean,hx,hy){
 const chest=pt(x,min(y,floor-support('torso',.5,.47,67,62,lean)));
 const local=(u,v)=>add(chest,turn(u,v,lean));
 return {chest,lean,local,hip:pt(hx,hy),legs:[],arms:[]};
}
function foot(p,j,x,a=0,lift=0,kneeOverride=null){
 const n=j?'shoe':'far-shoe',w=j?35:29;
 const ground=floor-(j?0:2);
 const ankle=pt(x,ground-support(n,.7,.32,w,16,a)-lift);
 // 左右脚在 V5 距地差 2 像素，保持原蹬地线。
 ankle.y+=support(n,.7,.32,w,16,0)-11;
 const hip=add(p.hip,pt(j?6:-8,j?0:-2));
 const knee=kneeOverride||bend(hip,ankle,21.5,21.5,1);
 p.legs[j]={n,w,ankle,a,hip,knee};
}
function claw(p,j,wrist,a,elbowOverride=null){
 const shoulder=j?p.local(17,-16):p.local(-13,-11);
 const w=j?40:34,h=j?29:24;
 wrist.y=min(wrist.y,floor-(j?0:2)-support('claw',.86,.35,w,h,a));
 const elbow=elbowOverride||bend(shoulder,wrist,j?25:23,j?28:25,-1);
 p.arms[j]={shoulder,elbow,wrist,a,w,h};
}
function body(g,p){
 function leg(j){
  const {n,w,ankle,a,hip,knee}=p.legs[j];
  part(g,n,ankle,.70,.32,w,16,a);
  link(g,'shin',knee,ankle,.47,.14,.49,.96,j?17:16);
  link(g,'thigh',hip,knee,.66,.20,.42,.73,j?25:23);
 }
 function arm(j){
  const {shoulder,elbow,wrist,a,w,h}=p.arms[j];
  link(g,'upper-arm',shoulder,elbow,.53,.24,.36,.83,j?28:25);
  link(g,'forearm',elbow,wrist,.50,.16,.45,.84,j?16:14);
  part(g,'claw',wrist,.86,.35,w,h,a);
 }
 leg(0);leg(1);arm(0);
 part(g,'torso',p.chest,.5,.47,67,62,p.lean);
 arm(1);
}
function face(g,{neck,tilt,jaw,tongue}){
 g.save();g.translate(neck.x,neck.y);g.rotate(tilt);
 g.paint('mouth',-22,-8,21,26,jaw,g=>{
 g.beginPath();g.moveTo(-20,-3);
 const inner=turn(-20,4.5,jaw);
 if(jaw<-.105)g.lineTo(inner.x,inner.y);else g.lineTo(-20,5-20*sin(jaw));
 g.lineTo(-4,6-4*sin(jaw));g.lineTo(-3,-6);g.closePath();
 g.fillStyle='#460908';g.fill();
 });
 part(g,'head',pt(0,0),.69,.83,48.76,44.16);
 // 张开后用随下颌转动的口腔内壁盖住上头的直切边，前缘收进下排牙齿。
 if(jaw<-.105){
  const lo=add(pt(-.2,0),turn(-22.5,5.1,jaw)),rear=turn(-4.6,4.4,jaw);
  g.save();g.globalAlpha*=ease((-jaw-.105)/.15);
  g.paint('lower-mouth',-25,2,23,18,jaw,g=>{
  g.beginPath();g.moveTo(-21.8,5.2);
  g.quadraticCurveTo(-21.4,7.9,lo.x,lo.y);g.lineTo(rear.x,rear.y);
  g.lineTo(-4.45,3.8);g.quadraticCurveTo(-13,4.9,-21.8,5.2);
  g.closePath();
  const color=g.createLinearGradient(-14,4,-14,11);
  color.addColorStop(0,'#832d24');color.addColorStop(1,'#661812');g.fillStyle=color;g.fill();
  g.beginPath();g.moveTo(-22,5.15);g.quadraticCurveTo(-21.65,7.9,lo.x-.4,lo.y);
  g.lineWidth=1.35;g.strokeStyle='#28170f';g.lineCap='round';g.stroke();
  });g.restore();
 }
 g.save();g.rotate(jaw);
 part(g,'jaw',pt(-.2,0),.87,0,29.44,13.8);
 part(g,'tongue',pt(-17,4.6),.46,.17,9,15.5,tongue);
 g.restore();g.restore();
}
function bite(g,t){
 t=t-Math.floor(t);
 const u=(t*2)%1,beat=sin(t*2*PI),sweep=cos((t-.10)*2*PI);
 const gape=ease(u/.245)-ease((u-.33)/.23);
 const hit=ease((u-.23)/.33)-ease((u-.60)/.4);
 const pull=ease((u-.04)/.18)-ease((u-.23)/.22);
 const p=pose(119-9*hit+2*pull,128+5.2*hit-2*gape,-.18-.17*hit+.08*pull,130-2.4*hit,157+3*hit-1.5*gape);
 for(const j of [0,1])foot(p,j,feet[j]);
 const far=pt(75-10*hit+3*pull+2*sweep,133+9*hit+7*beat-2*pull);
 const near=pt(103-19*hit+6*pull-3*sweep,151-5*hit-6*beat+3*pull);
 claw(p,0,far,-.16+.25*beat-.16*pull);
 claw(p,1,near,-.24+.19*sweep+.16*hit);
 body(g,p);
 const tilt=-.04+.16*gape-.17*hit;
 // 第 14、39 帧的前齿在 (62,122)，两次张口幅度和爪的位置各异。
 const contact=add(pt(62,122),turn(20.7,.65,-.21));
 const neck=tween(add(p.local(-16,-19),pt(2.5*pull,-3.6*gape)),contact,hit);
 const jaw=-.075-(.38+.042*beat)*gape+.135*hit;
 face(g,{neck,tilt,jaw,tongue:-.21+.18*sin(2*PI*(u-.08))+.08*sweep});
}
const release=14.4;
function dying(f){
 const p=pose(...track(f,[
 // 帧，胸、转角、髋。先后仰，再向前迈出一步，屈膝后重心坠落。
  [0,129,128.6,lean0,134,156.6],[7,133,125,.065,135,155],[12,137,128,.15,137,157],
  [release,135,130,.082,136,158],[21,127,137,-.145,132,164],
  [30,126,132,-.17,128,159],[34,123,142,-.24,125,167],[37,115,144,-.31,123,169],
  [43,117,138,-.16,126,165],[49,119,135,-.08,129,163],
  [54,116,146,-.48,130,172],[58,110,161,-1.07,132,178],
  [61,108,175,-1.41,134,176],[65,110,165,-1.28,134,172],
  [69,109,174,-1.385,135,176],[72,109,174,-1.385,135,176]
 ]));
 for(const j of [0,1]){
  const [x,angle,lift]=track(f,j?[
   [0,feet[1],0,0],[18,feet[1],0,0],[24,139,-.24,8],[30,113,.19,6],[35,104,0,0],[46,104,0,0],
   [50,114,-.08,0],[52,132,-.21,0],[54,145,-.7,1],[57,159,-1.18,2],[61,172,-1.42,0],[66,169,-1.24,0],[71,171,-1.32,0]
  ]:[
   [0,feet[0],0,0],[28,feet[0],0,0],[35,117,-.13,2],[40,131,.14,6],[45,140,0,0],
   [52,142,-.16,0],[58,153,-.74,0],[61,159,-1.1,1],[65,161,-1.36,3],[70,159,-1.42,0]
  ]);
  foot(p,j,x,angle,lift);
  const l=p.legs[j],down=ease((f-46)/5);
  const kneel=pt(...track(f,j?[
   [46,114,172],[50,114,170],[52,116,177],[53,119,183],[55,128,189],[58,143,190],
   [61,153,190],[65,151,187],[69,153,190]
  ]:[
   [46,110,176],[50,111,178],[53,119,181],[55,126,183],[58,135,187],
   [61,142,188],[65,142,186],[69,143,188]
  ]));
  l.knee=tween(l.knee,kneel,down);
 }
 const far0=pt(129,128.6),start=(x,y)=>add(far0,turn(x,y,lean0));
 for(const j of [0,1]){
  const w=j?start(-18,16):start(-48,4);
  const [x,y,a]=track(f,j?[
   [0,w.x,w.y,-.18],[10,122,139,.05],[16,127,151,-.28],[23,110,161,-.48],
   [32,119,146,-.32],[38,117,165,-.57],[47,103,145,-.08],
   [54,99,162,-.42],[59,96,185,-.28],[62,98,191,-.12],
   [66,98,181,-.01],[70,98,193,-.05]
  ]:[
   [0,w.x,w.y,-.05],[10,87,126,-.2],[16,99,141,-.45],[23,92,153,-.6],
   [32,118,166,-.55],[36,111,161,-.65],[43,96,145,-.21],[49,90,143,.05],
   [55,97,162,-.46],[59,105,191,.12],[65,107,192,.05],[71,107,192,.05]
  ]);
  claw(p,j,pt(x,y),a);
  const arm=p.arms[j],s=ease((f-52)/9);
  arm.elbow=tween(arm.elbow,j?pt(119,174):pt(126,184),s);
 }
 return p;
}
function attached(f,p){
 const [lift,tilt,jaw,tongue]=track(f,[
  [0,1.3*sin(-.74),.05+.04*sin(-.95),-.02+.05*sin(-1.25),-.17+.11*sin(-.72)],
  [7,-1.8,.14,-.22,.02],[12,1.1,.18,-.34,-.11],[release,-1,.12,-.3,-.21]
 ]);
 return {neck:p.local(-14,-18+lift),tilt,jaw,tongue};
}
const center=pt(-9,-14);
function headSupport(tilt,jaw,tongue){
 const h=turn(center.x,center.y,tilt),a=tilt+jaw;
 return max(support('head',.69,.83,48.76,44.16,tilt),
  turn(-.2,0,tilt).y+support('jaw',.87,0,29.44,13.8,a),
  turn(-17,4.6,a).y+support('tongue',.46,.17,9,15.5,a+tongue))-h.y;
}
function spin(f){
 return track(f,[
  [release,.12,-.30,-.21],[22,-.23,-.49,.21],[33,-.79,-.21,-.43],
  [38,-1.06,-.09,-.22],[40,-1.17,.008,-.04],[45,-1.45,-.12,.23],
  [50,-1.62,-.02,-.07],[55,-1.76,-.053,-.22],[62,-1.86,-.05,-.14],[68,-1.84,-.05,-.17]
 ]);
}
function falling(f){
 const start=attached(release,dying(release));
 const c=add(start.neck,turn(center.x,center.y,start.tilt));
 const [tilt,jaw,tongue]=spin(f);
 const ground=k=>floor-headSupport(...spin(k));
 let x,y;
 if(f<38){
  const u=(f-release)/(38-release);
  x=mix(c.x,47,u);y=mix(c.y,ground(38),u)-297*u*(1-u);
 }else if(f<50){
  const u=(f-38)/12;
  x=mix(47,34,u);y=mix(ground(38),ground(50),u)-56*u*(1-u);
 }else if(f<55){
  const u=(f-50)/5;
  x=mix(34,30,u);y=mix(ground(50),ground(55),u)-10.8*u*(1-u);
 }else{
  x=30-2.4*ease((f-55)/7)+.5*ease((f-62)/6);y=ground(f);
 }
 y=min(y,floor-headSupport(tilt,jaw,tongue));
 return {neck:add(pt(x,y),turn(-center.x,-center.y,tilt)),tilt,jaw,tongue};
}
function death(g,t){
 const f=limit(t,0,.9)*80,p=dying(f);
 body(g,p);face(g,f<=release?attached(f,p):falling(f));
}
function idle(g,t){
 const tau=2*PI;
 t=t-Math.floor(t);
 const cycle=2*t* tau, heavy=cos(2*cycle), stride=sin(cycle);
 // Two weight transfers per stride. The brief wind-up precedes a low forward swipe.
 const prep=ease((t-.38)/.12)-ease((t-.50)/.08), strike=ease((t-.50)/.07)-ease((t-.59)/.16);
 const sway=1.9*stride+1.6*prep-3*strike, drop=1.6*heavy+2*strike;
 const hx=128+sway*.45,hy=155+drop, chestX=123+sway, chestY=127+drop-1.2*prep;
 const lean=-.035+.033*sin(2*cycle-.5)-.10*strike+.07*prep;
 const torso=(x,y)=>pt(chestX+x*cos(lean)-y*sin(lean),chestY+x*sin(lean)+y*cos(lean));
 // Pivots are fractions of the alpha-cropped sheets. Parts overlap into the next joint.
 function leg(near){
   const u=(2*t+(near?.5:0))%1;
   const swing=limit((u-.56)/.44,0,1);
   const rise=sin(PI*swing), travel=u<=.56?(u/.56-.5)*27:13.5-27*ease(swing);
   const hip=pt(hx+(near?6:-8),hy+(near?0:-2));
   const ankle=pt(128+(near?4:-6)+travel,191+(near?0:-2)-10*rise);
   const knee=bend(hip,ankle,21.5,21.5,1);
   const footAngle=-.35*rise*cos(PI*swing);
   part(g,near?'shoe':'far-shoe',ankle,.70,.32,near?35:29,16,footAngle);
   link(g,'shin',knee,ankle,.47,.14,.49,.96,near?17:16);
   link(g,'thigh',hip,knee,.66,.20,.42,.73,near?25:23);
 }
 function arm(near){
   const shoulder=near?torso(17,-16):torso(-13,-11);
   const wrist=near?torso(-18-3*stride+10*prep-12*strike,16+4*stride-4*prep-8*strike):torso(-48+4*stride+1*prep+7*strike,4-3*stride-4*prep+26*strike);
   const elbow=bend(shoulder,wrist,near?25:23,near?28:25,-1);
   const ang=(near?-.18:-.05)+(near?.15:-.15)*stride+.19*prep-.25*strike;
   link(g,'upper-arm',shoulder,elbow,.53,.24,.36,.83,near?28:25);
   link(g,'forearm',elbow,wrist,.50,.16,.45,.84,near?16:14);
   part(g,'claw',wrist,.86,.35,near?40:34,near?29:24,ang);
 }
 function head(){
   const neck=torso(-14-2*strike,-18+1.3*sin(2*cycle-.74));
   const tilt=.05+.04*sin(2*cycle-.95)-.18*prep+.11*strike;
   const open=-.02+.05*sin(2*cycle-1.25)-.17*prep-.11*strike;
   face(g,{neck,tilt,jaw:open,tongue:-.17+.11*sin(cycle*2-.72)});
 }
 g.save();g.translate(6,0);
 leg(false);leg(true);arm(false);
 part(g,'torso',pt(chestX,chestY),.5,.47,67,62,lean);
 arm(true);head();
 g.restore();
}
module.exports={init,idle,bite,death};
