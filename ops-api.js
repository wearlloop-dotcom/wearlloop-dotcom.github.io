// ===== หลังบ้านเดิมย้ายไป ERP แล้ว (18 ธ.ค. 69) =====
// เจ้าของ: ไม่มีหลังบ้าน LLOOP แยกแล้ว ทุกอย่างทำใน ERP
// false = ทุกหน้าที่โหลดไฟล์นี้ (หน้าหลังบ้าน 44 หน้า) ขึ้น "ย้ายไปทำใน ERP แล้วค่ะ" + ปุ่มไป ERP
//         และไม่ยิง RPC / Supabase / Edge Function ใด ๆ (กันเขียนข้อมูลจากหน้าเก่า)
// ย้อนกลับ: ตั้งเป็น true บรรทัดเดียว = หน้าเดิมทำงานเหมือนเดิมทุกอย่าง
window.LLOOP_OLD_TEAM_PAGES = false;
window.LLOOP_ERP_URL = 'https://yiaoya-erp.vercel.app/lloop';
(function () {
  if (window.LLOOP_OLD_TEAM_PAGES === true) return;
  try {
    window.LLOOP_TEAM_RETIRED = true;
    var ERP = String(window.LLOOP_ERP_URL || '').replace(/\/$/, '');
    // หน้าเดิม → หน้าเดียวกันใน ERP (ไม่มีคู่ = หน้าแรก LLOOP ใน ERP) · ไม่ส่งพารามิเตอร์ใด ๆ ออกไป
    var MAP = { accounting: 'accounting', analytics: 'analytics', branches: 'branches', charity: 'charity',
      contracts: 'contracts', disputes: 'disputes', feedback: 'feedback', forecast: 'forecast', garment: 'garment',
      intake: 'intake', labels: 'labels', 'laundry-shops': 'laundry-shops', laundry: 'laundry', live: 'live',
      market: 'market', nfc: 'nfc', purchasing: 'purchasing', putaway: 'putaway', repair: 'repair', requests: 'requests',
      settings: 'settings', shipout: 'shipout', slips: 'slips', today: 'today', ugc: 'ugc', 'sop-admin': 'sop',
      stock: 'stock-manage', 'ops-looks': 'looks', flow: 'customer-flow' };
    var page = (location.pathname.split('/').pop() || '').replace(/\.html?$/, '');
    var href = ERP + (MAP[page] ? '/' + MAP[page] : '');

    // 1) ตัดทางเขียน: ไม่ยิงอะไรไป Supabase (rest · rpc · functions · storage) จากหน้าเก่า
    var SB = '';
    try { SB = new URL((window.CONFIG && window.CONFIG.SUPABASE_URL) || 'https://rprwilsbjptdnvsibjgi.supabase.co').host; } catch (_) {}
    var blocked = function (u) {
      try { var s = String((u && u.url) || u || ''); var h = new URL(s, location.href).host; return h === SB || /\.supabase\.co$/.test(h) || /\/functions\/v1\//.test(s); } catch (_) { return false; }
    };
    var gone = function () { return new Response(JSON.stringify({ error: 'moved_to_erp' }), { status: 410, headers: { 'Content-Type': 'application/json' } }); };
    if (window.fetch) {
      var _fetch = window.fetch.bind(window);
      window.fetch = function (u, o) { return blocked(u) ? Promise.resolve(gone()) : _fetch(u, o); };
    }
    if (window.XMLHttpRequest) {
      var _open = XMLHttpRequest.prototype.open, _send = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (m, u) { this.__lloopGone = blocked(u); return _open.apply(this, arguments); };
      XMLHttpRequest.prototype.send = function () { if (this.__lloopGone) { try { this.abort(); } catch (_) {} return; } return _send.apply(this, arguments); };
    }
    // ไม่พาไปหน้า login ของ LINE และไม่เด้งกล่องถาม/แจ้งเตือนจากหน้าเก่า
    try { if (window.liff) { window.liff.login = function () {}; } } catch (_) {}
    window.alert = function () {};
    window.confirm = function () { return false; };
    window.prompt = function () { return null; };

    // 2) ข้อความ + ปุ่มไป ERP (ซ่อนหน้าเดิมทั้งหมด)
    document.documentElement.classList.add('lloop-moved');
    var css = 'html.lloop-moved body>:not(#lloopMoved){display:none!important}'
      + 'html.lloop-moved body{margin:0;background:#F5F4F2}'
      + '#lloopMoved{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;font-family:Prompt,"Noto Sans Thai",system-ui,sans-serif;color:#1A1A1A}'
      + '#lloopMoved .lm{width:100%;max-width:360px;background:#fff;border:1px solid #E0DED9;border-radius:16px;padding:32px 24px;text-align:center}'
      + '#lloopMoved .lm-b{font-weight:700;letter-spacing:.18em;font-size:13px;color:#86857F;margin-bottom:18px}'
      + '#lloopMoved h1{font-size:22px;font-weight:600;margin:0 0 24px;line-height:1.4}'
      + '#lloopMoved a{display:block;background:#1A1A1A;color:#fff;text-decoration:none;border-radius:12px;padding:14px 16px;font-weight:600;font-size:16px}';
    var st = document.createElement('style'); st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
    var box = document.createElement('div');
    box.id = 'lloopMoved'; box.setAttribute('role', 'main');
    box.innerHTML = '<div class="lm"><div class="lm-b">LLOOP</div><h1>ย้ายไปทำใน ERP แล้วค่ะ</h1><a href="' + href.replace(/"/g, '') + '" rel="noopener">ไปที่ ERP</a></div>';
    var put = function () { if (document.body && box.parentNode !== document.body) document.body.appendChild(box); };
    var start = function () {
      put();
      document.title = 'ย้ายไปทำใน ERP แล้วค่ะ';
      try { new MutationObserver(put).observe(document.body, { childList: true }); } catch (_) {}
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  } catch (_) { /* พังตรงนี้ = หน้าเดิมทำงานต่อ */ }
})();

// ===== ops-api — เรียก RPC แอดมินผ่าน gateway ops-rpc (แทน publishable ตรง) =====
// ออกแบบเป็น "drop-in" ของ supabase rpc: คืน { data, error } เหมือนกัน
// วิธี convert หน้า ops (เกือบ find-replace):
//   1) โหลด: <script src="https://static.line-scdn.net/liff/edge/2/sdk.js"></script>
//            <script src="../liff/config.js"></script><script src="ops-api.js"></script>
//   2) หลังสร้าง sb ใส่:  sb.rpc = window.opsRpc;   // คำสั่ง sb.rpc(...) เดิมจะวิ่งผ่าน gateway เอง
//   3) เรียก await window.opsLogin() ตอนเปิดหน้า (ให้ staff login ก่อน)
(function () {
  const CONF = window.CONFIG || {};
  const FUNCTIONS = (CONF.SUPABASE_URL || 'https://rprwilsbjptdnvsibjgi.supabase.co') + '/functions/v1';
  // LIFF เฉพาะ ops (endpoint = root → login กลับมาหน้า ops ไม่เด้งไปหน้าลูกค้า)
  const LIFF_ID = CONF.OPS_LIFF_ID || '2010486714-lDr0nzy0';
  let _ready = false, _initP = null;

  async function opsLogin() {
    if (window.LLOOP_TEAM_RETIRED) return false;   // ย้ายไป ERP แล้ว ไม่พาไป login
    if (_ready) return true;
    if (!window.liff || !LIFF_ID) throw new Error('ยังไม่ได้ตั้งค่า LINE Login (LIFF_ID)');
    // withLoginOnExternalBrowser: ให้ login ทำงานบนเบราว์เซอร์นอกแอป LINE (ไม่งั้น isLoggedIn=false หลัง redirect → วน)
    if (!_initP) _initP = liff.init({ liffId: LIFF_ID, withLoginOnExternalBrowser: true });
    await _initP;
    if (liff.isLoggedIn()) { _ready = true; sessionStorage.removeItem('opsLoginTried'); return true; }
    // ยังไม่ login → redirect "ครั้งเดียว" (กัน loop: ถ้ากลับมาแล้วยังไม่ login = หยุด)
    if (sessionStorage.getItem('opsLoginTried')) return false;
    sessionStorage.setItem('opsLoginTried', '1');
    liff.login({ redirectUri: window.location.href });
    return false;
  }

  // drop-in แทน sb.rpc(fn,args) → คืน { data, error }
  async function opsRpc(fn, args) {
    if (window.LLOOP_TEAM_RETIRED) return { data: null, error: { message: 'moved_to_erp' } };   // ย้ายไป ERP แล้ว
    try {
      if (!(await opsLogin())) return { data: null, error: { message: 'redirecting_to_login' } };
      const idToken = liff.getIDToken();
      if (!idToken) return { data: null, error: { message: 'ไม่พบ LINE idToken' } };
      const r = await fetch(FUNCTIONS + '/ops-rpc', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_token: idToken, fn, args: args || {} }),
      });
      const out = await r.json().catch(() => ({}));
      if (!r.ok || out.error) {
        // idToken ของ LINE หมดอายุ (~1 ชม.) → พาไป login ใหม่อัตโนมัติครั้งเดียวแล้วเด้งกลับหน้าเดิม
        // (กันลูป: ถ้ากลับมาแล้วยัง unauthorized อยู่ = ปัญหาอื่น ให้โชว์ข้อความแทน)
        if (out.error === 'unauthorized' && !sessionStorage.getItem('opsReauth')) {
          sessionStorage.setItem('opsReauth', '1');
          try { liff.logout(); } catch (_) {}
          liff.login({ redirectUri: window.location.href });
          return { data: null, error: { message: 'กำลังพาเข้าสู่ระบบใหม่…' } };
        }
        const map = { unauthorized: 'เซสชันหมดอายุ เข้าสู่ระบบใหม่', no_access: 'ไม่มีสิทธิ์ใช้งานหลังบ้าน',
          owner_only: 'คำสั่งนี้สำหรับเจ้าของเท่านั้น', fn_not_allowed: 'คำสั่งนี้ไม่อนุญาต' };
        return { data: null, error: { message: map[out.error] || out.message || ('ops-rpc ' + r.status) } };
      }
      sessionStorage.removeItem('opsReauth');
      return { data: out.data, error: null };
    } catch (e) {
      return { data: null, error: { message: (e && e.message) || 'ops-rpc failed' } };
    }
  }

  window.opsLogin = opsLogin;
  window.opsRpc = opsRpc;
})();
