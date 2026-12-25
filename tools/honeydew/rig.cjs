/* 甜瓜藤 V4 • articulated rig.  Coordinates use V4's 1254 px design space.
   All timing in seconds. X right, Y down. No state is carried between frames. */
function MelonStudio(art,Path2D) {
 const {sin,cos,PI,max,min,hypot,exp,sqrt}=Math, TAU=PI*2;
 const sat=x=>min(1,max(0,x)), ease=x=>(x=sat(x),x*x*(3-2*x)), ramp=(x,a,b)=>ease((x-a)/(b-a));
 const cycle=4, release=1, radius=228, slopeAt=1110, floor=1535;
 const ground=x=>floor+max(0,x-slopeAt)*.25;
 const turn=(x,y,cx,cy,a)=>[cx+(x-cx)*cos(a)-(y-cy)*sin(a),cy+(x-cx)*sin(a)+(y-cy)*cos(a)];
 const rotate=(g,x,y,a)=>{g.translate(x,y);g.rotate(a);g.translate(-x,-y)};
 const paths=new Map();
 const path=d=>{if(!paths.has(d))paths.set(d,new Path2D(d));return paths.get(d)};
 const paint=(g,d,c,w=0,col='#182303')=>{let p=path(d);g.fillStyle=c;g.fill(p);if(w){g.lineWidth=w;g.strokeStyle=col;g.stroke(p)}};
 const oval=(g,x,y,rx,ry,c,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,a,0,TAU);g.fill()};
 const glow=(g,x,y,rx,ry,rgb,a)=>{g.save();g.translate(x,y);g.scale(rx,ry);let f=g.createRadialGradient(0,0,.03,0,0,1);f.addColorStop(0,'rgba('+rgb+','+a+')');f.addColorStop(1,'rgba('+rgb+',0)');oval(g,0,0,1,1,f);g.restore()};
 const grad=(f,...cs)=>{cs.forEach((c,i)=>f.addColorStop(i/(cs.length-1),c));return f};
 const clipArt=(g,d)=>{g.save();g.clip(path(d));g.drawImage(art,0,0,1254,1254);g.restore()};
 // Draw parts directly from the approved source; seams are buried beneath foreground foliage.
 const head='M0 0H1254V588L1142 588 Q1130 566 1102 550 Q1085 540 1061 504 Q1047 488 1031 511 C1000 557 951 550 935 496 Q933 490 913 502 Q877 517 855 484 L799 520 Q781 569 733 573 L686 590 L604 583 L550 568 L525 546 L446 548 L363 591 L282 624 L0 690Z';
 const body='M270 510 L315 454 L431 480 L477 528 L555 437 L691 440 L747 469 L782 500 L769 531 L701 555 L662 603 L606 658 L655 804 L600 881 L648 983 L506 1060 L337 1000 L300 893 L264 674 L339 631Z';
 const feet='M40 909 L306 915 L319 971 C353 963 376 995 406 1035 Q463 971 520 999 Q581 977 637 1062 C651 1075 675 1098 647 1119 Q655 1142 669 1163 L691 1254 H40Z';
 const leaf='M580 950 L691 935 L777 953 L813 978 L1095 971 L1108 1220 L688 1190 L645 1126 L645 1082 L580 1022Z';
 function frame(t,mode='loop'){
  const idle=mode==='idle', u=((t%cycle)+cycle)%cycle, a=u-release;
  const phase=TAU*u/cycle,breath=sin(phase*2),sway=sin(phase*2-.34);
  const prep=idle?0:ramp(a,-.36,-.055), strain=idle?0:ramp(a,-.16,-.02);
  const dt=max(0,a), kick=a>=0&&!idle?sin(dt*16)*exp(-4.6*dt):0;
  const growth=idle||a<0?1:ramp(a,.52,2.45);
  const full=idle||a<0?1:ramp(a,.83,2.55);
  const bend=.019*sway + (idle?0:(a<0?.056*prep:.056*exp(-11*dt)-.090*kick-.048*(1-full)*ramp(dt,0,.18)));
  const branch=.022*breath+(idle?0:(a<0?.091*strain:.091*exp(-13*dt)-.145*kick-.077*(1-full)*ramp(dt,0,.23)));
  const r=radius*growth;
  let [x,y]=turn(929-28*(1-growth),464+r*.94,470,463,branch);
  [x,y]=turn(x,y,438,1035,bend);
  const eyelid=(start,dur)=>Math.pow(sin(PI*sat((u-start)/dur)),1.3);
  const blink=max(eyelid(.26,.16),eyelid(2.58,.155),idle?0:eyelid(.923,.238));
  const leafT=a-.158, leafA=idle?0:(leafT<0?-.117*ramp(a,-.17,.13):-.117*(1-ramp(leafT,0,.088))+.278*sin(leafT*19)*exp(-5.65*leafT));
  return {u,a,x,y,r,growth,full,blink,bend,branch,leafA:leafA+.021*sin(phase*2+.9),breath,prep,kick,mode};
 }
 // Geometry of the ball in free fall, leaf contact, transfer off the pot, and downhill roll.
 const start=frame(release-.000001);
 function shot(a,flat=false){
   if(a<0)return null;
   const y0=start.y,x0=start.x, y1=791, reach=.133, edge=.273, peak=.542, bounce=.148;
   const x1=x0+26, x2=1115, y2=938, vx=1880;
   let x,y,rot,press=0;
   const floorAt=x=>flat?1170:ground(x);
   if(a<reach){
     const p=a/reach;x=x0+(x1-x0)*p;y=y0+(y1-y0)*p*p;rot=.12*p;
   }else if(a<edge){
     let p=(a-reach)/(edge-reach);
     x=x1+(x2-x1)*(.39*p+.61*p*p);
     y=y1+(y2-y1)*(.88*p+.12*p*p);
     rot=.12+(x-x1)*1.02/radius;
     press=.048*sin(PI*sat((a-reach)/.084));
   }else{
     const flight=flat?.018:peak-edge;
     const impact=edge+flight;
     const d=a-edge, endX=x2+vx*flight;
     let z=max(0,a-impact), acc=flat?0:1710;
     x=x2+vx*d+.5*acc*z*z;
     const height=y2, drop=floorAt(endX)-radius-height;
     if(d<flight){let p=d/flight;y=height+drop*(.44*p+.56*p*p)}
     else {const p=sat(z/bounce);y=floorAt(x)-radius-(flat?6:47)*4*p*(1-p);press=(flat?.012:.06)*sin(PI*sat(z/.062))}
     rot=.12+(x2-x1)*1.02/radius+(x-x2)/radius*(flat?1:1.03078);
   }
   return {x,y,rot,press,r:radius};
 }
 function fruit(g,x,y,r,angle,ripe=1,press=0,shade=0){
  if(r<2)return;
  g.save();g.translate(x,y+r*press);g.scale(r/228*(1+press*.76),r/228*(1-press));g.lineJoin='round';
  const f=grad(g.createRadialGradient(-89,-111,6,-62,-74,317),'#fff573','#fbe345','#ebcb19','#cba506','#896809');
  oval(g,0,0,224,224,f);
  if(ripe<1)oval(g,0,0,223,223,'rgba(117,176,22,'+((1-ripe)*.75)+')');
  g.save();g.beginPath();g.arc(0,0,220,0,TAU);g.clip();
  // Rotating albedo in local coordinates. Illumination stays in world coordinates.
  g.save();g.rotate(angle);g.globalAlpha=.42+.58*ripe;
  const net='#fff0a0';
  for(const d of [
   'M-236 91 Q-172 99 -128 47 Q-103 16 -73 9 Q-44 0 -17 1 Q9 3 28 -59 Q30 -69 33 -63 Q30 -15 -10 6 Q6 21 38 19 Q69 17 80 30 Q60 26 48 31 Q21 38 -6 21 Q-32 9 -64 19 Q-94 25 -118 59 Q-137 83 -171 101 Q-139 120 -126 104 Q-110 80 -91 81 Q-102 87 -119 117 Q-90 117 -72 153 Q-108 122 -132 127 Q-173 122 -198 108 L-230 113Z',
   'M-198 108 Q-181 76 -187 36 Q-194 -12 -227 -19 L-225 -35 Q-209 -33 -192 -15 Q-184 -33 -172 -51 Q-184 -93 -163 -130 Q-166 -91 -157 -64 Q-127 -77 -102 -110 Q-102 -76 -156 -50 Q-181 -22 -174 27 L-175 83Z',
   'M-10 153 Q8 105 56 99 Q111 92 125 47 Q132 21 111 -39 Q130 -32 138 3 Q180 -15 168 -74 Q135 -83 111 -136 Q124 -134 152 -106 Q171 -91 177 -91 Q181 -108 207 -121 L217 -109 Q186 -80 185 -31 L229 -47 L229 -28 Q170 -14 150 15 Q139 49 118 67 Q144 80 180 44 Q172 72 139 83 Q150 89 150 127 Q136 87 104 85 Q77 107 38 114 Q10 120 -10 153Z',
   'M-110 -214 Q-104 -183 -67 -171 Q-41 -160 -40 -125 Q-33 -152 -51 -169 Q-6 -162 17 -194 Q-17 -177 -59 -188 Q-85 -191 -92 -220Z'
  ])paint(g,d,net);
  g.restore();
  let sh=g.createLinearGradient(-94,-131,94,208);
  sh.addColorStop(0,'rgba(133,78,6,0)');sh.addColorStop(.55,'rgba(123,73,0,.03)');sh.addColorStop(1,'rgba(105,64,0,.34)');
  g.fillStyle=sh;g.fillRect(-229,-229,458,458);
  glow(g,-94,-134,78,59,'255,255,231',.8);
  oval(g,-96,-137,35,13,'rgba(255,255,226,.69)',-.52);
  if(shade>0){const s=g.createLinearGradient(70,-227,0,-112);s.addColorStop(0,'rgba(55,60,0,'+shade*.68+')');s.addColorStop(1,'rgba(49,48,0,0)');g.fillStyle=s;g.fillRect(-231,-231,462,462)}
  g.restore();g.lineWidth=13;g.strokeStyle='#252501';g.beginPath();g.arc(0,0,222,0,TAU);g.stroke();g.restore()
 }
 return {frame,shot,fruit,model,burst};
 function eyes(g,s){
   if(s.blink<.012)return;
   for(let [x,y,ang,rx,ry] of [[506,759,-.20,16,32],[576,738,-.22,13.5,28]]){
     g.save();g.translate(x,y);g.rotate(ang);
     const k=s.blink;
     let cover=grad(g.createLinearGradient(-rx,-ry,rx,ry),'#dcf469','#daef5f','#cee750');
     g.globalAlpha=sat(k*6); oval(g,0,0,rx+3,ry+3,cover);g.globalAlpha=1;
     if(k<.82){
       oval(g,0,2,rx,ry*(1-k),'#181401');if(k<.66)oval(g,1,-12*(1-k),5,7*(1-k),'#fff');
     } else {
       g.beginPath();g.moveTo(-rx-2,4);g.quadraticCurveTo(0,-8,rx+2,4);g.lineWidth=7;g.lineCap='round';g.strokeStyle='#161503';g.stroke();
     }
     g.restore()
   }
 }
 function model(g,s,projectile,drawPlant=true){
   const {a,branch,bend,growth,leafA,breath}=s;
   // Right petiole flexes about its base, the pot/root contact stays fixed.
   if(drawPlant){
     g.save();rotate(g,609,1072,leafA);
     clipArt(g,leaf);g.restore();
     g.save();rotate(g,438,1035,bend);
     // Green core behind the hinge keeps the upper forks seated through recoil.
     paint(g,'M349 624 Q359 547 278 478 L340 406 Q424 442 476 550 L566 377 L624 429 L537 629 L436 684Z','#344808');
     clipArt(g,body);eyes(g,s);g.restore();
     g.save();rotate(g,420,1130,.009*breath);
     clipArt(g,feet);g.restore();
     if(s.r>0)fruit(g,s.x,s.y,s.r,-.15*(1-growth)+.28*branch,growth,0,1);
   }
   if(projectile){const b=projectile;fruit(g,b.x,b.y,b.r,b.rot,1,b.press,1-ramp(a,0,.16))}
   if(!drawPlant)return;
   g.save();rotate(g,438,1035,bend);rotate(g,470,463,branch);
   clipArt(g,head);
   // The blossom sways with a small delay; only petals rotate, not the crown.
   g.save();rotate(g,260,388,.045*breath-.18*s.kick);
   clipArt(g,'M211 354 Q196 309 230 299 Q264 293 281 338 Q314 303 348 329 Q349 364 315 383 Q352 398 328 445 Q307 453 279 431 Q239 491 221 465 L201 434 Q151 436 150 410 Q158 367 211 354Z');
   g.restore();g.restore()
 }
 function burst(g,x,y,time){
   if(time<0||time>.66)return;
   g.save();g.translate(x,y);g.lineJoin='round';
   let f=sat(time/.19);
   if(f<1){
     g.save();g.globalAlpha=1-f;g.scale(.5+f*.9,.5+f*.8);g.beginPath();
     for(let i=0;i<24;i++){
       const a=i*PI/12+.19,r=i%2===0?162:277+62*sin(74*i);
       g[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))
     }
     g.closePath();g.fillStyle='#ffe070';g.fill();g.strokeStyle='#fffdd1';g.lineWidth=18;g.stroke();g.restore()
   }
   for(let i=0;i<26;i++){
     const piece=i<5,p=time/(.47+.15*(1+sin(i*14))*.5);
     if(p>=1)continue;
     const vx=sin(i*9.7+1.7)*490+14,vy=(i%5)*78+136;
     const dx=vx*p,dy=p*(198+vx*.14)-4*vy*p*(1-p);
     g.save();g.translate(dx,dy);g.rotate(i*1.79+sin(i*4.7-1)*5*p);g.globalAlpha=1-ramp(p,.65,1);
     if(piece){
       const size=1.09-p*.36;g.scale(size,size);
       paint(g,'M-122 -5 Q-9 -105 107 -38 Q74 91 -53 96 Q-101 70 -122 -5Z','#e6bf25',12);
       paint(g,'M-117 -8 Q-32 -98 107 -38 Q2 77 -117 -8Z','#ff963c',7,'#663507');
       paint(g,'M-116 -8 Q-16 65 107 -38 Q19 98 -116 -8Z','#fff397');
       oval(g,-11,-30,19,8,'#ffe9a3',.14);
       g.beginPath();g.moveTo(-66,31);g.quadraticCurveTo(-34,58,-29,81);g.lineWidth=9;g.strokeStyle='#fff394';g.stroke()
     }else if(i%3===0){
       paint(g,'M0 -24 Q24 17 1 21 Q-20 19 0 -24Z','#fff1a3',4,'#ab6724')
     }else{
       oval(g,0,0,7+6*sin(i),15+8*cos(i),i%2?'#ffad33':'#ffe767')
     }
     g.restore()
   }
   g.restore()
 }
 // RIG
}
if(typeof module!=='undefined')module.exports=MelonStudio;
