// ===== รับชุดก่อน 1 วัน + ระดับความไว้ใจ (19 ธ.ค. 69 · buffer_trust_2026_12.sql ใน repo lloop) =====
// 1) หน้าสรุปยอดก่อนกดจอง: ส่วนลดตามระดับ · ช่องติ๊ก "รับชุดก่อน 1 วัน เผื่อขนส่ง" · ช่องติ๊กใช้สิทธิ์เช่าฟรี
// 2) เมนู "ระดับสมาชิกของฉัน": ระดับ คะแนน ทางไประดับถัดไป สิทธิ์ที่ได้ ปุ่ม i วิธีสะสมคะแนน (เห็นเฉพาะของตัวเอง)
// สวิตช์อยู่ฝั่งระบบ (buffer_day_enabled / trust_enabled) · ปิดอยู่ หรือระบบยังไม่มีฟังก์ชันใหม่ = หน้าเว็บเหมือนเดิมทุกอย่าง
// ระบบเป็นคนตัดสินยอดจริงตอนจองเสมอ (ทริกเกอร์ฝั่งฐานข้อมูล) หน้านี้แค่แสดงก่อนให้เห็น แล้วอ่านยอดจริงกลับมาหลังจอง
(function () {
  const CONF = window.CONFIG || {};
  const TH = () => (typeof lang === 'undefined' ? true : lang === 'th');
  const baht = n => '฿' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const safe = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = (th, en) => (typeof infoI === 'function' ? infoI(th, en) : '');
  const day = d => { try { return typeof fmtDay === 'function' ? fmtDay(d) : d; } catch (_e) { return d; } };
  const loggedIn = () => { try { return typeof _isLoggedIn === 'function' && _isLoggedIn(); } catch (_e) { return false; } };
  async function rpc(fn, args) {
    if (CONF.USE_MOCK || !window.meRpc || !loggedIn()) return null;
    try { const o = await window.meRpc(fn, args || {}); return o && !o.error && o.data && typeof o.data === 'object' ? o.data : null; }
    catch (_e) { return null; }
  }

  (function css() {
    const s = document.createElement('style');
    s.textContent = `
      .trbox{margin:10px 0 4px;display:flex;flex-direction:column;gap:8px}
      .trbox label{display:flex;align-items:center;gap:10px;padding:11px 12px;background:#FBF6E9;border:1px solid #EBDFC0;border-radius:10px;font-size:13.5px;font-weight:600;color:var(--ink,#1a1a1a);cursor:pointer;text-align:left}
      .trbox label input{width:20px;height:20px;flex:0 0 auto;accent-color:var(--ink,#1a1a1a)}
      .trbox label span{flex:1}
      .trbox label b{font-weight:700;white-space:nowrap}
      .trtag{display:inline-block;font-size:11px;font-weight:600;color:#0F6E56;background:#E4F0EC;border:1px solid #cfe6da;border-radius:20px;padding:1px 8px;margin-left:6px}
      .trsheet{text-align:left}
      .trsheet h3{margin:0 0 2px;font-size:13px;font-weight:500;color:#8C8B86}
      .trsheet .trname{font-size:26px;font-weight:700;color:var(--ink,#1a1a1a)}
      .trsheet .trscore{font-size:14px;color:#5F5E5A;margin-top:2px}
      .trsheet .trbar{height:8px;background:#EEE9DD;border-radius:8px;overflow:hidden;margin:14px 0 6px}
      .trsheet .trbar i{display:block;height:100%;background:#C9A227;border-radius:8px}
      .trsheet .trnext{font-size:13.5px;color:#5F5E5A;line-height:1.6}
      .trsheet .trsec{margin-top:18px;font-size:13px;font-weight:600;color:#8C8B86}
      .trsheet ul{margin:8px 0 0;padding:0;list-style:none}
      .trsheet li{padding:9px 0;border-bottom:1px solid #F0EDE6;font-size:14px;color:var(--ink,#1a1a1a);line-height:1.5}
      .trsheet li.dim{color:#8C8B86}
      .trsheet .trnote{margin-top:14px;font-size:13px;color:#7A5C00;background:#FBF6E9;border-radius:10px;padding:10px 12px;line-height:1.6}`;
    document.head.appendChild(s);
  })();

  // ---------- สถานะของฉัน (โหลดครั้งเดียวหลังเข้าสู่ระบบ) ----------
  let _me = null, _meP = null;
  function preload(force) {
    if (!loggedIn()) return Promise.resolve(null);
    if (_meP && !force) return _meP;
    _meP = rpc('trust_my_status', {}).then(d => { _me = d && d.on === true ? d : null; return _me; });
    return _meP;
  }
  const on = () => !!_me;
  const tierName = () => (_me && _me.tier && _me.tier.name) || '';
  let _tries = 0;
  (function wait() { if (loggedIn()) { preload(); return; } if (++_tries < 20) setTimeout(wait, 1500); })();

  // ---------- หน้าสรุปยอด ----------
  const _info = {};          // key = code|from|to → คำตอบ trust_checkout_info
  let _pick = { key: '', buffer: false, free: false };
  const keyOf = (code, from, to) => `${code}|${from}|${to}`;
  // opts.noBuffer = วันรับถูกเลื่อนมาก่อนวันงาน 1 วันแล้ว (event_date_flow ใน app.js) · ไม่เสนอรับก่อนซ้ำอีกวัน
  async function checkout(code, from, to, opts) {
    const k = keyOf(code, from, to);
    if (!(k in _info)) {
      const d = await rpc('trust_checkout_info', { p_code: code, p_from: from, p_to: to });
      _info[k] = d && d.on === true ? d : null;
    }
    if (_pick.key !== k) _pick = { key: k, buffer: false, free: false };   // เปลี่ยนชุดหรือวัน = เริ่มติ๊กใหม่
    const d = _info[k];
    if (d && !(d.buffer && d.buffer.offer)) _pick.buffer = false;
    if (d && !(d.free_rental && d.free_rental.available)) _pick.free = false;
    if (d && opts && opts.noBuffer) { _pick.buffer = false; return Object.assign({ _key: k }, d, { buffer: null }); }
    return d ? Object.assign({ _key: k }, d) : null;
  }
  // ปรับตัวเลขในสรุปยอดตามระดับและสิ่งที่ติ๊ก (ระบบคิดซ้ำตอนจองจริง)
  function applyQuote(q, d) {
    if (!q || !d) return q;
    const rate = Math.round(Number(q.rate) || 0);
    let newRate = rate;
    if (_pick.free && d.free_rental && d.free_rental.available) newRate = Math.round(Number(d.free_rental.fee) || 0);
    else if (d.discount > 0) newRate = Math.max(0, rate - Math.round(d.discount));
    const fee = _pick.buffer && d.buffer && d.buffer.offer && !d.buffer.free ? Math.round(Number(d.buffer.price) || 0) : 0;
    q._trust = { before: rate, rate: newRate, fee, free: newRate !== rate && _pick.free, discount: _pick.free ? 0 : rate - newRate };
    q.total = Math.round((Number(q.total) || 0) - rate + newRate + fee);
    q.rate = newRate;            // ค่ารับก่อน 1 วันแสดงเป็นแถวแยก (รวมอยู่ใน q.total แล้ว)
    return q;
  }
  // แถวส่วนลด + ช่องติ๊ก วางใต้แถวค่าเช่า
  function quoteRows(d, q, id) {
    if (!d) return '';
    const th = TH(), t = q && q._trust, row = (k, v) => `<div class="qrow"><span>${k}</span><b>${v}</b></div>`;
    const out = [];
    if (d.frozen) out.push(`<div class="qhint" style="color:#7A5C00;text-align:left">${th ? 'ชำระยอดที่ค้างอยู่ แล้วจองต่อได้เลยค่ะ' : 'Settle your open balance and you can book right away'}</div>`);
    if (t && t.discount > 0) out.push(row(`${th ? 'ส่วนลดระดับ' : 'Member discount'} ${safe(d.tier || '')}<span class="trtag">${d.discount_pct}%</span>`, (th ? 'ลดแล้ว ' : 'saved ') + baht(t.discount)));
    if (t && t.fee > 0) out.push(row(th ? 'รับชุดก่อน 1 วัน' : 'One day early', baht(t.fee)));
    else if (_pick.buffer && d.buffer && d.buffer.free) out.push(row(th ? 'รับชุดก่อน 1 วัน' : 'One day early', th ? 'ฟรีสำหรับระดับของคุณ' : 'Free for your level'));
    const boxes = [];
    if (d.buffer && d.buffer.offer) {
      const price = d.buffer.free ? (th ? 'ฟรี' : 'Free') : '+' + baht(d.buffer.price);
      boxes.push(`<label><input type="checkbox" ${_pick.buffer ? 'checked' : ''} onchange="Trust.toggle('buffer','${id}',this.checked)"><span>${th ? 'รับชุดก่อน 1 วัน เผื่อขนส่ง' : 'Get it 1 day early, just in case'}${I(
        `ร้านบันทึกวันส่งชัดเจนทุกออเดอร์ค่ะ\nบางครั้งขนส่งอาจช้ากว่ากำหนด วันที่เพิ่มนี้ช่วยให้ชุดถึงทันวันใช้แน่นอน\nชุดถึงราว ${day(d.buffer.arrive)} วันคืนเท่าเดิม`,
        `We record every ship date clearly\nCouriers sometimes run late, so this extra day makes sure the dress arrives in time\nArrives around ${day(d.buffer.arrive)}, same return date`)}</span><b>${price}</b></label>`);
    }
    if (d.free_rental && d.free_rental.available) {
      boxes.push(`<label><input type="checkbox" ${_pick.free ? 'checked' : ''} onchange="Trust.toggle('free','${id}',this.checked)"><span>${th ? 'เช่าฟรีรอบนี้ ชำระค่าทำความสะอาด' : 'Free rental, cleaning fee only'}${I(
        `สิทธิ์ระดับ${d.tier || ''} เช่าฟรี 1 ครั้งทุก 3 เดือนค่ะ\nชำระเฉพาะค่าทำความสะอาด ${baht(d.free_rental.fee)} และค่าส่ง`,
        `Your level includes 1 free rental every 3 months\nYou pay only cleaning ${baht(d.free_rental.fee)} and delivery`)}</span><b>${baht(d.free_rental.fee)}</b></label>`);
    }
    if (boxes.length) out.push(`<div class="trbox">${boxes.join('')}</div>`);
    if (arrive(d)) out.push(`<div class="qhint" style="text-align:left">${th ? 'ชุดถึงราว' : 'Arrives around'} ${day(arrive(d))}</div>`);
    return out.join('');
  }
  function toggle(kind, id, val) {
    _pick[kind] = !!val;
    const ud = document.getElementById('useDate');
    if (typeof renderQuote === 'function' && ud && ud.value) renderQuote(id, ud.value);
  }
  const arrive = d => (_pick.buffer && d && d.buffer && d.buffer.offer ? d.buffer.arrive : null);

  // ก่อนกดจอง: บอกระบบว่าติ๊กอะไรไว้ (ไม่ได้ติ๊ก = ล้างของเก่า)
  async function intent(codes, from, to) {
    const k = keyOf(codes[0], from, to);
    const want = _pick.key === k && (_pick.buffer || _pick.free);
    if (!want && !on() && !(_info[k])) return;
    await rpc('trust_booking_intent', { p_codes: codes, p_from: from, p_buffer: want && _pick.buffer, p_free: want && _pick.free });
  }
  // หลังจอง: อ่านยอดจริงจากระบบ ใช้บนหน้าโอน
  async function result(ref) {
    const d = await rpc('trust_booking_result', ref && ref.order ? { p_order: ref.order } : { p_rental: ref && ref.rental });
    _pick = { key: '', buffer: false, free: false };
    return d && d.found ? d : null;
  }
  function mergeBooked(booked, r) {
    if (!r) return booked;
    return Object.assign({}, booked || {}, { rate: r.rate, deposit: r.deposit, shipping: r.shipping, total: r.total });
  }

  // ---------- เมนู: ระดับสมาชิกของฉัน ----------
  const perkList = (t, th, fee) => {
    const p = [];
    if (!t) return p;
    if (t.discount_pct > 0) p.push(th ? `ส่วนลดค่าเช่า ${t.discount_pct}% ทุกออเดอร์` : `${t.discount_pct}% off every rental`);
    if (t.free_buffer) p.push(th ? 'รับชุดก่อน 1 วันฟรี' : 'Free one day early delivery');
    if (t.early_access) p.push(th ? 'เห็นชุดใหม่ก่อนใคร' : 'Early access to new dresses');
    if (t.free_rental_months > 0) p.push(th ? `เช่าฟรี 1 ครั้งทุก ${t.free_rental_months} เดือน ชำระค่าทำความสะอาด ${baht(fee || 149)} และค่าส่ง` : `1 free rental every ${t.free_rental_months} months, pay only cleaning ${baht(fee || 149)} and delivery`);
    return p;
  };
  function earnText(pt, th) {
    pt = pt || {};
    const n = (k, dflt) => Math.abs(Number(pt[k] != null ? pt[k] : dflt));
    return th
      ? `สะสมคะแนนได้ง่าย ๆ ค่ะ\nคืนชุดตรงเวลา ${n('on_time', 5)} คะแนน\nคืนชุดสภาพดี ${n('clean', 3)} คะแนน\nถ่ายรูปตอนส่งคืน ${n('return_photo', 2)} คะแนน\nเจอตำหนิตอนรับชุดแล้วแจ้งเรา ${n('flaw_verified', 5)} คะแนน\nแจ้งเราเองเมื่อชุดเสียหาย ${n('self_reported_damage', 5)} คะแนน\nชำระค่าปรับหรือค่าซ่อมตรงเวลา ${n('fee_paid_on_time', 5)} คะแนน\nยืนยันตัวตน ${n('kyc', 10)} คะแนน (ครั้งเดียว)\nรีวิวพร้อมรูป ${n('photo_review', 1)} คะแนน\n\nระดับขึ้นเมื่อได้ทั้งคะแนนและจำนวนครั้งที่เช่าครบ\nทุกวันที่ 1 มกราคม คะแนนเริ่มปีใหม่ที่ 60% ของเดิม จำนวนครั้งที่เช่าอยู่ครบ\n\nถ้าคืนช้า บอกเราล่วงหน้าได้เสมอ คะแนนไม่ลดค่ะ\nคะแนนลดเมื่อคืนช้าโดยไม่ได้บอก (${n('late_per_day', 5)} ต่อวัน สูงสุด ${n('late_cap', 15)}) ชุดเสียหายแต่ไม่ได้แจ้ง (${n('unreported_damage', 10)}) แจ้งข้อมูลไม่ตรงจริง (${n('false_claim', 20)}) หรือมียอดค้างโดยไม่ติดต่อ (${n('unpaid_silent', 25)} และพักการจองจนชำระ)`
      : `Easy ways to earn points\nReturn on time ${n('on_time', 5)}\nReturn in good shape ${n('clean', 3)}\nPhoto when you send it back ${n('return_photo', 2)}\nTell us about a flaw on arrival ${n('flaw_verified', 5)}\nTell us first if something gets damaged ${n('self_reported_damage', 5)}\nPay any fee on time ${n('fee_paid_on_time', 5)}\nVerify your identity ${n('kyc', 10)} (once)\nPhoto review ${n('photo_review', 1)}\n\nYou move up when both points and completed rentals reach the level\nEvery 1 January points start the new year at 60%, your rental count stays\n\nRunning late? Tell us ahead and your points stay the same\nPoints go down for a late return without notice (${n('late_per_day', 5)} a day, up to ${n('late_cap', 15)}), unreported damage (${n('unreported_damage', 10)}), an untrue report (${n('false_claim', 20)}) or an unpaid balance with no contact (${n('unpaid_silent', 25)} and bookings pause until paid)`;
  }
  async function open() {
    const d = await preload(true);
    const th = TH();
    if (!d) { if (typeof toast === 'function') toast(th ? 'ยังเปิดดูไม่ได้ตอนนี้ค่ะ' : 'Not available right now'); return; }
    close();
    const t = d.tier || {}, nx = d.next;
    let pct = 100, nextTxt = th ? 'คุณอยู่ระดับสูงสุดแล้วค่ะ' : 'You are at the top level';
    if (nx) {
      const a = Math.min(1, (d.score || 0) / Math.max(1, nx.min_score)), b = Math.min(1, (d.rentals || 0) / Math.max(1, nx.min_rentals));
      pct = Math.round(Math.min(a, b) * 100);
      const parts = [];
      if (d.need_score > 0) parts.push(th ? `อีก ${d.need_score} คะแนน` : `${d.need_score} more points`);
      if (d.need_rentals > 0) parts.push(th ? `เช่าอีก ${d.need_rentals} ครั้ง` : `${d.need_rentals} more rentals`);
      nextTxt = th ? `${parts.join(' และ ')} ถึงระดับ${safe(nx.name)}` : `${parts.join(' and ')} to reach ${safe(nx.name)}`;
    }
    const mine = perkList(t, th, d.free_rental_fee), nextPerks = nx ? perkList(nx, th, d.free_rental_fee) : [];
    const ov = document.createElement('div');
    ov.id = 'trustOverlay'; ov.className = 'payov';
    ov.onclick = e => { if (e.target === ov) close(); };
    ov.innerHTML = `<div class="paysheet trsheet" role="dialog" aria-modal="true">
      <button class="psx" onclick="Trust.close()" aria-label="${th ? 'ปิด' : 'Close'}">×</button>
      <h3>${th ? 'ระดับของคุณ' : 'Your level'}</h3>
      <div class="trname">${safe(t.name || '')}</div>
      <div class="trscore">${th ? `${d.score} คะแนน · เช่าแล้ว ${d.rentals} ครั้ง` : `${d.score} points · ${d.rentals} rentals`}${I(earnText(d.points, true), earnText(d.points, false))}</div>
      <div class="trbar"><i style="width:${pct}%"></i></div>
      <div class="trnext">${nextTxt}</div>
      ${d.frozen ? `<div class="trnote">${th ? 'ชำระยอดที่ค้างอยู่ แล้วจองต่อได้เลยค่ะ' : 'Settle your open balance and you can book right away'}</div>` : ''}
      <div class="trsec">${th ? 'สิทธิ์ของคุณตอนนี้' : 'Your perks now'}</div>
      <ul>${mine.length ? mine.map(p => `<li>${p}</li>`).join('') : `<li class="dim">${th ? 'เช่าและคืนชุด 2 ครั้ง เริ่มรับส่วนลดค่ะ' : 'Two completed rentals start your discount'}</li>`}
        ${d.free_rental ? `<li>${th ? 'สิทธิ์เช่าฟรีรอบนี้พร้อมใช้ เลือกตอนสรุปยอดได้เลย' : 'Your free rental is ready, pick it at checkout'}</li>` : ''}</ul>
      ${nextPerks.length ? `<div class="trsec">${th ? `ระดับ${safe(nx.name)} ได้เพิ่ม` : `At ${safe(nx.name)} you get`}</div><ul>${nextPerks.map(p => `<li class="dim">${p}</li>`).join('')}</ul>` : ''}
    </div>`;
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
  }
  function close() { const o = document.getElementById('trustOverlay'); if (o) o.remove(); document.body.style.overflow = ''; }

  window.Trust = { preload, on, tierName, checkout, applyQuote, quoteRows, toggle, arrive, intent, result, mergeBooked, open, close };
})();
