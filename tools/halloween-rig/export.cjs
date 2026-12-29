'use strict';
// Run "node tools/halloween-rig/export.cjs" from a checkout with
// @napi-rs/canvas 0.1.100 and sharp 0.35.6 installed. No game files are read.
// HWR1 is whitespace-separated ASCII. Matrices map the top-left pixel of
// each trimmed sprite to board coordinates in a 220x220 pose (ground y=202).
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { names } = require('./parts.cjs');
const { select } = require('./wing-fit.cjs');
const actors = {
  count: require('./count.cjs'),
  ghoul: require('./ghoul.cjs'),
  bat: require('./bat.cjs')
};
const dest = path.resolve(__dirname, '../../current/art/halloween-count');
const fps = 25, lengths = { idle:100, cast:100, bite:50, death:80 };
const identity = [1,0,0,1,0,0];
function mul([a,b,c,d,x,y], [e,f,g,h,u,v]) {
  return [a*e+c*f, b*e+d*f, a*g+c*h, b*g+d*h, a*u+c*v+x, b*u+d*v+y];
}
const rect = (x,y,w=1,h=1) => [w,0,0,h,x,y];
const parts = new Map(), wings = {far:[], near:[]};
function sprite(name, image, w, h) {
  if (!parts.has(name)) parts.set(name, {
    name, image, index:parts.size, width:0, height:0
  });
  const p = parts.get(name);
  p.width = Math.max(p.width, Math.ceil(w*2));
  p.height = Math.max(p.height, Math.ceil(h*2));
  return p;
}

// Record Canvas transforms in drawing order. Paint calls are tiny mouth
// shapes (quantized by jaw angle), the masked lip and the shadowed neck.
class Pose {
  constructor(role) {
    this.role = role;
    this.matrix = identity;
    this.stack = [];
    this.globalAlpha = 1;
    this.draws = [];
  }
  save() { this.stack.push([this.matrix,this.globalAlpha]); }
  restore() { [this.matrix,this.globalAlpha] = this.stack.pop(); }
  translate(x,y) { this.matrix = mul(this.matrix,rect(x,y)); }
  rotate(r) {
    const c = Math.cos(r), s = Math.sin(r);
    this.matrix = mul(this.matrix,[c,s,-s,c,0,0]);
  }
  scale(x,y) { this.matrix = mul(this.matrix,rect(0,0,x,y)); }
  place(part,x,y,w,h) {
    this.draws.push({part, matrix:mul(this.matrix,rect(x,y,w,h)), alpha:this.globalAlpha});
  }
  drawImage(image,x,y,w,h) {
    const name = names.get(image);
    assert(name, 'Unregistered image in '+this.role);
    this.place(sprite(name,image,w,h),x,y,w,h);
  }
  paint(key,x,y,w,h,angle,draw) {
    const bucket = Math.round(angle*22), distance = Math.abs(angle*22-bucket);
    const p = sprite(this.role+'-'+key+'-'+(bucket+24),null,w,h);
    if (!p.image || distance < p.distance) {
      const c = createCanvas(Math.ceil(w*4),Math.ceil(h*4)), g = c.getContext('2d');
      g.scale(c.width/w,c.height/h);
      g.translate(-x,-y);
      draw(g);
      p.image = c;
      p.distance = distance;
    }
    this.place(p,x,y,w,h);
  }
  wing(far,points,render) {
    const draw = { matrix:this.matrix, alpha:this.globalAlpha };
    wings[far?'far':'near'].push({points,render,draw});
    this.draws.push(draw);
  }
}

function fitWings() {
  for (const [side,samples] of Object.entries(wings)) {
    const {poses,error} = select(samples);
    const keys = poses.map(({render},i) => {
      // render() reuses a scratch buffer, so retain each selected key once.
      const src = render(), c = createCanvas(src.width,src.height);
      c.getContext('2d').drawImage(src,0,0);
      return sprite('bat-'+side+'-wing-'+i,c,c.width/4,c.height/4);
    });
    for (const {draw,best} of samples) {
      draw.part = keys[best.index];
      draw.matrix = mul(mul(draw.matrix,best.matrix),rect(-13,-80,94,157));
    }
    console.log(side+' wing: '+keys.length+' key poses, maximum joint error '+error.toFixed(3)+'px');
  }
}

function raw(image) {
  const {width,height} = image;
  const c = createCanvas(width,height), g = c.getContext('2d');
  g.drawImage(image,0,0);
  return sharp(Buffer.from(g.getImageData(0,0,width,height).data),
               {raw:{width,height,channels:4}});
}

// Tint only the transformed forms. Keep alpha untouched for runtime opacity,
// hit feedback and fading. No copy of the body is needed per effect state.
async function prepare(p) {
  const {width:W,height:H} = p;
  const pixels = await raw(p.image).resize(W,H,{fit:'fill'}).raw().toBuffer();
  let x0=W, y0=H, x1=-1, y1=-1;
  const red = p.name.startsWith('bat-') || p.name.startsWith('ghoul-');
  for (let y=0,i=0; y<H; y++) for (let x=0; x<W; x++,i+=4) {
    if (!pixels[i+3]) continue;
    x0=Math.min(x0,x); x1=Math.max(x1,x);
    y0=Math.min(y0,y); y1=Math.max(y1,y);
    if (red) {
      pixels[i]   = Math.round(.61*pixels[i]   + .39*230);
      pixels[i+1] = Math.round(.61*pixels[i+1] + .39*30);
      pixels[i+2] = Math.round(.61*pixels[i+2] + .39*43);
    }
  }
  assert(x1>=x0 && y1>=y0,'Empty sprite '+p.name);
  // One transparent texel around every part prevents filtering its cut edge.
  p.uv = rect((x0-1)/W,(y0-1)/H,1/W,1/H);
  p.width=x1-x0+3; p.height=y1-y0+3;
  const png = await sharp(pixels,{raw:{width:W,height:H,channels:4}})
    .extract({left:x0,top:y0,width:x1-x0+1,height:y1-y0+1})
    .extend({top:1,bottom:1,left:1,right:1,background:'#00000000'})
    .png().toBuffer();
  p.image = await loadImage(png);
  fs.writeFileSync(path.join(dest,p.name+'.png'),png);
}

function line(values) {
  assert(values.every(Number.isFinite),'Nonfinite rig data');
  return values.map(x=>Number(x.toFixed(6))).join(' ');
}
function writeRig(clips) {
  assert(parts.size<=184 && clips.length===9);
  const lines = ['HWR1 '+parts.size+' '+clips.length];
  for (const p of parts.values()) lines.push(p.name+'.png '+p.width+' '+p.height);
  for (const {name,frames} of clips) {
    lines.push(name+' '+fps+' '+frames.length);
    for (const frame of frames) {
      assert(frame.draws.length>0 && frame.draws.length<=120);
      const palm = name==='count_cast' ? [frame.palm.x,frame.palm.y] : [];
      lines.push(line([...palm,frame.draws.length]));
      for (const {part,matrix,alpha} of frame.draws) {
        lines.push(line([part.index,...mul(matrix,part.uv),alpha]));
      }
    }
    // Static fallbacks are the full first idle pose in the same local space.
    if (name.endsWith('_idle')) {
      const c=createCanvas(220,220), g=c.getContext('2d');
      for (const {part,matrix,alpha} of frames[0].draws) {
        g.setTransform(...mul(matrix,part.uv));
        g.globalAlpha=alpha;
        g.drawImage(part.image,0,0);
      }
      fs.writeFileSync(path.join(dest,name.split('_')[0]+'.png'),c.toBuffer('image/png'));
    }
  }
  fs.writeFileSync(path.join(dest,'rig.txt'),lines.join('\n')+'\n','ascii');
}

async function main() {
  fs.mkdirSync(dest,{recursive:true});
  const clips=[];
  for (const [role,rig] of Object.entries(actors)) {
    await rig.init();
    for (const [action,n] of Object.entries(lengths)) {
      if (!rig[action]) continue;
      const frames=[];
      for (let i=0; i<n; i++) {
        const frame = new Pose(role);
        frame.palm = rig[action](frame,i/n);
        assert.equal(frame.stack.length,0,'Unbalanced pose in '+role+' '+action);
        frames.push(frame);
      }
      clips.push({name:role+'_'+action,frames});
    }
  }
  fitWings();
  console.log(parts.size+' parts, '+clips.reduce((n,c)=>n+c.frames.length,0)+' frames');
  assert(parts.size<=184,'Runtime supports at most 184 parts');
  for (const part of parts.values()) await prepare(part);
  writeRig(clips);
  const smoke = [['cloud',280],['trail',150],['swirl',240],['wisp',140]];
  for (let i=0;i<smoke.length;i++) {
    const [name,size] = smoke[i];
    const input = path.join(__dirname,'source','smoke-'+name+'.png');
    const info = await sharp(input).resize(size,size,{fit:'inside',withoutEnlargement:true})
      .png().toFile(path.join(dest,'smoke'+(i+1)+'.png'));
    console.log(name+' '+info.width+'x'+info.height);
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
