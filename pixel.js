// ===== Meta Pixel scaffold =====
// เว้น CONFIG.META_PIXEL_ID ว่าง = ปิดสนิท (ไม่โหลดอะไร) · ใส่ Pixel ID เมื่อไหร่ = เริ่มเก็บ event อัตโนมัติ
// 21 ธ.ค. 69: โหลดเฉพาะเมื่อลูกค้าตอบ "ใช้ได้" ที่แถบคุกกี้ (my-data.js) · CONFIG.ADS_ASK = false = โหลดทันทีแบบเดิม
// ใช้ติดตาม: เปิดดูชุด (ViewContent) · กดจอง (InitiateCheckout) → ทำ remarketing + ให้แอด optimize
(function () {
  var PID = (window.CONFIG && window.CONFIG.META_PIXEL_ID) || '';
  // ค่าเริ่มต้น: ตัวยิง event เป็น no-op (กัน app.js เรียกแล้ว error เมื่อยังไม่ใส่ pixel)
  window.fbTrack = function () {};
  if (!PID) return;
  var loaded = false;
  window.loadPixel = function () {
  if (loaded) { try { window.fbq('consent', 'grant'); } catch (e) {} window.fbTrack = send; return; }
  loaded = true;

  // Meta Pixel base code (มาตรฐาน) — โหลด fbevents แล้ว init
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v;
    s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

  window.fbq('init', PID);
  window.fbq('track', 'PageView');

  // ตัวยิง event จริง (แทน no-op)
  window.fbTrack = send;
  };
  function send(event, params) {
    try { window.fbq('track', event, params || {}); } catch (e) {}
  }
  var ok = null; try { ok = localStorage.getItem('lloop_ads'); } catch (e) {}
  if ((window.CONFIG || {}).ADS_ASK === false || ok === '1') window.loadPixel();
})();
