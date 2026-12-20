// ===== ค้นหาชุดจากรูป (draft) =====
// ลูกค้าถ่าย/เลือกรูปชุดที่ชอบ → หา 3-6 ชุดในคลังที่หน้าตาใกล้เคียงที่สุด · แตะชุด = เปิด popup เดิม (openDetail)
// ฟรีทั้งหมด: โมเดล MobileCLIP S0 (int8 ~12 MB) รันในเบราว์เซอร์ด้วย transformers.js
// ชุดที่ลูกค้าตามหา (20 ธ.ค. 69): สวิตช์ photo_log เปิด → ส่งรูปเล็ก + เวกเตอร์ + ชุดที่ใกล้สุด ไปเก็บทำข้อมูลสั่งซื้อ
//   สวิตช์ photo_notify เปิด → มีปุ่ม "แจ้งฉันทาง LINE เมื่อมีชุดแบบนี้" ใต้ผลค้นหา (ต้องล็อกอิน LINE)
//   สวิตช์ปิด หรือส่งไม่สำเร็จ = รูปอยู่ในเครื่องลูกค้าอย่างเดียวเหมือนเดิม
// ดัชนีรูปชุดของเรา = data/photo-index.json (สร้างด้วย scripts/build-photo-index.mjs โมเดลเดียวกัน)
// โหลดโมเดล + ดัชนีเฉพาะตอนกดปุ่มเท่านั้น · โหลดไม่ได้ = บอกสั้น ๆ แล้วหน้าเว็บใช้ต่อได้ตามปกติ

// สวิตช์ย้อนกลับ: false = ซ่อนปุ่ม ไม่โหลดอะไรเลย
window.LLOOP_PHOTO_SEARCH = true;

(function () {
  'use strict';
  const TF_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
  const MODEL_ID = 'Xenova/mobileclip_s0';   // ต้องตรงกับ scripts/build-photo-index.mjs
  const DTYPE = 'fp16';
  const INDEX_URL = 'data/photo-index.json?v=1';
  const COLOR_W = (typeof window.LLOOP_PHOTO_COLOR_W === 'number') ? window.LLOOP_PHOTO_COLOR_W : 0.15;                        // น้ำหนักสี (ที่เหลือ = รูปทรง/ลาย จากโมเดล)
  const MAX_SHOW = 6, MIN_SHOW = 3, KEEP_GAP = 0.12;

  const TH = () => (typeof lang === 'undefined' ? 'th' : lang) === 'th';
  const T = {
    btn:     () => TH() ? 'ค้นจากรูป' : 'Photo',
    btnAria: () => TH() ? 'ค้นหาชุดจากรูป' : 'Search by photo',
    title:   () => TH() ? 'ค้นหาชุดจากรูป' : 'Search by photo',
    loading: () => TH() ? 'กำลังหาชุดที่ใกล้เคียงค่ะ' : 'Finding similar dresses',
    result:  () => TH() ? 'ชุดที่ใกล้เคียงกับรูปค่ะ' : 'Dresses like your photo',
    again:   () => TH() ? 'เลือกรูปใหม่' : 'Try another photo',
    fail:    () => TH() ? 'ตอนนี้ค้นจากรูปยังไม่พร้อมค่ะ ลองค้นด้วยชื่อหรือสีได้เลยค่ะ' : 'Photo search is not ready right now. Try searching by name or colour.',
    none:    () => TH() ? 'ยังไม่เจอชุดที่ใกล้เคียงค่ะ ลองรูปอื่นได้เลยค่ะ' : 'No close match yet. Try another photo.',
    private: () => _flags.log ? (TH() ? 'เราเก็บรูปนี้ไว้ เพื่อหาชุดแบบนี้มาให้ค่ะ' : 'We keep this photo to find dresses like it')
                              : (TH() ? 'รูปของคุณอยู่ในเครื่องนี้เท่านั้นค่ะ' : 'Your photo stays on this device'),
    askT:    () => TH() ? 'ยังไม่ใช่ชุดที่ใช่ใช่ไหมคะ' : 'Not quite the one?',
    askS:    () => TH() ? 'เมื่อมีชุดแบบนี้เข้าร้าน เราจะแจ้งทาง LINE ค่ะ' : 'We will tell you on LINE when a dress like this arrives',
    askBtn:  () => TH() ? 'แจ้งฉันทาง LINE' : 'Notify me on LINE',
    askOk:   () => TH() ? 'เรียบร้อยค่ะ มีชุดแบบนี้เมื่อไร เราแจ้งทาง LINE นะคะ' : 'Done. We will tell you on LINE when it arrives',
    askFail: () => TH() ? 'ตอนนี้บันทึกไม่ได้ ลองใหม่อีกครั้งนะคะ' : 'Could not save right now. Please try again',
  };
  const CONF = window.CONFIG || {};
  let _flags = { log: false, notify: false }, _flagsP = null, _lastId = null;
  const PEND_KEY = 'lloop_ps_notify';

  let _tf = null, _model = null, _proc = null, _index = null, _ready = null;

  // ---------- โหลดแบบ lazy (ครั้งเดียว) ----------
  function warm() {
    if (_ready) return _ready;
    const t0 = performance.now();
    _ready = Promise.all([
      fetch(INDEX_URL, { cache: 'force-cache' }).then(r => { if (!r.ok) throw new Error('index ' + r.status); return r.json(); }).then(decodeIndex),
      import(TF_URL).then(async tf => {
        _tf = tf;
        tf.env.allowLocalModels = false;
        _proc = await tf.AutoProcessor.from_pretrained(MODEL_ID);
        _model = await tf.CLIPVisionModelWithProjection.from_pretrained(MODEL_ID, { dtype: DTYPE, device: 'wasm', progress_callback: onProgress });
      }),
    ]).then(([ix]) => { _index = ix; window._photoSearchLoadMs = Math.round(performance.now() - t0); })
      .catch(e => { _ready = null; throw e; });   // ลองใหม่ได้รอบหน้า
    return _ready;
  }
  function onProgress(p) {
    if (!p || p.status !== 'progress' || !/onnx/.test(p.file || '')) return;
    const bar = document.querySelector('#psheet .phs-bar i'); if (bar) bar.style.width = Math.max(4, Math.min(100, p.progress || 0)) + '%';
  }
  function decodeIndex(ix) {
    const dec = b => { const s = atob(b), q = new Int8Array(s.length); for (let i = 0; i < s.length; i++) q[i] = (s.charCodeAt(i) << 24) >> 24; return Float32Array.from(q, x => x / 127); };
    return (ix.items || []).map(it => ({ code: String(it.code || '').toUpperCase(), v: (it.v || []).map(dec), h: it.h || [] }));
  }

  // ---------- รูปลูกค้า → เวกเตอร์ + สี (ทำในเครื่อง) ----------
  async function readPhoto(file) {
    let src;
    try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (_e) { src = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(file); }); }
    const W = src.width || src.naturalWidth, H = src.height || src.naturalHeight, sc = Math.min(1, 448 / Math.max(W, H));
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(W * sc)); cv.height = Math.max(1, Math.round(H * sc));
    cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    const sm = document.createElement('canvas'); sm.width = 64; sm.height = 64;
    sm.getContext('2d').drawImage(cv, 0, 0, 64, 64);
    return { canvas: cv, hist: colorHist(sm.getContext('2d').getImageData(0, 0, 64, 64).data, 64, 64), thumb: cv.toDataURL('image/jpeg', 0.7) };
  }
  // 15 ช่อง (12 เฉด + เทา มืด/กลาง/สว่าง) จากกลางรูป · ต้องตรงกับ scripts/build-photo-index.mjs
  function colorHist(rgba, w, h) {
    const bins = new Float32Array(15);
    const x0 = Math.floor(w * 0.2), x1 = Math.ceil(w * 0.8), y0 = Math.floor(h * 0.1), y1 = Math.ceil(h * 0.9);
    let n = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 4, r = rgba[i] / 255, g = rgba[i + 1] / 255, b = rgba[i + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, v = mx, s = mx ? d / mx : 0;
      let k;
      if (s < 0.18 || v < 0.15) k = 12 + (v < 0.35 ? 0 : v < 0.75 ? 1 : 2);
      else { let hh = d === 0 ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh = (hh * 60 + 360) % 360; k = Math.floor(hh / 30) % 12; }
      bins[k]++; n++;
    }
    return Array.from(bins, c => Math.round((c / (n || 1)) * 255));
  }
  async function embed(canvas) {
    const ctx = canvas.getContext('2d'), d = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const img = new _tf.RawImage(new Uint8ClampedArray(d.data), canvas.width, canvas.height, 4).rgb();
    const { image_embeds } = await _model(await _proc(img));
    const v = Float32Array.from(image_embeds.data); let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s) || 1;
    for (let i = 0; i < v.length; i++) v[i] /= s;
    return v;
  }

  // สีใกล้กันแค่ไหน 0-1: ถ้าทั้งสองรูปมีสีพอ เทียบเฉพาะเฉดสี (ไม่นับพื้นหลังเทา/ขาว) และให้เฉดข้างเคียงได้คะแนนบางส่วน
  function colorSim(h, q) {
    let sh = 0, sq = 0; for (let k = 0; k < 12; k++) { sh += h[k] || 0; sq += q[k] || 0; }
    if (sh < 40 || sq < 40) { let x = 0; for (let k = 0; k < 15; k++) x += Math.min(h[k] || 0, q[k] || 0); return x / 255; }
    const sm = (a, t) => { const o = new Array(12); for (let k = 0; k < 12; k++) o[k] = (0.5 * (a[k] || 0) + 0.25 * (a[(k + 11) % 12] || 0) + 0.25 * (a[(k + 1) % 12] || 0)) / t; return o; };
    const A = sm(h, sh), B = sm(q, sq); let x = 0; for (let k = 0; k < 12; k++) x += Math.min(A[k], B[k]);
    return x;
  }

  // ---------- ชุดที่ลูกค้าตามหา: สวิตช์ + ส่งรูปเก็บ (พลาดก็ไม่กระทบการค้นหา) ----------
  function anonRpc(fn, body) {
    if (!CONF.SUPABASE_URL || !CONF.SUPABASE_ANON_KEY || CONF.USE_MOCK) return Promise.resolve(null);
    return fetch(CONF.SUPABASE_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CONF.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + CONF.SUPABASE_ANON_KEY },
      body: JSON.stringify(body || {}),
    }).then(r => r.ok ? r.json() : null).catch(() => null);
  }
  function loadFlags() {
    if (!_flagsP) _flagsP = anonRpc('photo_search_flags', {}).then(f => { _flags = { log: !!(f && f.log), notify: !!(f && f.notify) }; return _flags; });
    return _flagsP;
  }
  function sessionId() {
    try {
      let s = localStorage.getItem('lloop_ps_sid');
      if (!s || !/^[A-Za-z0-9_-]{12,40}$/.test(s)) {
        const a = new Uint8Array(15); crypto.getRandomValues(a);
        s = Array.from(a, b => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-'[b & 63]).join('');
        localStorage.setItem('lloop_ps_sid', s);
      }
      return s;
    } catch (_e) { return null; }
  }
  function vecB64(v) {
    let s = ''; for (let i = 0; i < v.length; i++) s += String.fromCharCode(Math.max(-127, Math.min(127, Math.round(v[i] * 127))) & 255);
    return btoa(s);
  }
  function smallThumb(canvas) {
    const sc = Math.min(1, 240 / Math.max(canvas.width, canvas.height));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(canvas.width * sc)); c.height = Math.max(1, Math.round(canvas.height * sc));
    c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.6);
  }
  async function logSearch(ph, q, list) {
    if (!_flags.log) return null;
    const sid = sessionId(); if (!sid) return null;
    const out = await anonRpc('photo_search_log', {
      p_session: sid, p_vec: vecB64(q), p_hist: ph.hist, p_thumb: smallThumb(ph.canvas),
      p_top: list.map(x => ({ code: x.g.code, s: +x.s.toFixed(3) })), p_lang: TH() ? 'th' : 'en',
    });
    return out && out.ok && out.id ? out.id : null;
  }
  // ลูกค้ากดขอแจ้งเตือน: ล็อกอินแล้ว = บันทึกเลย · ยังไม่ล็อกอิน = จำไว้ แล้วพาไปล็อกอิน LINE กลับมาบันทึกให้เอง
  async function ask() {
    const id = _lastId, sid = sessionId();
    if (!id || !sid) return;
    const btn = document.getElementById('psAskBtn'); if (btn) btn.disabled = true;
    let loggedIn = false;
    try { await window.liffReady; if (window.liff && CONF.LIFF_ID) { await liff.init({ liffId: CONF.LIFF_ID }); loggedIn = liff.isLoggedIn(); } } catch (_e) { /**/ }
    if (!loggedIn) {
      try { localStorage.setItem(PEND_KEY, JSON.stringify({ id, sid, at: Date.now() })); } catch (_e) { /**/ }
      if (window.LiffAuth && LiffAuth.signIn) return LiffAuth.signIn();
      if (btn) btn.disabled = false; return;
    }
    const ok = await saveAsk(id, sid);
    const box = document.getElementById('psAsk');
    if (box) box.innerHTML = `<div class="phs-askt">${ok ? T.askOk() : T.askFail()}</div>`;
  }
  async function saveAsk(id, sid) {
    if (!window.meRpc) return false;
    const r = await window.meRpc('photo_search_notify', { p_id: id, p_session: sid }).catch(() => null);
    return !!(r && r.data && r.data.ok);
  }
  // กลับมาจากล็อกอิน LINE → บันทึกคำขอที่ค้างไว้ (ภายใน 1 วัน)
  async function resumeAsk() {
    let p = null; try { p = JSON.parse(localStorage.getItem(PEND_KEY) || 'null'); } catch (_e) { /**/ }
    if (!p || !p.id || Date.now() - (p.at || 0) > 86400000) { try { localStorage.removeItem(PEND_KEY); } catch (_e) { /**/ } return; }
    try { await window.liffReady; if (!window.liff || !CONF.LIFF_ID) return; await liff.init({ liffId: CONF.LIFF_ID }); if (!liff.isLoggedIn()) return; } catch (_e) { return; }
    try { localStorage.removeItem(PEND_KEY); } catch (_e) { /**/ }
    const ok = await saveAsk(p.id, p.sid);
    if (typeof toast === 'function') toast(ok ? T.askOk() : T.askFail());
  }

  // ---------- จัดอันดับ: เฉพาะชุดที่อยู่ในแคตตาล็อกตอนนี้ (กฎเดียวกับหน้าเว็บ) ----------
  function rank(q, hist) {
    const live = new Map((typeof GARMENTS !== 'undefined' ? GARMENTS : []).filter(g => g && g.code).map(g => [String(g.code).toUpperCase(), g]));
    const out = [];
    for (const it of _index) {
      const g = live.get(it.code); if (!g) continue;
      let best = -1;
      it.v.forEach((v, i) => {
        let c = 0; for (let k = 0; k < v.length; k++) c += v[k] * q[k];
        const hi = colorSim(it.h[i] || [], hist);
        const s = (1 - COLOR_W) * c + COLOR_W * hi; if (s > best) best = s;
      });
      out.push({ g, s: best });
    }
    out.sort((a, b) => b.s - a.s);
    if (!out.length) return [];
    const top = out[0].s;
    return out.filter((x, i) => i < MIN_SHOW || (i < MAX_SHOW && x.s >= top - KEEP_GAP)).slice(0, MAX_SHOW);
  }

  // ---------- UI ----------
  function css() {
    if (document.getElementById('psCss')) return;
    const st = document.createElement('style'); st.id = 'psCss';
    st.textContent = `
      .phs-btn{display:inline-flex;align-items:center;gap:5px;flex:none;border:none;border-left:1px solid var(--line,#e3ddd2);background:none;padding:0 0 0 10px;margin:0;cursor:pointer;color:var(--ink,#1a1a1a);font:600 12px var(--sans);white-space:nowrap;min-height:24px}
      .phs-btn svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.8}
      #psheet .cmsheet{max-width:560px}
      .phs-q{display:flex;gap:12px;align-items:center;margin:0 0 14px}
      .phs-q img{width:64px;height:80px;object-fit:cover;border-radius:10px;flex:none;background:var(--soft,#f5f4f2)}
      .phs-q .phs-qt{font-size:14px;color:var(--ink,#1a1a1a);line-height:1.5}
      .phs-q .phs-note{display:block;font-size:12px;color:var(--muted,#8c8b86);margin-top:2px}
      .phs-bar{height:3px;background:var(--soft2,#efede9);border-radius:2px;overflow:hidden;margin-top:8px}
      .phs-bar i{display:block;height:100%;width:4%;background:var(--ink,#1a1a1a);transition:width .2s}
      .phs-spin{display:inline-block;width:14px;height:14px;border:2px solid var(--line,#e7e5e1);border-top-color:var(--ink,#1a1a1a);border-radius:50%;animation:phsSpin .8s linear infinite;vertical-align:-2px;margin-right:6px}
      @keyframes phsSpin{to{transform:rotate(360deg)}}
      .phs-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
      @media(min-width:520px){.phs-grid{grid-template-columns:repeat(3,1fr)}}
      .phs-card{border:none;background:none;padding:0;text-align:left;cursor:pointer;font:inherit;color:inherit;min-width:0}
      .phs-card .phs-ph{aspect-ratio:4/5;border-radius:12px;overflow:hidden}.phs-card .phs-ph img{width:100%;height:100%;object-fit:cover;display:block}
      .phs-card .phs-br{font-size:11px;color:var(--muted,#8c8b86);margin-top:6px;text-transform:uppercase;letter-spacing:.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .phs-card .phs-nm{font-size:13px;font-weight:500;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
      .phs-card .phs-pr{font-size:13px;font-weight:600;margin-top:2px}
      .phs-msg{font-size:14px;color:var(--ink,#1a1a1a);padding:8px 0 4px;line-height:1.6}
      .phs-foot{display:flex;margin-top:16px}
      .phs-foot .cmdone{flex:1}
      .phs-ask{margin-top:16px;padding:14px;border:1px solid var(--line,#e3ddd2);border-radius:12px}
      .phs-askt{font-size:14px;font-weight:600;line-height:1.5}
      .phs-asks{font-size:13px;color:var(--muted,#8c8b86);margin:2px 0 10px;line-height:1.5}
      .phs-ask .cmdone{width:100%}`;
    document.head.appendChild(st);
  }
  function picker() {
    let inp = document.getElementById('psFile');
    if (!inp) {
      inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'psFile'; inp.hidden = true;
      inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.value = ''; if (f) run(f); });
      document.body.appendChild(inp);
    }
    return inp;
  }
  function start() {
    loadFlags();
    warm().catch(() => {});   // เริ่มโหลดโมเดลระหว่างลูกค้าเลือกรูป
    picker().click();
  }
  function sheet(inner) {
    let m = document.getElementById('psheet');
    if (!m) {
      m = document.createElement('div'); m.id = 'psheet'; m.className = 'cmodal';
      m.onclick = e => { if (e.target === m) close(); };
      document.body.appendChild(m); document.body.style.overflow = 'hidden';
    }
    m.innerHTML = `<div class="cmsheet" role="dialog" aria-label="${T.title()}"><div class="cmhead"><b>${T.title()}</b><button class="cmx" aria-label="close" onclick="PhotoSearch.close()">×</button></div>${inner}</div>`;
  }
  function close() { const m = document.getElementById('psheet'); if (m) m.remove(); document.body.style.overflow = ''; }
  const head = (thumb, text, extra) => `<div class="phs-q">${thumb ? `<img src="${thumb}" alt="">` : ''}<div class="phs-qt" style="flex:1;min-width:0">${text}<span class="phs-note">${T.private()}</span>${extra || ''}</div></div>`;
  const foot = () => `<div class="phs-foot"><button class="cmdone" onclick="PhotoSearch.start()">${T.again()}</button></div>`;
  const e = s => (typeof esc === 'function' ? esc(s) : String(s == null ? '' : s).replace(/[<>&"]/g, ''));

  async function run(file) {
    css();
    sheet(head('', `<span class="phs-spin"></span>${T.loading()}`, '<div class="phs-bar"><i></i></div>'));
    let ph;
    try { ph = await readPhoto(file); } catch (_e) { sheet(`<div class="phs-msg">${T.none()}</div>${foot()}`); return; }
    sheet(head(ph.thumb, `<span class="phs-spin"></span>${T.loading()}`, _model ? '' : '<div class="phs-bar"><i></i></div>'));
    try { await warm(); }
    catch (err) { console.warn('photo search: load failed', err); sheet(head(ph.thumb, T.fail()) + foot()); return; }
    const t0 = performance.now();
    let list, q;
    try { q = await embed(ph.canvas); list = rank(q, ph.hist); }
    catch (err) { console.warn('photo search: embed failed', err); sheet(head(ph.thumb, T.fail()) + foot()); return; }
    window._photoSearchLast = { ms: Math.round(performance.now() - t0), loadMs: window._photoSearchLoadMs, top: list.map(x => [x.g.code, +x.s.toFixed(3)]) };
    await loadFlags();
    _lastId = null;
    const logged = logSearch(ph, q, list).catch(() => null);   // ไม่รอ: โชว์ผลก่อน แล้วค่อยขึ้นปุ่มแจ้งเตือน
    logged.then(id => {
      _lastId = id;
      const m = document.getElementById('psheet'), slot = m && m.querySelector('#psAskSlot');
      if (id && _flags.notify && slot) slot.innerHTML = `<div class="phs-ask" id="psAsk"><div class="phs-askt">${T.askT()}</div><div class="phs-asks">${T.askS()}</div><button class="cmdone" id="psAskBtn" onclick="PhotoSearch.ask()">${T.askBtn()}</button></div>`;
    });
    if (!document.getElementById('psheet')) return;   // ลูกค้าปิดไปแล้ว
    if (!list.length) { sheet(head(ph.thumb, T.none()) + '<div id="psAskSlot"></div>' + foot()); return; }
    const cards = list.map(({ g }) => {
      const img = typeof gPhoto === 'function' ? gPhoto(g) : (g.photo || '');
      const price = typeof priceText === 'function' ? priceText(g) : '';
      return `<button class="phs-card" onclick="PhotoSearch.open('${e(g.id)}')"><div class="phs-ph" style="background:${e(g.bg || '#E7E2DA')}">${img ? `<img src="${e(img)}" alt="" loading="lazy" decoding="async">` : ''}</div>
        <div class="phs-br">${e(g.brand || '')}</div><div class="phs-nm">${e(g.name || g.code)}</div><div class="phs-pr">${price}</div></button>`;
    }).join('');
    sheet(head(ph.thumb, `<b>${T.result()}</b>`) + `<div class="phs-grid">${cards}</div>` + '<div id="psAskSlot"></div>' + foot());
  }
  function open(id) { close(); if (typeof openDetail === 'function') openDetail(id); }

  // ---------- ปุ่มในแถบค้นหาแคตตาล็อก ----------
  function mount() {
    if (!window.LLOOP_PHOTO_SEARCH) return;
    const bar = document.querySelector('.toolbar .searchbar'); if (!bar || bar.querySelector('.phs-btn')) return;
    css();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'phs-btn'; b.id = 'photoSearchBtn';
    b.setAttribute('aria-label', T.btnAria());
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>${T.btn()}</span>`;
    b.onclick = start;
    bar.appendChild(b);
  }
  window.PhotoSearch = { start, close, open, warm, mount, ask };
  const boot = () => { mount(); if (window.LLOOP_PHOTO_SEARCH) resumeAsk(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
