/* Run with Node 24 to regenerate the additive roof light atlas and mono PCM cues. */
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const dest = path.resolve(__dirname, '../../current/art/roof-fireworks');
const write = (name, data) => fs.writeFileSync(path.join(dest, name), data);
const { max, min, abs, hypot, sin, exp, PI } = Math;
const bell = x => exp(-x*x);
const clamp = x => max(0, min(1, x));
const smooth = x => clamp(x)**2 * (3 - 2*clamp(x));
const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
function chunk(type, bytes) {
    const data = Buffer.concat([Buffer.from(type), bytes]);
    return Buffer.concat([u32(bytes.length), data, u32(zlib.crc32(data))]);
}

// Store light energy as straight alpha with saturated, warm highlights.
const w = 720, h = 244, rgba = Buffer.alloc(h*(1+4*w));
function pixel(x,y,r,g,b) {
    const a = clamp(max(r,g,b));
    if (a < 1/510) return;
    const p = y*(4*w+1) + 1 + 4*x;
    [r/a,g/a,b/a,a].forEach((v,i) => rgba[p+i] = Math.round(255*clamp(v)));
}
for (let x=0; x<w; ++x) {
    const center = 48 + max(0,400-x)*0.25;
    const end = smooth(min(x,719-x)/42);
    for (let y=0; y<196; ++y) {
        const d = y-center, edge = abs(d)-24;
        const fog = .15*bell(d/27) + .21*bell(edge/10);
        const gold = .32*bell(edge/3.6) + .47*bell(edge/1.12);
        const curl = .27*bell((edge - 3.9*sin(x*.036 + (d<0 ? 0 : 2)))/1.05);
        const shimmer = .80 + .20*sin(x*.053+d*.08);
        const core = end*shimmer*(gold+curl);
        pixel(x,y, end*fog+core, end*fog*.20+core*.61, end*fog*.105+core*.15);
    }
}
for (let x=0; x<48; ++x) for (let y=0; y<48; ++y) {
    const dx=x-23.5, dy=y-23.5, r=hypot(dx,dy);
    const glow=.65*bell(r/8)+.20*bell(r/14);
    const star=1.5*bell(r/3.3)+bell(dx/1.25)*bell(dy/13)+bell(dy/1.3)*bell(dx/10);
    pixel(x,y+196,glow+star,.41*glow+star,.09*glow+.80*star);
}
write('glow.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([u32(w),u32(h),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',zlib.deflateSync(rgba,{level:9})),chunk('IEND',Buffer.alloc(0))]));

// A brief pressure swell, a bending resonant whistle and a turbulent air tail.
// All variants end at contact. The game handles impact and interception separately.
function whistle(index, high, low) {
    const rate=44100, count=rate*.6, wav=Buffer.alloc(44+2*count);
    wav.write('RIFF'); wav.writeUInt32LE(wav.length-8,4); wav.write('WAVEfmt ',8);
    wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22);
    wav.writeUInt32LE(rate,24); wav.writeUInt32LE(rate*2,28);
    wav.writeUInt16LE(2,32); wav.writeUInt16LE(16,34); wav.write('data',36);
    wav.writeUInt32LE(count*2,40);
    let seed=9751+index, phase=0, fast=0, slow=0, flutter=0;
    for (let i=0; i<count; ++i) {
        const t=i/rate, u=i/count;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1;
        fast+=.46*(noise-fast); slow+=.14*(noise-slow); flutter+=.006*(noise-flutter);
        const bend=high+(low-high)*u**1.38-210*bell(u/.10);
        const hz=bend*(1+.009*sin(2*PI*(14+index)*t)+.043*flutter);
        phase+=2*PI*hz/rate;
        const tone=sin(phase)+.18*sin(phase*2+.32)+.052*sin(phase*3);
        const air=(fast-slow)*(.30+.44*u);
        const env=smooth(u/.135)*smooth((1-u)/.08)*(.56+.44*u);
        const trill=.89+.07*sin(2*PI*(21+index*3)*t)+.27*flutter;
        const sample=env*(tone*.35*trill+air*.51);
        wav.writeInt16LE(Math.round(32767*sample),44+2*i);
    }
    write('fall-'+index+'.wav',wav);
}
whistle(0,1690,540);
whistle(1,1420,470);
whistle(2,1920,660);
