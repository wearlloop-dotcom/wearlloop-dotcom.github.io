// ดูว่าระบบจะแนะนำอะไรให้ชุดใหม่ ก่อนลงเว็บ
//   node tools/new-dress.cjs '{"name":"Lola Midi","color":"Sage green","fabric":"ผ้าฝ้าย","length":105,"tags":["cafe"]}'
//   color ชื่อสี · family กลุ่มสี · fabric เนื้อผ้า · length ความยาวเป็นซม. · tags โอกาสใส่ · neck คอเสื้อ (เช่น square)
const H = require('../hair.js'), x = JSON.parse(process.argv[2] || '{}');
const g = { name: x.name, colors: [[x.color || '']], colorFamily: x.family, fabric: x.fabric, sheer: !!x.sheer, length: x.length, occasion_tags: x.tags || [], sourceMeta: x.neck ? { neck: { type: x.neck, formal: x.formal } } : null };
const d = H.look('NEW', g), NAME = { E: 'ไปงาน', T: 'ไปเที่ยว' };
console.log(`คอเสื้อ ${d.type} · ทางการ ${d.formal} · สี ${d.hue} · ความยาว ${d.len || 'ไม่รู้'} · ${d.trip ? 'ไปเที่ยวได้' : 'ไปงานอย่างเดียว'}`);
for (const u of H.usesOf(d)) {
  const a = H.accFor(d, u, {});
  console.log(`\n${NAME[u]} · ${a.metal === 's' ? 'เงิน' : 'ทอง'}ทั้งลุค · แนว${H.SET[a.set][0]}`);
  a.top.forEach(i => console.log(`  ${a.need(i) ? 'ควรมี        ' : 'ไม่จำเป็นต้องมี'}  ${i.th}${i.key === a.match ? ' (เข้ากับสีชุด)' : ''}`));
  console.log('  ผมยาว ' + H.rank(d, 'long', u).slice(0, 3).map(s => s.th).join(', ') + ' · ผมสั้น ' + H.rank(d, 'short', u).slice(0, 2).map(s => s.th).join(', '));
}
const miss = [['type', 'any', 'คอเสื้อ'], ['tone', 'any', 'สี'], ['len', '', 'ความยาว']].filter(([k, v]) => d[k] === v).map(m => m[2]);
if (!x.fabric) miss.push('เนื้อผ้า');
console.log(miss.length ? `\nยังไม่รู้: ${miss.join(', ')} · ใส่เพิ่มแล้วจะแม่นขึ้น` : '\nข้อมูลครบ');
