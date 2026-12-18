// ===== เว็บกับ LINE ต่อเนื่องกัน (18 ธ.ค. 69) =====
// 1) แนบสลิปบนเว็บได้เลย ไม่ต้องออกไปแชต (ปุ่มส่งในแชตยังอยู่เป็นทางสำรอง)
// 2) ลูกค้าที่ยังไม่ได้แอด LINE ของ LLOOP จะเห็นปุ่มชวนแอด เพื่อให้การ์ดแจ้งเตือนส่งถึง
// 3) แจ้งเลขพัสดุส่งคืนบนเว็บได้ (ตัวเดียวกับที่พิมพ์ "คืน <เลข>" ในแชต)
// สวิตช์ย้อนกลับ: CONFIG.FLOW ใน config.js ปิดทีละข้อได้ · ปิดแล้วหน้าเว็บกลับเป็นแบบเดิม
(function () {
  const CONF = window.CONFIG || {};
  const ON = Object.assign({ slip: true, friend: true, returnShip: true, dateInterest: true }, CONF.FLOW || {});
  const FUNCTIONS = (CONF.SUPABASE_URL || 'https://rprwilsbjptdnvsibjgi.supabase.co') + '/functions/v1';
  const OA_ADD = 'https://line.me/R/ti/p/@lloop';
  const TH = () => (typeof lang === 'undefined' ? true : lang === 'th');
  const baht = n => '฿' + Number(n || 0).toLocaleString('en-US');
  const safe = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const idToken = () => { try { return window.liff && liff.isLoggedIn() ? liff.getIDToken() : null; } catch (_e) { return null; } };

  // ---------- 1) แนบสลิปบนเว็บ ----------
  function canSlip() { return !!(ON.slip && !CONF.USE_MOCK && idToken()); }
  // คืน HTML ของปุ่มแนบสลิป (ว่าง = ใช้ไม่ได้ ให้หน้าเดิมโชว์ปุ่มส่งในแชตตามเดิม)
  function slipBlock() {
    if (!canSlip()) return '';
    return `<label class="ps-up" id="flowSlipBtn"><input type="file" accept="image/*" hidden onchange="Flow.slipPick(this)">${TH() ? 'แนบสลิปที่นี่' : 'Attach your slip here'}</label>
      <div class="ps-sub" id="flowSlipMsg">${TH() ? 'ระบบตรวจสลิปให้ทันทีค่ะ' : 'We check the slip right away'}</div>`;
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
        body: JSON.stringify({ id_token: idToken(), image_base64: b64, media: 'image/jpeg' }),
      });
      r = await res.json().catch(() => r);
    } catch (_e) { /* ใช้ข้อความ error กลาง */ }
    const t = slipText(r || {});
    btn.classList.remove('busy');
    if (t.ok || t.soft) {
      // สำเร็จ: เหลือผลลัพธ์กับปุ่มไปต่อ (ไม่ทิ้งหัวข้อ "เหลือโอนเงิน" กับ QR ค้างไว้)
      const sheet = btn.closest('.paysheet');
      const done = `<div class="ps-done"><b>${safe(t.head)}</b>${t.tail ? `<span>${safe(t.tail)}</span>` : ''}
        <button class="ps-2" onclick="closePayConfirm();openOrders()">${th ? 'ดูออเดอร์ของฉัน' : 'View my order'}</button></div>`;
      if (sheet) sheet.innerHTML = `<button class="psx" onclick="closePayConfirm()" aria-label="${th ? 'ปิด' : 'Close'}">×</button>${done}${friendSlot()}`;
      else { btn.style.display = 'none'; msg.className = ''; msg.innerHTML = done; }
      try { if (typeof loadMyBill === 'function') loadMyBill(); } catch (_e) { /**/ }
      return;
    }
    label.textContent = t.retry ? (th ? 'แนบสลิปใหม่' : 'Attach another slip') : (th ? 'แนบสลิปที่นี่' : 'Attach your slip here');
    msg.className = 'ps-sub ps-warn'; msg.textContent = t.head;
  }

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
      el.innerHTML = `<span>${TH() ? 'แอด LINE ของ LLOOP ไว้นะคะ เราส่งยืนยันการจองและวันคืนชุดให้ทางนั้นค่ะ' : 'Add LLOOP on LINE to get your booking confirmation and return reminders'}</span>
        <a href="${OA_ADD}" target="_blank" rel="noopener" onclick="Flow.friendTapped()">${TH() ? 'แอด LINE ของ LLOOP' : 'Add LLOOP on LINE'}</a>`;
    });
  }
  function friendTapped() { _friend = undefined; } // กลับมาแล้วเช็กใหม่

  // ---------- 3) แจ้งเลขพัสดุส่งคืนบนเว็บ ----------
  const RET_KEY = id => 'lloop_ret_' + id;
  function retSaved(id) { try { return JSON.parse(localStorage.getItem(RET_KEY(id)) || 'null'); } catch (_e) { return null; } }
  const COURIERS = [['flash', 'Flash Express'], ['kerry', 'Kerry Express'], ['jt', 'J&T Express'], ['thaipost', 'ไปรษณีย์ไทย'], ['ninja', 'Ninja Van'], ['', 'อื่น ๆ']];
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
  function openReturn(rentalId) {
    const th = TH();
    const r = (typeof _myRentals !== 'undefined' ? _myRentals : []).find(x => x.rental_id === rentalId) || {};
    const s = retSaved(rentalId) || {};
    if (typeof closeOrders === 'function') closeOrders();
    if (typeof closePayConfirm === 'function') closePayConfirm();
    const ov = document.createElement('div');
    ov.id = 'payConfirmOverlay'; ov.className = 'payov';
    ov.onclick = (e) => { if (e.target === ov) closePayConfirm(); };
    ov.innerHTML = `<div class="paysheet" role="dialog" aria-modal="true">
      <button class="psx" onclick="closePayConfirm()" aria-label="${th ? 'ปิด' : 'Close'}">×</button>
      <div class="ps-ok">${th ? 'แจ้งเลขพัสดุส่งคืน' : 'Return tracking'}</div>
      <div class="ps-sub">${safe(r.name || '')}</div>
      <div id="flowRetForm">
        <select class="ps-in" id="flowRetCourier" aria-label="${th ? 'ขนส่ง' : 'Courier'}">${COURIERS.map(c => `<option value="${c[0]}"${s.c === c[0] ? ' selected' : ''}>${safe(c[0] || th ? c[1] : 'Other')}</option>`).join('')}</select>
        <input class="ps-in" id="flowRetNo" inputmode="latin" autocapitalize="characters" autocomplete="off" maxlength="30" oninput="var m=document.getElementById('flowRetMsg');if(m)m.textContent=''" placeholder="${th ? 'เลขพัสดุ เช่น TH1234567890' : 'Tracking number'}" value="${safe(s.t || '')}">
        <div class="ps-sub" id="flowRetMsg"></div>
        <button class="ps-go" id="flowRetGo" onclick="Flow.sendReturn('${rentalId}')">${th ? 'ส่งเลขพัสดุ' : 'Send'}</button>
        ${idToken() ? `<label class="ps-alt" id="flowRetPic"><input type="file" accept="image/*" hidden onchange="Flow.returnPhoto(this,'${rentalId}')"><span>${th ? 'หรือแนบรูปใบส่งของ' : 'Or attach the shipping receipt'}</span></label>` : ''}
      </div>
    </div>`;
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    setTimeout(() => { const i = document.getElementById('flowRetNo'); if (i && !i.value) i.focus(); }, 60);
  }
  function returnDone(rentalId, line2, saved) {
    const th = TH();
    try { localStorage.setItem(RET_KEY(rentalId), JSON.stringify(saved)); } catch (_e) { /**/ }
    document.getElementById('flowRetForm').innerHTML = `<div class="ps-done"><b>${th ? 'รับแจ้งส่งคืนแล้วค่ะ' : 'Return noted'}</b>
      <span>${safe(line2)}</span>
      <span>${th ? 'พอชุดถึงร้าน เราตรวจและแจ้งผลให้ทาง LINE ค่ะ' : 'We will check the dress and update you on LINE'}</span>
      <button class="ps-2" onclick="closePayConfirm();openOrders()">${th ? 'ดูออเดอร์ของฉัน' : 'View my order'}</button></div>`;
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
        body: JSON.stringify({ id_token: idToken(), image_base64: b64 }),
      });
      r = await res.json().catch(() => r);
    } catch (_e) { /**/ }
    if (r && r.ok) return returnDone(rentalId, `${r.name || ''} · ${th ? 'ได้รับรูปใบส่งของแล้ว' : 'receipt photo received'}`.replace(/^ · /, ''), { t: th ? 'แนบรูปใบส่งของแล้ว' : 'Receipt photo sent', c: '' });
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
    let out = { data: null, error: { message: 'x' } };
    try { out = await window.meRpc('customer_return_ship', { p_tracking: no, p_courier: courier }); } catch (_e) { /**/ }
    const d = out && out.data;
    if (d && d.ok) {
      return returnDone(rentalId, `${d.name || ''} · ${no}`.replace(/^ · /, ''), { t: no, c: courier || '' });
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
    const r = (await rentalsNow()).find(x => primary(x) && x.status === 'hold');
    if (r) return orderPay(r.rental_id);
    let b = null; try { b = await loadMyBill(); } catch (_e) { /**/ }
    if (b) return openBill();
    openOrders();
  }
  async function goReturn() {
    if (!requireCustomer('orders')) return;
    const r = ON.returnShip ? (await rentalsNow()).find(x => primary(x) && x.status === 'out') : null;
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

  window.Flow = { noteDate, goDate, seenStart, seenStop, on: ON, slipBlock, slipPick, friendSlot, friendTapped, returnRow, returnBtn, openReturn, sendReturn, returnPhoto, goPay, goReturn };
})();
