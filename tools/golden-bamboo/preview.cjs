const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const root=path.resolve(__dirname,'../../design/golden-bamboo')
const dir=path.join(root,'sprites')
const meta=JSON.parse(fs.readFileSync(path.join(dir,'atlas.json'),'utf8'))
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
  .replace('__META__',JSON.stringify(meta)).replace('__FILES__',JSON.stringify(png))
fs.mkdirSync('output',{recursive:true})
fs.writeFileSync('output/GoldenBamboo.html',html)
const script=html.split('<script>')[1].split('</script>')[0]
const calls=[],nodes={}
const g=new Proxy({drawImage:(im,...args)=>calls.push([im,...args]),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})
const element=()=>({getContext:()=>g,append(){},setAttribute(){},clientWidth:720,clientHeight:400})
const sandbox={document:{getElementById:id=>nodes[id]??=element(),createElement:element},Image:class{decode(){return Promise.resolve()}},requestAnimationFrame(){}}
vm.runInNewContext(script+';globalThis.test={fire,paint,img,field}',sandbox)
const {fire,paint,img,field}=sandbox.test
field.onclick({offsetX:685,offsetY:99})
for(const [i,[mx]] of meta.openings.entries()){
  for(let t=0;t<1600;t+=10){
    calls.length=0;fire(i,t)
    const ammo=calls.filter(a=>a[0]===img.up||a[0]===img.down)
    if(t<440)assert.equal(ammo[0][1]+7,120+(mx-192)/4)
    else if(t<630||t>=1030)assert.equal(ammo.length,0)
    else assert.equal(ammo[0][1]+7,680)
  }
}
for(let i=0;i<220;i++)paint(16*i)
assert.equal(nodes.status.textContent,'等待选点')
console.log('OK: atlas dimensions, alpha format, targeting, 3 vertical flights and reload')
