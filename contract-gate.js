// รับสัญญาเช่าก่อนจอง/จ่าย ในหน้าที่ไม่มี app.js (จองกลุ่ม · บิลรายคน) · 17 ธ.ค. 69
//   ใครจ่าย คนนั้นเป็นผู้เช่า ต้องกดรับสัญญาเอง · ดึงสัญญาไม่ได้ = ไม่กันการจอง (ระบบถามอีกครั้งก่อนส่งชุด)
window.contractGate = async function (customer) {
  let t; try { t = await window.API.getTerms(); } catch (e) { return true; }
  if (!t || !t.version || !customer || customer.terms_accepted_version === t.version) return true;
  return new Promise((done) => {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(12,11,8,.55);z-index:300;display:flex;align-items:center;justify-content:center;padding:18px';
    ov.innerHTML = `<div role="dialog" aria-modal="true" aria-label="สัญญาเช่าชุด" style="background:#fff;border-radius:6px;max-width:440px;width:100%;max-height:84vh;display:flex;flex-direction:column;overflow:hidden">
      <div style="font-weight:600;font-size:16px;padding:18px 18px 12px;border-bottom:1px solid #E7E5E1">สัญญาเช่าชุด</div>
      <div class="cg-body" tabindex="0" style="padding:16px 18px;overflow-y:auto;white-space:pre-wrap;font-size:13px;line-height:1.7;color:#333"></div>
      <div style="padding:14px 18px;border-top:1px solid #E7E5E1;display:flex;flex-direction:column;gap:8px">
        <div class="cg-err" role="status" style="font-size:13px;color:#8A4B3B"></div>
        <button type="button" class="cg-yes" style="background:#1B1A17;color:#fff;border:0;min-height:48px;font:600 14px inherit;font-family:inherit;border-radius:4px">ยอมรับสัญญา</button>
        <button type="button" class="cg-no" style="background:none;border:0;min-height:44px;font:14px inherit;font-family:inherit;color:#6b6a66">ไว้ก่อน</button>
      </div></div>`;
    ov.querySelector('.cg-body').textContent = t.body + (window.LLData ? LLData.lessorText(t) : '');
    const end = (v) => { ov.remove(); document.body.style.overflow = ''; done(v); };
    const yes = ov.querySelector('.cg-yes');
    yes.onclick = async () => {
      yes.disabled = true;
      let r = null; try { r = await window.API.acceptTerms(customer, t.version); } catch (e) { /**/ }
      if (r && r.ok) { customer.terms_accepted_version = t.version; end(true); return; }
      yes.disabled = false; ov.querySelector('.cg-err').textContent = 'บันทึกไม่สำเร็จ ลองอีกครั้งนะคะ';
    };
    ov.querySelector('.cg-no').onclick = () => end(false);
    document.body.appendChild(ov); document.body.style.overflow = 'hidden'; yes.focus({ preventScroll: true });
  });
};
