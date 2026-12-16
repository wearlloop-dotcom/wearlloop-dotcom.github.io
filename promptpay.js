// ===== PromptPay QR — payload EMVCo + QR แบรนด์ LLOOP ฝังยอดต่อออเดอร์ =====
// type: 'phone' (เบอร์) | 'natid' (เลขบัตร 13 หลัก) | 'ewallet' (e-wallet/พร้อมเพย์ 15 หลัก)
//   window.promptpayPayload('004999025090944', 490, 'ewallet') → payload
//   window.promptpayBrandedQR(el, ppId, amount, type)          → วาด QR (ชื่อ LLOOP อยู่ด้านบน ไม่ทับโค้ด)
//   window.slipButton('ส่งสลิป…')                              → ปุ่มเปิดแชต LINE ของร้านเพื่อส่งสลิป
//   ต้องโหลด: <script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"></script>
(function () {
  const f = (id, val) => id + String(val.length).padStart(2, '0') + val;
  function crc16(s) {
    let crc = 0xFFFF;
    for (let i = 0; i < s.length; i++) {
      crc ^= s.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function promptpayPayload(target, amount, type) {
    const num = String(target || '').replace(/[^0-9]/g, '');
    let tag, acct;
    if (type === 'ewallet') { tag = '03'; acct = num; }                       // e-wallet/พร้อมเพย์ 15 หลัก
    else if (type === 'natid' || num.length >= 13) { tag = '02'; acct = num; } // เลขบัตร ปชช
    else { tag = '01'; acct = ('0066' + num.replace(/^0/, '')).padStart(13, '0'); } // เบอร์
    const merchant = f('00', 'A000000677010111') + f(tag, acct);
    let p = f('00', '01') + f('01', amount ? '12' : '11') + f('29', merchant) + f('58', 'TH') + f('53', '764');
    if (amount) p += f('54', Number(amount).toFixed(2));
    p += '6304';
    return p + crc16(p);
  }

  // รูป QR: โค้ดเต็มดวงไม่มีอะไรบัง ขอบขาวครบ สแกนง่าย · เก็บรูปไปเปิดในแอปธนาคารได้ ยอดฝังอยู่ในโค้ดแล้ว
  function promptpayBrandedQR(el, ppId, amount, type) {
    if (!el) return;
    const say = t => { el.innerHTML = `<div style="color:#5F5E5A;font-size:13px;padding:12px">${t}</div>`; };
    if (!ppId) return say('ยังไม่ได้ตั้งค่าพร้อมเพย์');
    if (!window.qrcode) return say('QR ยังไม่ขึ้น ลองเปิดหน้านี้ใหม่นะคะ');
    const qr = window.qrcode(0, 'M');
    qr.addData(promptpayPayload(ppId, amount, type)); qr.make();
    const n = qr.getModuleCount(), cell = 16, quiet = 4 * cell, top = 5 * cell, W = n * cell + quiet * 2;
    const c = document.createElement('canvas'); c.width = W; c.height = W + top;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, W + top);
    ctx.fillStyle = '#1A1A1A';
    ctx.font = `700 ${3 * cell}px Poppins, Prompt, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('LLOOP', W / 2, top * 0.8);
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (qr.isDark(r, col)) ctx.fillRect(quiet + col * cell, top + quiet + r * cell, cell, cell);
    const img = new Image(); img.alt = 'PromptPay LLOOP' + (amount ? ' ฿' + amount : '');
    img.style.cssText = 'display:block;margin:0 auto;width:240px;max-width:100%;height:auto;border-radius:8px';
    img.src = c.toDataURL('image/png');
    el.innerHTML = ''; el.appendChild(img);
  }
  function slipButton(msg) {
    return `<a href="${window.API.lineChat(msg)}" target="_blank" rel="noopener" style="display:block;background:#06C755;color:#fff;text-decoration:none;text-align:center;border-radius:10px;padding:14px;margin-top:16px;font-size:15px;font-weight:600">เปิดแชต LINE ของ LLOOP เพื่อส่งสลิป</a>
      <div style="font-size:13px;color:#5F5E5A;text-align:center;margin-top:8px;line-height:1.6">แนบรูปสลิปในแชตนั้น ทีมตรวจแล้วยืนยันการจองให้ค่ะ</div>`;
  }

  window.promptpayPayload = promptpayPayload;
  window.promptpayBrandedQR = promptpayBrandedQR;
  window.slipButton = slipButton;
})();
