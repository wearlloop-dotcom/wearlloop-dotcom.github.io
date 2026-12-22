// ===== เว็บกับ LINE ต่อเนื่องกัน (18 ธ.ค. 69) =====
// 1) แนบสลิปบนเว็บได้เลย ไม่ต้องออกไปแชต (ปุ่มส่งในแชตยังอยู่เป็นทางสำรอง)
// 2) ลูกค้าที่ยังไม่ได้แอด LINE ของ LLOOP จะเห็นปุ่มชวนแอด เพื่อให้การ์ดแจ้งเตือนส่งถึง
// 3) แจ้งเลขพัสดุส่งคืนบนเว็บได้ (ตัวเดียวกับที่พิมพ์ "คืน <เลข>" ในแชต)
// สวิตช์ย้อนกลับ: CONFIG.FLOW ใน config.js ปิดทีละข้อได้ · ปิดแล้วหน้าเว็บกลับเป็นแบบเดิม
// รอบแก้ flow (18 ธ.ค. 69): FLOW.fix ปิด = ข้ามของใหม่ทั้งหมดในรอบนี้ · ทุกข้อที่เรียกฟังก์ชันใหม่ฝั่งระบบ
// ถ้าเรียกไม่ได้ (ระบบยังเป็นรุ่นเก่า) หน้าเว็บทำงานแบบเดิม
(function () {
  const CONF = window.CONFIG || {};
  const ON = Object.assign({ slip: true, friend: true, returnShip: true, dateInterest: true, fix: true }, CONF.FLOW || {});
  const FIX = ON.fix !== false;
  const FUNCTIONS = (CONF.SUPABASE_URL || 'https://rprwilsbjptdnvsibjgi.supabase.co') + '/functions/v1';
  const OA_ADD = 'https://line.me/R/ti/p/@lloop';
  const TH = () => (typeof lang === 'undefined' ? true : lang === 'th');
  const baht = n => '฿' + Number(n || 0).toLocaleString('en-US');
  const safe = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const idToken = () => { try { return window.liff && liff.isLoggedIn() ? liff.getIDToken() : null; } catch (_e) { return null; } };
  const dayTxt = d => { try { return typeof fmtDay === 'function' && /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? fmtDay(d) : ''; } catch (_e) { return ''; } };
  // เรียกฟังก์ชันใหม่ฝั่งระบบ · คืน null เมื่อเรียกไม่ได้ (ให้ผู้เรียกกลับไปใช้ทางเดิม)
  async function newRpc(fn, args) {
    if (!FIX || CONF.USE_MOCK || !window.meRpc || !idToken()) return null;
    try { const o = await window.meRpc(fn, args || {}); return o && !o.error && o.data && typeof o.data === 'object' ? o.data : null; }
    catch (_e) { return null; }
  }

  // ---------- 0) ตัวเลขที่หน้าเว็บใช้แสดง (เวลากันชุด เครดิตรีวิว เครดิตชวนเพื่อน) ----------
  const INFO_DEF = { hold_minutes: 30, photo_review_credit: 15, referral_credit: 50, events_on: false, late_grace_days: -1,
    return_cutoff_hour: -1, return_bag_photo: false, reschedule_max: null, reschedule_notice_days: 0, deposit_pct: null, deposit_min: null };
  let _info = null, _infoP = null;
  function info() { return Object.assign({}, INFO_DEF, _info || {}); }
  // กฎค่าปรับคืนช้า: แสดงเฉพาะเมื่อระบบเปิดกฎใหม่แล้ว (late_grace_days ตั้งแต่ 1 ขึ้นไป)
  function graceText(th) {
    if (cutoffOn()) return cutoffRule(th);
    const g = info().late_grace_days;
    if (!(g >= 1)) return '';
    return th ? `แจ้งเลขพัสดุภายใน ${g} วันหลังวันครบกำหนด ไม่มีค่าปรับ` : `Add the tracking number within ${g} day${g > 1 ? 's' : ''} after the due date and there is no late fee`;
  }
  // [19 ธ.ค. 69] ฝากขนส่งคืนก่อนเวลาตัดรอบ ของวันถัดจากวันใช้ชุดวันสุดท้าย (return_cutoff_photo_2026_12.sql)
  function cutoffOn() { const i = info(); return i.return_cutoff_hour >= 0 && i.late_grace_days >= 0; }
  const cutHour = () => `${String(info().return_cutoff_hour).padStart(2, '0')}:00`;
  function cutoffRule(th) {
    return th ? `ฝากขนส่งก่อน ${cutHour()} น. ของวันถัดจากวันใช้ชุดวันสุดท้าย` : `Hand it to the courier by ${cutHour()} the day after your last day of use`;
  }
  function cutoffWhy(th) {
    return th ? 'ทันรถขนส่งรอบวันนั้น ลูกค้าคนถัดไปได้ชุดตรงเวลาค่ะ\nนับจากเวลาที่ฝากพัสดุที่ขนส่ง' : 'This catches that day\'s courier run so the next customer gets the dress on time\nWe count the time you hand it to the courier';
  }
  // วันสุดท้ายที่ฝากขนส่งได้ จากวันใช้ชุดวันสุดท้าย (YYYY-MM-DD)
  function cutoffDate(lastUse) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(lastUse || '')) return '';
    const d = new Date(lastUse + 'T00:00:00'); d.setDate(d.getDate() + Math.max(0, info().late_grace_days));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  // "ฝากขนส่งคืนก่อน 14:00 น. ศ. 25 ธ.ค." · ไม่มีกฎใหม่ = ''
  function cutoffLine(lastUse, th) {
    const d = cutoffDate(lastUse);
    if (!cutoffOn() || !d) return '';
    return th ? `${cutHour()} น. ${dayTxt(d)}` : `${cutHour()}, ${dayTxt(d)}`;
  }
  function loadInfo() {
    if (_info || !FIX) return Promise.resolve(info());
    if (!idToken()) return Promise.resolve(info());   // ยังไม่ล็อกอิน ใช้ค่าเริ่มต้น แล้วลองใหม่รอบหน้า
    if (!_infoP) _infoP = newRpc('customer_flow_info', {}).then(d => {
      if (d && !d.error) {
        const num = (v, min) => (Number.isFinite(Number(v)) && Number(v) >= min ? Number(v) : null);
        const o = {}, h = num(d.hold_minutes, 1), p = num(d.photo_review_credit, 0), r = num(d.referral_credit, 0);
        if (h != null) o.hold_minutes = h;
        if (p != null) o.photo_review_credit = p;
        if (r != null) o.referral_credit = r;
        o.events_on = d.events_on === true;
        const g = Number(d.late_grace_days); if (Number.isFinite(g) && g >= 0) o.late_grace_days = g;
        const ch = Number(d.return_cutoff_hour); if (Number.isInteger(ch) && ch >= 0 && ch <= 23) o.return_cutoff_hour = ch;
        o.return_bag_photo = d.return_bag_photo === true;
        const rm = num(d.reschedule_max, 0); if (rm != null) o.reschedule_max = rm;
        const rn = num(d.reschedule_notice_days, 0); if (rn != null) o.reschedule_notice_days = rn;
        const dp = num(d.deposit_pct, 0); if (dp != null && dp > 0) o.deposit_pct = dp;
        const dm = num(d.deposit_min, 0); if (dm != null && dm > 0) o.deposit_min = dm;
        _info = o;
      }
      return info();
    });
    return _infoP;
  }
  // "30 นาที" · "2 ชั่วโมง"
  function holdText() {
    const m = Math.round(info().hold_minutes), th = TH();
    if (m >= 120 && m % 60 === 0) return th ? `${m / 60} ชั่วโมง` : `${m / 60} hours`;
    return th ? `${m} นาที` : `${m} minutes`;
  }

  // ---------- 1) แนบสลิปบนเว็บ ----------
  function canSlip() { return !!(ON.slip && !CONF.USE_MOCK && idToken()); }
  // คืน HTML ของปุ่มแนบสลิป (ว่าง = ใช้ไม่ได้ ให้หน้าเดิมโชว์ปุ่มส่งในแชตตามเดิม)
  let _slipRental = null, _slipMore = 0;   // การจองที่กำลังโอน · จำนวนรายการอื่นที่ยังรอโอน
  function slipBlock(rentalId, more) {
    _slipRental = FIX && rentalId ? rentalId : null; _slipMore = FIX ? (Number(more) || 0) : 0;
    if (!canSlip()) return '';
    return `<label class="ps-up" id="flowSlipBtn"><input type="file" accept="image/*" hidden onchange="Flow.slipPick(this)">${TH() ? 'แนบสลิปที่นี่' : 'Attach your slip here'}</label>
      <div class="ps-sub" id="flowSlipMsg"></div>`;
  }
  // ย่อรูปก่อนส่ง (ด้านยาวไม่เกิน 1600) → base64 jpeg
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        try {
          const k = Math.min(1, 1600 / Math.max(im.width, im.height));
          const c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.88).split(',')[1]);
        } catch (e) { rej(e); } finally { URL.revokeObjectURL(url); }
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
      im.src = url;
    });
  }
  function slipText(r) {
    const th = TH();
    if (r.ok) {
      const head = th ? `รับชำระ ${baht(r.amount || r.expected)} แล้วค่ะ` : `Payment of ${baht(r.amount || r.expected)} received`;
      const tail = r.purpose === 'rental' ? (th ? 'ยืนยันการจองแล้ว เตรียมจัดส่งให้นะคะ' : 'Your booking is confirmed')
        : r.purpose === 'rental_bill' ? (th ? 'เรียบร้อยครบแล้ว จองชุดต่อไปได้เลยค่ะ' : 'All settled. You can book again')
        : r.purpose === 'rental_extra' ? (th ? 'วันใหม่มีผลแล้วค่ะ' : 'Your new dates are set') : '';
      return { ok: true, head, tail };
    }
    const m = th ? {
      not_configured: 'ได้รับสลิปแล้วค่ะ ทีมกำลังตรวจและยืนยันให้นะคะ',
      amount_low: `สลิปนี้ยอด ${baht(r.got)} ค่ะ ยอดเต็มคือ ${baht(r.expected)} แนบสลิปยอดเต็มได้เลยนะคะ`,
      wrong_payee: 'สลิปนี้เป็นของอีกบัญชีค่ะ แนบสลิปที่โอนเข้าบัญชี LLOOP ได้เลยนะคะ',
      duplicate_slip: 'สลิปนี้ยืนยันไปแล้วค่ะ แนบสลิปของยอดนี้ได้เลยนะคะ',
      slip_invalid: 'ขอรูปสลิปที่ชัดขึ้นอีกนิดนะคะ',
      no_pending: 'ตอนนี้ไม่มียอดที่ต้องโอนค่ะ ดูสถานะได้ที่ออเดอร์ของฉัน',
    } : {
      not_configured: 'Slip received. Our team is confirming it',
      amount_low: `The slip shows ${baht(r.got)}, less than the ${baht(r.expected)} due`,
      wrong_payee: 'This slip went to a different account',
      duplicate_slip: 'This slip was already used',
      slip_invalid: 'We could not read the slip. Please try a clearer photo',
      no_pending: 'Nothing is awaiting payment. See My Rentals',
    };
    return { ok: false, soft: r.reason === 'not_configured', retry: ['amount_low', 'wrong_payee', 'slip_invalid', 'duplicate_slip'].includes(r.reason),
      head: m[r.reason] || (th ? 'ส่งสลิปในแชต LINE ของ LLOOP ได้เลยนะคะ ทีมดูแลต่อให้ค่ะ' : 'Could not attach here. Please send the slip in the LLOOP LINE chat') };
  }
  async function slipPick(input) {
    const file = input.files && input.files[0]; input.value = '';
    const btn = document.getElementById('flowSlipBtn'), msg = document.getElementById('flowSlipMsg');
    if (!file || !btn || !msg) return;
    const th = TH(), label = btn.lastChild;
    btn.classList.add('busy'); label.textContent = th ? 'กำลังตรวจสลิป' : 'Checking your slip';
    msg.className = 'ps-sub'; msg.textContent = '';
    let r = { ok: false, reason: 'error' };
    try {
      const b64 = await shrink(file);
      const res = await fetch(FUNCTIONS + '/me-slip', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ id_token: idToken(), image_base64: b64, media: 'image/jpeg' }, _slipRental ? { rental_id: _slipRental } : {})),
      });
      r = await res.json().catch(() => r);
    } catch (_e) { /* ใช้ข้อความ error กลาง */ }
    const t = slipText(r || {});
    btn.classList.remove('busy');
    if (t.ok || t.soft) {
      // สำเร็จ: เหลือผลลัพธ์กับปุ่มไปต่อ (ไม่ทิ้งหัวข้อ "เหลือโอนเงิน" กับ QR ค้างไว้)
      const sheet = btn.closest('.paysheet');
      // ข้อความที่ต้องอยู่ต่อหลังโอน (เช่น นัดเมสเซนเจอร์) ไม่หายไปพร้อมหน้าโอน
      let keep = '';
      if (FIX && sheet) sheet.querySelectorAll('[data-keep]').forEach(el => { el.style.display = ''; keep += el.outerHTML; });
      const next = FIX && _slipMore > 0 && t.ok ? `<button class="ps-go" onclick="Flow.goPay()">${th ? 'โอนรายการถัดไป' : 'Pay the next booking'}</button>` : '';
      _payCache = null;
      const more = `<button class="ps-2" onclick="closePayConfirm();openOrders()">${th ? 'ดูออเดอร์ของฉัน' : 'View my order'}</button>`;
      const head = `<b>${safe(t.head)}</b>${t.tail ? `<span>${safe(t.tail)}</span>` : ''}`;
      const done = keep || next
        ? `<div class="ps-done">${head}</div>${keep}${next}<div class="ps-done" style="margin-top:6px">${more}</div>`
        : `<div class="ps-done">${head}
        ${more}</div>`;
      if (sheet) sheet.innerHTML = `<button class="psx" onclick="closePayConfirm()" aria-label="${th ? 'ปิด' : 'Close'}">×</button>${done}${friendSlot()}`;
      else { btn.style.display = 'none'; msg.className = ''; msg.innerHTML = done; }
      try { if (typeof loadMyBill === 'function') loadMyBill(); } catch (_e) { /**/ }
      return;
    }
    label.textContent = t.retry ? (th ? 'แนบสลิปใหม่' : 'Attach another slip') : (th ? 'แนบสลิปที่นี่' : 'Attach your slip here');
    msg.className = 'ps-sub ps-warn'; msg.textContent = t.head;
  }

  // ---------- 1.1) มีหลายการจองที่รอโอน: ให้เลือกทีละรายการ ยอดแยกกัน ไม่รวมข้ามการจอง ----------
  let _payCache = null;   // { at, items }
  // → อาเรย์ของรายการที่ยังโอนได้ · null = ระบบยังไม่มีข้อมูลนี้ (ใช้ทางเดิม)
  async function payables(fresh) {
    if (!FIX) return null;
    if (!fresh && _payCache && Date.now() - _payCache.at < 15000) return _payCache.items;
    const d = await newRpc('pending_payables', {});
    const items = d && Array.isArray(d.items) ? d.items.filter(x => x && x.rental_id && Number(x.amount) > 0) : null;
    if (items) _payCache = { at: Date.now(), items };
    return items;
  }
  const payName = it => { const n = (it.names || []).filter(Boolean); return n.length > 2 ? (TH() ? `${n.length} ชุด` : `${n.length} dresses`) : n.join(TH() ? ' และ ' : ' and ') || (it.codes || []).join(' '); };
  let _pick = [];
  function openPayPick(items) {
    const th = TH(); _pick = items;
    if (typeof closeOrders === 'function') closeOrders();
    if (typeof closePayConfirm === 'function') closePayConfirm();
    const ov = document.createElement('div');
    ov.id = 'payConfirmOverlay'; ov.className = 'payov';
    ov.onclick = (e) => { if (e.target === ov) closePayConfirm(); };
    ov.innerHTML = `<div class="paysheet" role="dialog" aria-modal="true">
      <button class="psx" onclick="closePayConfirm()" aria-label="${th ? 'ปิด' : 'Close'}">×</button>
      <div class="ps-ok">${th ? 'เลือกรายการที่จะโอนค่ะ' : 'Choose a booking to pay'}</div>
      ${items.map((it, i) => `<button type="button" class="ps-pick" onclick="Flow.payPick(${i})">
        <span><b>${safe(payName(it))}</b><i>${dayTxt(it.use_date) ? (th ? 'วันรับ ' : 'Day 1 ') + safe(dayTxt(it.use_date)) : ''}${it.expired ? (th ? ' ยังโอนได้ค่ะ' : ' Still payable') : ''}</i></span>
        <em>${baht(it.amount)}</em></button>`).join('')}
      <button class="ps-2" onclick="closePayConfirm();openOrders()">${th ? 'ดูออเดอร์ของฉัน' : 'View my order'}</button>
    </div>`;
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
  }
  function payPick(i) { const it = _pick[i]; if (it && typeof orderPay === 'function') orderPay(it.rental_id, it, _pick.length - 1); }

  // ---------- 2) ชวนแอด LINE เมื่อยังไม่ได้เป็นเพื่อน ----------
  let _friend; // undefined = ยังไม่เช็ก · null = เช็กไม่ได้ (ไม่ชวน) · true/false
  async function isFriend() {
    if (_friend !== undefined) return _friend;
    try {
      if (!ON.friend || !window.liff || !liff.isLoggedIn() || !liff.getFriendship) return (_friend = null);
      const f = await liff.getFriendship();
      _friend = f && typeof f.friendFlag === 'boolean' ? f.friendFlag : null;
    } catch (_e) { _friend = null; }
    return _friend;
  }
  // ที่ว่างสำหรับข้อความชวนแอด · เติมให้เองเมื่อรู้ว่ายังไม่ได้แอด
  function friendSlot() {
    if (!ON.friend) return '';
    setTimeout(fillFriend, 0);
    return '<div class="flow-friend" hidden></div>';
  }
  async function fillFriend() {
    const f = await isFriend();
    if (f !== false) return;
    document.querySelectorAll('.flow-friend').forEach(el => {
      el.hidden = false;
      el.innerHTML = `<span>${TH() ? 'รับยืนยันการจองและวันคืนชุดทาง LINE ค่ะ' : 'Get your booking confirmation and return reminders on LINE'}</span>
        <a href="${OA_ADD}" target="_blank" rel="noopener" onclick="Flow.friendTapped()">${TH() ? 'แอด LINE ของ LLOOP' : 'Add LLOOP on LINE'}</a>`;
    });
  }
  function friendTapped() { _friend = undefined; } // กลับมาแล้วเช็กใหม่

  // ---------- 3) แจ้งเลขพัสดุส่งคืนบนเว็บ ----------
  const RET_KEY = id => 'lloop_ret_' + id;
  function retSaved(id) { try { return JSON.parse(localStorage.getItem(RET_KEY(id)) || 'null'); } catch (_e) { return null; } }
  const COURIERS = [['flash', 'Flash Express'], ['kerry', 'Kerry Express'], ['jt', 'J&T Express'], ['thaipost', 'ไปรษณีย์ไทย'], ['ninja', 'Ninja Van'], ['messenger', 'เมสเซนเจอร์'], ['', 'อื่น ๆ']];   // เมสเซนเจอร์: ใส่เบอร์ไรเดอร์หรือเลขงานในแอป (22 ธ.ค. 69)
  // ที่อยู่ส่งคืน + สถานะแจ้งคืนรายชุดจากระบบ · null = ระบบยังไม่มีข้อมูลนี้ (ใช้ที่จำไว้ในเครื่องแบบเดิม)
  let _retInfo = null, _retAt = 0;
  async function returnInfo(fresh) {
    if (!FIX || !ON.returnShip) return null;
    if (!fresh && _retInfo && Date.now() - _retAt < 15000) return _retInfo;
    const d = await newRpc('customer_return_info', {});
    if (!d || d.ok !== true || !Array.isArray(d.items)) return null;
    _retInfo = d; _retAt = Date.now();
    return d;
  }
  // สถานะจากระบบทับที่จำไว้ในเครื่อง (เปลี่ยนเครื่องหรือแจ้งผ่านแชตก็เห็นตรงกัน) → true เมื่อมีอะไรเปลี่ยน
  function retApply(d) {
    let changed = false;
    (d && d.items || []).forEach(it => {
      if (!it || !it.rental_id || !it.shipped) return;
      const old = retSaved(it.rental_id), t = it.tracking || (old && old.t) || (TH() ? 'แจ้งส่งคืนแล้ว' : 'Return noted');
      if (old && old.t === t) return;
      try { localStorage.setItem(RET_KEY(it.rental_id), JSON.stringify({ t, c: it.courier || (old && old.c) || '' })); changed = true; } catch (_e) { /**/ }
    });
    return changed;
  }
  // เปิดออเดอร์ของฉัน → ดึงสถานะแจ้งคืนจากระบบ แล้ววาดการ์ดใหม่ถ้าต่างจากที่จำไว้
  async function syncReturns() {
    try {
      if (typeof _myRentals === 'undefined' || !_myRentals.some(r => r.status === 'out')) return;
      const d = await returnInfo(true);
      if (d && retApply(d) && typeof drawOrders === 'function') drawOrders();
    } catch (_e) { /**/ }
  }
  // ปุ่มกับแถวในการ์ดออเดอร์ (เฉพาะชุดที่อยู่กับลูกค้า)
  function returnRow(r) {
    if (!ON.returnShip || !r || r.status !== 'out') return '';
    const s = retSaved(r.rental_id);
    return s ? `<div class="orow"><span>${TH() ? 'ส่งคืน' : 'Return'}</span>${safe(s.t)}</div>` : '';
  }
  function returnBtn(r) {
    if (!ON.returnShip || !r || r.status !== 'out' || CONF.USE_MOCK) return '';
    const s = retSaved(r.rental_id);
    return `<button class="obtn${s ? ' ghost' : ''}" onclick="Flow.openReturn('${r.rental_id}')">${s ? (TH() ? 'แก้เลขพัสดุ' : 'Edit tracking') : (TH() ? 'แจ้งเลขพัสดุส่งคืน' : 'Add return tracking')}</button>`;
  }
  // [19 ธ.ค. 69] แจ้งร้านล่วงหน้าว่าจะคืนช้า (customer_late_notice · กฎใหม่เปิดแล้วเท่านั้น)
  //   ก่อนเวลาคืน + ยังไม่แจ้งส่งคืน · กด 1 ครั้ง + ยืนยัน · แจ้งแล้วจำในเครื่อง แสดงข้อความแทนปุ่ม
  const LATE_KEY = id => 'lloop_late_' + id;
  function lateDeadline(r) {
    const d = cutoffDate(String(r && r.due_at || '').slice(0, 10));
    return cutoffOn() && d ? new Date(`${d}T${cutHour()}:00+07:00`) : null;
  }
  function lateBtn(r) {
    if (!FIX || CONF.USE_MOCK || !r || r.status !== 'out' || retSaved(r.rental_id)) return '';
    const dl = lateDeadline(r);
    if (!dl || Date.now() > dl.getTime()) return '';
    const th = TH(), why = window.infoI ? window.infoI('แจ้งก่อนเวลาคืน คะแนนความไว้ใจไม่ลดค่ะ\nค่าคืนช้าคิดตามวันที่ฝากขนส่งจริง', 'Tell us before the return time and your trust score stays the same\nLate days are counted from when you hand it to the courier') : '';
    let told = false; try { told = !!localStorage.getItem(LATE_KEY(r.rental_id)); } catch (_e) { /**/ }
    if (told) return `<span class="ohint">${th ? 'แจ้งร้านแล้วว่าจะคืนช้า' : 'We know it will be late'}</span>${why}`;
    return `<button class="obtn ghost" onclick="Flow.lateTell('${safe(r.rental_id)}')">${th ? 'แจ้งว่าจะคืนช้า' : 'Tell us it will be late'}</button>${why}`;
  }
  async function lateTell(id) {
    const th = TH();
    if (!window.meRpc || !idToken()) { if (typeof toast === 'function') toast(th ? 'เข้าสู่ระบบด้วย LINE ก่อนนะคะ' : 'Please log in with LINE first'); return; }
    if (!confirm(th ? 'แจ้งร้านว่าจะคืนชุดนี้ช้าใช่ไหมคะ' : 'Let us know this dress will be back late?')) return;
    let o = null; try { o = await window.meRpc('customer_late_notice', { p_rental: id }); } catch (_e) { /**/ }
    const d = o && o.data, err = (o && o.error) || (d && d.error);
    if (d && d.ok) {
      try { localStorage.setItem(LATE_KEY(id), '1'); } catch (_e) { /**/ }
      if (typeof toast === 'function') toast(th ? 'ขอบคุณที่แจ้งล่วงหน้านะคะ' : 'Thank you for letting us know');
      if (typeof drawOrders === 'function') drawOrders();
      return;
    }
    const msg = err === 'too_late' ? (th ? 'เลยเวลาคืนแล้ว ทักทีมในแชตได้เลยค่ะ' : 'The return time has passed, please message us in chat')
      : err === 'already_returned' ? (th ? 'แจ้งส่งคืนแล้วค่ะ' : 'Your return is already noted')
      : (th ? 'ลองใหม่อีกครั้งนะคะ' : 'Please try again');
    if (typeof toast === 'function') toast(msg);
  }
  let _retAddr = '';
  async function copyAddr(btn) {
    const th = TH();
    try { await navigator.clipboard.writeText(_retAddr); btn.textContent = th ? 'คัดลอกแล้ว' : 'Copied'; }
    catch (_e) { btn.textContent = th ? 'กดค้างที่ที่อยู่' : 'Hold the address'; }
  }
  // กล่องที่อยู่ส่งคืน + รายการชุดที่อยู่กับลูกค้า (เติมหลังเปิดชีต · ระบบรุ่นเก่า = ไม่แสดง ชีตใช้ได้ตามเดิม)
  async function fillReturnInfo(rentalId) {
    const d = await returnInfo();
    const box = document.getElementById('flowRetInfo');
    if (!d || !box || box.dataset.id !== rentalId) return;
    retApply(d);
    const th = TH(), lines = [d.name, d.phone, d.address].map(x => String(x || '').trim()).filter(Boolean);
    _retAddr = lines.join('\n');
    const me = d.items.find(x => x.rental_id === rentalId);
    const others = d.items.filter(x => x.rental_id !== rentalId);
    const cl = me ? cutoffLine(me.due_at, th) : '';
    const due = cl ? `<div class="ps-sub">${th ? 'ฝากขนส่งคืนก่อน ' : 'Hand to the courier by '}<b>${safe(cl)}</b>${window.infoI ? window.infoI(cutoffWhy(true), cutoffWhy(false)) : ''}</div>`
      : me && dayTxt(me.due_at) ? `<div class="ps-sub">${th ? 'กำหนดคืน ' : 'Return by '}${safe(dayTxt(me.due_at))}</div>` : '';
    const addr = !d.address ? '' : `<div class="ps-bank ps-addr"><div><span>${th ? 'ส่งคืนที่' : 'Send it back to'}</span>${lines.map(x => `<span>${safe(x)}</span>`).join('')}</div><button type="button" onclick="Flow.copyAddr(this)">${th ? 'คัดลอก' : 'Copy'}</button></div>`;
    // ค่าส่งที่ลูกค้าจ่ายเองต้องเห็นทันที · LLOOP ดูแลให้ = อยู่หลังปุ่ม i
    const payer = d.payer === 'customer' ? (th ? 'ค่าส่งขากลับชำระที่ขนส่งค่ะ' : 'Please pay the return shipping at the courier') : '';
    const more = window.infoI ? window.infoI((d.payer === 'shop' ? 'ค่าส่งขากลับ LLOOP ดูแลให้ค่ะ\n' : '') + 'พอชุดถึงร้าน เราตรวจและแจ้งผลให้ทาง LINE', (d.payer === 'shop' ? 'Return shipping is on LLOOP\n' : '') + 'Once the dress arrives we check it and update you on LINE') : '';
    const gr = cl ? '' : graceText(th);
    const fee = gr || more ? `<div class="ps-sub">${gr || (th ? 'รายละเอียดการส่งคืน' : 'About returns')}${more}</div>` : '';
    const list = !others.length ? '' : `<div class="ps-sub">${th ? 'ชุดอื่นที่อยู่กับคุณ' : 'Your other dresses'}</div>`
      + others.map(x => `<button type="button" class="ps-pick" onclick="Flow.openReturn('${safe(x.rental_id)}')"><span><b>${safe(x.name || x.code || '')}</b><i>${x.shipped ? (th ? 'แจ้งส่งคืนแล้ว' : 'Return noted') : (th ? 'รอแจ้งเลขพัสดุ' : 'Waiting for tracking')}</i></span><em>${th ? 'เลือก' : 'Choose'}</em></button>`).join('');
    box.innerHTML = due + fee + addr + (payer && addr ? `<div class="ps-sub">${payer}</div>` : '');
    const tail = document.getElementById('flowRetOthers'); if (tail) tail.innerHTML = list;
    // เลขที่ระบบมีอยู่แล้ว เติมให้เมื่อช่องยังว่าง
    const no = document.getElementById('flowRetNo'), co = document.getElementById('flowRetCourier');
    if (me && me.shipped && me.tracking && no && !no.value) { no.value = me.tracking; if (co && me.courier != null) co.value = me.courier; }
  }
  function openReturn(rentalId) {
    const th = TH();
    const r = (typeof _myRentals !== 'undefined' ? _myRentals : []).find(x => x.rental_id === rentalId) || {};
    const cached = FIX && _retInfo ? (_retInfo.items.find(x => x.rental_id === rentalId) || {}) : {};
    const s = retSaved(rentalId) || {};
    if (typeof closeOrders === 'function') closeOrders();
    if (typeof closePayConfirm === 'function') closePayConfirm();
    const ov = document.createElement('div');
    ov.id = 'payConfirmOverlay'; ov.className = 'payov';
    ov.onclick = (e) => { if (e.target === ov) closePayConfirm(); };
    ov.innerHTML = `<div class="paysheet" role="dialog" aria-modal="true">
      <button class="psx" onclick="closePayConfirm()" aria-label="${th ? 'ปิด' : 'Close'}">×</button>
      <div class="ps-ok">${th ? 'แจ้งเลขพัสดุส่งคืน' : 'Return tracking'}</div>
      <div class="ps-sub">${safe(r.name || cached.name || '')}</div>
      ${FIX ? `<div id="flowRetInfo" data-id="${safe(rentalId)}"></div>` : ''}
      <div id="flowRetForm">
        <select class="ps-in" id="flowRetCourier" aria-label="${th ? 'ขนส่ง' : 'Courier'}" onchange="var n=document.getElementById('flowRetNo');if(n)n.placeholder=this.value==='messenger'?'${th ? 'เบอร์ไรเดอร์ หรือเลขงานในแอป' : 'Rider phone or app order number'}':'${th ? 'เลขพัสดุ เช่น TH1234567890' : 'Tracking number'}'">${COURIERS.map(c => `<option value="${c[0]}"${s.c === c[0] ? ' selected' : ''}>${safe(c[0] || th ? c[1] : 'Other')}</option>`).join('')}</select>
        <input class="ps-in" id="flowRetNo" inputmode="latin" autocapitalize="characters" autocomplete="off" maxlength="30" oninput="var m=document.getElementById('flowRetMsg');if(m)m.textContent=''" placeholder="${th ? 'เลขพัสดุ เช่น TH1234567890' : 'Tracking number'}" value="${safe(/^[A-Za-z0-9-]+$/.test(s.t || '') ? s.t : '')}">
        ${FIX && cutoffOn() ? `<label class="ps-sub" for="flowRetAt" style="display:block;margin-top:8px">${th ? 'ฝากขนส่งเมื่อ' : 'Handed to the courier at'}${window.infoI ? window.infoI('ใส่เวลาตามใบเสร็จขนส่ง ใช้นับเวลาส่งคืนให้คุณค่ะ', 'Use the time on the courier receipt. We count your return from it') : ''}</label>
        <input class="ps-in" id="flowRetAt" type="datetime-local" value="${nowLocal()}" max="${nowLocal()}" min="${nowLocal(-3)}">` : ''}
        <div class="ps-sub" id="flowRetMsg"></div>
        <button class="ps-go" id="flowRetGo" onclick="Flow.sendReturn('${rentalId}')">${th ? 'ส่งเลขพัสดุ' : 'Send'}</button>
        ${idToken() ? `<label class="ps-alt" id="flowRetPic"><input type="file" accept="image/*" hidden onchange="Flow.returnPhoto(this,'${rentalId}')"><span>${th ? 'หรือแนบรูปใบส่งของ' : 'Or attach the shipping receipt'}</span></label>` : ''}
      </div>
      ${FIX ? '<div id="flowRetOthers"></div>' : ''}
    </div>`;
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    if (FIX) fillReturnInfo(rentalId);
    else setTimeout(() => { const i = document.getElementById('flowRetNo'); if (i && !i.value) i.focus(); }, 60);
  }
  // เวลาเครื่องตอนนี้ (ย้อนหลังได้ทีละวัน) ในรูปแบบ datetime-local
  function nowLocal(days) {
    const d = new Date(Date.now() + (days || 0) * 864e5); d.setSeconds(0, 0);
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  // ส่งเวลาฝากขนส่งตามไปหลังแจ้งส่งคืนสำเร็จ · ส่งไม่ได้ = ใช้เวลาที่แจ้งแทน (ไม่ขวางลูกค้า)
  async function sendDropoff(rentalId) {
    const el = document.getElementById('flowRetAt');
    if (!el || !el.value || !rentalId) return;
    const t = new Date(el.value);
    if (isNaN(t.getTime())) return;
    await newRpc('customer_return_dropoff', { p_rental: rentalId, p_at: t.toISOString() });
  }
  // [19 ธ.ค. 69] รูปถุงพัสดุที่เห็นเลขพัสดุ 1 รูป (ไม่บังคับ) · เก็บผ่าน me-return แบบเดียวกับรูปใบส่งของ
  function bagStep(rentalId) {
    if (!FIX || !info().return_bag_photo || !idToken() || !rentalId) return '';
    const th = TH();
    return `<div id="flowBag"><label class="ps-up" id="flowBagBtn"><input type="file" accept="image/*" hidden onchange="Flow.returnBag(this,'${safe(rentalId)}')"><span>${th ? 'ถ่ายรูปถุงพัสดุที่เห็นเลขพัสดุ' : 'Snap the sealed parcel with its label'}</span></label>
      <span class="ps-sub">${th ? '1 รูปพอค่ะ' : 'One photo is enough'}${window.infoI ? window.infoI('รูปนี้ช่วยคุ้มครองคุณ ถ้าขนส่งทำพัสดุหาย\nใช้ยืนยันว่าส่งชุดคืนครบแล้วค่ะ', 'This protects you if the courier loses the parcel\nIt shows you sent the dress back') : ''}</span></div>`;
  }
  async function returnBag(input, rentalId) {
    const file = input.files && input.files[0]; input.value = '';
    const box = document.getElementById('flowBag'), btn = document.getElementById('flowBagBtn');
    if (!file || !box) return;
    const th = TH(), label = btn && btn.querySelector('span');
    if (btn) btn.classList.add('busy'); if (label) label.textContent = th ? 'กำลังส่งรูป' : 'Sending the photo';
    let r = { ok: false };
    try {
      const b64 = await shrink(file);
      const res = await fetch(FUNCTIONS + '/me-return', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_token: idToken(), image_base64: b64, rental_id: rentalId, kind: 'bag' }),
      });
      r = await res.json().catch(() => r);
    } catch (_e) { /**/ }
    if (r && r.ok) { box.innerHTML = `<span class="ps-sub">${th ? 'ได้รับรูปถุงพัสดุแล้วค่ะ' : 'Parcel photo received'}</span>`; return; }
    if (btn) btn.classList.remove('busy');
    if (label) label.textContent = th ? 'ลองถ่ายอีกครั้งได้เลยค่ะ' : 'Try the photo again';
  }
  // [21 ธ.ค. 69] เหตุฉุกเฉิน: เอกสาร 1 รูป เก็บที่ปิด ทีมเปิดดูใน ERP เท่านั้น
  async function emergencySend(file, rentals, reason) {
    try {
      const b64 = await shrink(file);
      const res = await fetch(FUNCTIONS + '/me-return', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_token: idToken(), image_base64: b64, kind: 'emergency', rentals, reason }),
      });
      return await res.json().catch(() => ({ ok: false }));
    } catch (_e) { return { ok: false }; }
  }
  function returnDone(rentalId, line2, saved, left) {
    const th = TH();
    try { localStorage.setItem(RET_KEY(rentalId), JSON.stringify(saved)); } catch (_e) { /**/ }
    _retAt = 0;   // สถานะเปลี่ยนแล้ว รอบหน้าถามระบบใหม่
    const next = FIX && _retInfo ? _retInfo.items.find(x => x.rental_id !== rentalId && !x.shipped && !retSaved(x.rental_id)) : null;
    document.getElementById('flowRetForm').innerHTML = `<div class="ps-done"><b>${th ? 'รับแจ้งส่งคืนแล้วค่ะ' : 'Return noted'}</b>
      <span>${safe(line2)}</span>
      <span>${th ? 'เราแจ้งผลตรวจชุดทาง LINE ค่ะ' : 'We will update you on LINE after checking the dress'}</span>
      ${bagStep(rentalId)}
      ${next ? `<button class="ps-go" onclick="Flow.openReturn('${safe(next.rental_id)}')">${th ? `แจ้งชุดถัดไป ${safe(next.name || '')}` : `Next dress ${safe(next.name || '')}`}</button>` : (FIX && Number(left) > 0 ? `<span>${th ? `ยังมีอีก ${Number(left)} ชุดรอแจ้งค่ะ` : `${Number(left)} more to add in My Rentals`}</span>` : '')}
      <button class="ps-2" onclick="closePayConfirm();openOrders()">${th ? 'ดูออเดอร์ของฉัน' : 'View my order'}</button></div>`;
    const tail = document.getElementById('flowRetOthers'); if (tail) tail.innerHTML = '';
  }
  // แนบรูปใบส่งของแทนการพิมพ์เลข → ทีมเปิดรูปอ่านเลขพัสดุเอง
  async function returnPhoto(input, rentalId) {
    const file = input.files && input.files[0]; input.value = '';
    const th = TH(), msg = document.getElementById('flowRetMsg'), pic = document.getElementById('flowRetPic'), go = document.getElementById('flowRetGo');
    if (!file || !msg) return;
    msg.className = 'ps-sub'; msg.textContent = th ? 'กำลังส่งรูป' : 'Sending the photo';
    if (pic) pic.classList.add('busy'); if (go) go.disabled = true;
    let r = { ok: false, reason: 'error' };
    try {
      const b64 = await shrink(file);
      const res = await fetch(FUNCTIONS + '/me-return', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ id_token: idToken(), image_base64: b64 }, FIX && rentalId ? { rental_id: rentalId } : {})),
      });
      r = await res.json().catch(() => r);
    } catch (_e) { /**/ }
    if (r && r.ok) await sendDropoff(rentalId);
    if (r && r.ok) return returnDone(rentalId, `${r.name || ''} · ${th ? 'ได้รับรูปใบส่งของแล้ว' : 'receipt photo received'}`.replace(/^ · /, ''), { t: th ? 'แนบรูปใบส่งของแล้ว' : 'Receipt photo sent', c: '' }, r.left);
    if (pic) pic.classList.remove('busy'); if (go) go.disabled = false;
    msg.className = 'ps-sub ps-warn';
    msg.textContent = r && r.reason === 'no_rental' ? (th ? 'ตอนนี้ไม่มีชุดที่รอส่งคืนค่ะ' : 'No rental is waiting to be returned')
      : (th ? 'พิมพ์เลขพัสดุด้านบนได้เลยนะคะ' : 'Please type the tracking number above');
  }
  async function sendReturn(rentalId) {
    const th = TH(), msg = document.getElementById('flowRetMsg'), go = document.getElementById('flowRetGo');
    const no = (document.getElementById('flowRetNo').value || '').trim().replace(/\s+/g, '').toUpperCase();
    const courier = document.getElementById('flowRetCourier').value || null;
    if (!/^[A-Z0-9][A-Z0-9-]{6,}$/.test(no)) { msg.className = 'ps-sub ps-warn'; msg.textContent = th ? 'ใส่เลขพัสดุให้ครบก่อนนะคะ' : 'Please enter the full tracking number'; return; }
    go.disabled = true; msg.className = 'ps-sub'; msg.textContent = th ? 'กำลังบันทึก' : 'Saving';
    // ตัวใหม่ระบุชุดที่ลูกค้าแตะ · ระบบรุ่นเก่ายังไม่มี → ใช้ตัวเดิม
    let d = FIX && rentalId ? await newRpc('customer_return_ship_v2', { p_tracking: no, p_courier: courier, p_rental: rentalId }) : null;
    if (!d) {
      let out = { data: null, error: { message: 'x' } };
      try { out = await window.meRpc('customer_return_ship', { p_tracking: no, p_courier: courier }); } catch (_e) { /**/ }
      d = out && out.data;
    }
    if (d && d.ok) {
      await sendDropoff(d.rental_id || rentalId);
      return returnDone(d.rental_id || rentalId, `${d.name || ''} · ${no}`.replace(/^ · /, ''), { t: no, c: courier || '' }, d.left);
    }
    go.disabled = false; msg.className = 'ps-sub ps-warn';
    msg.textContent = d && d.reason === 'no_rental' ? (th ? 'ตอนนี้ไม่มีชุดที่รอส่งคืนค่ะ' : 'No rental is waiting to be returned')
      : (th ? 'กดส่งอีกครั้งได้เลยนะคะ' : 'Could not save. Please try again');
  }

  // ---------- ทางลัดจากการ์ด LINE: ?go=pay · ?go=return ----------
  async function rentalsNow() {
    if (typeof CUSTOMER === 'undefined' || !CUSTOMER.id) return [];
    try { const rs = await window.API.myRentals(CUSTOMER) || []; _myRentals = rs; return rs; } catch (_e) { return []; }
  }
  const primary = r => (r.role || 'primary') !== 'backup';
  async function goPay() {
    if (!requireCustomer('orders')) return;
    const rs = await rentalsNow();
    const items = await payables(true);
    if (items && items.length > 1) return openPayPick(items);
    if (items && items.length === 1 && typeof orderPay === 'function') return orderPay(items[0].rental_id, items[0], 0);
    const r = rs.find(x => primary(x) && x.status === 'hold');
    if (r) return orderPay(r.rental_id);
    let b = null; try { b = await loadMyBill(); } catch (_e) { /**/ }
    if (b) return openBill();
    openOrders();
  }
  async function goReturn() {
    if (!requireCustomer('orders')) return;
    const outs = ON.returnShip ? (await rentalsNow()).filter(x => primary(x) && x.status === 'out') : [];
    // หลายชุดอยู่กับลูกค้า → เปิดชุดที่ยังไม่ได้แจ้ง ครบกำหนดก่อน (ระบบรุ่นเก่า = ชุดแรกตามเดิม)
    const d = outs.length ? await returnInfo(true) : null;
    if (d) retApply(d);
    const want = d && (d.items.find(x => !x.shipped) || d.items[0]);
    const r = (want && outs.find(x => x.rental_id === want.rental_id)) || outs.find(x => !retSaved(x.rental_id)) || outs[0];
    if (r) return openReturn(r.rental_id);
    openOrders();
  }

  // ---------- 4) ลูกค้าเลือกวันไว้ → ใกล้ถึงวันนั้น LINE เตือนมาเช่าชุด ----------
  // เก็บเฉพาะลูกค้าที่ล็อกอินแล้ว · วันเดียวกันส่งครั้งเดียวต่อการเปิดเว็บ · พลาดก็ไม่กระทบหน้าเว็บ
  const _noted = new Set();
  function noteDate(date, code) {
    try {
      if (!ON.dateInterest || CONF.USE_MOCK || !window.meRpc || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return;
      if (typeof CUSTOMER === 'undefined' || !CUSTOMER.id || !idToken()) return;
      const k = date + '|' + (code || '');
      if (_noted.has(k)) return;
      _noted.add(k);
      window.meRpc('note_date_interest', { p_date: date, p_garment: code || null }).catch(() => {});
      if (!code) seenFlush();   // เพิ่งเลือกวัน → ส่งเวลาที่ดูชุดไว้ก่อนหน้านี้ตามไปด้วย
    } catch (_e) { /**/ }
  }
  // จับเวลาที่ลูกค้าเปิดดูแต่ละชุด (หน้ารายละเอียดชุด) → การ์ดเตือนขึ้น 3 ชุดที่ดูนานที่สุด
  // นับเฉพาะตอนหน้าจอเปิดอยู่ · ครั้งละไม่เกิน 10 นาที · ส่งเมื่อมีวันที่เลือกไว้และล็อกอินแล้วเท่านั้น
  const _wait = {};          // รหัสชุด → วินาทีที่ยังไม่ได้ส่ง
  let _cur = null;           // { code, t0 }
  function seenPause() {
    if (!_cur) return;
    const secs = Math.min(600, Math.round((Date.now() - _cur.t0) / 1000));
    if (secs >= 3) _wait[_cur.code] = Math.min(600, (_wait[_cur.code] || 0) + secs);
    _cur.t0 = Date.now();
  }
  function seenFlush() {
    try {
      const date = typeof gUseDate !== 'undefined' ? gUseDate : '';
      if (!ON.dateInterest || CONF.USE_MOCK || !window.meRpc || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return;
      if (typeof CUSTOMER === 'undefined' || !CUSTOMER.id || !idToken()) return;
      for (const code of Object.keys(_wait)) {
        const secs = _wait[code]; delete _wait[code];
        if (secs >= 3) window.meRpc('note_date_interest', { p_date: date, p_garment: code, p_secs: secs }).catch(() => {});
      }
    } catch (_e) { /**/ }
  }
  function seenStart(code) { seenStop(); if (ON.dateInterest && code) _cur = { code, t0: Date.now() }; }
  function seenStop() { if (_cur) { seenPause(); _cur = null; seenFlush(); } }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { seenPause(); seenFlush(); } else if (_cur) _cur.t0 = Date.now();
  });
  window.addEventListener('pagehide', () => { seenPause(); seenFlush(); });
  // การ์ด LINE "ดูชุดที่ว่างวันนั้น": ?go=date&date=YYYY-MM-DD → เลือกวันให้ แล้วเลื่อนไปที่ชุด
  async function goDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return;
    try { await setHomeDate(date); } catch (_e) { return; }
    const el = document.getElementById('grid'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // เปิดจากลิงก์ที่มีวันติดมา (เช่น กลับจากล็อกอิน) ก็เก็บวันนั้นด้วย
  setTimeout(() => { try { if (typeof gUseDate !== 'undefined' && gUseDate) noteDate(gUseDate); } catch (_e) { /**/ } }, 6000);

  // ตัวเลขที่ใช้แสดง: โหลดเมื่อรู้ว่าล็อกอินแล้ว (ไม่บังคับล็อกอิน ไม่กระทบหน้าเว็บถ้าโหลดไม่ได้)
  setTimeout(() => { try { loadInfo(); } catch (_e) { /**/ } }, 2500);

  window.Flow = { emergencySend, noteDate, goDate, seenStart, seenStop, on: ON, fix: FIX, info, loadInfo, graceText, holdText, payables, payPick, slipBlock, slipPick, friendSlot, friendTapped,
    returnRow, returnBtn, lateBtn, lateTell, openReturn, sendReturn, returnPhoto, returnInfo, syncReturns, copyAddr, goPay, goReturn,
    returnBag, cutoffOn, cutoffLine, cutoffRule, cutoffWhy };
})();
