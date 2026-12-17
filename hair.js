// ทรงผมและเครื่องประดับที่เข้ากับชุด · แนะนำหลังคอนเฟิร์มออเดอร์แล้วเท่านั้น (เจ้าของเคาะ 17 ธ.ค. 69)
//   เครื่องประดับดูจากคอเสื้อ ความทางการ และทรงหน้าถ้าลูกค้าเลือกไว้ (จำในเครื่องลูกค้า ไม่ส่งเข้าระบบ)
//   โผล่ 2 ที่: การ์ดออเดอร์ที่จ่ายแล้ว · ใบที่ 2 ของข้อความไลน์ยืนยันการจอง (?go=hair&c=รหัสชุด)
//   แก้ตารางในไฟล์นี้แล้วรัน node tools/hair-cards.cjs ด้วย การ์ดในไลน์จะได้ตรงกัน
//   แยกผมยาวกับผมสั้น ทุกทรงทำจากผมที่มีอยู่ ไม่ต้องตัด · รูปเป็นภาพวาดใน media/hair/
//   ปิดทั้งหมด: ใส่ HAIR:false ใน config.js · ไฟล์นี้พัง หน้าออเดอร์ต้องยังใช้ได้ (app.js เรียกแบบมีตาข่าย)
(function () {
  // คอเสื้อ: ชื่อไทย · อังกฤษ · ตระกูลทรงผมเรียงจากเข้าที่สุด
  const NECK = {
    strapless:   ['เกาะอก', 'Strapless', 'hollywood softbun highpony lowbun waves halfup braid twist highbun bob lowpony crown'],
    sweetheart:  ['คอหัวใจ', 'Sweetheart neck', 'hollywood waves highpony twist highbun softbun bob halfup lowbun braid crown lowpony'],
    v:           ['คอวี', 'V neck', 'halfup softbun hollywood highbun braid lowbun waves twist bob highpony lowpony crown'],
    halter:      ['คล้องคอ', 'Halter neck', 'highpony highbun twist crown bob lowbun softbun braid lowpony halfup hollywood waves'],
    high_halter: ['คอสูงคล้องคอ', 'High halter neck', 'highpony highbun lowbun twist crown lowpony bob softbun braid halfup hollywood waves'],
    high:        ['คอสูง', 'High neck', 'lowbun highbun highpony lowpony twist crown softbun bob hollywood halfup braid waves'],
    square:      ['คอเหลี่ยม', 'Square neck', 'softbun halfup highbun waves braid twist highpony lowbun bob crown hollywood lowpony'],
    off:         ['ปาดไหล่', 'Off shoulder', 'hollywood softbun halfup waves braid highpony twist lowbun crown bob highbun lowpony'],
    drop:        ['เปิดไหล่', 'Open shoulder', 'hollywood softbun halfup waves braid highpony twist lowbun crown bob highbun lowpony'],
    round:       ['คอกลม', 'Round neck', 'waves softbun halfup highpony lowbun bob braid hollywood highbun twist crown lowpony'],
    scoop:       ['คอยู', 'Scoop neck', 'halfup lowbun bob hollywood softbun waves highpony twist braid highbun crown lowpony'],
    cowl:        ['คอถ่วง', 'Cowl neck', 'softbun halfup lowbun hollywood twist lowpony highpony waves highbun braid bob crown'],
    boat:        ['คอปาด', 'Boat neck', 'lowbun highbun highpony twist bob softbun crown lowpony halfup braid hollywood waves'],
    one:         ['ไหล่เดี่ยว', 'One shoulder', 'braid hollywood lowbun softbun highpony twist highbun bob lowpony halfup crown waves'],
    any:         ['', '', 'softbun halfup lowbun hollywood waves highpony braid twist lowpony highbun crown bob'],
  };
  const FORMAL = { 1: ['สบาย ๆ', 'Casual'], 2: ['กึ่งทางการ', 'Semi formal'], 3: ['กึ่งทางการ', 'Semi formal'], 4: ['ทางการ', 'Formal'] };
  // ชุดที่มีในร้าน: คอเสื้อ · ความทางการ 1 ถึง 4 · สิ่งที่มีผลกับผม (ดูจากรูปจริงทีละชุด)
  // ชุดใหม่: ใส่ source_meta.neck = {type, formal, back, scarf, bow} ได้ ไม่มีก็เดาจากชื่อชุด
  const DRESS = {
    'LL-001': ['strapless', 4, 'scarf'], 'LL-002': ['round', 3], 'LL-003': ['sweetheart', 3], 'LL-004': ['high', 3],
    'LL-005': ['halter', 3], 'LL-006': ['off', 3], 'LL-007': ['scoop', 3], 'LL-008': ['v', 3, 'back'],
    'LL-009': ['high_halter', 3, 'back'], 'LL-010': ['square', 1], 'LL-011': ['cowl', 4, 'back'], 'LL-012': ['halter', 3],
    'LL-013': ['cowl', 2, 'back'], 'LL-014': ['scoop', 3], 'LL-015': ['square', 1], 'LL-016': ['strapless', 2, 'bow'],
    'LL-017': ['sweetheart', 3], 'LL-018': ['drop', 3], 'LL-019': ['sweetheart', 1], 'LL-020': ['square', 1],
    'LL-021': ['high_halter', 3], 'LL-022': ['drop', 4, 'scarf'], 'LL-023': ['square', 1],
  };
  const WORDS = [
    ['one', /one.?shoulder|ไหล่เดี่ยว/i], ['off', /off.?(the.?)?shoulder|bardot|ปาดไหล่/i], ['drop', /cold.?shoulder|open.?shoulder|เปิดไหล่/i],
    ['strapless', /strapless|bandeau|เกาะอก/i], ['halter', /halter|คล้องคอ/i], ['high', /high.?neck|mock.?neck|turtle|คอสูง|คอเต่า/i],
    ['cowl', /cowl|drape.?neck|คอถ่วง/i], ['sweetheart', /sweetheart|bustier|corset|คอหัวใจ/i], ['square', /square|คอเหลี่ยม/i],
    ['v', /v.?neck|plunge|คอวี/i], ['boat', /boat|bateau|คอปาด/i], ['scoop', /scoop|u.?neck|คอยู/i], ['round', /round.?neck|crew|คอกลม/i],
  ];

  // ทรงผม: ไฟล์รูป · ไทย · อังกฤษ · ใช้ (E ไปงาน T ไปเที่ยว) · ตระกูล · ทางการต่ำสุด สูงสุด · 1 = นิยมในเกาหลี
  const LONG = [
    ['lowbun', 'มวยต่ำเรียบ', 'Sleek low bun', 'E', 'lowbun', 3, 4],
    ['softbun', 'มวยต่ำปล่อยปอย', 'Soft low bun', 'ET', 'softbun', 2, 4],
    ['twist', 'เฟรนช์ทวิสต์', 'French twist', 'E', 'twist', 3, 4],
    ['highbun', 'มวยสูง', 'High bun', 'ET', 'highbun', 2, 3],
    ['highpony', 'หางม้าสูง', 'High ponytail', 'ET', 'highpony', 1, 3],
    ['lowpony', 'หางม้าต่ำ', 'Low ponytail', 'ET', 'lowpony', 2, 4],
    ['halfup', 'มัดครึ่งหัว', 'Half up', 'ET', 'halfup', 1, 3],
    ['hollywood', 'ลอนใหญ่ปัดข้าง', 'Side swept waves', 'E', 'hollywood', 3, 4],
    ['waves', 'ลอนธรรมชาติ', 'Loose waves', 'T', 'waves', 1, 2],
    ['braid', 'เปียข้าง', 'Side braid', 'T', 'braid', 1, 2],
    ['crown', 'เปียคาดผม', 'Braided crown', 'ET', 'crown', 1, 3],
    ['krwaves', 'ลอนเกาหลี', 'Korean waves', 'ET', 'hollywood', 2, 4, 1],
    ['bowhalf', 'ครึ่งหัวผูกโบว์', 'Half up with a bow', 'E', 'halfup', 2, 3, 1],
    ['twisthalf', 'บิดข้างครึ่งหัว', 'Twisted half up', 'ET', 'halfup', 2, 3, 1],
    ['braidhalf', 'เปียเล็กข้างเดียว', 'One side braid', 'ET', 'halfup', 2, 3, 1],
    ['bunhalf', 'จุกครึ่งหัว', 'Half up bun', 'T', 'halfup', 1, 2, 1],
    ['clawclip', 'หนีบกิ๊บหลวม ๆ', 'Claw clip', 'T', 'twist', 1, 2, 1],
    ['bowbun', 'มวยต่ำผูกโบว์', 'Low bun with a bow', 'E', 'softbun', 2, 3, 1],
    ['scrunchie', 'หางม้ายางซาติน', 'Satin scrunchie', 'T', 'lowpony', 1, 2, 1],
    ['hairband', 'ที่คาดผม', 'Headband', 'T', 'waves', 1, 2, 1],
    ['twinbraid', 'เปียคู่', 'Twin braids', 'T', 'braid', 1, 1, 1],
    ['braidpony', 'หางม้าถักเปีย', 'Braided ponytail', 'T', 'highpony', 1, 2, 1],
    ['scarf', 'ผ้าคาดผม', 'Silk scarf', 'T', 'waves', 1, 2, 1],
    ['straight', 'ผมตรงแสกกลาง', 'Sleek straight', 'ET', 'waves', 1, 4, 1],
    ['ccurl', 'ปลายงุ้มเกาหลี', 'C curl blowout', 'ET', 'hollywood', 2, 4, 1],
    ['messybun', 'มวยยุ่งหลวม ๆ', 'Messy bun', 'T', 'highbun', 1, 2],
    ['bubble', 'หางม้าบับเบิล', 'Bubble ponytail', 'T', 'highpony', 1, 2],
    ['halfclaw', 'ครึ่งหัวหนีบกิ๊บ', 'Half up claw clip', 'T', 'halfup', 1, 2, 1],
    ['fishtail', 'เปียก้างปลา', 'Fishtail braid', 'T', 'braid', 1, 2],
    ['sidepony', 'รวบต่ำพาดไหล่', 'Low side ponytail', 'ET', 'lowpony', 2, 4],
  ];
  const SHORT = [
    ['s-sleek', 'แสกข้างทัดหู', 'Tucked side part', 'E', 'bob', 3, 4],
    ['s-round', 'บ๊อบปลายงุ้ม', 'Rounded bob', 'ET', 'bob', 2, 3, 1],
    ['s-wave', 'ลอนอ่อน', 'Soft waves', 'ET', 'waves', 1, 3],
    ['s-flip', 'ปลายกระดก', 'Flipped ends', 'T', 'waves', 1, 2],
    ['s-bowhalf', 'ครึ่งหัวผูกโบว์', 'Half up with a bow', 'E', 'halfup', 2, 3, 1],
    ['s-bunhalf', 'จุกครึ่งหัว', 'Half up bun', 'T', 'halfup', 1, 2, 1],
    ['s-pin', 'ติดกิ๊บข้าง', 'Side pins', 'ET', 'bob', 1, 4, 1],
    ['s-hairband', 'ที่คาดผม', 'Headband', 'ET', 'waves', 1, 2, 1],
    ['s-minibun', 'มวยต่ำเล็ก', 'Mini low bun', 'E', 'lowbun', 2, 4],
    ['s-slick', 'หวีเรียบไปหลัง', 'Slicked back', 'E', 'highpony', 3, 4],
    ['s-braid', 'เปียเล็กข้างขมับ', 'Hairline braid', 'ET', 'crown', 1, 3],
    ['s-bowpony', 'รวบต่ำผูกโบว์', 'Low ponytail with a bow', 'ET', 'lowpony', 1, 3],
    ['s-scarf', 'ผ้าคาดผม', 'Silk scarf', 'T', 'waves', 1, 2, 1],
    ['s-straight', 'บ๊อบตรงแสกกลาง', 'Sleek centre bob', 'ET', 'bob', 1, 4, 1],
    ['s-claw', 'ครึ่งหัวหนีบกิ๊บ', 'Half up claw clip', 'T', 'halfup', 1, 2, 1],
    ['s-twist', 'บิดข้างสองฝั่ง', 'Twisted sides', 'ET', 'crown', 1, 3],
    ['s-pigtail', 'แกละเล็กสองข้าง', 'Mini pigtails', 'T', 'braid', 1, 1, 1],
    ['s-halfpony', 'หางม้าครึ่งหัว', 'Half up ponytail', 'T', 'highpony', 1, 2],
  ];
  // แกนม้วน (มม.) เฉพาะทรงที่ต้องม้วน
  const CURL = { hollywood: '32', ccurl: ['36 ถึง 38', '36 to 38'], sidepony: '32', krwaves: ['36 ถึง 38', '36 to 38'], waves: '32', bowhalf: '32', twisthalf: '32', braidhalf: ['36 ถึง 38', '36 to 38'], bunhalf: '32', scarf: '32', 's-wave': '26', 's-round': '32', 's-flip': '32' };
  const style = ([key, th, en, use, fam, lo, hi, kr]) => ({ key, th, en, use, fam, lo, hi, kr: !!kr });
  const STYLES = { long: LONG.map(style), short: SHORT.map(style) };
  const DOWN = { waves: 4, halfup: 3, hollywood: 3 };   // ผมปล่อยยาวบังแผ่นหลัง

  // ลักษณะชุด: ข้อมูลชุด → ตารางด้านบน → เดาจากชื่อ → ไม่รู้ก็ใช้ลำดับกลาง
  // สีของชุดใหม่: ชื่อสีที่ทีมใส่ → ชื่อชุด → กลุ่มสี (ชุดที่อยู่ใน KIT ใช้ค่าที่คนดูจากรูปจริงแล้ว)
  const FAMILY = { pink: 'pink', red: 'red', orange: 'orange', yellow: 'yellow', green: 'green', blue: 'blue', purple: 'purple', brown: 'brown', cream: 'cream', white: 'white', black: 'black' };
  const colourOf = (g, list) => {
    if (!g) return 'any';
    for (const t of [((g.sourceMeta || {}).color || '') + ' ' + ((g.colors || [])[0] || [''])[0], g.name, FAMILY[String(g.colorFamily || '').toLowerCase()]]) { const x = t && list.find(y => y[1].test(t)); if (x) return x[0]; }
    return 'any';
  };
  function look(code, g) {
    const id = String(code || '').toUpperCase(), d = base(code, g), k = KIT[id], tone = k ? k[0] : colourOf(g, TINT), hue = HUE[id] || (k ? k[0] : colourOf(g, TINT_HUE));
    const cm = +(g && g.length) || 0;
    return { ...d, code: String(code || ''), tone, len: k ? k[1] : !cm ? '' : cm <= 95 ? 'S' : cm <= 122 ? 'D' : 'M', belt: k && k[2], pick: k && k[3], trip: canTrip(code, g, d, k), hue: hue === 'any' ? tone : hue, bra: BRA_FIX[id] };
  }
  // ===== ชุดนี้ใส่ไปเที่ยวได้ไหม =====
  //   ได้เมื่อผ่านครบ 3 ข้อ: ผ้าไม่มันเงา ไม่บาง ไม่ปัก (shine) · เดินสบาย ชายไม่ลาก ระบายไม่ซ้อน (drag) · ไม่ใช่ชุดราตรีระดับ 4
  //   ชุดใหม่: ติดโอกาสใส่ คาเฟ่ หรือ ทริป = ได้เลย · ไม่ติด = ดูผ้า ชื่อ และความยาว · ไม่ผ่าน = ขึ้นเฉพาะลุคไปงาน
  const WEAR = { 'LL-001': 'drag', 'LL-003': 'drag', 'LL-004': 'shine', 'LL-006': 'shine', 'LL-008': 'shine', 'LL-011': 'shine', 'LL-012': 'shine', 'LL-017': 'shine', 'LL-018': 'drag', 'LL-021': 'drag', 'LL-022': 'drag' };
  const SHINE = /satin|silk|sequin|bead|crystal|tulle|sheer|organza|velvet|ซาติน|ไหม|เลื่อม|ปัก|มุ้ง|โปร่ง|กำมะหยี่/i, DRAG = /scarf|gown|train|ruffle|mermaid|ผ้าพันคอ|ราตรี|ระบาย|หางยาว|หางปลา/i;
  const LONG_CM = 130;   // ยาวตั้งแต่ 130 ซม. = ชายยาวถึงพื้น เดินเที่ยวไม่สะดวก
  function canTrip(code, g, d, k) {
    const m = (g && g.sourceMeta) || {}, id = String(code || '').toUpperCase(), tags = (g && g.occasion_tags) || [];
    if (typeof m.trip === 'boolean') return m.trip;
    if (d.formal >= 4 || d.scarf) return false;
    if (k) return !WEAR[id];
    if (!g || !g.name) return true;
    if (tags.some(t => /cafe|trip/.test(t))) return true;
    const words = [g.name, g.fabric, m.fabric, ...(g.tags || [])].filter(Boolean).join(' ');
    return !(+g.length >= LONG_CM) && !g.sheer && !SHINE.test(words) && !DRAG.test(words);
  }
  const usesOf = dress => (dress.trip ? ['E', 'T'] : ['E']);
  function base(code, g) {
    const m = g && g.sourceMeta && g.sourceMeta.neck, d = DRESS[String(code || '').toUpperCase()], tags = (g && g.occasion_tags) || [];
    if (m && NECK[m.type]) return { type: m.type, formal: +m.formal || 2, back: !!m.back, scarf: !!m.scarf, bow: !!m.bow };
    if (d) return { type: d[0], formal: d[1], back: d[2] === 'back', scarf: d[2] === 'scarf', bow: d[2] === 'bow' };
    const hit = WORDS.find(w => w[1].test((g && g.name) || ''));
    return { type: hit ? hit[0] : 'any', formal: tags.some(t => /wedding_guest|dinner|party/.test(t)) ? 3 : tags.some(t => /cafe|trip/.test(t)) ? 1 : 2 };
  }
  // เรียงทรงจากเข้าที่สุด: คอเสื้อก่อน แล้วความทางการ · ทรงคล้ายกันไม่มากองรวมกัน
  // ผมประบ่า: ตัดทรงที่ต้องใช้ความยาวออก
  const MID_NO = ['braid', 'twinbraid', 'braidpony', 'crown', 'highbun', 'bubble', 'fishtail', 'sidepony'];
  function rank(dress, len, use) {
    const order = NECK[dress.type][2].split(' '), f = use === 'T' ? Math.min(dress.formal, 2) : Math.max(dress.formal, 2), used = {};
    const left = STYLES[len === 'short' ? 'short' : 'long'].filter(s => s.use.includes(use) && !(len === 'mid' && MID_NO.includes(s.key))).map(s => {
      let v = order.indexOf(s.fam) + 2.2 * Math.max(0, s.lo - f, f - s.hi) - (s.kr ? .6 : 0);
      if (len !== 'short' && dress.back) v += DOWN[s.fam] || 0;
      if (len !== 'short' && dress.scarf) v += DOWN[s.fam] ? 6 : 0;
      if (dress.scarf && /scarf/.test(s.key)) v += 8;                  // ชุดมีผ้าพันคอหรือโบว์อยู่แล้ว ไม่เติมซ้ำที่ผม
      if ((dress.bow || dress.scarf) && /bow/.test(s.key)) v += 3;
      return { s, v };
    });
    const out = [];
    while (left.length) {
      left.sort((a, b) => (a.v + 2.5 * (used[a.s.fam] || 0)) - (b.v + 2.5 * (used[b.s.fam] || 0)));
      const s = left.shift().s; used[s.fam] = (used[s.fam] || 0) + 1; out.push(s);
    }
    return out;
  }
  // ===== เครื่องประดับ กระเป๋า รองเท้า · ขึ้นเฉพาะชิ้นที่ควรใส่กับชุดนั้นจริง ๆ =====
  // โทนชุด (ดูจากรูปจริง): โลหะ g ทอง s เงิน · ลำดับกระเป๋า รองเท้า กรอบแว่นที่เข้ากับสีชุด
  const TONE = {
    pink:  ['g', 'halfmoon envelope bows frame pearl flapcream blush baguette hobo ivory goldbox camera shoulder brown straw basket', 'nudesandal rosesandal blushsling goldsandal nudepump kitten blushflat ribbonflat wedge goldflat ivorymary tanflat sneaker', 'cream tort metal square slim'],
    lilac: ['s', 'silver lilac knot envelope bows pearl flapcream ivory baguette blush straw camera basket', 'silversandal lilacsling whitesandal blushsling nudepump kitten silverflat ribbonflat wedge ivorymary blushflat goldflat sneaker', 'cream metal black tort square slim'],
    blue:  ['s', 'silver blue knot envelope pearl flapcream ivory baguette straw camera basket', 'silversandal bluesling whitesandal nudepump kitten silverflat wedge ribbonflat ivorymary sneaker', 'cream metal black tort square slim'],
    warm:  ['g', 'goldbox halfmoon saddle frame envelope minitote ivory brown camera baguette straw basket shoulder', 'goldsandal nudesandal tanblock nudepump rosesandal wedge tanflat ribbonflat goldflat sneaker', 'tort metal cream square pilot'],
    red:   ['g', 'goldbox halfmoon flapblack saddle ivory blackclutch bucketblack longblack brown straw basket', 'goldsandal coralpump nudesandal burgundypump tanblock tanflat wedge blackmary goldflat', 'tort black metal slim pilot'],
    white: ['g', 'pearl envelope minitote halfmoon goldbox saddle frame ivory baguette camera bowling brown straw basket shoulder', 'goldsandal whitesandal tanblock kitten nudesandal nudepump tanflat ribbonflat longboots wedge goldflat sneaker boots', 'tort metal cream square pilot'],
    hot:   ['s', 'silver knot flapblack envelope bucketblack ivory blackclutch baguette longblack straw basket', 'silversandal whitesandal blacksandal kitten sneaker silverflat goldflat ivorymary longboots wedge', 'black metal cream slim'],
    dark:  ['g', 'blackclutch flapblack goldbox bowling frame saddle blackhandle longblack blackshoulder brown', 'blacksandal burgundypump goldsandal blacksling blackflat tanflat blackmary loafer goldflat', 'tort black metal pilot slim'],
    black: ['s', 'flapblack silver bucketblack blackhandle knot blackclutch longblack pearl blackshoulder', 'blacksling blacksandal silversandal burgundypump blackflat sneaker blackmary longboots loafer silverflat', 'black metal cream tort slim pilot'],
    any:   ['g', 'ivory envelope halfmoon flapcream minitote goldbox saddle camera bowling pearl baguette brown straw shoulder basket', 'nudesandal goldsandal nudepump kitten tanblock tanflat wedge ribbonflat sneaker', 'tort black metal square pilot'],
  };
  // กิ๊บและเข็มขัดตามโทน (เข็มขัดขึ้นเฉพาะชุดที่คาดแล้วสวย หรือเอวชุดกว้างกว่าตัว)
  const CLIP = { pink: 'pearl ivorybow pearlband pins flower band shellclaw scrunchie', lilac: 'star cbow crystal pins pearl ivorybow band shellclaw scrunchie', blue: 'crystal star cbow pins pearl bars band shellclaw scrunchie', warm: 'flower claw bars tortclaw band scrunchie', red: 'crystal cbow bars claw velvet bow tortclaw', white: 'pearl pins flower pearlband velvet bow shellclaw band tortclaw', hot: 'bars star pearl band shellclaw', dark: 'crystal star cbow pins bars velvet bow tortclaw', black: 'velvet bow pearl cbow pearlband pins bars tortclaw shellclaw', any: 'pearl bars claw band shellclaw scrunchie' };
  const BELT = { pink: 'gold', lilac: 'chain', blue: 'chain', warm: 'tan', red: 'gold', white: 'tan', hot: 'chain', dark: 'gold', black: 'black', any: 'chain' };
  // ชุด: โทน · ความยาว (M ยาว D กลาง S สั้น) · เข็มขัดถ้าทรงเอวใส่แล้วสวย · ชิ้นที่เลือกเจาะจง
  const KIT = {
    'LL-001': ['lilac', 'M'], 'LL-002': ['pink', 'D'], 'LL-003': ['lilac', 'M'], 'LL-004': ['blue', 'M'], 'LL-005': ['warm', 'M'],
    'LL-006': ['pink', 'D'], 'LL-007': ['red', 'M'], 'LL-008': ['white', 'S'], 'LL-009': ['hot', 'S'], 'LL-010': ['white', 'S'],
    'LL-011': ['dark', 'M'], 'LL-012': ['pink', 'D', 'chain'], 'LL-013': ['lilac', 'D'], 'LL-014': ['black', 'S'], 'LL-015': ['pink', 'S'],
    'LL-016': ['warm', 'M', 'tan'], 'LL-017': ['pink', 'S'], 'LL-018': ['blue', 'M'], 'LL-019': ['white', 'D'], 'LL-020': ['white', 'S'],
    'LL-021': ['pink', 'M'], 'LL-022': ['pink', 'M'], 'LL-023': ['white', 'D', 'tan', 'boots'],
  };
  // กระเป๋าใบแรกเข้ากับสีชุด: สี → [ไปงาน, ไปเที่ยว] · ใบถัดไปเป็นสีกลาง
  const HUE = { 'LL-005': 'peach', 'LL-016': 'green' };
  const TINT_HUE = [['peach', /peach|orange|coral|ส้ม|พีช/i], ['green', /green|sage|olive|mint|เขียว/i]];
  const MATCH = { pink: ['rose', 'blushbag'], lilac: ['lilac', 'lavhobo'], blue: ['blue', 'baguette'], peach: ['peach', 'coralbag'], green: ['whitepouch', 'sage'], warm: ['peach', 'sage'], red: ['coral', 'coralbag'], white: ['whitepouch', 'crochet'], hot: ['fuchsia', 'fuchsia'], dark: ['burgundy', 'brown'], black: ['blackclutch', 'longblack'], any: ['ivory', 'canvas'] };
  // ลุคชิคไปเที่ยว เลือกวัสดุเด่นอย่างเดียวต่อลุค: gold ทองชิ้นใหญ่ resin เรซิน natural ราฟเฟียกับเชือก bead ลูกปัดสี
  const MAT = { 'e-wavy': 'gold', 'n-coin': 'gold', 'e-resin': 'resin', 'w-resin': 'resin natural', 'w-bangles': 'gold', 'r-resin': 'resin', 'e-raffia': 'natural', 'n-cord': 'natural', 'l-woven': 'natural', 'e-bead': 'bead', 'n-bead': 'bead', 'w-beads': 'bead' };
  const MOOD = { pink: 'gold', lilac: 'resin', warm: 'resin', red: 'natural', white: 'natural', hot: 'gold', dark: 'resin', black: 'gold', any: 'natural' };
  const moodOf = dress => (dress.tone === 'white' && dress.len === 'S' ? 'bead' : MOOD[dress.tone] || 'natural');
  // ชิ้นที่ควรมี: ต่างหู กระเป๋า รองเท้า · อกเปิดกว้างไปงานควรมีสร้อยด้วย · นอกนั้นขึ้นแท็ก "ไม่จำเป็นต้องมี"
  const mustHave = (group, dress, use) => /^(ear|bag|shoe)$/.test(group) || (group === 'neck' && use === 'E' && !dress.scarf && /strapless|sweetheart/.test(dress.type));
  const TINT = [['black', /black|ดำ/i], ['hot', /fuchsia|magenta|raspberry|hot.?pink|บานเย็น/i], ['dark', /burgundy|brown|navy|maroon|น้ำตาล|กรม|เลือดหมู/i], ['white', /white|ivory|cream|milk|ขาว|ครีม/i], ['pink', /pink|blush|nude|rose|ชมพู|นู้ด/i], ['lilac', /lilac|lavender|purple|violet|ม่วง/i], ['blue', /blue|aqua|ฟ้า|น้ำเงิน/i], ['red', /\bred\b|แดง/i], ['warm', /orange|yellow|green|peach|ส้ม|เหลือง|เขียว/i]];
  // ไฟล์รูป · ไทย · อังกฤษ · หมวด · ใช้ · ทางการต่ำสุด สูงสุด · ลักษณะต่างหู · m = มีทั้งสีทองและสีเงิน (ไฟล์ -s) 1 ทั้งชิ้น 2 เฉพาะอะไหล่
  // ทั้งลุคใช้โลหะสีเดียวและแนวเดียว: c เพชร p มุก n เรียบ (เครื่องประดับที่ไม่อยู่ในรายการ = เรียบ) · ไม่มีเพชรกับมุกในลุคเดียวกัน
  const pairs = (v, keys) => keys.split(' ').map(k => [k, v]);
  const STONE = Object.fromEntries([...pairs('c', 'e-crystal e-chandelier e-chain e-rose e-leaf e-cdrop e-chuggie n-v n-tennis n-solo n-ydrop w-tennis w-crystals e-navette e-ribbon n-halo r-crystal r-eternity c-star c-crystal r-marquise r-flower w-line c-cbow'),
    ...pairs('p', 'e-pearl e-pearldrop e-duo e-star e-bow e-pearlhoop n-pearls n-station n-velvet n-double n-pearl1 w-pearls w-charm w-pearlcuff e-pearltouch r-pearlband r-pearl r-trio c-pearl b-pearl r-duo w-layer c-pins c-pearlband n-ypearl'), ...pairs('n', 'c-bars c-claw'), ...pairs('k', 'e-wavy e-resin e-raffia e-bead n-coin n-cord n-bead w-resin w-beads r-resin')]);
  const KR_TOP = ['w-tennis', 'e-pearl', 'e-minihoop'];   // ของเดิมที่ร้านเกาหลีขายดีอยู่แล้ว
  const SET = { c: ['เพชร', 'Crystal'], p: ['มุก', 'Pearl'], n: ['เรียบ', 'Plain'], k: ['ชิค', 'Chic'] };
  const SET_TONE = { pink: 'p', white: 'p', black: 'p', lilac: 'c', blue: 'c', red: 'c', dark: 'c', warm: 'n', hot: 'n', any: 'n' };
  const setsOf = (dress, use) => { if (use === 'T') return ['k', 'n']; const a = dress.formal >= 4 && !/pink|white/.test(dress.tone) ? 'c' : SET_TONE[dress.tone] || 'n'; return [a, ...['c', 'p', 'n'].filter(x => x !== a)]; };
  // ชิ้นที่มีสีโลหะเดียว ใช้ได้เฉพาะลุคที่โลหะตรงกัน
  const ONLY = Object.fromEntries([...pairs('g', 'l-tan b-goldbox b-brown b-shoulder s-nudesandal s-goldsandal s-rosesandal s-goldflat s-tanblock s-tanflat s-boots e-resin e-bead e-raffia n-cord'), ...pairs('s', 'b-silver b-blue b-lilac s-silversandal s-silverflat s-lilacsling s-bluesling')]);
  const ACC = [
    ['e-pearl', 'ต่างหูมุกเม็ดเดี่ยว', 'Pearl studs', 'ear', 'ET', 1, 4, 'small round'],
    ['e-crystal', 'ต่างหูคริสตัลเม็ดเล็ก', 'Crystal studs', 'ear', 'ET', 2, 4, 'small round', 1],
    ['e-minihoop', 'ต่างหูห่วงเล็ก', 'Small hoops', 'ear', 'ET', 1, 3, 'small round', 1],
    ['e-hoop', 'ต่างหูห่วงใหญ่เส้นบาง', 'Large thin hoops', 'ear', 'T', 1, 2, 'round bold', 1],
    ['e-teardrop', 'ต่างหูหยดน้ำสั้น', 'Short teardrops', 'ear', 'ET', 1, 3, 'drop wide', 1],
    ['e-pearldrop', 'ต่างหูมุกห้อย', 'Pearl drops', 'ear', 'E', 2, 4, 'drop round', 1],
    ['e-bar', 'ต่างหูแท่งยาวเส้นบาง', 'Slim long bar earrings', 'ear', 'ET', 2, 4, 'long angular', 1],
    ['e-chandelier', 'ต่างหูระย้าคริสตัล', 'Crystal chandeliers', 'ear', 'E', 3, 4, 'long wide bold', 1],
    ['e-geo', 'ต่างหูทรงเรขาคณิต', 'Geometric drops', 'ear', 'ET', 1, 3, 'drop angular', 1],
    ['e-flower', 'ต่างหูกลีบดอกไม้', 'Petal studs', 'ear', 'ET', 1, 3, 'soft bold', 1],
    ['e-chain', 'ต่างหูสายยาวคริสตัล', 'Long crystal chains', 'ear', 'E', 3, 4, 'long', 1],
    ['e-button', 'ต่างหูวงรีเรียบ', 'Smooth oval earrings', 'ear', 'ET', 2, 3, 'round bold', 1],
    ['e-duo', 'ต่างหูมุกสองขนาด', 'Double pearl studs', 'ear', 'E', 2, 4, 'round soft'],
    ['e-star', 'ต่างหูดาวห้อยมุก', 'Star and pearl drops', 'ear', 'ET', 1, 3, 'drop angular', 1],
    ['e-bow', 'ต่างหูโบว์ห้อยมุก', 'Bow and pearl drops', 'ear', 'E', 2, 3, 'drop soft', 1],
    ['e-rose', 'ต่างหูดอกกุหลาบ', 'Rose studs', 'ear', 'ET', 2, 4, 'soft round', 1],
    ['e-pearlhoop', 'ต่างหูห่วงประดับมุก', 'Pearl hoops', 'ear', 'ET', 1, 3, 'round wide', 1],
    ['e-leaf', 'ต่างหูช่อคริสตัล', 'Crystal leaf studs', 'ear', 'E', 2, 4, 'soft wide small', 1],
    ['e-cdrop', 'ต่างหูคริสตัลหยดน้ำ', 'Crystal teardrops', 'ear', 'E', 2, 4, 'drop wide', 1],
    ['e-chuggie', 'ต่างหูห่วงเล็กคริสตัล', 'Crystal huggies', 'ear', 'E', 1, 4, 'small round', 1],
    ['e-onetouch', 'ต่างหูห่วงหนาทรงมน', 'Chunky huggies', 'ear', 'ET', 1, 4, 'small round', 1, 1],
    ['e-jelly', 'ต่างหูทรงเยลลี่บีน', 'Jelly bean hoops', 'ear', 'ET', 1, 3, 'soft bold', 1, 1],
    ['e-pearltouch', 'ต่างหูห่วงเล็กห้อยมุก', 'Pearl charm huggies', 'ear', 'ET', 1, 4, 'drop small', 1, 1],
    ['e-navette', 'ต่างหูคริสตัลทรงรีแหลม', 'Navette crystal studs', 'ear', 'E', 1, 4, 'small angular', 1, 1],
    ['e-ribbon', 'ต่างหูโบว์คริสตัล', 'Crystal bow studs', 'ear', 'E', 1, 3, 'soft small', 1, 1],
    ['e-wavy', 'ต่างหูทรงคลื่น', 'Wavy sculptural drops', 'ear', 'T', 1, 2, 'bold drop soft', 1],
    ['e-resin', 'ต่างหูเรซินลายกระ', 'Tortoiseshell resin drops', 'ear', 'T', 1, 2, 'bold drop round'],
    ['e-raffia', 'ต่างหูราฟเฟียสาน', 'Woven raffia drops', 'ear', 'T', 1, 2, 'bold round wide'],
    ['e-bead', 'ต่างหูห่วงลูกปัดสี', 'Colour bead hoops', 'ear', 'T', 1, 2, 'round'],
    ['n-coin', 'สร้อยสองชั้นจี้เหรียญ', 'Layered coin chains', 'neck', 'T', 1, 2, '', 1],
    ['n-cord', 'สร้อยเชือกหนังจี้ทอง', 'Leather cord pendant', 'neck', 'T', 1, 2],
    ['n-bead', 'สร้อยลูกปัดสี', 'Colour bead necklace', 'neck', 'T', 1, 2],
    ['w-resin', 'กำไลเรซินหนา สีครีม', 'Chunky cream bangle', 'wrist', 'T', 1, 2],
    ['w-beads', 'สร้อยข้อมือลูกปัดสี', 'Colour bead stack', 'wrist', 'T', 1, 2],
    ['r-resin', 'แหวนเรซินทรงหนา', 'Chunky resin ring', 'ring', 'T', 1, 2],
    ['c-bandana', 'ผ้าพันผมสีครีม', 'Cream bandana', 'clip', 'T', 1, 2],
    ['l-woven', 'เข็มขัดราฟเฟียสาน', 'Woven raffia belt', 'belt', 'T', 1, 2],
    ['n-choker', 'สร้อยสั้นเส้นบาง', 'Short fine chain', 'neck', 'ET', 1, 3, '', 1],
    ['n-pearls', 'สร้อยมุก', 'Pearl strand', 'neck', 'E', 2, 4],
    ['n-round', 'สร้อยจี้กลมเล็ก', 'Small round pendant', 'neck', 'ET', 1, 3, '', 1],
    ['n-v', 'สร้อยจี้หยดน้ำ', 'Teardrop pendant', 'neck', 'ET', 1, 4, '', 1],
    ['n-lariat', 'สร้อยทรงวาย', 'Y necklace', 'neck', 'E', 2, 4, '', 1],
    ['n-station', 'สร้อยประดับมุก', 'Pearl station necklace', 'neck', 'ET', 1, 4, '', 1],
    ['n-star', 'สร้อยจี้ดาวเล็ก', 'Tiny star pendant', 'neck', 'ET', 1, 3, '', 1],
    ['n-velvet', 'โชกเกอร์กำมะหยี่ดำ', 'Black velvet choker', 'neck', 'E', 2, 4],
    ['n-tennis', 'สร้อยคริสตัลรอบคอ', 'Crystal tennis necklace', 'neck', 'E', 3, 4, '', 1],
    ['n-solo', 'สร้อยจี้คริสตัลเม็ดเดี่ยว', 'Single crystal pendant', 'neck', 'E', 1, 4, '', 1],
    ['n-ydrop', 'สร้อยคริสตัลทรงวาย', 'Crystal Y necklace', 'neck', 'E', 2, 4, '', 1],
    ['n-double', 'สร้อยมุกสองชั้น', 'Double pearl strand', 'neck', 'E', 3, 4],
    ['n-pearl1', 'สร้อยจี้มุกเม็ดเดี่ยว', 'Single pearl pendant', 'neck', 'ET', 1, 4, '', 1],
    ['n-twist', 'สร้อยโซ่เกลียว', 'Twisted chain', 'neck', 'ET', 1, 4, '', 1, 1],
    ['n-heart', 'สร้อยจี้หัวใจ', 'Heart pendant', 'neck', 'ET', 1, 3, '', 1, 1],
    ['n-shell', 'สร้อยจี้เปลือกหอย', 'Shell pendant', 'neck', 'ET', 1, 2, '', 1, 1],
    ['n-halo', 'สร้อยจี้คริสตัลในวงกลม', 'Crystal in circle pendant', 'neck', 'E', 1, 4, '', 1, 1],
    ['n-ypearl', 'สร้อยมุกทรงวาย', 'Pearl Y necklace', 'neck', 'E', 1, 4, '', 1],
    ['w-chain', 'สร้อยข้อมือเส้นบาง', 'Fine chain bracelet', 'wrist', 'ET', 1, 3, '', 1],
    ['w-cuff', 'กำไลเรียบ', 'Slim cuff', 'wrist', 'E', 3, 4, '', 1],
    ['w-pearls', 'สร้อยข้อมือมุก', 'Pearl bracelet', 'wrist', 'ET', 2, 4],
    ['w-tennis', 'สร้อยข้อมือคริสตัล', 'Crystal bracelet', 'wrist', 'E', 3, 4, '', 1],
    ['w-bangles', 'กำไลซ้อนสามวง', 'Stacked bangles', 'wrist', 'T', 1, 2, '', 1],
    ['w-charm', 'สร้อยข้อมือห้อยมุก', 'Pearl charm bracelet', 'wrist', 'ET', 1, 3, '', 1],
    ['w-crystals', 'สร้อยข้อมือคริสตัลสามเม็ด', 'Three crystal bracelet', 'wrist', 'E', 1, 3, '', 1],
    ['w-pearlcuff', 'กำไลปลายมุก', 'Pearl tipped cuff', 'wrist', 'ET', 2, 4, '', 1],
    ['w-ball', 'สร้อยข้อมือเม็ดกลม', 'Ball bead bracelet', 'wrist', 'ET', 1, 4, '', 1, 1],
    ['w-line', 'กำไลคริสตัลเส้นบาง', 'Slim crystal bangle', 'wrist', 'E', 1, 4, '', 1],
    ['w-layer', 'สร้อยข้อมือมุกสองเส้น', 'Layered pearl bracelet', 'wrist', 'ET', 1, 4, '', 1],
    ['r-stack', 'แหวนเรียบซ้อนกัน', 'Stacked rings', 'ring', 'ET', 1, 2, '', 1],
    ['r-pearl', 'แหวนมุก', 'Pearl ring', 'ring', 'ET', 2, 3, '', 1],
    ['r-crystal', 'แหวนคริสตัล', 'Crystal ring', 'ring', 'E', 3, 4, '', 1],
    ['r-eternity', 'แหวนคริสตัลรอบวง', 'Crystal band', 'ring', 'E', 3, 4, '', 1],
    ['r-trio', 'แหวนมุกสามเม็ด', 'Three pearl ring', 'ring', 'E', 2, 4, '', 1],
    ['r-bow', 'แหวนโบว์', 'Bow ring', 'ring', 'ET', 1, 3, '', 1],
    ['r-dome', 'แหวนเรียบทรงมน', 'Smooth dome ring', 'ring', 'ET', 1, 3, '', 1],
    ['r-twist', 'แหวนเกลียว', 'Twisted ring', 'ring', 'ET', 1, 4, '', 1, 1],
    ['r-pearlband', 'แหวนมุกเม็ดเล็กเรียง', 'Tiny pearl band', 'ring', 'ET', 1, 4, '', 1, 1],
    ['r-marquise', 'แหวนคริสตัลทรงรีแหลม', 'Marquise crystal ring', 'ring', 'E', 1, 4, '', 1],
    ['r-flower', 'แหวนดอกไม้คริสตัล', 'Crystal flower ring', 'ring', 'E', 1, 3, '', 1],
    ['r-duo', 'แหวนมุกคู่', 'Two pearl open ring', 'ring', 'ET', 1, 4, '', 1],
    ['c-pearl', 'กิ๊บมุก', 'Pearl barrette', 'clip', 'E', 2, 4, '', 1],
    ['c-bars', 'กิ๊บแท่งเรียบ', 'Slim bar pins', 'clip', 'ET', 1, 4, '', 1],
    ['c-bow', 'กิ๊บโบว์ดำ', 'Black bow clip', 'clip', 'E', 2, 3],
    ['c-claw', 'กิ๊บหนีบโลหะเล็ก', 'Small metal claw', 'clip', 'ET', 1, 3, '', 1],
    ['c-star', 'กิ๊บดาวคริสตัล', 'Crystal star pins', 'clip', 'E', 2, 4, '', 1],
    ['c-crystal', 'กิ๊บคริสตัลแถว', 'Crystal barrette', 'clip', 'E', 2, 4, '', 1],
    ['c-ivorybow', 'กิ๊บโบว์สีงาช้าง', 'Ivory bow clip', 'clip', 'E', 2, 3],
    ['c-flower', 'กิ๊บดอกไม้ขาว', 'White flower clip', 'clip', 'E', 2, 3],
    ['c-shellclaw', 'กิ๊บหนีบสีมุกหอย', 'Mother of pearl claw', 'clip', 'ET', 1, 3, '', 0, 1],
    ['c-tortclaw', 'กิ๊บหนีบสีกระ', 'Tortoiseshell claw', 'clip', 'T', 1, 2, '', 0, 1],
    ['c-scrunchie', 'ยางรัดผมผ้าซาติน', 'Satin scrunchie', 'clip', 'T', 1, 2, '', 0, 1],
    ['c-velvet', 'โบว์กำมะหยี่ชายยาว', 'Long velvet bow', 'clip', 'E', 2, 4, '', 0, 1],
    ['c-band', 'ที่คาดผมผ้าซาติน', 'Satin headband', 'clip', 'ET', 1, 4, '', 0, 1],
    ['c-pins', 'กิ๊บปลายมุกคู่', 'Pearl hairpins', 'clip', 'E', 1, 4, '', 1],
    ['c-pearlband', 'ที่คาดผมมุก', 'Pearl headband', 'clip', 'E', 2, 4, '', 1],
    ['c-cbow', 'กิ๊บโบว์คริสตัล', 'Crystal bow barrette', 'clip', 'E', 1, 4, '', 1],
    ['l-tan', 'เข็มขัดหนังเส้นเล็ก สีน้ำตาล', 'Slim tan belt', 'belt', 'ET', 1, 3],
    ['l-chain', 'เข็มขัดโซ่เส้นบาง', 'Fine chain belt', 'belt', 'ET', 1, 4, '', 1],
    ['l-ivory', 'เข็มขัดหนังเส้นเล็ก สีงาช้าง', 'Slim ivory belt', 'belt', 'ET', 1, 3, '', 2],
    ['l-black', 'เข็มขัดหนังเส้นเล็ก สีดำ', 'Slim black belt', 'belt', 'ET', 1, 3, '', 2],
    ['l-gold', 'เข็มขัดหนังเส้นเล็ก สีเมทัลลิก', 'Slim metallic belt', 'belt', 'ET', 2, 4, '', 1],
    ['g-black', 'แว่นกันแดดทรงแคตอาย กรอบดำ', 'Cat eye, black frame', 'glasses', 'T', 1, 4],
    ['g-tort', 'แว่นกันแดดทรงเหลี่ยมมน กรอบกระ', 'Soft square, tortoiseshell', 'glasses', 'T', 1, 4],
    ['g-metal', 'แว่นกันแดดทรงกลม กรอบโลหะบาง', 'Round, thin metal frame', 'glasses', 'T', 1, 4, '', 1],
    ['g-cream', 'แว่นกันแดดทรงรี กรอบครีม', 'Oval, cream frame', 'glasses', 'T', 1, 4],
    ['g-slim', 'แว่นกันแดดทรงเหลี่ยมเล็ก กรอบดำ', 'Slim rectangle, black frame', 'glasses', 'T', 1, 4],
    ['g-pilot', 'แว่นกันแดดทรงนักบิน กรอบโลหะบาง', 'Aviator, thin metal frame', 'glasses', 'T', 1, 4, '', 1],
    ['g-square', 'แว่นกันแดดทรงเหลี่ยมมน กรอบแชมเปญ', 'Soft square, champagne frame', 'glasses', 'T', 1, 4],
    ['k-gold', 'แว่นใสทรงกลม กรอบโลหะบาง', 'Clear lens, round metal frame', 'clear', 'ET', 1, 4, '', 1],
    ['k-crystal', 'แว่นใสทรงเหลี่ยมมน กรอบใส', 'Clear lens, transparent frame', 'clear', 'ET', 1, 4],
    ['k-tort', 'แว่นใสทรงรี กรอบกระ', 'Clear lens, oval tortoiseshell', 'clear', 'ET', 1, 4],
    ['k-black', 'แว่นใสทรงเหลี่ยม กรอบดำบาง', 'Clear lens, slim black frame', 'clear', 'ET', 1, 4],
    ['h-straw', 'หมวกสานปีกกว้าง', 'Wide brim straw hat', 'hat', 'T', 1, 3],
    ['h-bucket', 'หมวกสานทรงบักเก็ต', 'Raffia bucket hat', 'hat', 'T', 1, 2],
    ['h-cap', 'หมวกแก๊ปสีครีม', 'Cream cap', 'hat', 'T', 1, 1],
    ['h-cream', 'หมวกผ้าปีกกว้าง สีครีม', 'Cream wide brim hat', 'hat', 'T', 1, 3],
    ['h-beret', 'หมวกเบเรต์ สีดำ', 'Black beret', 'hat', 'T', 1, 2],
    ['b-ivory', 'คลัตช์ทรงเหลี่ยม สีงาช้าง', 'Ivory satin clutch', 'bag', 'E', 2, 4, '', 2],
    ['b-blackclutch', 'คลัตช์ทรงเหลี่ยม สีดำ', 'Black satin clutch', 'bag', 'E', 2, 4, '', 2],
    ['b-goldbox', 'กระเป๋าทรงกล่อง สีทอง', 'Gold box clutch', 'bag', 'E', 3, 4],
    ['b-silver', 'ถุงจับจีบ สีเงิน', 'Silver evening pouch', 'bag', 'E', 2, 4],
    ['b-blue', 'ถุงจับจีบ สีฟ้าอ่อน', 'Pale blue satin pouch', 'bag', 'E', 2, 4],
    ['b-lilac', 'หูหิ้วทรงเล็ก สีม่วงอ่อน', 'Lilac top handle bag', 'bag', 'ET', 1, 4],
    ['b-baguette', 'สะพายไหล่ทรงบาแกตต์ สีงาช้าง', 'Ivory baguette bag', 'bag', 'ET', 1, 3, '', 0, 1],
    ['b-longblack', 'หูยาวทรงเรียบ สีดำ', 'Black long handle bag', 'bag', 'ET', 1, 3, '', 0, 1],
    ['b-hobo', 'โฮโบนิ่ม สีชมพูตุ่น', 'Dusty pink hobo', 'bag', 'T', 1, 2, '', 0, 1],
    ['b-pearl', 'กระเป๋ามุกทรงกลม', 'Round pearl bag', 'bag', 'E', 2, 4, '', 2],
    ['b-blush', 'ถุงผ้าซาติน สีชมพูอ่อน', 'Blush satin pouch', 'bag', 'E', 2, 3],
    ['b-blackhandle', 'หูหิ้วทรงเล็ก สีดำ', 'Black top handle bag', 'bag', 'ET', 2, 3, '', 2],
    ['b-brown', 'หูหิ้วทรงเล็ก สีน้ำตาล', 'Brown top handle bag', 'bag', 'ET', 1, 2],
    ['b-blackshoulder', 'สะพายไหล่ทรงโค้ง สีดำ', 'Black shoulder bag', 'bag', 'T', 1, 3, '', 2],
    ['b-shoulder', 'สะพายไหล่ทรงโค้ง สีครีม', 'Cream shoulder bag', 'bag', 'ET', 1, 2],
    ['b-straw', 'กระเป๋าสานทรงกลม', 'Round straw bag', 'bag', 'T', 1, 2],
    ['b-basket', 'ตะกร้าสาน', 'Straw basket', 'bag', 'T', 1, 2],
    ['b-envelope', 'คลัตช์ทรงซองจดหมาย สีงาช้าง', 'Ivory envelope clutch', 'bag', 'E', 2, 4],
    ['b-halfmoon', 'คลัตช์ทรงครึ่งวงกลม สีนู้ด', 'Nude half moon clutch', 'bag', 'E', 2, 4],
    ['b-frame', 'กระเป๋าปากกรอบ สีแชมเปญ', 'Champagne frame pouch', 'bag', 'E', 2, 4],
    ['b-knot', 'กระเป๋าหูผูก สีเทาอ่อน', 'Grey knot bag', 'bag', 'E', 1, 4],
    ['b-flapblack', 'สะพายฝาพับ สีดำ', 'Black flap bag', 'bag', 'ET', 1, 4],
    ['b-flapcream', 'สะพายฝาพับ สีครีม', 'Cream flap bag', 'bag', 'ET', 1, 4],
    ['b-saddle', 'กระเป๋าทรงอานม้า สีน้ำตาล', 'Brown saddle bag', 'bag', 'T', 1, 3],
    ['b-camera', 'สะพายข้างทรงกล้อง สีเทาน้ำตาล', 'Taupe camera bag', 'bag', 'T', 1, 2],
    ['b-minitote', 'โท้ตใบเล็ก สีครีม', 'Cream mini tote', 'bag', 'T', 1, 2],
    ['b-bowling', 'กระเป๋าทรงโบว์ลิ่ง สีน้ำตาลเข้ม', 'Brown bowling bag', 'bag', 'T', 1, 3],
    ['b-bucketblack', 'กระเป๋าทรงถังใบเล็ก สีดำ', 'Black bucket bag', 'bag', 'ET', 1, 3],
    ['b-bows', 'สะพายไหล่แต่งโบว์ สีชมพู', 'Pink bow bag', 'bag', 'ET', 1, 3, '', 0, 1],
    ['b-rose', 'คลัตช์ซาติน สีชมพูกุหลาบ', 'Rose satin clutch', 'bag', 'E', 2, 4],
    ['b-burgundy', 'คลัตช์ซาติน สีเลือดหมู', 'Burgundy satin clutch', 'bag', 'E', 2, 4],
    ['b-coral', 'ถุงซาติน สีแดงคอรัล', 'Coral satin pouch', 'bag', 'E', 2, 4],
    ['b-peach', 'ถุงซาติน สีพีช', 'Peach satin pouch', 'bag', 'E', 2, 4],
    ['b-whitepouch', 'ถุงซาตินพลีต สีขาว', 'White pleated pouch', 'bag', 'E', 1, 4],
    ['b-blushbag', 'สะพายไหล่ทรงบาแกตต์ สีชมพู', 'Pink baguette bag', 'bag', 'ET', 1, 3],
    ['b-lavhobo', 'โฮโบนิ่ม สีม่วงอ่อน', 'Lilac hobo', 'bag', 'T', 1, 3],
    ['b-sage', 'สะพายไหล่ทรงโค้ง สีเขียวเซจ', 'Sage shoulder bag', 'bag', 'ET', 1, 3],
    ['b-coralbag', 'สะพายไหล่ทรงโค้ง สีคอรัล', 'Coral shoulder bag', 'bag', 'T', 1, 3],
    ['b-fuchsia', 'หูหิ้วใบจิ๋ว สีบานเย็น', 'Fuchsia mini bag', 'bag', 'ET', 1, 4],
    ['b-crochet', 'กระเป๋าโครเชต์ สีครีม', 'Cream crochet bag', 'bag', 'T', 1, 3],
    ['b-canvas', 'กระเป๋าผ้าทรงถัง สีครีม', 'Canvas bucket bag', 'bag', 'T', 1, 2],
    ['s-nudesandal', 'ส้นสูงสายรัด สีนู้ด', 'Nude strappy heels', 'shoe', 'E', 2, 4],
    ['s-blacksandal', 'ส้นสูงสายรัด สีดำ', 'Black strappy heels', 'shoe', 'E', 2, 4, '', 2],
    ['s-goldsandal', 'ส้นสูงสายรัด สีทอง', 'Gold strappy heels', 'shoe', 'E', 3, 4],
    ['s-silversandal', 'ส้นสูงสายรัด สีเงิน', 'Silver strappy heels', 'shoe', 'E', 3, 4],
    ['s-nudepump', 'ส้นสูงหัวแหลม สีนู้ด', 'Nude pointed pumps', 'shoe', 'E', 3, 4],
    ['s-blacksling', 'ส้นสูงรัดส้น สีดำ', 'Black slingbacks', 'shoe', 'E', 2, 4, '', 2],
    ['s-kitten', 'ส้นเตี้ยรัดส้น สีงาช้าง', 'Ivory kitten slingbacks', 'shoe', 'ET', 2, 4, '', 2],
    ['s-blushflat', 'บัลเลต์ สีชมพูอ่อน', 'Blush ballet flats', 'shoe', 'T', 1, 2],
    ['s-tanflat', 'รองเท้าแตะสายเล็ก สีน้ำตาล', 'Tan flat sandals', 'shoe', 'T', 1, 2],
    ['s-wedge', 'ส้นเตารีดสาน สีครีม', 'Cream espadrille wedges', 'shoe', 'T', 1, 2, '', 2],
    ['s-sneaker', 'ผ้าใบ สีขาว', 'White sneakers', 'shoe', 'T', 1, 2],
    ['s-boots', 'บูตสั้นหนังกลับ สีน้ำตาล', 'Tan western boots', 'shoe', 'T', 1, 2],
    ['s-blushsling', 'ส้นสูงรัดส้น สีชมพูอ่อน', 'Blush slingbacks', 'shoe', 'E', 2, 4, '', 2],
    ['s-bluesling', 'ส้นสูงรัดส้น สีฟ้าอ่อน', 'Pale blue slingbacks', 'shoe', 'E', 2, 4],
    ['s-lilacsling', 'ส้นสูงรัดส้น สีม่วงอ่อน', 'Lilac slingbacks', 'shoe', 'E', 2, 4],
    ['s-burgundypump', 'ส้นสูงหัวแหลม สีเลือดหมู', 'Burgundy pumps', 'shoe', 'E', 2, 4],
    ['s-coralpump', 'ส้นสูงหัวแหลม สีแดงอมส้ม', 'Coral red pumps', 'shoe', 'E', 2, 4],
    ['s-whitesandal', 'ส้นสูงสายรัด สีขาว', 'White strappy heels', 'shoe', 'E', 2, 4, '', 2],
    ['s-rosesandal', 'ส้นสูงสายรัด สีโรสโกลด์', 'Rose gold strappy heels', 'shoe', 'E', 2, 4],
    ['s-tanblock', 'ส้นตัน สีน้ำตาล', 'Tan block heels', 'shoe', 'ET', 1, 3],
    ['s-blackflat', 'บัลเลต์ สีดำ', 'Black ballet flats', 'shoe', 'T', 1, 2],
    ['s-ivorymary', 'แมรี่เจน สีงาช้าง', 'Ivory Mary Janes', 'shoe', 'T', 1, 2, '', 2],
    ['s-silverflat', 'รองเท้าแตะสายเล็ก สีเงิน', 'Silver flat sandals', 'shoe', 'T', 1, 2],
    ['s-goldflat', 'รองเท้าแตะสายเล็ก สีทอง', 'Gold flat sandals', 'shoe', 'T', 1, 2],
    ['s-blackmary', 'แมรี่เจนหัวเหลี่ยม สีดำ', 'Black square Mary Janes', 'shoe', 'ET', 1, 2, '', 0, 1],
    ['s-ribbonflat', 'บัลเลต์ติดโบว์ สีครีม', 'Cream ribbon flats', 'shoe', 'T', 1, 2, '', 0, 1],
    ['s-loafer', 'โลฟเฟอร์ สีดำ', 'Black loafers', 'shoe', 'T', 1, 2, '', 0, 1],
    ['s-longboots', 'บูตยาวถึงเข่า สีครีม', 'Cream knee boots', 'shoe', 'T', 1, 2, '', 0, 1],
  ].map(([key, th, en, group, use, lo, hi, t, m, kr]) => ({ kr: kr || KR_TOP.includes(key) ? 1 : 0, key, th, en, group, use, lo, hi, t: (t || '').split(' '), m: m || 0, stone: STONE[key] || (/^(ear|neck|wrist|ring)$/.test(group) ? 'n' : ''), only: ONLY[key] || '' }));
  const GROUP = [['ear', 'ต่างหู', 'Earrings'], ['neck', 'สร้อยคอ', 'Necklaces'], ['ring', 'แหวน', 'Rings'], ['wrist', 'ข้อมือ', 'Bracelets'], ['clip', 'กิ๊บ', 'Hair clips'], ['belt', 'เข็มขัด', 'Belts'], ['glasses', 'แว่นกันแดด', 'Sunglasses'], ['clear', 'แว่นใส', 'Clear glasses'], ['hat', 'หมวก', 'Hats'], ['bag', 'กระเป๋า', 'Bags'], ['shoe', 'รองเท้า', 'Shoes']];
  // สร้อยคอที่เข้ากับคอเสื้อ เรียงจากเข้าที่สุด · ไม่มีรายการ = คอชุดเด่นอยู่แล้ว เน้นต่างหูแทน
  const CHAIN = {
    strapless: 'pearls tennis twist halo heart choker double solo station velvet lariat ydrop star ypearl', sweetheart: 'v round halo heart twist pearl1 solo pearls star station tennis ypearl', v: 'ydrop v ypearl heart halo shell lariat pearl1 round solo star station', halter: '', high_halter: '', high: '',
    square: 'solo round heart halo twist pearl1 pearls station choker star velvet tennis ypearl', off: 'choker tennis twist halo heart pearls station solo round velvet double', drop: 'choker tennis twist halo heart station solo star pearls round', round: 'round solo heart halo twist shell pearl1 star choker station pearls ypearl',
    scoop: 'round solo halo heart shell twist pearl1 v star station pearls ypearl', cowl: 'choker solo twist halo heart pearl1 v station ypearl', boat: 'station choker twist tennis double pearls', one: '', any: 'round solo heart halo twist pearl1 choker v star station ypearl',
  };
  // ทรงหน้า: ชื่อ · ลักษณะต่างหูที่เข้า (+) และที่ให้อยู่ท้าย (-) · กรอบแว่นที่เข้า
  const FACE = {
    oval: ['รูปไข่', 'Oval', 'drop', '', '', 'gold'], round: ['กลม', 'Round', 'long angular drop', 'round', 'tort black', 'black crystal'],
    square: ['เหลี่ยม', 'Square', 'round soft drop', 'angular', 'metal cream', 'gold tort'], heart: ['หัวใจ', 'Heart', 'wide drop', '', 'metal cream', 'gold crystal'],
    long: ['ยาว', 'Long', 'small round soft bold', 'long', 'tort', 'crystal tort'], diamond: ['เพชร', 'Diamond', 'drop wide soft', '', 'cream black', 'tort gold'],
  };
  // บราที่ไม่เห็นใต้ชุด: ดูจากคอเสื้อ แผ่นหลัง และช่องเว้าข้างลำตัว
  const BRA = [
    ['strapless', 'บราเกาะอก', 'Strapless bra'], ['padded', 'บราเกาะอกเสริมหนา', 'Padded strapless bra'], ['longline', 'บราเกาะอกเก็บเอว', 'Longline bustier'], ['bandeau', 'แบนโด', 'Bandeau'],
    ['stickon', 'บราซิลิโคนแปะ', 'Stick on bra'], ['cover', 'แผ่นปิดจุก', 'Petal covers'], ['bodytape', 'เทปยกทรง', 'Body tape'], ['lowback', 'บราสายหลังต่ำ', 'Low back bra'],
    ['plunge', 'บราคอลึก', 'Plunge bra'], ['uplunge', 'บราคอยูลึกพิเศษ', 'Deep U plunge bra'], ['halter', 'บราสายคล้องคอ', 'Halter bra'], ['oneshoulder', 'บราไหล่เดี่ยว', 'One shoulder bra'],
    ['balconette', 'บราบัลโคเนต', 'Balconette bra'], ['tshirt', 'บราเรียบไร้ตะเข็บ', 'Seamless bra'], ['pads', 'แผ่นเสริมทรง', 'Bust pads'], ['tape', 'เทปติดผ้า', 'Fashion tape'],
  ].map(([id, th, en]) => ({ key: 'u-' + id, th, en, group: 'bra' }));
  const BRA_NECK = { strapless: 'strapless', sweetheart: 'strapless', off: 'strapless', drop: 'strapless', one: 'oneshoulder', square: 'strapless', cowl: 'strapless', v: 'plunge', halter: 'halter', high_halter: 'halter', high: 'tshirt', round: 'tshirt', scoop: 'tshirt', boat: 'tshirt', any: 'tshirt' };
  // ชุดที่ต้องดูเป็นพิเศษ: ผ้าโปร่งช่วงบ่า · เว้าข้าง
  const BRA_FIX = { 'LL-004': 'strapless', 'LL-010': 'stickon', 'LL-015': 'stickon', 'LL-020': 'stickon', 'LL-021': 'stickon' };
  // ทรงปล่อย ช่วงอกหลวมได้สวยอยู่แล้ว ไม่ต้องเสริม
  const EASY = ['LL-004', 'LL-007', 'LL-023'];
  // ความหนาที่ต้องเสริม (ซม.) ตามที่มีขายจริง 1.5 · 2 · 3 · room = อกชุดกว้างกว่าตัวกี่นิ้ว
  //   เหลือที่หายใจไว้ก่อน: ชุดเกาะอกครึ่งนิ้ว ชุดมีสาย 1 นิ้ว · ส่วนที่เกินหารด้วย 1.6 เพราะแผ่นเสริมอยู่แค่ด้านหน้า
  function padFor(dress, room) {
    if (!(room > 0) || EASY.includes(dress.code)) return 0;
    const fill = room - (/strapless|sweetheart|off|drop/.test(dress.type) ? .5 : 1), cm = fill * 2.54 / 1.6;
    return fill < .6 ? 0 : cm <= 1.7 ? 1.5 : cm <= 2.5 ? 2 : 3;
  }
  function braFor(dress, room) {
    const id = dress.bra || (dress.back ? 'stickon' : BRA_NECK[dress.type]), pad = padFor(dress, room);
    const also = { stickon: [dress.type === 'v' ? 'uplunge' : 'cover', dress.back && dress.type !== 'v' ? 'lowback' : 'bodytape'], strapless: [dress.formal >= 3 && !EASY.includes(dress.code) ? 'longline' : dress.type === 'square' ? 'balconette' : 'bandeau', 'tape'],
      plunge: ['uplunge', 'tape'], halter: ['strapless', 'stickon'], oneshoulder: ['strapless', 'stickon'], tshirt: [dress.type === 'scoop' ? 'balconette' : 'strapless'] }[id];
    const why = dress.back ? ['เปิดหลังได้สวย ไม่เห็นสายและขอบบรา', 'Keeps the open back clean'] : {
      stickon: ['ไม่เห็นขอบบราตรงช่วงเว้า', 'Nothing shows at the cut outs'], strapless: ['โชว์ไหล่ได้สวย ไม่เห็นสายบรา', 'No straps on show'], oneshoulder: ['สายไปทางเดียวกับไหล่ชุด', 'The strap follows the dress'],
      plunge: ['ไม่เห็นขอบบราตรงคอลึก', 'Stays hidden under a low neckline'], halter: ['สายไปทางเดียวกับคอชุด', 'Straps follow the dress neckline'], tshirt: ['เรียบใต้ชุด ไม่เห็นรอยตะเข็บ', 'Smooth under the dress'] }[id];
    const first = pad ? (id === 'strapless' ? ['padded'] : [id, 'pads']) : [id];
    return { list: [...first, ...also].slice(0, 3).map(k => BRA.find(b => b.key === 'u-' + k)).map(b => (pad && /padded|pads/.test(b.key) ? { ...b, padCm: pad } : b)), pad, why, color: dress.tone === 'black' || dress.tone === 'dark' ? ['เลือกสีดำหรือสีเนื้อ', 'Choose black or nude'] : ['เลือกสีเนื้อ', 'Choose nude'] };
  }
  // ไปเที่ยวใช้โทนทอง ดูอุ่นและชิคกว่า · ชุดดำใช้เงินตามกระดุมและอะไหล่ของชุด
  const metalOf = (dress, use) => (use === 'T' ? (dress.tone === 'black' ? 's' : 'g') : (TONE[dress.tone] || TONE.any)[0]);
  // คืน { metal, top: ชิ้นที่ควรใส่ หมวดละ 1, more: { หมวด: ตัวเลือกอื่นของหมวดนั้น } }
  function accFor(dress, use, who, want1) {
    const me = typeof who === 'string' ? { face: who } : who || {}, face = me.face, sets = setsOf(dress, use), set = sets.includes(want1) ? want1 : sets[0];
    const trip = use === 'T', metal = metalOf(dress, use), T = TONE[dress.tone] || TONE.any, mood = moodOf(dress), match = (MATCH[dress.hue] || MATCH[dress.tone] || MATCH.any)[trip ? 1 : 0], f = trip ? Math.min(dress.formal, 2) : Math.max(dress.formal, 2), fc = FACE[face];
    const up = /halter|high|one/.test(dress.type) || dress.scarf, open = /strapless|off|drop|sweetheart/.test(dress.type);
    const chain = dress.scarf ? [] : (CHAIN[dress.type] || '').split(' ').filter(Boolean), order = { neck: chain, bag: [...new Set([match, ...T[1].split(' '), ...(trip ? ['canvas', 'crochet'] : [])])], shoe: T[2].split(' '), glasses: T[3].split(' ') }, tone = TONE[dress.tone] ? dress.tone : 'any';
    const want = trip
      ? ['glasses', !dress.scarf && dress.formal < 4 && 'hat', 'ear', dress.belt ? 'belt' : 'wrist', 'bag', 'shoe']
      : ['ear', chain.length && 'neck', 'ring', dress.scarf || dress.bow ? '' : chain.length ? (dress.formal < 4 ? 'clip' : 'wrist') : 'wrist', dress.belt && 'belt', 'bag', 'shoe'];
    const belts = [trip && dress.belt && mood === 'natural' && 'woven', dress.belt, BELT[tone], /pink|lilac|blue|white/.test(tone) && 'ivory', 'chain', 'gold'].filter((x, i, l) => x && l.indexOf(x) === i), turn = [...String(dress.code || '')].reduce((n, c) => n + c.charCodeAt(0), 0);
    const top = [], more = {};
    [...want.filter(Boolean), me.glasses === 'no' ? '' : 'clear', trip && !dress.scarf && 'clip', trip && chain.length && 'neck', trip && 'ring'].filter(Boolean).forEach(g => {
      const list = ACC.filter(a => a.group === g && a.use.includes(use) && (!a.only || a.only === metal) && (!a.stone || a.stone === set || (set === 'k' && a.stone === 'n')) && !(me.hair_len === 'short' && /claw|scrunchie/.test(a.key)) && (!order[g] || order[g].includes(a.key.slice(2)) || (g === 'neck' && a.stone === 'k')) && (g !== 'belt' || belts.includes(a.key.slice(2)))).map((a, i) => {
        const id = a.key.slice(2), has = x => a.t.includes(x); let v = (order[g] ? 0 : ((i * 7 + turn * 3) % 5) * .22) + 2.2 * Math.max(0, a.lo - f, f - a.hi) - (a.kr ? .5 : 0);
        if (order[g]) v += 1.2 * Math.max(0, order[g].indexOf(id));
            if (set === 'k' && MAT[a.key]) v += MAT[a.key].split(' ').includes(mood) ? -6 : 4;    // วัสดุเด่นอย่างเดียวต่อลุค
            if (g === 'bag' && id === match) v -= 8;                            // ใบแรกเข้ากับสีชุด
        if (a.key === dress.pick || a.key === 's-' + dress.pick) v -= 20;
        if (g === 'shoe' && trip && dress.len === 'M') v += { wedge: -5, sneaker: 4 }[id] || 0;          // ชุดยาวไปเที่ยว มีส้นนิดหนึ่งชายไม่ลากพื้น
        if (g === 'shoe' && trip && dress.len === 'S') v += { sneaker: -3, longboots: -1.5 }[id] || 0;
        if (trip && id === 'kitten') v += 3.5;
        if (g === 'bag' && trip) v += { straw: -3, basket: -2 }[id] || 0;
        if (g === 'belt') v += 3 * belts.indexOf(id);
        if (g === 'clip') { const n = CLIP[tone].split(' ').indexOf(id); v += n < 0 ? 2 : n * .8 - 1; if (a.stone) v -= 1.5;
          if (/black|dark/.test(me.hair_color)) v += /^(bow|velvet)$/.test(id) ? 3 : 0; else if (me.hair_color) v += /^(bow|velvet)$/.test(id) ? -2 : /pearl|flower|ivorybow|bars/.test(id) ? .8 : 0; }
        if (g === 'hat') v += { beret: /black|dark/.test(tone) ? -3 : 3, cream: /lilac|blue|pink/.test(tone) ? -.3 : .5 }[id] || 0;
        if (g === 'clear' && fc && fc[5].split(' ').includes(id)) v -= 3;
        if (g === 'hat') v += dress.len === 'S' ? (id === 'cap' && dress.formal === 1 ? -1 : id === 'bucket' ? -.8 : 0) : 0;
        if (g === 'glasses' && fc && fc[4].split(' ').includes(id)) v -= 3;
        if (g === 'ear') {
          if (up && (has('bold') || has('long') || has('drop'))) v -= 1;        // คอชุดเด่น ไม่ใส่สร้อย ต่างหูรับหน้าที่แทน
          if (open && (has('long') || has('drop'))) v -= .6;
          if (chain.length && !trip && has('bold') && !fc) v += 1.2;             // ใส่สร้อยแล้ว ต่างหูไม่แย่งเด่น
          if (dress.scarf && has('long')) v += 2;                             // มีผ้าที่คอ ต่างหูยาวจะพันกับผ้า
          if (fc) { const n = fc[2].split(' ').findIndex(has); if (n >= 0) v -= 3 - n * .4; if (fc[3] && has(fc[3])) v += 3; }
        }
        return { a, v };
      }).sort((x, y) => x.v - y.v).map(x => x.a);
      if (trip && /^(clip|neck|ring)$/.test(g)) more[g] = list.slice(0, 4); else if (g === 'clear') { if (me.glasses === 'yes') top.push(list[0]); more[g] = list.slice(me.glasses === 'yes' ? 1 : 0, 4); } else if (list.length) { top.push(list[0]); if (list.length > 1) more[g] = list.slice(1, g === 'bag' ? 10 : 7); }
    });
    const need = a => mustHave(a.group, dress, use);
    top.sort((a, b) => need(b) - need(a));                                       // ชิ้นที่ควรมีขึ้นก่อน
    return { metal, set, sets, top, more, need, match: 'b-' + match };
  }
  // ไปงานหรือไปเที่ยว: ดูจากงานที่ลูกค้าจดไว้ก่อน แล้วค่อยดูจากชุด
  function useOf(dress, occasion) {
    if (!dress.trip) return 'E';
    const o = String(occasion || '');
    if (/แต่ง|หมั้น|เลี้ยง|ดินเนอร์|ปาร์ตี้|ปริญญา|กาล่า|wedding|engag|dinner|party|gala|graduat|prom/i.test(o)) return 'E';
    if (/เที่ยว|ทริป|คาเฟ่|ทะเล|หาด|ภูเขา|ปิกนิก|พักผ่อน|ถ่ายรูป|trip|travel|caf|beach|holiday|vacation|picnic/i.test(o)) return 'T';
    return dress.formal <= 1 ? 'T' : 'E';
  }

  const api = { look, rank, useOf, accFor, braFor, padFor, BRA, NECK, FORMAL, STYLES, DRESS, ACC, FACE, GROUP, CURL, KIT, TONE, SET, setsOf, usesOf, mustHave, MATCH };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  if (window.CONFIG && window.CONFIG.HAIR === false) return;

  // ===== หน้าจอ =====
  const L = (th, en) => (lang === 'th' ? th : en);
  const L0 = (...a) => a;
  const LEN_KEY = 'lloop_hair_len';
  const savedLen = () => { try { return localStorage.getItem(LEN_KEY) === 'short' ? 'short' : 'long'; } catch (_e) { return 'long'; } };
  const paid = r => !!r && (r.role || 'primary') !== 'backup' && (r.status === 'reserved' || r.status === 'out');
  // เทียบสัดส่วนลูกค้ากับชุดด้วยเกณฑ์เดียวกับกล่องไซส์ (app.js fitParts): อกหลวม = แนะนำแผ่นเสริมทรง · เอวหลวม = แนะนำเข็มขัด
  const dressOf = r => {
    const g = GARMENTS.find(x => x.code === r.code), d = look(r.code, g || { name: r.name }); let fit = [];
    try { fit = g && typeof fitParts === 'function' ? fitParts(CUSTOMER, g) : []; } catch (_e) { /**/ }
    const loose = k => fit.some(x => x.k === k && x.st === 'loose');
    const b = fit.find(x => x.k === 'bust');
    return { ...d, room: b && b.st === 'loose' ? b.room : 0, belt: d.belt || (loose('waist') ? BELT[d.tone] || 'chain' : undefined) };
  };
  // ข้อมูลตัวลูกค้า: กรอกที่ "ข้อมูลของฉัน" ที่เดียว เก็บใน prefs ของลูกค้าเอง (save_profile) แล้วใช้กับทุกออเดอร์
  const ASK = {
    hair_len: [L0('ความยาวผมตอนนี้', 'Hair length now'), { short: L0('สั้น', 'Short'), mid: L0('ประบ่า', 'Shoulder length'), long: L0('ยาว', 'Long') }],
    hair_color: [L0('สีผมตอนนี้', 'Hair colour now'), { black: L0('ดำ', 'Black', '#2B2624'), dark: L0('น้ำตาลเข้ม', 'Dark brown', '#5A3A28'), light: L0('น้ำตาลอ่อน', 'Light brown', '#A87B54'), blonde: L0('บลอนด์', 'Blonde', '#DDBF8A'), red: L0('แดงหรือส้ม', 'Red or copper', '#A5492F'), fashion: L0('สีแฟชั่น', 'Fashion colour', 'linear-gradient(135deg,#D9A7C7,#A9B8E0)') }],
    glasses: [L0('แว่นสายตา', 'Glasses'), { yes: L0('ใส่', 'I wear them'), no: L0('ไม่ใส่', 'I do not') }],
  };
  const me = () => { let c = {}; try { c = CUSTOMER.prefs || {}; } catch (_e) { /**/ } return { face: FACE[c.face] ? c.face : '', ...Object.fromEntries(Object.keys(ASK).map(k => [k, ASK[k][1][c[k]] ? c[k] : ''])) }; };
  const myLen = () => me().hair_len || savedLen();
  let mine = {};
  function fields() {
    mine = me();
    const chip = (k, v, o) => `<button type="button" class="prefchip${mine[k] === v ? ' on' : ''}" aria-pressed="${mine[k] === v}" onclick="LloopHair.pick('${k}','${v}',this)">${o[2] ? `<i class="hairdot" style="background:${o[2]}"></i>` : ''}${L(o[0], o[1])}</button>`;
    return `<div class="hairface"><h4>${L('ทรงหน้า', 'Face shape')}</h4><p>${L('ใส่ทรงหน้า ระบบจะเลือกเครื่องประดับให้ได้ดีขึ้น', 'Add your face shape for better picks')}</p>
      <div>${Object.entries(FACE).map(([k, f]) => `<button type="button" aria-pressed="${mine.face === k}" onclick="LloopHair.pick('face','${k}',this)">${pic('acc/f-' + k, '', true)}<span>${L(f[0], f[1])}</span></button>`).join('')}</div></div>
      ${Object.entries(ASK).map(([k, [t, o]]) => `<div class="prefsec"><div class="preflabel">${L(t[0], t[1])}</div><div class="prefchips">${Object.entries(o).map(([v, x]) => chip(k, v, x)).join('')}</div></div>`).join('')}`;
  }
  function pick(k, v, el) {
    mine[k] = mine[k] === v ? '' : v;
    [...el.parentNode.children].forEach(b => { const on = b === el && !!mine[k]; b.setAttribute('aria-pressed', on); if (b.classList.contains('prefchip')) b.classList.toggle('on', on); });
  }
  const pic = (src, alt, lazy) => `<img src="media/${src}.webp" alt="${alt}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
  const img = (s, lazy, metal) => pic((s.group ? 'acc/' : 'hair/') + s.key + (s.m && metal === 's' ? '-s' : ''), L(s.th, s.en), lazy);
  const shade = (s, metal) => { const v = metal === 's'; return !s.m ? '' : s.m === 2 ? (v ? L('อะไหล่สีเงิน', 'Silver hardware') : L('อะไหล่สีทอง', 'Gold hardware')) : /glasses|clear/.test(s.group) ? (v ? L('กรอบสีเงิน', 'Silver frame') : L('กรอบสีทอง', 'Gold frame')) : v ? L('สีเงิน', 'Silver') : L('สีทอง', 'Gold'); };
  let st = null;   // { r, dress, tab, len, use, face, all }
  const items = () => { if (st.tab === 'hair') return rank(st.dress, st.len, st.use); const a = accFor(st.dress, st.use, me(), st.set); return [...a.top, ...Object.values(a.more).flat(), ...braFor(st.dress, st.dress.room).list]; };

  // ตัวอย่างบนการ์ดออเดอร์ที่จ่ายแล้ว: ทรงผม 2 เครื่องประดับ 2
  function strip(r) {
    if (!paid(r)) return '';
    const d = dressOf(r), use = useOf(d, r.occasion), a = accFor(d, use, me());
    const tiles = [...rank(d, myLen(), use).slice(0, 2), a.top.find(x => x.group === 'ear'), a.top.find(x => x.group === 'bag')];
    return `<div class="ohair">
      <button type="button" class="ohair-h" onclick="LloopHair.open('${r.rental_id}')"><b>${L('แต่งลุค', 'Style it')}</b><i>${L('ดูทั้งหมด', 'See all')}</i></button>
      <div class="ohair-r">${tiles.map(s => `<button type="button" onclick="LloopHair.open('${r.rental_id}','${s.group ? 'acc' : 'hair'}')">${img(s, true, a.metal)}</button>`).join('')}</div>
    </div>`;
  }
  function open(id, tab) {
    const r = _myRentals.find(x => x.rental_id === id), o = document.getElementById('hairOverlay'); if (!paid(r) || !o) return;
    const dress = dressOf(r);
    st = { r, dress, tab: tab === 'acc' ? 'acc' : 'hair', len: myLen(), use: useOf(dress, r.occasion), set: '', all: false };
    draw(); document.getElementById('hairSheet').scrollTop = 0;
    o.classList.add('open'); document.body.style.overflow = 'hidden';
    window.analyticsTrack?.('hair_open', { item_id: r.code, use: st.use, tab: st.tab });
  }
  function close() {
    document.getElementById('hairOverlay').classList.remove('open'); zoom(null); st = null;
    if (!document.getElementById('ordersOverlay').classList.contains('open')) document.body.style.overflow = '';
  }
  // ใต้รูปมีแค่ชื่อสั้น ๆ สีและรายละเอียดดูจากรูป หรือแตะดูรูปใหญ่ · ป้ายบนรูปเป็นอังกฤษทั้งสองภาษา
  const brief = s => (lang === 'en' ? s.en : s.th.replace(/ (สี|กรอบ|หัว).*$/, '').replace(/^สร้อย(?=จี้)/, ''));
  const tag = (t, c) => `<u class="hairtag${c ? ' ' + c : ''}">${t}</u>`;
  const tile = (s, i, lazy) => { const a = s.group && s.group !== 'bra' && st.acc; return `<button type="button" onclick="LloopHair.zoom(${i})"><span>${img(s, lazy, metalOf(st.dress, st.use))}<small>${a && !a.need(s) ? tag('Optional') : ''}${s.kr ? tag('Korea') : ''}${s.padCm ? tag(s.padCm + ' cm', 'cm') : ''}</small></span><b>${brief(s)}</b></button>`; };
  const more = t => `<button type="button" class="hairmore" onclick="LloopHair.set('all',true)">${t}</button>`;
  function hairBody() {
    const list = items(), show = st.all ? list : list.slice(0, 6);
    return `<div class="hairgrid">${show.map((s, i) => tile(s, i, i > 5)).join('')}</div>
      ${st.all || list.length <= 6 ? '' : more(L('ดูเพิ่ม', 'More'))}`;
  }
  function accBody() {
    const all = items(), a = st.acc = accFor(st.dress, st.use, me(), st.set), b = braFor(st.dress, st.dress.room), rest = Object.values(a.more).flat().length;
    return `<p class="hairmetal">${a.metal === 's' ? L('สีเงินทั้งลุค', 'All silver') : L('สีทองทั้งลุค', 'All gold')}</p>
      <div class="hairgrid">${a.top.map((s, i) => tile(s, i, i > 2)).join('')}</div>
      ${st.all ? GROUP.map(([g, th, en]) => (a.more[g] ? `<h4 class="hairsec">${L(th, en)}</h4><div class="hairgrid">${a.more[g].map(s => tile(s, all.indexOf(s), true)).join('')}</div>` : '')).join('') : rest ? more(L('ดูเพิ่ม', 'More')) : ''}
      <h4 class="hairsec bra">${L('บรา', 'Bra')}</h4>
      <p class="hairmetal">${b.pad ? L(`เสริม ${b.pad} ซม. ช่วงอกพอดีสวย`, `Add ${b.pad} cm for a lovely fit`) : L(...b.color)}</p>
      <div class="hairgrid">${b.list.map((s, i) => tile(s, all.length - b.list.length + i, true)).join('')}</div>`;
  }
  function draw() {
    if (!setsOf(st.dress, st.use).includes(st.set)) st.set = setsOf(st.dress, st.use)[0];
    const { r, dress, tab } = st;
    const seg = (k, opts) => `<div class="hairseg">${opts.map(([v, t]) => `<button type="button" aria-pressed="${st[k] === v}" onclick="LloopHair.set('${k}','${v}')">${t}</button>`).join('')}</div>`;
    document.getElementById('hairSheet').innerHTML = `
      <div class="hairx"><button class="close" onclick="LloopHair.close()" aria-label="${L('ปิด', 'Close')}">×</button></div>
      <div class="hairtop">
        <span class="othumb" style="${orderThumb(r)}"></span>
        <h3>${esc(r.name || '')}</h3>
      </div>
      <div class="hairtab">${[['hair', L('ทรงผม', 'Hair')], ['acc', L('เครื่องประดับ', 'Accessories')]].map(([v, t]) => `<button type="button" aria-pressed="${tab === v}" onclick="LloopHair.set('tab','${v}')">${t}</button>`).join('')}</div>
      <div class="hairopt${[tab === 'acc' || !me().hair_len, usesOf(dress).length > 1].filter(Boolean).length < 2 ? ' one' : ''}">${usesOf(dress).length > 1 ? seg('use', [['E', L('ไปงาน', 'Event')], ['T', L('ไปเที่ยว', 'Day out')]]) : ''}${tab === 'acc' || me().hair_len ? '' : seg('len', [['long', L('ผมยาว', 'Long hair')], ['short', L('ผมสั้น', 'Short hair')]])}${tab === 'acc' ? seg('set', setsOf(dress, st.use).map(x => [x, L(...SET[x])])) : ''}</div>
      ${tab === 'hair' ? hairBody() : accBody()}`;
  }
  function set(k, v) {
    if (!st) return;
    st[k] = v; if (k !== 'all') st.all = false; if (k === 'use') st.set = '';
    const key = k === 'len' && LEN_KEY;
    if (key) { try { v ? localStorage.setItem(key, v) : localStorage.removeItem(key); } catch (_e) {} if (typeof drawOrders === 'function' && _ordersData) drawOrders(); }
    draw();
  }
  // ดูรูปใหญ่ เลื่อนซ้ายขวาได้ · ทรงผมไว้ยื่นให้ช่างดู พร้อมขนาดแกนม้วน
  function zoom(i) {
    const v = document.getElementById('hairView'); if (!v) return;
    if (i == null || !st) { v.classList.remove('open'); v.innerHTML = ''; return; }
    const list = items(), s = list[(i + list.length) % list.length], k = list.indexOf(s), c = CURL[s.key], g = s.group, metal = metalOf(st.dress, st.use);
    const b = g === 'bra' && braFor(st.dress, st.dress.room), sub = b ? (s.padCm ? L(`เสริมหนา ${s.padCm} ซม.`, `${s.padCm} cm padding`) : s.key === b.list[0].key ? L(...b.why) : '') : g ? [shade(s, metal), st.acc && s.key === st.acc.match && L('เข้ากับสีชุด', 'Matches the dress')].filter(Boolean).join(' · ') : L('โชว์รูปนี้ให้ช่างทำผมดูได้เลย', 'Show this to your hairstylist');
    v.innerHTML = `<div class="hairbig"><button class="close" onclick="LloopHair.zoom(null)" aria-label="${L('ปิด', 'Close')}">×</button>
      ${img(s, false, metal)}
      <div class="hairnav"><button type="button" onclick="LloopHair.zoom(${k - 1})" aria-label="${L('ก่อนหน้า', 'Previous')}">‹</button>
        <div><b>${L(s.th, s.en)}</b>${c ? `<u>${L('แกนม้วน ' + (c.map ? c[0] : c) + ' มม.', (c.map ? c[1] : c) + ' mm curling barrel')}</u>` : ''}<i>${sub}</i></div>
        <button type="button" onclick="LloopHair.zoom(${k + 1})" aria-label="${L('ถัดไป', 'Next')}">›</button></div></div>`;
    v.classList.add('open');
  }
  // ปุ่มในไลน์ ?go=hair&c=รหัส (จ่ายด้วยเครดิตจะมาเป็น n=ชื่อชุด · t=acc เปิดแท็บเครื่องประดับ): เปิดได้เฉพาะชุดที่จ่ายแล้วของตัวเอง ไม่เจอก็ไปหน้าออเดอร์
  async function fromLink(code, name, tab) {
    if (!requireCustomer('hair')) return;
    await openOrders();
    const low = v => String(v || '').trim().toLowerCase(), r = _myRentals.filter(paid).find(x => (code ? low(x.code) === low(code) : !name || low(x.name) === low(name)));
    if (r) open(r.rental_id, tab);
  }
  document.addEventListener('click', e => { if (e.target.id === 'hairOverlay') close(); else if (e.target.id === 'hairView') zoom(null); });
  window.LloopHair = { strip, open, close, set, zoom, fromLink, fields, pick, prefs: () => ({ ...mine }) };
})();
