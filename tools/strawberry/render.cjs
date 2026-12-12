const fs=require('fs'),{createCanvas,loadImage,Path2D}=require('@napi-rs/canvas'),sharp=require('sharp');
const {PI,cos,sin,abs,max,min,exp,atan2,hypot,round,floor}=Math,T=PI*2;
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const mode=process.argv[2] || 'pack';
if(!['pack','close','roof','alpha'].includes(mode))throw Error('Use pack, close, roof or alpha.');
const out=path.join(root,'output','strawberry')+path.sep,D=out+'Berry/',cl=x=>min(1,max(0,x)),sm=x=>cl(x)*cl(x)*(3-2*cl(x)),lerp=(x,y,t)=>x+(y-x)*t;
for(let d of ['parts','sprites','fx'])fs.mkdirSync(D+d,{recursive:true});
function can(w,h,fn){let c=createCanvas(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high';g.lineCap='round';g.lineJoin='round';if(fn)fn(g);return c}
function save(c,p){fs.writeFileSync(p,c.toBuffer('image/png'))}
function draw(g,p,x,y,w,h=w*p.height/p.width,r=0,ax=.5,ay=.5){g.save();g.translate(x,y);g.rotate(r);g.drawImage(p,-w*ax,-h*ay,w,h);g.restore()}
function at(g,x,y,r,s,fn,sy=s){g.save();g.translate(x,y);g.rotate(r);g.scale(s,sy);fn(g);g.restore()}
function oval(g,x,y,a,b,c,r=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,T);g.fill()}
function line(g,x,y,X,Y,w,c){g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function arc(g,x,y,rx,ry,a,b,w,col){g.beginPath();g.ellipse(x,y,rx,ry,0,a,b);g.lineWidth=w;g.strokeStyle=col;g.stroke()}
function shade(g,y,h,a,b){let l=g.createLinearGradient(0,y,0,y+h);l.addColorStop(0,a);l.addColorStop(1,b);return l}
async function start(){

const [fruit,...leaves]=await Promise.all(['fruit','leaf-up','leaf-down'].map(async (name,i)=>{
 const source=path.join(root,'design','strawberry','Berry','parts',name+'.png');
 fs.copyFileSync(source,D+'parts/'+name+'.png');
 return loadImage(source)
}));
function ink(g,shape,color,stroke,w){let p=new Path2D(shape);if(color){g.fillStyle=color;g.fill(p)}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}}
function radial(g,x,y,r,stops){let l=g.createRadialGradient(x,y,0,x,y,r);stops.forEach(([a,b])=>l.addColorStop(a,b));return l}
function face(g,a,blink=0){
 for(let j of [0,1]){
 let x=(j?74:17)+2*a, y=(j?-27:-20)+4*a;
 at(g,x,y,-.155+.09*j+.12*a,j?.87:1,z=>{
 if(blink>.85){ink(z,'M-12 0 Q-1 8 13 -2 Q0 15 -12 0','#200603');return}
 at(z,0,0,0,1,k=>{
 oval(k,1.7,.3,12,19.1,'#fac69285');
 oval(k,0,0,11.5,18.8,shade(k,-16,34,'#0d0705','#260808'));
 oval(k,-3,-8,3.4,4.6,'#fff9dc',.24);
 },1-blink*.92-a*.13);
 if(a>.02){z.save();z.globalAlpha=a*.88;
 at(z,0,-22,j?-.35:.38,j?-1:1,k=>ink(k,'M-17 1 Q-10 -4 9 -3 Q17 -3 15 2 Q13 5 6 3 Q-10 -1 -17 1','#290704'),1);z.restore()}
 })
 }}
function lips(g,a,i){
 at(g,55,13,.04+a*.115,1,z=>{
 let k=[0,.6,1][i];
 if(i!==0){z.save();z.globalAlpha=i===1?.7:.37;
 oval(z,-20,2,30,24,radial(z,-20,0,23,[[0,'#fe6536b0'],[1,'#ed212700']]));
 ink(z,'M-30 -8 Q-43 10 -17 17 Q-46 14 -30 -8','#86091a');z.restore()}
 at(z,0,0,0,.67+.43*k,h=>{
 let shell=h.createLinearGradient(-19,0,19,0);shell.addColorStop(0,'#c20b1b00');shell.addColorStop(.45,'#df1620');shell.addColorStop(1,'#8c0016');
 ink(h,'M-19 -5 Q-4 -6 9 -14 C28 -25 31 18 14 17 C5 17 -6 8 -19 7Z',shell);
 ink(h,'M-15 -5 Q-7 -5 9 -15 C25 -25 33 12 19 18 Q13 21 3 15 Q-7 10 -14 8 Q-5 8 6 12 C26 23 28 -18 12 -12 Q-2 -4 -15 -5','#4c0611');
 oval(h,14,0,10.6,16.2,shade(h,-16,31,'#ff6946','#c3121e'),-.03);
 oval(h,15,0,4.5+2*k,9.5+1.5*k,shade(h,-10,20,'#190406','#4e0608'),-.02);
 ink(h,'M6 -6 Q8 -15 16 -14 Q10 -12 6 -6','#ffb282b0');
 },.57+.54*k)
 })
}
function crown(g,phase,motion=true){
 let arr=[0,1,2,3,4].map((i)=>({t:phase+i*T/5+[0,.06,-.04,.02,-.04][i],i})).sort((a,b)=>sin(a.t)-sin(b.t));
 function one({t,i},opacity){
 let leaf=leaves[[0,1,0,1,0][i]], a=cos(t),b=sin(t), len=[201,186,193,181,195][i], h=[100,105,93,99,96][i],flex=sin(2*t+i*2)*.025;
 g.save();g.globalAlpha*=opacity;
 g.transform(a,-.016+b*.213+flex,-.86*b,a*.39+.055,0,0);
 g.rotate([.23,.02,.20,.086,.225][i]);g.drawImage(leaf,-7,-[.804,.68,.8,.67,.80][i]*h,len,h);g.restore()
 }
 if(motion){for(let l of arr)one({...l,t:l.t-.12},.10);
 for(let i=0;i<2;i++){let start=.56+sin(phase*5)*.1+i*PI;arc(g,0,1,201,46,start-.91,start-.3,2.3,'#80ab3267');arc(g,0,1,207,47,start-.66,start-.41,1.6,'#72921077')}}
 for(let l of arr)one(l,1);
 ink(g,'M-15 4 Q-7 -3 -9 -14 Q-4 -19 3 -17 L8 -4 L16 4 Q1 12 -15 4',shade(g,-17,24,'#87b81b','#216604'),'#143504',3.3);
 oval(g,-3,-15,5.3,2.5,'#afda40',-.21);
}
function body(g){draw(g,fruit,0,0,239,219);oval(g,0,-87,68,12,'#3b100630')}
function berry(g,{phase=0,aim=0,blink=0,lip=0,kick=0,motion=true,infl=0}={}){
 at(g,0,0,0,1+infl*.032-kick*.036,z=>{body(z);face(z,aim,blink);lips(z,aim,lip)},1-infl*.018+kick*.023);
 at(g,-3,-100,0,1,z=>crown(z,phase,motion))
}

function seed(g){
 const c=radial(g,-4,-6,20,[[0,'#fff5af'],[.32,'#ffdd66'],[.72,'#eeb73b'],[.94,'#ce8231'],[1,'#ebb53b']]);
 ink(g,'M-12 1 C-12 -6 -7 -14 0 -14 C6 -14 12 -6 12 1 C13 9 7 14 1 14 C-7 15 -13 9 -12 1 Z',c,'#4a2515',3.2);
 oval(g,-4.5,-6,2.7,3.5,'#fff7c7',.63)
}
function drop(g,x,y,r,s=1){
 at(g,x,y,0,r/5,z=>{
 oval(z,0,0,5.65,5.65,'#53172c');
 oval(z,0,-.1,4.15,4.15,radial(z,-1.3,-1.9,6,[[0,'#ffc4ad'],[.5,'#fc8290'],[1,'#d6345c']]));
 oval(z,-1.45,-1.9,1.28,1.08,'#fff2d8')},r/5*s)
}
function pulp(g,v){
 let shapes=[
 'M-15 -3 C-24 -12 -14 -16 -8 -13 C-5 -12 -6 -23 2 -22 C11 -22 5 -12 13 -13 C20 -14 23 -6 17 -2 C13 1 24 3 20 10 C16 17 9 10 7 16 C4 24 -4 21 -6 15 C-9 10 -12 19 -17 12 C-22 5 -9 4 -15 -3Z',
 'M-14 0 C-22 -3 -21 -13 -14 -13 C-8 -13 -10 -22 -4 -21 C3 -22 1 -15 6 -14 C12 -12 14 -22 20 -15 C26 -8 14 -5 18 -1 C25 4 22 12 15 11 C8 10 14 19 7 20 C0 22 -1 13 -6 17 C-13 23 -18 17 -15 10 C-13 4 -26 9 -24 2 C-23 -2 -19 1 -14 0Z',
 'M-17 4 C-24 1 -22 -8 -14 -8 C-9 -8 -15 -17 -8 -18 C-2 -20 0 -13 5 -18 C11 -25 21 -20 16 -12 C12 -5 21 -10 22 -3 C23 5 13 2 14 8 C17 16 8 20 4 16 C0 11 -1 23 -8 21 C-15 19 -10 10 -15 10 Q-24 8 -17 4Z',
 'M-16 -7 C-19 -14 -12 -18 -6 -14 C-2 -10 0 -23 7 -20 C15 -18 7 -10 14 -10 C21 -12 23 -3 17 0 C13 3 21 6 17 12 C14 16 9 13 6 17 C1 23 -6 18 -6 13 C-6 10 -14 16 -17 10 C-20 5 -13 4 -18 1 Q-25 -6 -16 -7Z'];
 let fill=radial(g,-4,-5,27,[[0,'#ffb7af'],[.45,'#ff919b'],[.77,'#f75c79'],[.97,'#d72d59'],[1,'#b82649']]);
 ink(g,shapes[v%4],fill,'#58172c',3.4);
 ink(g,'M-12 -3 Q-10 -12 -4 -11 Q-9 -7 -10 -3 Q-11 -1 -12 -3','#ffe4ce');
 oval(g,-13,1,1.4,1.4,'#ffeadd');
}
function splat(g,t,v=0){
 if(t<0||t>=1)return;
 let k=.58+.41*(1-(1-t)**3),rot=[-.2,.23,-.55,.38][v%4];
 g.save();g.globalAlpha*=.98*(1-sm((t-.61)/.39));at(g,0,0,rot,k,z=>pulp(z,v),k*.92);g.restore();
 let n=[7,8,6,7][v%4];
 for(let i=0;i<n;i++){
 let a=T*(i+.21*v)/n+.13*sin(i*11+v*4),len=26+8*(.5+.5*sin(i*4+v)),r=[4.4,2.9,5,3,3.7,3.2,4.9,3.4][(v+i)%8];
 let d=8+len*(1-Math.pow(1-t,1.95+.6*sin(i+3*v))),x=d*cos(a)-2*t,y=.86*d*sin(a)+(11+4*sin(3*i+v))*t*t-5*t;
 g.save();g.globalAlpha*=1-sm((t-.66-.07*cos(i*2+v))/.27);drop(g,x,y,r*(1-.15*t),1+.09*sin(i+t*4));g.restore()
 }
}
function shadow(g,s=1){at(g,0,0,0,s,z=>{let r=z.createRadialGradient(0,0,0,0,0,126);r.addColorStop(0,'#71391350');r.addColorStop(.68,'#80361124');r.addColorStop(1,'#6a290900');oval(z,0,0,126,126,r)},.138*s)}
const roof=process.argv[2]==='roof',alpha=process.argv[2]==='alpha';
let L=roof?6:3.2;
const b=roof?[1.04,2.56,4.12]:[1.14],times=b.flatMap(t=>[t,t+.2,t+.4,t+.6]);
function state(t){
 let u=t*T/L,aim=0,kick=0,infl=0,lip=0,blink=0;
 for(let start of b)aim=max(aim,sm((t-start+.45)/.29)*(1-sm((t-start-.68)/.33)));
 for(let t0 of times){let d=t-t0;
 if(d>=-.135&&d<-.04){lip=1}if(d>=-.04&&d<.064)lip=2;
 if(d>=.064&&d<.12)lip=1;
 
 if(d>=0&&d<.15)kick+=sin(PI*d/.15)*exp(-8*d)*1.55;
 if(d<0&&d>-.18)infl=max(infl,sin(PI*(d+.18)/.18));}
 
 for(let bl of (roof?[.36,2.12,3.74,5.13]:[.32,2.42]))blink=max(blink,cl(1.75-abs(t-bl)*21));
 let phase=.16+u*(roof?11:6)+.044*sin(u*3);
 // The fivefold leaf fan completes an integer number of visible cycles.
 let r=roof?(.055+.3*aim+.065*sin(3*u)):(.026+.305*aim-.076*sin(2*u));
 let x=roof?(-225+sm((t+.26)/1.7)*522+368*sm((t-1.08)/3.93)+585*sm((t-4.86)/1.28)):232-21*cos(u)+10*sin(2*u);
 let y=roof?155+16*cos(3*u)+53*aim:208+11*sin(u*2)+5*cos(u)+13*aim;
 let s=roof?.46:.958;
 
 return {t,aim,kick,infl,lip,blink,phase,r,x:x-s*kick*12*cos(r),y:y-s*kick*9*sin(r),s}
}
const src=roof ? await loadImage(process.argv[3] || path.join(root,'output','roof.png')) : null;
let shots=times.map((t0,i)=>{
 let p=state(t0),r=p.r,dx=71,dy=16;
 let sx=p.x+p.s*(dx*cos(r)-dy*sin(r)),sy=p.y+p.s*(dx*sin(r)+dy*cos(r));
 let ex=(roof?[524,653,836][floor(i/4)]:639)+[-12,-5,7,13][i%4],ey=(roof?[393,361,406][floor(i/4)]:302)+[-2,11,-9,7][i%4];
 return {t0,sx,sy,ex,ey,duration:roof?.24:.28,i}
})
function effects(g,t){for(let a of shots){let {t0,sx,sy,ex,ey,duration,i}=a,dt=t-t0;if(dt<-.0001||dt>duration+.2)continue;
 let f=cl(dt/duration);
 if(f<.9999)at(g,lerp(sx,ex,f),lerp(sy,ey,f)-4*(roof?10:13)*f*(1-f),-.44+f*1.02,(roof?.70:1.12)*(.57+.43*sm(f*7)),seed);
 else at(g,ex,ey,0,roof?.638:1.34,z=>splat(z,cl((dt-duration)/.2),i%4))
}}
function target(g,t,j){
 let x=roof?[524,653,836][j]:639,y=roof?[393,361,406][j]:302,wobble=0;
 for(let a of shots.slice(j*4,j*4+4)){let k=t-a.t0-a.duration;if(k>=0)wobble+=sin(k*25)*exp(-k*9)}
 let sz=roof?.85:1.3;at(g,x,y+81*sz,0,.8*sz,shadow);at(g,x,y+81*sz,.074*wobble,sz,z=>{
 for(let h of [-1,1]){line(z,h*22,0,0,-76,15,'#59260f');line(z,h*22,-2,0,-76,9,'#d78b43')}
 oval(z,3,-75,54,54,'#462410');oval(z,3,-76,50,50,'#b15c2a');
 for(let [r,col] of [[53,'#51200e'],[49,'#ed9b49'],[45,'#69361e'],[42,'#fff1b5'],[32,'#689143'],[22,'#ffedb0'],[12,'#62803a']])oval(z,0,-81,r,r,col);
 for(let i of [-29,-8,13,31]){let n=Math.sqrt(43**2-i*i);line(z,-n,i-81,n,i-81,1.8,'#74291855')}
 })}
function scene(g,t){
 let p=state(t);if(!alpha){if(roof){
 g.drawImage(src,0,0,960,540);for(let j=0;j<3;j++)target(g,t,j)
 }else {let l=g.createRadialGradient(340,183,0,360,239,503);l.addColorStop(0,'#fffdf2');l.addColorStop(1,'#f8e7c5');g.fillStyle=l;g.fillRect(0,0,800,450);target(g,t,0)}
 at(g,p.x,roof?423:403,0,p.s*(.84+sin(t*T/L*2)*.05),shadow)}
 at(g,p.x,p.y,p.r,p.s,z=>berry(z,p));effects(g,t)
}


if(mode==='pack'){
let meta={facing:"right",units:"px",origin:"top-left",frameOrder:"row-major",facePivot:[224,184],mouthExit:[295,200],seedIntervalMs:200,shotsPerBurst:4,layers:["body","eyes","mouth","crown"],sheets:{}};
const dir=D+"layers/";fs.mkdirSync(dir,{recursive:true});
const info=meta.sheets;
async function pack(name,w,h,n,cols,fn,loose=false){
 const c=can(w*cols,h*Math.ceil(n/cols)),m=c.getContext('2d'),a=[];
 for(let i=0;i<n;i++){
 let cell=can(w*2,h*2,g=>at(g,0,0,0,2,z=>fn(z,i)));
 let d=await sharp(cell.toBuffer('image/png')).resize(w,h).png().toBuffer();
 if(loose)fs.writeFileSync(dir+name.split('/')[1]+'-'+String(i).padStart(2,'0')+'.png',d);
 a.push({input:d,left:(i%cols)*w,top:floor(i/cols)*h})}
 await sharp({create:{width:c.width,height:c.height,channels:4,background:'#00000000'}}).composite(a).png().toFile(D+name+'.png');
 console.log(name,n);
 info[name+'.png']={frameWidth:w,frameHeight:h,count:n,columns:cols};
}
let layer=(name,n,cols,fn)=>pack('sprites/'+name,448,320,n,cols,(g,i)=>at(g,224,184,0,1,z=>fn(z,i)),true);
await layer('body',1,1,body);
await layer('eyes',4,4,(g,i)=>face(g,i==1?1:0,[0,0,.56,1][i]));
await layer('mouth',3,3,(g,i)=>lips(g,i==0?0:1,i));
await layer('crown',24,6,(g,i)=>at(g,-3,-100,0,1,z=>crown(z,i*T/24,true)));
await pack('sprites/idle',112,80,16,8,(g,i)=>at(g,56,46,0,.25,z=>berry(z,{phase:i*T/16})));
await pack('sprites/burst',128,112,28,7,(g,i)=>{let v=state(.98+i/25);at(g,59-v.kick*2.5,65,v.r,.237,z=>berry(z,v))});
await pack('fx/seed',144,48,1,1,g=>at(g,111,24,0,1,seed));
await pack('fx/shadow',270,44,1,1,g=>at(g,135,22,0,1,shadow));
const splatNames=['hit','hit-b','hit-c','hit-d'];
for(let [v,name]of splatNames.entries()){
 await pack('fx/'+name,112,112,10,5,(g,i)=>at(g,56,56,0,1,z=>splat(z,i/10,v)));
}
await pack('fx/pulp',56,56,4,4,(g,i)=>at(g,28,28,0,1,z=>pulp(z,i)));
await pack('fx/drops',16,16,3,3,(g,i)=>drop(g,8,8,[3,4,5][i]));
meta.effects={seed:{sheet:"fx/seed.png",anchor:[111,24]},hit:{choices:splatNames.map(s=>'fx/'+s+'.png'),anchor:[56,56],durationMs:200,loop:false},pulp:{sheet:"fx/pulp.png",anchor:[28,28]},drops:{sheet:"fx/drops.png",anchor:[8,8]}};
meta.shotFrames=[4,9,14,19];meta.timingFps={burst:25,idle:32,crown:48,hit:50};meta.burstMouth=meta.shotFrames.map(i=>{let v=state(.98+i/25);return [round(59+.237*(71*cos(v.r)-16*sin(v.r))),round(65+.237*(71*sin(v.r)+16*cos(v.r)))]});
fs.writeFileSync(D+'atlas.json',JSON.stringify(meta,null,2));

let board=can(1920,640,g=>{
 g.scale(2,2);g.fillStyle='#fff7e7';g.fillRect(0,0,960,320);
 at(g,72,91,-.27,1.35,seed);
 for(let i=0;i<6;i++)at(g,202+136*i,91,0,1.31,q=>splat(q,[0,.12,.28,.46,.69,.84][i],1));
 line(g,47,163,913,163,1.4,'#e1cdaa');
 for(let i=0;i<4;i++)at(g,198+i*187,241,0,1.46,q=>splat(q,.49,i));
});
await sharp(board.toBuffer('image/png')).resize(960).png().toFile(out+'Berry5-Splat.png');
let width=168,height=168,n=120,buf=Buffer.alloc(n*width*height*4);
for(let i=0;i<n;i++){
 let phase=(i%30)/20,which=floor(i/30);
 let c=can(336,336,g=>at(g,168,168,0,3,z=>splat(z,phase,which)));
 let pixels=await sharp(c.toBuffer('image/png')).resize(width,height).raw().toBuffer();pixels.copy(buf,width*height*4*i)
}
await sharp(buf,{raw:{width,height:n*height,pageHeight:height,channels:4}}).webp({quality:96,alphaQuality:100,effort:3,loop:0,delay:Array(n).fill(20)}).toFile(out+'Berry5-Splat.webp');

return;
}
const fps=roof?25:50,N=round(L*fps),width=roof?800:736,height=roof?450:414,W=width*2,H=height*2;
let source=can(W,H),g=source.getContext('2d');g.scale(W/(roof?960:800),H/(roof?540:450));
let buf=Buffer.alloc(width*height*4*N);
for(let i=0;i<N;i++){
 g.clearRect(0,0,1100,600);scene(g,i/fps);
 let pixels=await sharp(source.data(),{raw:{width:W,height:H,channels:4}}).resize(width,height).raw().toBuffer();pixels.copy(buf,width*height*4*i);
}
let pic=sharp(buf,{raw:{width,height:height*N,pageHeight:height,channels:4},limitInputPixels:false});
if(alpha||roof)await pic.webp({quality:92,alphaQuality:100,effort:2,loop:0,delay:Array(N).fill(1000/fps)}).toFile(out+(roof?'Berry5-Roof.webp':'Berry5-Alpha.webp'));
else await pic.gif({effort:2,dither:.13,interFrameMaxError:0,interPaletteMaxError:0,loop:0,delay:Array(N).fill(1000/fps)}).toFile(out+'Berry5-Spit.gif')
}start().catch(e=>{console.error(e);process.exitCode=1})




