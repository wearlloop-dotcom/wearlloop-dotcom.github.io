// สร้าง media/hair/cards.json จาก hair.js · ใบที่ 2 (ทรงผม) และ 3 (เครื่องประดับ) ของข้อความไลน์หลังจ่ายเงินใช้ไฟล์นี้ (lloop: send-line)
// แก้ตารางทรงผมหรือเพิ่มชุดใน hair.js แล้วรัน: node tools/hair-cards.cjs
// ปิดการ์ดแต่งลุคในไลน์: เปลี่ยน "on" เป็น false (หน้าในเว็บปิดที่ config.js HAIR:false)
const fs = require('fs'), path = require('path'), H = require('../hair.js');
const dir = path.join(__dirname, '../media/hair'), out = path.join(dir, 'cards.json');
const acc = d => { const a = H.accFor(d, H.useOf(d, ''), ''), by = g => a.top.find(x => x.group === g); return [by('ear'), by('neck') || by('wrist') || by('ring') || by('glasses'), by('bag'), by('shoe')].map(x => x.key + (x.m && a.metal === 's' ? '-s' : '')); };
const top = d => ({ ...Object.fromEntries(['long', 'short'].map(len => [len, H.rank(d, len, H.useOf(d, '')).slice(0, 3).map(s => s.key)])), acc: acc(d) });
const dress = Object.fromEntries([...Object.keys(H.DRESS), 'any'].map(c => [c, top(H.look(c))]));
for (const d of Object.values(dress)) for (const k of [...d.long, ...d.short]) if (!fs.existsSync(path.join(dir, 'line', k + '.jpg'))) throw new Error('ไม่มีรูป line/' + k + '.jpg');
for (const d of Object.values(dress)) for (const k of d.acc) if (!fs.existsSync(path.join(dir, '../acc/line', k + '.jpg'))) throw new Error('ไม่มีรูป acc/line/' + k + '.jpg');
let on = true; try { on = JSON.parse(fs.readFileSync(out, 'utf8')).on !== false; } catch (_e) { /* ครั้งแรก */ }
fs.writeFileSync(out, `{\n"on": ${on},\n"dress": {\n${Object.entries(dress).map(([c, d]) => `${JSON.stringify(c)}: ${JSON.stringify(d)}`).join(',\n')}\n}}\n`);
console.log('เขียนแล้ว', Object.keys(dress).length, 'รายการ');
