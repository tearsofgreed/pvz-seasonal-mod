// 万圣节蝙蝠僵尸，V6 俯冲及坠落，沿用 V5 分件和肩肘腕指骨。各锚点使用分件局部坐标；身体基准位于 (110,104)。
'use strict';
const {createCanvas}=require('@napi-rs/canvas');
const {load}=require('./parts.cjs');
const TAU=2*Math.PI, sin=Math.sin, cos=Math.cos;
const art=Object.create(null);
const zoom=4, maxW=94*zoom,maxH=157*zoom;
function wingLayer(img,flip) {
  const orig=createCanvas(img.width,img.height),g=orig.getContext('2d');
  if(flip){g.translate(img.width,0);g.scale(-1,1)}
  g.drawImage(img,0,0);
  const buffer=createCanvas(maxW,maxH), out=buffer.getContext('2d');
  return {w:img.width,h:img.height,tex:new Uint32Array(g.getImageData(0,0,img.width,img.height).data.buffer),
    buffer,out,pixels:out.createImageData(maxW,maxH)};
}
async function init(){
  await load(art,'bat',['head', 'jaw', 'arm', 'foot', 'ear', 'body', 'far-wing', 'near-wing']);
  art.far=wingLayer(art['far-wing'],true);art.near=wingLayer(art['near-wing'],false);
}
// 分件缝之间共享同一点；将肩、肘、腕、指骨及其间的翼膜投射到纸面。
// 采用半开采样绘制相邻三角片，避免抗锯齿白缝。两翼各用一个循环复用的局部缓冲。
function tri(layer,a,b,c){
  const {w,h,tex,pixels}=layer;
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;
  if(Math.abs(det)<0.001)return;
  const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(maxW-1,Math.ceil(Math.max(a[0],b[0],c[0])));
  const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(maxH-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  const dx=b[2]-a[2],dy=b[3]-a[3],ex=c[2]-a[2],ey=c[3]-a[3],dst=new Uint32Array(pixels.data.buffer);
  for(let y=top;y<=bottom;y++){
    let u=((left+.5-a[0])*vy-(y+.5-a[1])*vx)/det,v=((y+.5-a[1])*ux-(left+.5-a[0])*uy)/det;
    for(let x=left;x<=right;x++,u+=vy/det,v-=uy/det){
      if(u<-.000001||v<-.000001||u+v>1.000001)continue;
      let tx=(a[2]+u*dx+v*ex)|0,ty=(a[3]+u*dy+v*ey)|0;
      if(tx>=0&&ty>=0&&tx<w&&ty<h)dst[y*maxW+x]=tex[ty*w+tx];
    }
  }
}
function wing(ctx,side,t,f,roll,fold,compression,sweep){
  const far=side<0,layer=far?art.far:art.near;
  const phase=f+(far?.06:0), effort=.90+.1*sin(t*2+.2);
  const s=far?.158:.173;
  const rig=far?[[0,76],[29,76],[101,65],[177,22],[276,49],[352,95],[404,160]]:
                 [[0,73],[26,73],[101,66],[179,24],[281,51],[359,108],[403,173]];
  const angles=[0,-.34+.58*effort*sin(phase+.4),-.34+.58*effort*sin(phase+.4),-.34+.84*effort*sin(phase+.06),-.29+.98*effort*sin(phase-.24),-.27+.99*effort*sin(phase-.53),-.25+.97*effort*sin(phase-.7)];
  let px=13,py=80;
  const rows=[];
  for(let i=0;i<rig.length;i++){
    const [x,y]=rig[i];
    if(i===0){px-=rig[1][0]*s*cos(angles[1]);py-=rig[1][0]*s*sin(angles[1])}
    else {
      const dx=(x-rig[i-1][0])*s,dy=(y-rig[i-1][1])*s;
      // 上扑时屈肘，手指稍后展开；近翼更舒展。
      const shorten=1-(.05+.05*cos(phase-.5))*(i>3?1:.25);
      px+=(dx*cos(angles[i])-dy*sin(angles[i]))*shorten;
      py+=dx*sin(angles[i])+dy*cos(angles[i]);
    }
    const finger=[0,0,.15,.40,.66,.79,.90][i];
    const a=(angles[i]||angles[1])*finger, lift=1-(.08+.1*cos(phase))*(i>2?1:.3);
    // 失速时手腕折起，指骨以后缘向下搭地。肩点仍绑定身体，其余用相对地面的坐标。
    const ax=[-3,0,9,17,26,32,39][i],ay=(far?[0,0,-7,-10,-3,3,10]:[0,0,-2,-5,3,17,27])[i];
    rows.push([0,y,layer.h].map(v=>{
      const u=(v-y)*s, ly=py+u*cos(a)*lift, lx=px-u*sin(a);
      const xa=13+ax-u*.05*fold, ya=80+ay+u*(far?.49:.60)-compression*(i/6);
      return [mix(lx,xa,fold)*zoom,mix(ly,ya,fold)*zoom,x,v];
    }));
  }
  ctx.save();ctx.translate(far?-11:13,far?-7:-5);ctx.rotate(-roll*fold+(far?1.02:.13)*sweep);ctx.scale(side,1);
  ctx.wing(far,rows.flat().map(([x,y])=>[x/zoom-13,y/zoom-80]),()=>{
    layer.pixels.data.fill(0);
    for(let k=0;k<rows.length-1;k++)for(let j=0;j<2;j++){
      const [a,b]=[rows[k][j],rows[k][j+1]],[c,d]=[rows[k+1][j],rows[k+1][j+1]];
      tri(layer,a,c,d);tri(layer,a,d,b);
    }
    layer.out.putImageData(layer.pixels,0,0);
    return layer.buffer;
  });
  ctx.restore();
}

// 时间以 25 fps 的帧位置表示。V5 的振翅频率和两侧先后差在俯冲前后保留。
const mix=(a,b,k)=>a+(b-a)*k;
const unit=u=>Math.min(1,Math.max(0,u));
function ramp(a,b,t){const s=unit((t-a)/(b-a));return s*s*(3-2*s)}
function pulse(a,b,c,t){return ramp(a,b,t)-ramp(b,c,t)}
function part(g,n,x,y,w,h,u,v,a=0,flip=false){
  g.save();g.translate(x,y);g.rotate(a);if(flip)g.scale(-1,1);
  g.drawImage(art[n],-u*w,-v*h,w,h);g.restore();
}
function base(p,f){
  return {p,f,x:110+2.2*sin(p),y:104+3.3*sin(p*2+.15)-2.5*cos(f-.4),r:-.045+.024*sin(p*2+.35)+.018*sin(f-.18),
    hx:-6.3+.8*sin(p),hy:-20+.9*sin(f-.75),hr:.016+.033*sin(2*p-.31)+.016*sin(f-.85),
    jaw:-.085-.07*sin(f-.33)-.043*sin(3*p),fold:0,tuck:0,flick:0,drop:0,impact:0,flail:0};
}
function body(g,b) {
  const {x,y,r,f,p,fold,impact,tuck,flail,drop}=b;
  g.save();g.translate(x,y);g.rotate(r);
  wing(g,-1,p,f,r,fold,impact,tuck);wing(g,1,p,f,r,fold,impact,tuck);
  const pendulum=.12*sin(f-.65)+.16*sin(2*p-.35);
  part(g,'foot',-7,16,12.2,16.5,.56,.13,.12+pendulum-.73*tuck-.65*drop+.45*flail);
  part(g,'foot',7.4,17,13.5,18.5,.56,.13,-.18+.14*sin(f-1.0)+.16*sin(2*p-.76)-.43*tuck-.24*drop-.54*flail);
  part(g,'arm',-15.3,1.3,19,24,.78,.14,.045+.075*sin(f-.32)+.045*sin(p)-.48*tuck-1.45*drop+.63*flail);
  part(g,'body',0,1.5,43,49,.50,.50,.02*sin(p*2-.2));
  part(g,'arm',15.5,-3,20,26,.79,.16,-.29+.155*sin(f-.75)+.13*sin(2*p)+.60*tuck-.2*drop-.84*flail);
  g.restore();
}
function head(g,f,jaw,flick){
  part(g,'ear',-12,-12,21,28,.14,.93,-.13+.055*sin(f-.91)+flick,true);
  part(g,'ear',14.5,-12,24,33,.15,.93,.06+.08*sin(f-.93)-flick);
  const opening=unit((-.15-jaw)/.44);
  g.paint('mouth',-21,12,30,24,jaw,g=>{
  g.fillStyle='#42181e';g.beginPath();const seal=(1-ramp(-.057,.075,jaw))*(1-ramp(.12,.62,opening));g.ellipse(-7.1,17+1.4*seal,9+2*seal,2+2.7*seal,0,0,TAU);g.fill();
  if(opening>0){
    // 口腔接片绕下颌铰链展开，只补两排牙之间的暗形。
    g.beginPath();g.moveTo(-16.6,16.8);g.lineTo(4.1,15.5);g.lineTo(5.7,19);
    for(const [x,y] of [[-9,4],[-21,4],[-25,2]]){
      g.lineTo(8+x*cos(jaw)-y*sin(jaw),15.1+x*sin(jaw)+y*cos(jaw));
    }
    g.quadraticCurveTo(-14,21,-16.6,16.8);g.closePath();g.fill();g.strokeStyle="#251719";g.lineWidth=1.05*opening;g.stroke();
  }
  });
  part(g,'jaw',8,15.1,30,14.5,.92,.23,jaw);
  part(g,'head',0,-4,49.5,48,.5,.5);
  g.save();g.translate(8,15.1);g.rotate(jaw);
  // The lip in front of the fangs is its own fixed, masked layer.
  g.paint("lip",-28,1.4,25.5,10,0,g=>g.drawImage(art["jaw"],-27.6,-3.335,30,14.5));
  g.restore();
}
function attached(g,b){
  g.save();g.translate(b.x,b.y);g.rotate(b.r);g.translate(b.hx,b.hy);g.rotate(b.hr);
  head(g,b.f,b.jaw,b.flick);g.restore();
}
function bitePose(t){
  const k=t*50,p=t*TAU,f=4*p+.12*sin(2*p)-.36*pulse(9,16,23,k);
  const b=base(p,f);
  const dive=ramp(7,21,k)-ramp(31,46,k),prep=pulse(0,6,14,k),scoop=pulse(14,19,24,k)+.82*pulse(23,27,31,k);
  const latch=ramp(16,21,k)-ramp(30,35,k),bite1=pulse(18,21,25,k),bite2=pulse(26,29,33,k),open=pulse(9,17,21,k)+.91*pulse(21,25,29,k);
  b.r+=.11*prep-.33*dive+.15*scoop;
  b.tuck=dive;b.flick=-.13*dive+.09*scoop;
  b.hx-=11*dive+2*(bite1+bite2);b.hy+=4*dive;
  b.hr+=.15*dive+.13*scoop-.12*(bite1+bite2);
  b.jaw=mix(b.jaw,.09,ramp(10,18,k)-ramp(30,35,k))-.68*open;
  b.x+=6*prep-27*dive+2*scoop;b.y+=-9*prep+44*dive-5*scoop-4*pulse(38,44,50,k);
  // 牙尖的接触点。两次咬合时上颚都回到 (55,158)。回抽时给目标留出间隙。
  const a=b.r+b.hr,ox=b.hx*cos(b.r)-b.hy*sin(b.r)-10.6*cos(a)-16.1*sin(a),
    oy=b.hy*cos(b.r)+b.hx*sin(b.r)-10.6*sin(a)+16.1*cos(a);
  b.x=mix(b.x,55-ox+4*open,latch);b.y=mix(b.y,158-oy-6*open,latch);
  return b;
}
function bite(g,t){const b=bitePose(t-Math.floor(t));body(g,b);attached(g,b)}
const detach=.18,land=.525;
function fallPose(t){
  const s=Math.min(.9,Math.max(0,t)),p=TAU*0.8*Math.min(s,.35),f=7*p+.12*sin(2*p);
  const b=base(p,f),shock=pulse(.036,.132,.24,s),launch=ramp(.08,.25,s),free=ramp(.18,.42,s);
  b.x+=5.7*shock+10*launch+31*ramp(.166,.48,s)+7*pulse(.18,.335,.49,s);
  b.y-=10*shock+6*launch;b.r+=.27*shock+.1*launch;
  b.hx-=2.8*shock;b.hy-=2.6*shock;b.hr-=.22*shock;b.jaw-=.23*shock;
  b.flail=(.57*sin((s-.11)*54)+.3)*pulse(.08,.227,.55,s);
  b.flick=-.16*shock;
  b.fold=ramp(.24,.48,s);b.drop=ramp(.29,.54,s);
  b.r=mix(b.r,-.96,free)-.18*pulse(.41,.51,.585,s)+.055*pulse(.59,.645,.705,s);
  if(s>.24){
    const u=unit((s-.24)/.26);
    b.y=mix(b.y,177.5,u*u)+.5*pulse(.46,.50,.535,s)-10*pulse(.50,.556,.62,s)-2.5*pulse(.62,.652,.698,s);
  }
  b.impact=2.7*pulse(.47,.505,.56,s)+.86*pulse(.60,.62,.66,s);
  return b;
}
function lostHead(t){
  const h=fallPose(detach),x0=h.x+h.hx*cos(h.r)-h.hy*sin(h.r),y0=h.y+h.hx*sin(h.r)+h.hy*cos(h.r),
    u=unit((t-detach)/(land-detach)),v=unit((t-land)/.15),q=unit((t-.675)/.10),m=ramp(.775,.9,t);
  const x=mix(x0,70,1-(1-u)**2.3)-9*v-4*q-3*m;
  const r=mix(h.r+h.hr,-TAU+.195,u)-.54*v-.27*q-.15*m;
  const y=mix(y0,176,u)-4*54*u*(1-u)-4*15*v*(1-v)-4*4.5*q*(1-q)-3*v+.45*m;
  const flick=h.flick*(1-u)+.1*sin(u*TAU*2)*sin(u*Math.PI)-.2*pulse(.505,.535,.58,t)-.09*pulse(.66,.68,.7,t);
  return {x,y,r,jaw:mix(h.jaw,-.15,u)+.11*sin(u*TAU*1.5)-.09*sin(Math.PI*v),f:h.f+TAU*(u+.45*v+.12*q),flick};
}
function death(g,t){
  t=Math.min(.9,Math.max(0,t));
  const b=fallPose(t);body(g,b);
  if(t<detach){attached(g,b);return}
  const a=lostHead(t);
  g.save();g.translate(a.x,a.y);g.rotate(a.r);head(g,a.f,a.jaw,a.flick);g.restore();
}
function idle(g,t){
  const p=t*TAU,b=base(p,p*7+.12*sin(2*p));
  body(g,b);attached(g,b);
}
module.exports={init,idle,bite,death};
