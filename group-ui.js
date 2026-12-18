// group-ui.js · ของใช้ร่วมของหน้ากลุ่ม (family, group, group-checkout, pick, event, pay, join)
// แทน alert / prompt / confirm ของเบราว์เซอร์ด้วยแผ่นและแถบข้อความแบบ LLOOP · ไม่มีการเรียกเซิร์ฟเวอร์ในไฟล์นี้
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const css = `
  .g2toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,20px);background:#1A1A1A;color:#fff;padding:12px 18px;border-radius:999px;
    font-size:13.5px;line-height:1.45;max-width:calc(100vw - 36px);text-align:center;z-index:9999;opacity:0;transition:opacity .2s,transform .2s;pointer-events:none}
  .g2toast.on{opacity:1;transform:translate(-50%,0)}
  .g2veil{position:fixed;inset:0;background:rgba(26,26,26,.42);z-index:9990;display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .18s}
  .g2veil.on{opacity:1}
  .g2sheet{background:#fff;width:100%;max-width:560px;border-radius:18px 18px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));
    transform:translateY(24px);transition:transform .2s;max-height:86vh;overflow:auto;box-sizing:border-box}
  .g2veil.on .g2sheet{transform:none}
  .g2sheet h3{font-family:'Poppins','Prompt',sans-serif;font-size:17px;font-weight:600;margin:0 0 6px;text-align:center}
  .g2sheet .g2body{font-size:13.5px;color:#5c5b57;line-height:1.65;text-align:center}
  .g2sheet .g2body p{margin:6px 0}
  .g2sheet input.g2in{width:100%;border:1px solid #E7E5E1;border-radius:10px;padding:13px 14px;font:inherit;font-size:16px;margin-top:12px;box-sizing:border-box;text-align:center}
  .g2acts{display:flex;gap:10px;margin-top:18px}
  .g2acts button{flex:1 1 0;min-width:0;border-radius:10px;padding:13px 10px;font:inherit;font-size:14px;font-weight:600;border:1px solid #E7E5E1;background:#fff;color:#1A1A1A;cursor:pointer}
  .g2acts button.pri{background:#1A1A1A;color:#fff;border-color:#1A1A1A}
  .g2i{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;border:1px solid #cfcdc7;color:#8C8B86;
    font-size:12px;font-weight:600;font-style:normal;background:#fff;cursor:pointer;vertical-align:middle;margin-left:6px;padding:0;line-height:1;flex-shrink:0}
  .g2login{text-align:center;padding:38px 18px}
  .g2login h4{font-family:'Poppins','Prompt',sans-serif;font-size:17px;font-weight:600;margin:0 0 6px;color:#1A1A1A}
  .g2login p{color:#8C8B86;margin:0 auto 18px;max-width:340px}
  .g2login button{background:#06C755;color:#fff;border:none;border-radius:10px;padding:14px 20px;font:inherit;font-size:15px;font-weight:600;width:100%;max-width:340px;cursor:pointer}`;
  function ensureCss() {
    if (document.getElementById('g2css')) return;
    const st = document.createElement('style'); st.id = 'g2css'; st.textContent = css; document.head.appendChild(st);
  }
  if (document.head) ensureCss(); else document.addEventListener('DOMContentLoaded', ensureCss);
  let toastEl, toastT;
  function toast(msg) {
    ensureCss();
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'g2toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    requestAnimationFrame(() => toastEl.classList.add('on'));
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3200);
  }
  // แผ่นจากด้านล่าง · actions = [{ label, primary, value }] · คืน value ของปุ่มที่กด (แตะพื้นหลัง = null)
  function sheet(o) {
    ensureCss();
    return new Promise((resolve) => {
      const veil = document.createElement('div'); veil.className = 'g2veil';
      const acts = (o.actions && o.actions.length ? o.actions : [{ label: 'ตกลง', primary: true, value: true }]);
      veil.innerHTML = `<div class="g2sheet" role="dialog" aria-modal="true">
        ${o.title ? `<h3>${esc(o.title)}</h3>` : ''}
        <div class="g2body">${o.html || (o.text ? `<p>${esc(o.text)}</p>` : '')}</div>
        ${o.input ? `<input class="g2in" id="g2in" maxlength="${o.input.max || 60}" value="${esc(o.input.value || '')}" placeholder="${esc(o.input.placeholder || '')}" ${o.input.inputmode ? `inputmode="${o.input.inputmode}"` : ''}>` : ''}
        <div class="g2acts">${acts.map((a, i) => `<button type="button" data-i="${i}" class="${a.primary ? 'pri' : ''}">${esc(a.label)}</button>`).join('')}</div>
      </div>`;
      const close = (v) => { veil.classList.remove('on'); setTimeout(() => veil.remove(), 180); resolve(v); };
      veil.addEventListener('click', (e) => {
        if (e.target === veil) return close(null);
        const b = e.target.closest('.g2acts button'); if (!b) return;
        const a = acts[Number(b.dataset.i)];
        if (o.input && a.primary) { const v = veil.querySelector('#g2in').value.trim(); return close(v || null); }
        close(a.value === undefined ? null : a.value);
      });
      document.body.appendChild(veil);
      requestAnimationFrame(() => veil.classList.add('on'));
      if (o.input) { const el = veil.querySelector('#g2in'); setTimeout(() => { try { el.focus(); el.select(); } catch (_e) {} }, 60); el.addEventListener('keydown', (e) => { if (e.key === 'Enter') close(el.value.trim() || null); }); }
      if (typeof o.onOpen === 'function') o.onOpen(veil, close);
    });
  }
  const ask = (title, value, placeholder) => sheet({ title, input: { value, placeholder }, actions: [{ label: 'ยกเลิก', value: null }, { label: 'บันทึก', primary: true }] });
  const info = (title, html) => sheet({ title, html, actions: [{ label: 'เข้าใจแล้ว', primary: true, value: true }] });
  const iBtn = (key) => `<button type="button" class="g2i" data-info="${esc(key)}" aria-label="รายละเอียด">i</button>`;

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (_e) {}
    try { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (_e) { return false; }
  }
  // ส่งลิงก์ให้เพื่อน: ในแอป LINE ใช้ตัวเลือกเพื่อนของ LINE · นอกแอปเปิดหน้าแชร์ของ LINE · ไม่ได้ทั้งคู่ = คัดลอกลิงก์
  async function share(url, text) {
    const msg = (text ? text + '\n' : '') + url;
    try {
      if (window.liff && liff.isApiAvailable && liff.isApiAvailable('shareTargetPicker')) {
        const r = await liff.shareTargetPicker([{ type: 'text', text: msg }]);
        if (r) { toast('ส่งลิงก์แล้วค่ะ'); return 'sent'; }
        return 'closed';
      }
    } catch (_e) {}
    const v = await sheet({ title: 'ส่งลิงก์ให้เพื่อน', text: 'เพื่อนกดลิงก์แล้วเลือกชุดได้เลยค่ะ',
      actions: [{ label: 'คัดลอกลิงก์', value: 'copy' }, { label: 'ส่งทาง LINE', primary: true, value: 'line' }] });
    if (v === 'line') { location.href = 'https://line.me/R/share?text=' + encodeURIComponent(msg); return 'line'; }
    if (v === 'copy') { toast((await copy(msg)) ? 'คัดลอกลิงก์แล้วค่ะ' : 'คัดลอกไม่ได้ กดค้างที่ลิงก์เพื่อคัดลอกนะคะ'); return 'copy'; }
    return 'closed';
  }
  const liffUrl = (path) => 'https://liff.line.me/' + ((window.CONFIG && window.CONFIG.LIFF_ID) || '') + '/' + path;

  // ยังไม่ได้เข้า LINE: บอกตรง ๆ สั้น ๆ พร้อมปุ่มเข้าสู่ระบบ (ไม่มีข้อมูลตัวอย่าง)
  function loginState(root, title, body) {
    ensureCss();
    const el = typeof root === 'string' ? document.querySelector(root) : root;
    el.innerHTML = `<div class="g2login"><h4>${esc(title || 'เข้าสู่ระบบก่อนนะคะ')}</h4><p>${esc(body || 'ใช้ LINE ของคุณ แตะครั้งเดียวค่ะ')}</p>
      <button type="button" id="g2loginBtn">เข้าสู่ระบบด้วย LINE</button></div>`;
    el.querySelector('#g2loginBtn').onclick = () => { try { window.LiffAuth.signIn(); } catch (_e) { toast('เปิดหน้านี้ในแอป LINE นะคะ'); } };
  }
  // อ่านค่าจาก URL รวมกรณีเปิดผ่าน LIFF (liff.state)
  function param(name) {
    try {
      const sp = new URLSearchParams(location.search);
      let v = sp.get(name);
      if (!v) { const st = sp.get('liff.state'); if (st) v = new URLSearchParams(st.replace(/^[^?]*\?/, '').replace(/^\?/, '')).get(name); }
      return v || null;
    } catch (_e) { return null; }
  }
  const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function thaiDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); if (!m) return '';
    return Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + String((Number(m[1]) + 543) % 100).padStart(2, '0');
  }
  const baht = (n) => '฿' + Number(n || 0).toLocaleString('th-TH');
  const KIND = {
    family: { name: 'ครอบครัวและเพื่อน', tone: 'โทนสีของงาน', date: 'วันงาน', who: 'เพื่อน' },
    bride:  { name: 'เพื่อนเจ้าสาว', tone: 'โทนสีงาน', date: 'วันงานแต่ง', who: 'เพื่อนเจ้าสาว' },
    brand:  { name: 'แบรนด์และอีเวนต์', tone: 'โทนสีร้านหรืองาน', date: 'วันถ่ายหรือวันงาน', who: 'คนใส่ชุด' },
  };
  const kind = (k) => KIND[k] || KIND.family;
  const TONE = { pink: 'ชมพู', cream: 'ครีม', red: 'แดง', blue: 'ฟ้า', green: 'เขียว', black: 'ดำ', purple: 'ม่วง', white: 'ขาว', yellow: 'เหลือง',
    orange: 'ส้ม', brown: 'น้ำตาล', grey: 'เทา', gray: 'เทา', gold: 'ทอง', silver: 'เงิน', navy: 'กรมท่า', beige: 'เบจ' };
  const MOOD = { dinner: 'ดินเนอร์', wedding_guest: 'งานแต่ง', trip: 'เที่ยว', party: 'ปาร์ตี้', cafe: 'คาเฟ่', work: 'ทำงาน', beach: 'ทะเล', photoshoot: 'ถ่ายรูป' };
  const tone = (k) => TONE[k] || k;
  const mood = (k) => MOOD[k] || k;
  // บรรทัดเดียวเรื่องส่วนลดกลุ่ม (ตัวเลขมาจากเซิร์ฟเวอร์ทั้งหมด)
  function discountLine(d) {
    if (!d) return '';
    if (d.next && d.next.need > 0 && !(d.pct > 0)) return `อีก ${d.next.need} คน ทั้งกลุ่มลด ${d.next.pct}%`;
    if (d.pct > 0 && d.next && d.next.need > 0) return `ทั้งกลุ่มลด ${d.pct}% แล้ว อีก ${d.next.need} คนลด ${d.next.pct}%`;
    if (d.pct > 0) return `ทั้งกลุ่มลด ${d.pct}% แล้ว`;
    return '';
  }
  function hostFreeLine(d) {
    const h = d && d.host_free; if (!h) return '';
    return h.done ? 'ชุดของคุณเช่าฟรีแล้ว' : `ครบ ${h.min} คน ชุดของคุณเช่าฟรี`;
  }
  window.G2 = { esc, toast, sheet, ask, info, iBtn, copy, share, liffUrl, loginState, param, thaiDate, baht, kind, tone, mood, discountLine, hostFreeLine };
})();
