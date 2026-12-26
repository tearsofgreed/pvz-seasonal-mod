// Editable V13 artwork. Paint in local source coordinates, then downsample each tile separately.
const {createCanvas:makeCanvas,Path2D:P}=require('@napi-rs/canvas')
const TAU=Math.PI*2, sin=Math.sin,cos=Math.cos,abs=Math.abs,exp=Math.exp,min=Math.min,max=Math.max
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),ease=(x,a,b)=>smooth((x-a)/(b-a))
let g,store={},tileScale=4
const ink='#182011',barkInk='#341e10'
function state(f){g.save();f();g.restore()}
function at(x,y,rot,sx,sy,f){g.save();g.translate(x,y);if(rot)g.rotate(rot);g.scale(sx,sy);f();g.restore()}
function shape(d,c,k,w=1.15){let p=typeof d==='string'?new P(d):d;if(c){g.fillStyle=c;g.fill(p)}if(k){g.strokeStyle=k;g.lineWidth=w;g.stroke(p)}}
const line=(d,k,w)=>shape(d,null,k,w)
function ellipse(x,y,a,b,c,k,w=1.1,r=0){let p=new P;p.ellipse(x,y,a,b,r,0,TAU);shape(p,c,k,w)}
const stops=(gr,c)=>{c.forEach((k,i)=>Array.isArray(k)?gr.addColorStop(...k):gr.addColorStop(i/(c.length-1),k));return gr}
const grad=(x,y,u,v,...c)=>stops(g.createLinearGradient(x,y,u,v),c)
const rad=(x,y,r,...c)=>stops(g.createRadialGradient(x,y,0,x,y,r),c)
function pen(){g.lineJoin='round';g.lineCap='round';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'}
// Tiny colour breaks fixed in local brush coordinates. Cached once per painted piece.

function drybrush(C,n,s){
 if(!['fan','shade','skirt','spear','trunk','roots','collar','foot'].includes(n))return
 const q=C.getContext('2d'),w=C.width,h=C.height,img=q.getImageData(0,0,w,h),rgba=img.data
 let k=21727
 function rnd(){k=(Math.imul(k,1103515245)+12345)>>>0;return (k/4294967296-.5)*2}
 const field=Float32Array.from({length:16384},rnd)
 function noise(x,y){
  let a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
  function val(i,j){return field[(i&127)+((j&127)<<7)]}
  return (1-v)*((1-u)*val(a,b)+u*val(a+1,b))+v*((1-u)*val(a,b+1)+u*val(a+1,b+1))
 }
 const woody=['trunk','roots','collar'].includes(n)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=(y*w+x)*4;if(!rgba[i+3])continue
  const u=x/s,v=y/s
  let d=noise(u*.37+9,v*.31)*4.5+noise(u*1.05-v*.03,v*(woody?.33:.93))*4.9+rnd()*3.4
  let f=woody?noise(u*.21+5,v*.13+3)*4.1:noise(u*.12,v*.25)*3.8
  const fade=Math.min(1,(rgba[i+1]+rgba[i])*.009)
  rgba[i]+=fade*(d+f);rgba[i+1]+=fade*(d*.83+f*.67);rgba[i+2]+=fade*(d*.49+f*.32)
 }
 q.save();q.resetTransform();q.putImageData(img,0,0);q.restore()
}
function part(n,l,t,w,h,draw,s=tileScale){
 const old=g,C=makeCanvas(w*s,h*s);g=C.getContext('2d');pen();g.scale(s,s);g.translate(-l,-t);draw();g=old
 drybrush(C,n,s);store[n]={C,l,t,w,h}
}
function use(n,x=0,y=0,r=0,sx=1,sy=sx,a=1){let {C,l,t,w,h}=store[n];at(x,y,r,sx,sy,()=>{g.globalAlpha*=clamp(a);g.drawImage(C,l,t,w,h)})}
// A folded fan grows from the end of a long petiole.
// The outside fronds arch over as the older segments lose rigidity.
function palmFan(type){
 const hanging=type===2,back=type===1
 const ends=hanging?
 [[-25,-2],[-25,-9],[-23,-17],[-17,-22],[-9,-26],[1,-26],[10,-24],[17,-19],[23,-13],[27,-5]]:
 [[-25,-2],[-25,-13],[-22,-21],[-15,-27],[-7,-30.6],[2,-32],[11,-29],[20,-23.8],[24,-15],[25,-4]]
 const join=hanging?
 [[-3,1],[-20,-2.6],[-18.2,-9],[-15,-12.5],[-9,-18.4],[-3,-17],[5.1,-17.8],[12,-14.2],[16,-11],[20,-6],[4,1]]:
 [[-3,-.7],[-17.5,-5.5],[-19.9,-12.6],[-14.3,-18.5],[-8.6,-21.9],[-2.2,-20.6],[4,-23.5],[11.1,-20],[15.5,-15.2],[17,-6],[2,-1]]
 const kinds=back?['#adcf38','#7da720','#477714','#27560e','#113b16']:hanging?['#26621a','#529418','#7fbb1c','#84b724','#346110']:['#c8e83c','#badb22','#8fbd11','#549117','#1a500e']
 let top=hanging?-24:-32,vec=(p,q,k)=>[p[0]*(1-k)+q[0]*k,p[1]*(1-k)+q[1]*k],pt=([x,y])=>x.toFixed(2)+' '+y.toFixed(2)+' '
 const sections=[]
 let outline='M0 1 L'+pt(join[0])
 for(let j=0;j<ends.length;j++){
  let a=join[j],z=join[j+1],b=ends[j],v=vec(a,b,.56),w=vec(z,b,.51)
  let curl=(b[0]/25)**2*(hanging?-5.95:2.8)
  v[1]-=curl;w[1]-=curl
  v[0]-=1.44;w[0]+=1.48;v[0]+=hanging?b[0]*.143:b[1]*.054;w[0]+=hanging?b[0]*.162:b[1]*.053
  const tip='Q'+pt(v)+pt(vec(b,v,.072))+'Q'+pt(b)+pt(vec(b,w,.075))+'Q'+pt(w)+pt(z)
  outline+=tip;sections.push({a,b,z,v,w,tip})
 }
 outline+=' L0 1Z'
 let full=new P(outline)
 shape(full,grad(-5,top,2,1,...kinds),'#0c1406',1.7)
 state(()=>{
  g.clip(full)
  // Broad pools of light across the blade, softer folds near the base.
  shape(full,rad(-9,hanging?-10:-21,24,back?'#c4f24171':'#e7ff5b91','#b4e81829','#15470400','#07280d45'))
  for(let i=0;i<sections.length;i++){
   let {a,b,z,v,w,tip}=sections[i]
   let edge=vec(a,z,.47),m=vec(v,w,.55)
   let bright=back?'#c7ef4249':hanging?'#d9fb3c71':'#fcff7d79'
   let root=vec([0,0],edge,.16+.18*((i+3)%4)/3)
   shape('M'+pt(root)+'Q'+pt(vec(a,edge,.12))+pt(vec(a,v,.25))+'Q'+pt(v)+pt(b)+'Q'+pt(m)+pt(edge)+'Z',grad(0,top,0,1,bright,bright,'#cbf45500'))
   shape('M'+pt(root)+'Q'+pt(edge)+pt(b)+'Q'+pt(w)+pt(z)+'Z',grad(0,top,0,0,'#49650212','#1a4b015f','#153d0c0a'))
   if(i)shape('M'+pt(vec([0,0],a,.4))+' Q'+pt(vec([0,0],a,.81))+pt(vec(a,v,.16))+' L'+pt([a[0]+.64,a[1]])+'Z',back?'#173313ad':'#21460987')
   if(i>=1&&i<=6){
    const d=vec(edge,b,.34)
    at(d[0]-.3,d[1]+2.3,Math.atan2(-b[0],b[1]),1.7,4.75,()=>ellipse(0,0,1,1,rad(0,0,1,back?'#e4fc5235':'#fcff9b99','#eeff6d00')))
   }
  }
  shape('M-23 -17 Q-11 -5 -7 -9 L-9 -6 L-3 -9 L-4 -5 Q9 -8 26 -15 L28 18 L-26 18Z',grad(-2,-13,1,1,'#20610000','#204e0044','#142e077d'))
  shape('M-6 -7 L-2 -2 L-.1 -8.4 L1 -3 L4 -6 L1.8 1 L-1.5 1Z',grad(0,-8,0,1,'#accc3c00','#97b130','#e4cd49'))
  shape('M-27 -16 Q-20 -10 -11 -11 Q-19 -15 -27 -16M10 -10 Q20 -15 28 -14 Q21 -19 16 -16Z','#2b510d44')
 })
 shape(full,null,back?'#0a1c07':'#122004',.93)
}
function spear(){
 shape('M0 1 C-6 -7 -6 -17 -3 -26 Q-1 -22 -.3 -14 Q.6 -26 6 -30 Q6 -17 3 -10 Q7 -17 11 -18 Q8 -7 1 1Z',grad(0,-31,0,1,'#cde649','#92bd25','#498427','#274520'),ink,1.25)
 line('M-.1 -4 Q3 -23 5 -26 M-1 -5 L-3 -20','#e6f58a',.91)
 line('M2 -3 Q3 -10 8 -15','#336617',.78)
}
function foot(){
 shape('M-1 1 C-11 -12 -22 -14 -27 -3 C-19 -5 -14 5 -1 1Z',grad(-14,-9,-14,3,'#d6e544','#85b425','#21571c'),ink,1.5)
 shape('M-1 1 Q-14 -5 -22 -4 C-14 -4 -12 4 -1 1','#296c1d')
 line('M-23 -5.8 Q-19.4 -9.6 -14.4 -7.8','#f8ff89',1.6)
}
function trunk(){
 const d='M-17.3 .6 Q-13 -4 -14 -14 L-16 -12 Q-14.1 -20 -15.4 -23.2 L-16.2 -20.5 Q-16.8 -26.6 -15.7 -30.8 L-17.6 -29.6 Q-15.4 -37 -16 -42 L-17.9 -40.9 Q-16.3 -46 -15.9 -54 L-11 -58 L5 -59 Q9.6 -54 9.5 -46 L12 -47.3 L11.8 -35 C14.9 -30 15 -25 14.4 -21.5 L13.6 -22.6 Q12.8 -17.5 14.6 -11.7 L12.7 -13 Q12 -7.4 18 0 Q4 4 -17.3 .6Z'
 let p=new P(d)
 shape(p,grad(-16,-18,15,-23,'#341b0a','#8f4c12','#bd7322','#bd7c29','#8b501a','#43240f'),'#180c06',1.75)
 state(()=>{g.clip(p)
  shape(d,rad(-6,-32,25,'#ffcd6bdd','#efaf49a5','#df963832','#88411100'))
  shape(d,grad(-2,-54,-1,-9,'#210f05de','#30140859','#59351800','#6a3b0a00','#2d190959'))
  shape('M-16 -44 C-11 -38 -12 -34 -13 -31 C-17 -22 -11 -16 -12 -6 L-20 -2 Z','#3e240a5c')
  shape('M6 -43 C9 -39 11 -35 10 -30 C14 -21 7 -18 13 -11 L9 -14 Q13 -6 11 0 L20 -2 L20 -50 Z',grad(7,-25,14,-25,'#522a0a00','#3f190881','#23130680'))
  shape('M-14 -23 C-15 -31 -9 -40 -2 -37 C-7 -37 -10 -33 -10 -28 Q-10 -24 -14 -23',grad(-14,-33,-7,-26,'#fff49c47','#f4c05312'))
  shape('M-14 -15 C-11 -12 -3 -11 5 -13 L1 -11 Q11 -13 14 -17 L19 -1 L-19 1Z',grad(-3,-15,1,0,'#55270212','#34180474','#301e0788'))
  // Variations in trunk colour follow the grain and the curve of the lit side.
  for(const [x,y,w,h,angle,col] of [[-11,-29,1.35,3.7,.26,'#fff6a479'],[-8.9,-33.5,1.05,1.4,.6,'#fff59a7b'],[-3,-35,4,1.9,-.22,'#f4c95e46'],[-12,-25,.8,1.03,.21,'#ffec967d'],[-10,-17,1.24,2.6,-.08,'#ffd97352'],[6,-32,1.3,3.1,-.3,'#fac1543b'],[5,-14,1.9,.85,-.4,'#f1b84f63']]){
   at(x,y,angle,w,h,()=>ellipse(0,0,1,1,rad(0,0,1,col,col.slice(0,7)+'00')))
  }
  for(let [x,y,h,r] of [[-13,-22,5,.07],[-9,-41,4,-.18],[-9,-17,3,.25],[-5,-12,3,.52],[7,-36,2.6,-.19],[11.5,-21,4,.02],[-1,-38,2,.31],[3,-13,2.8,-.66],[10,-15,4,-.11]]){
    at(x,y,r,1,h/5,()=>{
     shape('M0 0 Q-1 2.3 0 5 Q-1.8 3 -.9 .9Z','#421905af')
     shape('M0 0 Q-.4 3 .8 5 Q-1.1 4.2 0 0','#ffc25c9c')
    })
  }
  shape('M-16 -40 Q-10 -33 -2 -34 L-4 -33 C5 -33 10 -39 13 -43 L16 -59 L-18 -59 Z',grad(1,-39,0,-33,'#241305a3','#6434096c','#6d3a0c00'))
  line('M-14 -12 Q-11 -8 -4 -8.8 M0 -8.8 Q7 -8.9 13 -14','#ffb53d78',.77)
  line('M-15 -13 Q-12 -10 -8 -10.2 M0 -9.6 Q8 -10 13 -15.2','#4019019e',1.06)
 })
 shape(d,null,'#170e06',1.28)
}
function roots(){
 let p='M-24 1 Q-23 -1 -19 -2 C-15 -3 -14 -6.8 -14 -10 C-11 -8 -12 -5 -9 -5 L-10 -7 Q-5 -5 -3 -1 Q2 -2 4 -5 L4 -3 Q9 -3 12 -10 C13 -7 15 -3 21 -1 Q23 0 22 1.3 L17 1.7 L15 3 L11 2 Q7 1.9 4 2.9 Q2.2 4 -3 3 Q-7 4.4 -11 3 L-15 3.5 L-18 2Z'
 shape(p,grad(0,-8,0,4,'#99551b','#a7621b','#6e3c11','#3f230b','#291807'),'#1e1208',1.35)
 state(()=>{g.clip(new P(p))
 shape('M-21 -.7 Q-12 -2 -14 -10 L-11 -7 Q-9 -4 -16 2 Z M-11 2 C-9 -2 -8 -2 -10 -6 Q-7 -7 -4.6 -2 Q-8 -1 -9 3Z M1 -2 Q4 -4 10 -6 L6 -.3 L4 -1 L2 2Z',grad(-12,-7,-9,1,'#ffbe4d','#d58825','#a66b21'))
 shape('M-14 2 L-8 -3 Q-11 2 -12 3 M-2 4 Q-3 -1 4 -4 Q1 -1 1 4 M11 -6 Q13 .2 19 2 L14 5 L12 3Z','#422408ab')
 line('M-17 -.7 Q-14 -2 -13 -5.4 M-9.5 0 Q-9 -1.8 -7.4 -2.1 M6 -1 Q8 -3 10 -3.3','#eeb862bd',.84)
 })
}
function apron(){
 const d='M-10 9 Q-13 3 -16 -7 L-10 -4 L-9 -10 L-3 -7 L6 -10 L5 -6 L14 -8 L10 1 L14 -.5 Q11 3 10.8 10 L8 8 Q8.1 13 4 14 L2 11 Q-1 16 -5 15 L-4 12 L-9 15 L-9 10 L-13 12 L-12 8 L-16 8 L-14 3Z'
 shape(d,grad(-12,0,10,3,'#392303','#9c5d13','#af711f','#68370b','#361803'),'#1a1004',1.43)
 shape('M-14 -5 Q-9 0 -9 8 Q-8 6 -8 2 L-6 7 Q-7 -1 -14 -5 M-9 -8 Q-3 -3 -3 8 Q-1 4 -4 -3 Z M-1 2 Q-1 6 -2 11 Q2 7 3 -.5Z',grad(-3,-4,-1,11,'#824208','#ffbe4d','#995410'))
 shape('M-2 6 L2 -5 Q6 0 10 -4 Q4 .5 5 5 L7 4 L3 11 L4 4 L1 8Z','#442b0aaf')
 line('M-9 3 Q-8 5 -6 8 M-5 -3 Q-3 1 -4 4 M-2 8 L-3 11 M5 6 L4 9','#ffcf5baa',.85)
}
function init(){
 for(let n=0;n<3;n++)part(['fan','shade','skirt'][n],-29,-35,58,48,()=>palmFan(n))
 part('spear',-8,-33,22,38,spear);part('collar',-19,-14,37,35,apron)
 part('foot',-30,-13,34,19,foot);part('trunk',-22,-62,44,68,trunk)
 part('roots',-26,-14,52,22,roots)

 initFibre()
 initFX()
}
function softFace(f,blink,hold){
 const tip=.28*f
 for(const near of [true,false]){
  const side=near?1:-1
  const x=near?-2.75+tip:7.42+tip
  const y=(near?-.57:-2.38)+.46*f
  at(x,y,near?-.19:-.15,near?1:.758,near?1:.807,()=>{
   const w=1-.095*f,h=1-.14*f
   const dy=f*.22
   const lidY=-5.94+3.42*f
   const r=side*.455*f
   at(0,dy,0,w,h,()=>{
    let slant=xx=>lidY+xx*r
    let upper=new P()
    upper.moveTo(-6,slant(-6));upper.quadraticCurveTo(-.88,lidY-.9*f,6,slant(6));upper.lineTo(6,7);upper.lineTo(-6,7);upper.closePath()
    if(blink<.985)state(()=>{
      g.clip(upper)
      const drop=1.04*blink
      at(0,drop,0,1,1-.962*blink,()=>{
       const pit='M-3.27 -.27 C-3.17 -2.7 -2.07 -4.61 -.17 -4.63 C1.88 -4.68 3.18 -2.5 3.15 -.05 C3.21 2.43 1.92 4.46 .24 4.49 C-1.69 4.58 -3.31 2.42 -3.27 -.27Z'
       ellipse(-.04,.26,4.22,5.54,rad(0,.21,5.45,'#471c0789','#6e3209a9','#66270000'))
       shape(pit,grad(.03,-4.6,.03,4.5,'#130d03','#1b1003','#291707'),'#170f03',.45)
       ellipse(-.94,-1.78+1.02*f,1.005,1.155,'#fffce2',null,0,.06)
       line('M-1.71 4.41 Q-.16 5.41 1.54 4.41','#ffd48180',.46)
      })
    })
    if(f>.08&&blink<.99)state(()=>{
     g.globalAlpha*=smooth((f-.08)/.68)*(1-blink)
     let top=new P()
     const from=near?-5.13:-3.33,to=near?3.65:4.66
     top.moveTo(from,slant(from)+.05);top.quadraticCurveTo(-.42,lidY-.57*f,to,slant(to)+.1)
     shape(top,null,'#2a1604',1.18)
    })
    if(blink>.38)state(()=>{
     g.globalAlpha*=smooth((blink-.38)/.53)
     line('M-3.1 .42 Q-.3 2.22 3.12 .27','#301704',1.23)
    })
   })
  })
 }
 // At full effort keep the original V8 lip exactly. The smile closes independently of the eyelids.
 if(f<.61){
  const a=smooth(f/.61),mix=(x,y)=>x+(y-x)*a
  at(mix(2.05,4.25),mix(4.6,5.48-.6*f),mix(-.068,-.115),mix(1,.78+.22*f),mix(1,.89),()=>{
   const lip=new P()
   lip.moveTo(mix(-6.1,-2.9),mix(-.12,.41))
   lip.quadraticCurveTo(mix(.34,.23),mix(4.3,-.88-hold*.55),mix(6.58,3.18),mix(-.54,-.51))
   if(a<1)state(()=>{g.globalAlpha*=1-a;g.translate(0,.74);shape(lip,null,'#ffda8391',.78)})
   shape(lip,null,'#351905',mix(1.26,1.04))
  })
 }else if(f>.015)state(()=>{
   g.globalAlpha*=smooth(f/.61)
   at(4.25,5.48-.6*f,-.115,.78+.22*f,.89,()=>{
    const lip=new P();lip.moveTo(-2.9,.41);lip.quadraticCurveTo(.23,-.88-hold*.55,3.18,-.51)
    shape(lip,null,'#351905',1.04)
   })
 })
}
function initFibre(){
 const ink='#35200c'
 function reed(path,w,lit,strip){
  line(path,'#452c11',w)
  line(path,grad(0,0,0,24,'#70461d',[.44,lit],[1,lit]),w*.54)
  if(strip)line(strip,'#f6d78e',.68)
 }
 part('fibreDrape',-7,-4,26,49,()=>{
  const d='M-5 -1 Q1 -2 6 1 C12 5.4 15.3 15.2 13.6 23 Q12.35 18.48 11.1 17.2 C13.8 24.11 10.38 29.87 13.15 35.7 Q9.88 33.5 9.29 28.8 C8.23 33.62 10.6 37 9.7 41.73 C8.1 36.5 5.76 35.04 5.5 29 Q3.2 32.72 4.28 37.55 Q.28 33.42 1.48 24.17 L-.48 27.91 Q-2.36 21 -.95 15 Q-3.62 18.11 -3.13 21.87 C-5.39 17.5 -2.73 8.93 -5 -1Z'
  shape(d,grad(4,1,7,39,'#573515','#926027','#b98639','#90602b','#d19a45'),ink,1.27)
  state(()=>{
   g.clip(new P(d))
   shape('M-4.4 2 Q3.6 9.7 1.8 18.9 Q1.95 12.53 .38 11.67 C1.34 22.52 -2 24.01 .69 28.16 L-6.7 27Z M4.5 5 C13 11 10.3 24.5 11.86 29.01 Q8.78 27.9 8.11 16.41 Q7.21 20.7 6.21 22.54 Q8.76 11.53 4.5 5Z M2.8 21 Q2.9 27.62 5.9 33.17 L4.54 39.14 L1.7 34.74 Q.71 28.1 2.8 21Z','#603b19b3')
   shape('M.52 3 Q6.71 8.89 5.23 19.61 L4 15.19 C5.65 26.07 2.04 27.18 4.76 33.24 Q.4 29.14 2.41 18.51 C2.99 11.32 1.68 8.45 .52 3Z M8.02 5.11 Q13.25 11.38 12.69 19.31 Q11.31 12.14 8.02 5.11Z M7.27 20.82 Q6.7 29.42 9.67 37.77 Q4.41 31.38 7.27 20.82Z',grad(1,5,7,38,'#996229','#edc369','#c68a3d','#f2c968'))
   line('M1.5 8.62 Q4 13.52 2.87 20.63 M6.76 24.37 Q6.14 29.32 8.97 35.56 M10.56 12.11 L11.76 16.64','#e6bb69',.8)
  })
  state(()=>{g.clip(new P(d));shape(d,grad(0,3,0,19,'#3e1f0bab','#532a0e00'))})
  reed('M8.9 6 C16.62 12.81 11.98 23.25 15.84 28.32',1.49,'#d7ae5d')
  reed('M4.72 22.15 Q2.81 36.49 6.69 41.77',1.34,'#d6a35d')
 })
 part('fibreBlade',-6,-3,22,40,()=>{
  const d='M-4 -.61 C-1.51 3.34 -3.03 8.93 -1.27 14.38 L.73 11.94 C-.22 19.3 .82 21.8 2.32 24.6 Q2.1 21.1 3.43 18.17 C3.45 25 3.43 31.18 7.27 34.36 Q6.07 29.4 7.9 22.1 Q8.04 26.1 10.44 28.37 C8.95 21.67 12.11 16.71 9.25 10.89 Q11.9 13.1 12.4 17.11 C13.47 8.9 6.88 3.48 5.18 .05Z'
  shape(d,grad(-1,1,4,32,'#6b451b','#c6933e','#d8ae5c','#b58032','#daae56'),ink,1.02)
  state(()=>{
   g.clip(new P(d))
   shape('M-2 .31 Q4.85 5.47 2.74 16.33 L2.15 13.13 Q1.98 15.72 .91 18.08 C2.08 10.5 -.02 7.87 -2 .31Z M5.89 10.29 C8.24 18.2 3.4 24.61 6.8 33.6 C6.16 29.45 8.22 23.52 8.31 18.93 Q8.9 11.66 5.89 10.29Z M7.02 3.11 Q12.03 7.32 11.88 14.2 L8.9 9.27Z','#eec477')
   shape('M2.14 1.94 C3.27 5.48 7.45 9.12 4.29 21.68 C4.13 17.39 4.09 12.68 2.14 8.18Z M9.11 12.01 Q11.36 14.41 9.86 24.68 L9.22 25.31 Q8.14 20.32 9.11 12.01Z M1.61 10.07 C-.92 11.6 2.68 22.16 1.57 23.1 L-.63 24.7 L-2.49 9.13Z','#855524b8')
   line('M-.2 3.46 Q2.13 6.21 2.41 10.74 M6.88 16.21 Q5.33 23.35 5.82 26.4','#f2d382',.92)
  })
  state(()=>{g.clip(new P(d));shape(d,grad(0,3,0,17,'#3a240db0','#70430900'))})
  reed('M9.12 9.74 C13.34 16.86 9.89 23.7 13.1 25.12',1.27,'#ebc576')
 })
 part('fibreThread',-6,-3,21,42,()=>{
  reed('M-3.5 -.36 Q2.38 8.25 -.23 16.35 C-1.92 22.13 2.06 24.3 .82 29.25',2.11,'#bb8c41','M-.16 16.65 Q-1 19.76 .24 22.44')
  reed('M-1.45 -.25 C8.86 10.15 .63 18.79 3.51 27.69 C5.17 32.79 4.15 35.13 6.89 37.33',1.68,'#deb466','M2.95 13.68 Q2.4 17.7 2.75 21.3')
  reed('M2.49 .02 C11.97 9.87 5.24 20.61 9.17 29.88 Q9.72 31.86 11.98 32.48',1.27,'#dca352')
  shape('M-3.55 -.46 Q-2.36 5.11 -.11 12.86 Q.26 9.32 3.1 10.15 Q4.07 3.81 1.12 -.31Z',grad(0,0,1,12,'#583316','#ab7b38','#ecbd66'),'#402511',.89)
 })
 part('fibreFray',-9,-3,19,23,()=>{
  const d='M-7 -.41 Q-3.19 4.44 -5.31 11.91 Q-2.71 10.91 -1.82 7.92 Q-.63 12.66 -.99 16.35 Q2.39 12.6 2.33 7.21 Q4.39 8.78 5.04 12.64 Q6.23 8.76 5.34 4.32 L7.63 7.55 L5.38 .14Z'
  shape(d,grad(1,1,0,16,'#522e11','#b37b32','#d9a656','#ab7231'),ink,.94)
  shape('M-4.39 1.41 Q-1.49 3.75 -3.79 9.4 Q-3.18 4.38 -4.39 1.41Z M-.98 1.8 Q2.6 5.1 .27 12.54 Q.81 6.38 -.98 1.8Z M2.91 3.41 Q4.95 4.64 4.72 8.07Z','#daaa64')
  reed('M3.01 2.79 Q6.24 9.15 3.67 13.71 L4.34 16.66',1.32,'#deb355')
 })
}
function initFX(){
 part('frond',-13,-12,26,21,()=>{
   const d='M-.1 6.3 C-2.5 3.1 -7.9 4.3 -10.4 .6 Q-11.9 -2.1 -7.4 -1.7 C-11.2 -7.2 -8.9 -8.4 -4.46 -5.56 Q-5.17 -10.2 -3.5 -10.27 Q-1.76 -10.56 -.48 -6.5 C.09 -11.2 4.54 -12.72 4 -5.25 Q8.91 -10.13 8.16 -6.1 Q8.07 -4.01 6.8 -2.21 C13 -4.74 12.06 -.11 8.01 1.96 Q5.7 3.19 3.82 3.51 Q1.18 4.14 -.1 6.3Z'
   shape(d,grad(-4,-10,2,5.6,'#e6f879','#b9e735','#81bd20','#4c9218','#285818'),'#1c350c',1.22)
   state(()=>{
     g.clip(new P(d))
     shape('M0 6 L-10.6 -7.4 Q-8.9 -7.7 -4.46 -5.56Z M.2 5.9 L-3.8 -10.4 Q-2.4 -11.4 -.49 -6.5Z M.1 6 Q3.42 -10.18 3.88 -11.6 L4.13 -5.2Z M.22 6 L8.8 -7.83 Q8.65 -4.05 6.75 -2.16Z M0 6 L11.8 -1.6 L11.6 6Z M.1 6.1 Q-4.26 2.85 -10.86 .5 L-9 5Z',grad(2,-10,-1,5,'#5998058a','#468918a3','#245618df'))
     shape('M-9.7 -1.48 Q-6.1 -.85 -1.39 3.82 Q-8.62 .95 -9.7 -1.48Z M-8 -6.21 Q-5.8 -5.4 -1.3 2 Q-6.92 -3.2 -8 -6.21Z M-3.67 -9.5 Q-1.6 -8.14 -1.17 -1.23 Q-3.31 -5.12 -3.67 -9.5Z M.18 -2.1 Q-.17 -8.7 2.64 -9.94 Q2.29 -6.25 .18 -2.1Z M1.24 .3 Q4.87 -6.14 7.24 -6.88 Q5.8 -3.7 1.24 .3Z',grad(-5,-9,3,2,'#fff8a2','#e7ff88','#d2f26566'))
     shape('M-12 .23 Q-5.5 1.43 -1.3 4.37 L-.49 1.76 L.04 4.25 Q6.49 -.5 11.84 -.57 L10.6 7.68 L-12 7.41Z','#22581254')
   })
   line(d,'#203609',1.14)
   line('M-1.3 4.6 Q.14 5.78 1.82 3.94','#f4ed70',.68)
 })
 part('petiole',-12,-2,15,10,()=>{
   const branch='M.08 -.45 C-.96 3.13 -3.72 6.18 -9.71 5.01'
   line(branch,'#223b12',2.19);line(branch,'#a7c72c',1.04)
   line('M-.43 -.09 Q-1.31 2.86 -4.47 4.34','#ffe884',.49)
 })
 part('tail',-50,-14,54,28,()=>{
   shape('M-48 4 Q-30 6 -22 -3 C-15 -9 -6 -11 .9 -8 Q-8 -9 -20 0 C-28 6 -38 7 -48 4Z M-32 8 Q-18 7 -13 4 Q-7 1 .7 4 C-8 3 -17 11 -32 8Z',grad(-46,0,-2,0,'#fbffee00','#efffd284','#fcffedc9','#efffeb55'))
   line('M-42 1 C-27 4 -24 -7 -14 -7',grad(-42,1,-14,-7,'#e8ffcf00','#ffffe1','#ffffeb75'),.85)
 },3)
 part('eddy',-24,-16,43,32,()=>{
   shape('M-19 8 C2 18 16 7 14.1 -1.2 C12.61 -9.85 5.3 -13.16 -2.47 -12.37 Q9.2 -15.21 14.58 -7.04 C22.6 6.43 5.72 21.43 -19 8Z',grad(-18,8,15,-2,'#e6f7bb40','#ffffdfed','#faffff','#e1fffa'))
   shape('M-21.8 7.1 Q-6 10.5 2.23 7.4 Q14.5 3.7 11.8 -4.4 C18.1 6.68 1.6 14.9 -21.8 7.1Z',grad(-21,6,12,-4,'#fbffda00','#edffcdcf','#fafed9'))
   line('M-10.7 -9 C-5.5 -14.3 2.5 -14.99 7.3 -13.29','#efffd1c7',.87)
   line('M-18.7 11.1 Q-13.4 13.97 -8.1 14.04','#fffed4bb',.77)
 },3)
 part('glow',-18,-18,36,36,()=>ellipse(0,0,17,17,rad(0,0,17,'#f7ffb8d9','#daff885a','#b6ffc700')),2)
 part('gustRing',-20,-17,40,34,()=>{
   shape('M-9 -11.6 C-17.5 -8.3 -17.7 3.42 -9.32 8.11 Q-3.7 11.32 6.14 10.41 C-11 17.73 -26.3 -3.21 -9 -11.6Z M8.1 -9.32 Q16.1 -3.18 11.7 4.8 Q10.1 9.12 7.07 11.65 C18.21 7.5 19.62 -11.66 2.12 -12.6 Q-1.3 -12.83 -5 -11.62 Q3.14 -12.26 8.1 -9.32Z','#fffedd')
   line('M-16 -6 Q-19 1.8 -12 8.27 M14 -8.7 Q17.45 -6.1 17.11 -1.02','#d6ff9a',1.35)
 },3)
 part('leaflet',-6,-4,12,8,()=>{
   shape('M-4.87 .96 C-4.07 -2.7 .28 -3.65 4.82 -1.27 Q1.92 3.8 -4.87 .96Z',grad(-.24,-2.39,1.16,1.44,'#fcff99','#bde22b','#62961d'),'#305416',.69)
   line('M-4.19 .96 Q-1.82 -.47 2.48 -.78','#f8ff89',.55)
 },4)
 part('launchSwish',-20,-19,40,38,()=>{
   shape('M-18 7 Q-10 -19 13 -12 C3 -12 -9 -6 -18 7Z M-13 10 Q-6 -8 18 -6 Q-3 -4 -13 10Z',grad(-17,7,14,-11,'#bbf95c00','#fbffac','#fffff3'))
 },3)
}
function leafFan(x,y,phase,size,open,tilt,pressure,roll=0){
 const turn=.71+.28*sin(phase)+tilt*.52-.29*pressure
 const spread=(.61+.39*open)*(.9+.1*cos(phase*1.53))*(1+.12*pressure)
 const reach=(.87+.13*open)*(1+.042*sin(phase*2.2))*(1-.14*pressure)
 const a=turn-.12*sin(phase+.32),px=-4.68,py=3.3
 at(x,y,roll,size,size,()=>{
  use('petiole',px,py,a-.34+.29*sin(phase-.87),.82,.79+.11*sin(phase))
  at(px,py,turn,spread,reach,()=>use('frond',0,-5.57))
 })
}
// Static seed portrait. Runtime poses, wind and firing use the same hinge positions in WindmillArt.h.
function cardPose(){
 const t=0,wave=0,roll=0,breath=0,power=0,back=0,settle=0,start=0,cx=-4.2,cy=-59
 const curl=0,a0=-.014,full=true
 const tier=(n,ofs,age)=>{
   const a=[]
   for(let j=0;j<n;j++){
    const th=a0+ofs+j*TAU/n,side=sin(th),dep=cos(th),d=(dep+1)/2
    const wind=0
    let u=sin(wave*.999+th*2),tilt=sin(th+curl)
    let xx=(age?27.5:18)*side+(age?2:-1.5)+.9*u+power*(2*side+1.3*dep)
    let yy=age?-8.8+dep*4.5+1.85*tilt+1.25*u:-20.25-dep*3.65+2.95*side+.91*u
    yy+=power*(side*4.7+dep*1+wind*4)+2.3*start+1.6*curl
    const lean=age?-.57*tilt-.07+curl+wind*.36:tilt*1.08-.04+curl+wind*.4
    const w=age?.76+.12*d:.80+.115*d
    const h=age?1.02-.105*d:.93+.04*d
    let height=h+.032*u+.017*back-.049*start
    let width=w+.03*sin(wave+th)-.07*power
    if(full){
     const over=smooth((dep+.2)/1.17),mid=1-smooth((abs(side)-.13)/.78)
     if(age){
      // Keep the near tips off the eyes while letting the lateral fronds reach down.
      xx+=3.65*side
      const lift=power*(.68+.32*over)*smooth((side+.46)/.60)
      yy-=.88+over*mid*3.85+3.95*lift
      width*=1.24
      height*=1.20-.17*over*mid
     }else{
      xx+=3.25*side
      yy+=3.8+2.2*dep*dep
      width*=1.24
      height*=1.17
     }
    }
    a.push({id:j,xx,yy,dep,side,d,lean,width,height,age,th})
   }
   return a.sort((a,b)=>a.dep-b.dep)
  }
 const inner=tier(3,.08,0),outer=tier(3,1.22,1)
 fibreBack(t,cx,cy)
 use('foot',-10,-1,.16+.063*breath,.66,.57);use('foot',11,-.4,-.22-.04*breath,-.56,.6)
 state(()=>{
  g.transform(1,0,-(cx+3)/58,(-cy-3)/55,0,0)
  use('trunk')
  at(-.41+.38*power,-23.65+.13*breath,.011*breath+.014*back,.945,.988,()=>softFace(0,0,0))
 })
 use('roots')
 at(cx,cy,0,1,1,()=>{
  fibreFront(t)
  use('collar',-1,1,.046*breath+.024*back,1,.98)
  function stalk(q){
   let {xx,yy,side,age}=q
   let rootX=side*4-1,rootY=1.6
   let stem='M'+rootX+' '+rootY+' Q'+((xx-rootX)*.37+rootX)+' '+(yy*.78-(age?8:2.3))+' '+xx+' '+yy
   line(stem,'#17200b',age?3.9:3.55)
   line(stem,grad(0,1,xx,yy,'#563413','#899121','#50820f'),age?2.65:2.22)
   line(stem,'#e2ec5985',.62)
  }
  function blade(q){
   let {xx,yy,dep,side,d,lean,width,height,age,th}=q
   if(age){
    let w=.86+.14*smooth((dep+.82)/1.25)
    g.save();g.translate(xx,yy);g.scale(w,w);g.translate(-xx,-yy)
    use('skirt',xx,yy,lean,width, -height*(.94+.08*side));g.restore()
   }else{
    let dark=smooth(.44-.36*dep+.15*side)
    use('fan',xx,yy,lean,width,height)
    if(dark>0)use('shade',xx,yy,lean,width,height,dark)
   }
  }
  if(full){
   // Small, darker folded blades fill the gaps between the long stalks.
   for(const side of [-1,1]){
    let r=side*(1.22+.055*sin(wave+side)+.07*power*sin(roll+side))
    use('shade',-1.4+side*3.2,-.38,r,.63,.83+.026*breath)
   }
  }
  for(let q of outer){stalk(q);blade(q)}
  use('spear',-2,1,.05*sin(wave-.3)+.17*back*.23+power*.21,.92,1.39)
  for(let q of inner){stalk(q);blade(q)}

 })
}
function fibrePose(){return {left:.094-.065*sin(.84), right:-.13+.06*cos(.09),leftNear:.074-.055*sin(.12), rightNear:-.19+.042*sin(.68),wisp:-.058*sin(.9)-.053*sin(.92),short:.036*sin(.75)}}
function fibreBack(t,cx,cy){
 const p=fibrePose(t),w=TAU*t/1.6
 // Fine outer strands move a little later and farther than their heavier neighbours.
 use('fibreThread',cx-15.74,cy+8.74,.102+.57*p.wisp+.025*sin(w-.68),-1.05,.968)
 use('fibreThread',cx+14.16,cy+7.14,-.102+.7*p.wisp,1.04,.918)
 use('fibreBlade',cx-14.59,cy+5.91,.06+p.left*.73,-1.05,.985)
 use('fibreBlade',cx+12.38,cy+6.04,-.072+p.right*.67,1.01,1.023)
 use('fibreDrape',cx-12.37,cy+3.46,-.02+p.left*.77,-1.04,.996)
 use('fibreDrape',cx+10.86,cy+3.6,.044+p.right*.86,1.02,.903)
 use('fibreThread',cx-12.5,cy+9.15,.088+.46*p.wisp,-1.05,.916)
 use('fibreThread',cx+11.53,cy+7.88,-.033+.68*p.wisp,1.12,1.003)
}
function fibreFront(t){
 const p=fibrePose(t)
 use('fibreBlade',-12.04,6.34,p.leftNear*.68,-.945,.883)
 use('fibreBlade',11.88,6.72,p.rightNear*.67-.058,.91,.831)
 use('fibreThread',-11.1,7.1,.023+p.leftNear*.83,-.87,.794)
 use('fibreThread',12.03,7.48,p.rightNear*.76-.068,.85,.682)
 use('fibreFray',-7.7,9.34,p.short+.17,-.91,.951)
 use('fibreFray',4.5,8.31,p.short-.159,.94,.861)
}

// Short local expression variants. Blink independently of effort so the mouth
// cannot return to the idle smile in the middle of an attack.
function paint(){
 init()
 for(const [i,f] of [0,.2,.4,.6,.84,1].entries()){
  for(const [k,lid] of [0,.38,.72,1].entries()){
   part('face'+(4*i+k),-10,-10,23,19,()=>softFace(f,lid,i===5?1:0))
  }
 }
 part('stem',-2.5,-3,37,6,()=>{
  line('M0 0 L32 0','#17200b',3.9)
  line('M0 0 L32 0',grad(0,0,32,0,'#6e5419','#899121','#50820f'),2.58)
  line('M0 -.46 L32 -.46','#e2ec5985',.66)
 })
 for(const [i,color] of ['#ebffd2','#fffda4'].entries()){
  part('arc'+i,34,-18,9,36,()=>{
    g.beginPath();g.arc(0,0,40,-.40,.40)
    g.strokeStyle=color;g.lineWidth=i?1.19:1.46;g.stroke()
  })
 }
 part('debris',-7,-4,14,8,()=>{
  shape('M-6 0 Q0 -5.9 6 .4 Q-.4 5.4 -6 0Z',grad(0,-3,0,3,'#c6ed40','#7ebb1f','#329035'),'#497219',.62)
  line('M-5 -.2 Q-1 -1 3 -.2','#dcef70',.58)
 })
 return store
}

// The second cell is a projectile fallback if the articulated atlas is absent.
function portrait(){
 const card=makeCanvas(624,512)
 g=card.getContext('2d');pen()
 at(256,476,0,4,4,cardPose)
 leafFan(573,56,.94,3.4,1,0,0)
 return card
}
module.exports={paint,portrait}
