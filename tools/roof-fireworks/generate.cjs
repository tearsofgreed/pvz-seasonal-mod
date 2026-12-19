/* Run with Node 24 to regenerate the additive roof light atlas and mono PCM cues. */
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const dest = path.resolve(__dirname, '../../current/art/roof-fireworks');
const write = (name, data) => fs.writeFileSync(path.join(dest, name), data);
const { max, min, abs, hypot, sin, exp } = Math;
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

// CC0 field recording by Rudmer_Rotteveel, Freesound #336008.
// The mono source stops before the report. Impact and interception are handled in game.
const rate = 44100;
function header(count) {
    const wav=Buffer.alloc(44+2*count);
    wav.write('RIFF'); wav.writeUInt32LE(wav.length-8,4); wav.write('WAVEfmt ',8);
    wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22);
    wav.writeUInt32LE(rate,24); wav.writeUInt32LE(rate*2,28);
    wav.writeUInt16LE(2,32); wav.writeUInt16LE(16,34); wav.write('data',36);
    wav.writeUInt32LE(count*2,40);
    return wav;
}
const source = fs.readFileSync(path.join(__dirname, 'rocket-whistle.wav'));
if (!source.subarray(0,44).equals(header(48510).subarray(0,44)) || source.length !== 44 + 2 * 48510)
    throw new Error('Expected the 1.1 second mono 44.1 kHz PCM source');
function whistle(index, start, speed) {
    const count = rate * .6, wav = header(count);
    const samples = new Float64Array(count);
    let peak = 0, low = 0;
    for (let i = 0; i < count; i++) {
        const pos = start * rate + i * speed;
        const j = Math.floor(pos), frac = pos - j;
        const a = source.readInt16LE(44 + 2*j), b = source.readInt16LE(46 + 2*j);
        const x = a + (b - a) * frac;
        low += .05 * (x - low);
        const fade = smooth(i / (rate*.018)) * smooth((count-1-i) / (rate*.034));
        samples[i] = (x - low) * fade;
        peak = max(peak, abs(samples[i]));
    }
    if (!peak) throw new Error('Silent rocket whistle');
    for (let i = 0; i < count; i++)
        wav.writeInt16LE(Math.round(32767 * .36 * samples[i] / peak), 44 + 2*i);
    write('fall-'+index+'.wav', wav);
}
// Different sections retain the natural pitch and air fluctuations of the rocket.
whistle(0, .015, .81);
whistle(1, .095, .72);
whistle(2, .525, .90);
