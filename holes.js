// ===== อุดรู 2026-12 (holes_2026_12.sql ใน repo lloop) =====
// ใช้ร่วมทุกหน้าลูกค้า: โหลด site_notice() ครั้งเดียว (แคช 5 นาที) + สวิตช์หน้าเว็บ + แถบแชตเยอะ + ลิงก์ "แจ้งเรื่องรูป"
// ระบบยังไม่มีฟังก์ชันใหม่ หรือเรียกไม่ผ่าน = หน้าเว็บเหมือนเดิมทุกจุด (ไม่มีแถบ ไม่มีลิงก์ ไม่มีวันปิดร้าน)
// สวิตช์ย้อนกลับฝั่งเว็บ: CONFIG.HOLES (ดู config.js) · ปิดข้อไหน ข้อนั้นกลับเป็นแบบเดิม
(function () {
  const C = window.CONFIG || {};
  const H = () => (window.CONFIG && CONFIG.HOLES) || {};
  const off = k => H()[k] === false;
  const KEY = 'll_notice_v1', TTL = 5 * 60e3;
  const isTh = () => { try { return (typeof lang !== 'undefined' ? lang : (localStorage.getItem('lloop_lang') || 'th')) !== 'en'; } catch (_e) { return true; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const truthy = v => v === true || v === 1 || v === '1' || v === 'true' || v === 'on';

  // anon RPC ตรง (ไม่ต้องมี supabase-js) · ส่งแค่ apikey (คีย์ publishable)
  async function rpc(fn, args) {
    if (C.USE_MOCK || !C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return { error: 'mock' };
    try {
      const r = await fetch(`${C.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_ANON_KEY },
        body: JSON.stringify(args || {}),
      });
      const j = await r.json().catch(() => null);
      return r.ok ? { data: j } : { error: (j && (j.message || j.code)) || r.status };
    } catch (e) { return { error: 'network' }; }
  }

  // ---------- site_notice() → { busy:{on,hours}|null, closed_days:[], peak:[{from,to}], flags:{} } ----------
  let _n = null, _p = null;
  function norm(d) {
    if (!d || typeof d !== 'object') return null;
    const days = (Array.isArray(d.closed_days) ? d.closed_days : []).map(String).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort();
    const peak = (Array.isArray(d.peak) ? d.peak : []).filter(p => p && p.from && p.to).map(p => ({ from: String(p.from).slice(0, 10), to: String(p.to).slice(0, 10) }));
    let busy = d.busy && typeof d.busy === 'object' && truthy(d.busy.on) ? { on: true, hours: Math.max(1, Math.round(Number(d.busy.hours) || 0)) || null, until: d.busy.until || null } : null;
    if (busy && busy.until && Date.parse(busy.until) < Date.now()) busy = null;
    return { busy, closed_days: days, peak, flags: d.flags && typeof d.flags === 'object' ? d.flags : {} };
  }
  function notice() {
    if (_p) return _p;
    _p = (async () => {
      try { const c = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (c && Date.now() - c.t < TTL) return (_n = norm(c.d)); } catch (_e) { /**/ }
      const r = await rpc('site_notice', {});
      _n = r.error ? null : norm(r.data);
      if (_n) { try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: r.data })); } catch (_e) { /**/ } }
      return _n;
    })();
    return _p;
  }
  const noticeSync = () => _n;

  // ---------- สวิตช์หน้าเว็บ: site_flags() (whitelist) + site_notice().flags ----------
  let _f = null, _fp = null;
  function flags() {
    if (_fp) return _fp;
    _fp = (async () => {
      const [n, sf] = await Promise.all([notice(), rpc('site_flags', {})]);
      _f = Object.assign({}, (sf && !sf.error && sf.data && typeof sf.data === 'object') ? sf.data : {}, (n && n.flags) || {});
      return _f;
    })();
    return _fp;
  }
  const flagSync = k => !!(_f && truthy(_f[k]));
  const flag = async k => { await flags(); return flagSync(k); };

  // ---------- วันปิดร้าน / ช่วงพัสดุแน่น ----------
  const isClosed = ds => !!(_n && _n.closed_days.indexOf(ds) >= 0);
  const inPeak = ds => !!(_n && _n.peak.some(p => ds >= p.from && ds <= p.to));
  function fmtD(ds, th) { return new Date(ds + 'T00:00:00').toLocaleDateString(th ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short' }); }
  // วันติดกันรวมเป็นช่วง · "29 ธ.ค. ถึง 2 ม.ค."
  function closedText(th) {
    const d = (_n && _n.closed_days) || [], today = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
    const list = d.filter(x => x >= today), out = [];
    for (let i = 0; i < list.length; i++) {
      let j = i;
      while (j + 1 < list.length && Date.parse(list[j + 1]) - Date.parse(list[j]) === 864e5) j++;
      out.push(i === j ? fmtD(list[i], th) : `${fmtD(list[i], th)} ${th ? 'ถึง' : 'to'} ${fmtD(list[j], th)}`);
      i = j;
    }
    return out.join(', ');
  }

  // ---------- CSS ----------
  (function css() {
    const s = document.createElement('style');
    s.textContent = `
      .llbusy{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;background:#FBF6E9;border-bottom:1px solid #EBDFC0;color:#5C4A12;font-size:13px;line-height:1.5;padding:7px 14px;text-align:center;font-family:inherit}
      .llbusy a,.llbusy button{font:inherit;font-weight:600;font-size:12.5px;color:#fff;background:#1A1A1A;border:0;border-radius:20px;padding:4px 12px;text-decoration:none;cursor:pointer;white-space:nowrap}
      .llbusy.insheet{border:1px solid #EBDFC0;border-radius:10px;margin:0 0 12px}
      .llfoot{text-align:center;font-size:12px;color:#8C8B86;padding:14px 0 22px}
      .llfoot button{font:inherit;color:inherit;background:none;border:0;text-decoration:underline;cursor:pointer;padding:4px}
      .llrep{position:fixed;inset:0;z-index:9999;background:rgba(20,20,20,.45);display:flex;align-items:flex-end;justify-content:center}
      .llrep .box{background:#fff;width:100%;max-width:460px;border-radius:18px 18px 0 0;padding:20px 18px 24px;font-size:14px;color:#1A1A1A;text-align:left;position:relative;font-family:inherit}
      .llrep h4{margin:0 0 4px;font-size:16px}
      .llrep p{margin:0 0 12px;color:#6B6A65;font-size:13px}
      .llrep label{display:block;font-size:12.5px;color:#6B6A65;margin:10px 0 4px}
      .llrep input,.llrep textarea{width:100%;box-sizing:border-box;border:1.5px solid #E7E5E1;border-radius:10px;padding:10px 11px;font:inherit;font-size:14px}
      .llrep .send{width:100%;margin-top:14px;background:#1A1A1A;color:#fff;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:600;cursor:pointer}
      .llrep .x{position:absolute;top:10px;right:12px;background:none;border:0;font-size:22px;color:#8C8B86;cursor:pointer}
      .lltoast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#1A1A1A;color:#fff;padding:10px 16px;border-radius:20px;font-size:13.5px;z-index:10000;max-width:86vw;text-align:center}
      @media (min-width:700px){.llrep{align-items:center}.llrep .box{border-radius:18px}}`;
    (document.head || document.documentElement).appendChild(s);
  })();

  // ---------- แถบแชตเยอะ (busy_mode) ----------
  function busyHtml(insheet, href) {
    const b = _n && _n.busy; if (!b || off('busyBar')) return '';
    const th = isTh(), h = b.hours;
    const txt = th ? `ช่วงนี้แชตเยอะ ${h ? `ตอบภายในประมาณ ${h} ชม. ` : ''}จองบนเว็บได้ทันทีเลยค่ะ`
                   : `Chat is busy right now${h ? `, replies in about ${h} h` : ''}. Book on the site right away`;
    const btn = href ? `<a href="${esc(href)}">${th ? 'จองเลย' : 'Book now'}</a>` : `<button type="button" onclick="LLHoles.goBook()">${th ? 'จองเลย' : 'Book now'}</button>`;
    return `<div class="llbusy${insheet ? ' insheet' : ''}" role="status"><span>${txt}</span>${btn}</div>`;
  }
  async function busyBar(opts) {
    opts = opts || {};
    await notice();
    const old = document.getElementById('llBusy'); if (old) old.remove();
    const html = busyHtml(false, opts.href);
    if (!html) return;
    const w = document.createElement('div'); w.id = 'llBusy'; w.innerHTML = html;
    const at = opts.before ? document.querySelector(opts.before) : null;
    if (at && at.parentNode) at.parentNode.insertBefore(w, at); else document.body.insertBefore(w, document.body.firstChild);
  }
  function goBook() {
    const g = document.getElementById('grid') || document.getElementById('datebar');
    if (g) { try { if (typeof closeDetail === 'function' && document.querySelector('#overlay.open')) closeDetail(); } catch (_e) { /**/ } g.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else location.href = './';
  }

  // ---------- แจ้งเรื่องรูป (report_photo) ----------
  function toast(t) {
    const el = document.createElement('div'); el.className = 'lltoast'; el.textContent = t;
    document.body.appendChild(el); setTimeout(() => el.remove(), 3200);
  }
  function lineChat(text) {
    if (window.API && API.lineChat) return API.lineChat(text);
    const oa = '@lloop', mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    return text && mobile ? `https://line.me/R/oaMessage/${encodeURIComponent(oa)}/?${encodeURIComponent(text)}` : `https://line.me/R/ti/p/${oa}`;
  }
  function report(url) {
    const th = isTh();
    closeReport();
    const ov = document.createElement('div'); ov.className = 'llrep'; ov.id = 'llRep';
    ov.onclick = e => { if (e.target === ov) closeReport(); };
    ov.innerHTML = `<div class="box" role="dialog" aria-modal="true">
      <button class="x" type="button" onclick="LLHoles.closeReport()" aria-label="${th ? 'ปิด' : 'Close'}">×</button>
      <h4>${th ? 'แจ้งเรื่องรูป' : 'Report a photo'}</h4>
      <p>${th ? 'เป็นเจ้าของรูป หรืออยากให้เราดูรูปไหน บอกเราได้เลยค่ะ' : 'Own a photo here, or want us to look at one? Tell us'}</p>
      <label for="llRepUrl">${th ? 'ลิงก์หน้าหรือรูป' : 'Page or photo link'}</label>
      <input id="llRepUrl" value="${esc(url || location.href)}" autocomplete="off">
      <label for="llRepContact">${th ? 'ช่องทางติดต่อกลับ' : 'How to reach you'}</label>
      <input id="llRepContact" placeholder="${th ? 'LINE อีเมล หรือเบอร์โทร' : 'LINE, email or phone'}" autocomplete="off">
      <label for="llRepNote">${th ? 'รายละเอียด' : 'Details'}</label>
      <textarea id="llRepNote" rows="3" placeholder="${th ? 'เช่น เป็นรูปของแบรนด์เรา' : 'e.g. this is our brand photo'}"></textarea>
      <button class="send" type="button" onclick="LLHoles.sendReport(this)">${th ? 'ส่งเรื่อง' : 'Send'}</button>
    </div>`;
    document.body.appendChild(ov);
  }
  function closeReport() { const o = document.getElementById('llRep'); if (o) o.remove(); }
  async function sendReport(btn) {
    const th = isTh(), v = id => (document.getElementById(id) || {}).value || '';
    const url = v('llRepUrl').trim(), contact = v('llRepContact').trim(), note = v('llRepNote').trim();
    if (!contact) { const c = document.getElementById('llRepContact'); if (c) c.focus(); toast(th ? 'ใส่ช่องทางติดต่อกลับก่อนนะคะ' : 'Please add how to reach you'); return; }
    if (btn) { btn.disabled = true; btn.textContent = th ? 'กำลังส่ง' : 'Sending'; }
    const r = await rpc('report_photo', { p_url: url.slice(0, 500), p_page: location.href.slice(0, 500), p_contact: contact.slice(0, 200), p_note: note.slice(0, 1000) });
    closeReport();
    if (!r.error && !(r.data && r.data.error)) { toast(th ? 'ได้รับเรื่องแล้ว ขอบคุณมากค่ะ' : 'Got it, thank you'); return; }
    // ส่งไม่ผ่าน (ส่งถี่เกิน หรือระบบยังไม่พร้อม) → พาไปแชตพร้อมข้อความ
    toast(th ? 'ทักแชตบอกเราได้เลยค่ะ' : 'Tell us in chat');
    window.open(lineChat(`${th ? 'แจ้งเรื่องรูป' : 'Photo report'} ${url} ${note}`.trim()), '_blank', 'noopener');
  }
  // ลิงก์ท้ายหน้า · ใส่ใน <footer> ถ้ามี ไม่งั้นต่อท้ายหน้า · โชว์เมื่อระบบใหม่พร้อม (site_notice ตอบ)
  async function footer(opts) {
    opts = opts || {};
    if (off('photoReport') || document.getElementById('llFoot')) return;
    const n = await notice(); if (!n) return;
    const th = isTh();
    const w = document.createElement('div'); w.className = 'llfoot'; w.id = 'llFoot';
    w.innerHTML = `<button type="button" onclick="LLHoles.report()">${th ? 'แจ้งเรื่องรูป' : 'Report a photo'}</button>`;
    const at = opts.into ? document.querySelector(opts.into) : document.querySelector('footer');
    (at || document.body).appendChild(w);
  }

  // ---------- เติมวันปิดร้านในข้อความ (help.html / rental-terms.html) ----------
  // <li data-closed-days hidden>... <span data-closed-text></span></li> → โชว์เมื่อมีวันปิดร้านที่ยังไม่ผ่าน
  async function fillClosed() {
    await notice();
    const th = isTh(), t = closedText(th);
    document.querySelectorAll('[data-closed-days]').forEach(el => {
      el.hidden = !t;
      el.querySelectorAll('[data-closed-text]').forEach(s => { s.textContent = t; });
    });
  }

  notice();   // เริ่มโหลดทันที (ไม่รอ)
  window.LLHoles = { rpc, notice, noticeSync, flags, flag, flagSync, isClosed, inPeak, closedText, busyHtml, busyBar, goBook, report, closeReport, sendReport, footer, fillClosed, toast, truthy };
})();
