// ติดแท็กรูปวาดทรงผมและเครื่องประดับทุกใบ · รัน: node tools/tag-pics.cjs (รันซ้ำได้)
//   1) media/acc/tags.json  ไว้ค้น: หมวด แนว โลหะ ใช้ไปไหน ความทางการ สีชุดที่เข้า นิยมในเกาหลี ภาพวาด AI
//   2) ฝังแท็กเดียวกันในไฟล์รูป (XMP) โดยไม่บีบรูปซ้ำ
const fs = require('fs'), path = require('path'), H = require('../hair.js');
const M = path.join(__dirname, '../media'), STONE = { c: 'เพชร', p: 'มุก', n: 'เรียบ', k: 'ชิค' }, USE = { E: 'ไปงาน', T: 'ไปเที่ยว' };
const DAY = '2026-12-17', G = Object.fromEntries(H.GROUP.map(g => [g[0], g[1]])), out = {};
const tones = (g, id) => Object.entries(H.TONE).filter(([k, t]) => k !== 'any' && ({ bag: t[1], shoe: t[2], glasses: t[3] }[g] || '').split(' ').includes(id) || (g === 'bag' && (H.MATCH[k] || []).includes(id))).map(([k]) => k);
const put = (key, v) => { out[key] = { ...v, ai: true, made: DAY }; };
for (const a of H.ACC) for (const s of a.m ? ['', '-s'] : ['']) {
  const id = a.key.slice(2), metal = a.m ? (s ? 'เงิน' : 'ทอง') : { g: 'ทอง', s: 'เงิน' }[a.only] || '';
  put('acc/' + a.key + s, { th: a.th, en: a.en, group: G[a.group], style: STONE[a.stone] || '', metal, use: [...a.use].map(u => USE[u]), formal: [a.lo, a.hi], optional: !/^(ear|bag|shoe)$/.test(a.group), tones: tones(a.group, id), korean: !!a.kr });
}
for (const b of H.BRA) put('acc/' + b.key, { th: b.th, en: b.en, group: 'ชุดชั้นใน' });
for (const [k, f] of Object.entries(H.FACE)) put('acc/f-' + k, { th: 'หน้า' + f[0], en: f[1] + ' face', group: 'ทรงหน้า' });
for (const [len, list] of Object.entries(H.STYLES)) for (const s of list) put('hair/' + s.key, { th: s.th, en: s.en, group: 'ทรงผม', style: len === 'long' ? 'ผมยาว' : 'ผมสั้น', use: [...s.use].map(u => USE[u]), formal: [s.lo, s.hi], korean: !!s.kr });
const X = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const xmp = v => { const tags = ['LLOOP', v.group, v.style, v.metal && 'สี' + v.metal, ...(v.use || []), v.optional && 'ไม่จำเป็นต้องมี', v.korean && 'นิยมในเกาหลี', 'ภาพวาด AI'].filter(Boolean);
  return Buffer.from(`<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${X(v.th)}</rdf:li></rdf:Alt></dc:title><dc:subject><rdf:Bag>${tags.map(t => `<rdf:li>${X(t)}</rdf:li>`).join('')}</rdf:Bag></dc:subject><Iptc4xmpExt:DigitalSourceType>http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia</Iptc4xmpExt:DigitalSourceType></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`); };
function webp(f, x) {
  const b = fs.readFileSync(f), keep = []; let i = 12, w, h, flags = 0;
  while (i < b.length) { const t = b.toString('latin1', i, i + 4), n = b.readUInt32LE(i + 4), d = b.subarray(i + 8, i + 8 + n); i += 8 + n + (n & 1);
    if (t === 'VP8X') { flags = d[0]; w = d.readUIntLE(4, 3) + 1; h = d.readUIntLE(7, 3) + 1; } else if (t !== 'XMP ') { if (t === 'VP8 ' && !w) { w = d.readUInt16LE(6) & 0x3fff; h = d.readUInt16LE(8) & 0x3fff; } keep.push([t, d]); } }
  if (!w) throw new Error('อ่านขนาดไม่ได้ ' + f);
  const v = Buffer.alloc(10); v[0] = flags | 4; v.writeUIntLE(w - 1, 4, 3); v.writeUIntLE(h - 1, 7, 3);
  const body = Buffer.concat([['VP8X', v], ...keep, ['XMP ', x]].flatMap(([t, d]) => { const q = Buffer.alloc(8); q.write(t, 0, 'latin1'); q.writeUInt32LE(d.length, 4); return [q, d, Buffer.alloc(d.length & 1)]; }));
  const head = Buffer.from('RIFF\0\0\0\0WEBP', 'latin1'); head.writeUInt32LE(body.length + 4, 4); fs.writeFileSync(f, Buffer.concat([head, body]));
}
function jpg(f, x) {
  const b = fs.readFileSync(f), ns = Buffer.from('http://ns.adobe.com/xap/1.0/\0', 'latin1'), parts = [b.subarray(0, 2)]; let i = 2;
  const q = Buffer.alloc(4); q.writeUInt16BE(0xffe1, 0); q.writeUInt16BE(x.length + ns.length + 2, 2); const add = Buffer.concat([q, ns, x]); let done = false;
  while (b[i] === 0xff && b[i + 1] >= 0xe0 && b[i + 1] <= 0xef) { const n = b.readUInt16BE(i + 2) + 2, seg = b.subarray(i, i + n); if (!(b[i + 1] === 0xe1 && seg.includes(ns))) parts.push(seg); if (!done && b[i + 1] === 0xe0) { parts.push(add); done = true; } i += n; }
  if (!done) parts.splice(1, 0, add); fs.writeFileSync(f, Buffer.concat([...parts, b.subarray(i)]));
}
let n = 0; const miss = [], seen = new Set();
for (const [k, v] of Object.entries(out)) { const [d, name] = k.split('/'), x = xmp(v), a = path.join(M, d, name + '.webp'), c = path.join(M, d, 'line', name + '.jpg');
  if (fs.existsSync(a)) { webp(a, x); n++; seen.add(a); } else miss.push(k); if (fs.existsSync(c)) { jpg(c, x); n++; } }
const extra = ['acc', 'hair'].flatMap(d => fs.readdirSync(path.join(M, d)).filter(f => f.endsWith('.webp')).map(f => path.join(M, d, f))).filter(f => !seen.has(f)).map(f => path.basename(f));
fs.writeFileSync(path.join(M, 'acc/tags.json'), '{\n' + Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log('ติดแท็ก', n, 'ไฟล์', Object.keys(out).length, 'รายการ | รูปขาด', miss.join(' ') || 'ไม่มี', '| รูปที่ไม่มีแท็ก', extra.join(' ') || 'ไม่มี');
if (miss.length || extra.length) process.exitCode = 1;
