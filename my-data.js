// สัญญาและข้อมูลของฉัน + ถามเรื่องคุกกี้โฆษณา (21 ธ.ค. 69 · system_2026i_sign_2026_12.sql ใน repo lloop)
//   LLData.lessorText(t)   ท้ายสัญญา: ใครคือผู้ให้เช่า ใครลงนาม เมื่อไร
//   LLData.open()          เมนู สัญญาและข้อมูลของฉัน: เปิดฉบับที่ยอมรับ ถอนความยินยอม ลบรูปบัตร
//   LLData.bar()           ถามครั้งเดียวว่าให้วัดผลโฆษณาไหม · ยังไม่ตอบ = ไม่โหลด Meta Pixel
//   LLData.fillLessor()    หน้านโยบายและข้อตกลง: เติมชื่อผู้รับผิดชอบจาก [data-lessor]
//   LLData.standing()      สถานะบัญชี: ชี้แจง ขอทบทวน ขอกลับมาเช่า (system_2026i_standing_2026_12.sql)
//   LLData.billNote(b)     ปุ่ม ยอดไม่ตรง ในหน้ายอดหลังคืนชุด (system_2026i_match_2026_12.sql)
//   สวิตช์: CONFIG.ADS_ASK = false → Pixel ทำงานแบบเดิม ไม่มีแถบถาม
(function () {
  const C = window.CONFIG || {};
  const KEY = 'lloop_ads', SYNC = 'lloop_ads_sync';
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /**/ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const date = (v) => { const t = new Date(v); return isNaN(t) ? '' : t.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Bangkok' }); };
  const verName = (v) => String(v || '').replace(/^rental-/, '');
  const say = (m) => (window.toast ? window.toast(m) : 0);

  // ───── ผู้ให้เช่า ─────
  function lessorText(t) {
    const l = t && t.lessor;
    if (!l || !l.name) return '';
    return ['', '', 'ผู้ให้เช่า', l.name, l.reg_no ? 'เลขทะเบียนนิติบุคคล ' + l.reg_no : '', l.address, 'ติดต่อ ' + l.contact,
      'ลงนามโดย ' + l.signer + ' ' + l.title + ' วันที่ ' + date(l.signed_at)].filter((x, i) => i < 2 || x).join('\n');
  }
  async function fillLessor() {
    const els = document.querySelectorAll('[data-lessor]');
    if (!els.length || C.USE_MOCK || !C.SUPABASE_URL) return;
    try {
      const r = await fetch(C.SUPABASE_URL + '/rest/v1/rpc/lessor_public', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_ANON_KEY }, body: '{}' });
      const l = r.ok ? await r.json() : null;
      if (!l || !l.name) return;   // ยังไม่ได้ลงนาม = คงข้อความเดิม (LLOOP + LINE)
      els.forEach((e) => { e.innerHTML = [l.name, l.reg_no && 'เลขทะเบียนนิติบุคคล ' + l.reg_no, l.address, l.contact].filter(Boolean).map(esc).join('<br>'); });
    } catch (e) { /* คงข้อความเดิม */ }
  }

  // ───── โฆษณา ─────
  const asked = () => C.ADS_ASK === false || get(KEY) != null;
  async function setAds(on) {
    put(KEY, on ? '1' : '0');
    if (on && window.loadPixel) window.loadPixel();
    if (!on && window.fbq) { try { window.fbq('consent', 'revoke'); } catch (e) { /**/ } window.fbTrack = function () {}; }
    return saveAds();
  }
  // เข้าสู่ระบบแล้ว = เก็บคำตอบไว้กับบัญชี (ฝั่งระบบใช้ตัดสินว่าจะส่งยอดจ่ายไปวัดผลไหม)
  async function saveAds() {
    const me = window.LLCustomerId && window.LLCustomerId(), v = get(KEY);
    if (!me || v == null || C.USE_MOCK || get(SYNC) === me + v) return true;
    const { data, error } = await window.meRpc('my_consent_set', { p_purpose: 'ads', p_on: v === '1' });
    if (error || !data || data.ok !== true) return false;
    put(SYNC, me + v); return true;
  }
  function bar() {
    if (asked()) { saveAds().catch(() => {}); return; }
    if (document.getElementById('adsBar')) return;
    const el = document.createElement('div');
    el.id = 'adsBar'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'คุกกี้โฆษณา');
    el.innerHTML = '<span>ให้ LLOOP ใช้คุกกี้วัดผลโฆษณาได้ไหมคะ <a href="privacy.html#cookies" aria-label="อ่านเรื่องคุกกี้">i</a></span><div><button type="button" data-v="0">ไม่ใช้</button><button type="button" data-v="1">ใช้ได้</button></div>';
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; setAds(b.dataset.v === '1').catch(() => {}); el.remove(); });
    document.body.appendChild(el);
  }

  // ───── สัญญาและข้อมูลของฉัน ─────
  const KEEP = { rental: 'ลบได้หลังคืนชุด', unpaid: 'ลบได้หลังชำระครบ', case: 'ทักเราใน LINE เพื่อขอลบ' };
  let _p = null, _box = null;
  async function open(box) {
    _box = box || _box; if (!_box) return;
    _box.innerHTML = '<div class="ksheet mydata"><div class="khd">สัญญาและข้อมูลของฉัน</div><p class="mdnote">กำลังโหลด</p></div>';
    const { data, error } = await window.meRpc('my_privacy', {});
    if (error || !data) { _box.querySelector('.mdnote').textContent = 'โหลดไม่สำเร็จ ลองเปิดใหม่นะคะ'; return; }
    _p = data; _st = await loadSt(); draw();
  }
  function draw() {
    const p = _p, row = (t, s, act) => `<div class="mdrow"><div><b>${t}</b>${s ? `<span>${s}</span>` : ''}</div>${act}</div>`;
    const btn = (fn, t) => `<button type="button" class="mdbtn" onclick="${fn}">${t}</button>`;
    const sw = (k, on, t) => `<input type="checkbox" class="mdsw" aria-label="${t}" ${on ? 'checked' : ''} onchange="LLData.sw('${k}',this)">`;
    _box.innerHTML = `<div class="ksheet mydata"><button class="close" onclick="closeKyc()" aria-label="ปิด">×</button>
      <div class="khd">สัญญาและข้อมูลของฉัน</div>
      ${p.terms ? row('สัญญาเช่าที่ยอมรับ', `ฉบับ ${esc(verName(p.terms.version))} เมื่อ ${date(p.terms.accepted_at)}`, btn('LLData.terms()', 'เปิดอ่าน')) : ''}
      ${_st ? row('สถานะบัญชี', ST_NAME[_st.state], btn('LLData.standing()', 'ดู')) : ''}
      ${row('ข่าวและโปรโมชันทาง LINE', '', sw('marketing', p.marketing, 'ข่าวและโปรโมชันทาง LINE'))}
      ${row('วัดผลโฆษณา Facebook และ Instagram', '', sw('ads', p.ads, 'วัดผลโฆษณา Facebook และ Instagram'))}
      ${p.review_photos > 0 ? row('รูปรีวิวที่ให้ LLOOP ใช้', '', btn("LLData.off('review_photos')", 'หยุดใช้')) : ''}
      ${p.social ? row('บัญชีโซเชียลสำหรับติดต่อ', '', btn("LLData.off('contact_social')", 'ลบ')) : ''}
      ${p.id_photos > 0 ? row('รูปบัตรและเซลฟี่', p.id_keep ? KEEP[p.id_keep] || '' : p.keep_months > 0 ? `ลบอัตโนมัติ ${p.keep_months} เดือนหลังเช่าครั้งสุดท้าย` : '', p.id_keep ? '' : btn("LLData.off('customer_kyc')", 'ลบ')) : ''}
      <a class="mdlink" href="privacy.html">นโยบายความเป็นส่วนตัว</a></div>`;
  }
  async function sw(k, el) {
    const on = el.checked; el.disabled = true;
    let ok = false;
    try {
      if (k === 'marketing') { ok = (await window.API.notifSetPref(on)) != null; if (ok && window.LLSetMarketing) window.LLSetMarketing(on); }
      else ok = await setAds(on);
    } catch (e) { ok = false; }
    el.disabled = false;
    if (!ok) { el.checked = !on; say('ยังบันทึกไม่สำเร็จ ลองอีกครั้งนะคะ'); return; }
    _p[k] = on; say('บันทึกแล้วค่ะ');
  }
  const ASK = { customer_kyc: 'ลบรูปบัตรและเซลฟี่\nเช่าครั้งหน้ายืนยันตัวตนใหม่อีกครั้ง', contact_social: 'ลบบัญชีโซเชียลออกจากข้อมูลของฉัน', review_photos: 'ให้ LLOOP หยุดใช้รูปรีวิวของฉัน' };
  async function off(k) {
    if (!window.confirm(ASK[k])) return;
    const { data, error } = await window.meRpc('my_consent_set', { p_purpose: k, p_on: false });
    if (error || !data || data.ok !== true) { say(data && KEEP[data.reason] || 'ยังบันทึกไม่สำเร็จ ลองอีกครั้งนะคะ'); return; }
    say('บันทึกแล้วค่ะ'); open();
  }
  async function terms() {
    const { data, error } = await window.meRpc('my_terms', {});
    if (error || !data || !data.body) { say('เปิดสัญญาไม่สำเร็จ ลองอีกครั้งนะคะ'); return; }
    _box.innerHTML = `<div class="ksheet mydata"><button class="close" onclick="closeKyc()" aria-label="ปิด">×</button>
      <div class="khd">สัญญาเช่าชุด LLOOP</div><p class="mdnote">ยอมรับเมื่อ ${date(data.accepted_at)}</p><div class="mdbody" tabindex="0"></div>
      <button type="button" class="mdbtn" onclick="LLData.back()">กลับ</button></div>`;
    _box.querySelector('.mdbody').textContent = data.body + lessorText(data);
  }

  // ───── สถานะบัญชี (สัญญาข้อ 16.6 16.7 25.6) · ปกติ = ไม่แสดงอะไร ─────
  const ST_NAME = { notice: 'มีเรื่องที่ขอให้ช่วยดู', paused: 'พักบัญชีชั่วคราว', proving: 'กลับมาเช่าได้แล้ว', closed: 'ปิดบัญชีแล้ว' };
  const SAY_ERR = { review_waiting: 'ทีมกำลังดูให้อยู่ค่ะ', need_text: 'พิมพ์ข้อความก่อนนะคะ', owed: 'ชำระและคืนครบก่อนนะคะ', too_early: 'ยังไม่ถึงวันที่กลับมาเช่าได้ค่ะ', already: 'ส่งเรื่องไว้แล้ว ทีมกำลังดูให้ค่ะ' };
  let _st = null;
  async function loadSt() {
    try { const { data } = await window.meRpc('my_standing', {}); return data && ST_NAME[data.state] ? data : null; } catch (e) { return null; }
  }
  async function standing(box) {
    _box = box && box.nodeType ? box : _box; if (!_box) return;
    _st = await loadSt();
    if (!_st) { _box.innerHTML = '<div class="ksheet mydata"><button class="close" onclick="closeKyc()" aria-label="ปิด">×</button><div class="khd">สถานะบัญชี</div><p class="mdnote">บัญชีใช้ได้ตามปกติค่ะ</p></div>'; return; }
    const s = _st, line = (a, b) => `<div class="mdrow"><div><span>${a}</span></div><b>${esc(b)}</b></div>`;
    const waiting = s.state === 'notice' ? s.replied : s.review && !s.review.done;
    const ask = s.state === 'notice' ? (s.replied ? '' : 'เล่าให้ทีมฟัง') : (s.state === 'paused' || s.state === 'closed') && !waiting ? 'ขอให้ทบทวน' : '';
    _box.innerHTML = `<div class="ksheet mydata"><button class="close" onclick="closeKyc()" aria-label="ปิด">×</button>
      <div class="khd">${ST_NAME[s.state]}</div>
      ${s.state !== 'proving' ? line('เรื่อง', s.reason) : ''}
      ${s.detail && s.state !== 'proving' ? line('รายละเอียด', s.detail) : ''}
      ${s.reply_until ? line('ชี้แจงได้ถึง', date(s.reply_until)) : ''}
      ${s.state === 'paused' ? line('กลับมาเช่าได้', s.pause_until ? date(s.pause_until) : '6 เดือนหลังชำระและคืนครบ') : ''}
      ${s.state === 'proving' ? line('เช่าเรียบร้อยแล้ว', `${s.clean} จาก ${s.clean_need} ครั้ง`) + line('ถึงวันที่', date(s.prove_until)) : ''}
      ${s.owed ? '<button type="button" class="mdbtn mdwide" onclick="LLData.pay()">ดูยอดหรือแจ้งคืนชุด</button>' : ''}
      ${s.can_return ? '<button type="button" class="mdbtn mdwide mdmain" onclick="LLData.comeBack()">กลับมาเช่า</button>' : ''}
      ${s.review && s.review.done && s.review.reply ? `<p class="mdnote mdreply">คำตอบจากทีม<br>${esc(s.review.reply)}</p>` : ''}
      ${waiting ? '<p class="mdnote mdreply">ส่งแล้ว ทีมกำลังดูให้ค่ะ</p>' : ''}
      ${ask ? `<label class="mdsay">${ask}<textarea id="mdSay" rows="3" maxlength="1000"></textarea></label><button type="button" class="mdbtn mdwide" onclick="LLData.say(this)">ส่ง</button>` : ''}
      </div>`;
  }
  async function sayIt(b) {
    const t = document.getElementById('mdSay').value.trim();
    if (!t) { say(SAY_ERR.need_text); return; }
    b.disabled = true;
    const { data, error } = await window.meRpc('my_standing_say', { p_text: t }).catch(() => ({ error: 1 }));
    b.disabled = false;
    if (error || !data || data.error) { say(SAY_ERR[data && data.error] || 'ยังส่งไม่สำเร็จ ลองอีกครั้งนะคะ'); return; }
    say('ส่งแล้วค่ะ'); standing();
  }
  async function comeBack() {
    const { data, error } = await window.meRpc('my_standing_return', {}).catch(() => ({ error: 1 }));
    if (error || !data || data.error) { say(SAY_ERR[data && data.error] || 'ยังไม่สำเร็จ ลองอีกครั้งนะคะ'); return; }
    say('ยินดีต้อนรับกลับมาค่ะ'); standing();
  }
  async function pay() {
    window.closeKyc();
    const b = await window.loadMyBill();
    if (b) window.openBill(); else window.openOrders();
  }

  // ───── ยอดไม่ตรง (สัญญาข้อ 13.6) ─────
  async function lastBill() {
    try { const { data } = await window.meRpc('my_bill_last', {}); return data && data.found ? data : null; } catch (e) { return null; }
  }
  // รูปก่อนส่งคู่กับหลังคืน ของแต่ละรายการที่คิดเงิน · แตะ = เต็มจอ ปัดดูได้ทุกรูป
  let _pf = null;
  function proof(b) {
    _pf = b && b.proof && Array.isArray(b.proof.items) && b.proof.items.length ? b.proof : null;
    if (!_pf) return '';
    const pic = (u, t, i, n, more) => `<button type="button" onclick="LLData.look(${i},${n})" aria-label="ดูรูป${t}"><img src="${esc(u)}" alt="${t}" loading="lazy" onerror="this.parentNode.remove()"><span>${t}${more > 0 ? ` ${more + 1} รูป` : ''}</span></button>`;
    return `<div class="mdpf">${_pf.items.map((x, i) => `${x.label && _pf.items.length > 1 ? `<div class="mdpfh"><span>${esc(x.label)}</span><span>฿${Number(x.amount).toLocaleString('en-US')}</span></div>` : ''}
      <div class="mdpair">${_pf.before[0] ? pic(_pf.before[0], 'ก่อนส่ง', i, 0, _pf.before.length - 1) : ''}${pic(x.after[0], 'หลังคืน', i, _pf.before.length, x.after.length - 1)}</div>`).join('')}</div>`;
  }
  function look(i, n) {
    if (!_pf) return;
    const all = [..._pf.before.map(u => [u, 'ก่อนส่ง']), ..._pf.items[i].after.map(u => [u, 'หลังคืน'])];
    const v = document.createElement('div');
    v.className = 'mdlook'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
    v.innerHTML = `<button type="button" aria-label="ปิด">×</button><div class="mdstrip">${all.map(([u, t]) => `<figure><img src="${esc(u)}" alt="${t}"><figcaption>${t}</figcaption></figure>`).join('')}</div>`;
    const shut = () => { v.remove(); document.removeEventListener('keydown', key); };
    const key = (e) => { if (e.key === 'Escape') shut(); };
    v.firstChild.onclick = shut; document.addEventListener('keydown', key);
    document.body.appendChild(v); v.firstChild.focus();
    const s = v.querySelector('.mdstrip'); s.scrollLeft = n * s.clientWidth;
  }
  function billNote(b) {
    if (!b) return '';
    if (b.objection) return `<p class="ps-sub">${b.objection.status === 'open' ? 'แจ้งยอดไม่ตรงแล้ว ทีมกำลังดูให้ค่ะ' : 'คำตอบจากทีม ' + esc(b.objection.reply || '')}</p>`;
    if (!b.can_object) return '';
    return `<details class="mdobj"><summary>ยอดไม่ตรง</summary><label>เล่าให้ทีมฟัง<textarea id="mdObj" rows="3" maxlength="1000"></textarea></label><button type="button" class="mdbtn mdwide" onclick="LLData.object('${esc(b.bill)}',this)">ส่งให้ทีมดู</button></details>`;
  }
  async function object(id, b) {
    const t = document.getElementById('mdObj').value.trim();
    if (!t) { say(SAY_ERR.need_text); return; }
    b.disabled = true;
    const { data, error } = await window.meRpc('my_bill_object', { p_bill: id, p_text: t }).catch(() => ({ error: 1 }));
    b.disabled = false;
    if (error || !data || data.error) { say(SAY_ERR[data && data.error] || 'ยังส่งไม่สำเร็จ ลองอีกครั้งนะคะ'); return; }
    b.closest('.mdobj').outerHTML = '<p class="ps-sub">ส่งแล้ว ทีมกำลังดูให้ค่ะ</p>';
  }

  const css = document.createElement('style');
  css.textContent = `#adsBar{position:fixed;left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));z-index:70;max-width:520px;margin:0 auto;background:#fff;border:1px solid #E7E5E1;border-radius:8px;padding:12px 14px;display:flex;gap:12px;align-items:center;justify-content:space-between;font-size:14px;line-height:1.5;color:#1B1A17}
#adsBar a{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border:1px solid #6b6a66;border-radius:50%;font-size:12px;color:#6b6a66;text-decoration:none}
#adsBar div{display:flex;gap:8px;flex:none}#adsBar button,.mdbtn{min-height:44px;padding:0 14px;border:1px solid #1B1A17;border-radius:4px;background:#fff;color:#1B1A17;font:inherit;font-size:14px;cursor:pointer;white-space:nowrap}
.mdrow{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:60px;padding:8px 0;border-bottom:1px solid #E7E5E1;font-size:15px}
.mdrow b{font-weight:500;display:block}.mdrow span,.mdnote{font-size:13px;color:#6b6a66}.mdsw{width:22px;height:22px;flex:none;accent-color:#1B1A17}
.mdlink{display:inline-block;padding:14px 0;font-size:14px;color:#1B1A17}.mdbody{max-height:56vh;overflow-y:auto;white-space:pre-wrap;font-size:13px;line-height:1.7;margin:12px 0}
.mdwide{width:100%;margin-top:14px}.mdmain{background:#1B1A17;color:#fff}.mdreply{margin:14px 0;line-height:1.6}.mydata .mdrow>b{text-align:right}
.mdsay,.mdobj label{display:block;margin-top:16px;font-size:14px;text-align:left}.mdsay textarea,.mdobj textarea{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:10px;border:1px solid #cfccc6;border-radius:4px;font:inherit;font-size:16px}
.mdobj{margin-top:14px;text-align:center}.mdobj summary{display:inline-flex;align-items:center;min-height:44px;font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;list-style:none}.mdobj summary::-webkit-details-marker{display:none}
.mdpf{margin:14px 0 4px}.mdpfh{display:flex;justify-content:space-between;gap:12px;margin:14px 0 6px;font-size:14px;text-align:left}.mdpair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.mdpair button{padding:0;border:0;background:none;font:inherit;font-size:13px;color:#4a4741;cursor:pointer;min-width:0}.mdpair img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:4px;background:#f1efeb}.mdpair span{display:block;padding-top:6px}
.mdlook{position:fixed;inset:0;z-index:100000;background:#000}.mdlook>button{position:absolute;top:max(8px,env(safe-area-inset-top));right:8px;z-index:1;width:48px;height:48px;border:0;background:rgba(0,0,0,.45);border-radius:50%;color:#fff;font-size:28px;line-height:1}
.mdstrip{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory}.mdstrip figure{flex:0 0 100%;margin:0;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;scroll-snap-align:center}.mdstrip img{max-width:100%;max-height:86%;object-fit:contain}.mdstrip figcaption{color:#fff;padding:12px;font-size:15px}
@media(max-width:480px){#adsBar{flex-direction:column;align-items:stretch}#adsBar button{flex:1}}`;
  document.head.appendChild(css);
  window.LLData = { lessorText, fillLessor, bar, setAds, saveAds, open, sw, off, terms, back: draw, standing, say: sayIt, comeBack, pay, lastBill, billNote, object, proof, look };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fillLessor); else fillLessor();
})();
