// สร้างดัชนี "ค้นหาชุดจากรูป" (data/photo-index.json) — รันเองบนเครื่อง ไม่มีค่าใช้จ่าย ไม่มี AI แบบเสียเงิน
//
// ทำอะไร: อ่านแคตตาล็อกสาธารณะ (garments_public, data_status='ready' แบบเดียวกับหน้าเว็บ) ด้วย anon key จาก config.js
// → โหลดรูปชุดที่หน้าเว็บโชว์อยู่แล้ว (ยกเว้นตารางไซส์) → คำนวณ embedding ด้วยโมเดลเดียวกับฝั่งเบราว์เซอร์
// + histogram สีแบบง่าย → เขียน data/photo-index.json (เวกเตอร์ int8 แบบ base64 ให้ไฟล์เล็ก)
// อ่านอย่างเดียว: ไม่เขียน DB ไม่ส่งข้อความ ไม่พิมพ์คีย์ออกจอ
//
// วิธีรัน (ต้องมี @huggingface/transformers ใน node_modules ของโฟลเดอร์ที่ cd อยู่ ไม่ต้องลงในรีโปนี้):
//   mkdir -p /tmp/psdeps && cd /tmp/psdeps && npm i @huggingface/transformers@3
//   node <repo>/scripts/build-photo-index.mjs <repo>
// รันใหม่ทุกครั้งที่เพิ่มชุด/เปลี่ยนรูป แล้ว commit data/photo-index.json + bump ?v= ใน photo-search.js
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { pathToFileURL } from 'url';

const REPO = path.resolve(process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '..'));
// ต้องตรงกับ photo-search.js
const MODEL_ID = 'Xenova/mobileclip_s0';
const DTYPE = 'fp16';

const req = createRequire(path.join(process.cwd(), 'noop.js'));
const tfMod = await import(pathToFileURL(req.resolve('@huggingface/transformers')).href);
const tf = tfMod.AutoProcessor ? tfMod : tfMod.default;
const { AutoProcessor, CLIPVisionModelWithProjection, RawImage } = tf;

const cfg = fs.readFileSync(path.join(REPO, 'config.js'), 'utf8');
const SB_URL = (cfg.match(/SUPABASE_URL\s*:\s*['"]([^'"]+)/) || [])[1];
const SB_KEY = (cfg.match(/SUPABASE_ANON_KEY\s*:\s*['"]([^'"]+)/) || [])[1];
if (!SB_URL || !SB_KEY) { console.error('อ่าน SUPABASE_URL / SUPABASE_ANON_KEY จาก config.js ไม่ได้'); process.exit(1); }

const res = await fetch(`${SB_URL}/rest/v1/garments_public?select=code,photos,source_meta&data_status=eq.ready`,
  { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY } });
if (!res.ok) { console.error('โหลดแคตตาล็อกไม่ได้', res.status); process.exit(1); }
const rows = (await res.json()).sort((a, b) => String(a.code).localeCompare(String(b.code)));

// histogram สี 15 ช่อง (12 เฉด + เทา มืด/กลาง/สว่าง) จากกลางรูป · ต้องตรงกับ colorHist() ใน photo-search.js
function colorHist(rgba, w, h) {
  const bins = new Float32Array(15);
  const x0 = Math.floor(w * 0.2), x1 = Math.ceil(w * 0.8), y0 = Math.floor(h * 0.1), y1 = Math.ceil(h * 0.9);
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * w + x) * 4; const r = rgba[i] / 255, g = rgba[i + 1] / 255, b = rgba[i + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, v = mx, s = mx ? d / mx : 0;
    let k;
    if (s < 0.18 || v < 0.15) k = 12 + (v < 0.35 ? 0 : v < 0.75 ? 1 : 2);
    else { let hh = d === 0 ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh = (hh * 60 + 360) % 360; k = Math.floor(hh / 30) % 12; }
    bins[k]++; n++;
  }
  return Array.from(bins, c => Math.round((c / (n || 1)) * 255));
}

console.log(`โหลดโมเดล ${MODEL_ID} (${DTYPE})`);
const processor = await AutoProcessor.from_pretrained(MODEL_ID);
const model = await CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, { dtype: DTYPE });

const toB64 = v => { const q = new Int8Array(v.length); for (let i = 0; i < v.length; i++) q[i] = Math.max(-127, Math.min(127, Math.round(v[i] * 127))); return Buffer.from(q.buffer).toString('base64'); };
const norm = v => { let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s) || 1; return Array.from(v, x => x / s); };

const items = [];
let dim = 0, nPhotos = 0;
for (const r of rows) {
  const chart = r.source_meta && r.source_meta.size_chart_url;
  const photos = (Array.isArray(r.photos) ? r.photos : []).filter(u => u && u !== chart);
  const vecs = [], hists = [];
  for (const u of photos) {
    try {
      const img = await RawImage.fromURL(u);
      const { image_embeds } = await model(await processor(img));
      const v = norm(image_embeds.data); dim = v.length;
      const small = await img.rgba().resize(64, 64);
      vecs.push(toB64(v)); hists.push(colorHist(small.data, small.width, small.height)); nPhotos++;
    } catch (e) { console.warn(`  ข้าม ${r.code} ${u.split('/').pop()}: ${e.message}`); }
  }
  if (vecs.length) items.push({ code: r.code, v: vecs, h: hists });
  console.log(`${r.code}: ${vecs.length}/${photos.length} รูป`);
}
const out = { model: MODEL_ID, dtype: DTYPE, dim, built: new Date().toISOString().slice(0, 10), items };
fs.mkdirSync(path.join(REPO, 'data'), { recursive: true });
const file = path.join(REPO, 'data', 'photo-index.json');
fs.writeFileSync(file, JSON.stringify(out));
console.log(`เขียน ${file} · ${items.length} ชุด ${nPhotos} รูป · ${(fs.statSync(file).size / 1024).toFixed(1)} KB`);
