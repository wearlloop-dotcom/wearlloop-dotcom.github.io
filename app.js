// ===== state =====
let OCCASIONS = {}, CUSTOMER = {}, EVENT = null, GARMENTS = [], VENUES = [];
// ส่วนลดพนักงาน: STAFF_PCT>0 เฉพาะพนักงาน → โชว์ราคาลด + ป้าย (ลูกค้าทั่วไป=0 ไม่เปลี่ยนอะไร)
let STAFF_PCT = 0;
// ชุดที่ข้อมูลยังไม่ครบ (เจ้าของให้ขึ้นเว็บก่อน 16 ธ.ค. 69): ไม่มีค่าเช่า = โชว์แต่ยังไม่เปิดจอง
//   ขนาดชั่วคราวเก็บใน source_meta.provisional · ทีมแก้เป็นค่าวัดจริงเมื่อไร ป้าย "โดยประมาณ" หายเอง
const hasPrice = g => Number(g && g.price) > 0;
const priceText = g => hasPrice(g) ? money(staffPrice(g.price)) + staffTag() : (lang === 'th' ? 'รอประกาศราคา' : 'Price coming soon');
function sizeIsApprox(g){ const v = g && g.sourceMeta && g.sourceMeta.provisional; if (!v) return false;
  const now = { bust_min_in:g.bust&&g.bust[0], waist_min_in:g.waist&&g.waist[0], hip_in:g.hip, length_cm:g.length };
  const ks = Object.keys(now).filter(k => v[k] != null); return ks.length > 0 && ks.every(k => Number(now[k]) === Number(v[k])); }
const staffPrice = (p) => STAFF_PCT > 0 ? Math.round(Number(p || 0) * (1 - STAFF_PCT / 100)) : Number(p || 0);
const staffTag = () => STAFF_PCT > 0 ? `<span style="display:inline-block;font-size:11px;font-weight:600;color:#0F6E56;background:#E4F0EC;border:1px solid #cfe6da;border-radius:20px;padding:1px 8px;margin-left:6px">${lang==='th'?'พนักงาน':'Staff'} −${STAFF_PCT}%</span>` : '';
let fOccasion = null, fColors = [], fBrand ='', fMood = null, fToneOnly = false, fForYou = false, fWishOnly = false, fFitOnly = false;
let fFabric = [];  // filter ลาย/เนื้อผ้า (lace/floral/satin…) จาก g.tags
const FABRIC_LABELS = { lace:['ลูกไม้','Lace'], floral:['ลายดอก','Floral'], print:['ลายพิมพ์','Print'], solid:['สีพื้น','Solid'], embroidered:['ปัก','Embroidered'], sequin:['เลื่อม','Sequin'], glitter:['กลิตเตอร์','Glitter'], ruffle:['ระบาย','Ruffle'], pleated:['อัดพลีท','Pleated'], satin:['ซาติน','Satin'], chiffon:['ชีฟอง','Chiffon'], tulle:['ตาข่าย','Tulle'], velvet:['กำมะหยี่','Velvet'], knit:['ไหมพรม','Knit'], sheer:['ซีทรู','Sheer'], cutout:['เว้าโชว์','Cutout'], bow:['โบว์','Bow'], feather:['ขนนก','Feather'] };
function fabricLabel(k){ const m=FABRIC_LABELS[k]; return m ? (lang==='th'?m[0]:m[1]) : k; }
// คำค้นหาของแต่ละลาย/เนื้อผ้า (อังกฤษ+ไทย+คำพ้อง) — ให้พิมพ์ "ลูกไม้/ลายดอก/lace/floral" ในช่องค้นหาแล้วเจอ
const TAG_SEARCH = { lace:'lace ลูกไม้', floral:'floral flower ลายดอก ดอกไม้ ดอก', print:'print pattern ลายพิมพ์ ลาย', solid:'solid plain เรียบ สีพื้น พื้น', embroidered:'embroidered embroidery ปัก งานปัก', sequin:'sequin เลื่อม', glitter:'glitter กลิตเตอร์ ประกาย', ruffle:'ruffle ระบาย', pleated:'pleated pleat อัดพลีท พลีท จีบ', satin:'satin silk ซาติน ผ้ามัน มันวาว', chiffon:'chiffon ชีฟอง', tulle:'tulle mesh ตาข่าย', velvet:'velvet กำมะหยี่', knit:'knit ไหมพรม', sheer:'sheer โปร่ง ซีทรู', cutout:'cutout เว้า เว้าโชว์', bow:'bow โบว์', feather:'feather ขนนก' };
let gPersonalRecs = [];  // โค้ดชุดแนะนำเฉพาะบุคคล (collaborative) — เรียงตามความเกี่ยวข้อง
let gQuery = '';  // คำค้นหา catalog (ชื่อ/แบรนด์/โอกาส/สี)
let _searchTimer = null;
function onSearch(v) {
  gQuery = (v || '').trim().toLowerCase();
  renderGrid();
  // เก็บคำค้นเพื่อปิด demand gap (ops เห็นว่าคนหาอะไรไม่เจอ → ออก v_search_terms_30d)
  clearTimeout(_searchTimer);
  if (gQuery.length >= 2) _searchTimer = setTimeout(() => window.track?.('search', gQuery), 800);
}
function matchQuery(g) {
  if (!gQuery) return true;
  // brand alias/positioning → ค้นหา "มิตร", "celeb", "ราตรี", สะกดต่าง ก็เจอ
  const bm = window.LLOOP_BRANDS && window.LLOOP_BRANDS.lookup(g.brand);
  const bx = bm ? (bm.aliases.join(' ') + ' ' + bm.note + ' ' + (bm.types || []).join(' ')) : '';
  const tagWords = (g.tags || []).map(tg => TAG_SEARCH[tg] || tg).join(' ');   // ลาย/เนื้อผ้า + คำพ้อง (ไทย/อังกฤษ)
  const hay = [g.name, g.brand, bx, g.category, (g.occasion_tags || []).map(occName).join(' '),
    g.colors.map(c => c[0]).join(' '), tagWords, g.fabric || ''].join(' ').toLowerCase();
  return hay.includes(gQuery);
}
let gUseDate = null, gAvailSet = null, gOnlyAvail = false;  // เลือกวันใช้ตั้งแต่หน้าแรก
let gEventDate = null;  // [อุดรู 2026-12 · event_date_flow] วันงานที่ลูกค้าใส่ · gUseDate = วันรับ (ก่อนงาน 1 วันเมื่อทัน)
let gUseTime = '';  // ช่วงเวลาที่ไป (morning/day/evening/night) — ให้ AI วิเคราะห์ความเป็นทางการ/โทนให้ตรงเวลา
let fNewOnly = false, fPrice = null, gInStockOnly = false, gGroupByCountry = false;  // quick filters + directory: มาใหม่/ราคา/เฉพาะมีของ/จัดตามประเทศ
let gStylistPending = false;  // กดแนะนำแต่ยังไม่เลือกวัน → พอเลือกแล้วยิงต่อให้เอง
let gWish = new Set();  // garment id ที่หมายตา (wishlist)
let gDur = 3;           // ระยะเวลาเช่า (วัน) ในหน้ารายละเอียด
let gShowTypes = false; // toggle แสดงประเภทของ (types) ในหน้ารวมแบรนด์
let gCart = [];         // ตะกร้าจองหลายชุด → [{id,code,name,price,brand,photo,bg,date,dur}]
const CART_KEY = 'lloop_cart_v1';
// ตะกร้าค้างไว้ข้ามรอบ (กัน refresh แล้วของหาย)
function saveCart() { try { localStorage.setItem(CART_KEY, JSON.stringify(gCart)); } catch (e) {} }
function loadCart() {
  try { const v = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); if (Array.isArray(v)) gCart = v; } catch (e) { gCart = []; }
}

// รูปชุด — ใช้ photo ที่ stylist เลือก ไม่งั้นรูปแรกที่ "ไม่ใช่ตารางไซส์/รูปข้อความ" (galleryPhotos ตัดตารางไซส์ออกแล้ว)
function gPhoto(g) {
  if (!g) return '';
  if (g.photo) return g.photo;
  const gal = galleryPhotos(g);
  return gal[0] || (Array.isArray(g.photos) && g.photos[0]) || '';
}

// ===== อุดรู 2026-12 (holes.js + holes_2026_12.sql) · สวิตช์ฝั่งระบบ + สวิตช์ย้อนกลับ CONFIG.HOLES =====
function holesCfg() { return (window.CONFIG && CONFIG.HOLES) || {}; }
function holesOn(cfgKey, flagKey) { return holesCfg()[cfgKey] !== false && !!(window.LLHoles && LLHoles.flagSync(flagKey)); }
const evOn = () => holesOn('eventDate', 'event_date_flow');
const photoSafeOn = () => holesOn('photoSafe', 'photo_safe');
// วันงาน → วันรับ: ก่อนงาน 1 วันถ้าพัสดุทัน ไม่งั้นวันงานเอง
function evDay1(ev) { const b = addDays(ev, -1); return dateMode(b) === 'ok' ? b : ev; }
const evShifted = d => !!(evOn() && gEventDate && d && d === addDays(gEventDate, -1));
const shownDate = () => (evOn() && gEventDate) ? gEventDate : (gUseDate || '');
// บรรทัดสั้นใต้ช่องวันที่ · day1 = วันรับที่เลือกอยู่
function evLineHtml(day1) {
  if (!evOn() || !gEventDate || !day1) return '';
  const th = lang === 'th';
  if (evShifted(day1)) return `<div class="evline" data-irow>${th ? `ชุดถึงภายใน ${fmtDay(day1)} ก่อนวันงาน 1 วัน` : `Arrives by ${fmtDay(day1)}, 1 day before your event`}${infoI('เดินทางก่อนวันงาน เลือกวันเดินทางเป็นวันรับได้เลยค่ะ', 'Travelling before the event? Pick your travel day as the receive day')}</div>`;
  if (day1 === gEventDate) return `<div class="evline" data-irow>${th ? `ชุดถึงภายใน ${fmtDay(day1)} ทันวันงาน` : `Arrives by ${fmtDay(day1)}, in time for your event`}</div>`;
  return '';
}
// ป้ายแทนรูป เมื่อยังไม่มีรูปที่ยืนยันที่มา (photo_safe)
function soonTag(big) { return `<span class="soonph${big ? ' big' : ''}">${lang === 'th' ? 'รูปจริงเร็ว ๆ นี้' : 'Real photos soon'}</span>`; }

// บวกวันแบบ local (กัน toISOString เลื่อนโซน +7) → คืน 'YYYY-MM-DD'
function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00'); d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function durEnd(fromStr) { return addDays(fromStr, gDur - 1); }
// รอบแก้ flow ลูกค้า (18 ธ.ค. 69) · CONFIG.FLOW.fix = false → ข้ามของใหม่รอบนี้ทั้งหมด
function flowFix() { return !(window.CONFIG && CONFIG.FLOW && CONFIG.FLOW.fix === false); }
// ร่าง 18 ธ.ค. 69 · CONFIG.TRUST (ดู config.js) · ปิดอยู่ = หน้าเว็บเหมือนเดิมทุกจุด
function trustCfg() { return (window.CONFIG && CONFIG.TRUST) || {}; }
function depHours() { const h = Number(trustCfg().depositHours); return h > 0 ? h : 0; }
// คำสัญญาคืนมัดจำ ต่อท้ายประโยคเดิม · " ภายใน 24 ชม. หลังชุดถึงเรา"
function depWhen(th) { const h = depHours(); return !h ? '' : th ? ` ภายใน ${h} ชม. หลังชุดถึงเรา` : ` within ${h} hours of the dress reaching us`; }
let lang = (localStorage.getItem('lloop_lang') ||'th');
const $ = s => document.querySelector(s);

// ===== สกุลเงิน (แสดงผลเท่านั้น — ชำระจริงเป็นเงินบาทผ่าน PromptPay) =====
// rate = จำนวนเงินต่างประเทศต่อ 1 บาท · ค่าเริ่ม = fallback (ใช้เมื่อดึงเรตสดไม่ได้)
const CUR = {
  THB: { sym:'฿',   rate:1,     round:1,  approx:false },
  USD: { sym:'$',   rate:0.028, round:1,  approx:true  },
  JPY: { sym:'¥',   rate:4.4,   round:10, approx:true  },
  CNY: { sym:'元',  rate:0.20,  round:1,  approx:true, suf:true },
};
let cur = (localStorage.getItem('lloop_cur') || 'THB');
if (!CUR[cur]) cur = 'THB';
let fxInfo = { live: false, date: '' };   // เรตสด/วันที่ สำหรับข้อความกำกับ
// แปลงบาท → สกุลที่เลือก + จัดรูปแบบ (มี "≈" นำหน้าถ้าเป็นค่าประมาณ)
function money(thb) {
  const n = Number(thb || 0);
  const c = CUR[cur] || CUR.THB;
  const v = Math.round(n * c.rate / c.round) * c.round;
  const num = v.toLocaleString('en-US');
  const body = c.suf ? `${num}${c.sym}` : `${c.sym}${num}`;
  return (c.approx ? '≈' : '') + body;
}
// ดึงเรตสด (ฐาน THB) จาก FX API ฟรี — แคช 24 ชม. · ล้มเหลว = ใช้ fallback ใน CUR
async function refreshFx() {
  try {
    const cached = JSON.parse(localStorage.getItem('lloop_fx') || 'null');
    if (cached && cached.ts && (Date.now() - cached.ts) < 864e5 && cached.rates) {
      applyFx(cached.rates, cached.date); return;
    }
    const r = await fetch('https://open.er-api.com/v6/latest/THB');
    const j = await r.json();
    if (j && j.result === 'success' && j.rates) {
      const rates = { USD: j.rates.USD, JPY: j.rates.JPY, CNY: j.rates.CNY };
      const date = (j.time_last_update_utc || '').replace(/ \d{2}:\d{2}:\d{2}.*$/, '');
      localStorage.setItem('lloop_fx', JSON.stringify({ ts: Date.now(), rates, date }));
      applyFx(rates, date);
    }
  } catch (e) { /* เงียบ — ใช้ fallback */ }
}
function applyFx(rates, date) {
  ['USD', 'JPY', 'CNY'].forEach(k => { if (rates[k] && CUR[k]) CUR[k].rate = rates[k]; });
  fxInfo = { live: true, date: date || '' };
  if (cur !== 'THB') { renderGrid(); renderQuickFilters && renderQuickFilters(); }
  updateCurNote();
}
// ข้อความกำกับใต้แถบสกุลเงิน — โชว์เฉพาะตอนเลือกสกุลต่างชาติ
function updateCurNote() {
  const el = $('#curNote'); if (!el) return;
  if (cur === 'THB') { el.hidden = true; return; }
  const th = lang === 'th';
  el.textContent = th
    ? 'ราคาโดยประมาณ · ชำระจริงเป็นเงินบาท'
    : 'Approx prices · you pay in Thai Baht';
  el.hidden = false;
}
function setCur(c) {
  if (!CUR[c]) return;
  cur = c; localStorage.setItem('lloop_cur', c);
  document.querySelectorAll('.curbtn').forEach(b => b.classList.toggle('on', b.dataset.cur === c));
  // re-render ทุกจุดที่โชว์ราคา browse
  renderGrid(); renderQuickFilters && renderQuickFilters();
  if ($('#overlay')?.classList.contains('open') && window._detailId) openDetail(window._detailId);
  updateCurNote();  // โน้ตอันเดียว (#curNote) พอ — ไม่ต้อง toast ซ้ำ
}

// ----- i18n helpers -----
const t = k => (window.I18N[lang][k]?? k);
const occName = c => (window.I18N[lang].occ[c] || c);
const dressName = th => (lang ==='th'? th : (window.I18N.en.dress[th] || th));
const weightName = w => (lang ==='th'? w : (window.I18N.en.weight[w] || w));
const stretchLabel = s => s ==='none'? t('noStretch') : s ==='slight'? t('slight') : t('stretchy');

function enterApp() {
  try { sessionStorage.setItem('lloop_entered', '1'); } catch (e) {}  // จำว่าเข้าแล้ว → กลับหน้าหลักไม่ต้องคั่น intro ซ้ำ
  try { localStorage.setItem('lloop_entered', '1'); } catch (e) {}    // จำถาวร → เปิด LIFF ครั้งหน้า (session ใหม่) ก็ไม่คั่น intro อีก
  const el = $('#intro');
  // วัดตำแหน่ง hero ring จริงตอน runtime → เซ็ตค่าย่อให้ loopstage ลงตรงเป๊ะทุกขนาดจอ
  try {
    const ls = el.querySelector('.loopstage'), hr = document.querySelector('#hero .hero-ring');
    if (ls && hr) {
      const a = ls.getBoundingClientRect(), b = hr.getBoundingClientRect();
      ls.style.setProperty('--hx', (((b.left + b.width / 2) - (a.left + a.width / 2))).toFixed(1) + 'px');
      ls.style.setProperty('--hy', (((b.top + b.height / 2) - (a.top + a.height / 2))).toFixed(1) + 'px');
      ls.style.setProperty('--hsc', (b.width / a.width).toFixed(3));
    }
  } catch (e) {}
  document.body.classList.add('entered');  // โชว์ hero ring (crossfade รับช่วงจากโลโก้ intro)
  el.classList.add('hide');
  setTimeout(() => { el.style.display ='none'; }, 900);
}
// ความสูงของแถบที่ปักหมุดไว้ (header + แถบแท็บ) — ใช้หักออกเวลาเลื่อนหา section
// เพื่อไม่ให้หัวข้อโดนแถบบังหลังเลื่อนจบ
function stickyTop() {
  const h = document.querySelector('header'), n = document.querySelector('.catnav');
  return (h ? h.offsetHeight : 0) + (n ? n.offsetHeight : 0);
}
// จำความสูง header ไว้ใน CSS var ให้แถบแท็บปักหมุดใต้ header ได้พอดีทุกขนาดจอ
function syncStickyOffset() {
  const h = document.querySelector('header');
  document.documentElement.style.setProperty('--hdr-h', (h ? h.offsetHeight : 58) + 'px');
}
// เลื่อนไปที่ "ส่วนที่เปลี่ยน" — หัวข้อ the LLOOP edit + แถบเครื่องมือ + ตารางชุด
function scrollToEdit() {
  const a = document.getElementById('editHead') || document.querySelector('.ed-eyebrow') || $('#grid');
  if (!a) return;
  const y = a.getBoundingClientRect().top + window.pageYOffset - stickyTop() - 10;
  window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
}
function scrollToGrid() {
  const g = document.querySelector('.collabel');
  if (!g) return scrollToEdit();
  const y = g.getBoundingClientRect().top + window.pageYOffset - stickyTop() - 10;
  window.scrollTo({ top: Math.max(0, y), behavior:'smooth'});
}

// ----- hero video (แบบ Dior): autoplay/muted/loop + เล่นหลายคลิปต่อเนื่อง -----
// [15 ธ.ค. 69 · ERP ใบ #2653] ทีมคอนเทนต์เลือก Hero จาก ERP ได้ (site_clips place='hero' ที่เจ้าของกดขึ้นเว็บ)
//   เริ่มด้วย CONFIG.HERO_VIDEO เสมอ → พอโหลดฐานเสร็จ ถ้ามีคลิป hero จาก ERP ค่อยสลับ · ไม่มี/โหลดไม่ได้ = ของเดิม
let _heroClips = [], _heroIdx = 0, _heroPlayAt = null;
function setupHeroVideo() {
  const v = $('#heroVideo'), hero = $('#hero'), ctrl = $('#heroCtrl');
  if (!v || !hero) return;
  const cfg = (window.CONFIG || {});
  _heroClips = [].concat(cfg.HERO_VIDEO || []).filter(Boolean);
  if (cfg.HERO_POSTER) v.poster = cfg.HERO_POSTER;
  // ความเร็วเล่น (CONFIG.HERO_RATE): 1 = ปกติ, 0.7 = ช้าลงเล็กน้อย — เงียบอยู่แล้ว เสียงจึงไม่เพี้ยน
  const rate = Number(cfg.HERO_RATE) > 0 ? Number(cfg.HERO_RATE) : 1;
  if (rate !== 1) {
    v.defaultPlaybackRate = rate;
    v.addEventListener('loadedmetadata', () => { v.playbackRate = rate; });
  }
  _heroPlayAt = (i) => {
    if (!_heroClips.length) return;
    _heroIdx = i % _heroClips.length; v.loop = _heroClips.length === 1;
    v.src = _heroClips[_heroIdx]; v.load(); v.play().catch(() => {}); if (rate !== 1) v.playbackRate = rate;
  };
  // คลิปเดียว = ลูปในตัว; หลายคลิป = ต่อคลิปถัดไปเมื่อจบ (montage)
  v.addEventListener('ended', () => { if (_heroClips.length > 1) _heroPlayAt(_heroIdx + 1); });
  v.addEventListener('loadeddata', () => hero.classList.add('has-video'), { once: true });
  if (!_heroClips.length) return; // ไม่มีวิดีโอ → คงพื้นหลังไล่สีเดิม (ERP ส่ง hero มาทีหลังได้)
  if (ctrl) ctrl.hidden = false;
  _heroPlayAt(0);
}
async function applyErpHero() {
  if (!_heroPlayAt) return;
  let clips = [];
  try { clips = (await window.API.siteClips?.() || []).filter(c => c.place === 'hero' && c.kind === 'video' && c.url); } catch (e) { /**/ }
  if (!clips.length) return; // ไม่มี hero จาก ERP → ใช้ CONFIG.HERO_VIDEO ต่อ
  const v = $('#heroVideo'), ctrl = $('#heroCtrl');
  const urls = clips.map(c => c.url);
  if (urls.join('|') === _heroClips.join('|')) return;
  _heroClips = urls;
  if (v && clips[0].poster) v.poster = clips[0].poster;
  if (ctrl) ctrl.hidden = false;
  _heroPlayAt(0);
}
function toggleHeroMute() {
  const v = $('#heroVideo'), b = $('#heroMute'); if (!v || !b) return;
  v.muted = !v.muted;
  b.querySelector('.ic-mute').hidden = !v.muted;
  b.querySelector('.ic-vol').hidden = v.muted;
}
function toggleHeroPlay() {
  const v = $('#heroVideo'), b = $('#heroPlay'); if (!v || !b) return;
  if (v.paused) { v.play().catch(() => {}); } else { v.pause(); }
  b.querySelector('.ic-pause').hidden = v.paused;
  b.querySelector('.ic-play').hidden = !v.paused;
}

// ----- apply static (non-dynamic) text for current language -----
function applyStatic() {
  document.documentElement.lang = lang;
  const set = (id, k, html) => { const e = document.getElementById(id); if (e) e[html?'innerHTML':'textContent'] = t(k); };
  set('promo','promo'); set('creditLabel','creditLabel');
  if (depHours()) { const e = document.getElementById('promo'); if (e) e.textContent += lang === 'th' ? ` · คืนมัดจำใน ${depHours()} ชม.` : ` · deposit back in ${depHours()}h`; }
  set('heroKicker','heroKicker'); set('heroTitle','heroTitle', true); set('heroSub','heroSub'); set('heroCta','heroCta');
  set('loginLabel','login');
  set('stylistLabel','stylistLabel'); set('stylistBtn','stylistBtn');
  set('collTitle','collTitle'); set('collSub','collSub');
  set('introHouse','introHouse'); set('introTag','introTag'); set('introSub','introSub'); set('introEnter','introEnter');
  const vi = $('#venueInput'); if (vi) vi.placeholder = t('stylistPlaceholder');
  const vt = t('vTime'); if (vt && typeof vt === 'object') { ['','morning','day','evening','night'].forEach(k => { const o = document.getElementById('vtOpt_'+k); if (o) o.textContent = vt[k] || ''; }); }
  const cyc = t('cyc'); for (let i = 0; i < 4; i++) { const e = document.getElementById('cyc'+ i); if (e) e.textContent = cyc[i]; }
  // editorial ท้ายหน้า — eyebrow เล็กๆ คงอังกฤษแบรนด์ไว้ใน HTML, แปลเฉพาะหัวข้อ+เนื้อหา
  ['edEditTitle','maniLead','maniBody','howTitle','step1H','step1P','step2H','step2P','step3H','step3P','step4H','step4P','wishCap','wishBody','wishBtn','nightBody'].forEach(k => set(k, k));
}

function setLang(l) {
  lang = l; localStorage.setItem('lloop_lang', l);
  $('#langTH')?.classList.toggle('on', l ==='th');
  $('#langEN')?.classList.toggle('on', l ==='en');
  document.querySelectorAll('.langbtn').forEach(b => b.classList.toggle('on', b.dataset.l === l));
  closeDetail(); closeProfile();
  applyStatic();
  renderEvent(); renderCatnav(); renderChips(); renderDiscover(); renderFilters(); renderDatebar(); renderGrid();
  renderPersonalRail(); renderNight(); renderWishTop();
  // เมนู drawer เปิดค้างอยู่ → rebuild ให้ label เปลี่ยนภาษาทันที (ปุ่ม TH/EN อยู่ในเมนูนี้)
  if ($('#menuOverlay')?.classList.contains('open')) openMenu();
  updateCurNote();
  $('#vresult').classList.remove('show');
}

// ===== ไซส์ของฉัน =====
// ชุดในคลังส่วนใหญ่ยังไม่มีตัวเลขวัดจริง (อก/เอว/สะโพก) มีแต่ป้ายไซส์ S/M/L
// เดิมถ้าชุดไม่มีตัวเลขวัด ระบบจะคืน null แล้วตกไปใช้คะแนนกลาง 55 เท่ากันทุกตัว
// ผลคือ "แนะนำสำหรับคุณ" ไม่ได้อิงไซส์จริงของลูกค้าเลย จึงเพิ่มการเทียบระดับป้ายไซส์เป็นชั้นสำรอง
const SIZE_KEYS = ['XS','S','M','L','XL','XXL'];
// สัดส่วนกลางของแต่ละไซส์ (นิ้ว): อก · เอว · สะโพก
const SIZE_CHART = { XS:[31,25,34], S:[33,26.5,36], M:[35,28.5,38], L:[37.5,31,40.5], XL:[40,33.5,43], XXL:[43,36.5,46] };
// ไซส์ของฉัน: ใช้ "ไซส์ที่ใส่ประจำ" ถ้ากรอกไว้ ไม่งั้นคำนวณจากสัดส่วนที่บันทึกไว้
function mySizeBand(c) {
  c = c || CUSTOMER || {};
  const us = String(c.size || '').toUpperCase().trim();
  if (SIZE_KEYS.includes(us)) return us;
  if (c.bust_in == null && c.waist_in == null && c.hip_in == null) return null;
  let best = null, bd = 1e9;
  SIZE_KEYS.forEach(k => {
    const m = SIZE_CHART[k]; let d = 0, n = 0;
    if (c.bust_in  != null) { d += Math.abs(c.bust_in  - m[0]) * 1.2; n++; }
    if (c.waist_in != null) { d += Math.abs(c.waist_in - m[1]) * 1.0; n++; }
    if (c.hip_in   != null) { d += Math.abs(c.hip_in   - m[2]) * 0.8; n++; }
    d /= (n || 1);
    if (d < bd) { bd = d; best = k; }
  });
  return best;
}
// ===== พอดี หลวม หรือคับ: เกณฑ์เดียวใช้ทุกจุด (การ์ด · หน้าชุด · ปุ่มไซส์ · แนะนำสำหรับคุณ) =====
// เจ้าของเคาะ 16 ธ.ค. 69: เอวพอดีถึงจะสวย · อกหลวมเสริมฟองน้ำได้ · สะโพกหลวมแค่บอกไว้
//   คับ   = ตัวเราใหญ่กว่าชุดเกินครึ่งนิ้ว (ผ้ายืดเผื่อให้อีก 1–2 นิ้ว)
//   หลวม = ชุดใหญ่กว่าตัวเราเกินระยะนี้ (นิ้ว) นับจากกลางช่วงที่ร้านบอก
const FIT_ROOM = { bust: 1, waist: 1, hip: 3 };
const FIT_PAD_MAX = 2;   // อกหลวมไม่เกินนี้ เสริมฟองน้ำแล้วใส่ได้
const FIT_BELT_MAX = 3;  // เอวหลวมเกินนี้ คาดเข็มขัดก็ไม่ช่วย บอกให้เลือกตัวเล็กกว่า
function fitSlack(g) {
  let slack = g.stretch === 'stretchy' ? 2 : g.stretch === 'slight' ? 1 : 0;
  // รีวิวจริงจากลูกค้าช่วยขยับเกณฑ์คับ (มีตั้งแต่ 3 รีวิว)
  if ((g.fitN||0) >= 3 && g.fitAvg != null) slack = Math.max(-1, Math.min(2.5, slack + g.fitAvg * 0.5 * (Math.min(g.fitN,8)/8)));
  return slack;
}
// สะโพก: แบรนด์ที่บอกเป็นช่วง เก็บเลขบนไว้ใน source_meta.hip_max
const hipOf = g => g.hip == null ? null : [g.hip, Math.max(g.hip, Number((g.sourceMeta || {}).hip_max) || 0)];
// เทียบทีละส่วนเฉพาะที่มีตัวเลขทั้งสองฝั่ง → [{k,st,body,lo,hi,over,room}]
function fitParts(c, g) {
  if (!c || !g) return [];
  const slack = fitSlack(g);
  return [['bust', c.bust_in, g.bust], ['waist', c.waist_in, g.waist], ['hip', c.hip_in, hipOf(g)]]
    .filter(([, b, r]) => Number(b) > 0 && r && Number(r[0]) > 0)
    .map(([k, b, r]) => {
      const body = Number(b), lo = Number(r[0]), hi = Number(r[1] || r[0]);
      const over = body - hi, room = (lo + hi) / 2 - body;
      const st = over > slack + 0.5 ? 'tight' : (body >= lo - 0.5 || room <= FIT_ROOM[k]) ? 'fit' : 'loose';
      return { k, st, body, lo, hi, over, room };
    });
}
// คืน { score, from, parts } · from = 'measured' (มีทั้งอกและเอว) | 'partial' (มีบางส่วน) | 'size' (เทียบป้ายไซส์) | 'free'
function fitInfo(c, g) {
  c = c || {}; if (!g) return null;
  const parts = fitParts(c, g);
  if (parts.length) {
    const full = ['bust','waist'].every(k => parts.some(x => x.k === k));
    let score = full ? 100 : 88;   // ยังรู้ไม่ครบ ไม่ให้แซงตัวที่เทียบได้ครบ
    parts.forEach(x => {
      if (x.st === 'tight') score -= 20 + (x.over - fitSlack(g)) * 12;          // คับ = ใส่ไม่ได้ ให้อยู่ท้ายกว่าหลวม
      else if (x.body < x.lo) score -=
          x.k === 'waist' ? x.room * (x.st === 'loose' ? 11 : 3)
        : x.k === 'bust'  ? x.room * (x.st === 'loose' ? 5 : 2)
        : Math.max(0, x.room - 2) * 3;
    });
    const L = fitLength(c, g);
    if (L && L.from) score -= 12;   // ชุดนี้ลงตัวกับคนที่สูงกว่า
    return { score: Math.max(0, Math.min(100, Math.round(score))), from: full ? 'measured' : 'partial', parts };
  }
  // ชุดมีแต่ป้ายไซส์ เทียบกับไซส์ของลูกค้า (ยังดีกว่าให้คะแนนกลางเท่ากันหมด)
  const mine = mySizeBand(c);
  if (!mine) return null;
  const gs = String(g.size || '').toUpperCase().trim();
  if (gs === 'FREE') return { score: 78, from: 'free', parts };
  if (!SIZE_KEYS.includes(gs)) return null;
  const d = SIZE_KEYS.indexOf(gs) - SIZE_KEYS.indexOf(mine);
  const ad = Math.abs(d);
  let sc = ad === 0 ? 92 : ad === 1 ? 68 : ad === 2 ? 40 : 15;
  if (g.stretch === 'stretchy') sc += 10; else if (g.stretch === 'slight') sc += 5;
  if (d > 0) sc += 6;                      // ชุดใหญ่กว่าไซส์เรา ยังใส่ได้ง่ายกว่าชุดที่เล็กกว่า
  if ((g.fitN||0) >= 3 && g.fitLabel === 'small' && d <= 0) sc -= 12;   // ลูกค้าบอกว่าใส่เล็ก
  if ((g.fitN||0) >= 3 && g.fitLabel === 'large' && d >= 0) sc -= 8;    // ลูกค้าบอกว่าใส่หลวม
  return { score: Math.max(0, Math.min(100, Math.round(sc))), from: 'size', parts };
}
function fitConfidence(c, g) { const r = fitInfo(c, g); return r ? r.score : null; }
// ===== ความยาวชุดบนตัวลูกค้า + ส้นที่กำลังสวย (เจ้าของสั่ง 17 ธ.ค. 69) =====
//   ชายชุดสูงจากพื้นตอนเท้าเปล่า = ระดับที่ชุดเริ่ม − ความยาวชุด (ซม. ทั้งหมด)
//   ระดับที่ชุดเริ่ม: บ่าหรือสาย 84% ของส่วนสูง · เกาะอก 76% (source_meta.length_from = 'bust')
//   เทียบกับรูปแบรนด์ที่บอกส่วนสูงนางแบบแล้ว ตรงในราว 5 ซม.
//   ส้น: ชุดยาวถึงพื้น = ส้นที่ยกชายให้พอดีพื้น แต่ไม่เกิน 1 ใน 20 ของส่วนสูง (สูง 160 = 8 ซม.) ขากับตัวจะได้สัดส่วน
//        ยกแล้วยังยาวกว่านั้น = ชุดตั้งใจให้กรอมพื้น · กรอมเกิน 5 ซม. จะเดินลำบาก จึงบอกส่วนสูงที่ชุดนี้ลงตัวแทน
const LEN_TOP = { body: 0.84, bust: 0.76 }, HEEL_PART = 1 / 20, SWEEP_MAX = 5;
// [ชายสูงจากพื้นเกินกี่ส่วนของส่วนสูง, ถึงตรงไหน, ส้นต่ำสุด, ส้นสูงสุด (นิ้ว)] · ชายตัดกลางน่องทำให้ขาดูสั้น จึงแนะนำส้น
const HEMS = [[0.31, 'above', 0, 3], [0.25, 'knee', 0, 3], [0.16, 'calf', 2, 3], [0.09, 'low', 1, 3], [0.02, 'ankle', 0, 2]];
const tallOf = c => { const n = Number((c || {}).height_cm); return n >= 120 && n <= 210 ? n : 0; };   // พิมพ์ผิดหน่วย (1.6) = ยังไม่กรอก
// → { at, heel:[ต่ำ,สูง] นิ้ว } หรือ { at, from } เมื่อชุดลงตัวกับคนสูง from ซม. ขึ้นไป · คำนวณไม่ได้ = null
function fitLength(c, g) {
  const tall = tallOf(c), len = Number((g || {}).length);
  if (!tall || !(len > 0) || !['dress', 'jumpsuit'].includes(g.category)) return null;
  const top = LEN_TOP[(g.sourceMeta || {}).length_from === 'bust' ? 'bust' : 'body'], hem = tall * top - len;
  const z = /\bmini\b/i.test(g.name || '') ? HEMS[0] : HEMS.find(x => hem / tall > x[0]);
  if (z) return { at: z[1], heel: [z[2], z[3]] };
  const most = tall * HEEL_PART, sweep = -hem - most, top3 = Math.round(most / 2.54 * 2) / 2;
  if (sweep > SWEEP_MAX) return { at: 'sweep', from: Math.ceil((len - SWEEP_MAX) / (top + HEEL_PART)) };
  if (sweep > 0) return { at: 'sweep', heel: [top3, top3] };
  const need = Math.max(0, 1 - hem) / 2.54, lo = need < 0.4 ? 0 : Math.max(1, Math.floor(need));   // เผื่อให้ชายพ้นพื้น 1 ซม.
  return { at: 'floor', heel: lo ? [Math.min(lo, top3), Math.min(lo + 1, top3)] : [0, 2] };
}
const HEM_TH = { above: 'เหนือเข่า', knee: 'เข่า', calf: 'กลางน่อง', low: 'ใต้น่อง', ankle: 'ข้อเท้า', floor: 'ถึงพื้น', sweep: 'กรอมพื้น' };
const HEM_EN = { above: 'Above knee', knee: 'Knee', calf: 'Mid-calf', low: 'Low calf', ankle: 'Ankle', floor: 'Floor', sweep: 'Sweeping' };
const inUnit = () => gMUnit === 'cm' ? t('cm') : (lang === 'th' ? 'นิ้ว' : 'in');
// "1–2 นิ้ว" · "แบน–2 นิ้ว" (ส้นแบนก็สวย) · "3 นิ้ว"
function heelText([lo, hi]) {
  const n = v => gMUnit === 'cm' ? Math.round(v * 2.54) : v;
  return `${lo === hi ? '' : `${lo ? n(lo) : lang === 'th' ? 'แบน' : 'flat'}–`}${n(hi)} ${inUnit()}`;
}
// นิ้ว → ตัวเลขตามหน่วยที่เลือก · ช่วง [lo,hi] → "25–26"
const bodyNum = x => gMUnit === 'cm' ? Math.round(x * 2.54) : Math.round(x * 10) / 10;
const bodySpan = r => { const x = bodyNum(r[0]), y = bodyNum(r[1] == null ? r[0] : r[1]); return x === y ? `${x}` : `${x}–${y}`; };
// ===== คำตอบบรรทัดเดียวบนการ์ดไซส์ (เจ้าของสั่ง 17 ธ.ค. 69: ไม่ใช้คำเชิงลบ) =====
//   ok  = พอดีตัวคุณ · tip = ใส่สวยเมื่อมีตัวช่วย · for = ชุดนี้ลงตัวกับคนอีกขนาด บอกขนาดนั้นตรง ๆ ไม่บอกว่าพอดี
function fitVerdict(c, g) {
  const th = lang === 'th', parts = fitParts(c, g);
  if (!parts.length) return null;
  const w = parts.find(x => x.k === 'waist'), b = parts.find(x => x.k === 'bust');
  const far = x => x.st === 'tight' ? x.over + 10 : x.st === 'loose' && x.room > (x.k === 'waist' ? FIT_BELT_MAX : x.k === 'bust' ? FIT_PAD_MAX : 99) ? x.room : 0;
  const off = parts.filter(far).sort((x, y) => (y.k === 'waist') - (x.k === 'waist') || far(y) - far(x))[0];   // เอวคือจุดตัดสิน จึงบอกเอวก่อน
  if (off) { const s = `${bodySpan([off.lo, off.hi])} ${inUnit()}`;
    return { tone: 'for', text: th ? `เหมาะกับ${t(off.k)} ${s}` : `Made for a ${s} ${t(off.k).toLowerCase()}` }; }
  const L = fitLength(c, g);
  if (L && L.from) return { tone: 'for', tall: true, text: th ? `สวยกับส่วนสูง ${L.from} ซม. ขึ้นไป` : `Best from ${L.from} cm tall` };
  if (!w) return null;   // ยังไม่รู้เอว บอกว่าพอดีตัวไม่ได้
  const belt = w.st === 'loose', pad = !!b && b.st === 'loose';
  if (!belt && !pad) return { tone: 'ok', text: th ? 'พอดีตัวคุณ' : 'Fits you' };
  return { tone: 'tip', text: th ? `${[belt && 'คาดเข็มขัด', pad && 'เสริมฟองน้ำ'].filter(Boolean).join(' ')} กำลังสวย`
    : `Lovely with ${[belt && 'a belt', pad && 'bust pads'].filter(Boolean).join(' and ')}` };
}
const fitsMe = g => { const v = fitVerdict(CUSTOMER, g); return !!v && v.tone !== 'for'; };
// ป้ายบนการ์ด: ติดเฉพาะตัวที่พอดี ตัวอื่นไม่ติดป้าย
function fitWord(c, g) { const v = fitVerdict(c, g); return v && v.tone === 'ok' ? v.text : ''; }
// โน้ตฟิตจากลูกค้าจริง (โชว์เมื่อมีรีวิวพอ) — คืน {text,cls} หรือ null
function fitNote(g) {
  if (!g || (g.fitN||0) < 3 || !g.fitLabel) return null;
  const th = lang === 'th';
  if (g.fitLabel === 'small') return { text: th ? 'ลูกค้าแนะนำให้เลือกใหญ่ขึ้นหนึ่งไซส์' : 'Renters suggest one size up', cls:'small' };
  if (g.fitLabel === 'large') return { text: th ? 'ลูกค้าบอกว่าใส่สบาย' : 'Renters say it is roomy', cls:'large' };
  return { text: th ? 'ลูกค้าส่วนใหญ่บอกว่าใส่พอดี' : 'Renters say true to size', cls:'true' };
}

// ความคุ้ม — ประหยัดกี่บาท เทียบราคาซื้อ (คิดจากค่าเช่า 3 วัน) · เจ้าของสั่งใช้จำนวนเงินแทน % 16 ธ.ค. 69
function savingsBaht(g) {
  const pay = g && staffPrice(g.price);
  return g && g.retail && pay && g.retail > pay ? Math.round(g.retail - pay) : null;
}
// ราคาเช่า + มูลค่าชุด ใต้ชื่อชุด (เดิมเป็นป้ายลอยใต้ปฏิทิน)
function priceRow(g) {
  const th = lang === 'th', sv = savingsBaht(g);
  const now = subCovers(g) ? `<b>${th ? 'รวมในแพ็กเกจ' : 'Included in plan'}</b>`
    : hasPrice(g) ? `<b>${money(staffPrice(g.price))}</b><span>${th ? '/ เช่า 3 วัน' : '/ 3-day rental'}</span>${staffTag()}`
    : `<b>${priceText(g)}</b>`;
  const val = g.retail ? `<div class="prval"><span>${th ? 'มูลค่าชุด' : 'Worth'} ${money(g.retail)}</span>${sv ? `<i>${th ? 'ประหยัด' : 'Save'} ${money(sv)}</i>` : ''}</div>` : '';
  return `<div class="pricerow"><div class="prnow">${now}</div>${val}</div>`;
}
// คะแนน"แนะนำสำหรับคุณ"— รวม fit + โทนสี + สไตล์จากโปรไฟล์/พาร์ทเนอร์ (style_profile)
function personalScore(g) {
  const c = CUSTOMER;
  const fit = fitConfidence(c, g);
  let s = (fit!= null? fit : 55); // ฐานจากความพอดี
  if (g.season === c.my_color_season) s += 25; // เข้าโทนสีส่วนตัว
  const sp = c.style_profile || {};
  if (sp.brands && sp.brands.includes(g.brand)) s += 18; // แบรนด์ที่ชอบ (พาร์ทเนอร์วิเคราะห์)
  if (sp.categories && g.category && sp.categories.includes(g.category)) s += 18;
  if (sp.avoid_colors && g.colors.some(col => sp.avoid_colors.includes(col[1]))) s -= 20;
  if (EVENT && g.occasion_tags.includes(EVENT.occasion)) s += 12; // ตรงกับงานในปฏิทิน
  // ML-lite: รสนิยมที่เรียนจากพฤติกรรมจริง (category/brand/season ที่ลูกค้าสนใจเอง)
  const tt = c._taste;
  if (tt && tt.n >= 5) {
    s += Math.round((tt.categories && tt.categories[g.category] || 0) * 40);
    s += Math.round((tt.brands && tt.brands[g.brand] || 0) * 30);
    s += Math.round((tt.seasons && tt.seasons[g.season] || 0) * 20);
  }
  return s;
}

function renderEvent() {
  const el = $('#eventBanner');
  if (!EVENT) { el.style.display ='none'; return; }
  el.style.display ='flex';
  el.innerHTML =`
    <div class="cal"><span class="d">${EVENT.day}</span><span class="m">${EVENT.month}</span></div>
    <div class="txt">
      <div class="lbl">${t('eventLbl')}</div>
      <div class="ttl">${EVENT.title} · ${dressName(EVENT.dress_code)}</div>
      <div class="sub">${t('eventChosenPre')} ${occName(EVENT.occasion)} ${t('eventChosenPost')}</div>
    </div>
    <button onclick="setOccasion('${EVENT.occasion}')">${t('eventView')}</button>`;
}

// โอกาสเลือกที่แท็บบนสุดที่เดียว (เดิมมีชิปซ้ำอีกแถว)
function renderChips() {}

// ===== Discover — เลือกตามโอกาส + มู้ด (มู้ด = กลุ่มสไตล์จาก taxonomy แบรนด์) =====
const MOOD_LABEL = {
  th:{ minimal:'มินิมอล', feminine:'หวานเฟมินีน', statement:'ออกงาน เปรี้ยว', party:'สดใสปาร์ตี้', korean:'เกาหลี', outer:'โค้ทเลเยอร์', swim:'ทะเล บีช' },
  en:{ minimal:'Minimal', feminine:'Feminine', statement:'Statement', party:'Playful', korean:'Korean', outer:'Outerwear', swim:'Beachwear' }
};
const MOOD_ORDER = ['minimal','feminine','statement','party','korean','outer','swim'];
function garmentGroup(g){ const m = window.LLOOP_BRANDS && window.LLOOP_BRANDS.lookup(g.brand); return m ? m.group : null; }
// ชื่อแบรนด์มาตรฐานของชุด (กันสะกด/ตัวพิมพ์เพี้ยนตอน intake → ชิป/ฟิลเตอร์ไม่แตกเป็นหลายแบรนด์)
function gbrand(g){ return window.LLOOP_BRANDS ? window.LLOOP_BRANDS.canon(g.brand) : (g.brand || ''); }
// เมื่อมีหลายแบบสะกด (lookbook/Lookbook) เลือกตัวที่ดูดีกว่า (มีพิมพ์ใหญ่)
function nicerBrand(cur, cand){ return (!cur || (/[A-Z]/.test(cand) && !/[A-Z]/.test(cur))) ? cand : cur; }
const OCC_SUB = {
  th:{ wedding_guest:'ค็อกเทล · สุภาพ', dinner:'หรู · โรแมนติก', party:'เด่น · สนุก', cafe:'ลำลองมีสไตล์', work:'สมาร์ทแคชชวล', trip:'เบา พลิ้ว สดใส', graduation:'ทางการ · ถ่ายรูป', festival:'สดใส · สนุก', merit:'สุภาพเรียบร้อย', date:'หวาน · มั่นใจ' },
  en:{ wedding_guest:'Cocktail · polished', dinner:'Refined · romantic', party:'Bold · fun', cafe:'Casual, with style', work:'Smart casual', trip:'Light & breezy', graduation:'Formal · photo-ready', festival:'Bright · fun', merit:'Modest · neat', date:'Sweet · confident' }
};

// ช่องเลือกแบบเดียวกันทุกช่อง: ตัวหนังสืออยู่กลางปุ่ม แตะแล้วเปิดรายการของเครื่อง (select โปร่งใสทับอยู่)
function filterPick(label, opts, val, fn){
  const now = opts.find(o => String(o[0]).toLowerCase() === String(val).toLowerCase()) || opts[0];
  return `<label class="fpick${now[0] ? ' on' : ''}"><span>${esc(now[1])}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg><select aria-label="${label}" onchange="${fn}(this.value)">${opts.map(o => `<option value="${esc(o[0])}"${o === now ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;
}
function moodSelect(){
  const groups = new Set(GARMENTS.map(garmentGroup).filter(Boolean));
  const moods = MOOD_ORDER.filter(k => groups.has(k));
  if (moods.length < 2) return '';
  const L = MOOD_LABEL[lang] || MOOD_LABEL.th;
  return filterPick(lang==='th'?'มู้ด':'Mood', [['', lang==='th'?'ทุกมู้ด':'Any mood'], ...moods.map(k => [k, L[k]||k])], fMood || '', 'setMood');
}
function renderDiscover(){ renderFilters(); }
function pickOccasion(tg){ setOccasion(fOccasion===tg?null:tg); scrollToEdit(); }
function setMood(k){ fMood = k || null; renderFilters(); renderGrid(); }

// เฉดสีสำรองตาม personal-color season — ใช้เมื่อชุดยังไม่ได้แท็กสีจริง (color_hex ว่าง)
// เพื่อให้แถบกรองสีมีเฉดให้เลือกเสมอ ไม่ใช่วงเทา placeholder วงเดียว
const SEASON_SHADE = {
  spring:  ['พีชอุ่น', '#E7A977'],
  summer:  ['ฟ้าหม่น', '#A9B8C9'],
  autumn:  ['เทอราคอตต้า', '#C77B4E'],
  winter:  ['น้ำเงินหมึก', '#15233F'],
  neutral: ['เบจครีม', '#D8C8AE'],
};
const PLACEHOLDER_HEX = '#E7E2DA';
// เติมสีให้ชุดที่ยังไม่มี color_hex จริง (เหลือเป็นเทา default) ด้วยเฉดตามโทนสี
function normalizeGarmentColors() {
  GARMENTS.forEach(g => {
    const real = (g.colors || []).filter(c => c && c[1] && c[1] !== PLACEHOLDER_HEX && c[0] !== '…');
    if (real.length) { g.colors = real; return; }
    const sh = SEASON_SHADE[g.season];
    if (sh) g.colors = [sh.slice()];        // fallback ตามโทนสีส่วนตัวของชุด
  });
}

// ===== กลุ่มสี (rainbow) — ยุบเฉดใกล้กันเป็นกลุ่มเดียว, กดได้เฉดใกล้เคียงด้วย =====
const COLOR_FAMILIES = [
  {key:'pink',   th:'ชมพู',        en:'Pink',   hex:'#E6A6B6'},
  {key:'red',    th:'แดง',         en:'Red',    hex:'#C25B5B'},
  {key:'peach',  th:'พีช/ส้ม',     en:'Peach',  hex:'#E6B295'},
  {key:'yellow', th:'เหลือง',      en:'Yellow', hex:'#E6CE8E'},
  {key:'green',  th:'เขียว',       en:'Green',  hex:'#9CB089'},
  {key:'blue',   th:'ฟ้า/น้ำเงิน',  en:'Blue',   hex:'#9DB6CC'},
  {key:'purple', th:'ม่วง',        en:'Purple', hex:'#B3A8C9'},
  {key:'brown',  th:'น้ำตาล',      en:'Brown',  hex:'#A6845C'},
  {key:'cream',  th:'ครีม/ขาว',    en:'Cream',  hex:'#F1EADC'},
  {key:'grey',   th:'เทา',         en:'Grey',   hex:'#B6B2AA'},
  {key:'black',  th:'ดำ',          en:'Black',  hex:'#2E2E2E'},
];
function _hexHSL(hex){ let h=String(hex||'').replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join(''); if(h.length<6) return null;
  const r=parseInt(h.slice(0,2),16)/255,g=parseInt(h.slice(2,4),16)/255,b=parseInt(h.slice(4,6),16)/255;
  const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2; let s=0,hue=0;
  if(mx!==mn){const d=mx-mn; s=l>0.5?d/(2-mx-mn):d/(mx+mn); hue=mx===r?((g-b)/d+(g<b?6:0)):mx===g?(b-r)/d+2:(r-g)/d+4; hue*=60;}
  return {h:hue,s,l}; }
function classifyHex(hex){ const c=_hexHSL(hex); if(!c) return 'cream'; const {h,s,l}=c;
  const pal=COLOR_FAMILIES.find(f=>f.hex.toLowerCase()===String(hex).toLowerCase()); if(pal) return pal.key;  // สีในจานของเราเอง ไม่ต้องเดา
  if(l>=0.85 && (1-Math.abs(2*l-1))*s <= 0.12) return 'cream';  // สว่างมาก+อิ่มสีต่ำ = ครีม/ขาว (ชมพูอ่อน/ฟ้าอ่อนไม่นับ)
  if(l<=0.22) return 'black'; if(s<=0.12) return 'grey';
  if(h>=25&&h<=55&&l>=0.6&&l<=0.86&&s<=0.45) return 'cream';  // beige/nude/แซนด์/แชมเปญ = โทนครีม (โผล่ตอนกรอง "ครีม")
  if(h>=15&&h<=50&&s<=0.5&&l<=0.6) return 'brown';
  if(h<15||h>=330) return (l>0.62||(s<0.4&&l>=0.5))?'pink':'red';  // เข้ม = แดง (เดิมแดงเบอร์กันดีหลุดไปอยู่ชมพู)
  if(h<45) return 'peach'; if(h<68) return 'yellow'; if(h<165) return 'green';
  if(h<255) return 'blue'; if(h<300) return 'purple'; return 'pink'; }
function classifyName(name){ const n=String(name||'').toLowerCase();
  if(/black|noir|onyx/.test(n)) return 'black';
  if(/grey|gray|charcoal|graphite/.test(n)) return 'grey';
  if(/cocoa|latte|coffee|brown|\btan\b|caramel|mocha|matin|mustard|chestnut|toffee|khaki/.test(n)) return 'brown';
  if(/olive|sage|matcha|mint|green|moss|pistachio/.test(n)) return 'green';
  if(/\bblue\b|bleu|periwinkle|sky|denim|navy|cornflower/.test(n)) return 'blue';
  if(/lavender|lilac|violet|purple|mauve|wisteria/.test(n)) return 'purple';
  if(/yellow|lemon|butter|\bcorn\b|gold|honey|banana|custard/.test(n)) return 'yellow';
  if(/peach|coral|apricot|terracotta|orange|salmon/.test(n)) return 'peach';
  if(/pink|blush|rosy|\brose\b|flamingo|cherry|sugar|fleur|bouquet|sakura|magenta|fuchsia|dandelion/.test(n)) return 'pink';
  if(/\bred\b|ruby|scarlet|crimson|wine|burgundy/.test(n)) return 'red';
  return 'cream'; }
// สีหลักของชุด (1 สี) — operator ตั้งเอง > เดาจาก hex > เดาจากชื่อ
function familiesOf(g){ const fams=new Set();
  if(g.colorFamily) fams.add(g.colorFamily);
  (g.colors||[]).forEach((c,i)=>{ const hex=c[1]; if(i===0&&g.colorFamily) return;  // สีหลักมีคนเลือกกลุ่มไว้แล้ว
    if(hex&&hex!==PLACEHOLDER_HEX) fams.add(classifyHex(hex)); else if(c[0]&&c[0]!=='…') fams.add(classifyName(c[0])); });
  if(!fams.size) fams.add('cream'); return fams; }
function renderFilters() {
  // ปุ่มสีเดียว (rainbow) → เปิด modal เลือกสี/ดูดสีจากรูป
  const brands = [...new Set(GARMENTS.map(g => gbrand(g)).filter(Boolean))];  // canonical — ให้ตรงกับที่ filter เทียบ (gbrand) ไม่งั้นบางแบรนด์กรองแล้วว่าง
  const selFams = fColors.map(k => COLOR_FAMILIES.find(f => f.key === k)).filter(Boolean);
  const colorBtn = `<button class="colorpick ${fColors.length?'on':''}" onclick="openColorModal()">${selFams.length ? `<span class="cpdots">${selFams.slice(0,6).map(f=>`<i style="background:${f.hex}"></i>`).join('')}</span>${lang==='th'?`${selFams.length} สี`:`${selFams.length}`}` : `<i class="rainbow"></i>${lang==='th'?'เลือกสี':'Colour'}`}</button>`;
  // ปุ่ม "ลาย/เนื้อผ้า" — เปิด picker เหมือนปุ่มสี (ไอคอนลายจุด 24px ให้สูงเท่าปุ่มสี)
  const fabIcon = `<i style="width:24px;height:24px;border-radius:50%;background:radial-gradient(rgba(90,70,110,.85) 1.2px,transparent 1.5px) 0 0/5px 5px, #EFE9DE;border:1px solid rgba(0,0,0,.08);flex:none"></i>`;
  const fabricBtn = fabricsPresent().length ? `<button class="colorpick ${fFabric.length?'on':''}" onclick="openFabricModal()">${fabIcon}${fFabric.length ? (lang==='th'?`${fFabric.length} ลาย`:`${fFabric.length}`) : (lang==='th'?'ลาย/ผ้า':'Fabric')}</button>` : '';
  $('#filters').innerHTML =`
    ${colorBtn}
    ${fabricBtn}
    ${filterPick(lang==='th'?'แบรนด์':'Brand', [['', t('allBrands')], ...brands.map(b => [b, b])], fBrand || '', 'setBrand')}
    ${moodSelect()}
    <span id="quickRow" class="quickrow"></span>`;
  renderQuickFilters();
}

// ===== Quick filters: มาใหม่ / ช่วงราคา / ว่างวันฉัน (รวมแถบเดียว) =====
function priceOk(g){ if(!fPrice) return true; const p=Number(g.price||0); return fPrice==='lo'? p<=300 : fPrice==='mid'? (p>300&&p<=500) : fPrice==='hi'? p>500 : true; }
function renderQuickFilters(){
  const el=$('#quickRow'); if(!el) return;
  const TH=lang==='th';
  const PL={lo:'≤'+money(300),mid:money(300)+'–'+money(500).replace(/^≈/,''),hi:money(500)+'+'};
  el.innerHTML =
    (GARMENTS.some(g=>g.isNew) ? `<button class="qf ${fNewOnly?'on':''}" onclick="setNewOnly()">${TH?'มาใหม่':'New'}</button>` : '')+  // ซ่อนถ้าไม่มีของใหม่ (กันกดแล้วว่าง)
    filterPick(TH?'งบ':'Budget', [['', TH?'ทุกราคา':'Any price'], ...Object.entries(PL)], fPrice || '', 'setPrice');
}
// ลาย/เนื้อผ้าที่มีจริงในสต็อก (เรียงตามลำดับที่อ่านง่าย)
const FABRIC_ORDER=['lace','floral','print','embroidered','sequin','glitter','ruffle','pleated','bow','cutout','sheer','satin','chiffon','tulle','velvet','knit','feather','solid'];
function fabricsPresent(){ return FABRIC_ORDER.filter(k=>GARMENTS.some(g=>Array.isArray(g.tags)&&g.tags.includes(k))); }
function openFabricModal(){
  const TH=lang==='th'; const present=fabricsPresent();
  const chip=k=>{ const n=GARMENTS.filter(g=>(g.tags||[]).includes(k)).length; const on=fFabric.includes(k);
    return `<button data-fk="${k}" onclick="toggleFabricPick('${k}',this)" style="border:1px solid ${on?'#04342C':'#E0DED9'};background:${on?'#04342C':'#fff'};color:${on?'#fff':'#1a1a1a'};border-radius:20px;padding:8px 14px;font-size:13px;cursor:pointer">${fabricLabel(k)} <span style="opacity:.55;font-size:11px">${n}</span></button>`; };
  const ov=document.createElement('div'); ov.id='fabricModal';
  ov.style.cssText='position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.35);display:flex;align-items:flex-end;justify-content:center';
  ov.onclick=e=>{ if(e.target===ov) closeFabricModal(); };
  ov.innerHTML=`<div style="background:#fff;width:100%;max-width:520px;border-radius:18px 18px 0 0;padding:18px 18px 22px;max-height:80vh;overflow:auto">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
      <div style="font-weight:700;font-size:16px">${TH?'ลาย / เนื้อผ้า':'Pattern / Fabric'}</div>
      <button onclick="closeFabricModal()" style="border:0;background:none;font-size:22px;cursor:pointer;line-height:1">×</button></div>
    <div style="font-size:12px;color:#86857F;margin-bottom:14px">${TH?'เลือกได้หลายอย่าง':'Pick any'}</div>
    <div id="fabricChips" style="display:flex;flex-wrap:wrap;gap:8px">${present.map(chip).join('')}</div>
    <div style="display:flex;gap:10px;margin-top:18px">
      <button onclick="clearFabric()" style="flex:1;border:1px solid #E0DED9;background:#fff;border-radius:10px;padding:11px;cursor:pointer">${TH?'ล้าง':'Clear'}</button>
      <button onclick="closeFabricModal()" style="flex:2;border:0;background:#04342C;color:#fff;border-radius:10px;padding:11px;cursor:pointer;font-weight:600">${TH?'ดูชุด':'Show dresses'}</button></div></div>`;
  document.body.appendChild(ov); document.body.style.overflow='hidden';
}
function closeFabricModal(){ const o=document.getElementById('fabricModal'); if(o) o.remove(); document.body.style.overflow=''; }
function toggleFabricPick(k,btn){ const i=fFabric.indexOf(k); if(i<0)fFabric.push(k); else fFabric.splice(i,1); const on=fFabric.includes(k);
  if(btn){ btn.style.background=on?'#04342C':'#fff'; btn.style.color=on?'#fff':'#1a1a1a'; btn.style.borderColor=on?'#04342C':'#E0DED9'; }
  renderFilters(); renderGrid(); }
function clearFabric(){ fFabric=[]; document.querySelectorAll('#fabricChips button').forEach(b=>{ b.style.background='#fff'; b.style.color='#1a1a1a'; b.style.borderColor='#E0DED9'; }); renderFilters(); renderGrid(); }
function setFabric(k){ toggleFabricPick(k); }  // เผื่อโค้ดเก่าเรียก
function setNewOnly(){ fNewOnly=!fNewOnly; renderQuickFilters(); renderGrid(); }
function setPrice(v){ fPrice = v || null; renderQuickFilters(); renderGrid(); }

// Shop by Brand — ชิปแบรนด์ในสต็อก (hot ก่อน) + ปุ่มเปิดหน้ารวมแบรนด์
function renderBrandChips() {
  const el = $('#brandRow'); if (!el) return;
  const meta = window.LLOOP_BRANDS;
  const disp = new Map();  // dedup ไม่สนตัวพิมพ์: lowerKey → ชื่อแสดงที่ดูดีสุด
  GARMENTS.forEach(g => { const c = gbrand(g); if (!c) return; const k = c.toLowerCase(); disp.set(k, nicerBrand(disp.get(k), c)); });
  const inStock = [...disp.values()];
  if (!inStock.length) { el.innerHTML = ''; return; }
  const hotRank = b => { const m = meta && meta.lookup(b); return m && m.hot ? 0 : 1; };
  const top = inStock.slice().sort((a, b) => hotRank(a) - hotRank(b) || a.localeCompare(b)).slice(0, 8);
  const TH = lang === 'th';
  let html = `<div class="brandrow-h">${TH ? 'แบรนด์ยอดนิยม' : 'Shop by brand'}</div><div class="bchips">`;
  html += `<button class="bchip ${!fBrand ? 'on' : ''}" onclick="setBrand('')">${t('allBrands')}</button>`;
  html += top.map(b => `<button class="bchip ${String(fBrand).toLowerCase() === b.toLowerCase() ? 'on' : ''}" data-b="${esc(b)}" onclick="setBrand(this.dataset.b)">${esc(b)}</button>`).join('');
  html += `<button class="bchip more" onclick="openBrandDir()">${TH ? 'ดูทั้งหมด ›' : 'All ›'}</button></div>`;
  el.innerHTML = html;
}

// หน้ารวมแบรนด์ — จัดกลุ่มตามสไตล์ · มีของ = กดเช่า · ยังไม่มี = บอก "อยากให้มี"
function openBrandDir() {
  const meta = window.LLOOP_BRANDS; if (!meta) { setBrand(''); return; }
  const TH = lang === 'th';
  const cnt = {}, extras = new Map();  // extras dedup ไม่สนตัวพิมพ์: lowerKey → {d:ชื่อแสดง, n:จำนวน}
  GARMENTS.forEach(g => {
    const bn = g.brand; if (!bn) return;
    const m = meta.lookup(bn);
    if (m) { cnt[m.key] = (cnt[m.key] || 0) + 1; }
    else { const c = meta.canon(bn), k = c.toLowerCase(), e = extras.get(k); if (e) { e.n++; e.d = nicerBrand(e.d, c); } else extras.set(k, { d: c, n: 1 }); }
  });
  let html = `<div class="bdir${gShowTypes ? ' show-types' : ''}"><button class="bd-x" onclick="closeBrandDir()" aria-label="close">×</button><div class="bd-h">${TH ? 'รวมแบรนด์' : 'All brands'}</div><div class="bd-toolbar"><button class="bd-toggle ${gShowTypes ? 'on' : ''}" onclick="toggleBrandTypes(this)">${TH ? 'แสดงประเภทของ' : 'Show types'}</button><button class="bd-toggle ${gInStockOnly ? 'on' : ''}" onclick="toggleInStock()">${TH ? 'เฉพาะมีของ' : 'In stock'}</button><button class="bd-toggle ${gGroupByCountry ? 'on' : ''}" onclick="toggleCountry()">${TH ? 'จัดตามประเทศ' : 'By country'}</button></div>`;
  const sections = gGroupByCountry ? meta.ORIGINS : meta.GROUPS;
  const keyOf = gGroupByCountry ? (b => meta.originOf(b)) : (b => b.group);
  sections.forEach(gr => {
    const items = meta.BRANDS.filter(b => keyOf(b) === gr.key);
    if (!items.length) return;
    const rows = items.map(b => {
      const n = cnt[b.key] || 0;
      const ty = (b.types || []).join(' · ');
      if (n > 0) return `<button class="bd-b have" data-b="${esc(b.name)}" onclick="pickBrand(this.dataset.b)"><span class="bd-n">${esc(b.name)}<span class="bd-c">${n}</span></span><span class="bd-t">${esc(ty)}</span></button>`;
      if (gInStockOnly) return '';
      return `<button class="bd-b soon" data-k="${esc(b.key)}" data-n="${esc(b.name)}" onclick="notifyBrand(this.dataset.k,this.dataset.n)"><span class="bd-n">${esc(b.name)}</span><span class="bd-t">${esc(ty)}</span></button>`;
    }).join('');
    if (!rows) return;
    html += `<div class="bd-g"><div class="bd-gt">${gr.label}</div><div class="bd-row">${rows}</div></div>`;
  });
  if (extras.size) {
    html += `<div class="bd-g"><div class="bd-gt">${TH ? 'อื่น ๆ' : 'More'}</div><div class="bd-row">`;
    html += [...extras.values()].map(e => `<button class="bd-b have" data-b="${esc(e.d)}" onclick="pickBrand(this.dataset.b)"><span class="bd-n">${esc(e.d)}<span class="bd-c">${e.n}</span></span></button>`).join('');
    html += `</div></div>`;
  }
  html += `<div class="bd-note">${!flowFix() ? (TH ? 'มีตัวเลข = เช่าได้เลย · กดแบรนด์อื่นเพื่อบอก “อยากให้มี” เราจะหาเข้ามาให้' : 'Number = available now · tap others to request them') : TH ? 'กดแบรนด์ที่ยังไม่มีชุด เพื่อบอกเราว่าอยากให้มีค่ะ' : 'Tap a brand without dresses to request it'}</div></div>`;
  $('#brandDirSheet').innerHTML = html;
  $('#brandDirOverlay').classList.add('open'); document.body.style.overflow = 'hidden';
}
function closeBrandDir() { $('#brandDirOverlay').classList.remove('open'); document.body.style.overflow = ''; }
function toggleBrandTypes(btn){ gShowTypes = !gShowTypes; const d = document.querySelector('.bdir'); if (d) d.classList.toggle('show-types', gShowTypes); if (btn) btn.classList.toggle('on', gShowTypes); }
function toggleInStock(){ gInStockOnly = !gInStockOnly; openBrandDir(); }
function toggleCountry(){ gGroupByCountry = !gGroupByCountry; openBrandDir(); }
function pickBrand(b) { closeBrandDir(); setBrand(b); window.scrollTo({ top: 380, behavior: 'smooth' }); }
function notifyBrand(key, name) {
  window.track?.('brand_demand', key);
  if (flowFix()) { toast(lang === 'th' ? `บันทึกความสนใจ ${name} ไว้แล้วค่ะ ขอบคุณที่บอกเรานะคะ` : `Noted your interest in ${name}. Thank you for telling us`); return; }
  toast(lang === 'th' ? `บันทึกแล้ว จะแจ้งเมื่อ ${name} เข้าคลัง` : `Saved we'll tell you when ${name} arrives`);
}

function setOccasion(t2) { fOccasion = t2; renderCatnav(); renderChips(); renderDiscover(); renderGrid(); }
function setColor(h){ const i=fColors.indexOf(h); if(i<0) fColors.push(h); else fColors.splice(i,1); renderFilters(); renderGrid(); }
// ===== Modal เลือกสี + ดูดสีจากรูป (การ์ดงานแต่ง) =====
let _cardCtx=null,_cardCanvas=null;
function pickColor(key){ const i=fColors.indexOf(key); if(i<0) fColors.push(key); else fColors.splice(i,1); document.querySelectorAll('#cmodal .cfam').forEach(b=>b.classList.toggle('on', fColors.includes(b.dataset.fk))); renderFilters(); renderGrid(); }
function clearColors(){ fColors=[]; _cardPicks=[]; document.querySelectorAll('#cmodal .cfam,#cmodal .ccol').forEach(b=>b.classList.remove('on')); const r=document.getElementById('cmresult'); if(r) r.innerHTML=''; renderFilters(); renderGrid(); }
function famChip(f,extra){ return `<button class="cfam ${fColors.includes(f.key)?'on':''} ${extra||''}" data-fk="${f.key}" onclick="pickColor('${f.key}')" title="${lang==='th'?f.th:f.en}"><i style="background:${f.hex}"></i><span>${lang==='th'?f.th:f.en}</span></button>`; }
function openColorModal(){
  const present=new Set(); GARMENTS.forEach(g=>familiesOf(g).forEach(f=>present.add(f)));
  const pal=COLOR_FAMILIES.map(f=>famChip(f, present.has(f.key)?'':'dim')).join('');
  const m=document.createElement('div'); m.id='cmodal'; m.className='cmodal'; m.onclick=e=>{ if(e.target===m) closeColorModal(); };
  m.innerHTML=`<div class="cmsheet">
    <div class="cmhead"><b>${lang==='th'?'เลือกสีที่ชอบ':'Pick a colour'}</b><button class="cmx" onclick="closeColorModal()">×</button></div>
    <div class="cmpal">${pal}</div>
    <div class="cmor">${lang==='th'?'หรือดูดสีจากรูป เช่น การ์ดงานแต่ง / ธีมงาน':'or pick from a photo · e.g. a wedding card'}</div>
    <label class="cmupload">${lang==='th'?'＋ อัปโหลดรูป':'＋ Upload image'}<input type="file" accept="image/*" onchange="onCardImage(this)" hidden></label>
    <div id="cmcanvaswrap" style="display:none"><div class="cmhint">${lang==='th'?'แตะที่รูปเพื่อดูดสี หรือเลือกจากสีในการ์ดด้านล่าง 🖌️':'Tap the photo, or pick from card colours below 🖌️'}</div><canvas id="cmcanvas" onclick="onCanvasClick(event)"></canvas><div id="cmsugg" class="cmsugg"></div><div id="cmresult" class="cmresult"></div></div>
    <div class="cmfoot"><button class="cmclear" onclick="clearColors()">${lang==='th'?'ล้างสี':'Clear'}</button><button class="cmdone" onclick="closeColorModal()">${lang==='th'?'ดูชุด':'Show dresses'}</button></div>
  </div>`;
  document.body.appendChild(m);
}
function closeColorModal(){ const m=document.getElementById('cmodal'); if(m) m.remove(); _cardCtx=null; _cardCanvas=null; }
function _rgbHex(r,g,b){ return '#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join(''); }
function onCardImage(input){ const f=input.files&&input.files[0]; if(!f) return; const img=new Image(); img.onload=()=>{ const cv=document.getElementById('cmcanvas'); if(!cv) return; const W=Math.min(340,img.width||340); const sc=W/(img.width||W); cv.width=W; cv.height=Math.round((img.height||W)*sc); const ctx=cv.getContext('2d',{willReadFrequently:true}); ctx.drawImage(img,0,0,cv.width,cv.height); _cardCtx=ctx; _cardCanvas=cv; const wrap=document.getElementById('cmcanvaswrap'); if(wrap) wrap.style.display='block'; _cardPicks=[]; var rz=document.getElementById("cmresult"); if(rz) rz.innerHTML=""; try{ showCardColors(ctx,cv); }catch(e){} }; img.src=URL.createObjectURL(f); }
function onCanvasClick(e){ if(!_cardCtx||!_cardCanvas) return; const cv=_cardCanvas, r=cv.getBoundingClientRect(); if(!r.width||!r.height) return;
  const x=Math.floor((e.clientX-r.left)*cv.width/r.width), y=Math.floor((e.clientY-r.top)*cv.height/r.height);
  const sx=Math.max(0,Math.min(cv.width-3,x-2)), sy=Math.max(0,Math.min(cv.height-3,y-2));
  const d=_cardCtx.getImageData(sx,sy,Math.min(5,cv.width),Math.min(5,cv.height)).data; let R=0,G=0,B=0,n=0;
  for(let i=0;i<d.length;i+=4){ if(d[i+3]<128) continue; R+=d[i];G+=d[i+1];B+=d[i+2];n++; }
  if(!n) return; const hex=_rgbHex(Math.round(R/n),Math.round(G/n),Math.round(B/n)), fam=classifyHex(hex);
  toggleCardColor(hex);
}
let _cardPicks=[];
function showCardColors(ctx,cv){ const d=ctx.getImageData(0,0,cv.width,cv.height).data; const b={};
  for(let i=0;i<d.length;i+=4*4){ if(d[i+3]<128) continue; const hex=_rgbHex(d[i],d[i+1],d[i+2]); const c=_hexHSL(hex); const f=classifyHex(hex);
    const w=1+(c?c.s*c.s*12:0); const o=b[f]||(b[f]={r:0,g:0,bl:0,n:0}); o.r+=d[i]*w;o.g+=d[i+1]*w;o.bl+=d[i+2]*w;o.n+=w; }
  const fams=Object.entries(b).sort((x,y)=>y[1].n-x[1].n).slice(0,8).map(([f,o])=>({fam:f,hex:_rgbHex(Math.round(o.r/o.n),Math.round(o.g/o.n),Math.round(o.bl/o.n))}));
  const sg=document.getElementById('cmsugg'); if(sg) sg.innerHTML=`<div class="cmsugglbl">${lang==='th'?'สีในการ์ด แตะเลือกสีที่อยากได้ (หลายสีได้)':'Colours in your card · tap to choose'}</div>`+fams.map(x=>`<button class="ccol" data-hex="${x.hex}" onclick="toggleCardColor('${x.hex}')"><i style="background:${x.hex}"></i></button>`).join(''); }
function _famLabel(k){ const F=COLOR_FAMILIES.find(x=>x.key===k); return F?(lang==='th'?F.th:F.en):k; }
function nearestAvailable(fam,present){ const F=COLOR_FAMILIES.find(x=>x.key===fam); if(!F) return null; const a=_hexHSL(F.hex); let best=null,bd=1e9;
  COLOR_FAMILIES.forEach(g=>{ if(!present.has(g.key)||g.key===fam) return; const c=_hexHSL(g.hex); let dh=Math.abs(c.h-a.h); dh=Math.min(dh,360-dh); const dd=dh+Math.abs(c.l-a.l)*140+Math.abs(c.s-a.s)*70; if(dd<bd){bd=dd;best=g.key;} }); return best; }
function toggleCardColor(hex){ const fam=classifyHex(hex); const i=_cardPicks.findIndex(p=>p.hex===hex); if(i>=0) _cardPicks.splice(i,1); else _cardPicks.push({hex,fam}); applyCardPicks(); }
function applyCardPicks(){
  const present=new Set(); GARMENTS.forEach(g=>familiesOf(g).forEach(f=>present.add(f)));
  const have=[],miss=[],fc=[];
  _cardPicks.forEach(p=>{ if(present.has(p.fam)){ have.push(p); if(!fc.includes(p.fam)) fc.push(p.fam); } else { const n=nearestAvailable(p.fam,present); miss.push(Object.assign({near:n},p)); if(n&&!fc.includes(n)) fc.push(n); } });
  fColors=fc;
  const r=document.getElementById('cmresult');
  if(r) r.innerHTML=(_cardPicks.length?(
    (have.length?`<div class="resrow ok"><b>${lang==='th'?'✓ มีในคลัง':'✓ Available'}:</b> ${have.map(p=>`<span class="rc"><i style="background:${p.hex}"></i>${_famLabel(p.fam)}</span>`).join('')}</div>`:'')+
    (miss.length?`<div class="resrow miss"><b>${lang==='th'?'✕ ไม่มีสีนี้':'✕ Not in stock'}:</b> ${miss.map(p=>`<span class="rc"><i style="background:${p.hex}"></i>${_famLabel(p.fam)} → ${lang==='th'?'ใกล้เคียงที่ว่าง':'closest'} <em>${p.near?_famLabel(p.near):'-'}</em></span>`).join('')}</div>`:'')
  ):'');
  document.querySelectorAll('#cmsugg .ccol').forEach(b=>b.classList.toggle('on', _cardPicks.some(p=>p.hex===b.dataset.hex)));
  renderFilters(); renderGrid();
}
function setBrand(b) { fBrand = b; renderFilters(); renderGrid(); }
function toggleTone() { fToneOnly =!fToneOnly; renderCatnav(); renderFilters(); renderGrid(); }

// top text category nav (Pomelo-style)
// กดแท็บ = เปลี่ยนของที่อยู่ล่างหน้า (หัวข้อ the LLOOP edit + ตารางชุด) — ถ้าไม่พาไปดู
// ลูกค้าที่ยืนอยู่ตรง hero จะไม่เห็นว่ามีอะไรเปลี่ยน จึงพาเลื่อนลงไปที่ section นั้นให้เลย
let _catnavItems = [];
// มีชุดที่ตรงโทนสีของลูกค้าคนนี้จริงไหม · ไม่มี = ไม่โชว์ปุ่มโทนสี (กดแล้วจะว่างเปล่า)
function hasMyTone() { const s = CUSTOMER && CUSTOMER.my_color_season; return !!s && GARMENTS.some(g => g.season === s); }
function renderCatnav() {
  const el = document.getElementById('catnav'); if (!el) return;
  _catnavItems = [
    ...(CUSTOMER.id || fForYou ? [{ key:'for_you', label: (lang ==='th'?'แนะนำสำหรับคุณ':'For You'), on: fForYou, run: toggleForYou }] : []),
    { key:'all',     label: t('all'), on:!anyCatFilter(),
      run: clearCatFilter },
    ...(hasMyTone() ? [{ key:'my_tone', label: t('myTone'), on: fToneOnly, run: toggleTone }] : []),
    ...(gWish.size || fWishOnly ? [{ key:'wishlist',label: (lang ==='th'?'ที่หมายตา':'Saved'), on: fWishOnly, run: toggleWishOnly }] : []),
];
  // โอกาส: data-driven — โชว์เฉพาะที่มีชุดจริง (ไม่โชว์ "งาน/คาเฟ่" ที่ไม่มีชุด → กันกดแล้วว่าง)
  const OCC_ORDER=['wedding_guest','dinner','party','cafe','work'];
  const presentOcc=[...new Set(GARMENTS.flatMap(g=>g.occasion_tags||[]))].sort((a,b)=>{const i=OCC_ORDER.indexOf(a),j=OCC_ORDER.indexOf(b);return (i<0?9:i)-(j<0?9:j);});
  presentOcc.forEach(tg=>_catnavItems.push({ key:'occasion:'+tg, label: occName(tg), on: fOccasion===tg, run: () => setOccasion(tg) }));
  // หมายเหตุ: รายการบัญชี/นำทาง (ครอบครัว/ออเดอร์/สมาชิก/impact/โปรไฟล์) ย้ายไปอยู่ใน
  // เมนูรวม (☰ openMenu) แล้ว — catnav เหลือเฉพาะ "ฟิลเตอร์สินค้า" เพื่อไม่ให้ปนหน้าที่กัน
  el.innerHTML = _catnavItems.map((i, idx) =>`<a class="${i.on?'on':''}" onclick="catnavPick(${idx})">${i.label}</a>`).join('');
  // จอแคบ: เลื่อนแถบให้เห็นแท็บที่กำลังเลือกอยู่เสมอ
  const act = el.querySelector('a.on');
  if (act && el.scrollWidth > el.clientWidth) act.scrollIntoView({ block:'nearest', inline:'center', behavior:'smooth' });
}
// กดแท็บ → เปลี่ยนฟิลเตอร์ + เก็บ event + พาไปที่ section ที่เพิ่งเปลี่ยน
function catnavPick(idx) {
  const it = _catnavItems[idx]; if (!it) return;
  if (it.run() === false) return;              // เช่น "ที่หมายตา" ตอนยังไม่ล็อกอิน — ไม่ต้องพาเลื่อน
  window.track?.('catnav_tab', it.key, { was_on: !!it.on });
  scrollToEdit();
}
function setToneOff() { fToneOnly = false; }
function toggleForYou() { fForYou =!fForYou; renderCatnav(); renderGrid(); }
function setForYouOff() { fForYou = false; }
function setWishOff() { fWishOnly = false; }
// จากการ์ดไซส์: ปิดหน้าชุด แล้วเปิดเฉพาะชุดที่พอดีกับสัดส่วนที่กรอกไว้
function showMyFit() {
  closeDetail(); setForYouOff(); fOccasion = null; setToneOff(); setWishOff(); fFitOnly = true;
  renderCatnav(); renderChips(); renderDiscover(); renderGrid(); scrollToEdit();
}
function toggleWishOnly() {
  if (!CUSTOMER.id) { toast(lang ==='th'?'เข้าผ่าน LINE เพื่อดูข้อมูลส่วนตัว':'Sign in via LINE to see your saved looks'); return false; }
  fWishOnly =!fWishOnly; renderCatnav(); renderGrid();
}
// กดหัวใจที่การ์ดสินค้า — บันทึก/ยกเลิก wishlist
async function toggleWish(garmentId, event) {
  event.stopPropagation();
  if (!CUSTOMER.id && waitLogin()) return;
  if (!CUSTOMER.id) { toast(lang ==='th'?'เข้าผ่าน LINE เพื่อบันทึกที่หมายตา':'Sign in via LINE to save looks'); return; }
  const btn = event.currentTarget;
  const wasOn = gWish.has(garmentId);
  // optimistic toggle
  if (wasOn) gWish.delete(garmentId); else gWish.add(garmentId);
  if (btn) btn.classList.toggle('on', !wasOn);
  try {
    const added = await window.API.toggleWishlist(CUSTOMER, garmentId);
    if (added === true) { gWish.add(garmentId); const gg = GARMENTS.find(x => x.id === garmentId); window.track?.('wishlist_add', gg?.code || garmentId); }
    else if (added === false) gWish.delete(garmentId);
    if (btn) btn.classList.toggle('on', gWish.has(garmentId));
  } catch (e) { console.warn(e); }
  renderCatnav();
  if (fWishOnly) renderGrid();
}

// ===== จัดกลุ่ม "สไตล์เดียวกันต่างไซส์" ให้เป็นการ์ดเดียว =====
const SIZE_ORDER = ['XS','S','M','L','XL','XXL','FREE'];
function sizeRank(s){ const i = SIZE_ORDER.indexOf(String(s||'').toUpperCase().trim()); return i < 0 ? 98 : i; }
// key รวม = แบรนด์+ชื่อ+สี (สีต่าง = คนละการ์ด กันรวมผิด); ไม่มี size → ไม่รวม
function styleKey(g){ return [String(g.brand||'').toLowerCase().trim(), String(g.name||'').toLowerCase().trim(), String((g.colors&&g.colors[0]&&g.colors[0][0])||'').toLowerCase().trim()].join('|'); }
// ชุดทุกไซส์ของ style เดียวกัน (เรียงไซส์) — ใช้ทำปุ่มเลือกไซส์ในรายละเอียด
function styleVariants(g){ const k = styleKey(g); return GARMENTS.filter(x => styleKey(x) === k).sort((a,b)=> sizeRank(a.size)-sizeRank(b.size)); }
// ตัวแทนของแบบที่มีหลายไซส์: พอดีตัวลูกค้าที่สุดในตัวที่ว่างวันนั้น · ยังไม่รู้สัดส่วน = ไซส์ S ถ้ามี
const pieceFree = g => !(gUseDate && gAvailSet) || gAvailSet.has(g.id);
function bestPiece(vs){
  const pool = vs.some(pieceFree) ? vs.filter(pieceFree) : vs;
  const scored = pool.map(v => [v, fitConfidence(CUSTOMER, v)]).filter(x => x[1] != null);
  if (scored.length) return scored.reduce((a, b) => b[1] > a[1] ? b : a)[0];
  return pool.find(x => String(x.size||'').toUpperCase() === 'S') || pool[0];
}
// ยุบลิสต์ให้เหลือ 1 ตัวแทนต่อ style + แนบ _variants ที่อยู่ในลิสต์
function groupByStyle(list){
  const byKey = new Map();
  list.forEach(g => { const k = styleKey(g); (byKey.get(k) || byKey.set(k, []).get(k)).push(g); });
  const seen = new Set(), out = [];
  list.forEach(g => { const k = styleKey(g); if (seen.has(k)) return; seen.add(k);
    const vs = byKey.get(k).slice().sort((a,b)=> sizeRank(a.size)-sizeRank(b.size));
    out.push(Object.assign({}, bestPiece(vs), { _variants: vs }));
  });
  return out;
}
// รวม "ทรงเดียวหลายสี" (คนละ SKU/สี) เป็นการ์ดเดียว — swatch หลายสี, กรองสีไหนโชว์สีนั้น
function colorGroupKey(g){ const nm = String(g.name||'').toLowerCase().replace(/\s*[\[(].*$/,'').trim(); return [String(g.brand||'').toLowerCase().trim(), nm].join('|'); }
function groupByColor(cards){
  const m = new Map();
  cards.forEach(c => { const k = colorGroupKey(c); if(!m.has(k)) m.set(k, []); m.get(k).push(c); });
  const out = [];
  m.forEach(sibs => {
    if (sibs.length === 1) { out.push(sibs[0]); return; }
    let rep = sibs[0];
    if (fColors.length) { const hit = sibs.find(s => [...familiesOf(s)].some(f => fColors.includes(f))); if (hit) rep = hit; }
    out.push(Object.assign({}, rep, { _colorSiblings: sibs }));
  });
  return out;
}
// รูปตารางไซส์ = ภาพที่ OCR ระบุไว้จริง (source_meta.size_chart_url) — ไม่เดาจาก "รูปสุดท้าย"
function sizeChartPhoto(g){ return (g.sourceMeta && g.sourceMeta.size_chart_url) || null; }
// แกลเลอรี = รูปทั้งหมด ยกภาพตารางไซส์ออก (โชว์แยกในบล็อกตารางไซส์)
function galleryPhotos(g){ const p = Array.isArray(g.photos)? g.photos : []; const c = sizeChartPhoto(g); return c ? p.filter(u => u !== c) : p; }

// ชื่อแท็บ/ตัวกรองที่กำลังใช้อยู่ — ใช้เขียนป้าย "ตอนนี้กำลังดู"
function activeFilterLabel() {
  const th = lang === 'th';
  if (fFitOnly)  return th ? 'พอดีกับคุณ' : 'Fits you';
  if (fForYou)   return th ? 'แนะนำสำหรับคุณ' : 'For You';
  if (fToneOnly) return t('myTone');
  if (fWishOnly) return th ? 'ที่หมายตา' : 'Saved';
  if (fOccasion) return occName(fOccasion);
  return t('all');
}
function anyCatFilter() { return !!(fForYou || fToneOnly || fWishOnly || fOccasion || fFitOnly); }
// ป้ายใต้หัวข้อ: บอกว่าตอนนี้กรองด้วยอะไร เหลือกี่ชุด และปุ่มกลับไปดูทั้งหมด
function renderEditNow(n) {
  const el = document.getElementById('editNow'); if (!el) return;
  const th = lang === 'th';
  const cnt = th ? `${n} ชุด` : `${n} ${n === 1 ? 'piece' : 'pieces'}`;
  el.innerHTML = `<span>${th ? 'ตอนนี้กำลังดู' : 'Now showing'} <b>${activeFilterLabel()}</b> · ${cnt}</span>`
    + (anyCatFilter() ? `<button class="clr" onclick="clearCatFilter()">${th ? 'ดูทั้งหมด' : 'View all'}</button>` : '');
  el.hidden = false;
}
// ล้างตัวกรองแท็บ แล้วอยู่ที่เดิม (ไม่ต้องเลื่อน เพราะกดจากตรงนี้อยู่แล้ว)
function clearCatFilter() {
  setForYouOff(); fOccasion = null; setToneOff(); setWishOff(); fFitOnly = false;
  renderCatnav(); renderChips(); renderDiscover(); renderGrid();
}
function renderGrid() {
  let list = GARMENTS.filter(g =>
    (!fOccasion || g.occasion_tags.includes(fOccasion)) &&
    (!fColors.length || [...familiesOf(g)].some(fam => fColors.includes(fam))) &&
    (!fFabric.length || (Array.isArray(g.tags) && g.tags.some(tg => fFabric.includes(tg)))) &&
    (!fBrand || gbrand(g).toLowerCase() === String(fBrand).toLowerCase()) &&
    (!fMood || garmentGroup(g) === fMood) &&
    (!fToneOnly || g.season === CUSTOMER.my_color_season) &&
    (!fWishOnly || gWish.has(g.id)) &&
    (!fNewOnly || g.isNew) &&
    (!fFitOnly || fitsMe(g)) &&
    priceOk(g) &&
    matchQuery(g));
  if (fWishOnly && !list.length) { renderEditNow(0); $('#grid').innerHTML =`<div class="empty">${lang ==='th'?'แตะรูปหัวใจที่ชุด เพื่อเก็บไว้ที่นี่ค่ะ':'Tap the heart on a dress to save it here'}</div>`; return; }
  if (fFitOnly) list = [...list].sort((x, y) => (fitConfidence(CUSTOMER, y) || 0) - (fitConfidence(CUSTOMER, x) || 0));
  if (fForYou) {
    // ดันชุดที่ "คนเหมือนคุณเช่า" (collaborative จาก behavior data) ขึ้นบนสุด แล้วตามด้วย personalScore
    const recIdx = g => { const i = gPersonalRecs.indexOf(g.code); return i < 0 ? 999 : i; };
    list = [...list].sort((a, b) => (recIdx(a) - recIdx(b)) || (personalScore(b) - personalScore(a)));
  }
  const availOf = g => !gUseDate || !gAvailSet || gAvailSet.has(g.id);  // null set = ว่างหมด (mock)
  if (gUseDate && gOnlyAvail) list = list.filter(availOf);
  renderEditNow(list.length);
  if (!list.length) {
    $('#gridEnd') && ($('#gridEnd').textContent = '');
    if (gQuery) {
      $('#grid').innerHTML = `<div class="empty">${lang==='th'?`ยังไม่มี "${gQuery}" ในคลังตอนนี้`:`No "${gQuery}" in the collection yet`}<br><span style="font-size:12px;color:var(--muted)">${lang==='th'?'ลองใช้ LLOOP Atelier ช่วยหา หรือบอกโอกาสที่จะไป':'Try LLOOP Atelier, or tell us the occasion'}</span></div>`;
    } else { $('#grid').innerHTML = `<div class="empty">${t('empty')}</div>`; }
    return;
  }
  // continuous feed: เก็บลิสต์เต็ม แล้วโหลดทีละหน้า (มีจุดหยุดพอดี — ไม่ใช่ infinite loop เสพติด)
  gGridList = groupByColor(groupByStyle(list));   // รวมไซส์ + รวมสี (ทรงเดียวหลายสี) เป็นการ์ดเดียว
  gGridShown = 0;
  $('#grid').innerHTML = '';
  renderGridPage();
}
const GRID_PAGE = 12;
let gGridList = [], gGridShown = 0;
function gridCardHtml(g) {
  const fit = fitWord(CUSTOMER, g);
  const fn = fitNote(g);
  const match = g.season === CUSTOMER.my_color_season;
  const vs = g._colorSiblings ? g._colorSiblings.flatMap(s => s._variants || [s]) : (g._variants || [g]);  // ทุกไซส์ ทุกสีของแบบนี้
  const av = !gUseDate || !gAvailSet || vs.some(v => gAvailSet.has(v.id));
  const sizeList = [...new Set(vs.map(v => String(v.size||'').toUpperCase()).filter(Boolean))].sort((a,b)=> sizeRank(a)-sizeRank(b));
  const sizeLbl = sizeList.length ? `<div class="psizes">${lang==='th'?'ไซส์':'Size'} ${sizeList.map(sizeText).join(' · ')}</div>` : '';
  // อก · เอว ของตัวจริงบนการ์ด (ไซส์เดียวเท่านั้น หลายไซส์ไปดูในหน้าชุด) · ไม่มีตัวเลขวัด = ไม่โชว์ ไม่เดาจากป้ายไซส์
  const ms = trustCfg().cardMeasure && sizeList.length <= 1 ? [['bust', g.bust], ['waist', g.waist]].filter(([, r]) => r && r[0] != null) : [];
  const measLbl = ms.length ? `<div class="pmeas">${ms.map(([k, r]) => `${t(k)} ${bodySpan(r)}`).join(' · ')} ${inUnit()}${sizeIsApprox(g) ? (lang === 'th' ? ' (โดยประมาณ)' : ' (approx.)') : ''}</div>` : '';
  const sv = savingsBaht(g);
  const sibs = g._colorSiblings || null;   // ทรงเดียวหลายสี → swatch กดสลับสีได้
  const dots = sibs
    ? sibs.map(s => { const hex=(s.colors&&s.colors[0]&&s.colors[0][1])||s.bg||'#E7E2DA'; const nm=(s.colors&&s.colors[0]&&s.colors[0][0])||''; const cur=s.id===g.id?'outline:2px solid var(--ink,#1a1a1a);outline-offset:1px':''; return `<i style="background:${hex};cursor:pointer;${cur}" title="${String(nm).replace(/"/g,'')}" onclick="openDetail('${s.id}');event.stopPropagation()"></i>`; }).join('')
    : g.colors.map(c =>`<i style="background:${c[1]}"></i>`).join('');
  const ph = gPhoto(g);
  const ph2 = (Array.isArray(g.photos) && g.photos[1] && g.photos[1] !== ph) ? g.photos[1] : '';  // รูปที่ 2 = โชว์ตอน hover (เห็นอีกมุม)
  return`<div class="pcard ${gUseDate && !av ? 'busy' : ''}" onclick="openDetail('${g.id}')">
      <div class="pphoto" style="${ph?`background-image:url('${ph}');background-size:cover;background-position:center`:`background:${g.bg}`}">
        ${ph2?`<div class="pphoto2" style="background-image:url('${ph2}')"></div>`:''}
        ${ph?'':(g.photoSoon?soonTag():`<span class="ph">${g.name}</span>`)}
        <button class="wish ${gWish.has(g.id)?'on':''}" onclick="toggleWish('${g.id}',event)" aria-label="wishlist">♥</button>
        <div class="badges">
          ${gUseDate ? `<span class="bdg ${av ? 'avail' : 'busy'}">${av ? (lang === 'th' ? 'ว่าง ' + fmtDate(gUseDate) : 'free ' + fmtDate(gUseDate)) : (lang === 'th' ? 'ไม่ว่าง' : 'booked')}</span>` : ''}
          ${g.isNew?`<span class="bdg new">NEW</span>`:''}
          ${(fForYou && gPersonalRecs.includes(g.code))?`<span class="bdg pick">${lang==='th'?'แนะนำสำหรับคุณ':'For you'}</span>`:''}
          ${match?`<span class="bdg tone">${t('toneMatch')}</span>`:''}
          ${sv?`<span class="bdg" style="background:#27500A;color:#fff">${lang==='th'?'ประหยัด ':'save '}${money(sv)}</span>`:''}
        </div>
        <div class="hoverbar">
          <div class="try">${lang ==='th'?'ลองดูเลย':'View'} ›</div>
          <div class="sizes">
            <span>${occName(g.occasion_tags[0])}</span>
            <span>${priceText(g)}</span>
          </div>
        </div>
      </div>
      <div class="pmeta">
        <div class="pbrand">${g.brand ||''}</div>
        <div class="pname">${g.name}</div>
        <div class="pprice">${priceText(g)}${hasPrice(g) ? ` <span style="color:var(--muted);font-weight:400">/ ${t('perTime')}</span>` : ''}</div>
        ${sizeLbl}
        ${measLbl}
        ${fit?`<div class="pfit">${fit}</div>`:''}
        <div class="pcolors">${dots}</div>
        ${fn?`<div class="fitnote ${fn.cls}">${fn.text}</div>`:''}
      </div>
    </div>`;
}
function renderGridPage() {
  const next = gGridList.slice(gGridShown, gGridShown + GRID_PAGE);
  $('#grid').insertAdjacentHTML('beforeend', next.map(gridCardHtml).join(''));
  gGridShown += next.length;
  const end = $('#gridEnd');
  if (end) {
    if (gGridShown >= gGridList.length) {
      // จุดหยุดพอดี: บอกชัดว่าดูครบแล้ว (ไม่หลอกให้เลื่อนต่อไม่จบ)
      end.textContent = gGridList.length > GRID_PAGE
        ? (lang === 'th' ? `ดูครบทั้ง ${gGridList.length} ชุดแล้ว` : `That's all ${gGridList.length} pieces`)
        : '';
    } else {
      end.textContent = '';
    }
  }
}
// โหลดหน้าถัดไปเมื่อเลื่อนใกล้ท้าย grid (lazy — แต่จบเมื่อหมดจริง)
function setupGridLazyLoad() {
  window.addEventListener('scroll', () => {
    if (gGridShown >= gGridList.length) return;
    const grid = $('#grid'); if (!grid) return;
    const rect = grid.getBoundingClientRect();
    if (rect.bottom < window.innerHeight + 600) renderGridPage();
  }, { passive: true });
}

// ===== เลือกวันใช้ตั้งแต่หน้าแรก =====
function renderDatebar() {
  const el = $('#datebar'); if (!el) return;
  const en = lang === 'en';
  const n = gUseDate && gAvailSet ? gAvailSet.size : null;
  el.innerHTML = `
    <span class="dblabel">${en ? 'When will you wear it?' : 'จะใส่ชุดวันไหน?'}</span>
    <input type="date" id="homeDate" min="${shipDates().first}" value="${shownDate()}" onchange="setHomeDate(this.value)">
    ${gUseDate ? `<button class="dbonly ${gOnlyAvail ? 'on' : ''}" onclick="toggleOnlyAvail()">${en ? 'available only' : 'เฉพาะที่ว่าง'}${n != null ? ` (${n})` : ''}</button>
      <button class="dbclear" onclick="clearHomeDate()">${en ? 'clear' : 'ล้างวันที่'}</button>` : ''}
    ${evLineHtml(gUseDate)}`;
  renderQuickFilters();
}
async function setHomeDate(d) {
  if (d && dateMode(d) === 'no') { tooSoon(); d = ''; }
  // [event_date_flow] ช่องนี้คือวันงาน · วันรับ = ก่อนงาน 1 วัน (พัสดุทัน) ไม่งั้นวันงานเอง
  if (evOn()) { gEventDate = d || null; d = d ? evDay1(d) : ''; } else gEventDate = null;
  gUseDate = d || null;
  if (gUseDate && window.Flow) Flow.noteDate(gUseDate);   // ใกล้ถึงวันนี้ LINE เตือนมาเช่าชุด
  if (gUseDate) { try { gAvailSet = await window.API.availableSetOn?.(gUseDate, CUSTOMER && CUSTOMER.id); } catch (e) { gAvailSet = null; } }
  else { gAvailSet = null; gOnlyAvail = false; }
  // sync ช่องวันที่ทั้งสองจุด (แถบ stylist + datebar ใต้กริด)
  const vd = $('#venueDate'); if (vd) { vd.value = shownDate(); vd.classList.remove('need'); }
  renderDatebar(); renderGrid();
  // ถ้าค้างรอเลือกวันอยู่ (กดแนะนำไปแล้วแต่ยังไม่มีวัน) → ยิงต่อให้เอง
  if (gUseDate && gStylistPending) { gStylistPending = false; askVenue(); }
}
function setHomeTime(v) {
  gUseTime = v || '';
  const vt = $('#venueTime'); if (vt) vt.value = gUseTime;
}
function clearHomeDate() { gUseDate = null; gEventDate = null; gAvailSet = null; gOnlyAvail = false; renderDatebar(); renderGrid(); }
function toggleOnlyAvail() { gOnlyAvail = !gOnlyAvail; renderDatebar(); renderGrid(); }

// ===== LLOOP Atelier ประจำสถานที่: ประเมินความเหมาะสม/สวยงาม/คล่องตัว + แนะนำชุดจากคลัง =====
function esc(s){ return String(s==null?'':s).replace(/[<>&"]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c];}); }

// ===== ปุ่ม i ดูรายละเอียด (ตัวเดียวใช้ทั้งเว็บ) =====
// infoI('ข้อความไทย', 'English') → ปุ่มกลม i วางต่อท้ายป้ายที่อธิบาย · แตะแล้วกล่องข้อความเปิดใต้แถวนั้น
// แตะอีกครั้ง หรือแตะ i ตัวอื่น = ปิด · ขึ้นบรรทัดใหม่ในข้อความด้วย \n
// ฟังคลิกที่ document จึงใช้ได้ในชีตที่วาดใหม่ด้วย innerHTML · ใส่ data-irow ที่ element แม่เพื่อกำหนดแถวเองได้
// [19 ธ.ค. 69] มัดจำ = % ของราคาชุด เก็บทุกการจอง (ระบบส่ง deposit_pct มากับ customer_flow_info · ไม่มี = ไม่พูดถึง %)
function depPctLine(TH) {
  const p = window.Flow && Flow.info ? Number(Flow.info().deposit_pct) : NaN;
  if (!(p > 0)) return '';
  const m = Number(Flow.info().deposit_min), mt = m > 0 ? '฿' + Math.round(m).toLocaleString('en-US') : '';
  return TH ? `มัดจำ ${p}% ของราคาชุด${mt ? ` ขั้นต่ำ ${mt}` : ''}\n` : `The deposit is ${p}% of the dress price${mt ? `, at least ${mt}` : ''}\n`;
}
function infoI(th, en) {
  const isTh = typeof lang === 'undefined' || lang === 'th';
  const tx = String((isTh ? th : (en || th)) || '');
  if (!tx) return '';
  return `<button type="button" class="ibtn" aria-label="${isTh ? 'ดูรายละเอียด' : 'More details'}" aria-expanded="false" data-i="${esc(tx).replace(/'/g, '&#39;')}"></button>`;
}
document.addEventListener('click', function (e) {
  const b = e.target && e.target.closest ? e.target.closest('.ibtn') : null;
  if (!b) return;
  e.preventDefault(); e.stopPropagation();   // อยู่ใน label หรือแถวที่กดได้ ก็ไม่ไปกดของข้างหลัง
  const wasOpen = b.getAttribute('aria-expanded') === 'true';
  document.querySelectorAll('.ipanel').forEach(p => p.remove());
  document.querySelectorAll('.ibtn[aria-expanded="true"]').forEach(x => x.setAttribute('aria-expanded', 'false'));
  if (wasOpen) return;
  let row = b.closest('[data-irow]');
  if (!row) {
    // หาแถวที่ครอบป้ายอยู่: ข้าม element แบบ inline และลูกของแถว flex แนวนอน
    row = b.parentElement;
    for (let k = 0; k < 4 && row.parentElement; k++) {
      const cs = getComputedStyle(row), ps = getComputedStyle(row.parentElement);
      const inline = cs.display.indexOf('inline') === 0 || cs.display === 'contents';
      const flexRow = ps.display.indexOf('flex') >= 0 && ps.flexDirection.indexOf('column') !== 0;
      if (!inline && !flexRow) break;
      row = row.parentElement;
    }
  }
  const p = document.createElement('div');
  p.className = 'ipanel'; p.setAttribute('role', 'note'); p.textContent = b.getAttribute('data-i') || '';
  row.insertAdjacentElement('afterend', p);
  b.setAttribute('aria-expanded', 'true');
}, true);

// แสดงโควต้าที่เหลือบนแถบสไตลิสต์ (null = ยังไม่ล็อกอิน)
async function refreshStylistQuota() {
  const chip = $('#stylistQuota'); if (!chip) return;
  let n = null;
  try { if (_isLoggedIn()) n = await window.API.stylistQuota?.(); } catch (_e) {}
  if (n == null) { chip.hidden = false; chip.innerHTML = `<span class="atelier-info" tabindex="0" role="button" aria-label="LLOOP Atelier คืออะไร" onclick="event.stopPropagation();this.classList.toggle('show')"><b>${t('vLoginNeed')}</b><i class="ai-ic" aria-hidden="true">i</i><span class="atelier-tip">${t('vAtelierTip')}</span></span>`; return; }
  chip.hidden = false;
  chip.innerHTML = `${t('vQuotaLeft')} <b>${n}</b> ${t('vQuotaTimes')}`;
  chip._n = n;
}
// ปิด tooltip "LLOOP Atelier คืออะไร" เมื่อแตะที่อื่น (มือถือ)
document.addEventListener('click', (e) => {
  document.querySelectorAll('.atelier-info.show').forEach(el => { if (!el.contains(e.target)) el.classList.remove('show'); });
});

// ลิงค์ Google Maps (วาง/แชร์มา) · รองรับลิงค์สั้นและลิงค์เต็ม
const MAPS_URL_RE = /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl|maps\.google\.[a-z.]+|(www\.)?google\.[a-z.]+\/maps)/i;

async function askVenue() {
  let q = ($('#venueInput').value ||'').trim();
  const el = $('#vresult');
  const hasPlace = !!(window.SELECTED_PLACE && window.SELECTED_PLACE.name);
  if (!q && !hasPlace) { el.classList.remove('show'); return; }
  if (q) window.track?.('stylist_ask', q, { occasion: window.gQuizOccasion || (EVENT && EVENT.occasion) || null, date: gUseDate || null, time: gUseTime || null });
  // บังคับล็อกอิน + ยอมรับข้อตกลงก่อน (โควต้าผูกกับบัญชี + กันยิง resolve-place เปลือง Google API)
  if (!_isLoggedIn()) {
    el.className = 'vresult show';
    el.innerHTML = `<div class="note"><b style="color:var(--ink)">${t('vLoginNeed')}</b></div>`;
    try { window.LiffAuth && LiffAuth.signIn(); } catch (_e) {}
    return;
  }
  if (!(await ensureTermsAccepted())) { el.classList.remove('show'); return; }
  // วางลิงค์ Google Maps → แปลงเป็นสถานที่จริงก่อน (มิฉะนั้น AI จะได้สตริงลิงค์ดิบ ๆ)
  if (MAPS_URL_RE.test(q) && !hasPlace) {
    el.className = 'vresult show';
    el.innerHTML = `<span class="note">${lang==='th'?'กำลังอ่านสถานที่จากลิงค์…':'Reading the place from your link…'}</span>`;
    const rp = await window.API.resolvePlace({ url: q });
    if (rp && rp.ok && rp.place && rp.place.name) {
      window.SELECTED_PLACE = rp.place;
      const vi = $('#venueInput'); if (vi) vi.value = rp.place.name;
      q = rp.place.name;
    } else {
      el.innerHTML = `<div class="note"><b style="color:var(--ink)">${lang==='th'?'อ่านสถานที่จากลิงค์นี้ไม่ได้ ลองพิมพ์ชื่อสถานที่แทนนะคะ':'Could not read that link — try typing the place name instead'}</b></div>`;
      return;
    }
  }
  const place = window.SELECTED_PLACE && (window.SELECTED_PLACE.name === q || !q) ? window.SELECTED_PLACE : null;
  if (!q && !place) { el.classList.remove('show'); return; }
  // บังคับเลือกวันที่ก่อน · เพื่อแนะนำเฉพาะชุดที่ว่างวันนั้น
  if (!gUseDate) {
    gStylistPending = true;
    el.className = 'vresult show';
    el.innerHTML = `<div class="note"><b style="color:var(--ink)">${t('vPickDate')}</b></div>`;
    const di = $('#venueDate'); if (di) { di.classList.add('need'); try { di.focus(); di.showPicker && di.showPicker(); } catch (_e) {} }
    return;
  }
  const name = place ? place.name : q;
  el.className ='vresult show';
  el.innerHTML =`<span class="note">${t('vAnalyzingPre')} “${esc(name)}”…</span>`;

  const v = await window.API.stylist({ venue: name, place, occasion: window.gQuizOccasion || (EVENT && EVENT.occasion), date: gUseDate, time: gUseTime || null }, lang);

  if (!v || v.ok === false) {
    const msg = v && v.error === 'no_quota' ? t('vNoQuota')
      : v && v.error === 'unauthorized' ? t('vLoginNeed')
      : (lang === 'th' ? 'ขออภัย ระบบขัดข้องชั่วคราว ลองใหม่อีกครั้ง' : 'Sorry, something went wrong — please try again');
    el.innerHTML = `<div class="note"><b style="color:var(--ink)">${msg}</b></div>`;
    if (v && typeof v.remaining === 'number') { const c = $('#stylistQuota'); if (c) { c.hidden=false; c.innerHTML = `${t('vQuotaLeft')} <b>${v.remaining}</b> ${t('vQuotaTimes')}`; } }
    return;
  }

  const sw = (v.recommended_colors || []).map(c =>
`<span class="sw" style="background:${esc(c.hex)}" title="${esc(c.name||'')}" onclick="setColorFromVenue('${esc(c.hex)}')"></span>`).join('');

  // จับชุดแนะนำเข้ากับ GARMENTS ที่โหลดไว้ (เพื่อรูป + เปิดรายละเอียด)
  const picks = (v.recommended_garments || []).map(rg => {
    const g = GARMENTS.find(x => x.code === rg.code);
    if (!g) return '';
    const photo = g.photo || (Array.isArray(g.photos) && g.photos[0]);
    const thumb = photo ? `background-image:url('${esc(photo)}')` : `background:${esc(g.bg||'#E7E2DA')}`;
    const free = gUseDate ? `<span class="pfree">${lang==='th'?'ว่าง '+fmtDate(gUseDate):'free '+fmtDate(gUseDate)}</span>` : '';
    return `<div class="vpick" onclick="openDetail('${esc(g.id)}')">
      <div class="pthumb" style="${thumb}"></div>
      <div class="pbody">
        <div class="pname">${esc(g.name)}${free}</div>
        <div class="pwhy">${esc(rg.why||'')}</div>
        ${rg.fit_note?`<div class="pfit">${esc(rg.fit_note)}</div>`:''}
      </div>
      <span class="popen">${t('vOpenGarment')}</span>
    </div>`;
  }).filter(Boolean).join('');

  const dc = v.has_dress_code ? `<span class="dc">${esc(dressName(v.dress_code_th) || v.dress_code_th || '—')}</span>`
                             : `<span class="dc" style="background:var(--stone)">${t('vDressCodeOff')}</span>`;
  const mapEmbed = mapEmbedHtml(place);
  // รูปจริงของสถานที่ (จาก Google Place) · โชว์เป็นแบนเนอร์บนสุดของผลลัพธ์
  const placePhoto = (place && place.photo_url)
    ? `<div class="vphoto"><img src="${esc(place.photo_url)}" alt="${esc(name)}" loading="lazy" onerror="this.parentNode.remove()"><span class="cap">${esc(name)}</span></div>`
    : '';
  const link = v.occasion?` · <a href="#" onclick="setOccasion('${esc(v.occasion)}');return false">${t('vViewPre')} ${esc(occName(v.occasion))}</a>`:'';

  const dimRow = (k, val) => val ? `<div class="vrow"><span class="vk">${k}</span><span class="vv">${esc(val)}</span></div>` : '';
  const dims = dimRow(t('vAppropriate'), v.appropriateness) + dimRow(t('vAesthetics'), v.aesthetics) + dimRow(t('vMobility'), v.mobility);
  const tips = (v.photo_tip?`<div class="tip"><span class="tk">${t('vPhoto')}</span> ${esc(v.photo_tip)}</div>`:'')
             + (v.avoid?`<div class="tip"><span class="tk">${t('vAvoid')}</span> ${esc(v.avoid)}</div>`:'');
  // โชว์ชุดเป็นพระเอก · รูป+dress code+สี+ชุด มาก่อน · เหตุผล (3 มิติ/tip) ย่อใต้ปุ่ม
  el.innerHTML =`
    ${placePhoto}
    <div class="vhead">${dc}${v.venue_type?`<span class="vtype">${esc(v.venue_type)}</span>`:''}</div>
    <div class="vcolors">${t('vColors')} ${sw}${v.palette_source==='photo'?`<span class="vphtag">${t('vFromPhoto')}</span>`:''}</div>
    ${picks?`<div class="vpicks"><div class="ph">${t('vPicksLead')}</div>${picks}</div>`:''}
    <details class="vwhy">
      <summary>${t('vWhy')}</summary>
      <div class="vwhybody">
        <div class="vbasis">${t('vBasis')}</div>
        <div class="vdims">${dims}</div>
        ${tips?`<div class="vtips">${tips}</div>`:''}
      </div>
    </details>
    ${mapEmbed}
    <div class="vfoot">${t('vTapColor')}${link} · ${t('vBonusHint')}</div>`;

  if (v.occasion) setOccasion(v.occasion);
  if (typeof v.remaining === 'number') { const c = $('#stylistQuota'); if (c) { c.hidden=false; c.innerHTML = `${t('vQuotaLeft')} <b>${v.remaining}</b> ${t('vQuotaTimes')}`; } }
}

// แผนที่ฝัง (Maps Embed API) · ต้องมี key + พิกัด/place_id ไม่งั้นไม่โชว์
function mapEmbedHtml(place) {
  const key = (window.CONFIG && window.CONFIG.GOOGLE_MAPS_KEY) || '';
  if (!key || !place) return '';
  let q = '';
  if (place.place_id) q = 'place_id:' + place.place_id;
  else if (place.lat != null && place.lng != null) q = place.lat + ',' + place.lng;
  else if (place.name) q = encodeURIComponent(place.name);
  if (!q) return '';
  const src = `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(key)}&q=${q}`;
  return `<div class="vmap"><iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${src}"></iframe><div class="cap">${t('vMapNote')}: ${esc(place.name||'')}</div></div>`;
}

function setColorFromVenue(h) { fColors = [classifyHex(h)]; renderFilters(); renderGrid(); window.scrollTo({ top: 380, behavior:'smooth'}); }

// ===== detail =====
function openDetail(id) {
  const g = GARMENTS.find(x => x.id === id);
  if (window.Flow && g) Flow.seenStart(g.code);   // จับเวลาที่ดูชุดนี้ (ใช้เลือกรูปในการ์ดเตือนวันที่)
  window._detailId = id;   // เก็บไว้ให้ setCur re-render ราคาเมื่อสลับสกุลเงิน
  _backupPicks = [];   // ล้างชุดสำรองที่เลือกไว้จากชุดก่อนหน้า
  fbTrack('ViewContent', { content_ids:[g.code || g.id], content_name: g.name, content_type:'product', value: g.price, currency:'THB' });
  window.track?.('view_item', g.code || g.id, { name: g.name, price: g.price, occasion: (g.occasion_tags||[])[0] || null });
  const match = g.season === CUSTOMER.my_color_season;
  const credit = Math.min(Math.round(CUSTOMER.credit_balance || 0), staffPrice(g.price));
  const fabric = lang ==='th'? g.fabric : (g.fabric_en || g.fabric);
  const tipList = lang ==='th'? (g.styling_tips || []) : (g.tips_en || g.styling_tips || []);
  const patternTags = (g.tags||[]).map(tg=>`<span class="ftag main">${fabricLabel(tg)}</span>`).join('');  // ลาย/เนื้อผ้า (ลูกไม้/ลายดอก…) โชว์เด่น
  const fabricTags = [ patternTags,
fabric?`<span class="ftag">${fabric}</span>`:'',
(g.stretch && g.stretch !== 'none')?`<span class="ftag">${stretchLabel(g.stretch)}</span>`:'',  // none = ยังไม่มีข้อมูล ไม่บอกลูกค้าว่าไม่ยืด
    g.lining?`<span class="ftag">${t('lining')}</span>`:'',
    g.weight?`<span class="ftag">${weightName(g.weight)}</span>`:'',
    g.sheer?`<span class="ftag">${t('sheer')}</span>`:(g.sheer===false?`<span class="ftag">${t('notSheer')}</span>`:''),
].join('');
  window._curDetailId = g.id;  // ให้ปุ่มสลับหน่วยและปุ่มไซส์รู้ว่ากำลังดูตัวไหน
  // สีของ "ทรงเดียวกัน" ทุก SKU (คนละสี = คนละตัว) → swatch สลับสีได้ในการ์ด · สีหนึ่งมีหลายไซส์ = พาไปตัวที่พอดีที่สุด
  const _cgMap = new Map();
  GARMENTS.filter(x => colorGroupKey(x)===colorGroupKey(g)).forEach(x => { const k=String((x.colors&&x.colors[0]&&x.colors[0][0])||x.id).toLowerCase(); (_cgMap.get(k) || _cgMap.set(k, []).get(k)).push(x); });
  const colorSibs = [..._cgMap.values()].map(vs => vs.find(v => v.id===g.id) || bestPiece(vs));
  const sibSizesDiffer = new Set(colorSibs.map(s => String(s.size||'').toUpperCase())).size > 1;  // สีต่างไซส์ต่าง ต้องบอกไซส์กำกับ
  const swatches = colorSibs.map(s => { const c=(s.colors&&s.colors[0])||['สี','#E7E2DA']; const cur=s.id===g.id;
    return `<div class="swatch" ${cur?'':`onclick="openDetail('${s.id}')" style="cursor:pointer"`} title="${String(c[0]).replace(/"/g,'')}"><i style="background:${c[1]};${cur?'outline:2px solid var(--ink,#1a1a1a);outline-offset:2px':''}"></i><span>${c[0]}${sibSizesDiffer&&s.size?` · ${s.size}`:''}${(cur&&colorSibs.length>1)?' ✓':''}</span></div>`; }).join('');
  window._cvars = [];
  // สีเดียว = เห็นจากรูปอยู่แล้ว ไม่ต้องโชว์แถวสี
  const colorSel = colorSibs.length < 2 ? '' : `<div class="sec">${t('secColor')}${colorSibs.length>1?` (${colorSibs.length})`:''}</div><div class="colors">${swatches}</div>`;
  const tipLabels = lang==='th'? ['เหมาะกับ','จับคู่','สไตล์'] : ['Best for','Pair with','Style'];
  const tipText = x => String(x).replace(/([ก-๙])([A-Za-z])/g,'$1 $2').replace(/([A-Za-z])([ก-๙])/g,'$1 $2');
  const tips = tipList.map((x,i) =>`<div class="trow">${tipLabels[i]?`<b class="tl">${tipLabels[i]}</b>`:'<i></i>'}${tipText(x)}</div>`).join('');

  const useDate = gUseDate && dateMode(gUseDate) !== 'no' ? gUseDate : '';   // วันที่ค้างมาจากหน้าแรกหรือลิงก์ ต้องยังส่งทัน
  const galImgs = galleryPhotos(g);
  const chart = sizeChartPhoto(g);

  $('#sheet').innerHTML =`
    <div class="dphoto" style="${galImgs.length?'':`background:${g.bg}`}">
      ${galImgs.length
        ? `<div class="dgal" id="dgal" onscroll="galTick()">${galImgs.map(u=>`<div style="background-image:url('${u}')"></div>`).join('')}</div>
           ${galImgs.length>1?`<button class="dgarrow prev" onclick="galNav(-1)" aria-label="prev">\u2039</button>
             <button class="dgarrow next" onclick="galNav(1)" aria-label="next">\u203a</button>
             <span class="dgcount" id="dgcount">1 / ${galImgs.length}</span>`:''}
           ${spinOf(g)?`<button class="dspinbtn${match?' low':''}" onclick="openSpin('${g.id}')">${lang==='th'?'หมุนดูรอบชุด':'View all around'}</button>`:''}`
        : g.photoSoon ? soonTag(true) : `<span class="ph" style="font-family:var(--serif);font-style:italic;color:rgba(0,0,0,.28)">${g.name}</span>`}
      ${photoSafeOn() && g.photoOwn && galImgs.length ? `<span class="ownbdg">${lang === 'th' ? 'รูปชุดจริงของ LLOOP' : 'Real LLOOP photo'}</span>` : ''}
      <button class="close" onclick="closeDetail()">×</button>
      ${match?`<span class="season" style="position:absolute;top:14px;left:14px">${t('toneMatch')}</span>`:''}
    </div>
    <div class="dbody">
      ${window.LLHoles ? LLHoles.busyHtml(true) : ''}
      <div class="cbrand">${g.brand ||''}</div>
      <div class="dname">${g.name}</div>
      ${priceRow(g)}
      ${sizeSection(g)}
      <div id="ratingline" class="ratingline"></div>
      ${photoSafeOn() ? `<div id="condline" class="condline"></div>
      <a class="realbtn" href="${window.API.lineChat(`ขอดูรูปชุดจริง ${g.code || g.name} หน่อยค่ะ`)}" target="_blank" rel="noopener">${lang === 'th' ? 'ขอรูปชุดจริงเพิ่ม' : 'Ask for more real photos'}</a>` : ''}
      <div id="socialproof" class="socialproof"></div>
      ${tips?`<details class="tipwrap"><summary class="sec" style="cursor:pointer">${t('secWear')} <span style="font-weight:400;color:var(--muted,#8C8B86);font-size:12px">${lang==='th'?'· แตะดู':'· tap'}</span></summary><div class="tips">${tips}</div></details>`:''}
      <div id="gclipWrap" style="display:none"><div class="sec">${lang ==='th'?'คลิปชุดนี้':'See it move'}</div><div id="gclipbox" class="cliprow"></div></div>
      <div id="ugcWrap" style="display:none"><div class="sec">${lang ==='th'?'รูปจริงจากลูกค้า':'Real customer photos'}</div><div id="ugcbox" class="ugcbox"></div></div>
      ${chart ? `<div class="sec">${lang==='th'?'ตารางไซส์ (อ้างอิงจากแบรนด์)':'Size chart (brand reference)'}</div><div class="dsizechart"><img src="${chart}" alt="size chart" loading="lazy"></div>` : ''}
      <div id="fitsummary"></div>
      ${(g.fabric || g.lining) ? `<div class="sec">${t('secFabric')}</div>
      <div class="fabric">${fabricTags}</div>` : ''}
      ${colorSel}
      <div class="sec">${lang ==='th'?'เลือกวันใช้ชุด':'Pick your date'}</div>
      <div id="evLine">${evLineHtml(useDate)}</div>
      <div class="shippick" data-shippick>${shipPickHtml()}</div>
      <div id="availcal" class="availcal"></div>
    </div>
    <div class="datepick">
      <input type="hidden" id="useDate" value="${useDate}">
      <span id="availMsg" class="availmsg"></span>
    </div>
    <div id="messBox"></div>
    ${subCovers(g) ? '' : `<div class="durpick">
      <span class="durlbl">${lang==='th'?'ระยะเวลาเช่า':'Duration'}</span>
      <div class="durchips" id="durchips">
        <button data-d="1" class="${gDur===1?'on':''}" onclick="setDur('${g.id}',1)">${lang==='th'?'1 วัน':'1 day'}</button>
        <button data-d="3" class="${gDur===3?'on':''}" onclick="setDur('${g.id}',3)">${lang==='th'?'3 วัน':'3 days'}</button>
        <button data-d="5" class="${gDur===5?'on':''}" onclick="setDur('${g.id}',5)">${lang==='th'?'5 วัน':'5 days'}</button>
      </div>
      ${g.dayRate ? (() => { const x = '฿' + Number(g.dayRate).toLocaleString('en-US');
        return `<div class="durx" style="display:flex;align-items:center;justify-content:flex-end;gap:4px;margin-top:6px;font-size:12px;color:var(--muted,#8C8B86)">${lang==='th'?'วันเพิ่ม':'Extra day'} +${x}${infoI(`เช่าเกิน 5 วัน หรือต่อเวลา คิดวันละ ${x} ค่ะ`, `Past 5 days, or when you extend, each day is ${x}`)}</div>`; })() : ''}
    </div>
    <div id="quotebox" class="quotebox"></div>`}
    <label class="backupopt" for="wantBackup" id="backupOpt" data-irow ${useDate ? '' : 'hidden'}>
      <input type="checkbox" id="wantBackup" onchange="toggleBackupPick('${g.id}')">
      <span class="bo-txt">
        <span class="bo-title">${lang==='th'?'เลือกชุดสำรองเผื่อไว้เอง':'Choose your own spare'}${infoI('เผื่อชุดหลักไม่พร้อม เช่น คนก่อนคืนช้าหรือทำเสียหาย เราสลับชุดสำรองให้ฟรีค่ะ', 'If your main dress cannot make it, for example a prior renter damaged it, we swap in your spare at no extra charge')}</span>
      </span>
    </label>
    <div id="backupPicker" class="backuppick" hidden></div>
    <div id="recoWith" class="recowith"></div>
    <div class="cta">
      <span class="price">${subCovers(g) ? `<span style="color:var(--sage)">${lang==='th'?'รวมในแพ็กเกจ':'Included in plan'}${subCapLabel(g)}</span>` : `<span id="barPrice">${barPriceHtml(g, g.price, 3)}</span>`}</span>
      ${subCovers(g) || !hasPrice(g) ? '' : `<button class="cartbtn" onclick="addToCart('${g.id}')" title="${lang==='th'?'เพิ่มลงตะกร้า':'Add to cart'}">+ ${lang==='th'?'ตะกร้า':'Cart'}</button>`}
      <button id="bookBtn" ${hasPrice(g) ? '' : 'disabled style="opacity:.55"'} onclick="reserve('${g.id}')">${hasPrice(g) ? t('reserveBtn') : (lang==='th'?'เปิดจองเร็ว ๆ นี้':'Opening soon')}</button>
    </div>
    ${(hasPrice(g) && window.BDAY && window.BDAY.voucher && window.BDAY.voucher.active && !subCovers(g))
      ? `<button class="bdaybtn" onclick="bdayBook('${g.id}')">${lang==='th'
          ? (g.price<=window.BDAY.voucher.value_cap?'ใช้สิทธิ์วันเกิด · เช่าฟรี':`ใช้สิทธิ์วันเกิด · จ่ายเพิ่ม ฿${g.price-window.BDAY.voucher.value_cap}`)
          : (g.price<=window.BDAY.voucher.value_cap?'Use birthday gift · free':`Use birthday gift · pay ฿${g.price-window.BDAY.voucher.value_cap}`)}</button>`
      : ''}
    ${subCovers(g)
      ? `<div class="creditline">${lang==='th'?`ใช้สิทธิ์สมาชิก ${CUSTOMER._sub.plan_name} · เหลือ ${CUSTOMER._sub.remaining} ชุดรอบนี้ · ส่งฟรีขาไป`:`Using ${CUSTOMER._sub.plan_name} · ${CUSTOMER._sub.remaining} left · free outbound`}</div>`
      : (!hasPrice(g) || !credit) ? '' : `<div class="creditline">${t('creditPre')}${credit}${t('creditMid')}${staffPrice(g.price) - credit}</div>`}`;
  $('#overlay').classList.add('open');
  document.body.style.overflow ='hidden';
  // ปฏิทินเริ่มที่เดือนของวันที่เลือกไว้ ไม่งั้นเดือนแรกที่ส่งทัน
  gCalSel = useDate || null; gCalMo = calMonthOf(useDate || shipDates().first);
  renderAvailCalendar(g.id);
  renderUGC(g.id); renderGarmentClips(g.code);
  loadRating(g.id);  // เรตติ้ง/รีวิวของชุด (async inject)
  loadFit(g.code || g.id);  // สรุปฟิตจากลุคจริงในชุมชน (Lemon8: trust)
  loadSocialProof(g.code || g.id);  // มีคนเช่า/ดู/หมายตา (social proof)
  if (photoSafeOn()) loadCondition(g.code);  // ซักและตรวจล่าสุด + รูป (garment_condition_public)
  loadRecommendWith(g.code || g.id);  // คนที่ดูชุดนี้ ดูชุดเหล่านี้ด้วย
  if (gDur !== 3) refreshBarPrice(g.id);
  if (useDate) checkAvail(g.id);  // โชว์สถานะวันที่เลือกจากหน้าแรกทันที
  else if (gUseDate) { const m = $('#availMsg'); m.className = 'availmsg busy'; m.textContent = lang === 'th' ? `${fmtDay(gUseDate)} ส่งไม่ทันค่ะ เลือกวันใหม่นะคะ` : `${fmtDay(gUseDate)} is too soon to deliver. Please pick another date`; }
  $('#overlay').scrollTop = 0; const sh = $('#sheet'); if (sh) sh.scrollTop = 0;
}
let gMUnit = 'in';  // หน่วยตารางวัดตัว: นิ้ว / ซม.
function setMUnit(u){ gMUnit = u; drawSizeSec(); }

// ===== ไซส์ที่มี + ขนาดชุด + พอดีตัวไหม =====
// ชุดจริง 1 ตัว = 1 ไซส์ ขนาดของตัวเอง · แบบเดียวกันมีหลายไซส์ = หลายปุ่ม แตะแล้วเปลี่ยนไปดูตัวนั้นจริง ๆ
let gSelSize = null, gSelSizeFor = null;   // ใช้เฉพาะแถวเก่าที่ตัวเดียวเขียนหลายไซส์ เช่น S/M
function sizesOf(g){ const raw=String(g.size||'').toUpperCase().trim(); if(!raw) return []; if(raw==='FREE'||raw==='FREESIZE') return ['FREE']; return raw.split('/').map(s=>s.trim()).filter(Boolean); }
const sizeText = s => s === 'FREE' ? (lang === 'th' ? 'ฟรีไซส์' : 'Free size') : s;
// [{ size, v }] · v = ชุดที่ต้องเอาขนาดมาโชว์ (แถวหลายไซส์จะแบ่งช่วงตัวเลขให้ตามไซส์)
function sizeOptions(g){
  const all = [];
  styleVariants(g).forEach(v => {
    const ss = sizesOf(v), n = ss.length;
    if (n < 2) { all.push({ size: ss[0] || '', v }); return; }
    const at = (r, i) => r ? [0, 0].map(() => r[0] + (r[1] - r[0]) * i / (n - 1)) : null;
    ss.forEach((s, i) => all.push({ size: s, v: Object.assign({}, v, { size: s, bust: at(v.bust, i), waist: at(v.waist, i) }) }));
  });
  // ไซส์ซ้ำกันหลายตัว → ปุ่มเดียว: ตัวที่เปิดอยู่มาก่อน ถัดไปคือตัวที่ว่างวันที่เลือก
  const m = new Map();
  all.forEach(o => { const cur = m.get(o.size); if (!cur || (cur.v.id !== g.id && (o.v.id === g.id || (!pieceFree(cur.v) && pieceFree(o.v))))) m.set(o.size, o); });
  return [...m.values()].sort((a, b) => sizeRank(a.size) - sizeRank(b.size));
}
function curSizeOpt(g, opts){
  const mine = opts.filter(o => o.v.id === g.id);
  if (mine.length < 2) return mine[0] || opts[0];
  if (gSelSizeFor !== g.id) { gSelSizeFor = g.id; gSelSize = null; }
  return mine.find(o => o.size === gSelSize) || mine.find(o => o.v === bestPiece(mine.map(x => x.v))) || mine[0];
}
function sizeSection(g){
  const th = lang === 'th', opts = sizeOptions(g), cur = curSizeOpt(g, opts);
  const hasM = !!(g.bust || g.waist || g.hip || g.length);
  const named = opts.filter(o => o.size);
  if (!named.length && !hasM) return '';
  // แนะนำ = พอดีที่สุดในตัวที่ว่าง · ตัวที่ดีที่สุดยังไม่ลงตัวกับลูกค้า = ไม่ติดป้าย
  const best = named.length > 1 && fitInfo(CUSTOMER, cur.v) ? bestPiece(named.map(o => o.v)) : null;
  const bv = best && fitVerdict(CUSTOMER, best), bestOk = best && !(bv && bv.tone === 'for');
  const pills = named.map(o => {
    const free = pieceFree(o.v);
    const tag = !free ? `<small>${th ? 'ไม่ว่าง' : 'booked'}</small>` : bestOk && o.v === best ? `<small class="ok">${th ? 'แนะนำ' : 'best'}</small>` : '';
    return `<button class="${o === cur ? 'on' : ''}" ${o === cur ? '' : (free ? `onclick="pickSize('${o.v.id}','${o.size}')"` : 'disabled')}>${sizeText(o.size)}${tag}</button>`;
  }).join('');
  const unit = hasM ? `<span class="munit">${['in','cm'].map(x => `<button data-u="${x}" class="${gMUnit === x ? 'on' : ''}" onclick="setMUnit('${x}')">${x === 'in' ? (th ? 'นิ้ว' : 'in') : (th ? 'ซม.' : 'cm')}</button>`).join('')}</span>` : '';
  const head = !pills ? (th ? 'ขนาดตัวชุด' : 'Measurements') : named.length > 1 ? (th ? 'เลือกไซส์' : 'Select size') : (th ? 'ไซส์ที่มี' : 'Size');
  return `<div id="sizeSec"><div class="sec secrow">${head}${unit}</div>${pills ? `<div class="dsizes">${pills}</div>` : ''}${hasM ? sizeBody(cur) : ''}</div>`;
}
// การ์ดไซส์: คำตอบ 1 บรรทัด → อก เอว สะโพก → ความยาว ชายชุด ส้น · ปุ่มไม่เกิน 1 ปุ่ม
function sizeBody(o){
  const g = o.v, th = lang === 'th', c = CUSTOMER || {}, parts = fitParts(c, g), me = parts.length > 0;
  const v = fitVerdict(c, g), tall = tallOf(c), L = fitLength(tall ? c : { height_cm: 160 }, g);   // ยังไม่รู้ส่วนสูง = ยกตัวอย่างที่ 160
  const cell = (label, big, note = '', cls = '') => `<div><span>${label}</span><b>${big}</b>${note ? `<i class="${cls}">${note}</i>` : ''}</div>`;
  const row = (cells, cls = '') => cells.length ? `<div class="fcrow${cls}">${cells.join('')}</div>` : '';
  const body = [['bust', g.bust], ['waist', g.waist], ['hip', hipOf(g)]].filter(([, r]) => r && r[0] != null).map(([k, r]) => {
    const x = parts.find(y => y.k === k), ok = x && x.st === 'fit';
    return cell(t(k), bodySpan(r), x ? (ok ? (th ? 'พอดี' : 'fits') : `${th ? 'ตัวคุณ' : 'you'} ${bodyNum(x.body)}`) : '', ok ? 'ok' : '');
  });
  // ความยาวชุดกับส่วนสูงเป็น ซม. คู่กันเสมอ ไม่ตามปุ่มหน่วย จะได้เทียบกันได้ทันที
  const cm = th ? 'ซม.' : 'cm', len = [];
  if (g.length > 0) {
    len.push(cell(th ? 'ชุดยาว' : 'Length', `${Math.round(g.length)} ${cm}`, !L ? '' : th ? `${tall ? 'คุณ' : 'ถ้า'}สูง ${tall || 160} ซม.` : tall ? `you ${tall} cm` : 'if 160 cm tall'));
    if (L) len.push(cell(th ? 'ชายชุด' : 'Hem', (th ? HEM_TH : HEM_EN)[L.at]));
    if (L && L.heel) len.push(cell(th ? 'ส้นที่สวย' : 'Heels', heelText(L.heel)));
    else if (L && !(v && v.tall)) len.push(cell(th ? 'ส่วนสูงที่ลงตัว' : 'Best height', `${L.from} ${cm}`, th ? 'ขึ้นไป' : 'and up'));   // หัวการ์ดบอกส่วนสูงแล้ว ไม่พูดซ้ำ
  }
  const ask = v && v.tone === 'for' ? (GARMENTS.some(fitsMe) ? ['showMyFit()', th ? 'ดูชุดที่พอดีกับคุณ' : 'See pieces that fit you'] : null)
    : !me ? (body.length ? ['closeDetail();openProfile()', th ? 'เช็กไซส์ของฉัน' : 'Check my size'] : null)
    : !(Number(c.waist_in) > 0) && g.waist ? ['closeDetail();openProfile()', th ? 'ใส่รอบเอวของฉัน' : 'Add my waist']
    : !tall && L ? ['closeDetail();openProfile()', th ? 'ใส่ส่วนสูงของฉัน' : 'Add my height'] : null;
  return `<div class="fitcard">${v ? `<div class="fchead ${v.tone}">${v.text}</div>` : ''}${row(body)}${row(len, ' len')}${ask ? `<button class="fitbtn" onclick="${ask[0]}">${ask[1]}</button>` : ''}</div>`
    + (sizeIsApprox(g) ? `<div class="fitapprox">${th ? 'ขนาดโดยประมาณ' : 'Approximate'}</div>` : '');
}
function drawSizeSec(){ const g = GARMENTS.find(x => x.id === window._curDetailId), box = document.getElementById('sizeSec'); if (g && box) box.outerHTML = sizeSection(g); }
// ไซส์อื่นเป็นชุดอีกตัว → เปิดตัวนั้นโดยไม่เด้งกลับขึ้นบนสุด
function pickSize(id, size){
  if (id === window._curDetailId) { gSelSizeFor = id; gSelSize = size; drawSizeSec(); return; }
  const ov = $('#overlay'), sh = $('#sheet'), a = ov.scrollTop, b = sh.scrollTop;
  openDetail(id); ov.scrollTop = a; sh.scrollTop = b;
}

function closeDetail() { if (window.Flow) Flow.seenStop(); $('#overlay').classList.remove('open'); document.body.style.overflow =''; }
// เลือกสี → ไฮไลต์ + เปลี่ยนรูปหลักเป็นสีนั้น
function setGColor(i){ const c=(window._cvars||[])[i]; if(!c) return;
  document.querySelectorAll('#dcolors .dcolor').forEach((b,j)=>b.classList.toggle('on',j===i));
  if(c.image){ const g=document.getElementById('dgal'); if(g&&g.firstElementChild){ g.firstElementChild.style.backgroundImage=`url('${c.image}')`; g.scrollTo({left:0,behavior:'smooth'}); if(typeof galTick==='function') galTick(); } }
}
// เลื่อนแกลเลอรีด้วยปุ่มลูกศร + อัปเดตตัวนับรูป
// ภาพหมุนรอบชุด — source_meta.spin = { base: 'https://…/spin/', n: 36 } ไฟล์ชื่อ 00.jpg, 01.jpg, …
// โหลดภาพเมื่อลูกค้ากดปุ่มเท่านั้น · ลากนิ้ว/เมาส์ หรือปุ่มลูกศรซ้ายขวา
function spinOf(g){ const s = g && g.sourceMeta && g.sourceMeta.spin; return s && /^https:\/\//.test(String(s.base||'')) && Number(s.n) > 1 ? { base:String(s.base), n:Math.min(72, Math.floor(Number(s.n))) } : null; }
function openSpin(id){
  const g = GARMENTS.find(x => x.id === id), s = spinOf(g), host = document.querySelector('#sheet .dphoto');
  if (!s || !host || host.querySelector('.dspin')) return;
  const th = lang === 'th', el = document.createElement('div');
  el.className = 'dspin'; el.tabIndex = 0; el.setAttribute('role','slider');
  el.setAttribute('aria-label', th ? 'หมุนดูรอบชุด' : 'Rotate the dress');
  el.setAttribute('aria-valuemin','0'); el.setAttribute('aria-valuemax','359'); el.setAttribute('aria-valuenow','0');
  const im = document.createElement('img'), tip = document.createElement('span'), note = document.createElement('span'), back = document.createElement('button');
  im.alt = g.name; im.draggable = false;
  tip.className = 'dspintip'; tip.textContent = th ? 'กำลังโหลดภาพ' : 'Loading';
  note.className = 'dspinnote'; note.textContent = th ? 'ภาพจำลอง มุมด้านข้างอาจต่างจากชุดจริง' : 'Simulated view. Sides may differ from the real dress';
  back.className = 'dspinback'; back.textContent = th ? 'กลับไปดูรูป' : 'Back to photos';
  back.onclick = () => el.remove(); back.onpointerdown = e => e.stopPropagation();
  el.append(im, note, tip, back); host.append(el);
  let k = 0, x = null, from = 0, ready = false;
  const url = i => s.base + String(i).padStart(2,'0') + '.jpg';
  const show = i => { k = ((i % s.n) + s.n) % s.n; im.src = url(k); el.setAttribute('aria-valuenow', String(Math.round(k * 360 / s.n))); };
  show(0);
  Promise.all(Array.from({ length: s.n }, (_, i) => new Promise((ok, no) => { const p = new Image(); p.onload = ok; p.onerror = no; p.src = url(i); })))
    .then(() => { ready = true; tip.textContent = th ? '\u2039 ลากเพื่อหมุน \u203a' : '\u2039 Drag to rotate \u203a'; })
    .catch(() => { tip.textContent = th ? 'โหลดภาพหมุนไม่ได้ ลองใหม่อีกครั้ง' : 'Could not load. Please try again'; });
  el.onpointerdown = e => { if (!ready) return; x = e.clientX; from = k; el.setPointerCapture(e.pointerId); tip.style.opacity = 0; };
  el.onpointermove = e => { if (x !== null) show(from - Math.round((e.clientX - x) / (el.clientWidth / s.n))); };
  el.onpointerup = el.onpointercancel = () => { x = null; };
  el.onkeydown = e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d && ready) { e.preventDefault(); tip.style.opacity = 0; show(k + d); } };
  el.focus({ preventScroll: true });
}
function galNav(dir){ const g=document.getElementById('dgal'); if(!g) return; g.scrollBy({left: dir*g.clientWidth, behavior:'smooth'}); }
function galTick(){ const g=document.getElementById('dgal'), c=document.getElementById('dgcount'); if(!g||!c) return; const n=g.children.length; const i=Math.min(n, Math.round(g.scrollLeft/Math.max(1,g.clientWidth))+1); c.textContent=i+' / '+n; }

// เรตติ้งเฉลี่ยของชุด · ดึงแยกแล้วฉีดเข้าหน้ารายละเอียด (ไม่เรียกต่อการ์ดเพื่อ performance)
async function loadRating(garmentId) {
  let r = null;
  try { r = await window.API.garmentRating(garmentId); } catch (e) { /**/ }
  const el = $('#ratingline'); if (!el) return;
  if (!r || !r.count) { el.innerHTML =''; return; }
  const avg = (Math.round(r.avg * 10) / 10).toFixed(1);
  const reviewWord = lang ==='th'?'รีวิว':(r.count > 1?'reviews':'review');
  el.innerHTML =`<span class="star">★</span> ${avg} <span class="rcount">(${r.count} ${reviewWord})</span>`;
}

// สรุปฟิต/ไซส์ จาก "ลุคจริง" ในชุมชน (คนเคยใส่บอกสูง/ไซส์/ความพอดี) · ลดลังเล ลดคืนผิดไซส์
async function loadFit(code) {
  const el = $('#fitsummary'); if (!el) return;
  let f = null; try { f = await window.API.garmentFit?.(code); } catch (e) { /**/ }
  if (!f || !f.n) { el.innerHTML = ''; return; }
  const th = lang === 'th';
  const fit = f.fit || {};
  const tot = (fit.true||0)+(fit.large||0)+(fit.small||0);
  const cs = 'display:inline-flex;align-items:center;gap:5px;background:#fff;border:1px solid #cfe6da;border-radius:8px;padding:5px 10px;font-size:12px;color:#0F6E56;font-weight:500';
  const chips = [];
  if (f.avg_height) chips.push(`<span style="${cs}">${th?'สูงเฉลี่ย':'avg height'} <b>${f.avg_height}</b> ${th?'ซม.':'cm'}</span>`);
  if (f.common_size) chips.push(`<span style="${cs}">${th?'ไซส์ที่เช่าบ่อย':'common size'} <b>${esc(f.common_size)}</b></span>`);
  let verdict = '';
  if (tot >= 2) {
    const top = (fit.true>=fit.large && fit.true>=fit.small) ? 'true' : (fit.large>=fit.small ? 'large' : 'small');
    verdict = top==='true' ? (th?'ส่วนใหญ่บอกใส่พอดีตัว':'most say true to size')
            : top==='large' ? (th?'หลายคนบอกว่าใส่สบาย เลือกเล็กลงหนึ่งไซส์ได้':'Roomy, you can go one size down')
            : (th?'หลายคนเลือกใหญ่ขึ้นหนึ่งไซส์':'Many go one size up');
  }
  el.innerHTML = `<div style="background:#E4F0EC;border:1px solid #cfe6df;border-radius:12px;padding:12px 13px;margin-top:10px">
    <div style="font-size:13px;font-weight:600;color:#04342C;margin-bottom:8px">${th?'ฟิตจริงจากคนใน loop':'Fit from real renters'} <span style="color:#0F6E56;font-weight:500">· ${f.n} ${th?'ลุค':'looks'}</span></div>
    <div style="display:flex;flex-wrap:wrap;gap:7px">${chips.join('')}</div>
    ${verdict?`<div style="font-size:12.5px;color:#04342C;margin-top:9px;font-weight:500">${verdict}</div>`:''}</div>`;
}

// Social proof: "มีคนเช่าไปแล้ว X ครั้ง · กำลังมาแรง · กำลังดูอยู่ N คน" · urgency + ความน่าเชื่อ
async function loadSocialProof(code) {
  const el = $('#socialproof'); if (!el) return;
  const th = lang === 'th';
  let s = null, live = 0;
  try { [s, live] = await Promise.all([window.API.socialProof?.(code), window.API.liveViewers?.(code)]); } catch (e) { /**/ }
  const chips = [];
  if (live >= 2) chips.push(`<span class="sp-chip live"><i class="lvdot"></i>${th ? `มีคนกำลังดู ${live} คน` : `${live} viewing now`}</span>`);
  if (s) {
    if (s.rented_30d > 0 && !photoSafeOn()) chips.push(`<span class="sp-chip"><b>${s.rented_30d}</b> ${th ? 'คนเช่าใน 30 วัน' : 'rented · 30d'}</span>`);
    if (s.views_7d >= 8) chips.push(`<span class="sp-chip hot">${th ? 'กำลังมาแรง' : 'trending'}</span>`);
    if (s.wishlisted > 0) chips.push(`<span class="sp-chip"><b>${s.wishlisted}</b> ${th ? 'คนหมายตา' : 'saved'}</span>`);
  }
  el.innerHTML = chips.join('');
}
// [photo_safe] ซักและตรวจล่าสุด {วันที่} + แตะดูรูป · ไม่บอกจำนวนครั้งที่เช่า · ระบบยังไม่มีฟังก์ชัน = ไม่โชว์
async function loadCondition(code) {
  const el = $('#condline'); if (!el || !code || !window.LLHoles) return;
  let d = null; try { const r = await LLHoles.rpc('garment_condition_public', { p_code: code }); d = r && !r.error ? r.data : null; } catch (e) { /**/ }
  if (!$('#condline') || window._curDetailId == null) return;
  if (!d || !d.last_checked) { el.innerHTML = ''; return; }
  const th = lang === 'th';
  el.innerHTML = `<span>${th ? 'ซักและตรวจล่าสุด' : 'Cleaned and checked'} <b>${fmtDate(String(d.last_checked).slice(0, 10))}</b></span>`
    + (d.photo ? `<button type="button" class="condbtn" onclick="this.nextElementSibling.hidden=!this.nextElementSibling.hidden">${th ? 'ดูรูป' : 'See photo'}</button><img class="condimg" src="${esc(d.photo)}" alt="" loading="lazy" hidden onclick="this.hidden=true">` : '');
}
// "คนที่ดูชุดนี้ ดูชุดเหล่านี้ด้วย" · นับจากการเปิดดูในรอบเดียวกัน และการเช่าของคนเดียวกัน
async function loadRecommendWith(code) {
  const el = $('#recoWith'); if (!el) return;
  let recs = []; try { recs = await window.API.recommendWith?.(code, 4) || []; } catch (e) { /**/ }
  const items = recs.map(r => GARMENTS.find(g => (g.code || '') === r.code)).filter(Boolean);
  if (!items.length) { el.innerHTML = ''; return; }
  const th = lang === 'th';
  el.innerHTML = `<div class="sec">${th ? 'คนที่ดูชุดนี้ ดูชุดเหล่านี้ด้วย' : 'People who viewed this also viewed'}</div>`
    + `<div class="recorow">${items.map(gThumb).join('')}</div>`;
}

// ===== แถวส่วนตัวบนหน้าแรก =====
//   ดูล่าสุด = ชุดที่เปิดดูใน 90 วัน ใหม่สุดก่อน
//   ใกล้เคียงกับ X = ไซส์ ประเภทงาน สี และราคาใกล้กับชุดที่ดูล่าสุด · ไม่ซ้ำกับแถวดูล่าสุด · ตัวที่พอดีลูกค้ามาก่อน
let gRecentViewed = [];   // [{code,last_ts}] โหลดตอน init (login แล้วเท่านั้น)
function similarTo(seed, skip, n) {
  const name = g => `${g.brand}|${g.name}`, seen = new Set([seed, ...skip].map(name));   // ชุดเดียวกันต่างสี ดูได้ในหน้าชุดอยู่แล้ว
  return GARMENTS.filter(g => hasPrice(g) && !seen.has(name(g)))
    .map(g => ({ g, s: backupScore(seed, g) + (fitConfidence(CUSTOMER, g) ?? 50) * 0.4 }))
    .sort((a, b) => b.s - a.s).map(x => x.g).filter(g => !seen.has(name(g)) && seen.add(name(g))).slice(0, n);
}
function renderPersonalRail() {
  const el = $('#personalRail'); if (!el) return;
  const th = lang === 'th';
  const recent = gRecentViewed.map(r => GARMENTS.find(g => (g.code || '') === r.code)).filter(Boolean).slice(0, 8);
  if (!recent.length) { el.innerHTML = ''; return; }
  // จอใหญ่โชว์แถวเดียว 6 ชุดพอดี (ล่าสุดไม่เกิน 3 ที่เหลือเป็นใกล้เคียง) · มือถือเลื่อนดูได้ครบ
  const a = Math.min(3, recent.length), b = 6 - a, like = similarTo(recent[0], recent, 8);
  const sec = (title, list, n) => `<section style="--n:${n}"><div class="sec">${title}</div><div class="recorow">${list.map((g, i) => gThumb(g, i >= n)).join('')}</div></section>`;
  el.innerHTML = sec(th ? 'ดูล่าสุด' : 'Recently viewed', recent, a)
    + sec(th ? `ใกล้เคียงกับ ${esc(recent[0].name || '')}` : `Similar to ${esc(recent[0].name || '')}`, like, b);
  el.style.gridTemplateColumns = `${a}fr ${b}fr`;
}

// ชุดออกงานกลางคืนที่พร้อมเช่า โชว์รูปจริงเลย (เดิมเป็นกล่อง "เร็ว ๆ นี้" ที่ไม่มีของ)
function renderNight() {
  const box = $('#nightRow'); if (!box) return;
  const th = lang === 'th';
  const shots = g => galleryPhotos(g).filter(u => /\/shoot-/.test(u)).length;   // รูปถ่ายแบบจริงเยอะ ขึ้นก่อน
  const pool = groupByStyle(GARMENTS.filter(g => hasPrice(g) && shots(g) && (g.occasion_tags || []).includes('dinner'))).sort((a, b) => shots(b) - shots(a));
  const first = pool.filter((g, i) => pool.findIndex(x => x.brand === g.brand) === i);   // แบรนด์ละตัวก่อน ให้หน้าตาไม่ซ้ำ
  const list = [...first, ...pool.filter(g => !first.includes(g))].slice(0, 4);
  box.closest('section').hidden = list.length < 4;
  box.innerHTML = list.map(g => `<button class="nightcard" onclick="openDetail('${esc(g.id)}')"><img src="${gPhoto(g)}" loading="lazy" alt="${esc(g.name || '')}"><span>${esc(g.brand || '')}</span><b>${esc(g.name || '')}</b><em>${priceText(g)}</em></button>`).join('');
  const btn = $('#nightBtn'); if (btn) btn.textContent = th ? 'ดูชุดออกงานทั้งหมด' : 'See all evening looks';
}
// ชุดที่คนอยากได้มากที่สุดตอนนี้ (มีเฉพาะตอนมีคนขอแล้ว และลูกค้าล็อกอิน)
async function renderWishTop() {
  const box = $('#wishTop'); if (!box || !_isLoggedIn()) return;
  let list = []; try { list = (await window.API.trendingRequests?.(12) || []).filter(r => r.reference_image_url).slice(0, 4); } catch (e) { /**/ }
  const th = lang === 'th';
  box.innerHTML = list.map(r => `<a href="wish.html"><img src="${esc(r.reference_image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer"><span>${esc(r.brand || r.item_description || '')}</span><b>${th ? `อยากได้ ${r.votes || 1} คน` : `${r.votes || 1} want this`}</b></a>`).join('');
}

// ปฏิทินว่าง/ไม่ว่างของชุด · เดือนเดียวแบบโปร่ง มีปุ่มเลื่อนเดือน · แตะวันว่างเพื่อเลือก
let gCalMo = 0, gCalSel = null;  // เดือนที่โชว์ (0 = เดือนนี้ ดูล่วงหน้าได้ 3 เดือน) + วันที่เลือกในหน้า detail
async function renderAvailCalendar(garmentId) {
  const box = $('#availcal'); if (!box) return;
  let ranges = []; try { ranges = await window.API.bookedRanges?.(garmentId) || []; } catch (e) { /**/ }
  const ymd = dt => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  const booked = new Set();
  ranges.forEach(r => { let d = new Date(r.from_date + 'T00:00:00'); const end = new Date(r.to_date + 'T00:00:00');
    for (; d <= end; d.setDate(d.getDate() + 1)) booked.add(ymd(d)); });  // local · กัน toISOString เลื่อนวันในโซน +7
  const today = new Date(todayStr() + 'T00:00:00');
  const dow = lang === 'th' ? ['อา','จ','อ','พ','พฤ','ศ','ส'] : ['S','M','T','W','T','F','S'];
  const base = new Date(today.getFullYear(), today.getMonth() + gCalMo, 1);
  const monthName = base.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', { month: 'long', year: 'numeric' });
  const first = base.getDay(), days = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  let cells = dow.map(d => `<span class="cdow">${d}</span>`).join('');
  for (let i = 0; i < first; i++) cells += `<span></span>`;
  for (let dn = 1; dn <= days; dn++) {
    const ds = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(dn).padStart(2, '0')}`;
    const mode = dateMode(ds), past = mode === 'no';   // ส่งไม่ทัน = เลือกไม่ได้
    const isBooked = booked.has(ds);
    const sel = ds === gCalSel;
    const cls = past ? 'past' : isBooked ? 'bk' : mode === 'mess' ? 'mess' : 'free';
    const onclick = (!past && !isBooked) ? ` onclick="pickCalDate('${garmentId}','${ds}')"` : '';
    cells += `<span class="cday ${cls} ${sel ? 'sel' : ''}" data-d="${ds}"${onclick}>${dn}</span>`;
  }
  box.innerHTML = `<div class="shipnote">${shipNote()}</div><div class="calmonth">
    <div class="calnav">
      <button class="calarrow" ${gCalMo <= 0 ? 'disabled' : ''} onclick="calNav('${garmentId}',-1)" aria-label="prev">‹</button>
      <div class="calhd">${monthName}</div>
      <button class="calarrow" ${gCalMo >= 3 ? 'disabled' : ''} onclick="calNav('${garmentId}',1)" aria-label="next">›</button>
    </div>
    <div class="calgrid">${cells}</div></div>
    <div class="callegend"><span><i class="lfree"></i>${lang === 'th' ? 'ส่งพัสดุทัน' : 'parcel'}</span>${shipDates().zone === 'far' ? '' : `<span><i class="lmess"></i>${lang === 'th' ? 'เมสเซนเจอร์' : 'messenger'}</span>`}<span><i class="lbk"></i>${lang === 'th' ? 'ไม่ว่าง / ส่งไม่ทัน' : 'booked / too soon'}</span><span><i class="lsel"></i>${lang === 'th' ? 'เลือกแล้ว' : 'selected'}</span></div>`;
}
function calMonthOf(ds) { const n = new Date(todayStr() + 'T00:00:00'), d = new Date(ds + 'T00:00:00'); return Math.max(0, Math.min(3, (d.getFullYear() - n.getFullYear()) * 12 + d.getMonth() - n.getMonth())); }
function calNav(garmentId, d) { gCalMo = Math.max(0, Math.min(3, gCalMo + d)); renderAvailCalendar(garmentId); }
function pickCalDate(garmentId, ds) {
  const inp = $('#useDate'); if (inp) inp.value = ds;
  gCalSel = ds;
  document.querySelectorAll('#availcal .cday').forEach(e => e.classList.toggle('sel', e.dataset.d === ds));
  checkAvail(garmentId);
}
// รูปจริงจากลูกค้า (UGC) ในหน้าชุด · แตะขยายได้
// ===== คลิปจากทีม LLOOP (เลือกใน ERP · เจ้าของกดขึ้นเว็บ) =====
function clipHtml(c) {
  const esc = (x) => String(x || '').replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const ar = esc(String(c.aspect || '9:16').replace(':', '/'));
  const media = c.kind === 'image'
    ? `<img src="${esc(c.url)}" alt="${esc(c.title)}" loading="lazy">`
    : `<video src="${esc(c.url)}"${c.poster ? ` poster="${esc(c.poster)}"` : ''} muted playsinline loop preload="metadata" onmouseenter="this.play()" onmouseleave="this.pause()" onclick="this.paused?this.play():this.pause()"></video>`;
  return `<figure class="clip" style="aspect-ratio:${ar}">${media}${c.title ? `<figcaption>${esc(c.title)}</figcaption>` : ''}</figure>`;
}
async function renderClipStrip() {
  const sec = $('#clipstrip'); if (!sec) return;
  let clips = []; try { clips = (await window.API.siteClips?.() || []).filter(c => c.place === 'home'); } catch (e) { /**/ }
  if (!clips.length) { sec.hidden = true; return; }
  sec.innerHTML = `<div class="contain"><div class="ed-eyebrow"><div class="ek">LLOOP on film</div><div class="et">${lang === 'th' ? 'ชุดจริง ใส่จริง' : 'Seen in motion'}</div></div><div class="cliprow">${clips.map(clipHtml).join('')}</div></div>`;
  sec.hidden = false;
}
async function renderGarmentClips(code) {
  const wrap = $('#gclipWrap'), box = $('#gclipbox'); if (!box || !code) return;
  let clips = []; try { clips = (await window.API.siteClips?.() || []).filter(c => c.place === 'garment' && String(c.garment_code || '').toUpperCase() === String(code).toUpperCase()); } catch (e) { /**/ }
  if (!clips.length) { if (wrap) wrap.style.display = 'none'; return; }
  box.innerHTML = clips.map(clipHtml).join('');
  if (wrap) wrap.style.display = '';
}

async function renderUGC(garmentId) {
  const wrap = $('#ugcWrap'), box = $('#ugcbox'); if (!box) return;
  // รูปจริงจากลูกค้า = รูป creator (UGC ผ่านออดิท) + รูปรีวิว
  let ugc = [], rev = [];
  try { [ugc, rev] = await Promise.all([
    window.API.garmentUgcPhotos?.(garmentId) || [], window.API.garmentReviewPhotos?.(garmentId) || []]); } catch (e) { /**/ }
  const photos = [...ugc, ...rev];
  if (!photos.length) { if (wrap) wrap.style.display = 'none'; return; }
  box.innerHTML = photos.map(p => `<img src="${p.url}" loading="lazy" onclick="this.classList.toggle('zoom')" title="${(p.comment || '').replace(/"/g, '')}">`).join('');
  if (wrap) wrap.style.display = '';
}

function todayStr() {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function fmtDate(s) {
  const d = new Date(s +'T00:00:00');
  return d.toLocaleDateString(lang ==='th'?'th-TH':'en-GB', { day:'numeric', month:'short'});
}

// ===== เลือกได้เฉพาะวันที่ส่งทัน (เกณฑ์อยู่ใน api.js · shipDates) =====
// [22 ธ.ค. 69 · สวิตช์ messenger_fare] ค่ารถตามระยะทางจริง จ่ายไรเดอร์ตอนรับชุด · เช่า 1 วันส่งเมสเซนเจอร์เท่านั้น (พัสดุไปกลับไม่ทัน) ไม่คิดค่าพัสดุ (book_messenger) · ปิด = แบบเดิม
const messFare = () => !!(window.LLHoles && LLHoles.flagSync('messenger_fare'));
const messMin = () => messFare() ? 1 : MESS_DAYS;
const oneDay = ds => messFare() && gDur === 1 && dateMode(ds) === 'ok';   // เช่า 1 วัน = เมสเซนเจอร์เสมอ
const isMess = ds => dateMode(ds) === 'mess' || oneDay(ds);   // การจองนี้ส่งเมสเซนเจอร์
const farOne = () => messFare() && shipDates().zone === 'far';   // ต่างจังหวัด เมสเซนเจอร์ไปไม่ถึง → ไม่มีเช่า 1 วัน
// ภาพลายเส้นไรเดอร์ (เส้นเดียว ไม่มีสีพื้น)
const RIDER_ART = `<svg class="riderart" viewBox="0 0 64 40" width="56" height="35" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="31" r="6"/><circle cx="51" cy="31" r="6"/><path d="M19 31h22l6-12h-9"/><path d="M47 19l4 12"/><path d="M24 31l3-9h11"/><rect x="6" y="12" width="13" height="11" rx="2"/><path d="M12.5 12v11"/><circle cx="34" cy="6" r="3"/><path d="M33 9l-3 9 8 4"/><path d="M31 12l7 2"/></svg>`;
const MESS_DAYS = 3;   // เมสเซนเจอร์เช่าตั้งแต่ 3 วัน · สั้นกว่านี้ยอดมีค่าพัสดุอยู่ด้วย ลูกค้าจะจ่ายซ้ำกับค่ารถ
const shipDates = () => window.API.shipDates(shipAddress());   // ที่อยู่ที่เลือกสำหรับการจองนี้ (ไม่ได้เลือก = ที่อยู่ในโปรไฟล์)
// 'ok' = พัสดุทัน · 'mess' = ต้องใช้เมสเซนเจอร์ · 'no' = เลือกไม่ได้
function dateMode(ds) { const s = shipDates(); return !ds || ds < s.first ? 'no' : ds < s.parcel ? 'mess' : 'ok'; }
const fmtDay = s => new Date(s + 'T00:00:00').toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { weekday:'short', day:'numeric', month:'short' });
function shipNote() {
  const th = lang === 'th', s = shipDates(), b = d => `<b>${fmtDay(d)}</b>`;
  if (s.zone === 'far') return th ? `พัสดุถึงที่อยู่ของคุณทันใช้ตั้งแต่ ${b(s.far)}` : `Parcels reach your address in time from ${b(s.far)}`;
  return (th ? `พัสดุถึงทันใช้ตั้งแต่ ${b(s.near)}` : `Parcels arrive in time from ${b(s.near)}`)
    + (s.zone ? '' : th ? ` (ต่างจังหวัด ${b(s.far)})` : ` (upcountry ${b(s.far)})`)
    + infoI('วันที่เร็วกว่านั้นส่งด้วยเมสเซนเจอร์ได้ค่ะ\nเฉพาะกรุงเทพฯ และปริมณฑล ค่ารถชำระเองตามระยะทาง', 'Sooner dates go by messenger\nBangkok and nearby provinces only. You pay the fare by distance');
}
function tooSoon() {
  const s = shipDates(), th = lang === 'th';
  toast(th ? `วันนั้นส่งไม่ทันค่ะ เลือกได้ตั้งแต่ ${fmtDay(s.first)}` : `Too soon to deliver. Please pick ${fmtDay(s.first)} or later`);
}
// วันที่เลือกต้องใช้เมสเซนเจอร์ → ลูกค้ากดตกลงเรื่องค่ารถก่อน ถึงจะจองได้
function syncMess(id, free) {
  const box = $('#messBox'); if (!box) return;
  const th = lang === 'th', date = $('#useDate').value, must = !!date && free !== false && dateMode(date) === 'mess', min = messMin();
  if (must && gDur < min) gDur = min;
  if (farOne() && gDur === 1) gDur = 3;
  const one = !must && !!date && free !== false && oneDay(date), on = must || one, fare = messFare();
  // [22 ธ.ค. 69 · audit fix 6] วันด่วน (mess) + เช่า 1 วัน = หลังบ้านบันทึกไปกลับ → คำตกลงต้องบอกจ่ายขาไปและขากลับเหมือนกัน
  const both = one || (must && gDur === 1);
  document.querySelectorAll('#durchips button').forEach(b => { const d = +b.dataset.d; b.classList.toggle('on', d === gDur); b.disabled = (must && d < min) || (d === 1 && farOne()); });
  const cart = $('#sheet .cartbtn'); if (cart) cart.hidden = on;
  const g = GARMENTS.find(x => x.id === id), btn = $('#bookBtn');
  if (btn && hasPrice(g)) btn.textContent = on ? (th ? 'จอง ส่งเมสเซนเจอร์' : 'Book by messenger') : t('reserveBtn');
  const next = shipDates().parcel, was = !!($('#messOk') && $('#messOk').checked);
  const info = !fare ? infoI(`พัสดุส่งไม่ทันวันนี้ค่ะ\nค่ารถไม่รวมในยอดโอน ทีมแจ้งยอดในแชต\nเช่าตั้งแต่ ${MESS_DAYS} วัน`, `This date is too soon for a parcel\nThe fare is not in the transfer total. Our team confirms it in chat\nRentals of ${MESS_DAYS} days or more`)
    : infoI(`ค่ารถคิดตามระยะทางจริง เรียกผ่านแอป ตัวเลขขึ้นลงได้บ้างตามช่วงเวลา\nเราแจ้งยอดทาง LINE และเรียกรถเมื่อคุณตอบตกลง\nถ้าไรเดอร์ไปถึงแล้วไม่มีผู้รับ ค่ารอและค่ารถรอบใหม่คิดตามจริงค่ะ${one ? '\nเช่า 1 วัน พัสดุไปกลับไม่ทัน จึงส่งและคืนด้วยเมสเซนเจอร์ค่ะ' : ''}`, `The fare is by actual distance. App fares can go up or down with the time of day\nWe send you the fare on LINE and call the rider once you say yes\nIf nobody is there to receive it, waiting and a new trip are charged at cost${one ? '\nA parcel cannot go and return within 1 day, so 1 day rentals go by messenger' : ''}`);
  const ok = `<label><input type="checkbox" id="messOk"${was && on ? ' checked' : ''}>${th ? (fare ? (both ? 'ตกลง จ่ายค่ารถขาไปและขากลับ' : 'ตกลง จ่ายค่ารถกับไรเดอร์') : 'ตกลง ส่งด้วยเมสเซนเจอร์') : (fare ? (both ? 'OK, I pay the fare both ways' : 'OK, I pay the rider') : 'OK, send it by messenger')}</label>`;
  const line = `<p>${th ? (fare ? (both ? 'กรุงเทพฯ และปริมณฑล ผู้เช่าจ่ายค่ารถขาไปและขากลับตามจริง' : 'กรุงเทพฯ และปริมณฑล ค่ารถตามระยะทางจริง จ่ายตอนรับชุด') : 'เฉพาะกรุงเทพฯ และปริมณฑล ค่ารถชำระเองตามระยะทาง') : (fare ? (both ? 'Bangkok and nearby. You pay the fare both ways at cost' : 'Bangkok and nearby. Fare by actual distance, paid to the rider on arrival') : 'Bangkok and nearby only. You pay the fare by distance')}</p>`;
  box.innerHTML = must ? `<div class="messbox">${fare ? RIDER_ART : ''}
    <b>${th ? `${fmtDay(date)} ส่งด้วยเมสเซนเจอร์ค่ะ` : `${fmtDay(date)} goes by messenger`}${info}</b>
    ${line}${ok}
    <button type="button" onclick="jumpDate('${id}','${next}')">${th ? `เปลี่ยนเป็น ${fmtDay(next)} ส่งพัสดุทัน` : `Switch to ${fmtDay(next)}, parcel arrives in time`}</button>
  </div>` : one ? `<div class="messbox">${RIDER_ART}
    <b>${th ? 'เช่า 1 วัน ส่งและคืนด้วยเมสเซนเจอร์ค่ะ' : '1 day rentals go and return by messenger'}${info}</b>
    ${line}${ok}
    <button type="button" onclick="setDur('${id}',3)">${th ? 'เช่า 3 วัน ส่งพัสดุฟรี' : 'Rent 3 days, free parcel'}</button>
  </div>` : '';
}
function jumpDate(id, ds) { gCalSel = ds; gCalMo = calMonthOf(ds); $('#useDate').value = ds; renderAvailCalendar(id); checkAvail(id); }
// ก่อนจอง: วันที่ส่งทันจริง และถ้าต้องใช้เมสเซนเจอร์ ลูกค้ากดตกลงแล้ว
function dateGate(id, date) {
  const mode = dateMode(date), ok = $('#messOk');
  if ((mode === 'ok' && !isMess(date)) || (mode !== 'no' && ok && ok.checked)) return true;
  if (mode === 'no') { tooSoon(); $('#useDate').value = ''; gCalSel = null; $('#availMsg').textContent = ''; syncMess(id); $('#quotebox') && ($('#quotebox').innerHTML = ''); renderAvailCalendar(id); return false; }
  if (!ok) syncMess(id);
  toast(lang === 'th' ? 'กดตกลงเรื่องเมสเซนเจอร์ก่อนนะคะ' : 'Please accept the messenger option first');
  const box = $('#messBox'); if (box) box.scrollIntoView({ behavior:'smooth', block:'center' });
  return false;
}

// เช็กว่าชุดว่างในวันที่เลือกไหม โชว์ ✓ ว่าง / ✕ ไม่ว่าง
async function checkAvail(id) {
  const date = $('#useDate').value;
  const msg = $('#availMsg');
  if (!date) { msg.textContent =''; syncMess(id); return; }
  const bo = $('#backupOpt'); if (bo) bo.hidden = false;   // ชุดสำรองเลือกได้เมื่อมีวันแล้ว
  const evl = $('#evLine'); if (evl) evl.innerHTML = evLineHtml(date);
  if (window.Flow) { const g0 = GARMENTS.find(x => x.id === id); Flow.noteDate(date, g0 && g0.code); }
  msg.className ='availmsg checking';
  msg.textContent = lang ==='th'?'กำลังเช็ก…':'checking…';
  let free = true;
  try { free = await window.API.availableOn(id, date, CUSTOMER && CUSTOMER.id); } catch (e) { console.warn(e); }
  // เช่าหลายวัน: วันแรกว่างแต่วันถัดไปมีคิวจองต่อ → บอกตรงนี้เลย ไม่รอให้กดจองแล้วเงียบ
  let rangeFree = true;
  if (free && flowFix() && gDur > 1 && dateMode(date) !== 'no') {
    try { rangeFree = (await window.API.availableRange(id, date, durEnd(date))) !== false; } catch (e) { rangeFree = true; }
    const ud = $('#useDate'); if (!ud || ud.value !== date) return free;   // ลูกค้าเปลี่ยนวันไปแล้วระหว่างรอ
  }
  if (free && !rangeFree) {
    msg.className ='availmsg busy';
    msg.textContent = rangeBusyText(date);
  } else if (free) {
    msg.className ='availmsg ok';
    msg.textContent = lang ==='th'?`✓ ว่าง ${fmtDate(date)}`:`✓ Free on ${fmtDate(date)}`;
  } else {
    msg.className ='availmsg busy';
    const lbl = lang ==='th'?`✕ ไม่ว่าง ${fmtDate(date)} ลองวันอื่น`:`✕ Booked on ${fmtDate(date)}`;
    // ต่อคิว "วันนี้": พอวันนี้เปิดจริง จะแจ้งให้เลือกก่อนใคร (date-aware)
    msg.innerHTML = `${lbl} <button class="queuebtn" onclick="joinQueue('${id}','${date}')">${lang==='th'?`ต่อคิววันนี้ · แจ้งเมื่อว่าง`:'Notify me for this date'}</button>`;
  }
  syncMess(id, free);
  renderQuote(id, date);
  // เปลี่ยนวัน → ชุดที่ว่างเปลี่ยนตาม รีเฟรช picker ชุดสำรองถ้าเปิดอยู่
  if ($('#wantBackup') && $('#wantBackup').checked) toggleBackupPick(id);
  return free;
}

// วันแรกว่าง แต่ช่วงเช่าทั้งหมดไปชนคิวถัดไป
function rangeBusyText(date) {
  return lang === 'th'
    ? `${fmtDate(date)} ว่างค่ะ แต่เช่า ${gDur} วันจะต่อกับคิวจองถัดไป ลองลดจำนวนวัน หรือเลือกวันอื่นนะคะ`
    : `${fmtDate(date)} is free, but ${gDur} days runs into the next booking. Try fewer days or another date`;
}
// ต่อคิวชุดสำหรับ "วันที่เลือก" · พอวันนั้นเปิดจริง ได้สิทธิ์เลือกก่อนใคร
async function joinQueue(id, date) {
  if (!CUSTOMER || !CUSTOMER.id) { toast(lang==='th'?'เข้าสู่ระบบก่อนนะคะ':'Please sign in first'); return; }
  const r = await window.API.joinWaitlist?.(id, date || null);
  if (!r || r.ok !== true) { toast(lang==='th'?'ต่อคิวไม่สำเร็จ ลองใหม่นะคะ':'Could not join · try again'); return; }
  window.track?.('waitlist_join', (GARMENTS.find(x=>x.id===id)||{}).code || id, { date });
  const dlabel = date ? fmtDate(date) : '';
  const msg = $('#availMsg'); if (msg) {
    msg.className = 'availmsg ok';
    msg.textContent = r.already
      ? (lang==='th'?`อยู่ในคิว ${dlabel} แล้ว · คุณคิวที่ ${r.position}/${r.total}`:`Already queued for ${dlabel} · #${r.position}/${r.total}`)
      : (lang==='th'?`ต่อคิว ${dlabel} แล้วค่ะ คิวที่ ${r.position}`:`Queued for ${dlabel} · #${r.position}`);
  }
}

// ราคาแถบล่างต้องบอกว่าเป็นของกี่วัน และเปลี่ยนตามจำนวนวันที่แตะ (เดิมค้างที่เรท 3 วันจนกว่าจะเลือกวันที่)
function barPriceHtml(g, price, days) {
  if (!hasPrice(g)) return priceText(g);
  return `${money(staffPrice(price))}<small style="font-size:11px;font-weight:400;color:var(--muted,#8C8B86);white-space:nowrap"> / ${days} ${lang === 'th' ? 'วัน' : days === 1 ? 'day' : 'days'}</small>${staffTag()}`;
}
function setBarPrice(g, price, days) {
  const el = $('#barPrice'); if (el && days === gDur) el.innerHTML = barPriceHtml(g, price, days);
}
// ยังไม่เลือกวันที่: ถามเรทจากระบบด้วยวันแรกที่ส่งทัน · ยังไม่เข้าสู่ระบบ/ถามไม่ได้ = คงเรท 3 วันพร้อมป้าย "/ 3 วัน"
async function refreshBarPrice(id) {
  const g = GARMENTS.find(x => x.id === id); if (!g || !hasPrice(g) || subCovers(g)) return;
  const days = gDur;
  if (days === 3) { setBarPrice(g, g.price, 3); return; }
  const el = $('#barPrice'); if (el) el.innerHTML = barPriceHtml(g, g.price, 3);
  if (!_isLoggedIn() || ($('#useDate') && $('#useDate').value)) return;   // เลือกวันที่แล้ว สรุปยอดเป็นคนเติมราคาให้
  const from = shipDates().first;
  try {
    const q = await window.API.quote(g.code || g.id, CUSTOMER, from, addDays(from, days - 1));
    if (q && !q.error && q.rate) setBarPrice(g, q.rate, days);
  } catch (e) { /* คงเรท 3 วันพร้อมป้าย */ }
}

// เลือกระยะเวลาเช่า → คำนวณยอดใหม่
function setDur(id, d) {
  gDur = d;
  document.querySelectorAll('#durchips button').forEach(b => b.classList.toggle('on', +b.dataset.d === d));
  const date = $('#useDate') && $('#useDate').value;
  if (date && flowFix()) checkAvail(id);   // เปลี่ยนจำนวนวัน = เช็กทั้งช่วงใหม่ (ในนั้นคิดยอดใหม่ให้ด้วย)
  else if (date) renderQuote(id, date);
  refreshBarPrice(id);
}

// [19 ธ.ค. 69] ฝากขนส่งคืนก่อนเวลาตัดรอบ ของวันถัดจากวันใช้ชุดวันสุดท้าย · ระบบยังไม่เปิดกฎ = '' (แสดงแบบเดิม)
function retCutoffQ(q, TH) {
  if (!(window.Flow && Flow.cutoffOn && Flow.cutoffOn()) || !q || !q.use_date || !(q.days > 0)) return '';
  const last = _addDays(String(q.use_date).slice(0, 10), q.days - 1);
  const line = Flow.cutoffLine(last, TH);
  if (!line) return '';
  return `<div class="qdates">${TH ? 'ฝากขนส่งคืนก่อน' : 'Hand to the courier by'} <b>${line}</b>${infoI(`วันรับชุดนับเป็นวันแรก ใช้ชุดได้ถึงวันที่ ${q.days}\n${Flow.cutoffWhy(true)}`, `The day you receive it is day 1. Wear it through day ${q.days}\n${Flow.cutoffWhy(false)}`)}</div>`;
}
// สรุปยอดเต็ม: ค่าเช่า + มัดจำ + ค่าส่ง + วันส่ง/คืน (เรียก quote_rental)
async function renderQuote(id, date) {
  const box = $('#quotebox'); if (!box) return;
  if (!_isLoggedIn()) {
    box.textContent = lang === 'th' ? 'เข้าสู่ระบบเพื่อดูยอดรวมค่ะ' : 'Sign in to see your total';
    return;
  }
  const g = GARMENTS.find(x => x.id === id); if (!g) return;
  if (subCovers(g)) { box.innerHTML = ''; return; }
  if (!date) { box.innerHTML = ''; return; }
  const to = durEnd(date);
  let q = null;
  // ระดับ + รับก่อน 1 วัน (trust-tier.js) · วันรับเลื่อนมาก่อนงาน 1 วันแล้ว (event_date_flow) = ไม่เสนอรับก่อนซ้ำอีกวัน
  const txP = window.Trust ? Trust.checkout(g.code || g.id, date, to, evShifted(date) ? { noBuffer: true } : null).catch(() => null) : null;
  const byMess = isMess(date);
  try { q = await quoteShip(g.code || g.id, date, to, messFare() && byMess ? 'messenger' : undefined); } catch (e) { /**/ }
  if (isMess(date) !== byMess) return;   // ลูกค้าสลับวิธีส่งระหว่างรอ ยอดของรอบใหม่กำลังมา
  if (!q || q.error) {
    // โหลดสรุปยอดไม่สำเร็จ (เช่น เซสชัน LINE หมดอายุ) · อย่าให้หน้าจอว่างเงียบ ๆ
    box.innerHTML = `<div class="qdates" style="color:var(--muted,#8C8B86);text-align:center;padding:6px 0">${lang === 'th' ? 'โหลดยอดไม่สำเร็จ แตะวันที่อีกครั้งค่ะ' : "Couldn't load the summary · tap the date again or sign in"}</div>`;
    return;
  }
  const TH = lang === 'th';
  const row = (k, v, hl) => `<div class="qrow${hl ? ' hl' : ''}"><span>${k}</span><b>${v}</b></div>`;
  const baht = n => '฿' + Number(n || 0).toLocaleString('en-US');
  const mess = isMess(date);
  const sp = shipSplit(q.shipping, q._rm);
  // ราคาพนักงานคิดตอนจอง (ฐานข้อมูลลดให้เอง) หน้าสรุปจึงลดให้เห็นก่อน
  if (q.rate) setBarPrice(g, q.rate, Number(q.days) || gDur);   // แถบล่าง = เรทเดียวกับสรุปยอด (ก่อนหักราคาพนักงาน)
  q.total = Math.round((q.total || 0) - (q.rate || 0) + staffPrice(q.rate)); q.rate = staffPrice(q.rate);
  const tx = txP ? await txP : null;
  if (tx) Trust.applyQuote(q, tx);
  const { credit: creditApplied, net: netTotal } = payParts(q);
  const kyc = q.kyc_required ? `<div class="kycnote">
      <div class="kt">${TH ? 'ยืนยันตัวตนครั้งเดียว' : 'Verify once'}${infoI('ส่งบัตรครั้งเดียว ใช้ได้ทุกการจองต่อจากนี้ค่ะ', 'Send your ID once and it covers every future booking')}</div>
      <div class="ks">${!flowFix() ? (TH ? 'ส่งรูปบัตรประชาชนและเซลฟี่ครั้งเดียว' : 'Send your ID and a selfie, just once') : ''}</div>
      <button class="kbtn" onclick="openKyc('${id}')">${TH ? 'ยืนยันตัวตน' : 'Verify identity'}</button>
    </div>` : '';
  // จ่ายด้วยเครดิตในกระเป๋า · ครอบค่าเช่า+ค่าส่ง (ไม่รวมมัดจำ) เมื่อยอดในกระเป๋าพอ
  const creditBal = Math.round(CUSTOMER.credit_balance || 0);
  const creditCover = Math.round((q.total || 0) - (q.deposit || 0));
  const canCredit = creditCover > 0 && creditBal >= creditCover;
  const creditBtn = !canCredit ? '' : `
    <button onclick="reserve('${id}', true)" style="width:100%;margin-top:12px;border:1px solid #C9A227;background:#FBF6E9;color:#7A5C00;border-radius:12px;padding:11px 14px;font-weight:600;cursor:pointer;text-align:left">
      ${TH ? 'จ่ายด้วยเครดิตในกระเป๋า' : 'Pay with wallet credit'} <b>${baht(creditCover)}</b>
      <div style="font-size:12px;font-weight:400;color:#9A7B1E;margin-top:3px">${TH ? `ตัดจากกระเป๋า ฿${creditCover} (เหลือ ฿${creditBal - creditCover})` : `From wallet ฿${creditCover} (฿${creditBal - creditCover} left)`}${q.deposit > 0 ? (TH ? ` · มัดจำ ฿${q.deposit} ใช้เครดิตที่เหลือก่อน ส่วนที่ขาดโอนตามปกติค่ะ` : ` · ฿${q.deposit} deposit comes from your remaining credit first, the rest by transfer`) : ''}</div>
    </button>`;
  box.innerHTML = `
    <div class="qhd">${TH ? 'สรุปยอด' : 'Summary'} · ${q.days} ${TH ? 'วัน' : 'days'}</div>
    ${row((TH ? 'ค่าเช่า' : 'Rental') + staffTag(), baht(q.rate))}
    ${q.deposit > 0 ? row(!flowFix() ? (TH ? 'มัดจำ (คืนเข้ากระเป๋าหลังตรวจชุด)' : 'Deposit (back to wallet)') : (TH ? 'มัดจำ' : 'Deposit') + infoI(`${depPctLine(true)}ยอดรวมโอนรวมมัดจำ ฿${q.deposit} แล้วค่ะ\nมัดจำโอนคืนเข้าบัญชีธนาคารของคุณ${depWhen(true) || ' หลังได้รับชุดคืนและตรวจเรียบร้อย'}`, `${depPctLine(false)}The total includes a ฿${q.deposit} deposit\nWe transfer it back to your bank account${depWhen(false) || ' once the dress is returned and checked'}`), baht(q.deposit)) : ''}
    ${row(TH ? (mess && messFare() && gDur === 1 ? 'ค่ารถไปกลับ' : 'ค่าส่งขาไป') : 'Delivery', sp.base > 0 ? baht(sp.base) : mess && !sp.extra ? (messFare() ? (TH ? (gDur === 1 ? 'ผู้เช่าจ่ายไรเดอร์เอง' : 'จ่ายไรเดอร์ตอนรับชุด') : 'Pay the rider on arrival') : TH ? 'เมสเซนเจอร์ จ่ายเองต่างหาก' : 'Messenger, paid by you') : (TH ? 'ฟรี' : 'Free'))}
    ${mess || !(sp.base > 0) ? '' : `<div class="qhint">${TH ? 'เช่า 3 วันขึ้นไป ส่งฟรี' : 'Free for rentals of 3 days or more'}</div>`}
    ${remoteRow(sp.extra)}
    ${tx ? Trust.quoteRows(tx, q, id) : ''}
    ${creditApplied > 0 ? row(TH ? 'ใช้เครดิตในกระเป๋า' : 'Wallet credit', (TH ? 'ลด ' : '−') + baht(creditApplied)) : ''}
    ${row(TH ? 'รวมโอน' : 'Total', netTotal > 0 ? baht(netTotal) : (TH ? 'ใช้เครดิตครบ' : 'Fully covered'), true)}
    ${q.deposit > 0 && !flowFix() ? `<div class="qdates" style="color:var(--muted,#8C8B86)">${TH ? `ยอดนี้รวมมัดจำ ฿${q.deposit} แล้ว · มัดจำโอนคืนเข้าบัญชี หลังเราตรวจชุด` : `Total includes a ฿${q.deposit} deposit · transferred back to your bank account after we inspect the dress`}</div>` : ''}
    <div class="qdates qspan">${TH ? 'วันรับชุด' : 'Day 1'} <b>${fmtDate(q.use_date)}</b> · ${TH ? `เช่า ${q.days} วัน` : `${q.days} days`}</div>
    ${tx && Trust.arrive(tx) ? '' : arriveLine(String(q.use_date || date).slice(0, 10))}
    ${retCutoffQ(q, TH)}<div class="qdates"${retCutoffQ(q, TH) ? ' hidden' : ''}>${TH ? 'กำหนดคืน' : 'Return by'} <b>${fmtDate(q.return_date)}${q.return_by ? (TH ? ` ก่อน ${q.return_by} น.` : ` by ${q.return_by}`) : ''}</b>${infoI(`วันรับชุดนับเป็นวันแรก กำหนดคืนคือวันที่ ${q.days} ของการเช่าค่ะ` + (window.Flow && Flow.graceText && Flow.graceText(true) ? '\n' + Flow.graceText(true) : ''), `The day you receive it is day 1. The return date is day ${q.days}` + (window.Flow && Flow.graceText && Flow.graceText(false) ? '\n' + Flow.graceText(false) : ''))}</div>
    ${kyc}
    ${creditBtn}`;
}

// [อุดรู 2026-12] บอกวันที่ชุดถึงก่อนจ่าย (ไม่สัญญาเวลา) · CONFIG.HOLES.arriveLine = false ปิดได้
function arriveLine(day1) {
  if (holesCfg().arriveLine === false || !day1) return '';
  return `<div class="qdates">${lang === 'th' ? 'ชุดถึงภายใน' : 'Arrives by'} <b>${fmtDay(day1)}</b></div>`;
}
// เครดิตในกระเป๋าหักเฉพาะค่าเช่า+ค่าส่ง ไม่แตะมัดจำ (เกณฑ์เดียวกับฐานข้อมูล) → ยอดโอนจริง
// หลังจอง: ใช้ยอดที่ฐานข้อมูลกันไว้จริง (credit_applied = credit_applicable ตอนจอง) · ก่อนจอง/ระบบเก่า: ประมาณจากยอดในกระเป๋า
function payParts(q) {
  const n = v => Math.round(Number(v) || 0);
  const credit = q && q.credit_applied != null ? Math.max(0, n(q.credit_applied))
    : Math.max(0, Math.min(n(CUSTOMER.credit_balance), n(q.rate) + n(q.shipping)));
  return { rate: n(q.rate), deposit: n(q.deposit), shipping: n(q.shipping), credit, net: Math.max(0, n(q.total) - credit) };
}
// จองแล้ว → จำยอดที่ระบบคิดให้ แล้วเปิดหน้าโอน · ปุ่ม "ชำระเงิน" ในออเดอร์เปิดยอดเดิมนี้ (ตะกร้า = ยอดเดียวทั้งกล่อง)
const PAY_KEY = 'lloop_pay_v1';
function savedPays() { try { const v = JSON.parse(localStorage.getItem(PAY_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function openPay(o, note) {   // o = { codes, date, title, q, mess, backups }
  try { localStorage.setItem(PAY_KEY, JSON.stringify([o, ...savedPays()].slice(0, 10))); } catch (e) { /**/ }
  return showPayConfirm({ ...o, note, hold: true });
}
function closePayConfirm() { const o = document.getElementById('payConfirmOverlay'); if (o) o.remove(); document.body.style.overflow = ''; }
async function copyText(btn, text) {
  const th = lang === 'th';
  try { await navigator.clipboard.writeText(text); btn.textContent = th ? 'คัดลอกแล้ว' : 'Copied'; }
  catch (e) { btn.textContent = th ? 'กดค้างที่เลข' : 'Hold the number'; }
}
// หน้าโอนเงิน (ขึ้นหลังจองเท่านั้น) · q = { rate, deposit, shipping, credit, net } · mess = ส่งเมสเซนเจอร์ · hold = เพิ่งจอง ยังกันชุดไว้ให้
function payChannels(pay) {
  const TH = lang === 'th', has = pay.pay_promptpay_id || pay.pay_promptpay_qr || pay.pay_account_no;
  return `${has ? '' : `<div class="ps-note">${TH ? 'ทีมจะส่งวิธีโอนให้ในแชต LINE ของ LLOOP ค่ะ' : 'We will send payment details in the LLOOP LINE chat'}</div>`}
      ${pay.pay_promptpay_id ? '<div class="ps-qr" id="pcfqr"></div>' : pay.pay_promptpay_qr ? `<div class="ps-qr"><img src="${pay.pay_promptpay_qr}" alt="PromptPay QR"></div>` : ''}
      ${pay.pay_promptpay_id || pay.pay_promptpay_qr ? `<div class="ps-sub">${TH ? 'พร้อมเพย์' : 'PromptPay'}${infoI('สแกนได้ทุกแอปธนาคารค่ะ\nจ่ายบนมือถือเครื่องเดียวกัน กดค้างที่ QR เพื่อเก็บรูป แล้วเปิดรูปในแอปธนาคาร', 'Works with every Thai bank app\nPaying on this phone? Hold the QR to save it, then open the image in your bank app')}<span class="ps-ph">${TH ? 'กดค้างที่ QR เพื่อเก็บรูป' : 'Hold the QR to save it'}</span></div>` : ''}
      ${pay.pay_account_no ? `<div class="ps-bank"><div><span>${esc(pay.pay_bank_name || (TH ? 'บัญชีธนาคาร' : 'Bank account'))}</span><b>${esc(pay.pay_account_no)}</b>${pay.pay_account_name ? `<span>${esc(pay.pay_account_name)}</span>` : ''}</div><button onclick="copyText(this,'${esc(pay.pay_account_no)}')">${TH ? 'คัดลอก' : 'Copy'}</button></div>` : ''}`;
}
// rentalId = การจองที่กำลังโอน (ส่งไปกับสลิป) · late = เลยเวลากันชุดแล้วแต่ยังโอนได้ · others = รายการอื่นที่ยังรอโอน
// q.flat = รู้แค่ยอดรวมของการจองนั้นจากระบบ (ไม่แจกแจงรายการ)
async function showPayConfirm({ title, date, q, mess, backups, note, hold, ext, rentalId, late, others, shipTo, pics }) {   // ext = จ่ายส่วนต่างต่อเวลา
  const TH = lang === 'th', baht = n => '฿' + Number(n).toLocaleString('en-US');
  const fix = flowFix();
  let pay = null; try { pay = await window.API.payInfo(); } catch (e) { /**/ }
  pay = pay || {};
  if (fix && window.Flow && Flow.loadInfo) { try { await Flow.loadInfo(); } catch (e) { /**/ } }
  const holdFor = fix && window.Flow && Flow.holdText ? Flow.holdText() : (TH ? '30 นาที' : '30 minutes');
  closePayConfirm();
  const due = q.net > 0;
  const parts = q.flat ? '' : [
    ext === 'swap' && !q.rate ? '' : `${ext ? (TH ? 'ค่าเช่าเพิ่ม' : 'Extra rental') : TH ? 'ค่าเช่า' : 'Rental'} ${baht(q.rate)}`,
    q.deposit ? `${ext === 'swap' ? (TH ? 'มัดจำเพิ่ม' : 'Extra deposit') : TH ? 'มัดจำ' : 'Deposit'} ${baht(q.deposit)}` : '',
    mess || ext ? '' : q.shipping ? `${TH ? 'ค่าส่ง' : 'Delivery'} ${baht(q.shipping)}` : (TH ? 'ส่งฟรี' : 'Free delivery'),
    q.credit ? `${TH ? 'ใช้เครดิตลด' : 'Credit −'}${TH ? ' ' : ''}${baht(q.credit)}` : '',
  ].filter(Boolean).join(' · ');
  const chat = window.API.lineChat((ext === 'swap' ? (TH ? `เปลี่ยนเป็นชุด ${title}` : `Swap to ${title}`) : ext ? (TH ? `ต่อเวลา ${title} ถึง ${fmtDate(date)}` : `Extend ${title} to ${fmtDate(date)}`) : TH ? `จอง ${title} วันที่ ${fmtDate(date)}` : `Booked ${title} for ${fmtDate(date)}`)
    + (mess ? (TH ? ' ขอส่งเมสเซนเจอร์ค่ะ' : ', messenger please') : '') + (due ? (TH ? ' ส่งสลิปค่ะ' : ', slip attached') : ''));
  const slipUp = due && window.Flow ? Flow.slipBlock(rentalId, others) : '';   // แนบสลิปบนเว็บ (ว่าง = ใช้ปุ่มแชตแบบเดิม)
  const messChat = window.API.lineChat(TH ? `จอง ${title} วันที่ ${fmtDate(date)} ขอส่งเมสเซนเจอร์ค่ะ` : `Booked ${title} for ${fmtDate(date)}, messenger please`);
  const ov = document.createElement('div');
  ov.id = 'payConfirmOverlay'; ov.className = 'payov';
  ov.onclick = (e) => { if (e.target === ov) closePayConfirm(); };
  ov.innerHTML = `<div class="paysheet" role="dialog" aria-modal="true">
    <button class="psx" onclick="closePayConfirm()" aria-label="${TH ? 'ปิด' : 'Close'}">×</button>
    <div class="ps-ok">${ext === 'swap' ? (TH ? 'โอนแล้วเปลี่ยนชุดให้เลยค่ะ' : 'We swap the dress once paid') : ext ? (TH ? 'โอนแล้ววันคืนใหม่มีผลค่ะ' : 'Your new return date starts once paid') : due && late && fix ? (TH ? 'โอนเพื่อยืนยันได้เลยค่ะ' : 'Pay to confirm your booking') : due ? (TH ? 'ล็อกชุดให้แล้วค่ะ โอนเพื่อยืนยันได้เลย' : 'Booked. Payment is next') : (TH ? 'จองสำเร็จ ไม่ต้องโอนเพิ่ม' : 'Booked. Nothing more to pay')}</div>
    <div class="ps-sub">${esc(title)} · ${ext && ext !== 'swap' ? (TH ? 'คืนใหม่' : 'New return') : TH ? 'วันรับ' : 'Day 1'} ${fmtDay(date)}${backups ? (TH ? ` · ชุดสำรอง ${backups} ตัว` : ` · ${backups} spare(s)`) : ''}${shipTo && !ext ? ` · ${TH ? 'ส่งที่' : 'to'} ${esc(shipTo)}` : ''}</div>
    ${pics || ''}
    ${note ? `<div class="ps-note">${note}</div>` : ''}
    ${due ? `<div class="ps-amt">${baht(q.net)}</div>${parts ? `<div class="ps-sub">${parts}${q.deposit && fix ? infoI(`มัดจำโอนคืนเข้าบัญชีของคุณ${depWhen(true) || ' หลังเราตรวจชุด'}ค่ะ`, `We transfer the deposit back to your bank account${depWhen(false) || ' after we check the dress'}`) : ''}</div>` : ''}
      ${late && fix ? `<div class="ps-sub">${TH ? 'โอนแล้วเราเช็กคิวชุด และยืนยันทาง LINE ค่ะ' : 'After you pay we recheck the dress and confirm on LINE'}</div>` : ''}
      ${Number(others) > 0 && fix ? `<div class="ps-sub">${TH ? `ยังมีอีก ${Number(others)} รายการรอโอน` : `${Number(others)} more waiting`} <a href="#" onclick="event.preventDefault();Flow.goPay()" style="color:inherit">${TH ? 'เลือกรายการอื่น' : 'Choose another'}</a></div>` : ''}
      ${hold ? `<div class="ps-sub">${TH ? `เรากันชุดนี้ไว้ให้ ${holdFor}ค่ะ` : `We hold the dress for ${holdFor} while you pay`}</div>` : ''}
      ${q.deposit && !(fix && parts) ? `<div class="ps-sub">${!fix ? (TH ? 'มัดจำคืนหลังเราตรวจชุด' : 'The deposit comes back after we check the dress') : TH ? `มัดจำโอนคืน${depWhen(true) || 'หลังเราตรวจชุด'}ค่ะ` : `The deposit is transferred back${depWhen(false) || ' after we check the dress'}`}</div>` : ''}
      ${payChannels(pay)}` : ''}
    ${mess ? `<div class="ps-note"${fix ? ' data-keep' : ''}>${messFare() ? (TH ? 'ค่ารถจ่ายกับไรเดอร์ตอนรับชุด ไม่รวมในยอดนี้ค่ะ' : 'Pay the rider when the dress arrives. The fare is not in this total') + infoI('ค่ารถตามระยะทางจริง เรียกผ่านแอป ตัวเลขขึ้นลงได้บ้างตามช่วงเวลา\nเราแจ้งยอดทาง LINE และเรียกรถเมื่อคุณตอบตกลง\nเช่า 1 วัน ค่ารถขากลับผู้เช่าดูแลเองค่ะ', 'Fare by actual distance. App fares can go up or down with the time of day\nWe send the fare on LINE and call the rider once you say yes\n1 day rentals: you also pay the return trip') : TH ? 'ทีมแจ้งค่ารถและนัดเวลาส่งในแชตค่ะ' : 'We confirm the fare and time in chat'}</div>` : ''}
    ${mess && due && slipUp && fix ? `<a class="ps-line" data-keep style="display:none" href="${messChat}" target="_blank" rel="noopener">${TH ? 'เปิดแชต LINE ของ LLOOP เพื่อนัดส่ง' : 'Open the LLOOP LINE chat'}</a>` : ''}
    ${slipUp}
    ${due || mess ? `<a class="${slipUp && !mess ? 'ps-alt' : 'ps-line'}" href="${chat}" target="_blank" rel="noopener">${due ? (slipUp ? (TH ? 'หรือส่งสลิปในแชต LINE ของ LLOOP' : 'Or send the slip in the LLOOP LINE chat') : TH ? 'เปิดแชต LINE ของ LLOOP เพื่อส่งสลิป' : 'Open the LLOOP LINE chat to send your slip') : (TH ? 'เปิดแชต LINE ของ LLOOP เพื่อนัดส่ง' : 'Open the LLOOP LINE chat')}</a>` : ''}
    ${due && !slipUp && !fix ? `<div class="ps-sub">${ext ? (TH ? 'แนบรูปสลิปในแชตนั้นได้เลยค่ะ' : 'Attach the slip there') : TH ? 'แนบรูปสลิปในแชตนั้น ทีมตรวจแล้วยืนยันการจองให้ค่ะ' : 'Attach the slip there. We check it and confirm your booking'}</div>` : ''}
    ${window.Flow ? Flow.friendSlot() : ''}
    <button class="ps-2" onclick="closePayConfirm();openOrders()">${TH ? 'ดูออเดอร์ของฉัน' : 'View my order'}</button>
  </div>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  if (due && pay.pay_promptpay_id && window.promptpayBrandedQR) window.promptpayBrandedQR(ov.querySelector('#pcfqr'), pay.pay_promptpay_id, q.net, pay.pay_promptpay_type);
}

// ===== ยอดค้างหลังคืนชุด · บิลเดียว จ่ายแล้วจองต่อได้ =====
let _myBill = null;
async function loadMyBill() {
  if (!CUSTOMER || !CUSTOMER.id) return (_myBill = null);
  const b = await window.API.myBill(CUSTOMER);
  return (_myBill = b && b.found ? b : null);
}
async function openBill(why) {
  const TH = lang === 'th', baht = n => '฿' + Number(n).toLocaleString('en-US');
  let b = _myBill || await loadMyBill();
  const last = window.LLData && LLData.lastBill ? await LLData.lastBill() : null;   // ยอดล่าสุด รวมที่หักจากมัดจำครบแล้ว
  if (!b && last && last.status !== 'open') { b = { ...last, one: 0, due: 0 }; }
  if (!b) { toast(TH ? 'ตอนนี้ไม่มียอดที่ต้องโอนค่ะ' : 'Nothing to pay'); return; }
  let pay = null; try { pay = await window.API.payInfo(); } catch (e) { /**/ }
  pay = pay || {};
  closePayConfirm();
  const row = (l, v) => `<div class="pb-row"><span>${esc(l)}</span><span>${v}</span></div>`;
  const billSlip = window.Flow ? Flow.slipBlock() : '';
  const ov = document.createElement('div');
  ov.id = 'payConfirmOverlay'; ov.className = 'payov';
  ov.onclick = (e) => { if (e.target === ov) closePayConfirm(); };
  ov.innerHTML = `<div class="paysheet" role="dialog" aria-modal="true">
    <button class="psx" onclick="closePayConfirm()" aria-label="${TH ? 'ปิด' : 'Close'}">×</button>
    <div class="ps-ok">${!Number(b.one) ? (TH ? 'สรุปยอดหลังคืนชุด' : 'After your return') : TH ? 'ยอดรอโอน' : 'Amount due'}</div>
    <div class="ps-sub">${esc(b.name || '')}</div>
    ${why ? `<div class="ps-note">${TH ? 'โอนยอดนี้แล้วจองต่อได้เลยค่ะ' : 'Pay this and you can book right away'}</div>` : ''}
    <div class="pb-list">${(b.items || []).map(i => row(i.label, baht(i.amount))).join('')}
      ${Number(b.deposit_used) > 0 ? row(TH ? 'หักจากมัดจำ' : 'From your deposit', '−' + baht(b.deposit_used)) : ''}
      ${last && last.code === b.code && Number(last.credit_used) > 0 ? row(TH ? 'หักจากเครดิต' : 'From your credit', '−' + baht(last.credit_used)) : ''}
      ${Number(b.waived) > 0 ? row(TH ? 'ส่วนลดพิเศษ' : 'Discount', '−' + baht(b.waived)) : ''}</div>
    ${last && last.code === b.code ? LLData.proof(last) : ''}
    ${!Number(b.one) ? `<div class="ps-sub">${TH ? 'ไม่มียอดที่ต้องโอนค่ะ' : 'Nothing to pay'}</div>${LLData.billNote(last)}` : `<div class="ps-amt">${baht(b.one)}</div>
    ${Number(b.due) > Number(b.one) ? `<div class="ps-sub">${TH ? `มีอีกบิล รวมทั้งหมด ${baht(b.due)} โอนทีละบิลนะคะ` : `Another bill follows, ${baht(b.due)} in total`}</div>` : ''}
    ${payChannels(pay)}
    ${billSlip}
    <a class="${billSlip ? 'ps-alt' : 'ps-line'}" href="${window.API.lineChat(TH ? `ส่งสลิปยอดของ ${b.name || 'ชุด'} ค่ะ` : `Slip for ${b.name || 'my rental'}`)}" target="_blank" rel="noopener">${billSlip ? (TH ? 'หรือส่งสลิปในแชต LINE ของ LLOOP' : 'Or send the slip in the LLOOP LINE chat') : TH ? 'เปิดแชต LINE ของ LLOOP เพื่อส่งสลิป' : 'Open the LLOOP LINE chat to send your slip'}</a>
    ${last && last.status === 'open' ? LLData.billNote(last) : ''}`}
  </div>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  if (pay.pay_promptpay_id && window.promptpayBrandedQR) window.promptpayBrandedQR(ov.querySelector('#pcfqr'), pay.pay_promptpay_id, b.one, pay.pay_promptpay_type);
}

// ===== ชุดสำรอง · ลูกค้าเลือกเอง =====
let _backupPicks = [];          // โค้ดชุดที่ลูกค้าเลือกเป็นสำรอง
let _bpPool = [];               // ชุดที่ว่างวันนั้น เรียงตามความใกล้ชุดหลักแล้ว
let _bpPrimary = null;          // ชุดหลักที่กำลังจอง (ใช้คิดคะแนนความใกล้)
let _bpQuery = '';              // คำค้นในตัวเลือกชุดสำรอง
let _bpWhy = {};                // code → เหตุผลที่ LLOOP Atelier ให้ (ทำไมสลับแทนได้เนียน)
let _bpRanked = false;          // AI จัดอันดับให้แล้วหรือยัง
let _bpRanking = false;         // กันกดซ้ำระหว่างรอ AI
const BACKUP_MAX = 2;           // เลือกได้สูงสุดกี่ตัว

// คะแนนความ "ใกล้ชุดหลัก" · ยิ่งสูงยิ่งสลับแทนได้เนียน (ไซส์ใส่ได้ต้องมาก่อน)
function backupScore(primary, c) {
  if (!primary) return 0;
  let s = 0;
  // ไซส์ตรงกัน = สำคัญสุด ชุดสำรองต้องใส่ได้จริง
  if (primary.size && c.size && String(primary.size).toUpperCase() === String(c.size).toUpperCase()) s += 40;
  // หมวดเดียวกัน (เดรส↔เดรส) สลับแทนตรงประเภท
  if (primary.category && c.category && primary.category === c.category) s += 22;
  // โอกาสใช้งานทับกัน
  const po = primary.occasion_tags || [], co = c.occasion_tags || [];
  s += Math.min(24, po.filter(tg => co.includes(tg)).length * 12);
  // โทนสีทับกัน (เทียบ hex)
  const ph = (primary.colors || []).map(x => x[1]), ch = (c.colors || []).map(x => x[1]);
  s += Math.min(20, ph.filter(h => ch.includes(h)).length * 10);
  // ช่วงราคาใกล้กัน (ห่าง ฿0 = +10 แล้วลดหลั่นตามส่วนต่าง)
  if (primary.price && c.price) s += Math.max(0, 10 - Math.abs(primary.price - c.price) / 40);
  return s;
}
// เปิด/ปิด picker เมื่อกดเช็กบ็อกซ์ + โหลดเฉพาะชุดที่ "ว่างจริง" ในวันที่เลือก แล้วเรียงตามความเข้ากัน
async function toggleBackupPick(primaryId) {
  const cb = $('#wantBackup'), box = $('#backupPicker');
  if (!cb || !box) return;
  if (!cb.checked) { box.hidden = true; box.innerHTML = ''; _backupPicks = []; _bpPool = []; _bpQuery = ''; _bpWhy = {}; _bpRanked = false; return; }
  const date = $('#useDate') && $('#useDate').value;
  if (!date) {
    toast(lang ==='th'?'เลือกวันที่ต้องใช้ก่อน แล้วค่อยเลือกชุดสำรองนะคะ':'Pick your date first, then choose spares');
    cb.checked = false; return;
  }
  box.hidden = false;
  box.innerHTML = `<div class="bp-load">${lang ==='th'?'กำลังเช็กชุดที่ว่างวันนั้น…':'checking what’s free that day…'}</div>`;
  // เฉพาะชุดที่ว่างในวันนั้น (Set ของ id) · ไม่ให้เลือกชุดที่ติดคิว
  let availSet = null;
  try { availSet = await window.API.availableSetOn(date, CUSTOMER.id); } catch (e) { /**/ }
  _bpPrimary = GARMENTS.find(x => x.id === primaryId) || null;
  // ว่างวันนั้น → ให้คะแนนความใกล้ชุดหลัก → ใกล้สุดมาก่อน
  _bpPool = GARMENTS
    .filter(hasPrice)
    .filter(x => x.id !== primaryId && (x.code || x.id) !== primaryId && (!availSet || availSet.has(x.id)))
    .map(x => ({ g: x, sc: backupScore(_bpPrimary, x) }))
    .sort((a, b) => b.sc - a.sc)
    .map(o => o.g);
  // ถ้าลูกค้าปิดแล้วเปิดใหม่/เปลี่ยนวัน → ตัดที่เลือกค้างซึ่งไม่อยู่ใน pool ออก
  _backupPicks = _backupPicks.filter(c => _bpPool.some(p => (p.code || p.id) === c));
  _bpQuery = ''; _bpWhy = {}; _bpRanked = false;
  renderBackupPicker();
}
// โครงคงที่ (หัวข้อ + ช่องค้นหา) · ไม่ re-render ทั้งก้อนตอนพิมพ์ กันคีย์บอร์ดเด้งปิด
function renderBackupPicker() {
  const box = $('#backupPicker');
  if (!box) return;
  if (!_bpPool.length) {
    box.innerHTML = `<div class="bp-empty">${lang ==='th'?'วันนั้นยังไม่มีชุดอื่นว่างให้เลือกเป็นสำรองค่ะ':'No other pieces are free that day to set as a spare'}</div>`;
    return;
  }
  const canAI = !(window.CONFIG && CONFIG.USE_MOCK) && _bpPool.length >= 3;
  box.innerHTML = `
    <div class="bp-head">${_bpRanked
      ? (lang ==='th'?`LLOOP Atelier เรียงให้แล้ว · เลือกได้สูงสุด ${BACKUP_MAX} ตัว`:`Ranked by LLOOP Atelier · up to ${BACKUP_MAX}`)
      : (lang ==='th'?`เลือกได้สูงสุด ${BACKUP_MAX} ตัว`:`Choose up to ${BACKUP_MAX}`)}</div>
    <div class="bp-search"><input type="text" id="bpSearch" inputmode="search" placeholder="${lang ==='th'?'ค้นหาชุดอื่นที่ว่างวันนั้น…':'search other free pieces…'}" value="${esc(_bpQuery)}" oninput="onBackupSearch(this.value)"></div>
    ${canAI ? `<button type="button" class="bp-ai${_bpRanked?' done':''}" id="bpAiBtn"${_bpRanked?' disabled':''} onclick="aiRankBackups()">${_bpRanked
        ? (lang ==='th'?'✦ LLOOP Atelier จัดอันดับให้แล้ว':'✦ Ranked by LLOOP Atelier')
        : (lang ==='th'?'✦ ให้ LLOOP Atelier ช่วยเรียงให้':'✦ Let LLOOP Atelier rank these')}</button>` : ''}
    <div id="bpGridWrap"></div>`;
  renderBackupGrid();
}
// เฉพาะกริด · รีเฟรชตอนค้นหาโดยไม่แตะช่อง input
function renderBackupGrid() {
  const wrap = $('#bpGridWrap');
  if (!wrap) return;
  const q = _bpQuery.trim().toLowerCase();
  const list = q
    ? _bpPool.filter(p => [p.name, p.brand, p.category, (p.occasion_tags || []).map(occName).join(' '), (p.colors || []).map(c => c[0]).join(' ')].join(' ').toLowerCase().includes(q))
    : _bpPool;
  if (!list.length) {
    wrap.innerHTML = `<div class="bp-empty">${lang ==='th'?`ไม่พบ "${esc(_bpQuery)}" ในชุดที่ว่างวันนั้น`:`No "${esc(_bpQuery)}" among free pieces`}</div>`;
    return;
  }
  wrap.innerHTML = `<div class="bp-grid">${list.map(p => {
    const code = p.code || p.id;
    const photo = p.photo || (Array.isArray(p.photos) && p.photos[0]);
    const on = _backupPicks.includes(code);
    const why = _bpWhy[code];
    return `<button type="button" class="bp-chip${on?' on':''}" data-code="${esc(code)}" onclick="pickBackup(this.dataset.code)"${why?` title="${esc(why)}"`:''}>
      <span class="bp-thumb" style="${photo?`background-image:url('${esc(photo)}')`:`background:${esc(p.bg||'#E7E2DA')}`}"></span>
      <span class="bp-nm">${esc(p.name||'—')}</span>
      ${why?`<span class="bp-why">${esc(why)}</span>`:''}
      <span class="bp-tick">✓</span>
    </button>`;
  }).join('')}</div>`;
}
function onBackupSearch(v) { _bpQuery = v; renderBackupGrid(); }
// ลูกค้ากด → ส่งชุดหลัก + ชุดที่เลือกได้ ไปให้ LLOOP Atelier เรียง "สลับแทนได้เนียนสุด" ก่อน
async function aiRankBackups() {
  if (_bpRanking || !_bpPrimary || !_bpPool.length) return;
  if (!(await ensureAtelierAccess())) return;   // บังคับล็อกอิน + ยอมรับข้อตกลงก่อน
  const btn = $('#bpAiBtn');
  const reset = () => { if (btn) { btn.disabled = false; btn.textContent = lang ==='th'?'✦ ให้ LLOOP Atelier ช่วยเรียงให้':'✦ Let LLOOP Atelier rank these'; } };
  _bpRanking = true;
  if (btn) { btn.disabled = true; btn.textContent = lang ==='th'?'✦ LLOOP Atelier กำลังเรียงให้…':'✦ LLOOP Atelier is ranking…'; }
  const slim = g => ({
    code: g.code || g.id, name: g.name, brand: g.brand, category: g.category,
    size: g.size, price: g.price,
    colors: (g.colors || []).map(c => c[0]),
    occasion: (g.occasion_tags || []).map(occName),
  });
  try {
    const resp = await window.API.rankBackups(slim(_bpPrimary), _bpPool.slice(0, 24).map(slim), lang) || {};
    const ranked = Array.isArray(resp.ranked) ? resp.ranked : [];
    if (resp.error === 'no_quota') {
      // โควต้า LLOOP Atelier หมด → ใช้การเรียงอัตโนมัติเดิมต่อได้ ไม่เสียอะไร
      toast(lang ==='th'?'โควต้า Atelier หมดแล้ว เช่าชุดรับเพิ่ม 3 ครั้งค่ะ':'LLOOP Atelier quota used up — rent an outfit for +3 (showing the auto-sorted order)');
      if (btn) { btn.disabled = true; btn.textContent = lang ==='th'?'โควต้า LLOOP Atelier หมดแล้ว':'LLOOP Atelier quota used up'; }
    } else if (ranked.length) {
      _bpWhy = {};
      const order = [];
      ranked.forEach(r => { if (r && r.code) { _bpWhy[r.code] = r.why || ''; order.push(String(r.code)); } });
      const byCode = new Map(_bpPool.map(p => [String(p.code || p.id), p]));
      const head = order.map(c => byCode.get(c)).filter(Boolean);
      const headSet = new Set(order);
      const tail = _bpPool.filter(p => !headSet.has(String(p.code || p.id)));
      _bpPool = [...head, ...tail];
      _bpRanked = true; _bpQuery = '';
      renderBackupPicker();
    } else {
      toast(lang ==='th'?'LLOOP Atelier ยังเรียงให้ไม่ได้ ลองใหม่อีกครั้งนะคะ':'Could not rank right now — please try again');
      reset();
    }
  } catch (e) {
    toast(lang ==='th'?'เชื่อมต่อ LLOOP Atelier ไม่ได้ ลองใหม่นะคะ':'LLOOP Atelier unavailable — please try again');
    reset();
  }
  _bpRanking = false;
}
function pickBackup(code) {
  const i = _backupPicks.indexOf(code);
  if (i >= 0) _backupPicks.splice(i, 1);
  else {
    if (_backupPicks.length >= BACKUP_MAX) { toast(lang ==='th'?`เลือกชุดสำรองได้สูงสุด ${BACKUP_MAX} ตัวค่ะ`:`Up to ${BACKUP_MAX} spares`); return; }
    _backupPicks.push(code);
  }
  document.querySelectorAll('#backupPicker .bp-chip').forEach(b => b.classList.toggle('on', _backupPicks.includes(b.dataset.code)));
}
// จองไม่ผ่านเพราะอะไร → 'login' เซสชัน LINE หมดอายุ · 'busy' ชุดไม่ว่างจริง · 'retry' เหตุอื่น ลองใหม่ได้
function bookFailKind(res) {
  const em = String((res && res.error && (res.error.message || res.error)) || '');
  const de = String((res && res.data && res.data.error) || '');
  if (/เซสชันหมดอายุ|เข้าสู่ระบบ|idToken|redirecting_to_login|ยังไม่พบบัญชี|unauthorized|no_customer/i.test(em)) return 'login';
  if (de === 'one_day_messenger') return 'mess1';   // [22 ธ.ค. 69] เช่า 1 วันต้องส่งเมสเซนเจอร์ (me-rpc)
  if (/kyc_required/i.test(em + ' ' + de)) return 'kyc';      // ฐานข้อมูลขอยืนยันตัวตนก่อน (trg_rental_kyc_gate)
  if (/rent_paused/i.test(em + ' ' + de)) return 'paused';    // บัญชีพักการเช่า (trg_rental_hold_gate)
  if (/unavailable/i.test(de)) return 'busy';
  if (/primary_unavailable/i.test(em)) return 'busy';   // ระยะปลอดภัยของคิวรับก่อน 1 วัน (buffer_trust_2026_12.sql)
  return 'retry';
}
// จองไม่ผ่านเพราะบัญชี (ไม่ใช่ชุดไม่ว่าง) → บอกให้ตรงเหตุ + พาไปทางที่ทำต่อได้ · จัดการแล้วคืน true
function bookFailAccount(why) {
  const TH = lang === 'th';
  if (why === 'kyc') {
    toast(TH ? 'ยืนยันตัวตนก่อนเช่านะคะ แล้วกดจองอีกครั้งได้เลยค่ะ' : 'Please verify your identity, then book again');
    openKycRequired(); return true;
  }
  if (why === 'paused') {
    toast(TH ? 'บัญชีพักการเช่าชั่วคราวค่ะ ทักทีมงานใน LINE ได้เลย เราช่วยดูให้ค่ะ' : 'Your account is paused for now. Message us on LINE and we will help');
    return true;
  }
  return false;
}
// เซสชัน LINE หมดอายุกลางทาง → จำสิ่งที่เลือกไว้ แล้วชวนเข้าสู่ระบบอีกครั้ง (ลูกค้ากดจองเองอีกรอบ ไม่จองแทน)
function reLogin(go, garmentId) {
  const garment = GARMENTS.find(g => g.id === garmentId);
  const date = (go === 'cart' ? $('#cartDate') : $('#useDate'))?.value || gUseDate || '';
  try {
    sessionStorage.setItem('lloop_login_return', JSON.stringify({ at: Date.now(), go, code: garment?.code || '', date, duration: gDur }));
    sessionStorage.setItem('lloop_entered', '1');
  } catch (_e) {}
  saveCart();
  toast(lang === 'th' ? 'เข้าสู่ระบบด้วย LINE อีกครั้งนะคะ แล้วกดจองต่อได้เลยค่ะ' : 'Please sign in with LINE again, then book');
  showLoginGate();
}
async function reserve(id, useCredit) {
  if (!hasPrice(GARMENTS.find(x => x.id === id))) { toast(lang === 'th' ? 'ชุดนี้กำลังจะเปิดจองค่ะ' : 'This piece opens soon'); return; }
  if (!requireCustomer('rent', id)) return;
  const g = GARMENTS.find(x => x.id === id);
  const date = $('#useDate') && $('#useDate').value;
  if (!date) {
    const msg = $('#availMsg');
    if (msg) { msg.className ='availmsg busy'; msg.textContent = lang ==='th'?'แตะเลือกวันในปฏิทินก่อนนะคะ':'Pick a date first'; }
    // เลื่อนไปที่ปฏิทิน (container ของชีตเอง · scrollIntoView ไม่เสถียรใน overlay fixed/LIFF webview)
    const dp = document.querySelector('#availcal'), cont = dp && (dp.closest('.sheet') || $('#overlay'));
    if (dp && cont) { const top = dp.getBoundingClientRect().top - cont.getBoundingClientRect().top + cont.scrollTop - 60; cont.scrollTo({ top, behavior:'smooth' }); }
    return;
  }
  // ต้องมีที่อยู่จัดส่งก่อนจอง · กันจ่ายเงินแล้วไม่มีที่ส่งของ
  if (!requireAddress()) return;
  if (!dateGate(id, date)) return;   // รู้ที่อยู่แล้ว เช็กอีกทีว่าวันนี้ส่งทันจริง
  const mess = isMess(date);
  // ด่าน KYC · เต็มเฉพาะชุดพรีเมียม/ดีไซเนอร์
  if (!(await kycGate(g.tier))) return;
  if (!(await ensureContract())) return;
  window.track?.('begin_checkout', g.code || g.id, { price: g.price, date });
  const toDate = durEnd(date);
  // กันจองชน · เช็กว่างตลอดช่วงเช่า (ไม่ใช่แค่วันแรก) ให้ตรงกับที่ server จองจริง
  let freeRange = true;
  try { freeRange = await window.API.availableRange(id, date, toDate); } catch (e) { console.warn(e); }
  if (freeRange === false) {
    if (flowFix()) {
      const am = $('#availMsg'); await checkAvail(id);
      if (am && gDur > 1) { am.className = 'availmsg busy'; am.textContent = rangeBusyText(date); }
      toast(gDur > 1 ? (lang === 'th' ? 'ช่วงวันที่เลือกต่อกับคิวจองถัดไปค่ะ ลองลดจำนวนวัน หรือเลือกวันอื่นนะคะ' : 'These dates run into the next booking. Try fewer days or another date')
        : (lang === 'th' ? 'วันนั้นมีคิวจองแล้วค่ะ ลองเลือกวันอื่นนะคะ' : 'That date is taken. Please try another'));
      if (am) am.scrollIntoView({ behavior:'smooth', block:'center' });
    } else checkAvail(id);
    return;
  }
  const wantBackup = !!($('#wantBackup') && $('#wantBackup').checked);
  // ชุดสำรอง = ลูกค้าเลือกเอง (ส่งเฉพาะโค้ดที่เลือก) · ไม่เลือก = ไม่มีสำรอง
  if (wantBackup && !_backupPicks.length) {
    toast(lang ==='th'?'เลือกชุดสำรองอย่างน้อย 1 ตัว หรือเอาเครื่องหมายออกค่ะ':'Pick at least one spare, or uncheck the box');
    const bp = $('#backupPicker'); if (bp) bp.scrollIntoView({ behavior:'smooth', block:'center' });
    return;
  }
  const backupCodes = wantBackup ? _backupPicks.slice() : [];
  let ok = true, backups = [], rentalId = null, booked = {}, note = '';
  await shipPickSend();   // ที่อยู่ที่เลือกไว้ ไปกับการจองนี้
  try {
    const rm = await shipRemote().catch(() => null);
    if (window.Trust) await Trust.intent([g.code || g.id], date, toDate);   // ติ๊กรับก่อน 1 วัน / เช่าฟรี
    const res = await window.API.bookWithBackups(CUSTOMER, g.code || g.id, date, toDate, backupCodes, !!(rm && rm.on && rm.remote), mess && messFare());
    ok =!res.error && res.data &&!res.data.error;
    backups = (res.data && res.data.backups) || [];
    booked = res.data || {}; rentalId = booked.rental;
    if (!ok) {
      const why = flowFix() ? bookFailKind(res) : 'busy';
      if (why === 'login') { reLogin('rent', id); return; }
      if (why === 'mess1') { toast(lang === 'th' ? 'เช่า 1 วันส่งเมสเซนเจอร์ค่ะ เลือกอีกครั้งนะคะ' : '1 day rentals go by messenger. Please choose again'); checkAvail(id); return; }
      if (bookFailAccount(why)) return;
      toast(why === 'retry' ? (lang === 'th' ? 'ยังจองไม่สำเร็จค่ะ กดจองอีกครั้งได้เลยนะคะ' : 'That did not go through. Please tap Book again')
        : flowFix() && gDur > 1 ? (lang === 'th' ? 'ช่วงวันที่เลือกต่อกับคิวจองอื่นค่ะ ลองลดจำนวนวัน หรือเลือกวันอื่นนะคะ' : 'These dates run into another booking. Try fewer days or another date')
        : (lang ==='th'?'ชุดนี้เพิ่งถูกจองวันนั้นพอดี ลองวันอื่นนะคะ':'Just got booked for that date. Please try another'));
      if (why === 'retry') return;   // ชุดยังว่างอยู่ ไม่ต้องล้างหน้าจอ
    }
  } catch (e) { console.warn(e); if (flowFix()) { toast(lang === 'th' ? 'ยังจองไม่สำเร็จค่ะ กดจองอีกครั้งได้เลยนะคะ' : 'That did not go through. Please tap Book again'); return; } }
  if (!ok) { checkAvail(id); return; }
  if (window.Trust && rentalId) booked = Trust.mergeBooked(booked, await Trust.result({ rental: rentalId }));   // ยอดจริงหลังส่วนลด/รับก่อน 1 วัน
  // ทีมแพ็กเห็นใน ERP ว่าตัวนี้ห้ามส่งพัสดุ
  if (mess && rentalId && !booked.messenger) window.API.addAlteration(rentalId, `ส่งเมสเซนเจอร์ ไม่ส่งพัสดุ ให้ถึงวันที่ ${date} · ลูกค้าจ่ายค่ารถเอง`).catch(() => {});
  // จ่ายด้วยเครดิตในกระเป๋า · หักจริงฝั่ง backend (Dr2050/Cr4010) + ยืนยันจองทันที ไม่ต้องแนบสลิป
  if (useCredit && rentalId) {
    const pr = await window.API.payWithCredit(rentalId);
    if (pr.ok) {
      const d = pr.data || {};
      if (d.balance != null) CUSTOMER.credit_balance = d.balance;
      if ($('#credit')) $('#credit').textContent = '฿' + Math.round(CUSTOMER.credit_balance || 0);
      const remain = creditDepositRemain(d);
      if (remain !== null) {   // ระบบใหม่: เครดิตจ่ายค่าเช่าก่อน แล้วค่อยมัดจำ
        closeDetail();
        const TH = lang === 'th', base = payParts(booked), n = v => Math.round(Number(v) || 0);
        if (remain > 0) {   // เครดิตไม่พอมัดจำ → โอนส่วนที่เหลือ + แนบสลิปเหมือนจองปกติ
          fbTrack('InitiateCheckout', { content_ids:[g.code || g.id], content_name: g.name, value: remain, currency:'THB' });
          const total = n(booked.total) || (base.rate + base.deposit + base.shipping);
          const q = { rate: base.rate, deposit: base.deposit, shipping: base.shipping, credit: Math.max(0, total - remain), net: remain };
          openPay({ codes: [g.code], date, title: g.name, q, mess, backups: backups.length, rentalId, shipTo: shipTag() },
            TH ? 'ใช้เครดิตจ่ายค่าเช่าแล้วค่ะ โอนมัดจำส่วนที่เหลือได้เลย' : 'Your credit paid the rental. Please transfer the rest of the deposit');
          return;
        }
        fbTrack('Purchase', { content_ids:[g.code || g.id], content_name: g.name, value: d.paid || g.price, currency:'THB' });
        if (mess) openPay({ codes: [g.code], date, title: g.name, mess, q: { ...base, net: 0 }, rentalId, shipTo: shipTag() });
        else toast(TH ? `จ่ายค่าเช่าและมัดจำด้วยเครดิตครบแล้วค่ะ · ${g.name}` : `Rental and deposit paid with credit · ${g.name}`);
        return;
      }
      // ระบบเดิม (ยังไม่มี deposit_due_remaining) → ข้อความเดิม
      fbTrack('Purchase', { content_ids:[g.code || g.id], content_name: g.name, value: d.paid || g.price, currency:'THB' });
      closeDetail();
      // ฐานข้อมูลรุ่นใหม่: มัดจำยังต้องโอน (pending) → เปิดหน้าโอนยอดมัดจำ การจองยืนยันเมื่อสลิปผ่าน
      if (d.pending && d.deposit_due > 0) {
        const dep = Math.round(Number(d.amount_due ?? d.deposit_due) || 0);
        const bp = payParts(booked), qd = { ...bp, credit: Math.round(Number(d.paid) || (bp.rate + bp.shipping)), net: dep };
        openPay({ codes: [g.code], date, title: g.name, mess, q: qd, rentalId, shipTo: shipTag() },
          lang === 'th' ? `จ่ายค่าเช่าด้วยเครดิตแล้ว โอนมัดจำ ฿${dep} เพื่อยืนยันการจองค่ะ` : `Rental paid with credit. Transfer the ฿${dep} deposit to confirm`);
        return;
      }
      const depNote = (d.deposit_due > 0) ? (lang ==='th'?`มัดจำ ฿${Math.round(d.deposit_due)} เก็บตอนรับชุด`:`deposit ฿${Math.round(d.deposit_due)} at pickup`) : '';
      if (mess) openPay({ codes: [g.code], date, title: g.name, mess, q: { ...payParts(booked), net: 0 }, rentalId, shipTo: shipTag() }, depNote);   // ยังต้องนัดเมสเซนเจอร์ในแชต
      else toast((lang ==='th'?`จ่ายด้วยเครดิตสำเร็จ · ${g.name}`:`Paid with credit · ${g.name}`) + (depNote ? ` · ${depNote}` : ''));
      return;
    }
    // เครดิตไม่พอ/ผิดพลาด → จองยังค้างเป็น hold ให้ไปจ่าย QR แทน
    note = pr.error === 'insufficient'
      ? (lang ==='th'?'เครดิตไม่พอ โอนตามยอดนี้แทนได้เลยค่ะ':'Not enough credit. Please transfer this amount instead')
      : (lang ==='th'?'จ่ายด้วยเครดิตไม่สำเร็จ โอนตามยอดนี้แทนได้เลยค่ะ':'Credit did not go through. Please transfer this amount instead');
  }
  fbTrack('InitiateCheckout', { content_ids:[g.code || g.id], content_name: g.name, value: g.price, currency:'THB' });
  closeDetail();
  const q = payParts(booked);   // ยอดจริงที่ระบบจองให้ ไม่ถามราคาใหม่
  CUSTOMER.credit_balance = (CUSTOMER.credit_balance || 0) - q.credit;   // เครดิตส่วนนี้กันไว้กับออเดอร์นี้แล้ว จองตัวถัดไปไม่นับซ้ำ (เกณฑ์เดียวกับฐานข้อมูล)
  openPay({ codes: [g.code], date, title: g.name, q, mess, backups: backups.length, rentalId, shipTo: shipTag() }, note);
}

// จ่ายด้วยเครดิต: ระบบใหม่ส่งยอดมัดจำที่ยังต้องโอนมาด้วย (deposit_due_remaining) · ไม่มีช่องนี้ = ระบบเดิม คืน null
function creditDepositRemain(d) {
  const v = d ? (d.deposit_due_remaining ?? d.deposit_remaining) : null;
  return v == null || v === '' || isNaN(Number(v)) ? null : Math.max(0, Math.round(Number(v)));
}

// จองด้วยสิทธิ์วันเกิด (ฟรีถึงเพดาน · เกินจ่ายส่วนต่าง · มัดจำตามปกติ)
async function bdayBook(id) {
  // สิทธิ์วันเกิดยังไม่มีฝั่งฐานข้อมูล (birthday_status / birthday_reserve_dates) → ไม่ทำอะไร
  if (!(window.API && window.API.birthdayOn && window.API.birthdayOn()) || !window.BDAY) return;
  if (!requireCustomer('rent', id)) return;
  const g = GARMENTS.find(x => x.id === id);
  const date = $('#useDate') && $('#useDate').value;
  if (!date) {
    const msg = $('#availMsg');
    if (msg) { msg.className = 'availmsg busy'; msg.textContent = lang === 'th' ? 'เลือกวันที่ต้องใช้ก่อนนะคะ' : 'Pick a date first'; }
    return;
  }
  // ต้องมีที่อยู่จัดส่งก่อนจอง
  if (!requireAddress()) return;
  // สิทธิ์วันเกิดส่งเป็นพัสดุเท่านั้น
  if (dateMode(date) !== 'ok') { toast(lang === 'th' ? `สิทธิ์วันเกิดใช้ได้ตั้งแต่ ${fmtDay(shipDates().parcel)} ค่ะ` : `Birthday gift works from ${fmtDay(shipDates().parcel)}`); return; }
  // ด่าน KYC · เต็มเฉพาะชุดพรีเมียม/ดีไซเนอร์
  if (!(await kycGate(g.tier))) return;
  await shipPickSend();
  const res = await window.API.birthdayReserve(id, CUSTOMER, date, durEnd(date));
  if (!res.ok) {
    toast(res.error === 'unavailable' ? (lang === 'th' ? 'ชุดนี้ไม่ว่างวันนั้นค่ะ ลองวันอื่นนะคะ' : 'Unavailable that date')
        : res.error === 'no_voucher' ? (lang === 'th' ? 'สิทธิ์วันเกิดหมดอายุ/ใช้ไปแล้วค่ะ' : 'No active birthday voucher')
        : (lang === 'th' ? 'ใช้สิทธิ์ไม่สำเร็จ ลองใหม่นะคะ' : 'Failed, try again'));
    return;
  }
  window.BDAY = null;  // ใช้สิทธิ์ไปแล้ว
  closeDetail();
  toast(lang === 'th'
    ? (Number(res.pay) > 0 ? `จองวันเกิดสำเร็จ จ่ายเพิ่ม ฿${res.pay} · สุขสันต์วันเกิดค่ะ` : 'จองวันเกิดสำเร็จ เช่าฟรี! สุขสันต์วันเกิดค่ะ')
    : (Number(res.pay) > 0 ? `Birthday booking done · pay ฿${res.pay}` : 'Birthday booking done · free! Happy birthday'));
}

// ===== ยืนยันตัวตน (KYC) =====
function openKyc() { openKycRequired(false); }
function closeKyc() { $('#kycOverlay').classList.remove('open'); document.body.style.overflow = ''; }
// ===== KYC บังคับก่อนเช่า (บัตรประชาชน + เซลฟี่ถือบัตร) =====
// แยกจาก openKyc() เดิม (ที่ใช้ลดมัดจำ) · ตัวนี้เป็น "ด่าน" บังคับยืนยันก่อนจองจริง
let _kycSb = null;
function kycSb() {
  if (!_kycSb && window.supabase && window.CONFIG) {
    _kycSb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  }
  return _kycSb;
}
// เช่าได้ไหม → {ok, reason, id_required} · ตรวจไม่ได้ = ให้ผ่าน (ฐานข้อมูลตรวจซ้ำตอนจอง)
async function customerCanRent() {
  if (!CUSTOMER || !CUSTOMER.id || !window.meRpc) return { ok: true };
  try {
    const { data, error } = await window.meRpc('customer_can_rent', {});   // gateway ใส่ลูกค้าให้เอง
    if (error) { console.warn('customer_can_rent', error); return { ok: true }; }
    return data || { ok: true };
  } catch (e) { console.warn(e); return { ok: true }; }
}
// ด่านก่อนจอง: ผ่าน→true · ไม่ผ่าน→เปิดหน้า KYC + แจ้งเตือน แล้วคืน false
// ต้องมีที่อยู่จัดส่งก่อนจอง · ถ้ายังไม่มี เปิดฟอร์มสั้นให้กรอก แล้วค่อยกดจองอีกครั้ง
function requireAddress() {
  if (!requireCustomer('rent')) return false;
  if (shipAddress().trim()) return true;
  toast(lang === 'th' ? 'ใส่ที่อยู่จัดส่งก่อนนะคะ แล้วกดจองอีกครั้ง' : 'Add your delivery address first, then book again');
  openProfile(true);
  return false;
}

// ชุดพรีเมียม/ดีไซเนอร์ = มูลค่าสูง ต้องยืนยันตัวตนเต็มก่อนเช่า
function isPremiumTier(tier) { return /premium|designer|luxe|couture|ดีไซเนอร์|พรีเมียม/i.test(String(tier || '')); }
// ด่านก่อนจอง: ยอดค้าง · ชุดเดิมยังไม่คืน · บัตรประชาชน (ทุกชุดเมื่อเปิดใช้ id_required ไม่งั้นเฉพาะพรีเมียม)
async function kycGate(tier) {
  const TH = lang === 'th', g = await customerCanRent();
  if (g.ok !== false) return true;
  if (g.reason === 'unpaid') { _myBill = null; openBill(true); return false; }
  if (g.reason === 'overdue') { toast(TH ? 'ส่งชุดเดิมคืนแล้วแจ้งเลขพัสดุก่อนนะคะ แล้วจองต่อได้เลย' : 'Please return your current piece first'); openOrders(); return false; }
  if ((g.reason === 'paused' || g.reason === 'closed') && window.LLData) { openStanding(); return false; }
  if (g.reason === 'case') { toast(TH ? 'ทักเราใน LINE ก่อนจองนะคะ' : 'Please message us on LINE before booking'); return false; }
  if (!isPremiumTier(tier) && !g.id_required) return true;
  openKycRequired();
  return false;
}

// เปิดหน้าจับภาพ KYC (บัตร + เซลฟี่ถือบัตร) · ใช้ overlay เดียวกับ KYC เดิม
async function openKycRequired(toRent = true) {
  if (!requireCustomer('kyc')) return;
  const TH = lang === 'th';
  let consent = { body: '', version: '2026-12' };
  try {
    const sb = kycSb();
    if (sb) {
      const { data } = await sb.rpc('consent_text', { p_purpose: 'customer_kyc' });
      if (data) consent = data;
    }
  } catch (e) { console.warn('consent_text', e); }
  const ver = String(consent.version || '1');
  const body = (consent.body || (TH
    ? 'LLOOP ใช้รูปบัตรและเซลฟี่ยืนยันตัวตน ระบบ AI ช่วยอ่านเลขบัตร\nปิดศาสนาและหมู่เลือดบนบัตรก่อนถ่ายได้\nรูปถูกลบอัตโนมัติ 1 ปีหลังการเช่าครั้งสุดท้าย ใช้เป็นหลักฐานกับตำรวจหรือศาลเฉพาะเมื่อผิดสัญญา'
    : 'We use your ID photo and selfie to verify you. AI helps read the ID number.\nYou may cover religion and blood type.\nPhotos are deleted 1 year after your last rental and are used with police or courts only for a breach.'));
  $('#kycSheet').innerHTML = `
    <div class="ksheet">
      <button class="close" onclick="closeKyc()">×</button>
      <div class="khd">${!toRent ? (TH ? 'ยืนยันตัวตน' : 'Verify identity') : TH ? 'ยืนยันตัวตนก่อนเช่า' : 'Verify identity to rent'}</div>
      <div class="ksub">${TH ? 'ทำครั้งเดียวค่ะ' : 'Just once'}</div>
      <div class="kconsent" style="max-height:140px;overflow:auto;border:1px solid var(--line,#E7E5E1);border-radius:8px;padding:10px;font-size:12px;line-height:1.6;color:var(--muted,#6b6a66);white-space:pre-wrap;margin:8px 0">${body}</div>
      <label class="klabel" style="display:flex;align-items:flex-start;gap:8px;font-size:13px;margin:8px 0">
        <input type="checkbox" id="kycConsent" data-ver="${ver}" style="margin-top:2px" onchange="if(this.checked)kycOcr($('#kycIdImg'))">
        <span>${TH ? 'ฉันยินยอมให้ใช้รูปบัตรและเซลฟี่ตามข้อความนี้' : 'I consent to storing my ID & selfie for verification'}</span>
      </label>
      <label class="klabel">${TH ? 'เลขบัตรประชาชน 13 หลัก' : 'ID card number'}</label>
      <input type="text" id="kycIdNo" inputmode="numeric" maxlength="20" placeholder="${TH ? 'กรอกเลขบัตร' : 'ID number'}" class="kinput">
      <label class="klabel">${TH ? 'รูปบัตรประชาชน (ถ่ายชัดเจน)' : 'ID card photo'}</label>
      <input type="file" id="kycIdImg" accept="image/*" capture="environment" onchange="kycOcr(this)">
      <label class="klabel">${TH ? 'เซลฟี่ถือบัตรประชาชน' : 'Selfie holding your ID'}</label>
      <input type="file" id="kycSelfie" accept="image/*" capture="${flowFix() ? 'user' : 'environment'}">
      <button class="ksubmit" onclick="submitKycRequired()">${TH ? 'ส่งยืนยันตัวตน' : 'Submit verification'}</button>
    </div>`;
  $('#kycOverlay').classList.add('open'); document.body.style.overflow = 'hidden';
}

// อ่านไฟล์เป็น dataURL
function _fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
// POST ไป edge function /kyc 1 รูป
async function _kycUpload(idToken, kind, dataUrl, mediaType, extra) {
  const body = Object.assign({
    action: 'upload', id_token: idToken, role: 'customer',
    kind, image: dataUrl, media_type: mediaType,
  }, extra || {});
  const res = await fetch(`${CONFIG.SUPABASE_URL}/functions/v1/kyc`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  let out = {}; try { out = await res.json(); } catch (e) { /**/ }
  return { status: res.status, ok: res.ok && out && out.ok === true, data: out };
}

// อ่านเลขบัตรจากรูปอัตโนมัติ (OCR) → เติมช่องเลขบัตรให้ ลูกค้าไม่ต้องพิมพ์ · ตรวจแก้ได้
async function kycOcr(input) {
  const TH = lang === 'th';
  const f = input && input.files && input.files[0]; if (!f) return;
  const ce = $('#kycConsent'); if (!ce || !ce.checked) return;   // ยังไม่ยินยอม = ไม่ส่งรูปบัตรให้ระบบอ่าน ติ๊กแล้วอ่านให้เอง
  const idEl = $('#kycIdNo'); if (idEl && idEl.value.trim()) return;  // มีเลขแล้วไม่ทับ
  let idToken = null; try { idToken = window.liff && liff.getIDToken && liff.getIDToken(); } catch (e) { idToken = null; }
  if (!idToken) return;
  if (idEl) idEl.placeholder = TH ? 'กำลังอ่านเลขบัตรจากรูป…' : 'Reading ID from photo…';
  try {
    const dataUrl = await _fileToDataUrl(f);
    const res = await fetch(`${CONFIG.SUPABASE_URL}/functions/v1/kyc`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'ocr', id_token: idToken, role: 'customer', consent_version: ce.dataset.ver || '1', image: dataUrl, media_type: f.type }),
    });
    const out = await res.json().catch(() => ({}));
    if (out && out.id_number && idEl && !idEl.value.trim()) {
      idEl.value = out.id_number;
      toast(TH ? 'อ่านเลขบัตรให้แล้ว ช่วยตรวจอีกครั้งนะคะ' : 'ID number filled — please double-check');
    }
  } catch (e) { /* เงียบ · ลูกค้าพิมพ์เองได้ */ }
  if (idEl) idEl.placeholder = TH ? 'กรอกเลขบัตร' : 'ID number';
}

async function submitKycRequired() {
  const TH = lang === 'th';
  const consentEl = $('#kycConsent');
  const idNo = ($('#kycIdNo') && $('#kycIdNo').value || '').trim();
  const idFile = $('#kycIdImg') && $('#kycIdImg').files && $('#kycIdImg').files[0];
  const selfieFile = $('#kycSelfie') && $('#kycSelfie').files && $('#kycSelfie').files[0];
  if (!consentEl || !consentEl.checked) { toast(TH ? 'กรุณายอมรับความยินยอมก่อนนะคะ' : 'Please accept the consent first'); return; }
  if (!idNo) { toast(TH ? 'กรอกเลขบัตรประชาชนก่อนนะคะ' : 'Enter your ID number'); return; }
  if (!idFile || !selfieFile) { toast(TH ? 'แนบทั้งรูปบัตรและเซลฟี่ถือบัตรนะคะ' : 'Attach both the ID and the selfie'); return; }
  const ver = (consentEl.dataset && consentEl.dataset.ver) || '1';
  const btn = $('#kycSheet .ksubmit'); if (btn) { btn.disabled = true; btn.textContent = TH ? 'กำลังส่ง…' : 'Sending…'; }
  const reEnable = () => { if (btn) { btn.disabled = false; btn.textContent = TH ? 'ส่งยืนยันตัวตน' : 'Submit verification'; } };

  let idToken = null;
  try { idToken = window.liff && liff.getIDToken && liff.getIDToken(); } catch (e) { idToken = null; }
  if (!idToken) {
    reEnable();
    toast(TH ? 'กรุณาเปิดผ่าน LINE เพื่อยืนยันตัวตน' : 'Please open via LINE to verify identity');
    return;
  }
  try {
    const idData = await _fileToDataUrl(idFile);
    const selfieData = await _fileToDataUrl(selfieFile);
    const r1 = await _kycUpload(idToken, 'id_card', idData, idFile.type || 'image/jpeg', { id_card: idNo, consent_version: ver });
    if (!r1.ok) {
      reEnable();
      toast(r1.status === 401 ? (TH ? 'เซสชัน LINE หมดอายุ ลองเปิดใหม่นะคะ' : 'LINE session expired — reopen the app')
        : r1.status === 404 ? (TH ? 'ยังไม่พบบัญชีลูกค้า ลองเข้าผ่าน LINE อีกครั้ง' : 'Customer not found — reopen via LINE')
        : (TH ? 'ส่งรูปบัตรไม่สำเร็จ ลองใหม่นะคะ' : 'ID upload failed — try again'));
      return;
    }
    const r2 = await _kycUpload(idToken, 'selfie_id', selfieData, selfieFile.type || 'image/jpeg', { id_card: idNo, consent_version: ver });
    if (!r2.ok) {
      reEnable();
      toast(TH ? 'ส่งเซลฟี่ไม่สำเร็จ ลองใหม่นะคะ' : 'Selfie upload failed — try again');
      return;
    }
    closeKyc();
    const g = await customerCanRent(), ok = g.ok !== false || g.reason !== 'kyc_required';
    if (ok) CUSTOMER.kyc_verified = true;
    toast(ok ? (TH ? 'ยืนยันตัวตนแล้วค่ะ กดจองต่อได้เลย' : 'Verified. You can book now')
             : (TH ? 'ได้รับแล้วค่ะ ทีมตรวจไม่เกิน 1 วัน แล้วจองได้เลย' : 'Received. We check within 1 day'));
  } catch (e) {
    console.warn(e);
    reEnable();
    toast(TH ? 'เกิดข้อผิดพลาด ลองใหม่นะคะ' : 'Something went wrong — try again');
  }
}

// ===== ตะกร้า (จองหลายชุด ส่งกล่องเดียว) =====
async function addToCart(id) {
  const g = GARMENTS.find(x => x.id === id); if (!g) return;
  const TH = lang === 'th';
  if (!hasPrice(g)) { toast(TH ? 'ชุดนี้กำลังจะเปิดจองค่ะ' : 'This piece opens soon'); return; }
  if (gCart.find(x => x.id === id)) { toast(TH ? 'ชุดนี้อยู่ในตะกร้าแล้ว' : 'Already in cart'); return; }
  // ต้องเลือกวันที่ก่อน · เช่ากล่องเดียว ทุกชุดใช้ "วันเดียวกัน + ระยะเวลาเดียวกัน"
  const cartDate = gCart.length && dateMode(gCart[0].date) === 'ok' ? gCart[0].date : null;   // วันเก่าที่ส่งไม่ทันแล้ว = เลือกใหม่
  const cartDur = gCart.length ? (gCart[0].dur || gDur) : gDur;
  const picked = ($('#useDate') && $('#useDate').value) || '';
  const date = cartDate || picked;
  const dur = cartDate ? cartDur : gDur;   // ถ้ามีของในตะกร้าแล้ว ล็อกระยะเวลาตามตะกร้า
  if (!date) {
    toast(TH ? 'แตะเลือกวันในปฏิทินก่อนเพิ่มลงตะกร้านะคะ' : 'Pick your date first');
    const dp = document.querySelector('#availcal'), cont = dp && (dp.closest('.sheet') || $('#overlay'));
    if (dp && cont) { const top = dp.getBoundingClientRect().top - cont.getBoundingClientRect().top + cont.scrollTop - 60; cont.scrollTo({ top, behavior:'smooth' }); }
    return;
  }
  // ตะกร้าส่งเป็นพัสดุกล่องเดียว · งานด่วนจองทีละชุดแล้วเลือกเมสเซนเจอร์
  if (dateMode(date) !== 'ok') { toast(TH ? `ตะกร้าส่งพัสดุทันตั้งแต่ ${fmtDay(shipDates().parcel)} ค่ะ` : `Cart parcels arrive in time from ${fmtDay(shipDates().parcel)}`); return; }
  // เช็กว่าว่างตลอดช่วง [date .. date+dur-1] ก่อนค่อยใส่ตะกร้า (ไม่ใช่แค่วันเดียว)
  const to = addDays(date, dur - 1);
  const btn = $('#sheet .cartbtn'); const orig = btn && btn.textContent;
  if (btn) { btn.disabled = true; btn.textContent = TH ? 'กำลังเช็ก…' : 'Checking…'; }
  let free = true;
  try { free = await window.API.availableRange(id, date, to); } catch (e) { console.warn(e); }
  if (btn) { btn.disabled = false; btn.textContent = orig; }
  if (!free) {
    toast(cartDate
      ? (TH ? `ชุดนี้ไม่ว่างช่วง ${fmtDate(date)} (วันเดียวกับตะกร้า) · เลือกชุดอื่นนะคะ` : `Not available for ${fmtDate(date)}`)
      : (TH ? `ชุดนี้ไม่ว่างช่วง ${fmtDate(date)} ลองวันอื่นนะคะ` : `Not available for ${fmtDate(date)} · try another date`));
    return;
  }
  const photo = g.photo || (Array.isArray(g.photos) && g.photos[0]) || '';
  gCart.push({ id, code: g.code || g.id, name: g.name, price: g.price, brand: g.brand || '', photo, bg: g.bg || '#E7E2DA', date, dur });
  gCart.forEach(it => { it.date = date; it.dur = dur; });   // กล่องเดียว วันเดียวกันทุกชุด
  saveCart();
  renderCartBtn();
  toast(TH ? `เพิ่ม "${g.name}" · ว่าง ${fmtDate(date)} ลงตะกร้าแล้ว` : `Added "${g.name}" · ${fmtDate(date)}`);
}
function removeFromCart(id) { gCart = gCart.filter(x => x.id !== id); saveCart(); renderCartBtn(); if (gCart.length) openCart(); else closeCart(); }
function renderCartBtn() {
  const b = $('#cartFab');
  if (b) { b.style.display = gCart.length ? 'flex' : 'none'; const c = $('#cartCount'); if (c) c.textContent = gCart.length; }
  // ไอคอนตะกร้าถาวรบนหัวจอ · เห็นได้เสมอเพื่อให้รู้ว่ามีตะกร้า (badge ซ่อนเมื่อว่าง)
  const hb = $('#cartHdrBadge'); if (hb) { hb.textContent = gCart.length; hb.hidden = !gCart.length; }
}
function openCart() {
  const TH = lang === 'th';
  if (!gCart.length) { toast(TH ? 'ยังไม่มีชุดในตะกร้า' : 'Cart is empty'); return; }
  const date = [gCart[0].date, $('#useDate') && $('#useDate').value, gUseDate].find(d => dateMode(d) === 'ok') || '';   // วันที่พัสดุไม่ทัน = ให้เลือกใหม่
  gDur = (gCart[0] && gCart[0].dur) || gDur;   // ระยะเวลาของตะกร้า (กล่องเดียว = ระยะเวลาเดียว) ไม่หลุดจากหน้า detail
  if (messFare() && gDur === 1) { gDur = 3; gCart.forEach(it => { it.dur = 3; }); saveCart(); }   // ตะกร้า = พัสดุ เช่า 1 วันส่งพัสดุไม่ทัน
  const items = gCart.map(it => {
    const live = photoSafeOn() ? GARMENTS.find(x => x.id === it.id) : null;   // photo_safe: รูปในตะกร้าที่จำไว้ก่อนหน้า ใช้รูปปัจจุบันแทน
    const cph = live ? gPhoto(live) : it.photo;
    const thumb = cph ? `background-image:url('${cph}')` : `background:${it.bg || '#E7E2DA'}`;
    return `<div class="crow" data-id="${it.id}">
      <button class="cthumb" style="${thumb}" onclick="cartOpenDetail('${it.id}')" aria-label="${TH ? 'ดูรายละเอียด' : 'View details'}"></button>
      <span class="cinfo" onclick="cartOpenDetail('${it.id}')">
        ${it.brand ? `<small>${it.brand}</small>` : ''}<span class="cnm">${it.name}</span>
        <em class="cstat"></em><em class="clink">${TH ? 'ดูรายละเอียด ›' : 'View details ›'}</em>
      </span>
      <b>${money(staffPrice(it.price))}</b>
      <button class="cx" onclick="removeFromCart('${it.id}')" aria-label="${TH ? 'นำออก' : 'Remove'}">×</button>
    </div>`;
  }).join('');
  $('#cartSheet').innerHTML = `
    <div class="csheet">
      <button class="close" onclick="closeCart()">×</button>
      <div class="khd" style="margin-bottom:14px">${TH ? 'ตะกร้าของฉัน' : 'My cart'} · ${gCart.length} ${TH ? 'ชุด' : 'items'}${infoI('ทุกชุดส่งกล่องเดียว ค่าส่งครั้งเดียวค่ะ\nทุกชุดในตะกร้าใช้วันเดียวกัน', 'All dresses ship in one box with one delivery fee\nEvery dress in the cart shares one date')}</div>
      <div class="clist">${items}</div>
      <div class="cdate">
        <div class="shippick" data-shippick>${shipPickHtml()}</div>
        <label>${TH ? 'วันที่ต้องใช้' : 'Date'}</label>
        <input type="date" id="cartDate" min="${shipDates().parcel}" value="${date}" onchange="revalidateCart()">
        <div class="shipnote">${TH ? `พัสดุถึงทันใช้ตั้งแต่ <b>${fmtDay(shipDates().parcel)}</b>` : `Parcels arrive in time from <b>${fmtDay(shipDates().parcel)}</b>`}</div>
        <div class="durchips" id="cartDur">
          ${messFare() ? '' : `<button data-d="1" class="${gDur === 1 ? 'on' : ''}" onclick="setCartDur(1)">${TH ? '1 วัน' : '1d'}</button>`}
          <button data-d="3" class="${gDur === 3 ? 'on' : ''}" onclick="setCartDur(3)">${TH ? '3 วัน' : '3d'}</button>
          <button data-d="5" class="${gDur === 5 ? 'on' : ''}" onclick="setCartDur(5)">${TH ? '5 วัน' : '5d'}</button>
        </div>
      </div>
      <div id="cartTotal"></div>
      <button class="ksubmit" id="cartBook" onclick="bookCartNow()">${TH ? 'จองทั้งหมด' : 'Book all'}</button>
    </div>`;
  $('#cartOverlay').classList.add('open'); document.body.style.overflow = 'hidden';
  revalidateCart();   // เช็กว่างตามวัน/ระยะเวลาปัจจุบันทันทีที่เปิด
}
function setCartDur(d) {
  gDur = d;
  gCart.forEach(it => { it.dur = d; });   // กล่องเดียว = ระยะเวลาเดียวกันทุกชุด
  saveCart();
  document.querySelectorAll('#cartDur button').forEach(b => b.classList.toggle('on', +b.dataset.d === d));
  revalidateCart();
}
// เช็กว่างทุกชุดตามวัน+ระยะเวลาในตะกร้าปัจจุบัน → โชว์สถานะรายชุด + ปิดปุ่มจองถ้ามีชุดไม่ว่าง
async function revalidateCart() {
  const TH = lang === 'th';
  const di = $('#cartDate'); const date = di && di.value;
  const book = $('#cartBook');
  if (!date) { if (book) book.disabled = false; return; }
  if (dateMode(date) !== 'ok') { di.value = ''; toast(TH ? `พัสดุส่งไม่ทันค่ะ เลือกได้ตั้งแต่ ${fmtDay(shipDates().parcel)}` : `Too soon for a parcel. Please pick ${fmtDay(shipDates().parcel)} or later`); return; }
  const to = addDays(date, gDur - 1);
  gCart.forEach(it => { it.date = date; });   // sync วันที่ที่เลือกล่าสุดเข้าทุกชุด
  saveCart();
  let anyBusy = false;
  await Promise.all(gCart.map(async it => {
    const row = document.querySelector(`#cartSheet .crow[data-id="${it.id}"] .cstat`);
    if (row) { row.className = 'cstat checking'; row.textContent = TH ? 'กำลังเช็ก…' : 'checking…'; }
    let free = true;
    try { free = await window.API.availableRange(it.id, date, to); } catch (e) { free = true; }
    if (row) {
      row.className = free ? 'cstat cfree' : 'cstat cbusy';
      row.textContent = free ? (TH ? `ว่าง ${fmtDate(date)}` : `free ${fmtDate(date)}`) : (TH ? `ไม่ว่าง ${fmtDate(date)}` : `unavailable ${fmtDate(date)}`);
    }
    if (!free) anyBusy = true;
  }));
  if (book) {
    book.disabled = anyBusy;
    book.textContent = anyBusy ? (TH ? 'มีชุดไม่ว่าง นำออกก่อนนะคะ' : 'Remove unavailable items') : (TH ? 'จองทั้งหมด' : 'Book all');
  }
  if (flowFix()) renderCartTotal(date, to, anyBusy);
}
// ยอดของตะกร้าก่อนกดจอง: ค่าเช่ากับมัดจำรวมทุกชุด ค่าส่งคิดครั้งเดียว (กล่องเดียว) · ถามราคาไม่ได้ = ไม่โชว์ ตะกร้าใช้ได้ตามเดิม
let _cartTotalSeq = 0;
async function renderCartTotal(date, to, anyBusy) {
  const box = $('#cartTotal'); if (!box) return;
  const seq = ++_cartTotalSeq, TH = lang === 'th', baht = n => '฿' + Number(n || 0).toLocaleString('en-US');
  if (anyBusy || !date || !_isLoggedIn() || !gCart.length) { box.innerHTML = ''; return; }
  let qs = [];
  try { qs = await Promise.all(gCart.map(it => quoteShip(it.code, date, to).catch(() => null))); } catch (e) { qs = []; }
  if (seq !== _cartTotalSeq || !$('#cartTotal')) return;   // ลูกค้าเปลี่ยนวันหรือจำนวนวันระหว่างรอ
  if (!qs.length || qs.some(q => !q || q.error || !(Number(q.rate) >= 0))) { box.innerHTML = ''; return; }
  const n = v => Math.round(Number(v) || 0);
  const rate = qs.reduce((s, q) => s + n(staffPrice(q.rate)), 0), dep = qs.reduce((s, q) => s + n(q.deposit), 0);
  const ship = Math.max(...qs.map(q => n(q.shipping)));
  const sp = shipSplit(ship, Math.max(...qs.map(q => n(q._rm))));
  const row = (k, v, hl) => `<div class="qrow${hl ? ' hl' : ''}"><span>${k}</span><b>${v}</b></div>`;
  box.innerHTML = `<div class="quotebox" style="margin:14px 0 4px">
    ${row(TH ? `ค่าเช่า ${gCart.length} ชุด` : `Rental, ${gCart.length} dresses`, baht(rate))}
    ${dep > 0 ? row((TH ? 'มัดจำ' : 'Deposit') + infoI(`${depPctLine(true)}มัดจำโอนคืนเข้าบัญชีธนาคารของคุณ${depWhen(true) || ' หลังได้รับชุดคืนและตรวจเรียบร้อย'}ค่ะ`, `${depPctLine(false)}We transfer the deposit back to your bank account${depWhen(false) || ' once the dresses are returned and checked'}`), baht(dep)) : ''}
    ${row(TH ? 'ค่าส่งขาไป' : 'Delivery', sp.base > 0 ? baht(sp.base) : (TH ? 'ฟรี' : 'Free'))}
    ${remoteRow(sp.extra)}
    ${row((TH ? 'รวมโอนโดยประมาณ' : 'Estimated total') + infoI('ยอดจริงขึ้นให้หลังกดจองค่ะ', 'The exact amount appears after you book'), baht(rate + dep + ship), true)}
    ${arriveLine(date)}
  </div>`;
}
function closeCart() { $('#cartOverlay').classList.remove('open'); document.body.style.overflow = ''; }
// กดชุดในตะกร้า → กลับไปดูรายละเอียดชุดเต็ม (ปิดตะกร้าก่อน แล้วเปิด detail)
function cartOpenDetail(id) { closeCart(); openDetail(id); }
async function bookCartNow() {
  if (!requireCustomer('cart')) return;
  const TH = lang === 'th';
  const date = $('#cartDate') && $('#cartDate').value;
  if (!date) { toast(TH ? 'เลือกวันที่ก่อนนะคะ' : 'Pick a date'); return; }
  // ต้องมีที่อยู่จัดส่งก่อนจอง
  if (!requireAddress()) { closeCart(); return; }
  if (dateMode(date) !== 'ok') { revalidateCart(); return; }
  // ด่าน KYC · เต็มเฉพาะถ้ามีชุดพรีเมียม/ดีไซเนอร์ในตะกร้า
  const cartPremium = gCart.some(it => isPremiumTier(it.tier || (GARMENTS.find(g => g.code === it.code) || {}).tier));
  if (!(await kycGate(cartPremium ? 'Premium' : ''))) return;
  if (!(await ensureContract())) return;
  const btn = $('#cartSheet .ksubmit'); if (btn) { btn.disabled = true; btn.textContent = TH ? 'กำลังจอง…' : 'Booking…'; }
  const codes = gCart.map(x => x.code);
  await shipPickSend();
  const rm = await shipRemote().catch(() => null);
  if (window.Trust) await Trust.intent(codes, date, durEnd(date));   // ตะกร้ายังไม่มีช่องติ๊ก = ล้างที่ติ๊กค้างไว้จากหน้าชุด
  const res = await window.API.bookCart(CUSTOMER, codes, date, durEnd(date), undefined, !!(rm && rm.on && rm.remote));
  const data = res && res.data;
  if (res && !res.error && data && !data.error) {
    const unavail = (data.unavailable || []), got = data.items || [], n = v => Math.round(Number(v) || 0);
    // เครดิตในกระเป๋าไม่หักกับตะกร้า (ฐานข้อมูลหักเฉพาะจองชุดเดียว) ยอดโอน = ยอดรวมของระบบ
    const q = { rate: n(data.rate_sum), deposit: n(data.deposit_sum), shipping: n(data.shipping), credit: 0, net: n(data.total) };
    const tr = window.Trust && data.order_group ? await Trust.result({ order: data.order_group }) : null;   // ยอดจริงหลังส่วนลดระดับ
    if (tr) { const dRate = n(tr.rate) - q.rate; q.rate = n(tr.rate); q.net = Math.max(0, q.net + dRate); }   // ค่าส่งตะกร้าอยู่ระดับออเดอร์ ปรับเฉพาะค่าเช่า
    const title = got.length === 1 ? got[0].name : (TH ? `${got.length} ชุด` : `${got.length} dresses`);
    gCart = []; saveCart();
    renderCartBtn(); closeCart();
    openPay({ codes: got.map(x => x.code), date, title, q, shipTo: shipTag() },
      unavail.length ? (TH ? `อีก ${unavail.length} ชุดไม่ว่างวันนั้น จึงไม่ได้จองค่ะ` : `${unavail.length} more unavailable that day, not booked`) : '');
  } else {
    if (btn) { btn.disabled = false; btn.textContent = TH ? 'จองทั้งหมด' : 'Book all'; }
    const why = flowFix() ? bookFailKind(res) : 'retry';
    if (why === 'login') { reLogin('cart'); return; }
    if (why === 'mess1') { setCartDur(3); toast(TH ? 'ตะกร้าเช่าตั้งแต่ 3 วันค่ะ' : 'Cart rentals start at 3 days'); return; }
    if (bookFailAccount(why)) { closeCart(); return; }
    if (why === 'busy') { toast(TH ? 'มีชุดที่เพิ่งถูกจองวันนั้นค่ะ ลองเลือกวันอื่นนะคะ' : 'A dress was just booked for that date. Please try another'); revalidateCart(); return; }
    toast(TH ? 'จองไม่สำเร็จ ลองใหม่นะคะ' : 'Booking failed');
  }
}

// ===== profile =====
const SEASONS = [
  ['spring', ['#FF7E5F','#FFD45E','#C5E17A']],
  ['summer', ['#A8C8E8','#C9B6E4','#F3C6D3']],
  ['autumn', ['#D6A02E','#B5531F','#7E7A33']],
  ['winter', ['#D5142B','#1E47A6','#111317']],
];
let pSeason ='winter';
let pStyles = new Set(), pOccasions = new Set();
function togglePref(kind, val, el) {
  const set = kind === 'style' ? pStyles : pOccasions;
  if (set.has(val)) set.delete(val); else set.add(val);
  el.classList.toggle('on');
}
// ===== เมนูรวมของลูกค้า (side drawer) · รวมทุกฟังก์ชันไว้ที่เดียว =====
let gHasLooks = false;   // มีลุคจากลูกค้าเผยแพร่แล้วหรือยัง
function openMenu() {
  const en = lang === 'en';
  const c = CUSTOMER || {};
  const dispName = c.name || c.display_name || '';
  const signedIn = !!(c.line_uid || c.display_name || c.picture_url);
  const avatar = c.picture_url
    ? `<img class="mavimg" src="${c.picture_url}" alt="" referrerpolicy="no-referrer">`
    : `<div class="mavimg mavx">${(dispName[0] || 'L').toUpperCase()}</div>`;
  const cartN = gCart.length;
  // ไอคอนเส้น (craft, ไม่มี emoji)
  const I = {
    orders: '<svg viewBox="0 0 24 24"><path d="M6 2h9l3 3v17H6z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 12.4a1 1 0 0 0 1 .8h8.2a1 1 0 0 0 1-.8L20 8H6"/><circle cx="9" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/></svg>',
    wallet: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 14h2"/></svg>',
    member: '<svg viewBox="0 0 24 24"><path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 21l-4.9 2.6.9-5.5-4-3.9 5.5-.8z"/></svg>',
    review: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/></svg>',
    foryou: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    stylist: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-5-7-11a7 7 0 0 1 14 0c0 6-7 11-7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
    wish: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.6-9-9a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2c-2 4.4-9 9-9 9z"/></svg>',
    findwish: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-3.5-3.5M11 8.5v5M8.5 11h5"/></svg>',
    family: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M2.5 19a6.5 6.5 0 0 1 13 0"/><path d="M16 5.3a3 3 0 0 1 0 5.9M21.5 19a6 6 0 0 0-4-5.6"/></svg>',
    verify: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M9.5 12l1.8 1.8L15 10"/></svg>',
    gift: '<svg viewBox="0 0 24 24"><path d="M4 11h16v9H4z"/><path d="M2 7h20v4H2zM12 7v13M12 7S10 3 7.5 4 9 7 12 7zM12 7s2-4 4.5-3S15 7 12 7z"/></svg>',
    impact: '<svg viewBox="0 0 24 24"><path d="M12 21c0-7 0-11 7-15-1 7-2 12-7 15z"/><path d="M12 21c0-6-1-9-6-12 1 6 2 10 6 12z"/></svg>',
    about: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/></svg>',
    terms: '<svg viewBox="0 0 24 24"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 13h5M10 17h5"/></svg>',
    privacy: '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
    help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.8M12 16.6v.4"/></svg>',
  };
  const item = (icon, label, act, sub) =>
    `<button class="mitem" onclick="closeMenu();${act}">${icon}<span>${label}</span>${sub ? `<span class="msublab">${sub}</span>` : ''}</button>`;

  // โชว์เฉพาะเรื่องที่เกี่ยวกับลูกค้าคนนี้ตอนนี้ · หัวข้อที่ไม่มีรายการหายไปเอง
  const sec = (title, items) => { const on = items.filter(Boolean); return on.length ? `<div class="msec"><div class="ml">${title}</div>${on.join('')}</div>` : ''; };
  const rented = !!(c._impact && c._impact.rentals);
  $('#menuDrawer').innerHTML = `
    <div class="mhead">
      <button class="mclose" onclick="closeMenu()" aria-label="ปิด">×</button>
      <div class="mav">
        ${avatar}
        <div>
          <div class="mname">${signedIn ? (dispName || (en ? 'Welcome' : 'ยินดีต้อนรับ')) : 'LLOOP'}</div>
          <div class="msub">${signedIn ? (en ? 'Signed in with LINE' : 'เข้าสู่ระบบด้วย LINE') : (en ? 'share the look, save the planet' : 'แชร์ลุคสวย ช่วยรักษ์โลก')}</div>
        </div>
      </div>
      <span class="medit" onclick="closeMenu();${signedIn ? 'openProfile()' : 'LiffAuth.signIn()'}">${signedIn ? (en ? 'Edit profile & size' : 'แก้ไขโปรไฟล์และไซส์') : (en ? 'Sign in with LINE' : 'เข้าสู่ระบบด้วย LINE')}</span>
    </div>

    ${sec(en ? 'My rentals' : 'การเช่าของฉัน', [
      item(I.orders, en ? 'My orders' : 'ออเดอร์ของฉัน', 'openOrders()'),
      cartN && item(I.cart, en ? 'Cart' : 'ตะกร้า', 'openCart()', String(cartN)),
      signedIn && gWish.size && item(I.wish, en ? 'Saved looks' : 'ชุดที่หมายตา', 'if(!fWishOnly)toggleWishOnly();scrollToEdit()', String(gWish.size)),
      signedIn && item(I.wallet, en ? 'Wallet & invite friends' : 'กระเป๋าและชวนเพื่อน', 'openWallet()', c.credit_balance ? '฿' + Math.round(c.credit_balance) : ''),
      signedIn && !c.kyc_verified && item(I.verify, en ? 'Verify identity' : 'ยืนยันตัวตน', "openKyc('')"),
      signedIn && window.Trust && Trust.on() && item(I.member, en ? 'My member level' : 'ระดับสมาชิกของฉัน', 'Trust.open()', Trust.tierName()),
    ])}
    ${sec(en ? 'Find a look' : 'หาชุด', [
      item(I.stylist, en ? 'What to wear? card game' : 'งานนี้ใส่อะไรดี', "location.href='quiz.html'"),
      item(I.findwish, en ? 'Wish for a piece, tell us' : 'อยากได้ชุดไหน บอกเราได้', "location.href='wish.html'"),
      signedIn && item(I.family, en ? 'Family & groups' : 'ครอบครัวและกลุ่ม', 'openFamily()'),
      item(I.foryou, en ? 'All brands' : 'แบรนด์ทั้งหมด', 'openBrandDir()'),
      signedIn && item(I.wish, en ? 'What you love' : 'สไตล์ที่คุณชอบ', 'openTaste()'),
      item(I.member, en ? 'Membership' : 'สมาชิกรายเดือน', 'openMembership()'),
      gHasLooks && item(I.foryou, en ? 'Community looks' : 'ลุคจากลูกค้าคนอื่น', "location.href='looks.html'"),
      signedIn && rented && item(I.gift, en ? 'Shoot & earn credit' : 'ถ่ายชุด ได้เครดิต', "location.href='creator.html'"),
    ])}
    ${sec('LLOOP', [
      item(I.help, en ? 'How to use' : 'วิธีใช้งาน', "location.href='help.html'"),
      rented && item(I.impact, en ? 'Your impact' : 'คุณช่วยโลกไปแล้วเท่าไหร่', 'openImpact()'),
      item(I.about, en ? 'About us' : 'เกี่ยวกับเรา', "location.href='about.html'"),
      item(I.terms, en ? 'Rental terms' : 'ข้อตกลงการเช่า', "location.href='rental-terms.html'"),
      signedIn && window.LLData && item(I.terms, en ? 'My agreement and data' : 'สัญญาและข้อมูลของฉัน', 'openMyData()'),
      item(I.privacy, en ? 'Privacy policy' : 'นโยบายความเป็นส่วนตัว', "location.href='privacy.html'"),
    ])}

    <div class="mfoot">
      <div class="mlang">
        <span>${en ? 'Language' : 'ภาษา'}</span>
        <button id="langTH" class="${lang === 'th' ? 'on' : ''}" onclick="setLang('th')">TH</button>
        <button id="langEN" class="${lang === 'en' ? 'on' : ''}" onclick="setLang('en')">EN</button>
      </div>
      <div class="mlang">
        <span>${en ? 'Show prices in' : 'แสดงราคาเป็น'}</span>
        ${[['THB','฿'],['USD','$'],['JPY','¥'],['CNY','元']].map(([k, s]) => `<button class="curbtn${cur === k ? ' on' : ''}" data-cur="${k}" onclick="setCur('${k}')">${s}</button>`).join('')}
      </div>
      <div class="mtag">Limitless Looks</div>
      <div class="mver">${en ? 'share the look, save the planet' : 'แชร์ลุคสวย ช่วยรักษ์โลก'}</div>
    </div>`;
  $('#menuOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeMenu() { $('#menuOverlay').classList.remove('open'); document.body.style.overflow = ''; }

function openProfile(onboard) {
  if (!requireCustomer('profile')) return;
  const c = CUSTOMER;
  pSeason = c.my_color_season ||'winter';
  const dispName = c.name || c.display_name ||'';
  const avatar = c.picture_url ?`<img class="pavatar" src="${c.picture_url}" alt="" referrerpolicy="no-referrer">`
    :`<div class="pavatar pavatar-x">${(dispName[0]||'L').toUpperCase()}</div>`;
  const head = onboard
    ?`<div class="onbhead">${avatar}<div><div class="onbhi">${lang==='th'?'ยินดีต้อนรับ':'Welcome'}${dispName?' '+dispName:''}</div><div class="onbsub">${!flowFix() ? (lang==='th'?'ใส่ชื่อ เบอร์ ที่อยู่จัดส่ง แค่นี้เริ่มเช่าได้เลยค่ะ':'Name, phone, and address — that’s all you need to start (sizes & style later)') : lang==='th'?'กรอกข้อมูลสั้น ๆ แล้วเริ่มเช่าได้เลยค่ะ':'A few details and you are ready to rent'}</div></div></div>`
    : (c.line_uid || c.display_name || c.picture_url
      ?`<div class="onbhead">${avatar}<div><div class="onbhi">${lang==='th'?'สวัสดีคุณ':'Hi'} ${dispName||''}</div><div class="onbsub">${lang==='th'?'เข้าสู่ระบบด้วย LINE แล้ว':'Signed in with LINE'}</div></div></div>`
      :'');
  const labels = window.I18N[lang].seasons;
  const seasons = SEASONS.map((s, i) =>`
    <div class="seasonbtn ${pSeason === s[0]?'active':''}" data-s="${s[0]}" onclick="pickSeason('${s[0]}')">
      <div class="sw">${s[1].map(h =>`<i style="background:${h}"></i>`).join('')}</div>
      <span>${labels[i]}</span>
    </div>`).join('');
  // ความชอบส่วนตัว · ลูกค้ากรอกเอง (ไม่ต้องพึ่ง personal color จากพาร์ทเนอร์)
  const pf = c.prefs || {};
  pStyles = new Set(pf.styles || []); pOccasions = new Set(pf.occasions || []);
  const STYLE_OPTS = lang==='th'
    ? [['minimal','มินิมอล'],['sweet','หวาน/วินเทจ'],['elegant','เรียบหรู'],['street','เท่/สตรีท'],['boho','โบฮีเมียน'],['glam','หรูหรา/ราตรี']]
    : [['minimal','Minimal'],['sweet','Sweet/Vintage'],['elegant','Elegant'],['street','Street'],['boho','Boho'],['glam','Glam']];
  const OCC_OPTS = lang==='th'
    ? [['work','ทำงาน'],['date','เดต'],['wedding','งานแต่ง'],['party','ปาร์ตี้'],['cafe','คาเฟ่/เที่ยว'],['formal','ทางการ']]
    : [['work','Work'],['date','Date'],['wedding','Wedding'],['party','Party'],['cafe','Cafe/Trip'],['formal','Formal']];
  const chip = (kind,k,l,set)=>`<button type="button" class="prefchip ${set.has(k)?'on':''}" onclick="togglePref('${kind}','${k}',this)">${l}</button>`;
  const styleChips = STYLE_OPTS.map(([k,l])=>chip('style',k,l,pStyles)).join('');
  const occChips = OCC_OPTS.map(([k,l])=>chip('occ',k,l,pOccasions)).join('');
  const sizeOpts = ['','XS','S','M','L','XL','Freesize'].map(s=>`<option ${c.size===s?'selected':''}>${s}</option>`).join('');
  $('#pSheet').innerHTML =`
    <div class="pform">
      <button class="close" style="position:static;float:right" onclick="closeProfile()">×</button>
      ${head}
      <h3 style="margin-bottom:16px">${onboard?(lang==='th'?'ข้อมูลเบื้องต้น':'Quick details'):t('pTitle')}${infoI(t('pHint'), t('pHint'))}</h3>
      ${onboard ? '' : `<details class="pdet pc">
        <summary><span>${c.my_color_season && c.style_profile ? (lang==='th'?'สไตล์ที่ใช่ของคุณ (วิเคราะห์แล้ว)':'Your style profile (analysed)') : (lang==='th'?'ยังไม่รู้โทนสีตัวเอง? ให้สไตลิสต์วิเคราะห์ Personal Color':'Not sure of your season? Book a Personal Color analysis')}</span><em>${lang==='th'?'ดูรายละเอียด':'Details'}</em></summary>
        <div class="pdetbody">${renderStyleCard(c)}</div>
      </details>`}
      ${onboard ? '' : `<div class="psec">${lang==='th'?'ตัวฉัน & ไซส์':'Me & my size'}</div>`}
      <div class="field"><label>${t('pName')}</label><input id="pName" autocomplete="name" value="${c.name || c.display_name ||''}"></div>
      ${onboard ? '' : `${renderMeasuredRef(c)}<div class="frow">
        <div class="field"><label>${t('pHeight')}</label><input id="pHeight" type="number" value="${c.height_cm ||''}"></div>
        <div class="field"><label>${t('pShoe')}</label><input id="pShoe" value="${c.shoe_size ||''}"></div>
      </div>
      <div class="frow">
        <div class="field"><label>${lang==='th'?'น้ำหนัก (กก.)':'Weight (kg)'}</label><input id="pWeight" type="number" value="${c.weight_kg ||''}"></div>
        <div class="field"><label>${lang==='th'?'ไซส์ที่ใส่ประจำ':'Usual size'}</label><select id="pSize">${sizeOpts}</select></div>
      </div>
      <div class="frow">
        <div class="field"><label>${t('pBustL')}</label><input id="pBust" type="number" value="${c.bust_in ||''}"></div>
        <div class="field"><label>${t('pWaistL')}</label><input id="pWaist" type="number" value="${c.waist_in ||''}"></div>
        <div class="field"><label>${t('pHipL')}</label><input id="pHip" type="number" value="${c.hip_in ||''}"></div>
      </div>
      ${window.LloopHair ? `<div id="pLook">${LloopHair.fields()}</div>` : ''}
      <details class="pdet" ${(pStyles.size||pOccasions.size||pf.fav_colors||c.my_color_season)?'':'open'}>
        <summary><span>${lang==='th'?'ความชอบ':'Preferences'}</span><em>${(pStyles.size+pOccasions.size) ? (lang==='th'?`เลือกไว้ ${pStyles.size+pOccasions.size} อย่าง`:`${pStyles.size+pOccasions.size} picked`) : (lang==='th'?'ยังไม่ได้เลือก':'Not set')}</em></summary>
        <div class="pdetbody">
      <div class="prefsec">
        <div class="preflabel">${lang==='th'?'สไตล์ที่ชอบ':'Styles you like'}</div>
        <div class="prefchips">${styleChips}</div>
      </div>
      <div class="prefsec">
        <div class="preflabel">${lang==='th'?'โอกาสที่มักไปงาน':'Occasions you dress for'}</div>
        <div class="prefchips">${occChips}</div>
      </div>
      <div class="frow">
        <div class="field"><label>${lang==='th'?'สีที่ชอบ':'Favourite colours'}</label><input id="pFav" value="${pf.fav_colors ||''}" placeholder="${lang==='th'?'เช่น ครีม เอิร์ธโทน':'e.g. cream, earth'}"></div>
        <div class="field"><label>${lang==='th'?'สีที่เลี่ยง':'Colours to avoid'}</label><input id="pAvoid" value="${pf.avoid_colors ||''}" placeholder="${lang==='th'?'เช่น ส้มสด':'e.g. neon'}"></div>
      </div>
      <div class="field"><label>${t('pColor')} <span class="optnote">${lang==='th'?'(ข้ามได้)':'(optional)'}</span></label><div class="seasons">${seasons}</div></div>
        </div>
      </details>`}
      ${onboard ? `<div class="psec">${lang==='th'?'ติดต่อ & จัดส่ง':'Contact & delivery'}</div>` : `<details class="pdet" ${(c.phone && c.address)?'':'open'}>
        <summary><span>${lang==='th'?'ติดต่อ & จัดส่ง':'Contact & delivery'}</span><em>${c.phone ? esc(c.phone) : (lang==='th'?'ยังไม่ได้กรอก':'Not set')}</em></summary>
        <div class="pdetbody">`}
      <div class="frow">
        <div class="field"><label>${lang === 'th' ? 'เบอร์โทร' : 'Phone'}</label><input id="pPhone" inputmode="tel" autocomplete="tel" value="${c.phone || ''}"></div>
        ${onboard ? '' : `<div class="field"><label>${!flowFix() ? (lang === 'th' ? 'วันเกิด (รับของขวัญเช่าฟรี)' : 'Birthday (free birthday rental)') : lang === 'th' ? 'วันเกิด' : 'Birthday'}</label><input id="pBirthday" type="date" value="${c.birthday || ''}"></div>`}
      </div>
      ${onboard ? '' : '<div id="pAddrBox">'}
      <div class="field"><label>${lang === 'th' ? 'ที่อยู่จัดส่ง' : 'Delivery address'}</label>
        <textarea id="pAddrDetail" rows="2" autocomplete="shipping street-address" inputmode="text" placeholder="${lang === 'th' ? 'บ้านเลขที่ / หมู่บ้านหรือคอนโด / ซอย / ถนน' : 'House no. / building / soi / road'}">${c.address || ''}</textarea>
      </div>
      <div class="frow">
        <div class="field"><label>${lang === 'th' ? 'รหัสไปรษณีย์' : 'Postal code'}</label><input id="pZip" inputmode="numeric" maxlength="5" autocomplete="postal-code" placeholder="${lang === 'th' ? 'เช่น 10310' : 'e.g. 10310'}" oninput="onZipInput()"></div>
        <div class="field"><label>${lang === 'th' ? 'ตำบล/แขวง' : 'Subdistrict'}</label><select id="pTambon" onchange="onTambonPick()"><option value="">${lang === 'th' ? '  ใส่รหัสก่อน  ' : 'enter code first'}</option></select></div>
      </div>
      <div class="frow">
        <div class="field"><label>${lang === 'th' ? 'อำเภอ/เขต' : 'District'}</label><input id="pAmphoe" readonly placeholder="${lang === 'th' ? 'เติมอัตโนมัติ' : 'auto'}"></div>
        <div class="field"><label>${lang === 'th' ? 'จังหวัด' : 'Province'}</label><input id="pProvince" readonly placeholder="${lang === 'th' ? 'เติมอัตโนมัติ' : 'auto'}"></div>
      </div>
      ${onboard ? '' : '</div>'}
      <div class="field"><label for="pSocial" data-irow>${lang === 'th' ? 'Instagram หรือ Facebook' : 'Instagram or Facebook'}${flowFix() ? infoI('ใช้เป็นช่องทางติดต่อเรื่องการเช่า ตามข้อตกลงการเช่าของ LLOOP ค่ะ', 'Our rental agreement uses this as a contact channel for your rentals') : ''}</label>
        <input id="pSocial" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="200" oninput="var m=document.getElementById('pSocialMsg');if(m)m.textContent=''" placeholder="${lang === 'th' ? 'ชื่อบัญชีหรือลิงก์' : 'Account name or link'}" value="${esc(c.social_url || '')}">
        <label style="display:flex;align-items:flex-start;gap:8px;font-size:13px;line-height:1.6;margin-top:8px"><input type="checkbox" id="pSocialOk" style="width:18px;height:18px;flex:none;margin-top:2px" ${socialOkFor(c.social_url) ? 'checked' : ''}><span>${lang === 'th' ? 'ให้ LLOOP ทักส่วนตัวเรื่องการเช่าและยอดค้างได้ เราไม่โพสต์และไม่บอกคนอื่น' : 'LLOOP may message me privately about rentals and unpaid amounts. Never posted or shared.'}</span></label>
        <div class="subhint pmsg" id="pSocialMsg" role="status"></div>
      </div>
      ${onboard ? '' : `<div class="field"><label>${t('pNotes')}</label><input id="pNotes" value="${c.notes ||''}"></div>
        </div>
      </details>
      <div id="pRefundBox"></div>
      `}
      <div class="subhint pmsg" id="pSaveMsg" role="status" style="text-align:center"></div>
      <button class="savebtn" id="pSaveBtn" onclick="saveProfile()">${onboard ? (lang==='th'?'บันทึก & ไปต่อ':'Save & continue') : t('pSave')}</button>
    </div>`;
  $('#pOverlay').classList.add('open');
  document.body.style.overflow ='hidden';
  setTimeout(() => animateCounts($('#pSheet')), 80);  // ตัวเลขนับขึ้นในการ์ดอิมแพกต์
  if (!onboard) { profileExtras(); loadExtras(true).then(profileExtras); }   // บัญชีรับเงินคืน และรายการที่อยู่ (เมื่อระบบเปิดแล้ว)
  loadPcBookZone();    // จ่ายแล้ว → ให้เลือกสไตลิสต์/จองเวลา หรือโชว์นัด (async inject)
}
// ยอดเครดิตชวนเพื่อน และเครดิตรีวิวพร้อมรูป มาจากระบบ (ค่าเริ่มต้น 50 และ 15 เมื่อยังโหลดไม่ได้)
function refCreditTxt() { return '฿' + Math.round(window.Flow && Flow.info ? Flow.info().referral_credit : 50); }
function photoCreditTxt() { return '฿' + Math.round(window.Flow && Flow.info && flowFix() ? Flow.info().photo_review_credit : 15); }
// การ์ดชวนเพื่อน · รับเครดิตทั้งคู่
function renderReferralCard() {
  return`<div class="refcard">
    <div class="refkick">${!flowFix() ? (lang ==='th'?'ชวนเพื่อน รับเครดิตทั้งคู่':'invite a friend, credit for you both') : (lang ==='th'?`ชวนเพื่อน รับเครดิต ${refCreditTxt()} ทั้งคู่`:`invite a friend, ${refCreditTxt()} credit for you both`) + infoI('เครดิตเข้าหลังเพื่อนเช่าครั้งแรกค่ะ', 'The credit arrives after your friend rents for the first time')}</div>
    <div class="refcode-wrap">
      <div class="reflbl">${lang ==='th'?'โค้ดชวนเพื่อนของคุณ':'your invite code'}</div>
      <div class="refcode" id="refCode">${CUSTOMER.id?'…':(lang ==='th'?'เข้าผ่าน LINE เพื่อรับโค้ด':'sign in via LINE')}</div>
      ${CUSTOMER.id?`<button class="refshare" onclick="shareQuizInvite()">${lang ==='th'?'ส่งการ์ดเกม “งานนี้ใส่อะไรดี” ให้เพื่อน':'Send the “what to wear” card game'}</button>`:''}
    </div>
    <div class="reffield">
      <div class="reflbl">${lang ==='th'?'ใส่โค้ดเพื่อนที่ชวนคุณ':'enter a friend code'}</div>
      <div class="refrow">
        <input id="refInput" placeholder="${lang ==='th'?'เช่น LOOP-AB12':'e.g. LOOP-AB12'}" autocomplete="off">
        <button onclick="applyReferralCode()">${lang ==='th'?'ใช้โค้ด':'apply'}</button>
      </div>
    </div>
  </div>`;
}
// แชร์การ์ดเกมพร้อมโค้ดของเรา → เพื่อนเล่นแล้วเช่า เครดิต ฿50 เข้ากระเป๋า LLOOP ทั้งคู่
async function shareQuizInvite() {
  let code = CUSTOMER.referral_code;
  if (!code) { try { code = await window.API.ensureReferralCode(CUSTOMER); CUSTOMER.referral_code = code; } catch (e) { /**/ } }
  const base = location.origin + location.pathname.replace(/[^/]*$/, '') + 'quiz.html';
  const url = base + (code ? '?ref=' + encodeURIComponent(code) : '');
  const text = lang === 'th'
    ? (flowFix() ? 'งานนี้ใส่อะไรดี? ลองการ์ดสไตลิสต์ LLOOP เช่าครั้งแรกผ่านลิงก์นี้ ได้เครดิตทั้งคู่ค่ะ' : 'งานนี้ใส่อะไรดี? ลองการ์ดสไตลิสต์ LLOOP เช่าผ่านลิงก์นี้ได้เครดิตทั้งคู่ค่ะ')
    : 'What to wear? Try the LLOOP stylist card game. After your first rental via this link we both get credit';
  try {
    if (navigator.share) { await navigator.share({ title: lang==='th'?'งานนี้ใส่อะไรดี':'What to wear', text, url }); return; }
  } catch (e) { return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast(lang==='th'?'คัดลอกลิงก์ชวนเพื่อนแล้ว':'Invite link copied'); }
  catch (e) { toast(url); }
}
async function loadReferralCode() {
  const el = $('#refCode'); if (!el) return;
  if (!CUSTOMER.id) { el.textContent = lang ==='th'?'เข้าผ่าน LINE เพื่อรับโค้ด':'sign in via LINE'; return; }
  let code = null;
  try { code = await window.API.ensureReferralCode(CUSTOMER); } catch (e) { /**/ }
  if (code) { CUSTOMER.referral_code = code; el.textContent = code; }
  else el.textContent = '…';
}
// ใช้โค้ดที่ติดมากับลิงก์ (?ref=) อัตโนมัติเมื่อ login แล้ว · เงียบ ๆ ถ้าใช้ไปแล้ว/เป็นโค้ดตัวเอง
async function applyPendingReferral() {
  let code = null;
  try { code = localStorage.getItem('lloop_ref'); } catch (_e) {}
  if (!code || !CUSTOMER.id) return;
  let res = 'not_found';
  try { res = await window.API.applyReferral(CUSTOMER, code); } catch (e) { return; }
  if (res === 'ok') toast(!flowFix() ? (lang === 'th' ? 'บันทึกโค้ดเพื่อนแล้ว · รับเครดิต ฿50 ทั้งคู่เมื่อเช่าครั้งแรก' : 'Friend code saved ฿50 credit for both on your first rental')
    : lang === 'th' ? `บันทึกโค้ดเพื่อนแล้วค่ะ ทั้งคู่ได้เครดิต ${refCreditTxt()} หลังคุณเช่าครั้งแรกนะคะ` : `Friend code saved. You both get ${refCreditTxt()} credit after your first rental`);
  if (res !== 'not_found' && res !== 'error') { try { localStorage.removeItem('lloop_ref'); } catch (_e) {} }
}
async function applyReferralCode() {
  if (!CUSTOMER.id) { toast(lang ==='th'?'เข้าผ่าน LINE เพื่อใช้โค้ด':'Sign in via LINE to apply a code'); return; }
  const inp = $('#refInput'); const code = (inp && inp.value || '').trim();
  if (!code) { toast(lang ==='th'?'ใส่โค้ดเพื่อนก่อนนะคะ':'Enter a code first'); return; }
  let res = 'not_found';
  try { res = await window.API.applyReferral(CUSTOMER, code); } catch (e) { console.warn(e); }
  const msg = {
    ok: !flowFix() ? (lang ==='th'?'ใช้โค้ดสำเร็จ ได้รับเครดิตทั้งคู่แล้ว':'Code applied — credit added for you both')
      : lang === 'th' ? `บันทึกโค้ดเพื่อนแล้วค่ะ ทั้งคู่ได้เครดิต ${refCreditTxt()} หลังคุณเช่าครั้งแรกนะคะ` : `Friend code saved. You both get ${refCreditTxt()} credit after your first rental`,
    self: lang ==='th'?'ใช้โค้ดตัวเองไม่ได้นะคะ':'You cannot use your own code',
    used: lang ==='th'?'คุณใช้โค้ดชวนเพื่อนไปแล้ว':'You have already used a referral code',
    not_found: lang ==='th'?'ไม่พบโค้ดนี้ ลองตรวจอีกครั้ง':'Code not found. Please check again',
    error: lang === 'th' ? 'ยังใช้โค้ดไม่สำเร็จค่ะ กดใช้โค้ดอีกครั้งได้เลยนะคะ' : 'That did not go through. Please tap apply again',
  };
  toast(msg[res] || msg.not_found);
  if (res === 'ok' && inp) inp.value = '';
}
// สรุปสไตล์ (จากพาร์ทเนอร์) + รหัสนัดสไตลิสต์ + ชั้น CRM · โชว์ลูกค้าแบบ curated
function catName(k) {
  const th = { dress:'เดรส', set:'เซ็ต', top:'เสื้อ', skirt:'กระโปรง', pants:'กางเกง', jumpsuit:'จัมป์สูท', outerwear:'เสื้อคลุม'};
  const en = { dress:'Dress', set:'Set', top:'Top', skirt:'Skirt', pants:'Pants', jumpsuit:'Jumpsuit', outerwear:'Outerwear'};
  return (lang ==='th'? th : en)[k] || k;
}
// The Loop · กระเป๋า LLOOP (เงินใช้จ่ายเดียว) + ความคืบหน้าชั้น (ภาษาไทย ลดศัพท์)
function renderTheLoop(c) {
  const th = lang === 'th';
  const bal = Math.round(c.credit_balance || 0);
  const r = c.rentals_count || 0;
  const steps = [['silver', 3, th?'ชั้นเงิน':'Silver'], ['gold', 8, th?'ชั้นทอง':'Gold'], ['platinum', 20, th?'ชั้นแพลทินัม':'Platinum']];
  const nx = steps.find(s => s[1] > r);
  const prog = nx ? Math.min(100, Math.round(r / nx[1] * 100)) : 100;
  const tierTH = { new:(th?'ชั้นเริ่มต้น':'Starter'), silver:(th?'ชั้นเงิน':'Silver'), gold:(th?'ชั้นทอง':'Gold'), platinum:(th?'ชั้นแพลทินัม':'Platinum') }[c.crm_tier || 'new'] || (th?'ชั้นเริ่มต้น':'Starter');
  const progLine = nx
    ? (th ? `เช่าอีก ${nx[1]-r} ครั้ง ขึ้น${nx[2]}` : `${nx[1]-r} more rentals to ${nx[2]}`)
    : (th ? 'คุณอยู่ชั้นสูงสุดแล้ว' : 'Top tier reached');
  // สิทธิ์ตามชั้น (crm_tier) ยังไม่ได้ผูกกับการคิดเงินจริงในระบบ (shipping_for / deposit_for ไม่ดูชั้น)
  // จึงโชว์เฉพาะขั้นบันไดของชั้นเสมอ ไม่โชว์สิทธิ์ที่ยังไม่ได้ให้ · สิทธิ์จริงตามระดับอยู่ในเมนู ระดับสมาชิกของฉัน (trust-tier.js)
  const reward = '';
  return `<div class="club">
    <div class="clubrow"><span class="clubkick">THE LOOP</span><span class="clubtier">${tierTH}</span></div>
    <div class="wallet">
      <div class="wlabel">${th?'กระเป๋า LLOOP':'LLOOP wallet'}</div>
      <div class="wbal">฿${bal.toLocaleString()}</div>
      <div class="whint">${th?'พร้อมใช้ลดค่าเช่า':'Ready to use on rentals'}</div>
    </div>
    <div class="clubprog">
      <div class="cptop"><span>${progLine}</span><span class="cpsm">${r}/${nx?nx[1]:r}</span></div>
      <div class="cpbar"><i style="width:${prog}%"></i></div>
      ${reward?`<div class="creward">${reward}</div>`:''}
    </div>
    ${(c._streak >= 2) ? `<div class="streakrow"><span class="streakdot">●</span>${th?`กลับมาต่อเนื่อง ${c._streak} สัปดาห์`:`${c._streak}-week loop streak`}</div>` : ''}
  </div>`;
}
// ชุดจริงจากคลังที่แมตช์โปรไฟล์มากสุด (เรียงด้วย personalScore · สูตร ไม่ใช่ AI)
function topMatches(n) {
  if (!Array.isArray(GARMENTS) || !GARMENTS.length) return [];
  return [...GARMENTS].sort((a, b) => personalScore(b) - personalScore(a)).slice(0, n);
}
function gThumb(g, extra) {   // extra = true → ซ่อนบนจอใหญ่ (โชว์เฉพาะแถวเลื่อนบนมือถือ)
  const ph = gPhoto(g);
  const img = ph ? `<img src="${ph}" loading="lazy" alt="">`
    : `<span style="display:block;width:100%;height:100%;background:${g.bg || '#E7D9C3'}"></span>`;
  return `<div class="gthumb${extra === true ? ' mo' : ''}" onclick="openDetail('${esc(g.id)}')"><div class="gth-img">${img}</div>`
    + `<div class="gth-nm">${esc(g.name || '')}</div><div class="gth-pr">${priceText(g)}</div></div>`;
}
// จองคิว Personal Color · จ่ายในแอป (สร้าง topup 4,900 → เปิดหน้าจ่าย PromptPay + แนบสลิป)
//   ยืนยันแล้ว confirm_payment ออกเครดิตเต็มจำนวน อายุ 90 วัน เข้ากระเป๋า LLOOP อัตโนมัติ
async function bookPersonalColor() {
  if (!requireCustomer('profile')) return;
  const th = lang === 'th';
  toast(th ? 'กำลังเปิดรายการ…' : 'Opening…');
  const r = await window.API.startPersonalColor();
  if (!r || !r.ok) { toast((r && r.error) || (th ? 'เริ่มรายการไม่สำเร็จ' : 'Could not start')); return; }
  let pay = null; try { pay = await window.API.payInfo(); } catch (e) {}
  openPcPaySheet(r.amount || 4900, r.payment_id, pay);
}
function openPcPaySheet(amount, paymentId, pay) {
  const th = lang === 'th';
  const amt = Number(amount).toLocaleString();
  const ref = String(paymentId || '').replace(/-/g, '').slice(0, 8).toUpperCase();
  const ppId = pay && pay.pay_promptpay_id;
  const acct = pay && pay.pay_account_no;
  const bank = pay && (pay.pay_bank || pay.pay_account_name || '');
  const oa = window.API.lineChat(th ? 'ส่งสลิป Personal Color ค่ะ' : 'Personal Color slip');
  const channel = ppId ? `<div class="pcqr" id="pcqr"></div><div class="pcline">PromptPay <b>${esc(ppId)}</b></div>`
    : acct ? `<div class="pcline">${th?'โอนเข้าบัญชี':'Transfer to'} <b>${esc(acct)}</b>${bank?` · ${esc(bank)}`:''}</div>`
    : `<div class="pcline">${th?'ทักแชต LLOOP เพื่อรับเลขพร้อมเพย์/บัญชี':'Message LLOOP for transfer details'}</div>`;
  const wrap = document.createElement('div'); wrap.id = 'pcpay'; wrap.className = 'pcpay';
  wrap.innerHTML = `<div class="pcsheet">
    <button class="pcx" onclick="closePcPay()" aria-label="close">×</button>
    <div class="pchead">${th?'จองคิว Personal Color':'Book Personal Color'}</div>
    <div class="pcamt">฿${amt}</div>
    <div class="pcback">${th?`ได้เครดิต ฿${amt} ไว้เช่าชุด อายุ 90 วัน`:`You get ฿${amt} rental credit, valid 90 days`}</div>
    ${channel}
    <div class="pcstep">${th?'โอนแล้วแนบสลิปในแชต LLOOP ค่ะ':'Transfer, then send the slip in the LLOOP chat'}${infoI('เครดิตเข้าหลังทีมยืนยันสลิปค่ะ\nจากนั้นทีมทักนัดวันทำ Personal Color', 'Credit is added after we confirm the slip\nThen our team messages you to schedule the session')}</div>
    <div class="pcref">${th?'อ้างอิง':'Ref'} #${ref}</div>
    <a class="pcoa" href="${oa}" target="_blank" rel="noopener">${th?'เปิดแชต LLOOP เพื่อแนบสลิป':'Open LLOOP chat to send slip'}</a>
  </div>`;
  document.body.appendChild(wrap);
  if (ppId && window.promptpayBrandedQR) {
    try { window.promptpayBrandedQR(document.getElementById('pcqr'), ppId, amount, pay.pay_promptpay_type); } catch (e) {}
  }
}
function closePcPay() { const el = document.getElementById('pcpay'); if (el) el.remove(); }
// ค่าวัดตัวที่สไตลิสต์วัดมาให้ — โชว์เป็น "อ้างอิง" ถาวร (ลูกค้าแก้ค่าจริงด้านล่างได้ แต่ ref นี้ค้างไว้ + วันที่วัด)
function renderMeasuredRef(c) {
  const mr = (c.style_profile || {}).measured_ref;
  if (!mr) return '';
  const th = lang === 'th';
  const rows = [
    [th ? 'รอบอก' : 'Bust', mr.bust_in, '"'],
    [th ? 'รอบเอว' : 'Waist', mr.waist_in, '"'],
    [th ? 'สะโพก' : 'Hip', mr.hip_in, '"'],
    [th ? 'ส่วนสูง' : 'Height', mr.height_cm, ' cm'],
    [th ? 'ไซส์เดรส' : 'Dress size', mr.dress_size, ''],
    [th ? 'เบอร์รองเท้า' : 'Shoe', mr.shoe_size, ''],
  ].filter(r => r[1] != null && r[1] !== '');
  if (!rows.length) return '';
  const cells = rows.map(([l, v, u]) =>
    `<div class="mrcell"><span class="mrlbl">${l}</span><b>${v}${u}</b></div>`).join('');
  const when = mr.at ? `${th ? 'วัดล่าสุด' : 'Measured'} ${mr.at}${mr.by ? ' · ' + mr.by : ''}` : '';
  return `<div class="measref">
    <div class="mrhead">
      <span>${th ? 'ค่าที่สไตลิสต์วัดให้ (อ้างอิง)' : 'Measured by your stylist (reference)'}</span>
      ${when ? `<span class="mrwhen">${when}</span>` : ''}
    </div>
    <div class="mrgrid">${cells}</div>
  </div>`;
}

function renderStyleCard(c) {
  const sp = c.style_profile || {};
  const tier = c.crm_tier ||'new';
  const tierLabel = lang==='th'
    ? ({ new:'ชั้นเริ่มต้น', silver:'ชั้นเงิน', gold:'ชั้นทอง', platinum:'ชั้นแพลทินัม' }[tier] || 'ชั้นเริ่มต้น')
    : ({ new:'Starter', silver:'Silver', gold:'Gold', platinum:'Platinum' }[tier] || tier);
  let inner;
  if (sp.headline || (sp.palette && sp.palette.length)) {
    const pal = (sp.palette || []).map(h =>`<i style="background:${h}"></i>`).join('');
    const rec = (sp.recommend || []).map(catName).join(' · ');
    const stype = sp.season_type ? `<div class="styletype">${lang ==='th'?'โทนสีของคุณ':'Your season'}: <b style="color:#A75F3A">${sp.season_type}</b></div>` : '';
    const g = sp.guide || {};
    const th = lang === 'th';
    const arr = a => Array.isArray(a) && a.length ? a.join(' · ') : '';
    const ln = (label, val) => val ? `<div class="stylerec"><b>${label}:</b> ${val}</div>` : '';
    const avoidPal = (g.avoid_colors || []).map(h => `<i style="background:${h}"></i>`).join('');
    const guideHtml = [
      ln(th?'นิวทรัลที่ใช่':'Neutrals', g.neutrals),
      ln(th?'โลหะ/เครื่องประดับ':'Metals', arr(g.metals)),
      g.soul_color ? ln(th?'Soul color':'Soul color', g.soul_color) : '',
      avoidPal ? `<div class="stylerec"><b>${th?'สีที่ควรเลี่ยง':'Avoid'}:</b></div><div class="stylepal">${avoidPal}</div>` : '',
      ln(th?'ทรงที่ใช่':'Silhouettes', arr(g.silhouettes)),
      ln(th?'คอเสื้อ':'Necklines', arr(g.necklines)),
      ln(th?'ทรงแขน':'Sleeves', g.sleeves),
      ln(th?'ความยาวที่เหมาะ':'Hemline', g.hemline),
      ln(th?'รองเท้า':'Footwear', g.footwear),
      ln(th?'เนื้อผ้า/ลาย':'Fabrics', g.fabrics),
      ln(th?'ทรงผมที่แนะนำ':'Hair', arr(g.hairstyles)),
      ln(th?'แว่นที่เข้า':'Eyewear', g.eyewear),
      ln(th?'ควรเลี่ยง':'Avoid wearing', g.avoid_clothing),
      ln(th?'ไอเท็มควรมี':'Must-have', arr(g.must_have)),
      ln(th?'โอกาสใช้งาน':'Occasions', g.occasions),
      g.dos_donts ? `<div class="stylerec" style="white-space:pre-line"><b>${th?'ข้อแนะนำ':'Tips'}:</b> ${g.dos_donts}</div>` : ''
    ].filter(Boolean).join('');
    // แถบชุดจริงจากคลังที่แมตช์ (กดเช่าได้) — รูปหลัก
    const picks = topMatches(6);
    const matchHtml = picks.length ? `<div class="styleshop">
        <div class="ssh">${th?'ชุดที่ใช่กับคุณ เช่าได้เลย':'Made for you · rent now'}</div>
        <div class="gstrip">${picks.map(gThumb).join('')}</div>
        <div class="stylerec" style="margin-top:7px"><a onclick="toggleForYou()" style="color:#A75F3A;font-weight:600;cursor:pointer">${th?'ดูชุดที่แมตช์ทั้งหมด →':'See all matches →'}</a></div>
      </div>` : '';
    // แถบ "ลุคของคุณ" จากรูปที่พาร์ทเนอร์อัป (ถ้ามี) — รูปเสริม
    const looks = Array.isArray(sp.looks) ? sp.looks.filter(Boolean) : [];
    const looksHtml = looks.length ? `<div class="styleshop">
        <div class="ssh">${th?'ลุคของคุณ':'Your looks'} <span style="font-weight:400;color:#9a917d;font-size:11px">${th?'จากสตูดิโอ':'from the studio'}</span></div>
        <div class="lookstrip">${looks.map(u=>`<img src="${u}" loading="lazy" onclick="this.classList.toggle('zoom')" alt="">`).join('')}</div>
      </div>` : '';
    inner =`<div class="stylehead">${sp.headline || (lang ==='th'?'สรุปสไตล์ของคุณ':'Your style')}</div>
      ${stype}
      ${pal?`<div class="stylepal">${pal}</div>`:''}
      ${rec?`<div class="stylerec">${lang ==='th'?'ชุดที่แนะนำ':'For you'}: ${rec}</div>`:''}
      ${matchHtml}
      ${looksHtml}
      ${guideHtml?`<div class="styleguide" style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(0,0,0,.08)">${guideHtml}</div>`:''}`;
  } else {
    const th = lang === 'th';
    const perks = th
      ? ['โทนสีที่ใช่ของคุณ', 'พาเลตเสื้อผ้า 5 สี', 'ทรง/คอเสื้อ/ความยาวที่เหมาะ', 'ชุดเช่าที่แมตช์คุณโดยเฉพาะ']
      : ['Your season tone', '5-colour wardrobe palette', 'Best silhouettes & necklines', 'Rental picks made for you'];
    const lockGrid = perks.map(p=>`<span class="lockpill">${p}</span>`).join('');
    const detail = th ? [
      ['วันนัด','สไตลิสต์อ่านสีผิว โครงหน้า รูปร่าง'],
      ['สิ่งที่ได้','โทนสี + พาเลต 5 สี + ทรงที่ใช่ เก็บในแอป'],
      ['ชุดที่แมตช์','คัดชุดในคลังที่เข้ากับคุณ เช่าได้เลย'],
      ['เครดิตคืนเต็ม','฿4,900 กลับมาเป็นเครดิต (90 วัน)'],
    ] : [
      ['On the day','Stylist reads your colour, face & body'],
      ['You get','Tone + 5-colour palette + best shapes, saved'],
      ['Matched picks','Closet pieces that fit you, ready to rent'],
      ['Credit back','฿4,900 returns as credit (90 days)'],
    ];
    const detailRows = detail.map(([k,v])=>`<div class="pcd-row"><b>${k}</b><span>${v}</span></div>`).join('');
    inner =`<div class="stylehead">${th?'ปลดล็อกสไตล์ที่ใช่ของคุณ':'Unlock your signature style'}</div>
      <div class="stylerec">${th?'สไตลิสต์วิเคราะห์ Personal Color + รูปหน้า + หุ่น พร้อมชุดที่แมตช์คุณ':'A stylist Personal Color + face + body analysis, then a summary and rental picks made for you'}</div>
      <div class="lockgrid">${lockGrid}</div>
      <details class="pcdetail"><summary>${th?'ดูว่าได้อะไรบ้าง':'See exactly what you get'}</summary><div class="pcd-body">${detailRows}</div></details>
      <div id="pcPayFlow">
        <button class="bookbtn" onclick="bookPersonalColor()">${th?'จองคิว Personal Color · ฿4,900':'Book Personal Color · ฿4,900'}<span class="bsub">${th?'ได้เครดิต ฿4,900 คืนเต็มไว้เช่าชุด':'฿4,900 back as rental credit'}</span></button>
      </div>
      <div id="pcBookZone"></div>
      <div class="claimbox" style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(0,0,0,.08)">
        <div class="stylerec" style="margin-bottom:6px">${th?'มีรหัสจากสตูดิโอ กรอกได้เลยค่ะ':'Have a studio code? Enter it here'}</div>
        <div style="display:flex;gap:8px">
          <input id="claimCodeInput" placeholder="${th?'รหัสจากสตูดิโอ':'Studio code'}" autocomplete="off" style="flex:1;text-transform:uppercase;padding:9px 11px;border:1.5px solid rgba(0,0,0,.15);border-radius:8px;font-size:15px;letter-spacing:1px">
          <button onclick="claimCode()" style="border:none;border-radius:8px;padding:9px 16px;font-weight:600;background:#1A1A1A;color:#fff;cursor:pointer">${th?'ดึงผล':'Claim'}</button>
        </div>
      </div>`;
  }
  return`<div class="stylecard">
    <div class="tierbadge"> ${tierLabel}</div>
    ${inner}
    ${c.link_code?`<div class="linkcode">${lang ==='th'?'รหัสของฉัน':'My code'} <b>${c.link_code}</b>${infoI('ใช้นัดสไตลิสต์ และให้เพื่อนชวนเข้ากลุ่มค่ะ', 'Use it for stylist bookings and group invites')}</div>`:''}
  </div>`;
}
// ลูกค้ากรอกรหัสผลวิเคราะห์ (จากสตูดิโอ/พาร์ทเนอร์) → ผูก/รวมผลเข้าบัญชี LINE ตัวเอง แล้วรีเฟรช
async function claimCode() {
  const el = document.getElementById('claimCodeInput');
  const code = el ? el.value : '';
  if (!code.trim()) { toast(lang === 'th' ? 'ใส่รหัสก่อนค่ะ' : 'Enter a code'); return; }
  toast(lang === 'th' ? 'กำลังดึงผล…' : 'Claiming…');
  const r = await window.API.claimStyleCode(code);
  if (!r || !r.ok) { toast((r && r.error) || (lang === 'th' ? 'ไม่สำเร็จ' : 'Failed')); return; }
  toast(lang === 'th' ? 'ดึงผลสำเร็จ กำลังรีเฟรช' : 'Done · refreshing');
  setTimeout(() => location.reload(), 900);
}

// ===== จองเวลากับสไตลิสต์ (หลังจ่าย ฿4,900) =====
// เติมโซนในการ์ดโปรไฟล์: จ่ายแล้ว+ยังไม่จอง → ปุ่มเลือกสไตลิสต์ · มีนัด → การ์ดนัด
let _stPicked = null, _stSlot = null;
async function loadPcBookZone() {
  const zone = document.getElementById('pcBookZone');
  if (!zone) return;
  let st; try { st = await window.API.pcStatus(); } catch (e) { return; }
  if (!st || (!st.paid && !st.appointment)) return;  // ยังไม่จ่าย → คงปุ่มจ่ายเดิมไว้
  const flow = document.getElementById('pcPayFlow'); if (flow) flow.style.display = 'none';
  const th = lang === 'th';
  if (st.appointment) {
    const a = st.appointment;
    const when = new Date(a.starts_at).toLocaleString(th ? 'th-TH' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    zone.innerHTML = `<div class="apptcard">
      <div class="ah">${th ? 'นัด Personal Color ของคุณ' : 'Your Personal Color session'}</div>
      <div class="aw">${esc(a.partner || 'สไตลิสต์')}${a.studio ? ` · ${esc(a.studio)}` : ''}</div>
      <div class="ap">${when}${a.area ? ` · ${esc(a.area)}` : ''}</div>
      <button class="acancel" onclick="cancelMyAppointment('${a.id}')">${th ? 'ยกเลิก/เปลี่ยนเวลา' : 'Cancel / reschedule'}</button>
    </div>`;
  } else {
    zone.innerHTML = `<button class="pcbookcta" onclick="openStylistPicker()">${th ? 'เลือกสไตลิสต์ & จองเวลา' : 'Choose a stylist & book'}<span class="bsub">${th ? 'จ่ายแล้ว เลือกวันเวลาที่สะดวกได้เลย' : "You've paid · pick a time that suits you"}</span></button>`;
  }
}
async function openStylistPicker() {
  const th = lang === 'th';
  _stPicked = null; _stSlot = null;
  const wrap = document.createElement('div'); wrap.id = 'stpick'; wrap.className = 'pcpay';
  wrap.innerHTML = `<div class="pcsheet lft"><button class="pcx" onclick="closeStylistPicker()" aria-label="close">×</button>
    <div class="pchead">${th ? 'เลือกสไตลิสต์' : 'Choose a stylist'}</div>
    <div id="stbody"><div class="oloading">${th ? 'กำลังโหลด…' : 'Loading…'}</div></div></div>`;
  document.body.appendChild(wrap);
  let list; try { list = await window.API.stylistDirectory(); } catch (e) { list = []; }
  const body = document.getElementById('stbody'); if (!body) return;
  if (!list.length) {
    body.innerHTML = `<div class="oloading">${th ? 'ยังไม่มีสไตลิสต์เปิดรับช่วงนี้ ทักแชต LLOOP เพื่อนัดได้ค่ะ' : 'No stylist open right now · message LLOOP to book.'}</div>`;
    return;
  }
  body.innerHTML = `<div class="stlist">${list.map(stylistCardHtml).join('')}</div>`;
}
function stylistCardHtml(s) {
  const th = lang === 'th';
  const av = s.photo_url ? `style="background-image:url('${s.photo_url}')"` : '';
  const chips = (s.specialties || []).slice(0, 3).map(x => `<span>${esc(x)}</span>`).join('');
  const slots = Number(s.open_slots || 0);
  const mt = slots > 0 ? (th ? `${slots} ช่องว่าง` : `${slots} open slots`) : (th ? 'ยังไม่มีเวลาว่าง' : 'No open times');
  return `<div class="stcard" onclick="selectStylist('${s.id}')">
    <div class="av" ${av}></div>
    <div style="flex:1">
      <div class="nm">${esc(s.display_name || 'สไตลิสต์')}${s.studio_name ? ` · ${esc(s.studio_name)}` : ''}</div>
      ${s.headline ? `<div class="hl">${esc(s.headline)}</div>` : ''}
      ${s.area ? `<div class="hl">${esc(s.area)}</div>` : ''}
      ${chips ? `<div class="stchips">${chips}</div>` : ''}
      <div class="mt">${mt}</div>
    </div></div>`;
}
async function selectStylist(id) {
  const th = lang === 'th';
  const body = document.getElementById('stbody'); if (!body) return;
  body.innerHTML = `<div class="oloading">${th ? 'กำลังโหลดเวลาว่าง…' : 'Loading times…'}</div>`;
  let p; try { p = await window.API.stylistPublic(id); } catch (e) { p = null; }
  if (!p) { body.innerHTML = `<div class="oloading">${th ? 'โหลดไม่สำเร็จ' : 'Could not load'}</div>`; return; }
  _stPicked = p; _stSlot = null;
  const slots = Array.isArray(p.slots) ? p.slots : [];
  let slotsHtml;
  if (!slots.length) {
    slotsHtml = `<div class="oloading">${th ? 'สไตลิสต์ยังไม่เปิดเวลาว่าง ลองเลือกท่านอื่น' : 'No open times yet · try another stylist'}</div>`;
  } else {
    const groups = {};
    slots.forEach(s => { const k = new Date(s.starts_at).toDateString(); (groups[k] = groups[k] || []).push(s); });
    slotsHtml = Object.keys(groups).map(k => {
      const dl = new Date(groups[k][0].starts_at).toLocaleDateString(th ? 'th-TH' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
      const btns = groups[k].map(s => {
        const tm = new Date(s.starts_at).toLocaleTimeString(th ? 'th-TH' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
        return `<button class="stslot" data-id="${s.id}" onclick="pickSlot(this,'${s.id}')">${tm}</button>`;
      }).join('');
      return `<div class="stdaylabel">${dl}</div><div class="stslots">${btns}</div>`;
    }).join('');
  }
  body.innerHTML = `<button class="stback" onclick="openStylistPicker()">‹ ${th ? 'เลือกสไตลิสต์อื่น' : 'Other stylists'}</button>
    <div class="stcard" style="cursor:default">
      <div class="av" ${p.photo_url ? `style="background-image:url('${p.photo_url}')"` : ''}></div>
      <div style="flex:1"><div class="nm">${esc(p.display_name || 'สไตลิสต์')}${p.studio_name ? ` · ${esc(p.studio_name)}` : ''}</div>${p.headline ? `<div class="hl">${esc(p.headline)}</div>` : ''}</div>
    </div>
    ${p.bio ? `<div class="stbio">${esc(p.bio)}</div>` : ''}
    ${p.session_note ? `<div class="stbio" style="color:#86857F">${esc(p.session_note)}</div>` : ''}
    ${slotsHtml}
    <textarea class="stnote" id="stNote" rows="2" placeholder="${th ? 'อยากบอกอะไรสไตลิสต์ไหม? (ไม่บังคับ)' : 'Anything for the stylist? (optional)'}"></textarea>
    <button class="stconfirm" id="stConfirm" onclick="confirmStylistBooking()" disabled>${th ? 'ยืนยันการจอง' : 'Confirm booking'}</button>`;
}
function pickSlot(btn, id) {
  _stSlot = id;
  document.querySelectorAll('#stbody .stslot').forEach(b => b.classList.toggle('sel', b === btn));
  const c = document.getElementById('stConfirm'); if (c) c.disabled = false;
}
async function confirmStylistBooking() {
  const th = lang === 'th';
  if (!_stSlot) { toast(th ? 'เลือกเวลาก่อนค่ะ' : 'Pick a time'); return; }
  const btn = document.getElementById('stConfirm'); if (btn) { btn.disabled = true; btn.textContent = th ? 'กำลังจอง…' : 'Booking…'; }
  const note = (document.getElementById('stNote') || {}).value || '';
  const r = await window.API.pcBookSlot(_stSlot, note, 'studio');
  if (!r.ok) {
    toast(r.error || (th ? 'จองไม่สำเร็จ' : 'Failed'));
    if (r.code === 'slot_taken') { selectStylist(_stPicked.id); }      // ช่องถูกจอง → รีโหลดเวลาว่าง
    else if (btn) { btn.disabled = false; btn.textContent = th ? 'ยืนยันการจอง' : 'Confirm booking'; }
    return;
  }
  closeStylistPicker();
  toast(th ? 'จองสำเร็จ ส่งรายละเอียดให้สไตลิสต์แล้ว' : 'Booked · details sent to your stylist');
  loadPcBookZone();
}
function closeStylistPicker() { const el = document.getElementById('stpick'); if (el) el.remove(); }
async function cancelMyAppointment(id) {
  const th = lang === 'th';
  if (!confirm(th ? 'ยกเลิกนัดนี้? คุณจองเวลาใหม่กับสไตลิสต์คนไหนก็ได้' : 'Cancel this booking? You can rebook with any stylist.')) return;
  const r = await window.API.pcCancelAppointment(id);
  if (!r.ok) { toast(th ? 'ยกเลิกไม่สำเร็จ' : 'Could not cancel'); return; }
  toast(th ? 'ยกเลิกแล้ว เลือกเวลาใหม่ได้เลย' : 'Cancelled · pick a new time');
  loadPcBookZone();
}

// ===== ครอบครัว & กลุ่ม — ไปหน้าจัดการกลุ่ม + เช่าเข้าตีม =====
function openFamily() { location.href = 'family.html'; }
// ===== ผลกระทบ + แกลเลอรี charity (wow, interactive) =====
// กระเป๋า LLOOP — เครดิต + ระดับสมาชิก + ชวนเพื่อน รวมไว้ที่เดียว (ไม่ต้องมุดเข้าฟอร์มแก้โปรไฟล์)
function closeWallet() { $('#walletOverlay').classList.remove('open'); document.body.style.overflow = ''; }
function openWallet(focusRef) {
  if (!requireCustomer('wallet')) return;
  const c = CUSTOMER;
  const en = lang === 'en';
  // ยังไม่ล็อกอิน → โชว์ปุ่มเข้าระบบ LINE เด่น ๆ ด้านบน (กดแล้วเด้งเข้า LINE) แทนข้อความเฉย ๆ ที่กดไม่ได้
  const loginCta = c.id ? '' : `<button class="lineLoginCta" onclick="LiffAuth.signIn()">
      <svg class="lico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 9.5 9.5 0 0 1-4-.9L3 21l1.9-5a8.38 8.38 0 0 1-.9-4 8.5 8.5 0 0 1 8.5-8.5 8.38 8.38 0 0 1 8.5 8.5z"/></svg>
      <span>${en ? 'Sign in with LINE' : 'เข้าสู่ระบบด้วย LINE'}</span>
    </button>`;
  $('#walletSheet').innerHTML = `
    <div class="pform">
      <button class="close" style="position:static;float:right" onclick="closeWallet()">×</button>
      <h3 style="margin-bottom:16px">${en ? 'LLOOP wallet' : 'กระเป๋า LLOOP'}</h3>
      ${loginCta}
      ${renderTheLoop(c)}
      ${renderReferralCard()}
    </div>`;
  $('#walletOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => animateCounts($('#walletSheet')), 80);
  loadReferralCode();
  // เปิดจาก "ชวนเพื่อน" → เลื่อนไปการ์ดโค้ดชวนเพื่อนเลย
  if (focusRef) setTimeout(() => {
    const sheet = $('#walletSheet'), ref = sheet && sheet.querySelector('.refcard');
    if (sheet && ref) sheet.scrollTo({ top: ref.offsetTop - 12, behavior: 'smooth' });
  }, 120);
}

async function openImpact() {
  if (!requireCustomer('impact')) return;
  const im = CUSTOMER._impact || { rentals: 0, water_l: 0, co2_kg: 0, charity_thb: 0, charity_name: 'โครงการเสื้อผ้าเพื่อน้อง' };
  let posts = []; try { posts = await window.API.recentCharity?.() || []; } catch (e) { /**/ }
  const en = lang === 'en';
  const gallery = posts.length ? posts.map(p => {
    const d = new Date(p.posted_at).toLocaleDateString(en ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
    const imgs = (p.photos || []).map(u => `<img src="${u}" loading="lazy" onclick="this.classList.toggle('zoom')">`).join('');
    return `<div class="gpost"><div class="gphotos">${imgs}</div><div class="gcap">${p.caption || ''}</div><div class="gdate">${d}</div></div>`;
  }).join('') : `<div class="gempty">${en ? 'Charity activities will appear here' : 'ภาพกิจกรรมแบ่งปันจะมาแสดงที่นี่เร็ว ๆ นี้'}</div>`;

  const leaf = `<svg class="leaf" width="30" height="30" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M16 27c0-8 0-14 9-19-1 9-3 15-9 19z"/><path d="M16 27c0-7-1-12-8-16 1 8 2 13 8 16z"/><path d="M16 27v-15"/></svg>`;
  $('#impactSheet').innerHTML = `
    <button class="close" onclick="closeImpact()">×</button>
    <div class="impact-hero">
      ${leaf}
      <div class="ik">${en ? 'the good you keep in the loop' : 'ความดีที่คุณส่งต่อใน loop'}</div>
      <div class="ihead">${en ? 'wear one look, care for the planet once more' : 'เช่าหนึ่งชุด ดูแลโลกอีกหนึ่งครั้ง'}</div>
      <div class="iline">${en ? 'every time you choose to rotate instead of buy new, you truly give back to the earth' : 'ทุกครั้งที่คุณเลือกเช่าแทนซื้อใหม่ คือการคืนบางอย่างให้โลกใบนี้จริง ๆ'}</div>
      <div class="ibig">
        <div>~<b data-to="${im.water_l || 0}">0</b><span>${en ? 'litres water saved (est.)' : 'ลิตรน้ำที่ช่วยประหยัด (ประมาณ)'}</span></div>
        <div class="div"></div>
        <div>~<b data-to="${im.co2_kg || 0}">0</b><span>${en ? 'kg carbon reduced (est.)' : 'กก. คาร์บอนที่ลด (ประมาณ)'}</span></div>
        <div class="div"></div>
        <div><b data-to="${im.rentals || 0}">0</b><span>${en ? 'looks rotated' : 'รอบใน loop'}</span></div>
      </div>
      <div style="font-size:11px;color:#A39472;margin-top:14px">${en ? '* water & carbon are estimates based on industry averages' : '* ตัวเลขน้ำและคาร์บอนเป็นค่าประมาณจากค่าเฉลี่ยอุตสาหกรรม'}</div>
      <div class="icharity">${en ? 'and you have passed on' : 'และคุณได้ส่งต่อ'} <b data-to="${im.charity_thb || 0}" data-prefix="฿">฿0</b> ${en ? 'to ' + (im.charity_name || 'children in need') : 'ให้' + (im.charity_name || 'เด็กยากไร้')}</div>
    </div>
    <div class="igallery">
      <div class="igtitle">${en ? 'moments you are part of' : 'ภาพกิจกรรมที่คุณเป็นส่วนหนึ่ง'}</div>
      ${gallery}
    </div>`;
  $('#impactOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => animateCounts($('#impactSheet')), 60);
}
function closeImpact() { $('#impactOverlay').classList.remove('open'); document.body.style.overflow = ''; }

// ===== "สิ่งที่คุณชอบ" — โปรไฟล์รสนิยมที่เรียนจากพฤติกรรมจริง (Shopee/IG-style, โปร่งใส) =====
const PRICE_BAND_LBL = { th:{entry:'คุ้มราคา',mid:'ระดับกลาง',premium:'พรีเมียม'}, en:{entry:'Value',mid:'Mid',premium:'Premium'} };
function prettyKey(k){ return String(k||'').replace(/_/g,' ').replace(/\b\w/g, c=>c.toUpperCase()); }
// แถวบาร์: เรียงมาก→น้อย เอา top N — dict {key:score(0..1)}
function tasteBars(dict, labelFn, topN){
  const rows = Object.entries(dict||{}).sort((a,b)=>b[1]-a[1]).slice(0, topN||5);
  if(!rows.length) return '';
  const max = rows[0][1] || 1;
  return rows.map(([k,v])=>{
    const pct = Math.max(6, Math.round((v/max)*100));
    return `<div class="tb-row"><div class="tb-k">${esc(labelFn(k))}</div><div class="tb-bar"><i style="width:${pct}%"></i></div></div>`;
  }).join('');
}
async function openTaste(){
  if (!requireCustomer('profile')) return;
  const en = lang==='en';
  const tt = CUSTOMER._taste || {};
  const n = tt.n || 0;
  const block = (title, dict, labelFn) => {
    const bars = tasteBars(dict, labelFn);
    return bars ? `<div class="tg"><div class="tg-h">${title}</div>${bars}</div>` : '';
  };
  let body = '';
  if (n < 5) {
    body = `<div class="taste-empty">${en
      ? 'We\'re still learning your taste. Browse a few more looks and we\'ll show what you love here.'
      : 'ดูชุดเพิ่มอีกนิด แล้วเราจะสรุปสไตล์ที่คุณชอบให้ค่ะ'}</div>`;
  } else {
    body = block(en?'Occasions':'โอกาสที่ชอบ', tt.occasions, occName)
         + block(en?'Brands':'แบรนด์ที่ชอบ', tt.brands, k=>k)
         + block(en?'Categories':'ประเภทที่ชอบ', tt.categories, prettyKey)
         + block(en?'Colours':'โทนสีที่ชอบ', tt.colors, prettyKey)
         + block(en?'Price':'ระดับราคา', tt.price_bands, k=>(PRICE_BAND_LBL[lang]||PRICE_BAND_LBL.th)[k]||k);
  }
  // ดูล่าสุด (recently viewed) — reuse thumbnails
  const recent = (gRecentViewed||[]).map(r=>GARMENTS.find(g=>(g.code||'')===r.code)).filter(Boolean);
  const recentHtml = recent.length ? `<div class="tg"><div class="tg-h">${en?'Recently viewed':'ดูล่าสุด'}</div><div class="recorow">${recent.map(gThumb).join('')}</div></div>` : '';
  $('#tasteSheet').innerHTML = `
    <button class="close" onclick="closeTaste()">×</button>
    <div class="taste-hero">
      <div class="ik">${en?'learned from what you browse & rent':'เรียนจากชุดที่คุณดูและเช่า'}</div>
      <div class="ihead">${en?'What you love':'สิ่งที่คุณชอบ'}</div>
    </div>
    <div class="taste-body">${body}${recentHtml}</div>
    <div class="taste-foot">${en
      ? 'Private to you · used only to sort looks you\'ll love first.'
      : 'เป็นข้อมูลส่วนตัวของคุณ ใช้เพื่อจัดชุดที่น่าจะถูกใจขึ้นก่อนเท่านั้น'}</div>`;
  $('#tasteOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeTaste(){ $('#tasteOverlay').classList.remove('open'); document.body.style.overflow = ''; }

// ===== สมาชิกรายเดือน (Membership / subscription) =====
// ลูกค้ามีสิทธิ์สมาชิกเหลือไหม → ชุดนี้ "รวมในแพ็กเกจ" (เช็คทั้งแพ็กหลัก + แพ็กเสริมที่ถืออยู่)
// คืน {covered, plan_kind, rent_days_cap, name} — เลือกแพ็กเสริม (tier แคบ) ก่อนแพ็กหลัก
function subCoverInfo(g) {
  const s = CUSTOMER && CUSTOMER._sub;
  if (!s) return { covered: false };
  const tier = g && g.tier;
  const cands = [];
  if (s.active && (s.remaining || 0) > 0)
    cands.push({ tiers: s.tiers, remaining: s.remaining, plan_kind: 'base', rent_days_cap: null, name: s.plan_name });
  (s.addons || []).forEach(a => {
    if ((a.remaining || 0) > 0 && a.status === 'active')
      cands.push({ tiers: a.tiers, remaining: a.remaining, plan_kind: 'addon', rent_days_cap: a.rent_days_cap, name: a.plan_name });
  });
  const ok = cands.filter(c => !tier || !Array.isArray(c.tiers) || !c.tiers.length || c.tiers.includes(tier));
  if (!ok.length) return { covered: false };
  // แพ็กเสริมก่อน (tier แคบกว่า) แล้วค่อยแพ็กหลัก
  ok.sort((a, b) => (b.plan_kind === 'addon') - (a.plan_kind === 'addon') || ((a.tiers ? a.tiers.length : 99) - (b.tiers ? b.tiers.length : 99)));
  return Object.assign({ covered: true }, ok[0]);
}
function subCovers(g) { return subCoverInfo(g).covered; }
// ป้ายเพดานวันเช่าของชุดที่คุ้มด้วยแพ็กเสริม (เช่น " · สูงสุด 4 วัน")
function subCapLabel(g) {
  const ci = subCoverInfo(g);
  if (ci.covered && ci.rent_days_cap) return ` · ${lang === 'th' ? 'สูงสุด' : 'up to'} ${ci.rent_days_cap} ${lang === 'th' ? 'วัน' : 'days'}`;
  return '';
}
function fmtThaiDate(s) {
  if (!s) return '…';
  try { return new Date(s + 'T00:00:00').toLocaleDateString(lang === 'en' ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'short', year: '2-digit' }); }
  catch (_e) { return s; }
}
async function openMembership() {
  const en = lang === 'en';
  $('#memberOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  const sh = $('#memberSheet');
  sh.innerHTML = `<button class="close" onclick="closeMembership()">×</button>
    <div style="text-align:center;padding:18px 0 6px">
      <div style="font-size:11px;letter-spacing:3px;color:var(--muted)">${en ? 'MEMBERSHIP' : 'สมาชิกรายเดือน'}</div>
      <div style="font-family:var(--display);font-size:24px;font-weight:700;color:var(--ink);margin-top:4px">Loop Membership</div>
      <div style="font-size:13px;color:var(--muted);margin-top:4px">${en ? 'rotate new looks every month' : 'ได้ลุคใหม่ทุกเดือน คุ้มกว่าเช่ารายชุด'}</div>
    </div>
    <div id="memberBody" style="padding:6px 2px 24px">${en ? 'Loading…' : 'กำลังโหลด…'}</div>`;
  let sub = CUSTOMER._sub || { active: false };
  let plans = [];
  try { plans = await window.API.subPlans?.() || []; } catch (e) { /**/ }
  if (sub && sub.period) gMemPeriod = sub.period;   // เปิดมาที่รอบของสมาชิกเดิม
  renderMembership(sub, plans);
}
function closeMembership() { $('#memberOverlay').classList.remove('open'); document.body.style.overflow = ''; }
function perWord(period) {
  const en = lang === 'en';
  return ({ week: en ? 'wk' : 'สัปดาห์', month: en ? 'mo' : 'เดือน', quarter: en ? '3mo' : '3 เดือน', year: en ? 'yr' : 'ปี' })[period] || (en ? 'mo' : 'เดือน');
}
let gMemPeriod = 'month';
function memSetPeriod(pr) { gMemPeriod = pr; renderMembership(window._memSub, window._memPlans); }
function renderMembership(sub, plans) {
  const en = lang === 'en';
  const body = $('#memberBody'); if (!body) return;
  window._memSub = sub; window._memPlans = plans;
  const baseplans = plans.filter(p => (p.plan_kind || 'base') !== 'addon');
  const addonplans = plans.filter(p => p.plan_kind === 'addon');
  const heldAddons = (sub && sub.addons) || [];
  let html = '';
  // การ์ดสถานะปัจจุบัน (ถ้ามีสมาชิก)
  if (sub && sub.plan_code) {
    const paused = sub.status === 'paused';
    const remaining = sub.remaining != null ? sub.remaining : 0;
    html += `<div style="background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:16px;margin-bottom:18px">
      <div style="font-size:11px;letter-spacing:2px;color:#0c3a33;background:var(--sage-bg);display:inline-block;padding:3px 10px;border-radius:30px">${paused ? (en ? 'PAUSED' : 'พักชั่วคราว') : (en ? 'ACTIVE' : 'กำลังใช้งาน')}</div>
      <div style="font-size:18px;font-weight:600;color:var(--ink);margin-top:8px">${sub.plan_name || ''}${sub.period_label ? ` <span style="font-size:11px;font-weight:400;color:var(--muted)">· ${sub.period_label}</span>` : ''}</div>
      ${sub.tier_label ? `<div style="font-size:12px;color:var(--muted);margin-top:2px">${en ? 'covers' : 'ครอบคลุม'}: ${sub.tier_label}</div>` : ''}
      <div style="display:flex;gap:16px;margin-top:10px">
        <div><div style="font-size:22px;font-weight:700;color:var(--ink)">${remaining}<span style="font-size:13px;font-weight:400;color:var(--muted)">/${sub.rentals_per_month || 0}</span></div><div style="font-size:11px;color:var(--muted)">${en ? 'looks left this cycle' : 'สิทธิ์เหลือรอบนี้'}</div></div>
        <div><div style="font-size:14px;color:var(--ink);margin-top:6px">${fmtThaiDate(sub.renews_at)}</div><div style="font-size:11px;color:var(--muted)">${sub.cancel_at_period_end ? (en ? 'ends on' : 'สิ้นสุด') : (en ? 'renews on' : 'รอบต่อไป')}</div></div>
      </div>
      <div style="display:flex;gap:8px;margin-top:14px">
        ${paused
          ? `<button onclick="subActionClick('resume')" style="flex:1;background:var(--ink);color:#fff;border:none;padding:10px;font-size:12px;letter-spacing:1px;text-transform:uppercase">${en ? 'Resume' : 'กลับมาใช้'}</button>`
          : `<button onclick="subActionClick('pause')" style="flex:1;background:#fff;color:var(--ink);border:1px solid var(--ink);padding:10px;font-size:12px;letter-spacing:1px;text-transform:uppercase">${en ? 'Pause' : 'พักชั่วคราว'}</button>`}
        ${sub.cancel_at_period_end ? '' : `<button onclick="subActionClick('cancel')" style="flex:1;background:#fff;color:#A75F3A;border:1px solid #A75F3A;padding:10px;font-size:12px;letter-spacing:1px;text-transform:uppercase">${en ? 'Cancel' : 'ยกเลิก'}</button>`}
      </div>
    </div>
    <div style="font-size:12px;letter-spacing:2px;color:var(--muted);text-transform:uppercase;margin-bottom:10px">${en ? 'Change plan' : 'เปลี่ยนแพ็กเกจ'}</div>`;
  }
  // แพ็กเสริมที่ถืออยู่ (Premium Pass ฯลฯ)
  if (heldAddons.length) {
    html += `<div style="font-size:12px;letter-spacing:2px;color:var(--muted);text-transform:uppercase;margin-bottom:10px">${en ? 'Your add-ons' : 'แพ็กเสริมของคุณ'}</div>`
      + heldAddons.map(a => `<div style="background:var(--sage-bg);border-radius:10px;padding:12px 14px;margin-bottom:10px">
          <div style="font-size:14px;font-weight:600;color:var(--ink)">${a.plan_name || ''}</div>
          <div style="font-size:12px;color:#0c3a33;margin-top:2px">${en ? 'left' : 'เหลือ'} ${a.remaining || 0}/${a.rentals_per_cycle || 0} ${en ? 'pcs' : 'ชิ้น'}${a.rent_days_cap ? ` · ${en ? 'up to' : 'สูงสุด'} ${a.rent_days_cap} ${en ? 'days/pc' : 'วัน/ชิ้น'}` : ''} · ${en ? 'renews' : 'รอบต่อไป'} ${fmtThaiDate(a.renews_at)}</div>
        </div>`).join('');
  }
  // ฟิลเตอร์รอบบิล — โชว์ทีละรอบ ดูง่าย
  const ORDER = ['week', 'month', 'quarter', 'year'];
  const PL = { week: en ? 'Weekly' : 'รายสัปดาห์', month: en ? 'Monthly' : 'รายเดือน', quarter: en ? '3-month' : 'ราย 3 เดือน', year: en ? 'Yearly' : 'รายปี' };
  const periods = [...new Set(baseplans.map(p => p.period || 'month'))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  if (!periods.includes(gMemPeriod)) gMemPeriod = periods.includes('month') ? 'month' : periods[0];
  html += `<div style="display:flex;gap:8px;overflow-x:auto;margin-bottom:14px;scrollbar-width:none">` + periods.map(pr =>
    `<button onclick="memSetPeriod('${pr}')" style="white-space:nowrap;padding:8px 15px;border-radius:20px;font-size:13px;font-weight:600;cursor:pointer;border:1px solid ${pr === gMemPeriod ? 'var(--ink)' : 'var(--line)'};background:${pr === gMemPeriod ? 'var(--ink)' : '#fff'};color:${pr === gMemPeriod ? '#fff' : 'var(--muted)'}">${PL[pr] || pr}</button>`
  ).join('') + `</div>`;
  // การ์ดแพ็กเกจ (เฉพาะรอบที่เลือก) — ราคา/เดือน + ชุด/เดือน + ครอบคลุม + เก็บเงินยังไง
  // กันการ์ดแพ็กที่ config หาย (ราคา 0 หรือ 0 ชุด) ไม่ให้โชว์เป็น "฿0/เดือน · 0 ชุด" ที่ดูน่าเชื่อถือผิด ๆ
  const filtered = baseplans.filter(p => (p.period || 'month') === gMemPeriod
    && (Number(p.price_per_month || p.price || p.price_month) || 0) > 0
    && (p.rentals_per_month_equiv || p.rentals_per_cycle || 0) > 0);
  html += filtered.map(p => {
    const current = sub && sub.plan_code === p.code && sub.status !== 'cancelled';
    const pm = Number(p.price_per_month || p.price || p.price_month) || 0;
    const cyclePrice = Number(p.price || p.price_month) || 0;
    const qpm = p.rentals_per_month_equiv || p.rentals_per_cycle || 0;
    const longTerm = (p.period || 'month') !== 'month';
    const popular = (p.code || '').indexOf('PLUS') > -1 && (p.period || 'month') === 'month';
    const perks = (p.perks || []).slice(0, 3).map(x => `<div style="font-size:12.5px;color:var(--ink);padding:2px 0">· ${x}</div>`).join('');
    const billNote = longTerm
      ? `${en ? 'billed' : 'เก็บ'} ฿${cyclePrice.toLocaleString()} ${en ? 'every' : 'ทุก'} ${perWord(p.period)}${p.save_pct ? ` · ${en ? 'save' : 'ประหยัด'} ${p.save_pct}%` : ''}`
      : (en ? 'billed monthly' : 'เก็บรายเดือน');
    const instLine = (p.installment_per_month && p.installment_months)
      ? `<div style="font-size:12px;color:var(--sage);font-weight:600;margin-top:6px">${en ? 'or pay' : 'หรือผ่อน'} ฿${Number(p.installment_per_month).toLocaleString()}/${en ? 'mo' : 'เดือน'} × ${p.installment_months} ${en ? '' : 'งวด'}</div>`
      : '';
    return `<div style="position:relative;background:#fff;border:${current ? '2px solid var(--sage)' : (popular ? '2px solid var(--ink)' : '1px solid var(--line)')};border-radius:10px;padding:16px;margin-bottom:12px">
      ${popular ? `<div style="position:absolute;top:-9px;left:16px;background:var(--ink);color:#fff;font-size:10px;letter-spacing:1px;padding:2px 10px;border-radius:20px">${en ? 'POPULAR' : 'แนะนำ'}</div>` : ''}
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
        <div>
          <div style="font-size:16px;font-weight:600;color:var(--ink)">${p.name}</div>
          <div style="font-size:12px;color:var(--muted);margin-top:2px">${en ? 'covers' : 'ครอบคลุม'}: ${p.tier_label || (en ? 'everyday' : 'ชุดทั่วไป')}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:20px;font-weight:700;color:var(--ink);line-height:1.1">฿${pm.toLocaleString()}<span style="font-size:11px;font-weight:400;color:var(--muted)">/${en ? 'mo' : 'เดือน'}</span></div>
          <div style="font-size:12px;color:var(--sage);font-weight:600;margin-top:1px">${qpm} ${en ? 'looks/mo' : 'ชุด/เดือน'}</div>
        </div>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:10px;padding:7px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)">${billNote}</div>
      ${instLine}
      <div style="margin-top:8px">${perks}</div>
      ${current
        ? `<div style="text-align:center;font-size:12px;letter-spacing:1px;color:var(--sage);margin-top:12px;text-transform:uppercase">${en ? 'Current plan' : 'แพ็กเกจปัจจุบัน'}</div>`
        : `<button onclick="subscribeClick('${p.code}','${(p.name || '').replace(/'/g, '')}')" style="width:100%;background:var(--ink);color:#fff;border:none;padding:11px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;margin-top:12px;border-radius:6px;cursor:pointer">${en ? 'Choose this plan' : 'เลือกแพ็กเกจนี้'}</button>`}
    </div>`;
  }).join('');
  // ===== แพ็กเสริม (add-on) — ปลดล็อกชุดพรีเมียม/ดีไซเนอร์ วางซ้อนบนแพ็กหลัก =====
  if (addonplans.length) {
    const hasBase = !!(sub && sub.active && sub.plan_code);
    html += `<div style="font-size:12px;letter-spacing:2px;color:var(--muted);text-transform:uppercase;margin:20px 0 10px">${en ? 'Add-on passes' : 'แพ็กเสริม'}${infoI('ปลดล็อกชุดพรีเมียมและดีไซเนอร์ เพิ่มบนแพ็กหลักค่ะ\nชุดทั่วไปรวมในแพ็กหลัก ชุดนอกสิทธิ์เช่าได้ราคาปกติ', 'Unlocks premium and designer dresses on top of your plan\nEveryday dresses are in your base plan. Anything else rents at the normal price')}</div>`;
    html += addonplans.map(p => {
      const owned = heldAddons.some(a => a.plan_code === p.code);
      const price = Number(p.price || p.price_month) || 0;
      const pcs = p.rentals_per_cycle || 1;
      const needBase = p.requires_base && !hasBase;
      const perks = (p.perks || []).slice(0, 3).map(x => `<div style="font-size:12.5px;color:var(--ink);padding:2px 0">· ${x}</div>`).join('');
      return `<div style="background:#fff;border:${owned ? '2px solid var(--sage)' : '1px solid var(--line)'};border-radius:10px;padding:16px;margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div><div style="font-size:16px;font-weight:600;color:var(--ink)">${p.name}</div>
            <div style="font-size:12px;color:var(--muted);margin-top:2px">${pcs} ${en ? 'pcs/mo' : 'ชิ้น/เดือน'}${p.rent_days_cap ? ` · ${en ? 'up to' : 'สูงสุด'} ${p.rent_days_cap} ${en ? 'days/pc' : 'วัน/ชิ้น'}` : ''}</div></div>
          <div style="text-align:right"><div style="font-size:20px;font-weight:700;color:var(--ink);line-height:1.1">฿${price.toLocaleString()}<span style="font-size:11px;font-weight:400;color:var(--muted)">/${en ? 'mo' : 'เดือน'}</span></div></div>
        </div>
        <div style="margin-top:8px">${perks}</div>
        ${owned
          ? `<div style="text-align:center;font-size:12px;letter-spacing:1px;color:var(--sage);margin-top:12px;text-transform:uppercase">${en ? 'Active add-on' : 'แพ็กเสริมปัจจุบัน'}</div>`
          : needBase
            ? `<div style="text-align:center;font-size:12px;color:var(--muted);margin-top:12px">${en ? 'Subscribe to a plan first' : 'สมัครแพ็กหลักก่อนนะคะ'}</div>`
            : `<button onclick="subscribeClick('${p.code}','${(p.name || '').replace(/'/g, '')}')" style="width:100%;background:var(--ink);color:#fff;border:none;padding:11px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;margin-top:12px;border-radius:6px;cursor:pointer">${en ? 'Add this pass' : 'เพิ่มแพ็กเสริมนี้'}</button>`}
      </div>`;
    }).join('');
  }
  html += `<div style="font-size:11px;color:var(--muted);text-align:center;margin-top:6px;line-height:1.5">${en ? 'Dresses outside your plan rent at the normal price' : 'ชุดนอกสิทธิ์เช่าได้ราคาปกติค่ะ'}</div>`;
  body.innerHTML = html;
}
async function subscribeClick(code, name) {
  if (!requireCustomer('wallet')) return;
  const en = lang === 'en';
  try {
    // เริ่มสมัคร → ระบบจดแพ็กที่เลือก + คืน QR ให้จ่าย (เปิดสิทธิ์จริงเมื่อสลิปผ่าน)
    const res = await window.API.subscribe?.(CUSTOMER, code);
    const d = res && res.data;
    if (res && res.data === 'need_base') { toast(en ? 'Subscribe to a plan first' : 'สมัครแพ็กหลักก่อนนะคะ'); return; }
    if (!res || !res.ok || !d || d.ok === false) {
      const er = d && d.error;
      toast(er === 'no_plan' ? (en ? 'Plan not found' : 'ไม่พบแพ็กเกจนี้') : (en ? 'Something went wrong' : 'เกิดข้อผิดพลาด ลองใหม่นะคะ'));
      return;
    }
    showSubPayModal(d);   // จ่ายเงินก่อนถึงเปิดสิทธิ์
  } catch (e) { toast(en ? 'Something went wrong' : 'เกิดข้อผิดพลาด ลองใหม่นะคะ'); }
}
// แผงจ่ายเงินสมาชิก — PromptPay QR + แนบสลิปในแชต → ระบบเปิดสิทธิ์อัตโนมัติ
function showSubPayModal(d) {
  const en = lang === 'en';
  const pay = d.pay || {}; const price = Number(d.price) || 0;
  closeSubPay();
  const ov = document.createElement('div');
  ov.id = 'subPayOv';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(20,18,16,.55);display:flex;align-items:center;justify-content:center;z-index:9999;padding:18px';
  const acct = pay.pay_account_no ? `${en ? 'or transfer to' : 'หรือโอนเข้าบัญชี'} ${esc(pay.pay_bank_name || '')} ${esc(pay.pay_account_no)} (${esc(pay.pay_account_name || '')})` : '';
  ov.innerHTML = `<div style="background:#fff;border-radius:16px;max-width:340px;width:100%;padding:22px;text-align:center;font-family:var(--sans,sans-serif)">
    <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#86857F">${en ? 'membership' : 'สมัครสมาชิก'}</div>
    <div style="font-size:18px;font-weight:700;margin:4px 0 2px">${esc(d.name || '')}</div>
    <div style="font-size:24px;font-weight:700">฿${price.toLocaleString('th-TH')}</div>
    <div style="font-size:12px;color:#86857F;margin-bottom:14px">${en ? 'per' : 'ต่อ'} ${esc(d.period_label || d.period || '')}${d.rentals ? ` · ${en ? 'rentals' : 'เช่าได้'} ${d.rentals}` : ''}</div>
    <div id="subqr" style="display:flex;justify-content:center;margin-bottom:12px"></div>
    <div style="font-size:13px;color:#1A1A1A;line-height:1.55">${en ? 'Scan to pay, then' : 'สแกนจ่าย แล้ว'} <b>${en ? 'attach the slip in LINE chat' : 'แนบสลิปในแชต LINE'}</b></div>
    ${acct ? `<div style="font-size:11px;color:#86857F;margin-top:8px">${acct}</div>` : ''}
    <a class="ps-line" href="${window.API.lineChat(en ? 'Membership slip' : 'ส่งสลิปค่าสมาชิกค่ะ')}" target="_blank" rel="noopener">${en ? 'Open the LLOOP LINE chat' : 'เปิดแชต LINE ของ LLOOP'}</a>
    <button onclick="closeSubPay(true)" style="width:100%;background:#1A1A1A;color:#fff;border:none;padding:12px;border-radius:8px;margin-top:16px;font-size:14px;cursor:pointer">${en ? 'I have transferred / Close' : 'ฉันโอนแล้ว / ปิด'}</button>
  </div>`;
  document.body.appendChild(ov);
  if (pay.pay_promptpay_id && window.promptpayBrandedQR) {
    try { window.promptpayBrandedQR(document.getElementById('subqr'), pay.pay_promptpay_id, price, pay.pay_promptpay_type); } catch (e) { /**/ }
  }
}
async function closeSubPay(refresh) {
  const ov = document.getElementById('subPayOv'); if (ov) ov.remove();
  if (refresh !== true) return;
  try {
    CUSTOMER._sub = await window.API.mySubscription?.(CUSTOMER) || { active: false };
    let plans = []; try { plans = await window.API.subPlans?.() || []; } catch (e) { /**/ }
    renderMembership(CUSTOMER._sub, plans);
    toast(lang === 'en' ? 'We will open your membership once the slip is verified' : 'เมื่อสลิปผ่าน ระบบจะเปิดสิทธิ์ให้อัตโนมัติค่ะ');
  } catch (e) { /**/ }
}
async function subActionClick(action) {
  const en = lang === 'en';
  const msg = action === 'cancel' ? (en ? 'Cancel at end of cycle?' : 'ยกเลิกเมื่อสิ้นรอบ?')
    : action === 'pause' ? (en ? 'Pause membership?' : 'พักสมาชิกชั่วคราว?')
    : (en ? 'Resume membership?' : 'กลับมาใช้สมาชิก?');
  if (!confirm(msg)) return;
  try {
    await window.API.subSetStatus?.(CUSTOMER, action);
    CUSTOMER._sub = await window.API.mySubscription?.(CUSTOMER) || { active: false };
    let plans = []; try { plans = await window.API.subPlans?.() || []; } catch (e) { /**/ }
    renderMembership(CUSTOMER._sub, plans);
  } catch (e) { toast(en ? 'Something went wrong' : 'เกิดข้อผิดพลาด ลองใหม่นะคะ'); }
}

// ===== ออเดอร์ของฉัน (My Rentals) =====
const COURIER_TRACK = {
  flash:'https://www.flashexpress.com/fle/tracking?se=',
  kerry:'https://th.kerryexpress.com/th/track/?track=',
  kex:'https://th.kerryexpress.com/th/track/?track=',
  jt:'https://www.jtexpress.co.th/index/query/gzquery.html?bills=',
  thaipost:'https://track.thailandpost.co.th/?trackNumber=',
  ninja:'https://www.ninjavan.co/th-th/tracking?id=',
};
function trackUrl(courier, no) {
  const base = COURIER_TRACK[(courier ||'').toLowerCase()];
  return base ? base + encodeURIComponent(no) : null;
}
function rentalStatusLabel(s) {
  const th = { reserved:'จองแล้ว', hold:'รอโอนเพื่อยืนยัน', out:'จัดส่ง/กำลังใช้', returned:'คืนแล้ว', cancelled:'ยกเลิก', backup:'ชุดสำรอง'};
  const en = { reserved:'Reserved', hold:'Awaiting payment', out:'Shipped / In use', returned:'Returned', cancelled:'Cancelled', backup:'Spare'};
  if (flowFix()) {   // ไม่โชว์คำสถานะดิบของระบบให้ลูกค้าเห็น
    th.expired = 'ยังไม่ได้โอน'; en.expired = 'Not paid yet';
    return (lang === 'th' ? th : en)[s] || (lang === 'th' ? 'กำลังดำเนินการ' : 'In progress');
  }
  return (lang ==='th'? th : en)[s] || s;
}
// thumbnail ของออเดอร์ — ใช้รูปจริงถ้ามี ไม่งั้น fallback สีพื้น (เทียบกับ GARMENTS ที่โหลดไว้)
function orderPhoto(r) {
  const g = GARMENTS.find(x => x.code === r.code);
  return r.photo || (g && (g.photo || (Array.isArray(g.photos) && g.photos[0]))) || '';
}
function orderThumb(r) {
  const g = GARMENTS.find(x => x.code === r.code);
  const photo = orderPhoto(r);
  return photo ? `background-image:url('${photo}')` : `background:${(g && g.bg) || '#E7E2DA'}`;
}
async function openOrders() {
  if (!requireCustomer('orders')) return;
  $('#ordersOverlay').classList.add('open');
  document.body.style.overflow ='hidden';
  const sh = $('#ordersSheet');
  sh.innerHTML =`
    <button class="close" onclick="closeOrders()">×</button>
    <div class="ordershead">
      <div class="ohead" style="margin-top:0">${lang ==='th'?'ออเดอร์ของฉัน':'My Rentals'}</div>
    </div>
    <div id="ordersBill"></div>${window.Flow ? Flow.friendSlot() : ''}
    <div id="ordersBody" class="ordersbody"><div class="oloading">${lang ==='th'?'กำลังดึงออเดอร์…':'loading your rentals…'}</div></div>`;
  sh.scrollTop = 0;
  if (!CUSTOMER.id) {
    $('#ordersBody').innerHTML =`<div class="oempty">${lang ==='th'?'เข้าผ่าน LINE เพื่อดูข้อมูลส่วนตัว':'Sign in via LINE to see your rentals'}</div>`;
    return;
  }
  loadMyBill().then(b => { const el = $('#ordersBill'); if (b && el) el.innerHTML = `<button class="billbar" onclick="openBill()"><span>${lang === 'th' ? 'ยอดรอโอน' : 'Amount due'} ฿${Number(b.due).toLocaleString('en-US')}</span><u>${lang === 'th' ? 'ดูและโอน' : 'Pay'}</u></button>`; });
  let rentals = [];
  const xp = Promise.all([loadExtras(true), loadShips(), window.API.changeInfo ? window.API.changeInfo().then(d => { _change = d; }) : null]);   // บัญชีรับเงินคืน (บรรทัดโอนคืนมัดจำ) และที่อยู่ของแต่ละการจอง
  try { rentals = await window.API.myRentals(CUSTOMER) || []; } catch (e) { console.warn(e); }
  try { await xp; } catch (e) { /**/ }
  renderOrders(rentals);
  if (window.Flow && Flow.syncReturns) Flow.syncReturns();   // สถานะแจ้งส่งคืนจากระบบ (ไม่ใช่แค่ที่จำไว้ในเครื่อง)
}
function closeOrders() { $('#ordersOverlay').classList.remove('open'); document.body.style.overflow =''; }
let _myRentals = [];
let _change = null;   // สิทธิเปลี่ยนชุด/เหตุฉุกเฉินของแต่ละการจอง (null = กติกาเดิม)
const changeOf = id => (_change && _change.items && _change.items[id]) || null;
// state ของ rail วันที่ + agenda (ให้แตะวันแล้วเรนเดอร์ซ้ำ/เลื่อนได้)
let _ordersData = null;
function renderOrders(rentals) {
  _myRentals = rentals || [];
  const body = $('#ordersBody'); if (!body) return;
  if (!rentals.length) {
    body.innerHTML =`<div class="oempty">${lang ==='th'?'ยังไม่มีออเดอร์ค่ะ':'No rentals yet'}</div>`;
    return;
  }
  // จับกลุ่ม: ชุดสำรองไปซ้อนใต้ชุดหลักของมัน (ไม่โผล่เป็นออเดอร์แยกให้งง)
  const primaries = rentals.filter(r => (r.role || 'primary') !== 'backup');
  const spares = rentals.filter(r => (r.role || 'primary') === 'backup');
  const sparesByPrimary = {};
  spares.forEach(s => { (sparesByPrimary[s.primary_rental_id] = sparesByPrimary[s.primary_rental_id] || []).push(s); });
  // ชุดสำรองที่หาชุดหลักไม่เจอ (เช่นชุดหลักถูกลบ) → แสดงเดี่ยว ๆ ตามวันของมันเอง
  const orphanSpares = spares.filter(s => !primaries.some(p => p.rental_id === s.primary_rental_id));
  // จับกลุ่มชุดหลัก (+ สำรองกำพร้า) ตามวันที่ใช้ → ปฏิทิน + agenda รายวัน
  const byDate = {};
  const push = r => { const k = r.use_date || 'nodate'; (byDate[k] = byDate[k] || []).push(r); };
  primaries.forEach(push); orphanSpares.forEach(push);
  const nodate = byDate['nodate'] || []; delete byDate['nodate'];
  const allDates = Object.keys(byDate).sort();
  // เรียง agenda: วันที่กำลังจะถึง (ใกล้→ไกล) ก่อน แล้วตามด้วยวันที่ผ่านมา (ใหม่→เก่า)
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const isPast = d => new Date(d + 'T00:00:00') < today;
  const upcoming = allDates.filter(d => !isPast(d));   // ใกล้→ไกล (วันนี้เป็นต้นไป)
  const past = allDates.filter(isPast).reverse();      // ที่ผ่านมา: ใหม่→เก่า
  const ordered = upcoming.concat(past);
  _ordersData = { sparesByPrimary, byDate, ordered, upcoming, past, nodate };
  drawOrders();
}
function drawOrders() {
  const body = $('#ordersBody'); if (!body || !_ordersData) return;
  const { byDate, upcoming, past, nodate, sparesByPrimary } = _ordersData;
  // เรียงตามวัน: วันนี้เป็นต้นไปก่อน แล้วคั่นด้วยหัวข้อ "ที่ผ่านมา" ให้อ่านลำดับวันได้ชัด
  const upBlocks = upcoming.map(d => orderDayBlock(d, byDate[d])).join('');
  const pastBlocks = past.length
    ? `<div class="oday-sep">${lang ==='th'?'ที่ผ่านมา':'Past'}</div>` + past.map(d => orderDayBlock(d, byDate[d])).join('')
    : '';
  const agenda = upBlocks + pastBlocks;
  const nod = nodate.length ? `<div class="oday" id="day-nodate">
      <div class="oday-h"><div class="oday-date">${lang ==='th'?'ยังไม่ระบุวัน':'No date yet'}</div></div>
      ${nodate.map(r => orderCard(r, sparesByPrimary[r.rental_id] || [])).join('')}
    </div>` : '';
  body.innerHTML = ordersRail() + `<div class="oagenda">${agenda}${nod}</div>`;
}
// ปฏิทินแบบโชว์เฉพาะ "วันที่มีออเดอร์" เป็นชิปเรียงให้เห็นครบทุกวันในทีเดียว
function ordersRail() {
  const { byDate, ordered, upcoming, past } = _ordersData;
  if (ordered.length < 2) return '';   // วันเดียวไม่ต้องมีแถบเลือกวัน
  const th = lang === 'th';
  const months = th ? ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.']
    : ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const dows = th ? ['อา','จ','อ','พ','พฤ','ศ','ส'] : ['Su','Mo','Tu','We','Th','Fr','Sa'];
  const chip = (key, on) => {
    const d = new Date(key + 'T00:00:00');
    const rows = byDate[key];
    const main = rows.find(r => (r.role || 'primary') !== 'backup') || rows[0];
    const extra = rows.length > 1 ? ` +${rows.length - 1}` : '';
    return `<button type="button" class="orail-chip${on ? ' on' : ''}" data-key="${key}" onclick="ordersJump('${key}')">
      <span class="orail-dow">${dows[d.getDay()]}</span>
      <span class="orail-day">${d.getDate()}</span>
      <span class="orail-mon">${months[d.getMonth()]}</span>
      <span class="orail-name">${(main.name || '…')}${extra}</span>
    </button>`;
  };
  // ชิปเรียงตามวัน: วันนี้เป็นต้นไปก่อน → คั่น "ที่ผ่านมา" → วันที่ผ่านมา (ไม่ให้ดูเหมือนเรียงมั่ว)
  const chips = upcoming.map((k, i) => chip(k, i === 0)).join('')
    + (past.length ? `<span class="orail-sep">${th ? 'ที่ผ่านมา' : 'Past'}</span>` : '')
    + past.map((k, i) => chip(k, upcoming.length === 0 && i === 0)).join('');
  return `<div class="orail-wrap">
    <div class="orail-head">${th ? `วันที่มีออเดอร์ · ${ordered.length} วัน` : `${ordered.length} rental days`}</div>
    <div class="orail">${chips}</div>
  </div>`;
}
function ordersJump(key) {
  document.querySelectorAll('.orail-chip').forEach(c => c.classList.toggle('on', c.dataset.key === key));
  const el = document.getElementById('day-' + key); if (!el) return;
  // เลื่อน container ของชีตเอง (scrollIntoView ไม่เสถียรใน overlay fixed/LIFF webview)
  const cont = el.closest('.sheet') || el.parentElement;
  if (cont) {
    const top = el.getBoundingClientRect().top - cont.getBoundingClientRect().top + cont.scrollTop - 8;
    cont.scrollTo({ top, behavior:'smooth' });
  }
  el.classList.add('oday-flash'); setTimeout(() => el.classList.remove('oday-flash'), 1500);
}
// บล็อกรายวัน: หัววันที่ + ลุคของวันนั้น (ชุดหลัก พร้อมชุดสำรองแบบเปิด/ปิด)
function orderDayBlock(dateKey, rows) {
  const th = lang === 'th';
  const d = new Date(dateKey + 'T00:00:00');
  const wd = d.toLocaleDateString(th ? 'th-TH' : 'en-GB', { weekday:'long' });
  const dnum = d.toLocaleDateString(th ? 'th-TH' : 'en-GB', { day:'numeric', month:'long' });
  const cards = rows.map(r => orderCard(r, _ordersData.sparesByPrimary[r.rental_id] || [])).join('');
  return `<div class="oday" id="day-${dateKey}">
    <div class="oday-h">
      <div class="oday-date">${dnum}</div>
      <div class="oday-meta">${wd} · ${rows.length} ${th ? 'ลุค' : 'looks'}</div>
    </div>
    ${cards}
  </div>`;
}
function orderCard(r, spareList) {
  const isSpare = (r.role || 'primary') === 'backup';
  const status = rentalStatusLabel(isSpare ? 'backup' : r.status);
  const stClass = isSpare ? 'spare'
    : r.status ==='returned'?'done' : r.status ==='cancelled'?'cancel' : r.status ==='out'?'out'
    : r.status ==='hold'?'hold' : (r.status === 'expired' && flowFix()) ? 'hold' :'res';
  const url = (r.courier && r.tracking_no) ? trackUrl(r.courier, r.tracking_no) : null;
  const ship = (r.courier && r.tracking_no) ?`
    <div class="orow"><span>${lang ==='th'?'ขนส่ง':'Courier'}</span>${
      url?`<a href="${url}" target="_blank" rel="noopener">${r.courier} · ${r.tracking_no}</a>`:`${r.courier} · ${r.tracking_no}`
    }${r.eta?` <i class="oeta">${lang ==='th'?'ถึงราว':'eta'} ${fmtDate(r.eta)}</i>`:''}</div>`:'';
  // ราคา/มัดจำ — ให้รายละเอียดครบ ไม่ใช่การ์ดเปล่า
  const priceLine = r.covered_by_sub
    ? `<div class="orow"><span>${lang==='th'?'ค่าเช่า':'Rental'}</span>${lang==='th'?'รวมในแพ็กเกจ':'Included in plan'}</div>`
    : (r.price != null ? `<div class="orow"><span>${lang==='th'?'ค่าเช่า':'Rental'}</span>฿${Math.round(r.price)}${r.deposit>0?` <i class="oeta">+${lang==='th'?'มัดจำ':'deposit'} ฿${Math.round(r.deposit)}</i>`:''}</div>` : '');
  const durLine = r.rent_days ? `<div class="orow"><span>${lang==='th'?'ระยะเวลา':'Duration'}</span>${r.rent_days} ${lang==='th'?'วัน':'days'}</div>` : '';
  const reRent =`<button class="obtn" onclick="reRentByCode('${(r.code||'').replace(/'/g,"")}')">${lang ==='th'?'เช่าอีก':'Rent again'}</button>`;
  // ออเดอร์ที่ยังรอชำระ — ปุ่มหลักคือกลับไปจ่าย/ส่งสลิป (กันลูกค้าค้างสถานะ hold)
  // เลยเวลากันชุดแล้ว: ระบบยังรับโอนต่ออีก 48 ชั่วโมง (เช็กคิวซ้ำหลังโอน) และจองใหม่ได้เสมอ
  const fixOn = flowFix();
  const expired = fixOn && !isSpare && r.status === 'expired';
  const holdEnd = r.hold_until ? new Date(r.hold_until).getTime() : NaN;
  const canLatePay = expired && (isNaN(holdEnd) ? String(r.use_date || '') >= todayStr() : Date.now() < holdEnd + 48 * 36e5);
  const payB = (!isSpare && (r.status ==='hold' || canLatePay))
    ?`<button class="obtn" onclick="orderPay('${r.rental_id}')">${lang ==='th'?(canLatePay ? 'โอนตอนนี้' : 'โอนและแนบสลิป'):(canLatePay ? 'Pay now' : 'Pay / send slip')}</button>`:'';
  const againB = expired ? `<button class="obtn ghost" onclick="reRentByCode('${(r.code||'').replace(/'/g,"")}')">${lang ==='th'?'จองใหม่':'Book again'}</button>` : '';
  // ชุดอยู่กับลูกค้าแล้ว: แจ้งปัญหาชุดในแชต · ยกเลิกเองไม่ได้แล้ว บอกทางติดต่อไว้
  const outNow = fixOn && !isSpare && r.status === 'out';
  const issueB = outNow ? `<a class="obtn ghost olink" href="${window.API.lineChat(`แจ้งตำหนิชุด ${r.code || r.name || ''}`.trim())}" target="_blank" rel="noopener">${lang ==='th'?'แจ้งปัญหาชุด':'Report an issue'}</a>` : '';
  // [19 ธ.ค. 69] กฎใหม่เปิดแล้ว: บอกด้วยว่าชุดเสียหายระหว่างใช้ แจ้งก่อนส่งคืนได้ (ระบบให้คะแนนความไว้ใจเอง)
  const rule2026i = !!(outNow && window.Flow && Flow.cutoffLine && Flow.cutoffLine(String(r.due_at || '').slice(0, 10), true));
  const issueI = !outNow ? '' : rule2026i
    ? infoI('พบจุดที่อยากให้ดูบนชุด แจ้งภายใน 24 ชั่วโมงหลังรับชุดนะคะ\nชุดเสียหายระหว่างใช้ แจ้งก่อนส่งคืน คะแนนความไว้ใจเพิ่มค่ะ\nเรื่องยกเลิกหรือเปลี่ยนแปลง ทักทีมในแชตได้เลยค่ะ', 'Anything off with the dress? Tell us within 24 hours of receiving it\nIf something happens while you wear it, tell us before sending it back and your trust score goes up\nCancelling or changes go through our team in chat')
    : infoI('พบจุดที่อยากให้ดูบนชุด แจ้งภายใน 24 ชั่วโมงหลังรับชุดนะคะ\nเรื่องยกเลิกหรือเปลี่ยนแปลง ทักทีมในแชตได้เลยค่ะ', 'Anything off with the dress? Tell us within 24 hours of receiving it\nCancelling or changes go through our team in chat');
  const ch = isSpare ? null : changeOf(r.rental_id);
  const cardHint = ch && ch.emergency === 'open' ? (lang ==='th'?'ทีมกำลังตรวจคำขอของคุณค่ะ':'Our team is reviewing your request') : canLatePay ? (lang ==='th'?'ยังโอนได้ค่ะ':'You can still pay') + infoI('โอนแล้วเราเช็กคิวชุดอีกครั้ง และยืนยันทาง LINE ค่ะ', 'After you pay we recheck the dress and confirm on LINE')
    : outNow ? ((window.Flow && Flow.graceText && Flow.graceText(lang === 'th')) || (lang ==='th'?'แจ้งปัญหาชุดได้ภายใน 24 ชั่วโมงหลังรับชุดค่ะ':'Report any issue within 24 hours of receiving it')) : '';
  const review = (!isSpare && r.status ==='returned')
    ?`<button class="obtn ghost" onclick="openReview('${r.rental_id}','${(r.name||'').replace(/'/g,"")}')">${lang ==='th'?'รีวิว':'Review'}</button>`:'';
  // ยืดหยุ่นกว่าคู่แข่ง: ลูกค้ายกเลิก/เลื่อน/ต่อเวลาเองได้ (ผ่าน me-rpc gateway) — เฉพาะชุดหลัก
  const canCancelResched = !isSpare && (r.status ==='reserved'|| r.status ==='hold');
  const canExtend = !isSpare && (r.status ==='reserved'|| r.status ==='out') && todayStr() < String(r.due_at||'').slice(0,10);   // สัญญา 13.2: ก่อนวันครบกำหนด
  // [21 ธ.ค. 69] สัญญาใหม่: วันเดิม เปลี่ยนชุดได้ (ปุ่มขึ้นเฉพาะตอนใช้ได้) · การจองใต้สัญญาเดิม = ปุ่มเลื่อนวันเดิม
  const reschedB = ch ? (ch.swap ? `<button class="obtn ghost" onclick="openSwap('${r.rental_id}')">${lang ==='th'?'เปลี่ยนชุด':'Swap dress'}</button>` : '') : canCancelResched ?`<button class="obtn ghost" onclick="orderReschedule('${r.rental_id}')">${lang ==='th'?'เลื่อนวัน':'Reschedule'}</button>`:'';
  const extendB = canExtend ?`<button class="obtn ghost" onclick="orderExtend('${r.rental_id}')">${lang ==='th'?'ต่อเวลา':'Extend'}</button>`:'';
  const cancelB = canCancelResched ?`<button class="obtn ghost" onclick="orderCancel('${r.rental_id}')">${lang ==='th'?'ยกเลิก':'Cancel'}</button>`:'';
  const returnB = (!isSpare && window.Flow) ? Flow.returnBtn(r) : '';   // แจ้งเลขพัสดุส่งคืนบนเว็บ
  const lateB = (!isSpare && window.Flow && Flow.lateBtn) ? Flow.lateBtn(r) : '';   // แจ้งร้านล่วงหน้าว่าจะคืนช้า (กฎใหม่เปิดแล้วเท่านั้น)
  const actions = isSpare ? '' : `<div class="oactions">${payB}${againB}${returnB}${lateB}${['returned','cancelled'].includes(r.status) ? reRent : ''}${reschedB}${extendB}${cancelB}${issueB}${issueI}${review}</div>${cardHint ? `<div class="ohint">${cardHint}</div>` : ''}`;
  // ชุดสำรองของวันนี้ — เปิด/ปิดเรียกดูได้ (ไม่รก แต่กดดูได้ว่าเตรียมตัวไหนไว้)
  const spId = 'sp-' + r.rental_id;
  const sparesBox = (spareList && spareList.length) ? `
    <div class="ospares">
      <button type="button" class="ospares-toggle" onclick="toggleSpares('${spId}')">
        <span>${lang==='th'?`ชุดสำรองวันนี้ · ${spareList.length} ตัว`:`Spare looks today · ${spareList.length}`}</span>
        <span class="ospares-caret" id="${spId}-caret">▾</span>
      </button>
      <div class="ospares-body" id="${spId}" hidden>
        ${spareList.map(s => `<div class="ospare"><span class="othumb sm" style="${orderThumb(s)}"></span><span class="osp-name">${s.name||'…'}</span></div>`).join('')}
        <div class="ospares-why">${lang==='th'
          ? 'ชุดหลักไม่พร้อม เราสลับตัวสำรองให้ฟรีค่ะ'
          : 'If your main dress cannot make it, we swap in a spare for free'}</div>
      </div>
    </div>` : '';
  // ลิงก์ครอบครัว/แก๊ง — ถ้าออเดอร์นี้จองมาผ่านกลุ่ม โชว์ชื่อกลุ่ม + คนใส่จริง
  const th = lang === 'th';
  const kindLabel = r.group_kind === 'friends' ? (th ? 'แก๊งเพื่อน' : 'Friends') : (th ? 'ครอบครัว' : 'Family');
  const famBadge = r.group_name ? `<div class="ofam">
      <span class="ofam-tag">${kindLabel}</span>
      <span class="ofam-name">${esc(r.group_name)}</span>
      ${r.wearer_name ? `<span class="ofam-wear">${th ? 'ผู้ใส่' : 'wears'} · ${esc(r.wearer_name)}</span>` : ''}
    </div>` : '';
  // บันทึก "งานอะไร" — ลูกค้าจดเองได้ (ออเดอร์กลุ่ม default เป็นตีมงานของกลุ่ม แต่แก้ทับเองได้)
  const occInner = r.occasion
    ? `<span class="oocc-val">${esc(r.occasion)}</span><button class="oocc-edit" onclick="editOrderOccasion('${r.rental_id}')">${th ? 'แก้ไข' : 'Edit'}</button>`
    : `<button class="oocc-add" onclick="editOrderOccasion('${r.rental_id}')">${th ? '+ บันทึกว่าใส่ไปงานอะไร' : '+ Add the occasion'}</button>`;
  // ทรงผมและเครื่องประดับที่เข้ากับชุด: เฉพาะชุดที่จ่ายแล้ว (hair.js เช็กเอง) · โหลดไม่ได้ก็แค่ไม่โชว์
  let hair = ''; try { hair = window.LloopHair ? window.LloopHair.strip(r) : ''; } catch (_e) { /**/ }
  const occLine = isSpare ? '' : `<div class="orow oocc"><span>${th ? 'งาน' : 'Occasion'}</span><span class="oocc-wrap">${occInner}</span></div>`;
  return`<div class="ocard${isSpare?' ocard-spare':''}">
    <div class="otop">
      <span class="othumb" style="${orderThumb(r)}"></span>
      <div class="oname-wrap">
        <div class="oname">${r.name ||'…'}</div>
        <span class="ost ${stClass}">${status}</span>
        ${famBadge}
      </div>
    </div>
    ${durLine}
    <div class="orow"><span>${lang ==='th'?'วันที่ใช้':'Use date'}</span>${r.use_date? fmtDate(r.use_date):'…'}</div>
    ${(r.due_at && window.Flow && Flow.cutoffLine && Flow.cutoffLine(String(r.due_at).slice(0,10), lang ==='th'))
      ? `<div class="orow"><span>${lang ==='th'?'ฝากขนส่งคืนก่อน':'Courier by'}</span>${Flow.cutoffLine(String(r.due_at).slice(0,10), lang ==='th')}${infoI(Flow.cutoffWhy(true), Flow.cutoffWhy(false))}</div>`
      : `<div class="orow"><span>${lang ==='th'?'กำหนดคืน':'Due back'}</span>${r.due_at? fmtDate(r.due_at):'…'}</div>`}
    ${occLine}
    ${priceLine}
    ${isSpare ? '' : orderShipRow(r)}
    ${ship}${isSpare ? '' : boxRow(r)}${(!isSpare && window.Flow) ? Flow.returnRow(r) : ''}
    ${sparesBox}
    ${hair}
    ${actions}${!isSpare && depositWaiting(r) ? `<div class="ohint">${lang === 'th' ? 'กำลังโอนคืนมัดจำค่ะ' : 'Your deposit refund is on its way'}</div>` : ''}${!isSpare && refundPending(r) ? refundLine() : ''}
  </div>`;
}
// [อุดรู 2026-12] ในกล่องมี + รูปก่อนส่ง (หลักฐานก่อนส่ง ship_evidence · lloop PR #148)
//   แสดงเมื่อ my_rentals ส่ง ship_pieces / ship_photo มา (ระบบคุมด้วยสวิตช์ ship_evidence) · ไม่มีข้อมูล = ไม่โชว์
function boxRow(r) {
  if (holesCfg().boxList === false || !r) return '';
  const pieces = (Array.isArray(r.ship_pieces) ? r.ship_pieces : Array.isArray(r.pieces) ? r.pieces : []).map(x => String(x || '').trim()).filter(Boolean);
  const photo = r.ship_photo || (Array.isArray(r.ship_photos) && r.ship_photos[0]) || '';
  if (!pieces.length && !photo) return '';
  const th = lang === 'th';
  return `<div class="obox"><div data-irow style="display:flex;align-items:center;gap:6px">${th ? 'ในกล่องมี' : 'In the box'}${infoI('นับชิ้นตอนรับชุดได้เลยค่ะ ครบตามนี้\nรูปนี้ถ่ายก่อนแพ็ก ไว้เทียบตอนรับคืน', 'Count the pieces when it arrives\nThis photo was taken before packing')}</div>`
    + (pieces.length ? `<ul>${pieces.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : '')
    + (photo ? `<img src="${esc(photo)}" alt="${th ? 'รูปก่อนส่ง' : 'Before shipping'}" loading="lazy" onerror="this.remove()">` : '') + '</div>';
}
function toggleSpares(id) {
  const el = document.getElementById(id); if (!el) return;
  const caret = document.getElementById(id + '-caret');
  const opening = el.hasAttribute('hidden');
  if (opening) { el.removeAttribute('hidden'); if (caret) caret.style.transform = 'rotate(180deg)'; }
  else { el.setAttribute('hidden', ''); if (caret) caret.style.transform = ''; }
}
// บันทึก "งานอะไร" ของออเดอร์ (occasion) — แตะเพื่อพิมพ์/แก้ แล้วเซฟผ่าน gateway
async function editOrderOccasion(rentalId) {
  const r = _myRentals.find(x => x.rental_id === rentalId); if (!r) return;
  const th = lang === 'th';
  const v = prompt(th ? 'ใส่ชุดนี้ไปงานอะไรคะ? (เช่น งานแต่งเพื่อน, รับปริญญา)' : 'What event is this look for?', r.occasion || '');
  if (v === null) return;                         // กดยกเลิก
  const occ = v.trim().slice(0, 80);
  const res = await window.API.setRentalOccasion(rentalId, occ);
  if (!res || !res.ok) { toast(th ? 'บันทึกไม่สำเร็จ ลองใหม่นะคะ' : 'Save failed'); return; }
  r.occasion = occ || null; r.occasion_own = occ || null;   // อัปเดต state ในมือ แล้ววาดใหม่
  drawOrders();
  toast(occ ? (th ? 'บันทึกงานแล้วค่ะ' : 'Saved') : (th ? 'ลบบันทึกแล้วค่ะ' : 'Cleared'));
}
// ===== ยกเลิก / เลื่อน / ต่อเวลา (ลูกค้าทำเอง — ผ่าน gateway ที่เช็ค ownership) =====
function _isYmd(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s); }
// ยกเลิก: บอกกติกาสั้น ๆ ก่อน · ยกเลิกทันเวลาเลือกได้ว่ารับเครดิตเต็ม หรือรับเงินโอนคืนบางส่วน
// หลังยกเลิกบอกตามจริง: เครดิตเข้าทันที ส่วนเงินโอนคืนและมัดจำ โอนให้หลังลูกค้าส่งเลขบัญชีในแชต
let _cancel = null;   // { rentalId, code, name }
async function orderCancel(rentalId) {
  if (!rentalId) return;
  if (!flowFix()) return orderCancelOld(rentalId);
  const TH = lang === 'th', baht = n => '฿' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const r = _myRentals.find(x => x.rental_id === rentalId) || {};
  let qc = null, qm = null;
  try { [qc, qm] = await Promise.all([window.API.quoteCancellation(rentalId, true), window.API.quoteCancellation(rentalId, false), loadExtras(true)]); } catch (e) { console.warn(e); }
  if (!qc || qc.error) return orderCancelOld(rentalId);   // ถามกติกาไม่ได้ → ใช้หน้ายืนยันแบบเดิม
  _cancel = { rentalId, code: r.code || '', name: r.name || '' };
  const unpaid = r.status === 'hold' || r.status === 'expired';
  const credit = Number(qc.rental_refund) || 0, pct = Number(qc.rental_refund_pct);
  const cash = qm && !qm.error && qm.method === 'cash' ? (Number(qm.rental_refund) || 0) : 0, cashPct = qm ? Number(qm.rental_refund_pct) : NaN;
  const dep = Number(qc.deposit_refund) || 0;
  const early = Number(qc.notice_days) >= Number(qc.free_days);
  const pc = v => (Number.isFinite(v) && v > 0 ? ` (${Math.round(v)}%)` : '');
  const rule = unpaid ? (TH ? 'รายการนี้ยังไม่ได้โอนค่ะ' : 'Nothing has been paid yet')
    : early && cash > 0 ? (TH ? 'เลือกวิธีรับค่าเช่าคืนค่ะ' : 'Choose how to get your rental fee back')
    : credit > 0 ? (TH ? `ค่าเช่าคืนเป็นเครดิต ${baht(credit)}${pc(pct)}` : `Your rental fee comes back as ${baht(credit)}${pc(pct)} credit`)
    : (TH ? 'ยืนยันยกเลิกการเช่านี้ได้เลยค่ะ' : 'You can cancel this rental now');
  const acct = refundText();   // มีบัญชีรับเงินคืนแล้ว บอกปลายทางเลย ไม่ต้องส่งเลขในแชต
  const depLine = !unpaid && dep > 0 && acct ? (TH ? `มัดจำ ${baht(dep)} โอนคืนเข้า ${esc(acct)}` : `Your ${baht(dep)} deposit goes back to ${esc(acct)}`)
    : !unpaid && dep > 0 ? (TH ? `มัดจำ ${baht(dep)} โอนคืนเข้าบัญชี` : `Your ${baht(dep)} deposit is transferred back`) + infoI('ส่งเลขบัญชีในแชต LINE หลังยกเลิก แล้วเราโอนคืนให้ค่ะ', 'Send a bank account in the LINE chat after cancelling and we transfer it back') : '';
  const twoWay = !unpaid && early && cash > 0 && credit > 0;
  closeOrders(); closePayConfirm();
  const ov = document.createElement('div');
  ov.id = 'payConfirmOverlay'; ov.className = 'payov';
  ov.onclick = (ev) => { if (ev.target === ov) closePayConfirm(); };
  ov.innerHTML = `<div class="paysheet" role="dialog" aria-modal="true">
    <button class="psx" onclick="closePayConfirm()" aria-label="${TH ? 'ปิด' : 'Close'}">×</button>
    <div class="ps-ok">${TH ? 'ยกเลิกการเช่า' : 'Cancel this rental'}</div>
    <div class="ps-sub">${esc(r.name || '')}${r.use_date ? ` · ${TH ? 'วันรับ' : 'Day 1'} ${fmtDay(r.use_date)}` : ''}</div>
    <div id="cancelBody">
      <div class="ps-note">${rule}${depLine ? `<br>${depLine}` : ''}</div>
      ${twoWay ? `<button class="ps-go" onclick="confirmCancel(true)">${TH ? `ยกเลิก รับเครดิต ${baht(credit)}${pc(pct)}` : `Cancel, get ${baht(credit)}${pc(pct)} credit`}</button>
        <div class="ps-sub">${TH ? 'เครดิตเข้ากระเป๋าทันที' : 'Credit lands in your wallet right away'}</div>
        <button class="ps-go ps-go2" onclick="confirmCancel(false)">${TH ? `ยกเลิก รับเงินโอนคืน ${baht(cash)}${pc(cashPct)}` : `Cancel, get ${baht(cash)}${pc(cashPct)} by transfer`}</button>
        <div class="ps-sub">${acct ? (TH ? `โอนคืนเข้า ${esc(acct)}` : `Refund goes to ${esc(acct)}`) : TH ? 'โอนคืนหลังส่งเลขบัญชีในแชต LINE' : 'Transferred once you send a bank account in the LINE chat'}</div>`
      : `<button class="ps-go" onclick="confirmCancel(true)">${TH ? 'ยืนยันยกเลิก' : 'Confirm cancellation'}</button>`}
      <div class="ps-sub" id="cancelMsg"></div>
      ${emergencyBtn(rentalId, early)}
      <button class="ps-2" onclick="closePayConfirm();openOrders()">${TH ? 'ไม่ยกเลิก กลับไปออเดอร์ของฉัน' : 'Keep my booking'}</button>
    </div>
  </div>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
}
async function confirmCancel(asCredit) {
  if (!_cancel) return;
  const TH = lang === 'th', baht = n => '฿' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const body = $('#cancelBody'), msg = $('#cancelMsg');
  if (body) body.querySelectorAll('button').forEach(b => { b.disabled = true; });
  if (msg) { msg.className = 'ps-sub'; msg.textContent = TH ? 'กำลังยกเลิก' : 'Cancelling'; }
  let res = null;
  try { res = await window.API.cancelRental(_cancel.rentalId, asCredit); } catch (e) { console.warn(e); }
  if (!res || !res.ok) {
    if (body) body.querySelectorAll('button').forEach(b => { b.disabled = false; });
    if (msg) { msg.className = 'ps-sub ps-warn'; msg.textContent = TH ? 'ยังยกเลิกไม่สำเร็จค่ะ กดอีกครั้ง หรือทักทีมในแชตได้เลยนะคะ' : 'That did not go through. Please try again or message our team'; }
    return;
  }
  const refund = Number(res.rental_refund) || 0, dep = Number(res.deposit_refund) || 0;
  const isCredit = res.method === 'credit', needBank = (!isCredit && refund > 0) || dep > 0;
  if (isCredit && refund > 0) {
    CUSTOMER.credit_balance = (Number(CUSTOMER.credit_balance) || 0) + refund;
    if ($('#credit')) $('#credit').textContent = '฿' + Math.round(CUSTOMER.credit_balance);
  }
  const acct = refundText();
  const lines = acct ? [
    isCredit && refund > 0 ? (TH ? `เครดิต ${baht(refund)} เข้ากระเป๋าแล้วค่ะ` : `${baht(refund)} credit is in your wallet`) : '',
    !isCredit && refund > 0 ? (TH ? `ค่าเช่า ${baht(refund)} โอนคืนเข้า ${esc(acct)}` : `${baht(refund)} rental fee goes back to ${esc(acct)}`) : '',
    dep > 0 ? (TH ? `มัดจำ ${baht(dep)} โอนคืนเข้า ${esc(acct)}` : `${baht(dep)} deposit goes back to ${esc(acct)}`) : '',
  ].filter(Boolean) : [
    isCredit && refund > 0 ? (TH ? `เครดิต ${baht(refund)} เข้ากระเป๋าแล้วค่ะ` : `${baht(refund)} credit is in your wallet`) : '',
    !isCredit && refund > 0 ? (TH ? `ค่าเช่า ${baht(refund)} โอนคืนหลังได้รับเลขบัญชีค่ะ` : `${baht(refund)} rental fee is transferred once we have your bank account`) : '',
    dep > 0 ? (TH ? `มัดจำ ${baht(dep)} โอนคืนหลังได้รับเลขบัญชีค่ะ` : `${baht(dep)} deposit is transferred once we have your bank account`) : '',
  ].filter(Boolean);
  const chat = window.API.lineChat(TH ? `ขอส่งเลขบัญชีรับเงินคืน ${_cancel.code || _cancel.name}`.trim() : `Bank account for my refund ${_cancel.code || _cancel.name}`.trim());
  if (body) body.innerHTML = `<div class="ps-done"><b>${TH ? 'ยกเลิกให้แล้วค่ะ' : 'Your rental is cancelled'}</b>${lines.map(x => `<span>${x}</span>`).join('')}</div>
    ${needBank && _refund && !acct ? `<button class="ps-go" onclick="openRefundForm()">${TH ? 'กรอกบัญชีรับเงินคืน' : 'Add a refund account'}</button>` : ''}
    ${needBank && !acct ? `<a class="ps-line" href="${chat}" target="_blank" rel="noopener">${TH ? 'ส่งเลขบัญชีในแชต LINE ของ LLOOP' : 'Send your bank account in the LLOOP LINE chat'}</a>` : ''}
    <div class="ps-done" style="margin-top:6px"><button class="ps-2" onclick="closePayConfirm();openOrders()">${TH ? 'ดูออเดอร์ของฉัน' : 'View my order'}</button></div>`;
  _cancel = null;
}
async function orderCancelOld(rentalId) {
  if (!rentalId) return;
  let msg = lang ==='th'?'ยืนยันยกเลิกการเช่านี้ใช่ไหมคะ':'Cancel this rental?';
  try {
    const q = await window.API.quoteCancellation(rentalId, true);
    if (q && !q.error) {
      const rf = q.rental_refund||0, df = q.deposit_refund||0;
      const mth = q.method==='credit'?(lang==='th'?'เครดิต':'credit'):q.method==='cash'?(lang==='th'?'โอนเข้าบัญชี':'bank transfer'):'';
      msg = lang ==='th'
        ? `ยกเลิกการเช่านี้?\n• คืนค่าเช่า ฿${rf}${rf>0?` (${mth})`:''}\n• คืนมัดจำ ฿${df}`
        : `Cancel this rental?\n• Rental refund ฿${rf}${rf>0?` (${mth})`:''}\n• Deposit ฿${df}`;
    }
  } catch (e) { console.warn(e); }
  if (!confirm(msg)) return;
  const res = await window.API.cancelRental(rentalId, true);
  if (!res || !res.ok) { toast(lang ==='th'?'ยกเลิกไม่สำเร็จ ลองใหม่อีกครั้งนะคะ':'Cancel failed'); return; }
  toast(lang ==='th'?'ยกเลิกเรียบร้อย คืนเงินให้ตามนโยบายแล้วค่ะ':'Cancelled · refund on its way');
  openOrders();
}
// ===== ต่อเวลา — เลือกวันคืนใหม่จากปฏิทินว่าง (แทนการพิมพ์วันเอง) =====
let _extend = null;  // { rentalId, name, dueAt, booked:Set, pick, charge }
async function orderExtend(rentalId) {
  if (!rentalId) return;
  const r = _myRentals.find(x => x.rental_id === rentalId);
  if (!r || !r.garment_id || !r.due_at) { toast(lang ==='th'?'เปิดข้อมูลชุดไม่ได้ ลองรีเฟรชนะคะ':'Cannot load this piece'); return; }
  let ranges = [];
  try { ranges = await window.API.bookedRanges(r.garment_id, rentalId) || []; } catch (e) { /**/ }
  const booked = new Set();
  ranges.forEach(x => { let d = new Date(x.from_date+'T00:00:00'); const end = new Date(x.to_date+'T00:00:00');
    for (; d <= end; d.setDate(d.getDate()+1)) booked.add(_ymdLocal(d)); });
  _extend = { rentalId, name: r.name, dueAt: r.due_at, booked, pick: null, charge: null };
  _renderExtend();
  $('#reschedOverlay').classList.add('open'); document.body.style.overflow ='hidden';
  $('#reschedSheet').scrollTop = 0;
}
// ต่อจากวันคืนเดิม+1 ถึง to ต้องว่างต่อเนื่อง (ชุดอยู่กับเราต่อได้จริง)
function _extFree(to) {
  let d = _addDays(_extend.dueAt, 1);
  while (d <= to) { if (_extend.booked.has(d)) return false; d = _addDays(d, 1); }
  return true;
}
function _renderExtend() {
  const th = lang ==='th', S = _extend;
  const today = new Date(todayStr()+'T00:00:00');
  const minDate = _addDays(S.dueAt, 1);
  const dow = th ? ['อา','จ','อ','พ','พฤ','ศ','ส'] : ['S','M','T','W','T','F','S'];
  let cal = '';
  for (let mo = 0; mo < 3; mo++) {
    const base = new Date(today.getFullYear(), today.getMonth()+mo, 1);
    const monthName = base.toLocaleDateString(th?'th-TH':'en-US', { month:'long', year:'2-digit' });
    const first = base.getDay(), days = new Date(base.getFullYear(), base.getMonth()+1, 0).getDate();
    let cells = dow.map(d => `<span class="cdow">${d}</span>`).join('');
    for (let i = 0; i < first; i++) cells += `<span></span>`;
    for (let dn = 1; dn <= days; dn++) {
      const ds = `${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,'0')}-${String(dn).padStart(2,'0')}`;
      const ok = ds >= minDate && _extFree(ds);            // วันคืนใหม่ที่ต่อได้จริง
      const inSel = S.pick && ds > S.dueAt && ds <= S.pick;
      const cls = ds < minDate ? 'past' : ok ? 'free' : 'bk';
      const onclick = ok ? ` onclick="pickExtendDate('${ds}')"` : '';
      cells += `<span class="cday ${cls} ${inSel?'sel':''}"${onclick}>${dn}</span>`;
    }
    cal += `<div class="calmonth"><div class="calhd">${monthName}</div><div class="calgrid">${cells}</div></div>`;
  }
  let summary = '';
  if (S.pick) {
    const extraDays = Math.round((new Date(S.pick+'T00:00:00') - new Date(S.dueAt+'T00:00:00'))/86400000);
    const charge = S.charge == null ? (th?'กำลังคำนวณ…':'calculating…') : (S.charge > 0 ? `฿${S.charge}` : (th?'ฟรี':'free'));
    summary = `<div class="rsd-sum">${th?'คืนใหม่':'New return'} <b>${fmtDate(S.pick)}</b> <i>(+${extraDays} ${th?'วัน':'days'})</i> · ${th?'ค่าเช่าเพิ่ม':'extra'} <b>${charge}</b></div>`;
  }
  $('#reschedSheet').innerHTML = `
    <button class="close" onclick="closeExtend()">×</button>
    <div class="rsd-head">${th?'ต่อเวลาเช่า':'Extend rental'}</div>
    <div class="rsd-name">${S.name||''}</div>
    <div class="rsd-hint">${th?`คืนเดิม ${fmtDate(S.dueAt)}`:`Currently due ${fmtDate(S.dueAt)}`}</div>
    <div class="rsd-cal">${cal}</div>
    <div class="callegend"><span><i class="lfree"></i>${th?'ว่าง':'free'}</span><span><i class="lbk"></i>${th?'ไม่ว่าง':'booked'}</span></div>
    ${summary}
    <button class="rvsubmit" id="extGo" ${S.pick && S.charge!=null?'':'disabled'} onclick="confirmExtend()">${th?'ยืนยันต่อเวลา':'Confirm extension'}</button>`;
}
async function pickExtendDate(ds) {
  _extend.pick = ds; _extend.charge = null; _renderExtend();
  try {
    const q = await window.API.quoteExtension(_extend.rentalId, ds);
    if (q && q.error) {
      toast(q.error ==='unavailable'
        ? (lang ==='th'?'ชุดมีคิวจองต่อ ต่อถึงวันนี้ไม่ได้ค่ะ':'Not available · booked after this')
        : q.error ==='too_late' ? (lang ==='th'?'ต่อเวลาได้ก่อนถึงเวลาคืนค่ะ':'Extend before the return date')
        : q.error ==='must_be_later' ? (lang ==='th'?'ต้องเป็นวันหลังวันคืนเดิมค่ะ':'Must be after current return')
        : (lang ==='th'?'ต่อเวลาวันนี้ไม่ได้ค่ะ':'Cannot extend to this date'));
      _extend.pick = null; _renderExtend(); return;
    }
    if (q && !q.error) { _extend.charge = q.extra_charge || 0; _renderExtend(); }
  } catch (e) { _extend.charge = 0; _renderExtend(); }
}
function closeExtend() { $('#reschedOverlay').classList.remove('open'); document.body.style.overflow =''; _extend = null; const s = $('#reschedSheet'); if (s) s.innerHTML = ''; }
async function confirmExtend() {
  if (!_extend || !_extend.pick) return;
  const { rentalId, pick } = _extend;
  const btn = $('#extGo'); if (btn) { btn.disabled = true; btn.textContent = lang ==='th'?'กำลังต่อเวลา…':'Extending…'; }
  const res = await window.API.extendRental(rentalId, pick);
  if (!res || !res.ok) { toast(lang ==='th'?'ต่อเวลาไม่สำเร็จค่ะ':'Extend failed'); closeExtend(); return; }
  const ext = { title: _extend.name || '', date: pick };
  closeExtend();
  if (res.pending) {   // มีส่วนต่าง = วันคืนใหม่มีผลเมื่อชำระแล้ว
    showPayConfirm({ ...ext, ext: true, q: { rate: res.extra_charge, deposit: 0, shipping: 0, credit: 0, net: res.extra_charge } });
    return;
  }
  toast(lang ==='th'?'ต่อเวลาเรียบร้อยค่ะ':'Extended'); openOrders();
}
// ===== เลื่อนวัน — เลือกจากปฏิทินว่าง/ไม่ว่าง (แทนการพิมพ์วันเอง) =====
let _resched = null;  // { rentalId, garmentId, span, booked:Set, pick }
function _ymdLocal(dt) { return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`; }
function _addDays(ds, n) { const d = new Date(ds +'T00:00:00'); d.setDate(d.getDate()+n); return _ymdLocal(d); }
async function orderReschedule(rentalId) {
  if (!rentalId) return;
  const r = _myRentals.find(x => x.rental_id === rentalId);
  if (!r || !r.garment_id) { toast(lang ==='th'?'เปิดข้อมูลชุดไม่ได้ ลองรีเฟรชนะคะ':'Cannot load this piece'); return; }
  // ระยะเวลาเดิม (วันคืน − วันรับ) คงไว้ → เลือกแค่วันรับใหม่ ระบบเลื่อนวันคืนให้เอง
  const span = (r.use_date && r.due_at)
    ? Math.max(0, Math.round((new Date(r.due_at+'T00:00:00') - new Date(r.use_date+'T00:00:00'))/86400000))
    : Math.max(0, (r.rent_days||1) - 1);
  let ranges = [], info = null;
  // [19 ธ.ค. 69] เลื่อนได้ 1 ครั้ง ถึง 7 วันก่อนวันรับเดิม (reschedule_info) · ระบบยังไม่มี = null ใช้ทางเดิม
  const [rg, inf] = await Promise.all([
    window.API.bookedRanges(r.garment_id, rentalId).catch(() => []),
    window.API.rescheduleInfo ? window.API.rescheduleInfo(rentalId).catch(() => null) : Promise.resolve(null)]);
  ranges = rg || []; info = inf;
  const booked = new Set();
  ranges.forEach(x => { let d = new Date(x.from_date+'T00:00:00'); const end = new Date(x.to_date+'T00:00:00');
    for (; d <= end; d.setDate(d.getDate()+1)) booked.add(_ymdLocal(d)); });
  _resched = { rentalId, garmentId: r.garment_id, name: r.name, span, booked, pick: null, info, alts: null, clash: false };
  _renderResched();
  $('#reschedOverlay').classList.add('open'); document.body.style.overflow ='hidden';
  $('#reschedSheet').scrollTop = 0;
}
// ช่วง [from, from+span] ว่างทั้งช่วงไหม (ไม่ชนวันไม่ว่าง)
function _spanFree(from) {
  for (let i = 0; i <= _resched.span; i++) if (_resched.booked.has(_addDays(from, i))) return false;
  return true;
}
// กติกาเลื่อนวัน (ข้อความสั้น + i)
function _reschedRule(th, info) {
  const max = info && info.max, days = info && info.notice_days;
  const t = [max ? (th ? `เลื่อนวันได้ ${max} ครั้งต่อการจอง` : `You can reschedule ${max} time${max > 1 ? 's' : ''} per booking`) : '',
             days > 0 ? (th ? `เลื่อนได้ถึง ${days} วันก่อนวันรับชุด` : `Up to ${days} days before your start date`) : '',
             th ? 'ชุดต้องว่างวันใหม่ รวมเวลาส่งและซักให้คิวถัดไปค่ะ' : 'The dress must be free on the new dates, with time to ship and clean'].filter(Boolean);
  return t.join('\n');
}
function _renderResched() {
  const th = lang ==='th', S = _resched;
  const info = S.info;
  const head = `<button class="close" onclick="closeResched()">×</button>
    <div class="rsd-head">${th?'เลื่อนวันเช่า':'Reschedule'}</div>
    <div class="rsd-name">${esc(S.name||'')}</div>`;
  // เลื่อนไม่ได้แล้ว: บอกสั้น ๆ + i + ทางคุยกับทีม
  if (info && info.ok === false && ['limit_reached', 'too_late'].includes(info.reason)) {
    const msg = info.reason === 'limit_reached'
      ? (th ? 'การจองนี้ใช้สิทธิ์เลื่อนวันแล้วค่ะ' : 'This booking has used its reschedule')
      : (th ? 'ตอนนี้ใกล้วันรับชุดแล้วค่ะ' : 'Your start date is coming up soon');
    $('#reschedSheet').innerHTML = `${head}
      <div class="rsd-hint">${msg}${infoI(_reschedRule(true, info) + '\nเรื่องอื่นทักทีมในแชตได้เลยค่ะ', _reschedRule(false, info) + '\nFor anything else, message us on LINE')}</div>
      <a class="rvsubmit" style="display:block;text-align:center;text-decoration:none" href="${window.API.lineChat(th ? `สอบถามเรื่องวันเช่า ${S.name||''}` : `About my rental dates ${S.name||''}`)}" target="_blank" rel="noopener">${th?'คุยกับทีม':'Message us'}</a>`;
    return;
  }
  const today = new Date(todayStr()+'T00:00:00');
  const dow = th ? ['อา','จ','อ','พ','พฤ','ศ','ส'] : ['S','M','T','W','T','F','S'];
  const canAlt = !!(info && window.API.rescheduleAlternatives);   // ระบบเสนอชุดอื่นได้ → วันที่ชุดนี้ไม่ว่างก็แตะได้
  let cal = '';
  for (let mo = 0; mo < 3; mo++) {
    const base = new Date(today.getFullYear(), today.getMonth()+mo, 1);
    const monthName = base.toLocaleDateString(th?'th-TH':'en-US', { month:'long', year:'2-digit' });
    const first = base.getDay(), days = new Date(base.getFullYear(), base.getMonth()+1, 0).getDate();
    let cells = dow.map(d => `<span class="cdow">${d}</span>`).join('');
    for (let i = 0; i < first; i++) cells += `<span></span>`;
    for (let dn = 1; dn <= days; dn++) {
      const ds = `${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,'0')}-${String(dn).padStart(2,'0')}`;
      const past = dateMode(ds) !== 'ok';                 // พัสดุส่งไม่ทัน = เลือกไม่ได้
      const ok = !past && _spanFree(ds);                  // วันเริ่มที่จองทั้งช่วงได้
      const inSel = S.pick && ds >= S.pick && ds <= _addDays(S.pick, S.span);
      const cls = past ? 'past' : ok ? 'free' : 'bk';
      const onclick = ok ? ` onclick="pickReschedDate('${ds}')"` : (!past && canAlt ? ` onclick="pickReschedDate('${ds}',true)" style="cursor:pointer"` : '');
      cells += `<span class="cday ${cls} ${inSel?'sel':''}"${onclick}>${dn}</span>`;
    }
    cal += `<div class="calmonth"><div class="calhd">${monthName}</div><div class="calgrid">${cells}</div></div>`;
  }
  let summary = '';
  if (S.pick) {
    const to = _addDays(S.pick, S.span);
    summary = `<div class="rsd-sum">${th?'รับ':'Use'} <b>${fmtDate(S.pick)}</b> · ${th?'คืน':'Return'} <b>${fmtDate(to)}</b> <i>(${S.span+1} ${th?'วัน':'days'})</i></div>`;
    // ยอดก่อนกดยืนยัน (ร่าง 18 ธ.ค. 69) · ยังไม่ได้ยอด = ไม่โชว์อะไร
    const q = S.quote && S.quote.pick === S.pick ? S.quote : null;
    if (q) {
      const pay = Number(q.fee||0) + Number(q.extra_charge||0);
      const left = Number(q.times_left);
      summary += `<div class="rsd-quote">${pay > 0
        ? (th ? `ชำระเพิ่ม <b>฿${pay.toLocaleString()}</b>` : `Pay <b>฿${pay.toLocaleString()}</b> more`)
          + infoI(`${Number(q.fee) > 0 ? `ค่าเลื่อน ฿${Number(q.fee).toLocaleString()} ` : ''}${Number(q.extra_charge) > 0 ? `ส่วนต่างค่าเช่า ฿${Number(q.extra_charge).toLocaleString()} ` : ''}เลื่อนล่วงหน้า ${q.free_days} วันขึ้นไป ไม่มีค่าเลื่อนค่ะ`,
                  `Reschedule ${q.free_days}+ days ahead has no fee`)
        : (th ? 'เลื่อนรอบนี้ <b>ฟรี</b>' : 'This change is <b>free</b>')}${left >= 0 && !(info && info.ok && info.left != null) ? `<span class="rsd-left">${th ? `เลื่อนได้อีก ${left} ครั้ง` : `${left} more changes left`}</span>` : ''}</div>`;
    }
  }
  // วันนั้นชุดนี้ไม่ว่าง → ชุดอื่นที่ว่าง (ไซส์เดียวกันก่อน ราคาใกล้กัน)
  let alts = '';
  if (S.clash) {
    if (S.alts === null) alts = `<div class="rsd-hint" style="margin-top:12px">${th?'กำลังหาชุดที่ว่างวันนั้น':'Finding dresses free on those dates'}</div>`;
    else if (!S.alts.length) alts = `<div class="rsd-hint" style="margin-top:12px">${th?'เลือกวันสีเขียวได้เลยค่ะ':'Pick a green date'}${infoI('วันนั้นยังไม่มีชุดใกล้เคียงที่ว่างค่ะ', 'No similar dress is free on those dates yet')}</div>`;
    else alts = `<div class="rsd-hint" style="margin-top:12px">${th?'วันนั้นมีชุดเหล่านี้ว่างค่ะ':'These dresses are free on those dates'}${infoI('ไซส์เดียวกันก่อน ราคาใกล้กัน\nเลือกแล้วระบบเปลี่ยนชุดให้ในการจองเดิม', 'Same size first, similar price\nWe swap it into your booking')}</div>`
      + S.alts.map(a => `<button type="button" class="ps-pick" style="width:100%;display:flex;align-items:center;gap:10px;text-align:left;margin-top:8px" onclick="confirmResched('${esc(a.code).replace(/'/g, '')}')">
          ${a.photo ? `<img src="${esc(a.photo)}" alt="" loading="lazy" style="width:44px;height:58px;object-fit:cover;border-radius:6px">` : ''}
          <span style="flex:1"><b>${esc(a.name || a.code)}</b><i style="display:block;font-style:normal;font-size:12px;color:#7C7361">${a.size ? (th ? 'ไซส์ ' : 'Size ') + esc(a.size) : ''}${Number(a.extra) > 0 ? (th ? ` · ส่วนต่าง +฿${Math.round(a.extra)}` : ` · +฿${Math.round(a.extra)}`) : ''}</i></span>
          <em style="font-style:normal">${th?'เลือก':'Choose'}</em></button>`).join('');
  }
  const left = info && info.ok && info.left != null
    ? `<div class="rsd-hint">${th ? `เลื่อนได้อีก ${info.left} ครั้ง` : `${info.left} reschedule${info.left === 1 ? '' : 's'} left`}${infoI(_reschedRule(true, info), _reschedRule(false, info))}</div>` : '';
  $('#reschedSheet').innerHTML = `${head}
    <div class="rsd-hint">${th?'เลือกวันรับใหม่':'Pick a new start date'}${infoI('วันคืนเลื่อนตามให้อัตโนมัติค่ะ', 'The return date moves with it')}</div>
    ${left}
    <div class="shipnote">${th ? `พัสดุถึงทันใช้ตั้งแต่ <b>${fmtDay(shipDates().parcel)}</b>` : `Parcels arrive in time from <b>${fmtDay(shipDates().parcel)}</b>`}</div>
    <div class="rsd-cal">${cal}</div>
    <div class="callegend"><span><i class="lfree"></i>${th?'ว่าง':'free'}</span><span><i class="lbk"></i>${canAlt ? (th?'แตะดูชุดอื่นที่ว่าง':'tap for other dresses') : (th?'ไม่ว่าง':'booked')}</span></div>

    ${summary}
    ${alts}
    ${S.clash ? '' : `<button class="rvsubmit" id="rsdGo" ${S.pick?'':'disabled'} onclick="confirmResched()">${th?'ยืนยันเลื่อนวัน':'Confirm reschedule'}</button>`}`;
}
async function _loadReschedAlts() {
  const S = _resched; if (!S || !S.pick) return;
  const pick = S.pick;
  S.clash = true; S.alts = null; _renderResched();
  const items = await window.API.rescheduleAlternatives(S.rentalId, pick, _addDays(pick, S.span));
  if (_resched !== S || S.pick !== pick) return;   // ลูกค้าเปลี่ยนวันระหว่างรอ
  S.alts = items || []; _renderResched();
}
function pickReschedDate(ds, clash) {
  _resched.pick = ds; _resched.clash = false; _resched.alts = null; _resched.quote = null;
  if (clash) return _loadReschedAlts();
  _renderResched();
  // ยอดก่อนกดยืนยัน (#184, CONFIG.TRUST.reschedQuote) · ปิดอยู่หรือระบบยังไม่มี = ไม่โชว์ยอด
  if (!trustCfg().reschedQuote || !window.API.quoteReschedule) return;
  const S = _resched;
  window.API.quoteReschedule(S.rentalId, ds, _addDays(ds, S.span)).then(q => {
    if (q && _resched === S && S.pick === ds && !S.clash) { S.quote = { ...q, pick: ds }; _renderResched(); }
  });
}
function closeResched() { $('#reschedOverlay').classList.remove('open'); document.body.style.overflow =''; _resched = null; const s = $('#reschedSheet'); if (s) s.innerHTML = ''; }
async function confirmResched(newCode) {
  if (!_resched || !_resched.pick) return;
  const { rentalId, pick, span } = _resched;
  const to = _addDays(pick, span);
  const btn = $('#rsdGo'); if (btn) { btn.disabled = true; btn.textContent = lang ==='th'?'กำลังเลื่อน…':'Rescheduling…'; }
  const res = await window.API.rescheduleRental(rentalId, pick, to, newCode || null);
  if (!res || !res.ok) {
    const er = res && res.error;
    const clash = er ==='date_unavailable'|| er ==='new_garment_unavailable';
    // ชุดไม่ว่างวันนั้น (รวมเวลาส่งและซักให้คิวถัดไป) → เสนอชุดอื่นที่ว่างแทน
    if (clash && _resched && _resched.info && window.API.rescheduleAlternatives) { toast(lang ==='th'?'วันนั้นมีชุดอื่นว่างค่ะ':'Other dresses are free that day'); return _loadReschedAlts(); }
    if ((er ==='limit_reached' || er ==='too_late') && _resched) {
      _resched.info = Object.assign({}, _resched.info || {}, { ok: false, reason: er }, res.data || {});
      return _renderResched();
    }
    const m = clash ? (lang ==='th'?'เลือกวันสีเขียวได้เลยค่ะ':'Pick a green date') : (lang ==='th'?'ลองอีกครั้งได้เลยค่ะ':'Please try again');
    toast(m);
    if (clash) { return orderReschedule(rentalId); }  // โหลดปฏิทินใหม่
    closeResched(); return;
  }
  closeResched();
  const xtra = (res.fee||0) + (res.extra_charge||0);
  toast(lang ==='th'?(xtra>0?`เลื่อนวันให้แล้ว ส่วนต่าง ฿${xtra} โอนได้เลยค่ะ`:'เลื่อนวันให้แล้ว ฟรีค่ะ'):(xtra>0?`Rescheduled · +฿${xtra}`:'Rescheduled')); openOrders();
}
// ===== เปลี่ยนชุดในวันเดิม (สัญญา 2026i ข้อ 19) =====
// รูปคู่ ชุดเดิม → ชุดใหม่ (เจ้าของ 21 ธ.ค. 69: เห็นรูปแล้วรู้ทันทีว่าหมายถึงชุดไหน)
function swapPair(old, neu) {
  const th = lang === 'th';
  const cell = (o, label) => `<figure class="swp-c${o ? '' : ' wait'}"><div class="swp-i">${o && o.photo ? `<img src="${esc(o.photo)}" alt="${esc(o.name || '')}">` : `<span>${o ? esc(o.name || '') : (th ? 'แตะเลือกด้านล่าง' : 'Pick below')}</span>`}</div><figcaption>${label}${o && o.name ? `<b>${esc(o.name)}</b>` : ''}</figcaption></figure>`;
  return `<div class="swp">${cell(old, th ? 'ชุดเดิม' : 'Now')}<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>${cell(neu, th ? 'ชุดใหม่' : 'New')}</div>`;
}
let _swap = null;   // { rentalId, r, items, pick }
async function openSwap(rentalId) {
  const r = _myRentals.find(x => x.rental_id === rentalId); if (!r) return;
  _swap = { rentalId, r, items: null, pick: null };
  _renderSwap();
  $('#reschedOverlay').classList.add('open'); document.body.style.overflow = 'hidden'; $('#reschedSheet').scrollTop = 0;
  const S = _swap, d = await window.API.swapOptions(rentalId);
  if (_swap !== S) return;
  S.items = d && d.ok && Array.isArray(d.items) ? d.items : [];
  _renderSwap();
}
function _renderSwap() {
  const th = lang === 'th', S = _swap, sheet = $('#reschedSheet'), baht = n => '฿' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const days = (_change && _change.notice_days) || 10;
  const more = a => Number(a.amount) > 0 ? `+${baht(a.amount)}` : (th ? 'ไม่มีจ่ายเพิ่ม' : 'No extra');
  const top = sheet.scrollTop;
  const list = S.items === null ? `<div class="rsd-hint">${th ? 'กำลังหาชุดที่ว่างวันนั้น' : 'Finding dresses free on your dates'}</div>`
    : !S.items.length ? `<div class="rsd-hint">${th ? 'ทักทีมในแชต เราช่วยหาชุดให้ค่ะ' : 'Message us and we will find one for you'}</div>
      <a class="rvsubmit" style="display:block;text-align:center;text-decoration:none" href="${window.API.lineChat(th ? `ขอเปลี่ยนชุด ${S.r.name || ''}` : `Swap my dress ${S.r.name || ''}`)}" target="_blank" rel="noopener">${th ? 'คุยกับทีม' : 'Message us'}</a>`
    : S.items.map((a, i) => `${S.items.some(x => x.same_color) && (i === 0 || !!a.same_color !== !!S.items[i - 1].same_color) ? `<div class="swp-h">${a.same_color ? (th ? 'สีเดียวกัน' : 'Same colour') : (th ? 'สีอื่น' : 'Other colours')}</div>` : ''}<button type="button" class="ps-pick" aria-pressed="${S.pick === i}" style="${S.pick === i ? 'box-shadow:inset 0 0 0 1.5px var(--ink)' : ''}" onclick="pickSwap(${i})">
        ${a.photo ? `<img src="${esc(a.photo)}" alt="" loading="lazy" style="width:84px;height:112px;object-fit:cover;border-radius:8px;flex:0 0 auto">` : ''}
        <span style="flex:1"><b>${esc(a.name || a.code)}</b>${a.size ? `<i>${th ? 'ไซส์' : 'Size'} ${esc(a.size)}${a.same_size ? (th ? ' เท่าเดิม' : ', same as now') : ''}</i>` : ''}</span><em>${more(a)}</em></button>`).join('');
  const a = S.pick != null ? S.items[S.pick] : null;
  const part = a ? [Number(a.extra) > 0 ? `${th ? 'ค่าเช่าส่วนต่าง' : 'Rental difference'} ${baht(a.extra)}` : '', Number(a.deposit_extra) > 0 ? `${th ? 'มัดจำเพิ่ม' : 'Extra deposit'} ${baht(a.deposit_extra)}${infoI('มัดจำคิดตามราคาช็อปของชุดใหม่\nคืนหลังเราตรวจชุดค่ะ', 'The deposit follows the new dress retail price\nIt comes back after we check the dress')}` : ''].filter(Boolean).join(' · ') : '';
  sheet.innerHTML = `<button class="close" onclick="closeResched()">×</button>
    <div class="rsd-head">${th ? 'เปลี่ยนชุด' : 'Swap dress'}</div>
    <div class="rsd-name">${th ? 'วันใช้' : 'Day 1'} ${fmtDate(S.r.use_date)}</div>
    ${swapPair({ name: S.r.name, photo: orderPhoto(S.r) }, S.pick != null ? S.items[S.pick] : null)}
    <div class="rsd-hint">${th ? 'ชุดที่ว่างในวันของคุณ' : 'Free on your dates'}${infoI(`เปลี่ยนได้ 1 ครั้ง ก่อนวันใช้ ${days} วัน\nชุดค่าเช่าสูงกว่า จ่ายเฉพาะส่วนต่าง\nชุดค่าเช่าต่ำกว่า เปลี่ยนได้เลยในราคาเดิม`, `One swap, up to ${days} days before day 1\nA dearer dress: pay the difference only\nA lower priced dress: swap at your current price`)}</div>
    ${list}
    ${a ? `<div style="position:sticky;bottom:-28px;background:#FBF7EE;padding:12px 0 28px;margin-bottom:-28px">${part ? `<div class="rsd-sum">${part}</div>` : ''}
      <button class="rvsubmit" id="swapGo" onclick="confirmSwap()">${Number(a.amount) > 0 ? (th ? `เปลี่ยนเป็นชุดนี้ โอนเพิ่ม ${baht(a.amount)}` : `Swap and pay ${baht(a.amount)}`) : (th ? 'เปลี่ยนเป็นชุดนี้' : 'Swap to this dress')}</button></div>` : ''}`;
  sheet.scrollTop = top;
}
function pickSwap(i) { if (!_swap) return; _swap.pick = i; _renderSwap(); }
async function confirmSwap() {
  const S = _swap; if (!S || S.pick == null) return;
  const th = lang === 'th', a = S.items[S.pick], btn = $('#swapGo');
  if (btn) { btn.disabled = true; btn.textContent = th ? 'กำลังเปลี่ยน' : 'Swapping'; }
  const res = await window.API.swapRental(S.rentalId, a.code);
  if (!res || !res.ok) {
    // [22 ธ.ค. 69 · audit fix 7] มีคำขอเหตุฉุกเฉินรอทีมตรวจ = เปลี่ยนชุดไม่ได้ชั่วคราว
    if (res && res.error === 'emergency_open') { closeResched(); _swap = null; return toast(th ? 'ทีมกำลังดูคำขอเหตุฉุกเฉินของคุณอยู่ค่ะ รอผลก่อนนะคะ' : 'Our team is reviewing your request. Please wait for the result'); }
    toast(res && res.error === 'new_garment_unavailable' ? (th ? 'ชุดนี้เพิ่งมีผู้จอง เลือกชุดอื่นได้เลยค่ะ' : 'Just booked. Please pick another') : (th ? 'ลองอีกครั้งได้เลยค่ะ' : 'Please try again'));
    return openSwap(S.rentalId);
  }
  closeResched(); _swap = null;
  if (res.pending) return showPayConfirm({ title: res.name || a.name, date: S.r.use_date, ext: 'swap', pics: swapPair({ name: S.r.name, photo: orderPhoto(S.r) }, a), q: { rate: Number(res.extra) || 0, deposit: Number(res.deposit_extra) || 0, shipping: 0, credit: 0, net: Number(res.extra_charge) } });
  toast(th ? 'เปลี่ยนชุดให้แล้วค่ะ' : 'Dress swapped'); openOrders();
}
// ===== เหตุฉุกเฉิน (สัญญา 2026i ข้อ 18.4) · ขึ้นเฉพาะตอนเหลือน้อยกว่ากำหนด (มากกว่านั้น ยกเลิกได้เครดิตเต็มอยู่แล้ว) =====
function emergencyBtn(rentalId, early) {
  const ch = changeOf(rentalId), r = _myRentals.find(x => x.rental_id === rentalId);
  if (!ch || early || !r || r.status !== 'reserved' || !(window.Flow && Flow.emergencySend)) return '';
  const th = lang === 'th';
  if (ch.emergency === 'open') return `<div class="ps-sub">${th ? 'ทีมกำลังตรวจคำขอของคุณค่ะ' : 'Our team is reviewing your request'}</div>`;
  return `<button class="ps-2" onclick="openEmergency('${rentalId}')">${th ? 'มีเหตุฉุกเฉินทางครอบครัวหรือสุขภาพ' : 'Family or health emergency'}</button>`;
}
let _emg = null;   // { ids:[], reason }
function openEmergency(rentalId) {
  const th = lang === 'th', body = $('#cancelBody'), ch = changeOf(rentalId); if (!body || !ch) return;
  // จองหลายชุดในออเดอร์เดียว = เลือกไว้ให้ทุกชุด แตะเอาออกได้
  const mates = _myRentals.filter(x => x.status === 'reserved' && (x.role || 'primary') !== 'backup' && (x.rental_id === rentalId || (ch.group && (changeOf(x.rental_id) || {}).group === ch.group)));
  _emg = { ids: mates.map(x => x.rental_id), reason: null };
  const title = document.querySelector('#payConfirmOverlay .ps-ok'); if (title) title.textContent = th ? 'แจ้งเหตุฉุกเฉิน' : 'Tell us what happened';
  body.innerHTML = `<div class="ps-note">${th ? 'ขอให้ทุกอย่างผ่านไปด้วยดีนะคะ' : 'We hope everything will be alright'}</div>
    ${mates.length > 1 ? mates.map(x => `<label class="ps-pick">${orderPhoto(x) ? `<img src="${esc(orderPhoto(x))}" alt="" style="width:54px;height:72px;object-fit:cover;border-radius:6px;flex:0 0 auto">` : ''}<span style="flex:1"><b>${esc(x.name || x.code)}</b></span><input type="checkbox" checked onchange="emgDress('${x.rental_id}',this.checked)"></label>`).join('') : ''}
    <button type="button" class="ps-pick" data-emg="family" onclick="emgReason('family')"><span><b>${th ? 'ครอบครัวใกล้ชิดเสียชีวิต' : 'Loss of a close family member'}</b></span></button>
    <button type="button" class="ps-pick" data-emg="hospital" onclick="emgReason('hospital')"><span><b>${th ? 'ผู้เช่าเข้าโรงพยาบาล' : 'The renter is in hospital'}</b></span></button>
    <label class="ps-up" id="emgUp" style="display:none"><input type="file" accept="image/*" hidden onchange="sendEmergency(this)"><span>${th ? 'แนบรูปเอกสาร 1 รูป' : 'Attach one document photo'}</span></label>
    <div class="ps-sub" id="emgMsg">${th ? 'ค่าเช่าคืนเป็นเครดิต 100% มัดจำคืนเต็มจำนวน' : '100% rental credit and your full deposit back'}${infoI('ใช้เอกสารเพื่อตรวจคำขอนี้เท่านั้น\nทีมที่รับผิดชอบเปิดดูได้เท่านั้น ลบภายใน 30 วันหลังแจ้งผล\nการแนบรูปถือว่ายินยอมให้ตรวจเอกสารค่ะ', 'We use the document only to review this request\nOnly the responsible team can open it, deleted within 30 days of the result\nAttaching it means you agree to this review')}</div>
    <button class="ps-2" onclick="closePayConfirm();openOrders()">${th ? 'กลับไปออเดอร์ของฉัน' : 'Back to my orders'}</button>`;
}
function emgDress(id, on) { if (!_emg) return; _emg.ids = _emg.ids.filter(x => x !== id); if (on) _emg.ids.push(id); }
function emgReason(k) {
  if (!_emg) return; _emg.reason = k;
  document.querySelectorAll('[data-emg]').forEach(b => { b.style.boxShadow = b.dataset.emg === k ? 'inset 0 0 0 1.5px var(--ink)' : ''; b.setAttribute('aria-pressed', b.dataset.emg === k); });
  const up = $('#emgUp'); if (up) up.style.display = '';
}
async function sendEmergency(input) {
  const file = input.files && input.files[0]; input.value = '';
  const th = lang === 'th', msg = $('#emgMsg'), up = $('#emgUp');
  if (!file || !_emg || !_emg.reason) return;
  if (!_emg.ids.length) { if (msg) msg.textContent = th ? 'เลือกชุดก่อนนะคะ' : 'Pick a dress first'; return; }
  if (up) up.classList.add('busy'); if (msg) msg.textContent = th ? 'กำลังส่ง' : 'Sending';
  const res = await Flow.emergencySend(file, _emg.ids, _emg.reason);
  if (!res || !(res.ok || res.reason === 'already')) {
    if (up) up.classList.remove('busy');
    if (msg) msg.innerHTML = `${th ? 'ลองส่งอีกครั้ง หรือ' : 'Please try again or '}<a href="${window.API.lineChat(th ? 'แจ้งเหตุฉุกเฉิน' : 'Emergency')}" target="_blank" rel="noopener" style="color:inherit">${th ? 'ทักทีมในแชต' : 'message us'}</a>`;
    return;
  }
  _emg = null;
  const body = $('#cancelBody');
  if (body) body.innerHTML = `<div class="ps-done"><b>${th ? 'ได้รับคำขอแล้วค่ะ' : 'Request received'}</b><span>${th ? 'ทีมตรวจแล้วแจ้งผลทาง LINE ค่ะ' : 'We will tell you the result on LINE'}</span></div>
    <button class="ps-2" onclick="closePayConfirm();openOrders()">${th ? 'ดูออเดอร์ของฉัน' : 'View my order'}</button>`;
}
function reRentByCode(code) {
  const g = GARMENTS.find(x => (x.code || x.id) === code || x.code === code);
  if (!g) { toast(lang ==='th'?'ชุดนี้ยังไม่เปิดให้เช่าในตอนนี้':'This piece is not available right now'); return; }
  closeOrders();
  openDetail(g.id);
}

// กลับไปจ่าย/ส่งสลิปสำหรับออเดอร์ที่ยังค้าง (hold)
// item = รายการจาก pending_payables (ยอดจริงของการจองนั้นจากระบบ) · others = จำนวนรายการอื่นที่ยังรอโอน
async function orderPay(rentalId, item, others) {
  const r = _myRentals.find(x => x.rental_id === rentalId);
  if (!r && !item) return;
  const n = v => Math.round(Number(v) || 0);
  closeOrders();
  const fix = flowFix() && window.Flow && Flow.payables;
  if (!fix) item = null;
  if (fix && !item && r) {
    // กดจากการ์ดออเดอร์: หายอดของการจองนี้จากระบบ (ตะกร้าเดียวกัน = ยอดเดียว) · ระบบยังไม่มี = ใช้ยอดแบบเดิม
    try {
      const items = await Flow.payables() || [];
      item = items.find(x => x.rental_id === rentalId) || items.find(x => r.order_group && x.order_group === r.order_group)
        || items.find(x => (x.codes || []).includes(r.code) && x.use_date === r.use_date) || null;
      if (item) others = items.length - 1;
    } catch (e) { item = null; }
  }
  const date = (item && item.use_date) || (r && r.use_date);
  const codes = item && Array.isArray(item.codes) && item.codes.length ? item.codes : [r && r.code];
  let o = savedPays().find(s => s.date === date && (s.codes || []).some(c => codes.includes(c)))
    || (r ? { title: r.name || r.code, date: r.use_date, q: payParts({ rate: r.price, deposit: r.deposit, shipping: r.shipping, total: n(r.price) + n(r.deposit) + n(r.shipping) }) } : null);
  if (item && n(item.amount) > 0 && (!o || n(o.q && o.q.net) !== n(item.amount))) {
    // ยอดที่เครื่องจำไว้ไม่ตรงกับระบบ → เชื่อระบบ แสดงยอดรวมของการจองนั้น
    const names = (item.names || []).filter(Boolean);
    o = { title: names.length > 2 ? (lang === 'th' ? `${names.length} ชุด` : `${names.length} dresses`) : (names.join(lang === 'th' ? ' และ ' : ' and ') || (r && (r.name || r.code)) || ''),
      date, q: { net: n(item.amount), flat: true }, mess: o && o.mess };
  }
  if (!o) { openOrders(); return; }
  const late = !!(fix && ((item && item.expired) || (r && r.status === 'expired')));
  showPayConfirm({ ...o, rentalId: (item && item.rental_id) || rentalId, late, others: fix ? (Number(others) || 0) : 0 });
}

// ===== ฟอร์มรีวิว (หลังคืนชุด) =====
let _reviewRental = null, _reviewRating = 0, _reviewFit = null, _reviewPhotos = [];
function openReview(rentalId, name) {
  _reviewRental = rentalId; _reviewRating = 0; _reviewFit = null; _reviewPhotos = [];
  $('#reviewSheet').innerHTML =`
    <button class="close" onclick="closeReview()">×</button>
    <div class="rvhead">${lang ==='th'?'รีวิวลุคนี้':'Review this look'}</div>
    <div class="rvname">${name ||''}</div>
    <div class="rvlabel">${lang ==='th'?'ให้กี่ดาว':'Your rating'}</div>
    <div class="rvstars" id="rvStars">${[1,2,3,4,5].map(n =>`<span class="rvstar" data-n="${n}" onclick="setReviewRating(${n})">★</span>`).join('')}</div>
    <div class="rvlabel">${lang ==='th'?'ความพอดี':'How did it fit'}</div>
    <div class="rvfit" id="rvFit">
      <button data-f="tight" onclick="setReviewFit('tight')">${lang ==='th'?'คับไป':'A bit tight'}</button>
      <button data-f="perfect" onclick="setReviewFit('perfect')">${lang ==='th'?'พอดี':'Perfect'}</button>
      <button data-f="loose" onclick="setReviewFit('loose')">${lang ==='th'?'หลวมไป':'A bit loose'}</button>
    </div>
    <div class="rvlabel">${lang ==='th'?'อยากเล่าเพิ่ม (ถ้ามี)':'Anything to add (optional)'}</div>
    <textarea id="rvComment" class="rvtext" rows="3" placeholder="${lang ==='th'?'ชอบตรงไหน ใส่ไปงานอะไร…':'What you loved, where you wore it…'}"></textarea>
    <div class="rvphotos">
      <div class="rvvtitle">${lang ==='th'?`แนบรูปที่ใส่จริง รับเครดิต +${photoCreditTxt()}`:`Add a photo wearing it earn ${photoCreditTxt()}`}</div>
      <div class="rvvhint">${lang ==='th'?'รูปจะแสดงในหน้าชุดค่ะ':'Your photo appears on the dress page'}</div>
      <input type="file" accept="image/*" multiple onchange="reviewPhotoUpload(this)">
      <div class="rvthumbs" id="rvThumbs"></div>
      <div class="rvvhint" id="rvPhotoMsg" role="status"></div>
    </div>
    <div class="rvvideo">
      <div class="rvvtitle" style="margin-bottom:10px">${lang ==='th'?'ทำคลิปรีวิว รับเครดิตเพิ่ม ฿120':'Post a video review earn ฿120 credit'}${infoI('โพสต์คลิปในโซเชียล แล้ววางลิงก์ที่นี่ค่ะ\nเครดิตเข้าหลังทีมตรวจคลิป', 'Post your clip on social media and paste the link here\nCredit is added after we review it')}</div>
      <select id="rvPlatform" class="rvtext"><option value="">${lang ==='th'?'เลือกแพลตฟอร์ม':'Platform'}</option><option>TikTok</option><option>Instagram</option><option>YouTube</option><option>Facebook</option><option>${lang ==='th'?'อื่น ๆ':'Other'}</option></select>
      <input id="rvVideo" class="rvtext" placeholder="${lang ==='th'?'ลิงก์คลิปรีวิว https://...':'Video link https://...'}">
      <textarea id="rvVideoText" class="rvtext" rows="2" placeholder="${lang ==='th'?'เล่าสั้น ๆ ว่าในคลิปพูดถึงอะไร':'Summarize what you said in the clip'}"></textarea>
    </div>
    <div class="rvvhint" id="rvMsg" role="status" style="text-align:center"></div>
    <button class="rvsubmit" id="rvSubmit" onclick="submitReview()">${lang ==='th'?'ส่งรีวิว':'Send review'}</button>`;
  $('#reviewOverlay').classList.add('open');
  document.body.style.overflow ='hidden';
  $('#reviewSheet').scrollTop = 0;
}
function closeReview() { $('#reviewOverlay').classList.remove('open'); document.body.style.overflow =''; }
function setReviewRating(n) {
  _reviewRating = n;
  document.querySelectorAll('#rvStars .rvstar').forEach(s => s.classList.toggle('on', +s.dataset.n <= n));
}
function setReviewFit(f) {
  _reviewFit = f;
  document.querySelectorAll('#rvFit button').forEach(b => b.classList.toggle('on', b.dataset.f === f));
}
// อัปรูปในรีวิว → เก็บ url + โชว์ thumb
// ย่อรูปรีวิวเป็น JPEG ด้านยาวไม่เกิน 1600 (รูปจากกล้องมือถือมักเกิน 5 MB ที่คลังรูปรับได้) · ย่อไม่ได้ = ใช้ไฟล์เดิม
function shrinkPhoto(file) {
  return new Promise(res => {
    const url = URL.createObjectURL(file), im = new Image();
    const done = out => { URL.revokeObjectURL(url); res(out || file); };
    im.onload = () => {
      try {
        const k = Math.min(1, 1600 / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(b => done(b ? new File([b], (file.name || 'photo').replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' }) : null), 'image/jpeg', 0.85);
      } catch (e) { done(null); }
    };
    im.onerror = () => done(null);
    im.src = url;
  });
}
let _reviewUploads = 0;   // รูปที่กำลังอัปโหลดอยู่ (ส่งรีวิวรอให้เสร็จก่อน)
async function reviewPhotoUpload(input) {
  if (flowFix()) {
    const picked = [...input.files]; input.value = '';
    const TH = lang === 'th', box = $('#rvThumbs'), pm = $('#rvPhotoMsg');
    if (!picked.length || !box) return;
    if (pm) pm.textContent = TH ? 'กำลังอัปโหลดรูป' : 'Uploading';
    let failed = 0;
    for (const f of picked) {
      const im = document.createElement('img'); im.src = URL.createObjectURL(f); im.className = 'rvthumb'; im.style.opacity = '.5'; box.appendChild(im);
      _reviewUploads++;
      let urls = [];
      try { urls = await window.API.uploadPhotos([await shrinkPhoto(f)]) || []; } catch (e) { urls = []; }
      _reviewUploads--;
      if (urls.length) { _reviewPhotos.push(...urls); im.style.opacity = ''; }
      else { failed++; im.remove(); }
    }
    if (pm) pm.textContent = failed ? (TH ? 'มีรูปที่ยังอัปโหลดไม่สำเร็จค่ะ เลือกรูปนั้นอีกครั้งได้เลยนะคะ' : 'A photo did not upload. Please pick it again') : '';
    return;
  }
  const files = [...input.files]; if (!files.length) return;
  files.forEach(f => { const im = document.createElement('img'); im.src = URL.createObjectURL(f); im.className = 'rvthumb'; $('#rvThumbs').appendChild(im); });
  try { const urls = await window.API.uploadPhotos(files); _reviewPhotos.push(...urls); } catch (e) { /**/ }
  input.value = '';
}
async function submitReview() {
  if (!_reviewRating) { toast(lang ==='th'?'ให้ดาวก่อนนะคะ':'Pick a star rating first'); return; }
  const comment = ($('#rvComment') && $('#rvComment').value || '').trim();
  const video = ($('#rvVideo') && $('#rvVideo').value || '').trim();
  if (flowFix()) {
    // ขอบคุณก็ต่อเมื่อระบบรับรีวิวจริง · ไม่สำเร็จ ฟอร์มยังอยู่ให้กดส่งอีกครั้ง
    const TH = lang === 'th', btn = $('#rvSubmit'), m = $('#rvMsg');
    const say = tx => { if (m) m.textContent = tx; };
    if (btn) { btn.disabled = true; btn.textContent = TH ? 'กำลังส่ง' : 'Sending'; }
    for (let i = 0; _reviewUploads > 0 && i < 150; i++) { say(TH ? 'รอรูปอัปโหลดสักครู่นะคะ' : 'Waiting for your photos'); await new Promise(r => setTimeout(r, 200)); }
    say('');
    let ok = false; const photos = !video && _reviewPhotos.length ? _reviewPhotos : null;
    try {
      if (video) {
        const platform = $('#rvPlatform') ? $('#rvPlatform').value : '';
        const vtext = ($('#rvVideoText') && $('#rvVideoText').value || '').trim();
        ok = ((await window.API.submitVideoReview(_reviewRental, _reviewRating, _reviewFit, comment, video, platform, vtext)) || {}).ok === true;
      } else {
        const r = await window.API.addReview(_reviewRental, _reviewRating, _reviewFit, comment, photos);
        ok = r != null && r !== 'not_found';
      }
    } catch (e) { console.warn(e); }
    if (CONFIG.USE_MOCK) ok = true;
    if (!ok) {
      if (btn) { btn.disabled = false; btn.textContent = TH ? 'ส่งรีวิว' : 'Send review'; }
      const tx = TH ? 'ยังส่งรีวิวไม่สำเร็จค่ะ กดส่งอีกครั้งได้เลยนะคะ' : 'That did not send. Please tap Send again';
      say(tx); toast(tx); return;
    }
    closeReview();
    toast(video ? (TH ? 'รับคลิปรีวิวแล้วค่ะ ตรวจเสร็จแล้วเพิ่มเครดิตให้นะคะ' : 'Got your video review. Credit is added once verified')
      : photos ? (TH ? `ขอบคุณที่แชร์รูปจริงนะคะ เพิ่มเครดิต ${photoCreditTxt()} ให้แล้วค่ะ` : `Thank you for sharing. ${photoCreditTxt()} credit added`)
      : (TH ? 'ขอบคุณสำหรับรีวิวนะคะ' : 'Thank you for your review'));
    return;
  }
  closeReview();
  if (video) {
    const platform = $('#rvPlatform') ? $('#rvPlatform').value : '';
    const vtext = ($('#rvVideoText') && $('#rvVideoText').value || '').trim();
    try { await window.API.submitVideoReview(_reviewRental, _reviewRating, _reviewFit, comment, video, platform, vtext); } catch (e) { console.warn(e); }
    toast(lang ==='th'?'รับคลิปรีวิวแล้ว! ตรวจสอบเสร็จจะเพิ่มเครดิตให้นะคะ':'Got your video review! Credit added once verified');
  } else {
    const photos = _reviewPhotos.length ? _reviewPhotos : null;
    try { await window.API.addReview(_reviewRental, _reviewRating, _reviewFit, comment, photos); } catch (e) { console.warn(e); }
    toast(photos
      ? (lang ==='th'?'ขอบคุณที่แชร์รูปจริงนะคะ เพิ่มเครดิต ฿15 ให้แล้วค่ะ':'Thank you for sharing! +฿15 credit added')
      : (lang ==='th'?'ขอบคุณสำหรับรีวิวนะคะ':'Thank you · you make our community stronger'));
  }
}
function animateCounts(root) {
  root.querySelectorAll('b[data-to]').forEach(el => {
    const to = +el.dataset.to, pre = el.dataset.prefix || '', dur = 1100;
    let start = null, raf = 0;
    const set = k => { const e = 1 - Math.pow(1 - k, 3); el.textContent = pre + Math.round(to * e).toLocaleString(); };
    function step(t) { if (start === null) start = t; const k = Math.min(1, (t - start) / dur); set(k); if (k < 1) raf = requestAnimationFrame(step); }
    raf = requestAnimationFrame(step);
    // กันกรณี rAF ถูก throttle (เช่นแท็บไม่ active) — การันตีเลขสุดท้ายเสมอ
    setTimeout(() => { cancelAnimationFrame(raf); set(1); }, dur + 250);
  });
}
function pickSeason(s) { pSeason = s; document.querySelectorAll('.seasonbtn').forEach(b => b.classList.toggle('active', b.dataset.s === s)); }
// ── ที่อยู่จัดส่ง: เติม ตำบล/อำเภอ/จังหวัด อัตโนมัติจากรหัสไปรษณีย์ ─────────────
let _thPostal = null, _thPostalLoading = null, _zipEntries = [];
function loadThPostal() {
  if (_thPostal) return Promise.resolve(_thPostal);
  if (_thPostalLoading) return _thPostalLoading;
  _thPostalLoading = fetch('th-postal.json')
    .then(r => r.ok ? r.json() : {})
    .then(d => { _thPostal = d || {}; return _thPostal; })
    .catch(() => { _thPostal = {}; return _thPostal; });
  return _thPostalLoading;
}
async function onZipInput() {
  const zi = $('#pZip'); if (!zi) return;
  let z = (zi.value || '').replace(/\D/g, '').slice(0, 5);
  if (zi.value !== z) zi.value = z;
  const sel = $('#pTambon'), am = $('#pAmphoe'), pv = $('#pProvince');
  if (z.length < 5) { _zipEntries = []; if (sel) sel.innerHTML = `<option value="">${lang==='th'?'  ใส่รหัสก่อน  ':'(enter code first)'}</option>`; if (am) am.value=''; if (pv) pv.value=''; return; }
  const db = await loadThPostal();
  _zipEntries = db[z] || [];   // [[province, amphoe, district], ...]
  if (!_zipEntries.length) {
    if (sel) sel.innerHTML = `<option value="">${lang==='th'?'ไม่พบรหัสนี้ พิมพ์ที่อยู่เองได้':'not found · type address above'}</option>`;
    if (am) am.value=''; if (pv) pv.value=''; return;
  }
  const multiAmphoe = new Set(_zipEntries.map(e => e[1])).size > 1;
  if (sel) {
    sel.innerHTML = `<option value="">${lang==='th'?'เลือกตำบล/แขวง':'select subdistrict'}</option>` +
      _zipEntries.map((e, i) => `<option value="${i}">${e[2]}${multiAmphoe ? ' · '+e[1] : ''}</option>`).join('');
  }
  if (_zipEntries.length === 1) { sel.value = '0'; onTambonPick(); }
  else if (!multiAmphoe) { if (am) am.value = _zipEntries[0][1]; if (pv) pv.value = _zipEntries[0][0]; }
}
function onTambonPick() {
  const sel = $('#pTambon'); if (!sel || sel.value === '') return;
  const e = _zipEntries[+sel.value]; if (!e) return;
  if ($('#pAmphoe')) $('#pAmphoe').value = e[1];
  if ($('#pProvince')) $('#pProvince').value = e[0];
}
function composeAddress() {
  const detail = ($('#pAddrDetail') ? $('#pAddrDetail').value : '').trim();
  const sel = $('#pTambon');
  const z = $('#pZip') ? ($('#pZip').value || '').trim() : '';
  let tambon = '';
  if (sel && sel.value !== '' && _zipEntries[+sel.value]) tambon = _zipEntries[+sel.value][2];
  const amphoe = $('#pAmphoe') ? $('#pAmphoe').value.trim() : '';
  const province = $('#pProvince') ? $('#pProvince').value.trim() : '';
  const loc = [tambon && ('ต.'+tambon), amphoe && ('อ.'+amphoe), province && ('จ.'+province), z]
    .filter(Boolean).join(' ');
  return loc ? [detail, loc].filter(Boolean).join('\n') : detail;
}
function closeProfile() { refundPadClear(); $('#pOverlay').classList.remove('open'); document.body.style.overflow =''; }
// ติ๊กยินยอมไว้แล้วกับบัญชีเดิม → ไม่ต้องติ๊กซ้ำในเครื่องนี้
function socialOkFor(v) { try { return !!v && localStorage.getItem('lloop_social_ok') === v; } catch (e) { return false; } }
// ข้อความใต้ช่องที่ยังขาด: เปิดหมวดที่พับอยู่ เลื่อนให้เห็น แล้วบอกตรงช่องนั้น (toast อย่างเดียวหายเร็วและมองไม่เห็นช่อง)
function profileNeed(inputId, msgId, text) {
  const el = $('#' + inputId), m = $('#' + msgId);
  const det = el && el.closest('details'); if (det) det.open = true;
  if (m) { m.textContent = text; m.classList.add('warn'); }
  if (el) { try { el.scrollIntoView({ behavior:'smooth', block:'center' }); el.focus({ preventScroll: true }); } catch (e) { /**/ } }
  toast(text);
}
async function saveProfile() {
  if (!requireCustomer('profile')) return;
  if (flowFix()) return saveProfileChecked();
  const TH = lang === 'th';
  const social = $('#pSocial') ? $('#pSocial').value.trim() : '';
  const socialOk = !!($('#pSocialOk') && $('#pSocialOk').checked);
  if ($('#pSocial') && !social) { toast(TH ? 'ใส่ Instagram หรือ Facebook ก่อนนะคะ' : 'Please add your Instagram or Facebook'); $('#pSocial').focus(); return; }
  if (social && !socialOk) { toast(TH ? 'ติ๊กยินยอมให้ทักส่วนตัวก่อนนะคะ' : 'Please tick the contact consent'); $('#pSocialOk').focus(); return; }
  // null-safe ทุกช่อง — ฟอร์มสั้น (onboard) ไม่ได้ render ทุกฟิลด์
  if ($('#pName')) CUSTOMER.name = $('#pName').value;
  if ($('#pHeight')) CUSTOMER.height_cm = +$('#pHeight').value || null;
  if ($('#pShoe')) CUSTOMER.shoe_size = $('#pShoe').value;
  if ($('#pBust')) CUSTOMER.bust_in = +$('#pBust').value || null;
  if ($('#pWaist')) CUSTOMER.waist_in = +$('#pWaist').value || null;
  if ($('#pHip')) CUSTOMER.hip_in = +$('#pHip').value || null;
  CUSTOMER.my_color_season = pSeason;
  if ($('#pNotes')) CUSTOMER.notes = $('#pNotes').value;
  CUSTOMER.phone = $('#pPhone') ? $('#pPhone').value : CUSTOMER.phone;
  CUSTOMER.address = $('#pAddrList') ? CUSTOMER.address : composeAddress();   // มีรายการที่อยู่แล้ว ที่อยู่แก้ในรายการ
  CUSTOMER.weight_kg = $('#pWeight') ? (+$('#pWeight').value || null) : CUSTOMER.weight_kg;
  CUSTOMER.size = $('#pSize') ? ($('#pSize').value || null) : CUSTOMER.size;
  CUSTOMER.birthday = $('#pBirthday') ? ($('#pBirthday').value || null) : CUSTOMER.birthday;
  CUSTOMER.prefs = { ...(CUSTOMER.prefs || {}),
    styles: [...pStyles], occasions: [...pOccasions],
    fav_colors: $('#pFav') ? $('#pFav').value : '',
    avoid_colors: $('#pAvoid') ? $('#pAvoid').value : '',
    ...($('#pLook') && window.LloopHair ? LloopHair.prefs() : {}),   // ทรงหน้า ความยาวผม สีผม แว่น
  };
  closeProfile();
  renderFilters(); renderGrid();
  toast(t('saved'));
  try { await window.API.saveProfile?.(CUSTOMER); } catch (e) { console.warn(e); }
  if (social) {
    let ok = false; try { ok = (await window.API.saveSocial?.(social, socialOk))?.ok === true; } catch (e) { console.warn(e); }
    if (ok) { CUSTOMER.social_url = social; try { localStorage.setItem('lloop_social_ok', social); } catch (e) { /**/ } }
    else toast(TH ? 'บันทึก Instagram หรือ Facebook ไม่สำเร็จ ลองอีกครั้งนะคะ' : 'Could not save your social account, please try again');
  }
}

// บันทึกโปรไฟล์: บอกช่องที่ยังขาดตรงช่องนั้น · ขึ้นว่าบันทึกแล้วก็ต่อเมื่อระบบบันทึกสำเร็จจริง
let _savingProfile = false;
async function saveProfileChecked() {
  if (_savingProfile) return;
  const TH = lang === 'th';
  const social = $('#pSocial') ? $('#pSocial').value.trim() : '';
  const socialOk = !!($('#pSocialOk') && $('#pSocialOk').checked);
  const sm = $('#pSocialMsg'), pm = $('#pSaveMsg'), btn = $('#pSaveBtn');
  [sm, pm].forEach(m => { if (m) { m.textContent = ''; m.classList.remove('warn'); } });
  if ($('#pSocial') && !social) return profileNeed('pSocial', 'pSocialMsg', TH ? 'กรอกชื่อบัญชี Instagram หรือ Facebook ตรงนี้ก่อนนะคะ' : 'Please add your Instagram or Facebook here');
  if (social && !socialOk) return profileNeed('pSocialOk', 'pSocialMsg', TH ? 'ติ๊กช่องด้านบนนี้ก่อนนะคะ แล้วกดบันทึกได้เลยค่ะ' : 'Please tick the box above, then save');
  // ค่าที่จะบันทึก (ยังไม่แตะ CUSTOMER จนกว่าระบบจะตอบว่าสำเร็จ) · null-safe เพราะฟอร์มสั้นไม่ได้ render ทุกช่อง
  const next = Object.assign({}, CUSTOMER);
  if ($('#pName')) next.name = $('#pName').value;
  if ($('#pHeight')) next.height_cm = +$('#pHeight').value || null;
  if ($('#pShoe')) next.shoe_size = $('#pShoe').value;
  if ($('#pBust')) next.bust_in = +$('#pBust').value || null;
  if ($('#pWaist')) next.waist_in = +$('#pWaist').value || null;
  if ($('#pHip')) next.hip_in = +$('#pHip').value || null;
  next.my_color_season = pSeason;
  if ($('#pNotes')) next.notes = $('#pNotes').value;
  if ($('#pPhone')) next.phone = $('#pPhone').value;
  next.address = $('#pAddrList') ? CUSTOMER.address : composeAddress();   // มีรายการที่อยู่แล้ว ที่อยู่แก้ในรายการ
  if ($('#pWeight')) next.weight_kg = +$('#pWeight').value || null;
  if ($('#pSize')) next.size = $('#pSize').value || null;
  if ($('#pBirthday')) next.birthday = $('#pBirthday').value || null;
  next.prefs = { styles: [...pStyles], occasions: [...pOccasions], fav_colors: $('#pFav') ? $('#pFav').value : '', avoid_colors: $('#pAvoid') ? $('#pAvoid').value : '' };
  const label = btn ? btn.textContent : '';
  const busy = on => { _savingProfile = on; if (btn) { btn.disabled = on; btn.textContent = on ? (TH ? 'กำลังบันทึก' : 'Saving') : label; } };
  const fail = (m, text) => { busy(false); if (m) { m.textContent = text; m.classList.add('warn'); try { m.scrollIntoView({ behavior:'smooth', block:'center' }); } catch (e) { /**/ } } toast(text); };
  busy(true);
  let res = null;
  try { res = window.API.saveProfile ? await window.API.saveProfile(next) : { ok: true }; } catch (e) { console.warn(e); }
  if (!res || res.ok !== true) {
    const login = res && bookFailKind(res) === 'login';
    return fail(pm, login ? (TH ? 'เข้าสู่ระบบด้วย LINE อีกครั้งนะคะ แล้วกดบันทึกได้เลยค่ะ' : 'Please sign in with LINE again, then save')
      : (TH ? 'ยังบันทึกไม่สำเร็จค่ะ กดบันทึกอีกครั้งได้เลยนะคะ' : 'That did not save. Please tap Save again'));
  }
  Object.assign(CUSTOMER, next);
  if (social) {
    let ok = false; try { ok = (await window.API.saveSocial?.(social, socialOk))?.ok === true; } catch (e) { console.warn(e); }
    if (!ok) { const det = sm && sm.closest('details'); if (det) det.open = true; return fail(sm, TH ? 'ข้อมูลอื่นบันทึกแล้วค่ะ บัญชี Instagram หรือ Facebook ยังบันทึกไม่สำเร็จ กดบันทึกอีกครั้งนะคะ' : 'Everything else is saved. Your social account did not save, please tap Save again'); }
    CUSTOMER.social_url = social; try { localStorage.setItem('lloop_social_ok', social); } catch (e) { /**/ }
  }
  busy(false);
  closeProfile();
  renderFilters(); renderGrid();
  toast(t('saved'));
}

function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
}

// ===== กฎ/สัญญาการใช้บริการ (ยอมรับก่อนใช้งานครั้งแรก) =====
let _termsVersion = null;
async function maybeShowTerms() {
  let terms; try { terms = await window.API.getTerms?.(); } catch (e) { return; }
  if (!terms ||!terms.version) return;
  if (CUSTOMER.terms_accepted_version === terms.version) return; // ยอมรับเวอร์ชันล่าสุดแล้ว (จาก server)
  // สมาชิก = ต้องมีหลักฐานในบัญชี ไม่นับที่จำไว้ในเครื่อง (17 ธ.ค. 69 รับสัญญาตั้งแต่สมัคร)
  let _lsTerms = null; try { _lsTerms = localStorage.getItem('lloop_terms_v'); } catch (e) {}
  if (!CUSTOMER.id && _lsTerms === terms.version) return;
  _termsVersion = terms.version;
  $('#termsBody').textContent = terms.body + (window.LLData ? LLData.lessorText(terms) : '');
  $('#termsOverlay').classList.add('open');
  document.body.style.overflow ='hidden';
}
// ก่อนจอง: ต้องกดยอมรับสัญญาฉบับล่าสุดในบัญชีนี้ (ใช้เป็นหลักฐาน จึงไม่นับที่จำไว้ในเครื่อง)
async function ensureContract() {
  let terms; try { terms = await window.API.getTerms?.(); } catch (e) { return true; }   // ดึงสัญญาไม่ได้ = ไม่กันการจอง
  if (!terms || !terms.version || CUSTOMER.terms_accepted_version === terms.version) return true;
  _termsVersion = terms.version;
  $('#termsBody').textContent = terms.body + (window.LLData ? LLData.lessorText(terms) : '');
  $('#termsOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  toast(lang === 'th' ? 'อ่านและยอมรับสัญญา แล้วกดจองอีกครั้งนะคะ' : 'Please accept the agreement, then book again');
  return false;
}
async function acceptTermsClick() {
  const btn = $('#termsOverlay button'); if (btn) btn.disabled = true;
  let saved = null; try { saved = await window.API.acceptTerms(CUSTOMER, _termsVersion); } catch (e) { console.warn(e); }
  if (btn) btn.disabled = false;
  if (CUSTOMER.id && (!saved || saved.ok !== true)) {   // เก็บหลักฐานไม่สำเร็จ = ยังไม่นับว่ารับ
    toast(lang === 'th' ? 'บันทึกไม่สำเร็จ กดอีกครั้งนะคะ' : 'Could not save, please try again'); return;
  }
  $('#termsOverlay').classList.remove('open');
  document.body.style.overflow ='';
  if (CUSTOMER.id) CUSTOMER.terms_accepted_version = _termsVersion;
  try { localStorage.setItem('lloop_terms_v', _termsVersion); } catch (e) {}
  maybeOnboard();
}
// เบราว์เซอร์ในแอป IG/Facebook — คุกกี้/สตอเรจไม่เสถียร ล็อกอิน LINE มักจบไม่สำเร็จ (เด้งวนกลับหน้า login)
function _inAppBrowser() { return /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(navigator.userAgent || ''); }
// ประตูล็อกอินเต็มหน้า — บังคับเข้าสู่ระบบก่อนใช้งานทั้งเว็บ (เรียกตอน boot ถ้าเป็น guest)
function showLoginGate() {
  const gate = $('#loginGate'); if (!gate) return;
  if (lang === 'en') {
    const set = (id, tx) => { const e = $('#' + id); if (e) e.textContent = tx; };
    set('lgTitle', 'Continue with LINE');
    set('lgSub', 'Sign in to rent or access your account');
    set('lgBack', 'Continue browsing');
    set('lgBtnLabel', 'Sign in with LINE');
    set('lgNote', 'Signing in means you accept the Terms of Service and Privacy Policy');
  }
  // เปิดจากแอป IG/FB → ชวนไปเปิดในแอป LINE หรือเบราว์เซอร์จริงแทน (ล็อกอินผ่านชัวร์กว่า)
  const iab = $('#lgInApp');
  if (iab && _inAppBrowser()) {
    const th = lang !== 'en';
    const android = /Android/i.test(navigator.userAgent || '');
    iab.hidden = false;
    iab.innerHTML = `
      <div class="lgiab-note">${th ? 'เปิดผ่านแอป LINE เข้าสู่ระบบได้ทันทีค่ะ' : 'Open in the LINE app to sign in right away'}${infoI('ตอนนี้เปิดจากเบราว์เซอร์ในแอป Instagram หรือ Facebook ซึ่งมักเข้าสู่ระบบด้วย LINE ไม่ผ่านค่ะ', 'You are in the Instagram or Facebook in-app browser, where LINE sign-in often fails')}</div>
      <a class="lgiab-btn" href="https://liff.line.me/2010486714-1g6lDuHo">${th ? 'เปิดผ่านแอป LINE' : 'Open in the LINE app'}</a>
      ${android ? `<a class="lgiab-btn alt" href="intent://wearlloop-dotcom.github.io/#Intent;scheme=https;end">${th ? 'เปิดใน Chrome' : 'Open in Chrome'}</a>` : ''}
      <div class="lgiab-hint">${th ? 'หรือแตะ ⋯ มุมขวาบน แล้วเลือก "เปิดในเบราว์เซอร์ภายนอก"' : 'Or tap ⋯ (top right) → "Open in external browser"'}</div>`;
  }
  if (!gate.classList.contains('open')) {
    loginGateFocus = document.activeElement;
    loginGateOverflow = document.body.style.overflow;
    loginGateInert = [...document.body.children].filter(el => el !== gate && !['SCRIPT', 'STYLE', 'LINK'].includes(el.tagName)).map(el => [el, el.inert]);
    for (const [el] of loginGateInert) el.inert = true;
  }
  gate.classList.add('open');
  document.body.style.overflow = 'hidden';
  gate.querySelector('.lgbtn')?.focus();
}
// ===== ประตู LLOOP Atelier — บังคับล็อกอิน LINE + ยอมรับข้อตกลง ก่อนใช้ฟีเจอร์ AI =====
function _isLoggedIn() {
  if (window.CONFIG && CONFIG.USE_MOCK) return true;
  if (!CUSTOMER || !CUSTOMER.id) return false;
  try { return !!(window.liff && liff.isLoggedIn && liff.isLoggedIn()); }
  catch (_e) { return false; }
}
// Login only on an intentional private action. Never replay a purchase automatically.
function requireCustomer(go, garmentId) {
  if (_isLoggedIn()) return true;
  if (waitLogin()) return false;
  const garment = GARMENTS.find(g => g.id === garmentId);
  const date = (go === 'cart' ? $('#cartDate') : $('#useDate'))?.value || gUseDate || '';
  try {
    sessionStorage.setItem('lloop_login_return', JSON.stringify({
      at: Date.now(), go, code: garment?.code || '', date, duration: gDur
    }));
    sessionStorage.setItem('lloop_entered', '1');
  } catch (_e) {}
  saveCart();
  showLoginGate();
  return false;
}
function restoreRentalChoice() {
  if (!_isLoggedIn()) return;
  try {
    const intent = JSON.parse(sessionStorage.getItem('lloop_login_return') || 'null');
    sessionStorage.removeItem('lloop_login_return');
    if (!intent || Date.now() - intent.at < 0 || Date.now() - intent.at >= 1800000) return;
    if ([1, 3, 5].includes(intent.duration)) gDur = intent.duration;
    if (/^\d{4}-\d{2}-\d{2}$/.test(intent.date || '')) gUseDate = intent.date;
    // URL routing restores the sheet; the customer must confirm the booking themselves.
  } catch (_e) {}
}
let loginGateFocus = null;
let loginGateOverflow = '';
let loginGateInert = [];
function closeLoginGate() {
  const gate = $('#loginGate');
  if (!gate || !gate.classList.contains('open')) return;
  gate.classList.remove('open');
  document.body.style.overflow = loginGateOverflow;
  for (const [el, inert] of loginGateInert) el.inert = inert;
  loginGateInert = [];
  try { sessionStorage.removeItem('lloop_login_return'); } catch (_e) {}
  if (loginGateFocus && loginGateFocus.isConnected) loginGateFocus.focus();
}
document.addEventListener('keydown', event => {
  const gate = $('#loginGate');
  if (!gate || !gate.classList.contains('open')) return;
  if (event.key === 'Escape') { event.preventDefault(); closeLoginGate(); return; }
  if (event.key !== 'Tab') return;
  const items = [...gate.querySelectorAll('button, a[href]')].filter(el => !el.disabled && el.getClientRects().length);
  const first = items[0], last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
});
// ต้องยอมรับข้อตกลงเวอร์ชันล่าสุดก่อน → ถ้ายังไม่ยอมรับ เปิดให้กดยอมรับแล้วคืน false
async function ensureTermsAccepted() {
  let terms; try { terms = await window.API.getTerms?.(); } catch (_e) { return true; } // ดึงไม่ได้ → ไม่บล็อกการใช้งาน
  if (!terms || !terms.version) return true;
  let ls = null; try { ls = localStorage.getItem('lloop_terms_v'); } catch (_e) {}
  if (CUSTOMER.terms_accepted_version === terms.version || (!CUSTOMER.id && ls === terms.version)) return true;
  _termsVersion = terms.version;
  const tb = $('#termsBody'); if (tb) tb.textContent = terms.body;
  $('#termsOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  toast(lang ==='th'?'ยอมรับข้อตกลงก่อนเริ่มใช้ LLOOP Atelier นะคะ':'Please accept the terms to use LLOOP Atelier');
  return false;
}
// ล็อกอิน + ยอมรับข้อตกลง — เรียกหน้าฟีเจอร์ AI ทุกตัว (คืน true เมื่อผ่านทั้งคู่)
async function ensureAtelierAccess() {
  if (!_isLoggedIn()) {
    toast(lang ==='th'?'เข้าสู่ระบบด้วย LINE ก่อนใช้ LLOOP Atelier นะคะ':'Sign in with LINE to use LLOOP Atelier');
    try { window.LiffAuth && LiffAuth.signIn(); } catch (_e) {}
    return false;
  }
  return await ensureTermsAccepted();
}
// ต้อนรับครั้งแรก: login ผ่าน LINE แล้ว แต่ยังไม่มีข้อมูลสำคัญ → เด้งฟอร์มกรอกครั้งเดียว
function maybeOnboard() {
  const c = CUSTOMER;
  const loggedIn =!!(c.line_uid || c.display_name || c.picture_url);
  if (!loggedIn) return;
  if (sessionStorage.getItem('lloop_onboarded')) return;
  if ($('#termsOverlay').classList.contains('open')) return; // รอยอมรับ terms ก่อน
  const incomplete =!c.phone ||!c.address; // ยังกรอกไม่ครบช่องจำเป็น (เบอร์/ที่อยู่จัดส่ง) → ชวนกรอกต่อ
  if (!incomplete) return;
  sessionStorage.setItem('lloop_onboarded','1');
  setTimeout(() => openProfile(true), 450);
}
// การ์ดอิมแพกต์รักษ์โลก (โชว์ในโปรไฟล์)
function renderImpactCard() {
  const im = CUSTOMER._impact;
  if (!im || !im.rentals) {
    return `<div class="ecocard new">${lang === 'th' ? 'เช่าแทนซื้อ ช่วยเซฟทรัพยากรโลก เริ่มลุคแรกกับเราได้เลยค่ะ' : 'Every time you rent instead of buy, you save the planet · start your first look with us'}</div>`;
  }
  const charity = im.charity_thb ? `<div class="ecocharity">${lang === 'th' ? 'และคุณได้สมทบทุน' : 'and you have given'} <b data-to="${im.charity_thb}" data-prefix="฿">฿0</b> ${lang === 'th' ? `ให้${im.charity_name || 'เด็กยากไร้'} ผ่านทุกการเช่าของคุณ` : `to ${im.charity_name || 'children in need'}`}</div>` : '';
  return `<div class="ecocard tappable" onclick="openImpact()">
    <div class="ecokick">${lang === 'th' ? 'ทุกการเลือกของคุณ สร้างความเปลี่ยนแปลง' : 'every choice you make matters'}</div>
    <div class="ecohead">${lang === 'th' ? 'สิ่งที่คุณช่วยเซฟไปแล้ว' : 'what you have saved so far'}</div>
    <div class="ecostats">
      <div><b data-to="${im.rentals}">0</b><span>${lang === 'th' ? 'รอบใน loop' : 'rotations'}</span></div>
      <div>~<b data-to="${im.water_l || 0}">0</b><span>${lang === 'th' ? 'ลิตรน้ำ (ประมาณ)' : 'litres water (est.)'}</span></div>
      <div>~<b data-to="${im.co2_kg || 0}">0</b><span>${lang === 'th' ? 'กก. คาร์บอน (ประมาณ)' : 'kg carbon (est.)'}</span></div>
    </div>
    <div class="ecotag">${lang === 'th' ? 'เช่าแทนซื้อ คือความสวยที่ไม่ทิ้งภาระไว้ให้โลก' : 'rent over buy · beauty that leaves no burden'}</div>
    <div style="font-size:10px;color:#8FA697;text-align:center;margin-top:8px">${lang === 'th' ? 'ตัวเลขสิ่งแวดล้อมเป็นค่าประมาณจากค่าเฉลี่ยอุตสาหกรรม' : 'environmental figures are estimates (industry averages)'}</div>
    ${charity}
    <div class="ecomore">${lang === 'th' ? 'แตะเพื่อดูภาพกิจกรรมที่คุณเป็นส่วนหนึ่ง' : 'tap to see the moments you are part of'} <span>&rarr;</span></div>
  </div>`;
}

[$('#overlay'), $('#pOverlay')].forEach(o => o.addEventListener('click', e => {
  if (e.target === o) { closeDetail(); closeProfile(); }
}));
// ปิด overlay ใหม่เมื่อแตะพื้นหลัง
[['#ordersOverlay', closeOrders], ['#reviewOverlay', closeReview]].forEach(([sel, fn]) => {
  const o = $(sel); if (o) o.addEventListener('click', e => { if (e.target === o) fn(); });
});

// ===== กล่องแจ้งเตือนในแอป (habit loop — ดึงคนกลับมาเปิดแอป) =====
// map kind + payload → หัวข้อ/รายละเอียดอ่านง่าย (ไทย/อังกฤษ)
function notifText(n) {
  const th = lang === 'th';
  const p = n.payload || {};
  const M = {
    due_soon:        [th?'ใกล้ถึงกำหนดคืน':'Return coming up', th?`"${p.garment||p.name||''}" คืนพรุ่งนี้`:`"${p.garment||p.name||''}" due tomorrow`],
    late:            [th?'เลยกำหนดคืนแล้ว':'Overdue', th?'รบกวนส่งคืนโดยเร็วนะคะ':'Please return soon'],
    return_cutoff_soon:[th?`ฝากขนส่งก่อน ${String(p.cutoff_hour ?? 14).padStart(2,'0')}:00 น. วันนี้`:`Courier by ${String(p.cutoff_hour ?? 14).padStart(2,'0')}:00 today`, th?`"${p.name||p.garment||''}" ทันรถรอบวันนี้ค่ะ`:`"${p.name||p.garment||''}" catches today's run`],
    credit_expiring: [th?'เครดิตใกล้หมดอายุ':'Credit expiring', th?`เครดิต ฿${p.credit||''} ใช้เช่าได้เลย`:`฿${p.credit||''} credit · use it soon`],
    abandon_checkout:[th?'ชุดรอคุณอยู่':'Your pick is waiting', th?`"${p.name||p.garment||''}" ยังล็อกไว้ให้ ชำระเพื่อยืนยัน`:`"${p.name||p.garment||''}" still held · pay to confirm`],
    reengagement:    [th?'มีของขวัญรอ ฿30':'฿30 gift inside', th?'นานไม่เจอกัน เพิ่มเครดิตให้แล้ว':'We missed you · credit added'],
    winback:         [th?'คิดถึงคุณนะคะ':'We miss you', th?'กลับเข้า loop กับ LLOOP':'Come back to the loop'],
    event_suggest:   [th?'แนะนำชุดก่อนงาน':'Outfit ideas for your event', th?'เลือกชุดให้คุณแล้ว เปิดดูได้เลย':'We picked looks for you'],
    review_request:  [th?'ชุดเป็นยังไงบ้างคะ':'How was it?', th?`รีวิว "${p.name||''}" รับเครดิต`:`Review "${p.name||''}" for credit`],
    referral_credit: [th?'ได้เครดิตจากการชวนเพื่อน':'Referral credit', th?`฿${p.amount||''} เข้ากระเป๋าแล้ว`:`฿${p.amount||''} added`],
    birthday:        [th?'ของขวัญวันเกิด':'Birthday gift', th?`เช่าฟรี 1 ชุด มูลค่าถึง ฿${p.value_cap||''}`:`1 free rental up to ฿${p.value_cap||''}`],
    wishlist_available:[th?'ชุดที่หมายตาว่างแล้ว':'Wishlist item available', th?`"${p.name||''}" รีบจองก่อนใคร`:`"${p.name||''}" · book now`, p.code],
    new_arrival:     [th?'ของใหม่ที่น่าจะถูกใจ':'New arrival for you',
                      th?`"${p.name||''}" เพิ่งเข้า${p.season_match?' · เข้ากับโทนสีคุณ':''}`:`"${p.name||''}" just arrived${p.season_match?' · matches your colors':''}`, p.code],
    style_ready:     [th?'สไตลิสต์พร้อมแล้ว':'Your stylist is ready', th?'เลือกชุดที่ใช่ให้คุณแล้ว':'We styled looks for you'],
    charity_update:  [th?'ความสวยที่มีความหมาย':'Beauty that gives back', p.caption||(th?'ขอบคุณที่เป็นส่วนหนึ่งของการให้':'Thank you for giving back')],
  };
  // fallback: อย่างน้อยดึงชื่อชุดจาก payload มาโชว์ แทนการ์ดเปล่า (กัน kind ใหม่ที่ยังไม่ map)
  const name = p.name || p.garment || '';
  if (flowFix()) {
    // ช่องที่ 4 = แตะแล้วไปไหน: 'orders' ออเดอร์ของฉัน · 'date:YYYY-MM-DD' ชุดที่ว่างวันนั้น · ว่าง = ใช้รหัสชุดในช่องที่ 3 (ถ้ามี)
    const q = name ? `"${name}" ` : '', k = String(n.kind || '');
    const amt = v => (Number(v) > 0 ? '฿' + Math.round(Number(v)).toLocaleString('en-US') : '');
    const O = 'orders';
    const F = {
      due_soon:        p.today ? [th?'ถึงกำหนดคืนวันนี้':'Return is due today', th?`${q}ส่งคืนวันนี้นะคะ`:`${q}is due back today`, null, O]
                               : [M.due_soon[0], M.due_soon[1], null, O],
      late:            [M.late[0], th?`${q}ส่งคืนแล้วแจ้งเลขพัสดุได้เลยนะคะ`:`${q}please send it back and add the tracking number`, null, O],
      return_cutoff_soon:[M.return_cutoff_soon[0], M.return_cutoff_soon[1], null, O],
      abandon_checkout:[M.abandon_checkout[0], th?`${q}โอนเพื่อยืนยันได้เลยค่ะ`:`${q}pay to confirm`, null, O],
      shipped:         [th?'จัดส่งชุดแล้ว':'Your dress is on its way', th?`${q}กำลังเดินทางไปหาคุณค่ะ`:`${q}has shipped`, null, O],
      shipping_update: [th?'อัปเดตการจัดส่ง':'Delivery update', th?`${q}ดูสถานะพัสดุได้ที่ออเดอร์ของฉันค่ะ`:`${q}see tracking in My Rentals`, null, O],
      delivered:       [th?'ชุดถึงแล้ว':'Your dress has arrived', th?`${q}ขอให้สนุกกับลุคนี้นะคะ`:`${q}enjoy your look`, null, O],
      returned:        [th?'ได้รับชุดคืนแล้ว':'We received your return', th?`${q}ขอบคุณที่ส่งคืนค่ะ`:`${q}thank you`, null, O],
      return_shipped:  [th?'รับแจ้งส่งคืนแล้ว':'Return noted', th?`${q}พอชุดถึงร้าน เราตรวจและแจ้งผลให้ค่ะ`:`${q}we will check it and update you`, null, O],
      rental_bill:     [th?'มียอดรอโอน':'Amount due', th?`${amt(p.amount || p.due || p.total) ? 'ยอด ' + amt(p.amount || p.due || p.total) + ' ' : ''}ดูรายละเอียดได้ที่ออเดอร์ของฉันค่ะ`:`${amt(p.amount || p.due || p.total)} see details in My Rentals`, null, O],
      bill_settled:    [th?'รับชำระครบแล้ว':'All settled', th?'เรียบร้อยค่ะ จองชุดต่อไปได้เลย':'You can book again', null, O],
      deposit_refund_request:[th?'เตรียมโอนคืนมัดจำ':'Deposit refund', th?'ส่งเลขบัญชีในแชต LINE ของ LLOOP ได้เลยค่ะ':'Please send your bank account in the LLOOP LINE chat', null, O],
      // บอกว่าโอนคืนแล้ว เฉพาะเมื่อระบบส่งหลักฐานการโอน หรือเวลาที่โอนจริงมา · ไม่มี = ยังกำลังโอน
      deposit_refunded: refundDone(p)
        ? [th?'โอนคืนมัดจำแล้ว':'Deposit refunded', th?`${amt(p.amount || p.deposit_refund) ? amt(p.amount || p.deposit_refund) + ' ' : ''}โอนเข้าบัญชีของคุณแล้วค่ะ`:`${amt(p.amount || p.deposit_refund)} sent to your bank account`, null, O]
        : [th?'กำลังโอนคืนมัดจำค่ะ':'Your deposit refund is on its way', th?'ดูรายละเอียดได้ที่ออเดอร์ของฉันค่ะ':'See details in My Rentals', null, O],
      rental_cancelled:[th?'ยกเลิกการเช่าแล้ว':'Rental cancelled', th?`${q}ดูรายละเอียดได้ที่ออเดอร์ของฉันค่ะ`:`${q}see details in My Rentals`, null, O],
      rental_swapped:  [th?'เปลี่ยนชุดให้แล้ว':'Dress swapped', th?`${q}ดูชุดใหม่ได้ที่ออเดอร์ของฉันค่ะ`:`${q}see it in My Rentals`, null, O],
      rental_swap_pending:[th?'รอโอนส่วนต่างชุดใหม่':'Swap awaiting payment', th?`${q}โอนแล้วเปลี่ยนชุดให้เลยค่ะ`:`${q}we swap it once paid`, null, O],
      swap_refund:     [th?'ชุดเดิมของคุณยังอยู่ครบค่ะ':'Your original dress is safe', th?'ยอดที่จ่ายเพิ่มโอนคืนเต็มจำนวน':'Your extra payment comes back in full', null, O],
      emergency_more:  [th?'ทีมขอข้อมูลเพิ่มค่ะ':'We need one more thing', p.note ? esc(p.note) : (th?'ส่งรูปเอกสารอีกครั้งได้ที่ออเดอร์ของฉัน':'Please send the document again in My Rentals'), null, O],
      rental_rescheduled:[th?'เลื่อนวันให้แล้ว':'Rental rescheduled', th?`${q}ดูวันใหม่ได้ที่ออเดอร์ของฉันค่ะ`:`${q}see the new dates in My Rentals`, null, O],
      extend_pending:  [th?'รอโอนค่าต่อเวลา':'Extension awaiting payment', th?`${q}โอนแล้ววันคืนใหม่มีผลค่ะ`:`${q}the new return date starts once paid`, null, O],
      booking_confirmed:[th?'ยืนยันการจองแล้ว':'Booking confirmed', th?`${q}เตรียมจัดส่งให้นะคะ`:`${q}we are getting it ready`, null, O],
      payment_confirmed:[th?'รับชำระแล้ว':'Payment received', th?`${q}ยืนยันการจองให้แล้วค่ะ`:`${q}your booking is confirmed`, null, O],
      cart_confirmed:  [th?'จองชุดให้แล้ว':'Booked', th?'โอนเพื่อยืนยันได้ที่ออเดอร์ของฉันค่ะ':'Pay to confirm in My Rentals', null, O],
      hold_expiring:   [th?'ชุดรอคุณอยู่':'Your pick is waiting', th?`${q}โอนเพื่อยืนยันได้เลยค่ะ`:`${q}pay to confirm`, null, O],
      waitlist_open:   [th?'ถึงคิวของคุณแล้ว':'It is your turn', th?`${q}ว่างแล้ว จองได้เลยค่ะ`:`${q}is free. Book now`, p.code || p.garment],
      date_interest:   [th?'ใกล้ถึงวันที่คุณเลือกไว้':'Your date is coming up', th?'เปิดดูชุดที่ว่างวันนั้นได้เลยค่ะ':'See what is free that day', null, /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? 'date:' + p.date : ''],
      streak_reward:   [th?'ของขวัญจากการกลับมาต่อเนื่อง':'A thank you for coming back', amt(p.amount || p.credit) ? (th?`เครดิต ${amt(p.amount || p.credit)} เข้ากระเป๋าแล้วค่ะ`:`${amt(p.amount || p.credit)} credit added`) : ''],
    };
    if (F[k]) return F[k];
    if (M[k]) return M[k];
    // ตระกูลที่ขึ้นต้นเหมือนกัน
    if (/^subscription_/.test(k)) return [th?'สมาชิกรายเดือน':'Membership', th?'มีอัปเดตเรื่องสมาชิกของคุณค่ะ':'There is an update on your membership'];
    if (/^pc_/.test(k)) return ['Personal Color', th?'มีอัปเดตเรื่องนัดวิเคราะห์สีของคุณค่ะ':'There is an update on your colour session'];
    if (/^look_/.test(k)) return [th?'ลุคของคุณ':'Your look', th?'มีความเคลื่อนไหวในลุคที่คุณแชร์ค่ะ':'There is activity on a look you shared'];
    if (/^group_/.test(k)) return [th?'ครอบครัวและกลุ่ม':'Family and groups', th?'มีอัปเดตจากกลุ่มของคุณค่ะ':'There is an update from your group'];
    // ชนิดที่ยังไม่รู้จัก: เกี่ยวกับการเช่า (มีเลขการเช่า) → ไปออเดอร์ของฉัน · ไม่เดาเปิดหน้าชุด
    return [th?'ข่าวจาก LLOOP':'News from LLOOP', name ? `"${name}"` : '', null, p.rental_id || p.rental ? O : ''];
  }
  return M[n.kind] || [th?'การแจ้งเตือน':'Notification', name?`"${name}"`:'', p.code];
}
function relTime(ts) {
  const th = lang === 'th';
  const diff = (Date.now() - new Date(ts)) / 1000;
  if (diff < 3600) return th ? `${Math.max(1,Math.round(diff/60))} นาทีที่แล้ว` : `${Math.max(1,Math.round(diff/60))}m ago`;
  if (diff < 86400) return th ? `${Math.round(diff/3600)} ชม.ที่แล้ว` : `${Math.round(diff/3600)}h ago`;
  return th ? `${Math.round(diff/86400)} วันที่แล้ว` : `${Math.round(diff/86400)}d ago`;
}
async function refreshUnread() {
  if (!CUSTOMER.id) return;
  const n = await window.API.notifUnread?.() || 0;
  const badge = $('#bellBadge');
  if (badge) { badge.hidden = n <= 0; badge.textContent = n > 9 ? '9+' : String(n); }
}
async function openInbox() {
  if (!requireCustomer('profile')) return;
  const mask = $('#inboxMask'); if (!mask) return;
  mask.classList.add('open');
  const list = $('#inboxList');
  if (list) list.innerHTML = `<div class="ix-empty">${lang==='th'?'กำลังโหลด…':'Loading…'}</div>`;
  // โหลด prefs toggle ให้ตรงสถานะจริง
  const pref = $('#prefMarketing'); if (pref) pref.checked = CUSTOMER.marketing_opt_in !== false;
  const items = await window.API.notifInbox?.() || [];
  if (!items.length) {
    if (list) list.innerHTML = `<div class="ix-empty">${lang==='th'?'ยังไม่มีการแจ้งเตือน':'No notifications yet'}</div>`;
  } else if (list) {
    list.innerHTML = items.map(n => {
      const [title, sub, code, go] = notifText(n);
      const unread = !n.read_at;
      const tap = go === 'orders' ? ` ix-tap" onclick="closeInbox();openOrders()"`
        : /^date:/.test(go || '') && window.Flow ? ` ix-tap" onclick="closeInbox();Flow.goDate('${esc(go.slice(5))}')"`
        : code ? ` ix-tap" onclick="openNotifGarment('${esc(code)}')"` : '"';
      return `<div class="ix-item ${unread?'unread':''}${tap}><i class="ix-dot ${unread?'':'read'}"></i>`
        + `<div class="ix-body"><div class="ix-title">${title}</div>`
        + `${sub?`<div class="ix-sub">${sub}</div>`:''}<div class="ix-time">${relTime(n.created_at)}</div></div></div>`;
    }).join('');
  }
  // เปิดกล่อง = ถือว่าอ่านแล้วทั้งหมด
  await window.API.notifMarkRead?.(null);
  refreshUnread();
}
function closeInbox() { $('#inboxMask')?.classList.remove('open'); }
// แตะการ์ดแจ้งเตือนที่อ้างถึงชุด → ปิดกล่อง แล้วเปิดดู/เช่าชุดนั้น
function openNotifGarment(code) { if (!code) return; closeInbox(); reRentByCode(code); }
async function markAllRead() { await window.API.notifMarkRead?.(null); refreshUnread(); $('#inboxList')?.querySelectorAll('.ix-item.unread').forEach(el => { el.classList.remove('unread'); el.querySelector('.ix-dot')?.classList.add('read'); }); }
window.LLCustomerId = () => CUSTOMER.id || '';
window.LLSetMarketing = (on) => { CUSTOMER.marketing_opt_in = on; const e = $('#prefMarketing'); if (e) e.checked = on; };
function openMyData() {
  if (!requireCustomer('profile')) return;
  $('#kycOverlay').classList.add('open'); document.body.style.overflow = 'hidden';
  LLData.open($('#kycSheet'));
}
function openStanding() {
  if (!requireCustomer('profile')) return;
  $('#kycOverlay').classList.add('open'); document.body.style.overflow = 'hidden';
  LLData.standing($('#kycSheet'));
}
async function setNotifPref(on) {
  if (flowFix() && !CONFIG.USE_MOCK) {
    // เปลี่ยนสวิตช์ได้ก็ต่อเมื่อระบบบันทึกสำเร็จ
    let r = null; try { r = await window.API.notifSetPref?.(on); } catch (e) { r = null; }
    if (r == null) {
      const pref = $('#prefMarketing'); if (pref) pref.checked = !on;
      toast(lang === 'th' ? 'ยังบันทึกไม่สำเร็จค่ะ ลองอีกครั้งนะคะ' : 'That did not save. Please try again');
      return;
    }
    CUSTOMER.marketing_opt_in = on;
    toast(lang==='th' ? (on?'เปิดรับข่าวสารแล้วค่ะ':'ปิดรับข่าวสารแล้วค่ะ') : (on?'Marketing on':'Marketing off'));
    return;
  }
  await window.API.notifSetPref?.(on);
  CUSTOMER.marketing_opt_in = on;
  toast(lang==='th' ? (on?'เปิดรับข่าวสารแล้วค่ะ':'ปิดรับข่าวสารแล้ว ยังได้รับแจ้งเตือนสำคัญอยู่') : (on?'Marketing on':'Marketing off · you still get important alerts'));
}

// scroll depth (25/50/75/100%) + dwell time — สัญญาณ engagement แบบ FB/IG
function setupScrollTracking() {
  const t0 = Date.now();
  let maxDepth = 0;
  const marks = { 25: false, 50: false, 75: false, 100: false };
  window.addEventListener('scroll', () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    if (h <= 0) return;
    const pct = Math.min(100, Math.round(window.scrollY / h * 100));
    if (pct > maxDepth) maxDepth = pct;
    [25, 50, 75, 100].forEach(m => { if (pct >= m && !marks[m]) { marks[m] = true; window.track?.('scroll_depth', null, { depth: m }); } });
  }, { passive: true });
  const sendDwell = () => { window.track?.('dwell', null, { ms: Date.now() - t0, max_depth: maxDepth }); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) sendDwell(); });
  window.addEventListener('pagehide', sendDwell);
}

// ยังไม่รู้ว่าลูกค้าเข้าระบบ LINE อยู่ไหม (ชุดขึ้นแล้วแต่ LINE ยังไม่ตอบ)
let gBooting = false, gPainted = false;
function waitLogin() {
  if (!gBooting) return false;
  toast(lang === 'th' ? 'กำลังเข้าสู่ระบบ รอสักครู่นะคะ' : 'Signing you in, one moment');
  return true;
}
// โชว์ชุดทันทีที่ได้แคตตาล็อก · ข้อมูลส่วนตัวตามมาทีหลัง
function paintCatalog(list) {
  if (gPainted || !list || !list.length) return;
  gPainted = true;
  OCCASIONS = window.MOCK.OCCASIONS; VENUES = window.MOCK.VENUES; GARMENTS = list;
  prepCatalog();
  const sb = document.querySelector('.stylist'); if (sb) sb.hidden = true;
  setupGridLazyLoad();
  const si = $('#searchInput'); if (si) si.placeholder = lang === 'th' ? 'ค้นหาชุด แบรนด์ หรือโอกาส…' : 'Search dresses, brands, occasions…';
  syncStickyOffset();
  loadCart(); renderCartBtn();
  renderCatnav(); renderFilters(); renderDatebar(); renderGrid(); renderNight();
  if (window.renderSpotlight) window.renderSpotlight(GARMENTS.filter(hasPrice));
}
function prepCatalog() {
  normalizeGarmentColors();   // เติมเฉดสีให้ชุดที่ยังไม่ได้แท็กสี → แถบกรองสีเลือกได้จริง
  // "มาใหม่": ถ้าเกือบทั้งคลังเพิ่งลงพร้อมกัน (เปิดตัว/bulk import) → ยังไม่ถือว่ามีของใหม่
  const nc = GARMENTS.filter(g => g.isNew).length; if (GARMENTS.length && nc > GARMENTS.length*0.5) GARMENTS.forEach(g => g.isNew = false);
}
// วาดหน้าใหม่ด้วยข้อมูลส่วนตัว โดยที่สิ่งที่ลูกค้ากำลังดูอยู่ไม่ขยับและไม่หดกลับ
function keepPlace(draw) {
  const grid = $('#grid'), root = document.documentElement, shown = gGridShown;
  const inGrid = grid.getBoundingClientRect().top < window.innerHeight;
  const at = Math.max(0, [...grid.children].findIndex(c => c.getBoundingClientRect().bottom > 120));   // การ์ดแรกที่เห็นบนจอ
  const y = () => (grid.children[at] || grid).getBoundingClientRect().top, top = y();
  root.style.overflowAnchor = 'none';
  draw();
  while (gGridShown < shown && gGridShown < gGridList.length) renderGridPage();
  if (inGrid) window.scrollBy({ top: y() - top, behavior: 'instant' });
  requestAnimationFrame(() => requestAnimationFrame(() => { root.style.overflowAnchor = ''; }));
}
async function boot() {
  $('#langTH')?.classList.toggle('on', lang ==='th');
  $('#langEN')?.classList.toggle('on', lang ==='en');
  document.querySelectorAll('.langbtn').forEach(b => b.classList.toggle('on', b.dataset.l === lang));
  document.querySelectorAll('.curbtn').forEach(b => b.classList.toggle('on', b.dataset.cur === cur));
  updateCurNote(); refreshFx();
  applyStatic();
  setupHeroVideo();
  let s;
  gBooting = !CONFIG.USE_MOCK;
  // LINE เงียบนาน → เลิกรอ ให้ลูกค้ากดเข้าสู่ระบบเองได้
  const giveUp = setTimeout(() => { gBooting = false; const b = $('#loginBtn'); if (b && !_isLoggedIn()) b.hidden = false; }, 12000);
  window.API.loadDispatch(); // ไม่รอ — โหลดไม่ได้ = ใช้เวลาตัดรอบ 13:00
  try { s = await window.API.init(paintCatalog); }
  catch (e) {
    console.warn('init failed', e);
    s = CONFIG.USE_MOCK ? window.MOCK : { OCCASIONS: window.MOCK.OCCASIONS, CUSTOMER: {}, EVENT: null, GARMENTS: [], lineUid: null };
    if (!CONFIG.USE_MOCK) toast(lang === 'th' ? 'โหลดชุดไม่สำเร็จ กรุณาลองใหม่' : 'Could not load the collection · please try again');
  }
  OCCASIONS = s.OCCASIONS; CUSTOMER = s.CUSTOMER; EVENT = s.EVENT; GARMENTS = s.GARMENTS;
  renderClipStrip(); // ไม่รอ — โหลดไม่ได้ = ซ่อนไว้
  applyErpHero(); // ไม่รอ — ไม่มี hero จาก ERP = คลิปเดิมใน config.js
  if (!gPainted) prepCatalog();
  STAFF_PCT = Number(s.staff_pct) || 0;   // พนักงาน → โชว์ราคาลด + ป้าย
  VENUES = window.MOCK.VENUES;
  // มีโปรไฟล์ (ไซส์/โทนสี/สไตล์จากพาร์ทเนอร์) เปิด"แนะนำสำหรับคุณ"เป็นค่าเริ่มต้น
  const busy = gPainted && (anyCatFilter() || $('#grid').getBoundingClientRect().top < window.innerHeight / 2);   // กำลังเลือกดูอยู่ ไม่สลับลำดับชุดใต้มือ
  if (!busy) fForYou =!!(CUSTOMER.bust_in!= null || CUSTOMER.my_color_season || (CUSTOMER.style_profile && Object.keys(CUSTOMER.style_profile).length));
  // สถานะล็อกอิน: มี lineUid = ล็อกอินผ่าน LINE แล้ว → โชว์เครดิตจริง; ไม่มี = guest → โชว์ปุ่มเข้าสู่ระบบ
  const loggedIn = !!(s.lineUid && CUSTOMER.id && !s.profileFailed);
  // Browsing is public. A missing/expired customer profile is a guest, never a demo.
  if (!loggedIn && !CONFIG.USE_MOCK) CUSTOMER = {};
  gBooting = false; clearTimeout(giveUp);
  const loginBtn = $('#loginBtn'); const creditEl = document.querySelector('.credit');
  if (loginBtn) loginBtn.hidden = loggedIn;
  if (creditEl) creditEl.hidden =!loggedIn;
  const bellBtn = $('#bellBtn'); if (bellBtn) bellBtn.hidden = !loggedIn;
  if (loggedIn) refreshUnread();
  if (loggedIn) loadExtras();   // บัญชีรับเงินคืน และที่อยู่หลายที่ (ระบบยังไม่เปิด = ไม่มีอะไรขึ้น)
  if (loggedIn && window.Flow && Flow.loadInfo) Flow.loadInfo().catch(() => {});   // เวลากันชุด เครดิตรีวิว เครดิตชวนเพื่อน จากระบบ
  $('#credit').textContent ='฿'+ (CUSTOMER.credit_balance || 0);
  try { CUSTOMER._impact = await window.API.myImpact?.(CUSTOMER); } catch (e) { /**/ }
  // โหลดรายการที่หมายตา (wishlist) — guard กรณีไม่ได้ล็อกอิน
  try { gWish = await window.API.myWishlist?.(CUSTOMER) || new Set(); } catch (e) { gWish = new Set(); }
  // โหลดสถานะสมาชิกรายเดือน (subscription)
  try { CUSTOMER._sub = await window.API.mySubscription?.(CUSTOMER) || { active: false }; } catch (e) { CUSTOMER._sub = { active: false }; }
  // ของขวัญวันเกิด: มีสิทธิ์เช่าฟรีไหม → โชว์ปุ่ม "ใช้สิทธิ์วันเกิด" ในหน้าชุด + แจ้งเตือนครั้งเดียว
  try {
    window.BDAY = await window.API.birthdayStatus?.(CUSTOMER);
    if (window.BDAY && window.BDAY.voucher && window.BDAY.voucher.active)
      setTimeout(() => toast(lang === 'th' ? `ของขวัญวันเกิด: เช่าฟรี 1 ชุด (ถึง ฿${window.BDAY.voucher.value_cap}) เลือกชุดได้เลย` : `Birthday gift: 1 free rental · pick a dress`), 1200);
  } catch (e) { window.BDAY = null; }
  // เดโม: ยังไม่ได้ล็อกอินผ่าน LINE (เปิดบน localhost) ใส่ตัวอย่างให้หน้าผลกระทบดูมีชีวิต
  if (CONFIG.USE_MOCK && !CUSTOMER._impact) CUSTOMER._impact = { rentals: 6, water_l: 16200, co2_kg: 36, charity_thb: 126, charity_name: 'โครงการเสื้อผ้าเพื่อน้อง' };
  // เครดิตใกล้หมดอายุ: โชว์ banner กระตุ้นให้กลับมาใช้
  // กันเหนียว: รีเซ็ตซ่อน+ล้างข้อความก่อนเสมอ แล้วโชว์เฉพาะเมื่อมีเครดิตจริง + ข้อความไม่ว่าง
  const _eb = $('#expiryBanner'), _em = $('#expiryMsg');
  if (_eb) _eb.hidden = true;
  if (_em) _em.innerHTML = '';
  if (loggedIn) {
    try {
      const expiry = await window.API.creditExpiry?.();
      const amt = expiry ? Math.round(Number(expiry.amount) || 0) : 0;  // jsonb numeric อาจมาเป็น string
      if (amt > 0 && expiry.expires_at && _eb && _em) {
        const daysLeft = Math.max(1, Math.ceil((new Date(expiry.expires_at) - Date.now()) / 86400000));
        const dayStr = lang === 'th' ? (daysLeft <= 1 ? 'พรุ่งนี้' : `${daysLeft} วัน`) : (daysLeft <= 1 ? 'tomorrow' : `${daysLeft} days`);
        _em.innerHTML = lang === 'th'
          ? `เครดิต <b>฿${amt}</b> หมดอายุใน <b>${dayStr}</b> · ใช้เช่าชุดก่อนนะคะ`
          : `<b>฿${amt}</b> credit expires in <b>${dayStr}</b>`;
        if (_em.textContent.trim()) _eb.hidden = false;  // โชว์เฉพาะเมื่อมีข้อความจริง
      }
    } catch (e) { if (_eb) _eb.hidden = true; }
  }
  window.track?.('session_start', null, { logged_in: loggedIn, tier: CUSTOMER.crm_tier || 'guest' });
  syncStickyOffset();
  window.addEventListener('resize', syncStickyOffset, { passive: true });
  setupScrollTracking();
  if (!gPainted) setupGridLazyLoad();
  const si = $('#searchInput'); if (si) si.placeholder = lang === 'th' ? 'ค้นหาชุด แบรนด์ หรือโอกาส…' : 'Search dresses, brands, occasions…';
  if (loggedIn) { try {
    await window.flushEvents?.();
    CUSTOMER._streak = await window.API.myStreak?.() || 0;
    // แนะนำเฉพาะบุคคล (collaborative — "คนเหมือนคุณเช่า") → ดันขึ้นบนสุดในแท็บ "แนะนำสำหรับคุณ"
    gPersonalRecs = (await window.API.recommendPersonal?.(8) || []).map(r => r.code).filter(Boolean);
    CUSTOMER._taste = await window.API.myTaste?.();  // รสนิยมที่เรียนจากพฤติกรรม → ใช้ใน personalScore
    gRecentViewed = await window.API.myRecentlyViewed?.(12) || [];  // "ดูล่าสุด" (Shopee-style)
  } catch (e) { /**/ } }
  window.API.communityFeed?.(1).then(l => { gHasLooks = !!(l && l.length); }).catch(() => {});   // ไม่รอ
  loadCart(); renderCartBtn();   // กู้ตะกร้าที่ค้างไว้ (กัน refresh แล้วของหาย)
  if (!gPainted || loggedIn) keepPlace(() => {   // คนที่ไม่ได้เข้าระบบ ไม่มีอะไรเปลี่ยน ไม่ต้องวาดซ้ำ
    const sb = document.querySelector('.stylist'); if (sb) sb.hidden = !loggedIn && !CONFIG.USE_MOCK && !/go(=|%3D)stylist/i.test(location.search);
    renderEvent(); renderCatnav(); renderFilters(); renderDatebar(); renderGrid();
    renderPersonalRail(); renderNight();
  });
  else if (/go(=|%3D)stylist/i.test(location.search)) { const sb = document.querySelector('.stylist'); if (sb) sb.hidden = false; }
  // เปิดชุดหรือเมนูค้างไว้ก่อน LINE ตอบ → เติมข้อมูลของลูกค้าให้ทันที
  if (gPainted && loggedIn) {
    if ($('#overlay').classList.contains('open') && $('#useDate') && $('#useDate').value) checkAvail(window._detailId);
    if ($('#menuOverlay').classList.contains('open')) openMenu();
  }
  renderWishTop();
  if (!gPainted && window.renderSpotlight) window.renderSpotlight(GARMENTS.filter(hasPrice));   // ยังไม่มีราคา = ยังจองไม่ได้ ไม่ดันขึ้นแถวเด่น
  const vd = $('#venueDate'); if (vd) { vd.min = shipDates().first; vd.value = shownDate(); }
  refreshStylistQuota();
  window.LLData?.bar();   // ถามคุกกี้โฆษณา หรือเก็บคำตอบเดิมไว้กับบัญชี
  if (loggedIn || CONFIG.USE_MOCK) { await maybeShowTerms(); maybeOnboard(); }
  restoreRentalChoice();
  routeDeepLink();
  applyPendingReferral();
}
// มาจาก flex ที่แชร์ลิงค์สถานที่เข้า LINE → เติมสถานที่ให้ + เปิดสไตลิสต์ทันที
async function startVenueFromLink(pid, name) {
  const el = $('#venueInput');
  if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (name) el.value = name; }
  const r = $('#vresult'); if (r) { r.className = 'vresult show'; r.innerHTML = `<span class="note">${lang==='th'?'กำลังเตรียมสถานที่ที่คุณแชร์มา…':'Setting up the place you shared…'}</span>`; }
  try {
    // pid → ดึงรายละเอียดเต็ม (รูป+โทน) ; ถ้าไม่มี pid ก็ใช้ชื่อค้นต่อ
    const rp = pid ? await window.API.resolvePlace({ place_id: pid }) : null;
    if (rp && rp.ok && rp.place && rp.place.name) {
      window.SELECTED_PLACE = rp.place;
      if (el) el.value = rp.place.name;
    } else if (name) {
      window.SELECTED_PLACE = null;   // ปล่อยให้ askVenue ค้นจากชื่อ
    }
  } catch (_e) { /* ปล่อยให้ askVenue จัดการต่อ */ }
  if (typeof askVenue === 'function') askVenue();
}

// ===== บัญชีรับเงินคืน + ที่อยู่จัดส่งหลายที่ (ธ.ค. 69) =====
// ถามระบบ 2 เรื่อง: customer_refund_account และ customer_address_list
// ระบบยังไม่เปิด (on:false) หรือเรียกไม่ได้ → _refund / _addr เป็น null ของใหม่ไม่ขึ้นเลย หน้าเว็บทำงานแบบเดิมทุกจุด
const REFUND_BANKS = [['kbank','กสิกรไทย','Kasikorn'],['scb','ไทยพาณิชย์','SCB'],['bbl','กรุงเทพ','Bangkok Bank'],['ktb','กรุงไทย','Krungthai'],['bay','กรุงศรี','Krungsri'],['ttb','ทีทีบี','ttb'],['gsb','ออมสิน','GSB'],['baac','ธ.ก.ส.','BAAC'],['uob','ยูโอบี','UOB'],['cimb','ซีไอเอ็มบี','CIMB'],['kkp','เกียรตินาคินภัทร','KKP'],['tisco','ทิสโก้','TISCO'],['lhb','แลนด์ แอนด์ เฮ้าส์','LH Bank'],['ghb','อาคารสงเคราะห์','GH Bank'],['other','อื่น ๆ','Other']];
let _refund = null;      // { has, method, bank, last4, account_name } · null = ไม่แสดง
let _addr = null;        // { max, items:[{id,label,address,is_default}] } · null = ไม่แสดง
let _shipPick = null;    // id ที่อยู่ที่ลูกค้าเลือกสำหรับการจองครั้งนี้ · null = ที่อยู่หลัก
let _xtraP = null, _xtraBusy = false;
// ค่าส่งพื้นที่ห่างไกล: ถามระบบตามที่อยู่ที่จะใช้ส่ง จำคำตอบต่อที่อยู่ · ถามไม่ได้หรือปิดอยู่ = ไม่มีอะไรเปลี่ยน
const _remoteMemo = {};
async function shipRemote() {
  const it = shipItem(), key = ((it && it.id) || 'main') + '|' + shipAddress();
  if (!(key in _remoteMemo)) {
    const d = await xRpc('customer_ship_remote', it && it.id ? { p_address_id: it.id } : {});
    if (!d) return null;   // ยังถามไม่ได้ ครั้งหน้าถามใหม่
    _remoteMemo[key] = d.on === true ? { on: true, remote: d.remote === true, fee: Math.round(Number(d.fee) || 0), id: (it && it.id) || null } : { on: false };
  }
  return _remoteMemo[key];
}
// ถามราคาโดยบอกระบบว่าที่อยู่ที่เลือกอยู่ห่างไกลไหม · rm ติดกลับไปกับคำตอบ ไว้แยกบรรทัดค่าส่ง
async function quoteShip(code, date, to, courier) {
  let rm = null;
  try { rm = await shipRemote(); } catch (e) { /**/ }
  const on = !!(rm && rm.on);
  const q = await window.API.quote(code, CUSTOMER, date, to, courier, on && rm.remote, on ? rm.id : null);
  if (q && !q.error) q._rm = on && rm.remote ? rm.fee : 0;
  return q;
}
// ยอดค่าส่งที่ระบบคิดมา แยกเป็น ค่าส่งปกติ กับ ส่วนพื้นที่ห่างไกล (แยกเฉพาะเมื่อยอดของระบบรวมส่วนนี้จริง)
function shipSplit(shipping, rmFee) {
  const sh = Math.round(Number(shipping) || 0), extra = rmFee > 0 && sh >= rmFee ? rmFee : 0;
  return { base: sh - extra, extra };
}
function remoteRow(extra) {
  if (!(extra > 0)) return '';
  return `<div class="qrow"><span>${lang === 'th' ? 'ค่าส่งพื้นที่ห่างไกล' : 'Remote area delivery'}${infoI('ขนส่งคิดเพิ่มสำหรับพื้นที่นี้ค่ะ', 'The courier adds this for your area')}</span><b>฿${extra.toLocaleString('en-US')}</b></div>`;
}
async function xRpc(fn, args) {
  if ((window.CONFIG && CONFIG.USE_MOCK) || !window.meRpc || !_isLoggedIn()) return null;
  try { const o = await window.meRpc(fn, args || {}); return o && !o.error && o.data && typeof o.data === 'object' ? o.data : null; }
  catch (e) { return null; }
}
function setRefund(d) { _refund = d && d.on === true ? d : null; }
function setAddr(d) {
  _addr = d && d.on === true && Array.isArray(d.items)
    ? { max: Number(d.max) || 5, items: d.items.filter(a => a && String(a.address || '').trim()) } : null;
  if (_shipPick && !(_addr && _addr.items.some(a => a.id === _shipPick))) _shipPick = null;
}
// retry = ลองถามใหม่เมื่อรอบก่อนยังไม่ได้คำตอบ (เปิดโปรไฟล์หรือออเดอร์)
function loadExtras(retry) {
  if (!_isLoggedIn()) return Promise.resolve();
  if (_xtraP && (_xtraBusy || !retry || (_refund && _addr))) return _xtraP;
  _xtraBusy = true;
  _xtraP = Promise.all([xRpc('customer_refund_account'), xRpc('customer_address_list')]).then(([r, a]) => {
    _xtraBusy = false;
    if (r || !_refund) setRefund(r);
    if (a || !_addr) setAddr(a);
    drawShipPick();
  }).catch(() => { _xtraBusy = false; });
  return _xtraP;
}

// ---------- บัญชีรับเงินคืน ----------
// "กสิกรไทย •••• 1234" · ไม่เคยมีเลขเต็มในหน้าเว็บ
function refundText() {
  if (!_refund || !_refund.has) return '';
  const th = lang === 'th', b = REFUND_BANKS.find(x => x[0] === _refund.bank);
  const nm = _refund.method === 'promptpay' ? (th ? 'พร้อมเพย์' : 'PromptPay')
    : b && b[0] !== 'other' ? (th ? b[1] : b[2]) : (th ? 'บัญชีธนาคาร' : 'Bank account');
  return `${nm} •••• ${String(_refund.last4 || '').replace(/\D/g, '').slice(-4)}`;
}
// บรรทัดสั้นในจุดที่มีเงินรอโอนคืน: มีบัญชีแล้วบอกปลายทาง ยังไม่มีให้ปุ่มกรอก · ระบบปิดอยู่ = ว่าง
function refundLine(cls) {
  if (!_refund) return '';
  const th = lang === 'th';
  return _refund.has ? `<div class="${cls || 'ohint'}">${th ? 'โอนคืนเข้า' : 'Refund goes to'} ${esc(refundText())}</div>`
    : `<div class="oactions"><button type="button" class="obtn ghost" onclick="openRefundForm()">${th ? 'กรอกบัญชีรับเงินคืน' : 'Add a refund account'}</button></div>`;
}
// โอนคืนมัดจำแล้วจริง = ระบบส่งหลักฐานการโอน หรือเวลาที่โอนมา (ไม่มีทั้งคู่ = ยังกำลังโอน)
function refundDone(p) {
  return !!(p && (p.refund_proof || p.refund_proof_url || p.proof_url || p.slip_url || p.refunded_at || p.deposit_refunded_at));
}
// การ์ดออเดอร์: รับชุดคืนแล้ว มีมัดจำ แต่ระบบยังไม่มีเวลาโอนคืน → "กำลังโอนคืนมัดจำค่ะ"
function depositWaiting(r) {
  if (!r || !(Number(r.deposit) > 0)) return false;
  if (r.deposit_refund_pending === true) return true;
  if (_refund && Array.isArray(_refund.waiting) && _refund.waiting.includes(r.rental_id || r.id)) return true;
  return r.status === 'returned' && Object.prototype.hasOwnProperty.call(r, 'deposit_refunded_at') && !r.deposit_refunded_at;
}
// การ์ดออเดอร์: ขึ้นเมื่อระบบบอกว่ามัดจำของรายการนี้ยังรอโอนคืน
function refundPending(r) {
  if (!_refund || !r || !(Number(r.deposit) > 0)) return false;
  if (r.deposit_refund_pending === true) return true;
  if (Array.isArray(_refund.waiting) && _refund.waiting.includes(r.rental_id || r.id)) return true;   // รายการที่ระบบบอกว่ามัดจำยังรอโอนคืน
  return r.status === 'returned' && Object.prototype.hasOwnProperty.call(r, 'deposit_refunded_at') && !r.deposit_refunded_at;
}
function drawRefundBox(form) {
  const box = $('#pRefundBox'); if (!box) return;
  refundPadClear();
  if (!_refund) { box.innerHTML = ''; return; }
  const th = lang === 'th', has = !!_refund.has, pp = has && _refund.method === 'promptpay';
  const head = `<div class="psec" id="pRefundSec">${th ? 'บัญชีรับเงินคืน' : 'Refund account'}${infoI('ใส่ไว้ก่อนได้ค่ะ ใช้โอนเงินคืน เช่น มัดจำ', 'Optional. We use it to transfer refunds such as your deposit')}</div>`;
  if (!form) {
    box.innerHTML = head + (has
      ? `<div class="addrrow"><div class="addrtx" id="pRefundNow">${esc(refundText())}</div>
          <div class="addract"><button type="button" onclick="drawRefundBox(true)">${th ? 'แก้ไข' : 'Edit'}</button><button type="button" onclick="refundDelete()">${th ? 'ลบ' : 'Delete'}</button></div></div>`
      : `<button type="button" class="addradd" id="pRefundAdd" onclick="drawRefundBox(true)">${th ? 'กรอกบัญชีรับเงินคืน' : 'Add a refund account'}</button>`)
      + `<div class="subhint pmsg" id="pRefundMsg" role="status"></div>`;
    return;
  }
  // กรอกให้ง่ายที่สุด: แตะเลือกธนาคาร พิมพ์เลข กดบันทึก · ไม่มีช่องชื่อบัญชี ไม่มีช่องติ๊ก
  const top = REFUND_TOP.map(k => REFUND_BANKS.find(b => b[0] === k)), rest = REFUND_BANKS.filter(b => !REFUND_TOP.includes(b[0]));
  const cur = has && !pp ? _refund.bank : '', curRest = !!cur && !REFUND_TOP.includes(cur);
  _rVals = { bank: '', promptpay: '' };
  box.innerHTML = head + `<div class="addrrow" id="pRefundForm">
      <div class="durchips" id="rMethod" style="margin-bottom:14px">
        <button type="button" data-k="bank" onclick="refundMethod('bank',true)">${th ? 'บัญชีธนาคาร' : 'Bank account'}</button>
        <button type="button" data-k="promptpay" onclick="refundMethod('promptpay',true)">${th ? 'พร้อมเพย์' : 'PromptPay'}</button>
      </div>
      <div class="field" id="rBankF"><label>${th ? 'ธนาคาร' : 'Bank'}</label>
        <div class="durchips bankgrid" id="rBanks">
          ${top.map(b => `<button type="button" data-k="${b[0]}" class="${cur === b[0] ? 'on' : ''}" onclick="refundBank(this)">${th ? b[1] : b[2]}</button>`).join('')}
          <button type="button" data-k="" class="${curRest ? 'on' : ''}" onclick="refundBank(this)">${th ? 'อื่น ๆ' : 'Other'}</button>
        </div>
        <select id="rBank" style="margin-top:8px" ${curRest ? '' : 'hidden'} onchange="refundFocusNo()"><option value="">${th ? 'เลือกธนาคาร' : 'Choose a bank'}</option>${rest.map(b => `<option value="${b[0]}" ${cur === b[0] ? 'selected' : ''}>${th ? b[1] : b[2]}</option>`).join('')}</select>
        <div class="subhint pmsg" id="rBankMsg" role="status"></div>
      </div>
      <div class="field"><label for="rNo" id="rNoL"></label><input id="rNo" inputmode="numeric" autocomplete="off" oninput="refundNoInput(this)">
        <div class="subhint pmsg" id="pRefundMsg" role="status"></div>
      </div>
      <div class="addract" style="margin-top:0"><button type="button" class="on" id="rSave" onclick="refundSave()">${th ? 'บันทึกบัญชี' : 'Save account'}</button><button type="button" onclick="drawRefundBox(false)">${th ? 'ยกเลิก' : 'Cancel'}</button></div>
      <div class="subhint" data-irow style="display:flex;align-items:center;justify-content:center;gap:6px;margin-top:10px;font-size:12px;color:#6B6A65;line-height:1.6;text-align:center"><span style="text-wrap:balance">${th ? 'กดบันทึก คือยินยอมให้ LLOOP เก็บเลขนี้ไว้โอนเงินคืน' : 'Saving means you agree that LLOOP keeps this number to transfer refunds'}</span>${infoI('ใช้โอนเงินคืนเท่านั้น เช่น มัดจำ\nเจ้าของร้านเท่านั้นที่เห็นเลขเต็ม\nลบได้ทุกเมื่อค่ะ', 'Used only for refunds such as your deposit\nOnly the shop owner sees the full number\nYou can delete it any time')}</div>
    </div>`;
  refundMethod(pp ? 'promptpay' : 'bank');
}
const REFUND_TOP = ['kbank', 'scb', 'bbl', 'ktb', 'bay', 'gsb'];   // ธนาคารที่แตะเลือกได้เลย ที่เหลืออยู่หลังชิป "อื่น ๆ"
let _rVals = { bank: '', promptpay: '' };   // เลขที่พิมพ์ค้างไว้ของแต่ละแบบ สลับไปมาไม่หาย
function refundCurMethod() { const b = $('#rMethod button.on'); return b ? b.dataset.k : ''; }
function refundFocusNo() { const n = $('#rNo'); if (n) { try { n.focus({ preventScroll: true }); } catch (e) { /**/ } } }
function refundNoInput(el) { el.value = el.value.replace(/\D/g, '').slice(0, refundCurMethod() === 'promptpay' ? 13 : 15); refundMsgClear(); }   // วางเลขที่มีเว้นวรรคหรือขีดได้ เหลือแต่ตัวเลข
function refundMsgClear() { ['pRefundMsg', 'rBankMsg'].forEach(id => { const m = $('#' + id); if (m) { m.textContent = ''; m.classList.remove('warn'); } }); }
function refundMethod(k, tapped) {
  const th = lang === 'th', pp = k === 'promptpay', n = $('#rNo'), was = refundCurMethod();
  if (n && was) _rVals[was] = n.value;
  document.querySelectorAll('#rMethod button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
  const f = $('#rBankF'); if (f) f.hidden = pp;
  const l = $('#rNoL'); if (l) l.textContent = pp ? (th ? 'เบอร์มือถือ หรือเลขบัตรประชาชน' : 'Mobile number or national ID') : (th ? 'เลขบัญชี' : 'Account number');
  // พร้อมเพย์: ใส่เบอร์ในโปรไฟล์ให้ก่อน กดบันทึกได้เลย (แก้ได้)
  const phone = String((CUSTOMER && CUSTOMER.phone) || '').replace(/\D/g, '');
  if (pp && !_rVals.promptpay && /^0\d{9}$/.test(phone)) _rVals.promptpay = phone;
  if (n) n.value = _rVals[k] || '';
  refundMsgClear();
  if (tapped) refundFocusNo();
}
function refundBank(btn) {
  document.querySelectorAll('#rBanks button').forEach(b => b.classList.toggle('on', b === btn));
  const sel = $('#rBank'); if (sel) { sel.hidden = !!btn.dataset.k; if (btn.dataset.k) sel.value = ''; }
  refundMsgClear();
  if (btn.dataset.k) refundFocusNo();   // เลือก "อื่น ๆ" → เลือกธนาคารจากรายการก่อน แล้วค่อยไปช่องเลข
}
let _refundBusy = false;
async function refundSave() {
  if (_refundBusy || !_refund) return;
  const th = lang === 'th', btn = $('#rSave');
  const warn = (tx, el, id) => { const m = $('#' + (id || 'pRefundMsg')); if (m) { m.textContent = tx; m.classList.add('warn'); } if (el) { try { el.focus({ preventScroll: true }); } catch (e) { /**/ } } };
  const method = refundCurMethod() || 'bank', chip = $('#rBanks button.on');
  const bank = method === 'bank' ? ((chip && chip.dataset.k) || (chip ? $('#rBank').value : '')) : null;
  const no = ($('#rNo').value || '').replace(/\D/g, '');
  const tBank = th ? 'เลือกธนาคารก่อนนะคะ' : 'Please choose a bank';
  const tNo = method === 'bank' ? (th ? 'เลขบัญชี 10 ถึง 15 หลักค่ะ' : 'Account numbers have 10 to 15 digits') : (th ? 'ใส่เบอร์มือถือ 10 หลัก หรือเลขบัตร 13 หลักค่ะ' : 'Enter a 10 digit mobile number or a 13 digit ID');
  refundMsgClear();
  if (method === 'bank' && !bank) return warn(tBank, chip && !chip.dataset.k ? $('#rBank') : null, 'rBankMsg');
  if (method === 'bank' ? !/^\d{10,15}$/.test(no) : !/^(0\d{9}|\d{13})$/.test(no)) return warn(tNo, $('#rNo'));
  const label = btn ? btn.textContent : '';
  _refundBusy = true; if (btn) { btn.disabled = true; btn.textContent = th ? 'กำลังบันทึก' : 'Saving'; }
  const res = await xRpc('customer_refund_account_save', { p: { method, bank, account_no: no, consent: true } });   // กดบันทึก = ยินยอม (บอกไว้ใต้ปุ่ม)
  _refundBusy = false; if (btn) { btn.disabled = false; btn.textContent = label; }
  if (!res || res.ok !== true) {
    const e = res && res.error;
    return e === 'bad_bank' ? warn(tBank, null, 'rBankMsg') : warn(e === 'bad_number' ? tNo : (th ? 'ยังบันทึกไม่สำเร็จค่ะ กดอีกครั้งได้เลยนะคะ' : 'That did not save. Please try again'), e === 'bad_number' ? $('#rNo') : null);
  }
  _refund = Object.assign({}, _refund, { on: true, has: true, method, bank, last4: String(res.last4 || no.slice(-4)), account_name: null });
  drawRefundBox(false);
  toast(th ? 'บันทึกบัญชีแล้วค่ะ' : 'Account saved');
}
async function refundDelete() {
  if (_refundBusy || !_refund || !_refund.has) return;
  const th = lang === 'th';
  if (!confirm(th ? 'ลบบัญชีรับเงินคืนนี้ใช่ไหมคะ' : 'Delete this refund account?')) return;
  _refundBusy = true;
  const res = await xRpc('customer_refund_account_delete', {});
  _refundBusy = false;
  if (!res || res.ok !== true) { const m = $('#pRefundMsg'); if (m) { m.textContent = th ? 'ยังลบไม่สำเร็จค่ะ กดอีกครั้งได้เลยนะคะ' : 'That did not go through. Please try again'; m.classList.add('warn'); } return; }
  _refund = Object.assign({}, _refund, { has: false, method: null, bank: null, last4: null, account_name: null });
  drawRefundBox(false);
  toast(th ? 'ลบบัญชีแล้วค่ะ' : 'Account deleted');
}
// เปิดโปรไฟล์ตรงหมวดบัญชีรับเงินคืน พร้อมฟอร์ม (ลิงก์ ?go=refund และปุ่มในออเดอร์) · ระบบปิดอยู่ = เปิดโปรไฟล์ตามปกติ
// ที่ว่างท้ายหน้าที่เติมไว้ตอนเปิดฟอร์มจากลิงก์ เอาออกเมื่อฟอร์มปิด บันทึก ลบ หรือปิดโปรไฟล์
let _refundPad = null;
function refundPadClear() { if (_refundPad) { _refundPad.style.paddingBottom = ''; _refundPad = null; } }
async function openRefundForm() {
  if (!requireCustomer('profile')) return;
  closeOrders(); closePayConfirm();
  openProfile();
  try { await loadExtras(true); } catch (e) { /**/ }
  if (!_refund || !$('#pRefundBox')) return;
  drawRefundBox(true);
  // ตัวเลือกแรกของฟอร์มอยู่บนสุดของจอ (เนื้อหาข้างล่างสั้นไป เติมที่ว่างท้ายหน้าให้เลื่อนถึง)
  const el = $('#rMethod'), cont = el && el.closest('.sheet'), pf = el && el.closest('.pform');
  if (!el || !cont) return;
  const top = el.getBoundingClientRect().top - cont.getBoundingClientRect().top + cont.scrollTop - 12;
  const short = top - (cont.scrollHeight - cont.clientHeight);
  if (short > 0 && pf) {
    pf.style.paddingBottom = (parseFloat(getComputedStyle(pf).paddingBottom) + short) + 'px';
    _refundPad = pf;
    // ลูกค้าเลื่อนกลับขึ้นไปจนที่ว่างพ้นจอ → เอาที่ว่างออก (หน้าไม่ขยับ)
    const back = () => { if (_refundPad !== pf) { cont.removeEventListener('scroll', back); return; } if (cont.scrollTop + cont.clientHeight <= cont.scrollHeight - short) { cont.removeEventListener('scroll', back); refundPadClear(); } };
    cont.addEventListener('scroll', back, { passive: true });
  }
  cont.scrollTo({ top });
}

// ---------- ที่อยู่จัดส่งหลายที่ ----------
const ADDR_TAGS = [['บ้าน', 'Home'], ['ที่ทำงาน', 'Work']];
function addrLabel(l) {
  const s = String(l || '').trim() || 'บ้าน';
  if (lang === 'th') return s;
  const k = ADDR_TAGS.find(x => x[0] === s); return k ? k[1] : s === 'อื่น ๆ' ? 'Other' : s;
}
function addrMain() { return (_addr && (_addr.items.find(a => a.is_default) || _addr.items[0])) || null; }
// ที่อยู่ของการจองครั้งนี้ · มีตัวเลือกเมื่อมีตั้งแต่ 2 ที่อยู่ ไม่งั้นใช้ที่อยู่ในโปรไฟล์ตามเดิม
function shipItem() { return _addr && _addr.items.length > 1 ? (_addr.items.find(a => a.id && a.id === _shipPick) || addrMain()) : null; }
function shipAddress() { const it = shipItem(); return (it && it.address) || (CUSTOMER && CUSTOMER.address) || ''; }
function shipTag() { const it = shipItem(); return it ? addrLabel(it.label) : ''; }
// หลังบันทึกหรือลบ: ที่อยู่หลักในรายการ = ที่อยู่ในโปรไฟล์ ที่ทุกหน้าใช้อยู่
function addrApply(d) {
  if (d && d.on === true && Array.isArray(d.items)) setAddr(d);
  const m = addrMain(); if (m && m.address) CUSTOMER.address = m.address;
  drawAddrList(); drawShipPick(); shipChanged();
}
function drawAddrList() {
  const box = $('#pAddrBox'); if (!box || !_addr) return;
  const th = lang === 'th', items = _addr.items, n = items.length;
  box.innerHTML = `<div class="field" id="pAddrList"><label>${th ? 'ที่อยู่จัดส่ง' : 'Delivery address'}</label>
    ${items.map((a, i) => `<div class="addrrow">
      <div class="addrhd"><span class="addrtag">${esc(addrLabel(a.label))}</span>${a.is_default ? `<span class="addrmain">${th ? 'ที่อยู่หลัก' : 'Main address'}</span>` : ''}</div>
      <div class="addrtx">${esc(a.address)}</div>
      <div class="addract"><button type="button" onclick="openAddrSheet(${i})">${th ? 'แก้ไข' : 'Edit'}</button>${a.id && !a.is_default ? `<button type="button" onclick="addrSetMain(${i})">${th ? 'ตั้งเป็นหลัก' : 'Set as main'}</button>` : ''}${a.id && n > 1 ? `<button type="button" onclick="addrDelete(${i})">${th ? 'ลบ' : 'Delete'}</button>` : ''}</div>
    </div>`).join('')}
    ${n < _addr.max ? `<button type="button" class="addradd" id="pAddrAdd" onclick="openAddrSheet(-1)">${th ? 'เพิ่มที่อยู่' : 'Add an address'}</button>` : ''}
    <div class="subhint pmsg" id="pAddrMsg" role="status"></div></div>`;
}
// โปรไฟล์ (ไม่ใช่ฟอร์มสั้นครั้งแรก): ช่องที่อยู่ช่องเดียวกลายเป็นรายการ เมื่อระบบเปิดแล้ว และลูกค้ายังไม่ได้พิมพ์แก้ในช่องเดิม
function profileExtras() {
  if (!$('#pRefundForm')) drawRefundBox(false);   // ฟอร์มที่เปิดค้างอยู่ไม่วาดทับ
  const box = $('#pAddrBox'), ta = $('#pAddrDetail');
  if (!box || !_addr || $('#pAddrList')) return;
  if (ta && box.contains(ta) && ta.value !== (CUSTOMER.address || '')) return;
  drawAddrList();
}
let _addrEdit = null, _addrBusy = false;
function closeAddrSheet() { const o = document.getElementById('addrOverlay'); if (o) o.remove(); _addrEdit = null; }
function openAddrSheet(i) {
  if (!_addr) return;
  const th = lang === 'th', a = i >= 0 ? _addr.items[i] : null;
  if (i >= 0 && !a) return;
  if (!a && _addr.items.length >= _addr.max) return;
  closeAddrSheet();
  const used = _addr.items.map(x => String(x.label || '').trim());
  const lab = a ? (String(a.label || '').trim() || 'บ้าน') : (ADDR_TAGS.map(x => x[0]).find(x => !used.includes(x)) || '');
  const kind = ADDR_TAGS.some(x => x[0] === lab) ? lab : 'other';
  _addrEdit = { id: a ? a.id : null, legacy: !!(a && !a.id), main: !!(a && a.is_default) || !_addr.items.length };
  const ov = document.createElement('div');
  ov.id = 'addrOverlay'; ov.className = 'payov';
  ov.onclick = (e) => { if (e.target === ov) closeAddrSheet(); };
  ov.innerHTML = `<div class="paysheet" role="dialog" aria-modal="true" style="text-align:left">
    <button class="psx" onclick="closeAddrSheet()" aria-label="${th ? 'ปิด' : 'Close'}">×</button>
    <div class="ps-ok" style="text-align:center;margin-bottom:16px">${a ? (th ? 'แก้ไขที่อยู่' : 'Edit address') : (th ? 'เพิ่มที่อยู่' : 'Add an address')}</div>
    <div class="field"><label>${th ? 'ชื่อที่อยู่' : 'Tag'}</label>
      <div class="durchips" id="aTag">
        ${ADDR_TAGS.map(x => `<button type="button" data-k="${x[0]}" class="${kind === x[0] ? 'on' : ''}" onclick="addrTag(this)">${th ? x[0] : x[1]}</button>`).join('')}
        <button type="button" data-k="other" class="${kind === 'other' ? 'on' : ''}" onclick="addrTag(this)">${th ? 'อื่น ๆ' : 'Other'}</button>
      </div>
      <input id="aTagOther" maxlength="20" style="margin-top:8px" ${kind === 'other' ? '' : 'hidden'} placeholder="${th ? 'เช่น คอนโด' : 'e.g. Condo'}" value="${kind === 'other' && lab !== 'อื่น ๆ' ? esc(lab) : ''}">
    </div>
    <div class="field"><label>${th ? 'ที่อยู่จัดส่ง' : 'Delivery address'}</label>
      <textarea id="pAddrDetail" rows="2" autocomplete="shipping street-address" inputmode="text" placeholder="${th ? 'บ้านเลขที่ / หมู่บ้านหรือคอนโด / ซอย / ถนน' : 'House no. / building / soi / road'}">${a ? esc(a.address) : ''}</textarea>
    </div>
    <div class="frow">
      <div class="field"><label>${th ? 'รหัสไปรษณีย์' : 'Postal code'}</label><input id="pZip" inputmode="numeric" autocomplete="postal-code" placeholder="${th ? 'เช่น 10310' : 'e.g. 10310'}" oninput="onZipInput()"></div>
      <div class="field"><label>${th ? 'ตำบล/แขวง' : 'Subdistrict'}</label><select id="pTambon" onchange="onTambonPick()"><option value="">${th ? '  ใส่รหัสก่อน  ' : 'enter code first'}</option></select></div>
    </div>
    <div class="frow">
      <div class="field"><label>${th ? 'อำเภอ/เขต' : 'District'}</label><input id="pAmphoe" readonly placeholder="${th ? 'เติมอัตโนมัติ' : 'auto'}"></div>
      <div class="field"><label>${th ? 'จังหวัด' : 'Province'}</label><input id="pProvince" readonly placeholder="${th ? 'เติมอัตโนมัติ' : 'auto'}"></div>
    </div>
    ${_addrEdit.main ? '' : `<label style="display:flex;align-items:center;gap:8px;font-size:13.5px;line-height:1.6;margin-bottom:6px"><input type="checkbox" id="aMain" style="width:18px;height:18px;flex:none">${th ? 'ตั้งเป็นที่อยู่หลัก' : 'Set as main'}</label>`}
    <div class="subhint pmsg" id="aMsg" role="status"></div>
    <button class="savebtn" id="aSave" onclick="saveAddr()">${th ? 'บันทึกที่อยู่' : 'Save address'}</button>
  </div>`;
  document.body.appendChild(ov);
  _zipEntries = [];
}
function addrTag(btn) {
  document.querySelectorAll('#aTag button').forEach(b => b.classList.toggle('on', b === btn));
  const o = $('#aTagOther'); if (o) { o.hidden = btn.dataset.k !== 'other'; if (!o.hidden) { try { o.focus({ preventScroll: true }); } catch (e) { /**/ } } }
}
function addrErrText(e) {
  const th = lang === 'th';
  return e === 'bad_address' ? (th ? 'กรอกที่อยู่ให้ครบก่อนนะคะ' : 'Please enter the full address')
    : e === 'max' ? (th ? `เพิ่มได้สูงสุด ${(_addr && _addr.max) || 5} ที่อยู่ค่ะ` : `You can keep up to ${(_addr && _addr.max) || 5} addresses`)
    : e === 'last' ? (th ? 'ที่อยู่นี้เป็นที่อยู่เดียว แก้ไขได้เลยค่ะ' : 'This is your only address. You can edit it')
    : (th ? 'ยังบันทึกไม่สำเร็จค่ะ กดอีกครั้งได้เลยนะคะ' : 'That did not save. Please try again');
}
async function saveAddr() {
  if (!_addrEdit || _addrBusy || !_addr) return;
  const th = lang === 'th', m = $('#aMsg'), btn = $('#aSave');
  const warn = (tx, el) => { if (m) { m.textContent = tx; m.classList.add('warn'); } if (el) { try { el.focus(); } catch (e) { /**/ } } };
  if (m) { m.textContent = ''; m.classList.remove('warn'); }
  const k = ($('#aTag button.on') || { dataset: {} }).dataset.k || 'other';
  const label = (k === 'other' ? ($('#aTagOther').value || '').trim() || 'อื่น ๆ' : k).slice(0, 20);   // ไม่ได้ตั้งชื่อเอง = ป้าย "อื่น ๆ"
  const address = composeAddress();
  if (address.replace(/\s+/g, ' ').trim().length < 10) return warn(addrErrText('bad_address'), $('#pAddrDetail'));
  const p = _addrEdit.legacy ? { legacy: true, label, address }
    : { id: _addrEdit.id || null, label, address, is_default: _addrEdit.main || !!($('#aMain') && $('#aMain').checked) };
  const txt = btn ? btn.textContent : '';
  _addrBusy = true; if (btn) { btn.disabled = true; btn.textContent = th ? 'กำลังบันทึก' : 'Saving'; }
  const res = await xRpc('customer_address_save', { p });
  _addrBusy = false; if (btn) { btn.disabled = false; btn.textContent = txt; }
  if (!res || res.ok !== true) return warn(addrErrText(res && res.error));
  closeAddrSheet();
  addrApply(res);
  toast(th ? 'บันทึกที่อยู่แล้วค่ะ' : 'Address saved');
}
async function addrSetMain(i) {
  const a = _addr && _addr.items[i]; if (!a || !a.id || _addrBusy) return;
  _addrBusy = true;
  const res = await xRpc('customer_address_save', { p: { id: a.id, label: a.label, address: a.address, is_default: true } });
  _addrBusy = false;
  if (!res || res.ok !== true) { const m = $('#pAddrMsg'); if (m) { m.textContent = addrErrText(res && res.error); m.classList.add('warn'); } return; }
  addrApply(res);
  toast(lang === 'th' ? 'ตั้งเป็นที่อยู่หลักแล้วค่ะ' : 'Main address updated');
}
async function addrDelete(i) {
  const a = _addr && _addr.items[i]; if (!a || !a.id || _addrBusy) return;
  const th = lang === 'th';
  if (!confirm(th ? `ลบที่อยู่ ${addrLabel(a.label)} ใช่ไหมคะ` : `Delete the ${addrLabel(a.label)} address?`)) return;
  _addrBusy = true;
  const res = await xRpc('customer_address_delete', { p_id: a.id });
  _addrBusy = false;
  if (!res || res.ok !== true) { const m = $('#pAddrMsg'); if (m) { m.textContent = addrErrText(res && res.error); m.classList.add('warn'); } return; }
  addrApply(res);
  toast(th ? 'ลบที่อยู่แล้วค่ะ' : 'Address deleted');
}

// ---------- ที่อยู่ของการจองที่ยังไม่ส่ง: ดูและเปลี่ยนได้ในการ์ดออเดอร์ ----------
// customer_rental_ships → { on, items:[{ rental_id, label, address, can_change }] } · ระบบปิดหรือเรียกไม่ได้ = _ships เป็น null
let _ships = null;
async function loadShips() {
  const d = await xRpc('customer_rental_ships');
  _ships = d && d.on === true && Array.isArray(d.items) ? d.items : null;
}
function shipOf(rentalId) { return (_ships && _ships.find(x => x.rental_id === rentalId)) || null; }
function orderShipRow(r) {
  if (!['hold', 'reserved'].includes(r.status)) return '';
  const th = lang === 'th', sp = shipOf(r.rental_id), label = sp ? sp.label : (_ships ? '' : r.ship_label);
  if (!label) return '';
  const can = !!(sp && sp.can_change === true && _addr && _addr.items.filter(a => a.id).length > 1);
  return `<div class="orow"><span>${th ? 'ส่งที่' : 'Deliver to'}</span>${can ? `<span class="oocc-wrap"><span class="oocc-val">${esc(addrLabel(label))}</span><button type="button" class="oocc-edit" style="margin-left:10px" onclick="openShipChange('${r.rental_id}')">${th ? 'เปลี่ยน' : 'Change'}</button></span>` : esc(addrLabel(label))}</div>`;
}
let _shipChange = null, _shipChangeBusy = false;
function closeShipChange() { const o = document.getElementById('shipChangeOverlay'); if (o) o.remove(); _shipChange = null; document.body.style.overflow = $('#ordersOverlay') && $('#ordersOverlay').classList.contains('open') ? 'hidden' : ''; }
function openShipChange(rentalId) {
  const sp = shipOf(rentalId), r = _myRentals.find(x => x.rental_id === rentalId);
  if (!sp || !r || !_addr) return;
  closeShipChange();
  _shipChange = rentalId;
  const th = lang === 'th';
  const cur = _addr.items.find(a => a.id && String(a.address || '').trim() === String(sp.address || '').trim());
  const ov = document.createElement('div');
  ov.id = 'shipChangeOverlay'; ov.className = 'payov';
  ov.onclick = (e) => { if (e.target === ov) closeShipChange(); };
  ov.innerHTML = `<div class="paysheet" role="dialog" aria-modal="true">
    <button class="psx" onclick="closeShipChange()" aria-label="${th ? 'ปิด' : 'Close'}">×</button>
    <div class="ps-ok">${th ? 'ส่งที่' : 'Deliver to'}</div>
    <div class="ps-sub">${esc(r.name || '')}${r.use_date ? ` · ${th ? 'วันรับ' : 'Day 1'} ${fmtDay(r.use_date)}` : ''}</div>
    <div class="shippick" style="margin:16px 0 0;text-align:left">
      <div class="prefchips" style="justify-content:center">${_addr.items.map((a, i) => a.id ? `<button type="button" class="prefchip${a === cur ? ' on' : ''}" onclick="shipChangePick(${i})">${esc(addrLabel(a.label))}</button>` : '').join('')}</div>
      <div class="spa" id="shipChangeAddr" style="text-align:center">${esc(String(sp.address || '').replace(/\s+/g, ' '))}</div>
    </div>
    <div class="ps-sub" id="shipChangeMsg" role="status"></div>
  </div>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
}
// แตะที่อยู่ = บันทึกเลย · ที่อยู่ที่ส่งไม่ทันวันใช้ไม่บันทึก
async function shipChangePick(i) {
  const a = _addr && _addr.items[i], rentalId = _shipChange, sp = shipOf(rentalId), r = _myRentals.find(x => x.rental_id === rentalId);
  if (!a || !a.id || !sp || !r || _shipChangeBusy) return;
  const th = lang === 'th', m = $('#shipChangeMsg');
  const say = tx => { if (m) { m.className = 'ps-sub ps-warn'; m.textContent = tx; } };
  if ($('#shipChangeChat')) $('#shipChangeChat').remove();
  if (String(a.address || '').trim() === String(sp.address || '').trim()) { closeShipChange(); return; }
  if (r.use_date && window.API.shipDates(a.address).first > r.use_date) return say(th ? 'ที่อยู่นี้ส่งไม่ทันวันใช้ค่ะ' : 'This address is too far to arrive in time');
  _shipChangeBusy = true;
  document.querySelectorAll('#shipChangeOverlay .prefchip').forEach(b => { b.disabled = true; });
  const res = await xRpc('customer_rental_address_set', { p_rental: rentalId, p_id: a.id });
  _shipChangeBusy = false;
  document.querySelectorAll('#shipChangeOverlay .prefchip').forEach(b => { b.disabled = false; });
  if (res && res.error === 'fee_higher') {
    say(th ? 'ที่อยู่นี้มีค่าส่งเพิ่ม ทักแชตให้ทีมช่วยเปลี่ยนได้เลยค่ะ' : 'This address has an extra delivery fee. Message us and we will change it for you');
    if (m && !$('#shipChangeChat')) m.insertAdjacentHTML('afterend', `<a class="ps-line" id="shipChangeChat" href="${window.API.lineChat(th ? `ขอเปลี่ยนที่อยู่จัดส่ง ${r.name || r.code || ''} เป็น ${addrLabel(a.label)} ค่ะ` : `Please change the delivery address of ${r.name || r.code || ''} to ${addrLabel(a.label)}`)}" target="_blank" rel="noopener">${th ? 'เปิดแชต LINE ของ LLOOP' : 'Open the LLOOP LINE chat'}</a>`);
    return;
  }
  if (!res || res.ok !== true) return say(res && res.error === 'shipped' ? (th ? 'ชุดนี้ส่งออกแล้วค่ะ' : 'This dress has already shipped') : (th ? 'ยังบันทึกไม่สำเร็จค่ะ กดอีกครั้งได้เลยนะคะ' : 'That did not save. Please try again'));
  sp.label = res.label || a.label; sp.address = res.address || a.address;
  closeShipChange();
  try { await loadShips(); } catch (e) { /**/ }   // ชุดในตะกร้าเดียวกันเปลี่ยนพร้อมกัน
  drawOrders();
  toast(th ? 'เปลี่ยนที่อยู่แล้วค่ะ' : 'Address changed');
}

// ---------- เลือกที่อยู่ตอนจอง (ขึ้นเมื่อมีตั้งแต่ 2 ที่อยู่) ----------
function shipPickHtml() {
  const cur = shipItem(); if (!cur) return '';
  const th = lang === 'th';
  return `<div class="spl">${th ? 'ส่งที่' : 'Deliver to'}</div>
    <div class="prefchips">${_addr.items.map((a, i) => `<button type="button" class="prefchip${a === cur ? ' on' : ''}" onclick="pickShip(${i})">${esc(addrLabel(a.label))}</button>`).join('')}</div>
    <div class="spa">${esc(String(cur.address || '').replace(/\s+/g, ' '))}</div>`;
}
function drawShipPick() { document.querySelectorAll('[data-shippick]').forEach(el => { el.innerHTML = shipPickHtml(); }); }
function pickShip(i) {
  const a = _addr && _addr.items[i]; if (!a) return;
  _shipPick = a.id || null;
  drawShipPick(); shipChanged();
}
// ที่อยู่ปลายทางเปลี่ยน → วันที่ส่งทันเปลี่ยนตาม: วาดปฏิทินและตะกร้าใหม่ วันที่เลือกไว้ถ้าส่งไม่ทันแล้วให้เลือกใหม่
function shipChanged() {
  const id = window._detailId;
  if (id && $('#overlay') && $('#overlay').classList.contains('open') && $('#availcal') && $('#useDate')) {
    const date = $('#useDate').value;
    if (date && dateMode(date) === 'no') {
      tooSoon(); $('#useDate').value = ''; gCalSel = null;
      const am = $('#availMsg'); if (am) am.textContent = '';
      syncMess(id); if ($('#quotebox')) $('#quotebox').innerHTML = '';
      gCalMo = calMonthOf(shipDates().first);
    }
    renderAvailCalendar(id);
    if ($('#useDate').value) checkAvail(id);
  }
  if ($('#cartOverlay') && $('#cartOverlay').classList.contains('open') && gCart.length) openCart();
}
// ก่อนส่งคำสั่งจอง: บอกระบบว่าการจองนี้ส่งที่ไหน · เรียกไม่ได้ก็จองต่อ ไม่ขวางการจอง
async function shipPickSend() {
  try {
    if (!_addr) return;
    const it = shipItem() || addrMain();
    if (it && it.id) await xRpc('customer_ship_pick_set', { p_id: it.id });
  } catch (e) { /**/ }
}

// rich menu deep-link: เปิด LIFF ?go=menu|foryou|orders|hair|impact|profile|stylist แล้วเด้งไปหน้านั้น
function routeDeepLink() {
  try {
    const qs = new URLSearchParams(location.search);
    // เปิดจาก rich menu/การ์ดใน LINE: ค่า ?go=... ถูกห่อมาในพารามิเตอร์ "liff.state"
    // (SDK จะแกะให้ก็ต่อเมื่อ liff.init เสร็จ ซึ่งช้ากว่าจุดนี้) → แกะเองตรงนี้เลย ไม่ต้องรอ
    const lsRaw = qs.get('liff.state') || '';
    const ls = lsRaw ? new URLSearchParams(lsRaw.replace(/^\?/, '')) : null;
    // deep-link จากการ์ด LINE: ?garment=CODE → เปิด detail ของชุดนั้นทันที
    const gcode = qs.get('garment') || (ls && ls.get('garment'));
    // มาจากฟีดชุมชน (?look=ID) → log attribution ให้ครีเอเตอร์ได้ส่วนแบ่งเมื่อเช่าตาม
    const lookId = qs.get('look') || (ls && ls.get('look'));
    if (lookId && window.API && window.API.logLookView) { try { window.API.logLookView(lookId, gcode); } catch (e) {} }
    // มาจากลิงก์ชวนเช่าของครีเอเตอร์ (?ref=handle) → log affiliate (แชร์นอกแอปก็ได้เครดิต)
    const ref = qs.get('ref') || (ls && ls.get('ref'));
    if (ref && window.API && window.API.logRef) { try { window.API.logRef(ref, gcode); } catch (e) {} }
    if (gcode) {
      const g = GARMENTS.find(x => (x.code || '').toLowerCase() === gcode.toLowerCase());
      // ?date=YYYY-MM-DD (จากการ์ด waitlist "ถึงคิวคุณ") → เปิด detail พร้อมเติมวันที่ให้เลย
      const wd = qs.get('date') || (ls && ls.get('date'));
      if (wd && /^\d{4}-\d{2}-\d{2}$/.test(wd)) gUseDate = wd;
      // จากการ์ดเช่าด่วน (&express=1) → ตั้งเป็นวันเร็วที่สุดที่ส่งได้
      const exp = qs.get('express') || (ls && ls.get('express'));
      if (exp === '1' && !gUseDate) gUseDate = shipDates().first;
      if (g) { setTimeout(() => openDetail(g.id), 80); return; }
    }
    // โค้ดชวนเพื่อนจากลิงก์ (?ref=CODE) เช่น แชร์ผ่านการ์ดเกม → ใช้อัตโนมัติเมื่อ login (เครดิต ฿50 ทั้งคู่ เมื่อเช่าครั้งแรก)
    if (ref) { try { localStorage.setItem('lloop_ref', ref.trim()); } catch (_e) {} applyPendingReferral(); }
    // มาจากการ์ดเกม quiz.html (?occasion=KEY&mood=...) → จำโอกาสไว้ให้ LLOOP Atelier ใช้ + กรองคลังให้ตรงงาน
    const occ = qs.get('occasion') || (ls && ls.get('occasion'));
    if (occ && OCCASIONS && Object.prototype.hasOwnProperty.call(window.I18N[lang].occ || {}, occ)) {
      window.gQuizOccasion = occ;
      window.gQuizMood = qs.get('mood') || (ls && ls.get('mood')) || '';
      try { setOccasion(occ); } catch (_e) {}
    }
    let go = qs.get('go') || (ls && ls.get('go')) || ((qs.get('bill') || (ls && ls.get('bill'))) ? 'bill' : '');
    if (!go) return;
    // แชร์ลิงค์สถานที่เข้า LINE → flex → ปุ่มพากลับเข้า LIFF พร้อม place id (pid) + ชื่อ (v)
    const pid = qs.get('pid') || (ls && ls.get('pid'));
    const pv = qs.get('v') || (ls && ls.get('v'));
    setTimeout(() => {
      if (go === 'stylist' && (pid || pv)) { startVenueFromLink(pid, pv); return; }
      if (go === 'menu') openMenu();
      else if (go === 'foryou') { if (!fForYou) toggleForYou(); }
      else if (go === 'orders') openOrders();
      else if (go === 'hair') { if (window.LloopHair) window.LloopHair.fromLink(qs.get('c') || (ls && ls.get('c')), qs.get('n') || (ls && ls.get('n')), qs.get('t') || (ls && ls.get('t'))); else openOrders(); }
      else if (go === 'bill') { if (requireCustomer('orders')) openBill(); }
      else if (go === 'pay' && window.Flow) Flow.goPay();        // การ์ด LINE: ดูยอดและแนบสลิป
      else if (go === 'return' && window.Flow) Flow.goReturn();  // การ์ด LINE: แจ้งเลขพัสดุส่งคืน
      else if (go === 'date' && window.Flow) Flow.goDate(qs.get('date') || (ls && ls.get('date')));   // การ์ด LINE: ดูชุดที่ว่างวันนั้น
      else if (go === 'standing') openStanding();   // การ์ด LINE: สถานะบัญชี
      else if (go === 'wallet') openWallet();
      else if (go === 'invite') openWallet(true);
      else if (go === 'saved') { if (!fWishOnly) toggleWishOnly(); scrollToEdit(); }
      else if (go === 'family') openFamily();
      else if (go === 'membership') openMembership();
      else if (go === 'impact') openImpact();
      else if (go === 'profile') openProfile();
      else if (go === 'refund') openRefundForm();   // การ์ด LINE: กรอกบัญชีรับเงินคืน
      else if (go === 'cart') openCart();
      else if (go === 'verify' || go === 'kyc') openKyc('');
      else if (go === 'stylist') {
        const el = $('#venueInput'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus(); }
        // มาจากการ์ดเกมพร้อมโอกาสแล้ว → ชวนเลือกวันที่ต่อ + เช็ก/โชว์โควต้า LLOOP Atelier ที่เหลือ
        if (window.gQuizOccasion) {
          const di = $('#venueDate'); if (di) di.classList.add('need');
          (async () => {
            const r = $('#vresult'); if (!r) return;
            let n = null; try { n = await window.API.stylistQuota?.(); } catch (_e) {}
            const th = lang === 'th';
            const head = th ? 'เลือกจาก “'+occName(window.gQuizOccasion)+'” แล้ว' : 'Picked “'+occName(window.gQuizOccasion)+'”';
            const body = th ? 'พิมพ์สถานที่ที่จะไป แล้วเลือกวันที่ สไตลิสต์จะเลือกชุดที่ว่างวันนั้นให้' : 'Type where you’re headed and pick a date · we’ll style you with what’s free that day';
            let quota;
            if (n == null) quota = th ? 'เข้าผ่าน LINE เพื่อใช้สิทธิ์สไตลิสต์' : 'Sign in via LINE to use the stylist';
            else if (n <= 0) quota = !flowFix() ? (th ? 'สิทธิ์สไตลิสต์รอบนี้หมดแล้ว ดูชุดในคลังเองได้เลย หรือรอรอบสิทธิ์ถัดไป' : 'No stylist credits left this round · browse freely or wait for the next cycle')
              : th ? 'สิทธิ์สไตลิสต์ฟรีใช้ครบแล้วค่ะ เช่าชุด 1 ครั้ง รับเพิ่ม 3 ครั้ง' : 'Your free stylist sessions are used. Each rental adds 3 more';
            else quota = th ? `ขั้นนี้ใช้สิทธิ์สไตลิสต์ 1 ครั้ง · คุณเหลืออีก <b style="color:var(--ok)">${n}</b> ครั้ง` : `This uses 1 stylist credit · you have <b style="color:var(--ok)">${n}</b> left`;
            r.className = 'vresult show';
            r.innerHTML = `<div class="note"><b style="color:var(--ink)">${head}</b><br>${body}<br><span style="color:var(--clay,#A75F3A)">${quota}</span></div>`;
          })();
        }
      }
    }, 80);
  } catch (_e) { /**/ }
}
boot();
