'use strict';
// Standalone HWR1 reader and smoke test. Run after export; no source rig
// modules are used here so missing or mis-sized runtime dependencies fail.
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const dir = path.resolve(__dirname,'../../current/art/halloween-count');

async function read() {
  const tokens = fs.readFileSync(path.join(dir,'rig.txt'),'ascii').trim().split(/\s+/);
  let i = 0, rgba = 0, size = fs.statSync(path.join(dir,'rig.txt')).size;
  const word = () => tokens[i++];
  const value = () => { const n = Number(word()); assert(Number.isFinite(n)); return n; };
  function count(max) {
    const n = value();
    assert(Number.isInteger(n) && n > 0 && n <= max, 'Out of bounds count '+n);
    return n;
  }
  const images = new Map(), parts = [], clips = new Map();
  async function image(name) {
    assert(/^[a-z0-9-]+\.png$/.test(name) && !images.has(name), name);
    const file = path.join(dir,name), pic = await loadImage(file);
    size += fs.statSync(file).size;
    rgba += pic.width*pic.height*4;
    images.set(name,pic);
    return pic;
  }
  assert.equal(word(),'HWR1');
  const n = count(184), m = count(9);
  for (let j=0;j<n;j++) {
    const pic = await image(word());
    assert.equal(pic.width,value()); assert.equal(pic.height,value());
    parts.push(pic);
  }
  for (let j=0;j<m;j++) {
    const name = word(), fps = count(100), length = count(320);
    assert(!clips.has(name));
    assert.equal(fps,25);
    const frames = [];
    for (let k=0;k<length;k++) {
      const palm = name==='count_cast' ? [value(),value()] : null;
      const draws = [];
      for (let d=count(120); d>0; d--) {
        const sprite = parts[value()], matrix = Array.from({length:6},value), alpha = value();
        assert(sprite && alpha>=0 && alpha<=1);
        draws.push({sprite,matrix,alpha});
      }
      frames.push({palm,draws});
    }
    clips.set(name,frames);
  }
  assert.equal(i,tokens.length);
  for (const role of ['count','bat','ghoul']) {
    const pic = await image(role+'.png');
    assert.equal(pic.width,220); assert.equal(pic.height,220);
    for (const [action,frames] of [['idle',100],['death',80],role==='count'?['cast',100]:['bite',50]]) {
      assert.equal(clips.get(role+'_'+action).length,frames);
    }
  }
  for (let k=1;k<=4;k++) await image('smoke'+k+'.png');
  const unused = fs.readdirSync(dir).filter(n=>n.endsWith('.png') && !images.has(n));
  assert.deepEqual(unused,[],'Unreferenced PNGs: '+unused.join(', '));
  return {clips,images,rgba,size};
}

function draw(g,frame,opacity=1) {
  for (const {sprite,matrix,alpha} of frame.draws) {
    g.save();
    g.transform(...matrix);
    g.globalAlpha = alpha*opacity;
    g.drawImage(sprite,0,0);
    g.restore();
  }
}

// Read the skull from the exported rig. An ear, jaw or tongue can rotate
// independently, so the whole silhouette is a poor measure of upward motion.
function checkDrop(clips,images,role,release,land) {
  const head = images.get(role+'-head.png');
  const y = clips.get(role+'_death').map(({draws},i)=>{
    const layer = draws.find(d=>d.sprite===head);
    assert(layer,role+' missing head at frame '+i);
    const [,b,,d,,ty] = layer.matrix;
    return ty+(b*head.width+d*head.height)/2;
  });
  for (let i=release;i<=land;i++) {
    assert(y[i]>=y[i-1],role+' head rises before landing at frame '+i);
  }
  assert(y[land]-y[release]>60,role+' head has not fallen to the lawn');
  // A small change in the support radius is expected as the head rolls.
  let lowest=y[land];
  for (let i=land+1;i<y.length;i++) {
    lowest=Math.max(lowest,y[i]);
    assert(lowest-y[i]<1,role+' head rebounds at frame '+i);
  }
}

async function check() {
  const {clips,images,rgba,size} = await read();
  checkDrop(clips,images,'bat',8,18);
  checkDrop(clips,images,'ghoul',15,23);
  const c = createCanvas(260,260), g = c.getContext('2d');
  let total=0, maxDraws=0;
  for (const [name,frames] of clips) {
    let x0=260,x1=0,y0=260,y1=0;
    for (const frame of frames) {
      g.clearRect(0,0,260,260);
      g.save(); g.translate(20,20); draw(g,frame); g.restore();
      const data = g.getImageData(0,0,260,260).data;
      let visible=0;
      for (let y=0,i=3;y<260;y++) for (let x=0;x<260;x++,i+=4) {
        if (data[i]<24) continue;
        visible++;
        x0=Math.min(x0,x-20); x1=Math.max(x1,x-20);
        y0=Math.min(y0,y-20); y1=Math.max(y1,y-20);
      }
      assert(visible>500,name+' empty frame');
      maxDraws=Math.max(maxDraws,frame.draws.length);
      total++;
    }
    console.log(name,frames.length+' frames, bounds',x0,y0,x1,y1);
    assert(x0>-20 && x1<239 && y0>-20 && y1<239);
  }
  console.log({total,maxDraws,png:images.size,rgbaBytes:rgba,diskBytes:size});
}
module.exports = { read, draw };
if (require.main===module) check().catch(e=>{console.error(e);process.exitCode=1});
