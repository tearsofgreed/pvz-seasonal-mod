const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
(async()=>{
  const root=path.resolve(__dirname, '..','..');
  const dir=path.join(root,'current','art','umbrella');
  fs.mkdirSync(dir,{recursive:true});
  const master=path.join(__dirname,'canopies.png');
  const {width,height,hasAlpha}=await sharp(master).metadata();
  if (!hasAlpha) throw Error('Transparent sheet required');
  // Equal canvas with registration on the brass tip, leaving room for loose cloth.
  const anchors=[30,460,887];
  for (const [i,y] of anchors.entries()){
    const y0=Math.max(0,y-6), y1=Math.min(height,y0+411);
    await sharp(master).extract({left:0,top:y0,width,height:y1-y0}).resize(212,74,{fit:'fill'}).png().toFile(path.join(dir,(i+1)+'.png'));
  }
  const shaft=Buffer.from(`<svg width="48" height="182" viewBox="0 0 24 91" xmlns="http://www.w3.org/2000/svg">
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path stroke="#201713" stroke-width="4.6" d="M17 2V74"/>
    <path stroke="#af7946" stroke-width="2.1" d="M17 2V74"/>
    <path stroke="#e4b774" stroke-width=".8" d="M16.5 4V66"/>
    <path stroke="#211612" stroke-width="6.2" d="M17 60V78C17 88 5 88 5 79"/>
    <path stroke="#873728" stroke-width="3.4" d="M17 60V78C17 88 5 88 5 79"/>
    <path stroke="#d16b41" stroke-width="1.1" d="M16 62V78Q16 82 13 83"/>
    <path stroke="#211612" stroke-width="4" d="M14.6 60H19.4"/>
    <path stroke="#dda648" stroke-width="1.6" d="M14.6 60H19.4"/>
    </g></svg>`);
  await sharp(shaft).png().toFile(path.join(dir,'4.png'));
  console.log(dir,width,height);
})().catch(e=>{console.error(e);process.exitCode=1});
