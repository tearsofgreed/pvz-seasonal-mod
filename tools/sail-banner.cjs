// Rebuild with Node and @napi-rs/canvas. The atlas stores independent parts,
// in logical pixels at 2x. The game poses the arms and bends the fabric live.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createCanvas} = require('@napi-rs/canvas');
const W=288, H=184, scale=2;
const canvas=createCanvas(W*scale,H*scale);
const c=canvas.getContext('2d');
c.scale(scale,scale);
c.lineJoin='round'; c.lineCap='round';

function rod(p){
 const at=h=>({x:p.x,y:p.y+h});
 return {top:at(-57),bottom:at(49),at};
}
function line(c,pts,color,w=1){
 c.beginPath(); c.moveTo(pts[0].x,pts[0].y);
 for(const p of pts.slice(1)) c.lineTo(p.x,p.y);
 c.strokeStyle=color; c.lineWidth=w; c.stroke();
}
function poly(c,pts,fill,stroke,w=1){
 c.beginPath(); c.moveTo(pts[0].x,pts[0].y);
 for(const p of pts.slice(1)) c.lineTo(p.x,p.y);
 c.closePath(); c.fillStyle=fill; c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function dot(c,p,r,color){
 c.beginPath(); c.arc(p.x,p.y,r,0,2*Math.PI); c.fillStyle=color;c.fill();
}
function ring(c,p,r){
 dot(c,p,r+.6,'#331b12');dot(c,p,r,'#c07b2b');dot(c,p,r*.68,'#ffdb72');dot(c,p,r*.42,'#553119');
 dot(c,{x:p.x-r*.45,y:p.y-r*.61},r*.21,'#fff7bd');
}
function staff(c,p){
 const {at,top,bottom}=rod(p);
 function stripe(a,b,x,col,w){line(c,[{x:p.x+x,y:p.y+a},{x:p.x+x,y:p.y+b}],col,w)}
 c.save();c.lineCap='round';c.lineJoin='round';
 line(c,[top,bottom],'#1d1411',7.5);
 stripe(-57,49,0,'#995121',4.9);stripe(-56,48,1.4,'#69321a',1.4);
 stripe(-55,48,-1.15,'#efb565',1.45);stripe(17,29,-1.15,'#d78a3a',1.2);
 for(const h of [-51.8,44.5]){
   stripe(h-2,h+2,0,'#2e1f16',8.3);stripe(h-1.4,h+1.4,0,'#c77a25',6.1);
   stripe(h-1.3,h+.4,-1.1,'#ffdc79',2.5);
 }
 // Brass ferrules and leather grip. The original flag fingers are drawn last.
 stripe(-10,10,0,'#241611',8.3);stripe(-9.8,9.9,0,'#64412b',5.55);
 for(let h=-10;h<=9;h+=3.8)line(c,[{x:p.x-2.4,y:p.y+h-1},{x:p.x+2.4,y:p.y+h+1}],'#af7944',1.16);
 stripe(-11,-10,0,'#efb752',5.2);stripe(9.5,10.5,0,'#efb752',5.2);
 ring(c,top,4.7);ring(c,bottom,3.45);
 c.restore()
}
function skull(c,x,y){
 c.save();c.translate(x,y);c.scale(.8,.8);
 const bone='#fff2c2',shadow='#d1aa72',black='#153036';
 function path(d,fill,stroke,w=1.6){
  c.beginPath();d(c);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 for(const side of [-1,1]){
   c.save();c.rotate(.68*side);
   path(g=>{g.moveTo(-24,-2.9);g.bezierCurveTo(-28,-10,-35,-4,-31,0);g.bezierCurveTo(-34,5,-28,9,-24,2.9);
    g.lineTo(24,2.9);g.bezierCurveTo(29,9,35,4,31,0);g.bezierCurveTo(35,-5,28,-9,24,-2.9)},shadow,black,2.1);
   line(c,[{x:-27,y:-1},{x:27,y:-1}],bone,2.9);c.restore()
 }
 path(g=>{g.moveTo(-11,10);g.bezierCurveTo(-27,8,-22,-20,-7,-23);
 g.bezierCurveTo(9,-28,22,-18,20,-3);g.quadraticCurveTo(20,7,12,9);
 g.lineTo(10,18);g.lineTo(4,19);g.lineTo(3,15);g.lineTo(2,20);g.lineTo(-4,20);g.lineTo(-5,14);g.lineTo(-6.5,19);g.lineTo(-12,17)},shadow,black,2.5);
 path(g=>{g.moveTo(-10,6);g.bezierCurveTo(-26,2,-18,-18,-7,-21);
 g.bezierCurveTo(7,-25,19,-17,17,-5);g.quadraticCurveTo(17,5,9,7);
 g.lineTo(8,13);g.quadraticCurveTo(0,17,-10,12)},bone);
 dot(c,{x:-9.5,y:-3},5.15,black);dot(c,{x:7.5,y:-6},7.3,black);
 dot(c,{x:8.9,y:-6.9},1.62,'#ffeab4');
 poly(c,[{x:0,y:0},{x:3.4,y:6.3},{x:-2.9,y:6}],black);
 line(c,[{x:-10,y:-19.8},{x:-6,y:-15},{x:-9,y:-14.5},{x:-5.5,y:-11.8}],'#93673e',1.35);
 c.restore();
}

function rect(x,y,w,h,paint){c.fillStyle=paint;c.fillRect(x,y,w,h)}
function shape(pts,fill,stroke,w){
 poly(c,pts.map(([x,y])=>({x,y})),fill,stroke,w);
}
function seam(x,y,x2,y2,col,w){
 line(c,[{x,y},{x:x2,y:y2}],col,w);
}
// Taut web, with brass eyelets and stitched raised binding on both hems.
function banner(){
 c.save(); c.translate(2,2);
 const vertical=c.createLinearGradient(0,0,0,96);
 ['#791d17','#c8462b','#ce5033','#a92b21','#811c1a'].forEach((col,i)=>vertical.addColorStop(i/4,col));
 rect(0,0,256,96,vertical);
 const shade=c.createLinearGradient(0,0,256,0);
 for(const t of [0,.11,.37,.5,.63,.89,1]){
  shade.addColorStop(t,'rgba(52,12,15,' + (.64*Math.pow(Math.abs(t*2-1),2)) + ')');
 }
 rect(0,0,256,96,shade);
 for(const flip of [false,true]){
  c.save();
  if(flip){c.translate(0,96);c.scale(1,-1)}
  rect(0,0,256,10,'#2b1813'); rect(0,2,256,6.3,'#ffdb82');
  rect(0,4,256,2.8,'#8e391a'); rect(0,4.7,256,1.3,'#da822e');
  rect(0,11.3,256,1.4,'#f9d38f');
  for(let x=6;x<251;x+=6)rect(x,14,3,1,'#f3c690');
  c.restore();
 }
 for(const flip of [false,true]){
  c.save();
  if(flip){c.translate(256,0);c.scale(-1,1)}
  shape([[17,48],[30,40],[38,48],[30,56]],'#f4ce87');
  shape([[17,48],[23,45],[23,51]],'#9e492b');
  shape([[42,48],[80,44],[94,48],[80,52]],'#efbc68');
  shape([[58,48],[66,39],[74,48],[66,57]],'#ffecad');
  for(const bottom of [false,true]){
   c.save();if(bottom){c.translate(0,96);c.scale(1,-1)}
   shape([[4,7],[14,15],[47,26],[22,22]],'rgba(58,14,8,.45)');
   shape([[4,7],[47,26],[23,16]],'rgba(255,223,144,.29)');
   shape([[0,1],[24,1],[6,24],[0,24]],'#a7622b','#3f2a1d',1.7);
   seam(1,4,16,4,'#ffdf8e',1.3); seam(16,4,5,16,'#ffdf8e',1.3);
   ring(c,{x:12,y:9},3.8);c.restore();
  }
  rect(0,0,8,96,'#382016');rect(1,2,6,92,'#91512d');rect(5,1,1.6,94,'#ebb453');
  c.restore();
 }
 c.restore();
}
// Both hems gather at the grip and leave only a narrow folded band.
function roll(){
 rect(2,102,256,20,'#2c1613');rect(2,104,256,16,'#82291f');
 for(let i=0;i<3;i++){
  rect(2,104+i*5,256,3,i===1?'#de6333':'#eaac59');
  rect(2,104+i*5,256,1.5,'#ffda8a');
 }
 for(const x of [6,18,232,244]){
  rect(x,102,7,20,'#381d18');rect(x+1,103,4,18,'#a35228');
  rect(x+2,104,1.8,5,'#ffd26d');
 }
}
function sleeve(x,y,cuff){
 c.save();c.translate(x,y);
 for(const [w,col] of [[13.4,'#1d160e'],[10.4,'#58351c'],[7.5,'#684125']])
  seam(7,10,25,10,col,w);
 seam(8,6,23,6,'#8b562c',1.3);
 if(cuff){
  shape([[12,3],[20,2.8],[20,17.2],[12,17]],'#754824','#20170f',1.7);
  seam(14,5,18,5,'#9d6b3b',1.2);
 }
 c.restore();
}
banner();roll();staff(c,{x:272,y:67});skull(c,32,154);
sleeve(70,130,false);sleeve(106,130,true);
rect(144,132,12,7,'#321c10');rect(145,133,10,5,'#cc772c');rect(145,134,9,2,'#ffdc78');
// Folded cloth bound to one pole for selection and almanac views.
c.save();c.translate(172,128);
shape([[1,2],[37,3],[34,46],[25,52],[4,48]],'#8d261c','#241715',2);
shape([[3,6],[12,3],[13,48],[5,46]],'#cf4c2b');
shape([[18,6],[29,6],[26,48],[20,49]],'#c34128');
for(const y of [7,39]){
 rect(2,y,34,6,'#491f15');rect(2,y+1,33,3,'#ffcc6c');
}
c.translate(19,25);c.scale(.55,.55);skull(c,0,0);c.restore();
const dest=process.argv[2]||path.join(__dirname,'../current/art/sail/banner.png');
fs.mkdirSync(path.dirname(dest),{recursive:true});
fs.writeFileSync(dest,canvas.toBuffer('image/png'));
