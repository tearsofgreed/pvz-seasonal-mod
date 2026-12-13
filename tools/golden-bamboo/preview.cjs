const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const root=path.resolve(__dirname,'../../design/golden-bamboo')
const dir=path.join(root,'sprites')
const meta=JSON.parse(fs.readFileSync(path.join(dir,'atlas.json'),'utf8'))
// GOTY stores the directory and payload under the same single-byte XOR.
// Read only the shared cursor into the local preview; keep game data out of sprites.
function cobTarget(pakFile){
  const pak=fs.readFileSync(pakFile)
  let pos=0, offset=0, target
  function read(length){
    if(pos+length>pak.length)throw Error('Incomplete GOTY main.pak')
    const bytes=pak.subarray(pos,pos+length).map(value=>value^0xf7)
    pos+=length
    return bytes
  }
  assert.equal(read(4).readUInt32LE(),0xbac04ac0,'GOTY main.pak signature')
  assert.equal(read(4).readUInt32LE(),0,'GOTY main.pak version')
  while(!(read(1)[0]&0x80)){
    const entry=read(read(1)[0]).toString('ascii').replaceAll('\\','/').toLowerCase()
    const length=read(4).readUInt32LE()
    read(8)
    if(entry==='images/cobcannon_target.png')target={offset,length}
    offset+=length
  }
  assert.ok(target,'Missing images/CobCannon_target.png in GOTY main.pak')
  pos+=target.offset
  return read(target.length)
}
const png={}
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.png'))){
  const id=f.slice(0,-4), b=fs.readFileSync(path.join(dir,f))
  const a=meta.animations[id]
  if(a){
    assert.equal(b.readUInt32BE(16),a.columns*a.cell[0])
    assert.equal(b.readUInt32BE(20),a.rows*a.cell[1])
    assert.equal(a.count,a.columns*a.rows)
  }
  assert.equal(b[25],6,'RGBA '+id)
  png[id]='data:image/png;base64,'+b.toString('base64')
}
const html=fs.readFileSync(path.join(__dirname,'preview.html'),'utf8')
  .replace('__META__',JSON.stringify(meta)).replace('__FILES__',JSON.stringify({
    ...png, target:'data:image/png;base64,'+cobTarget(process.argv[2]).toString('base64')
  }))
fs.mkdirSync('output',{recursive:true})
fs.writeFileSync('output/GoldenBamboo.html',html)
const script=html.split('<script>')[1].split('</script>')[0]
const calls=[],nodes={}
const g=new Proxy({drawImage:(im,...args)=>calls.push([im,...args]),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})
const element=()=>({getContext:()=>g,append(){},setAttribute(){},clientWidth:720,clientHeight:400})
const sandbox={document:{getElementById:id=>nodes[id]??=element(),createElement:element},Image:class{naturalWidth=70;naturalHeight=63},requestAnimationFrame(){}}
vm.runInNewContext(script+';globalThis.test={fire,paint,img,field}',sandbox)
const {fire,paint,img,field}=sandbox.test
field.onclick({offsetX:685,offsetY:99})
function checkTarget(x,y){
  calls.length=0
  paint(0)
  const cursor=calls.find(call=>call[0]===img.target)
  assert.deepEqual(cursor.slice(1),[x-35,y-31.5])
}
field.onpointermove({offsetX:5,offsetY:399})
checkTarget(40,360)
function checkLanding(i,x,y){
  calls.length=0
  const {rise,hidden,fall}=meta.flightMs
  fire(i,rise+hidden+fall)
  const impact=calls.find(call=>call[0]===img.impact)
  const [, , , , ,left,top,width,height]=impact
  assert.equal(left+width/2,x)
  assert.equal(top+height*meta.animations.impact.anchor[1]/384,y)
}
// Moving the next aim marker must not redirect a shot that was already fired.
for(const shot of meta.shots)checkLanding(shot.tube,680,120)
field.onpointerleave()
checkTarget(680,120)
field.onkeydown({key:'ArrowUp',preventDefault(){}})
checkTarget(680,40)
field.onkeydown({key:'Enter'})
for(const shot of meta.shots)checkLanding(shot.tube,680,40)
for(const [i,[mx]] of meta.openings.entries()){
  let last
  const {rise,hidden,fall}=meta.flightMs
  for(let t=0;t<1600;t+=10){
    calls.length=0;fire(i,t)
    const ammo=calls.filter(a=>a[0]===img.up||a[0]===img.down)
    const up=t<rise, down=t>=rise+hidden && t<rise+hidden+fall
    if(!up&&!down){assert.equal(ammo.length,0);last=undefined;continue}
    assert.equal(ammo.length,1)
    const [sprite,x,y,w]=ammo[0]
    assert.equal(sprite,up?img.up:img.down)
    assert.equal(x+w/2,up?120+(mx-192)/4:680)
    assert.equal(w,meta.ammo.size[0]*(meta.ammo.shootWidth[i]/44/meta.scale))
    if(last!==undefined)assert.ok(up?y<last:y>last)
    last=y
  }
}
for(let i=0;i<220;i++)paint(16*i)
assert.equal(nodes.status.textContent,'等待选点')
console.log('OK: atlas dimensions, alpha format, targeting, 3 vertical flights and reload')
