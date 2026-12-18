// ตรวจว่าทุกชุดได้ลุคครบและไม่ขัดเกณฑ์ใน docs/styling-rules.md · รัน: node tools/check-looks.cjs · เพิ่มชุดหรือของใหม่แล้วต้องขึ้นว่า ผ่าน
const fs=require('fs'),R=require('path').join(__dirname,'..')+'/',H=require(R+'hair.js');let bad=0,n=0;const used=new Set();
const has=k=>fs.existsSync(R+'media/acc/'+k+'.webp');const F=['',...Object.keys(H.FACE)],T={...H.DRESS};
for(const c of [...Object.keys(T),'any'])for(const use of H.usesOf(H.look(c)))for(const set of H.setsOf(H.look(c),use))for(const face of F)for(const glasses of ['','yes','no'])for(const hair_color of ['','black','blonde']){
 const d=H.look(c),a=H.accFor(d,use,{face,glasses,hair_color},set),all=[...a.top,...Object.values(a.more).flat()];n++;
 if(a.top.some((x,i)=>i&&a.need(x)&&!a.need(a.top[i-1]))){bad++;console.log('ลำดับ',c)}
 const st=new Set(all.filter(x=>x.stone&&!(set==='k'&&x.stone==='n')).map(x=>x.stone));if(st.size>1){bad++;console.log('ปนแนว',c,use,set)}
 for(const x of all){used.add(x.key);if(x.only&&x.only!==a.metal||!has(x.key+(x.m&&a.metal==='s'?'-s':''))){bad++;console.log('โลหะหรือรูป',c,use,x.key)}}
 for(const g of ['ear','bag','shoe'])if(!a.top.some(x=>x.group===g)){bad++;console.log('ขาด',c,use,set,g)}
 for(const x of a.top){const m=/ear|bag|shoe|ring|clip|glasses/.test(x.group)?4:x.group==='clear'?1:2,q=1+(a.more[x.group]||[]).length;if(q<m){bad++;console.log('ตัวเลือกน้อย',c,use,set,x.group,q)}}
 if(!a.top.some(x=>x.key===a.match)){bad++;console.log('กระเป๋าไม่ใช่ใบเข้าสี',c,use,a.match)}
 if(use==='T'&&set==='k'&&!a.top.some(x=>x.stone==='k')){bad++;console.log('ไม่ชิค',c)}
 if(use==='E'&&!a.top.some(x=>x.group==='ring')){bad++;console.log('ไม่มีแหวน',c)}
 if((glasses==='yes')!==a.top.some(x=>x.group==='clear')){bad++;console.log('แว่น',c)}
 if(!face&&!glasses&&!hair_color&&set===a.sets[0])console.log(c,d.tone,d.type,use,a.metal,H.SET[set][0],'|',a.top.map(x=>(a.need(x)?'':'(ไม่จำเป็น) ')+x.th).join(' · '),'| อื่น',Object.values(a.more).flat().length)}
for(const c in T)for(const l of ['short','mid','long'])for(const u of H.usesOf(H.look(c)))if(H.rank(H.look(c),l,u).length<6){bad++;console.log('ทรงผมน้อย',c,l,u)}
console.log('ไม่เคยถูกใช้:',H.ACC.filter(x=>!used.has(x.key)).map(x=>x.key).join(' ')||'ไม่มี','| ทั้งหมด',H.ACC.length);console.log(bad?'ไม่ผ่าน '+bad:'ผ่าน',n,'แบบ');
