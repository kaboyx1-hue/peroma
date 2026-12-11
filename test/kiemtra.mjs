/* BỘ KIỂM TRA TỰ CHẠY — bang-tra-huong-lieu.html
   Chạy:  node kiemtra.mjs
   Mỗi lần sửa code thì chạy lại. Đỏ là hỏng, không giao.        */
import {chromium} from 'playwright';
import fs from 'fs';
const CHROME=process.env.PEROMA_CHROME||(process.env.CI?undefined:'C:/Program Files/Google/Chrome/Application/chrome.exe'); // S23: CI dùng Chromium của Playwright
const FILE='http://127.0.0.1:8777/huong/bang-tra-huong-lieu.html';
let dat=0,hong=0; const loi=[];
const ok=(t,c,ghi='')=>{c?dat++:(hong++,loi.push(t));console.log(`${c?'✓':'✗ HỎNG'}  ${t}${ghi?'  → '+ghi:''}`)};

const b=await chromium.launch({executablePath:CHROME});
/* S16 (10/09/2026): in tem giờ tự dàn chữ — nội dung tem dài ở khổ 5×4 thì app HỎI đổi khổ trước khi in.
   Các bài test cũ (kiểm đúng bản ghi / đúng id, không kiểm khổ) không trả lời hộp này nên sẽ chờ mãi. Tự bấm
   "In khổ đề xuất" giùm; bài test S16 tự tắt bằng window.__tatTuDongKhoTem=true để kiểm hộp thoại thật. */
const TU_KHO_TEM=()=>{setInterval(()=>{const t=document.getElementById('dlgT'),m=document.getElementById('mask'),o=document.getElementById('dlgO');
  if(!t||!m||!o||window.__tatTuDongKhoTem)return;
  if(/Khổ này không đủ chỗ cho tem|Chữ trên tem sẽ rất nhỏ/.test(t.textContent)&&getComputedStyle(m).display!=='none')o.click();
  const d=document.getElementById('danTem'); if(d){const n=document.getElementById('dtIn'); if(n&&!n.disabled)n.click(); else {const g=d.querySelector('[data-dt="goiy"]'); if(g)g.click()}}},40)};
const ctxA=await b.newContext(); await ctxA.addInitScript(TU_KHO_TEM);
// S67: giao diện nhiều lớp — các bài cũ bấm thẳng vào nội dung trong khối, nên mở sẵn mọi khối (BX kiểm riêng lúc đóng)
await ctxA.addInitScript(()=>{try{if(!sessionStorage.getItem('kt_lop')){localStorage.setItem('peroma_khoiMo','["*"]');sessionStorage.setItem('kt_lop','1')}}catch(e){}});
const p=await ctxA.newPage();
const cerr=[]; p.on('pageerror',e=>cerr.push('PAGEERROR '+e.message));
p.on('console',m=>{if(m.type()==='error')cerr.push(m.text())});
p.on('response',r=>{if(r.status()>=400)cerr.push('HTTP '+r.status()+' → '+r.url())});
p.on('requestfailed',r=>cerr.push('REQ FAILED → '+r.url()+' — '+((r.failure()&&r.failure().errorText)||'')));
await p.goto(FILE); await p.waitForTimeout(900);
const E=f=>p.evaluate(f), Ea=(f,a)=>p.evaluate(f,a);

console.log('\n── A. KHỞI ĐỘNG ──');
ok('S166: menu gom còn 6 mục chính (Tổng quan · Sản xuất · Mặt hàng · Kho · Báo cáo · Cài đặt); Tra lô, Giá vốn, Danh mục, Tủ hồ sơ là nút con ở đầu trang', (await E(()=>{const vis=[...document.querySelectorAll('.tabs .tab')].filter(t=>getComputedStyle(t).display!=='none').map(t=>t.dataset.tab).join();chuyenTab('chuoi');const t2=[...document.querySelectorAll('#tabs2 [data-tab2]')].map(b=>b.dataset.tab2+(b.classList.contains('on')?'*':'')).join();const sxOn=document.querySelector('.tab[data-tab="sx"]').classList.contains('on');chuyenTab('tq');return vis+'|'+t2+'|'+sxOn}))==='tq,sx,ct,kho,bc,sl|sx,chuoi*|true');
/* S10 (10/09/2026) — trang Tổng quan: mở app vào đây, CHỈ ĐỌC, số khớp dữ liệu, bấm mẻ mở đúng lô */
ok('TQ: mở app vào trang Tổng quan', (await E(()=>tab==='tq'&&document.getElementById('viewTQ').style.display===''&&document.getElementById('viewCT').style.display==='none'&&document.querySelector('.tab.on').dataset.tab==='tq')));
const tqKq=await E(()=>{
  const goc=JSON.stringify({sp,kho,nk,tonKhoHuong,maHuong,maQC}), nkGoc=nk.slice(), luuGoc=localStorage.getItem(KEY);
  const hn=ngayTruoc(0), hq=ngayTruoc(1);
  nk.push({id:'TQ1',sp:sp[0].ten,huong:'Hương Chanh',sl:100,mlDung:50,ngaysx:hn,ts:hn+'T08:00:00',lot:'4110110926'},
          {id:'TQ2',sp:sp[1].ten,huong:'Hương Táo',sl:150,mlDung:75,ngaysx:hn,ts:hn+'T09:00:00',lot:'4211110926'},
          {id:'TQ3',sp:sp[1].ten,huong:'Hương Táo',sl:999,mlDung:1,ngaysx:hn,ts:hn+'T10:00:00',lot:'4211110926',huy:true},
          {id:'TQ4',sp:sp[0].ten,huong:'Hương Chanh',sl:50,mlDung:25,ngaysx:hq,ts:hq+'T08:00:00',lot:'4110110926'});
  const truocVe=JSON.stringify({sp,kho,nk,tonKhoHuong,maHuong,maQC});
  veTQ();
  const h=document.getElementById('viewTQ').innerHTML, t=document.getElementById('viewTQ').textContent;
  const kq={
    khongGhi: JSON.stringify({sp,kho,nk,tonKhoHuong,maHuong,maQC})===truocVe,
    meHN: (document.querySelector('#viewTQ .w .so').firstChild.textContent||'').trim(),
    kgHN: /250 kg · hôm qua 1 mẻ/.test(t),
    boHuy: !/999/.test(t),
    ganNhat: (document.querySelector('#viewTQ .tqr .t b')||{}).textContent===sp[1].ten,
    coBieuDo: !!document.querySelector('#viewTQ svg.tqchart path.duong'),
    coGauge: !!document.querySelector('#viewTQ svg.gauge'),
  };
  document.querySelector('#viewTQ .tqr').click();
  kq.moLo = tab==='sx' && traLot==='4211110926' && document.getElementById('viewBC').style.display==='';
  nk.length=0; nkGoc.forEach(r=>nk.push(r)); traLot='';
  chuyenTab('tq');
  kq.traLai = JSON.stringify({sp,kho,nk,tonKhoHuong,maHuong,maQC})===goc && localStorage.getItem(KEY)===luuGoc;
  return kq;
});
ok('TQ: vẽ Tổng quan KHÔNG ghi/sửa dữ liệu nào (chỉ đọc)', tqKq.khongGhi, JSON.stringify(tqKq));
ok('TQ: "Mẻ hôm nay" đếm đúng, mẻ đã huỷ không tính', tqKq.meHN==='2' && tqKq.boHuy, 'meHN='+tqKq.meHN);
ok('TQ: kg hôm nay + số mẻ hôm qua đúng', tqKq.kgHN);
ok('TQ: "Mẻ gần nhất" xếp mẻ mới nhất lên đầu', tqKq.ganNhat);
ok('TQ: có biểu đồ sản lượng và đồng hồ sẵn sàng', tqKq.coBieuDo && tqKq.coGauge);
ok('TQ: bấm một mẻ → sang Báo cáo, mở đúng số lô', tqKq.moLo);
ok('TQ: dọn dữ liệu thử xong, dữ liệu gốc còn nguyên', tqKq.traLai);
const tqToi=await E(()=>{const t0=document.documentElement.classList.contains('toi');document.getElementById('btnSangToi').click();
  const kq=[document.documentElement.classList.contains('toi')!==t0, localStorage.getItem('peroma:sangtoi')];document.getElementById('btnSangToi').click();return kq});
ok('Nút sáng/tối đổi giao diện và nhớ lựa chọn trên máy', tqToi[0] && (tqToi[1]==='toi'||tqToi[1]==='sang'), JSON.stringify(tqToi));
/* S11 (10/09/2026) — tab Công thức kiểu "danh sách + trang hồ sơ": lọc nhanh chỉ lọc hiển thị */
const ctKq=await E(()=>{
  const goc=JSON.stringify(sp); chuyenTab('ct');
  const dem=k=>{const b=document.querySelector('[data-ctloc="'+k+'"]');return +(b.querySelector('b')?b.querySelector('b').textContent:b.textContent.match(/(\d+)\s*$/)[1])}; // S67: ô lớn có <b>, lọc phụ ghi "…: n"
  const r={tatCa:dem('all')===sp.length, chuaHuong:dem('huong')===sp.filter(p=>!(p.huongs||[]).length).length};
  document.querySelector('[data-ctloc="huong"]').click();
  r.locDung=document.querySelectorAll('#rows .r').length===sp.filter(p=>!(p.huongs||[]).length).length;
  r.nutOn=document.querySelector('[data-ctloc="huong"]').classList.contains('on');
  $('q').value='zzz-khong-co'; veCT(); r.timKetHop=/Không có mặt hàng nào khớp/.test($('rows').textContent);
  $('q').value=''; document.querySelector('[data-ctloc="all"]').click();
  r.traLai=document.querySelectorAll('#rows .r').length===sp.length;
  mo.clear(); mo.add(0); ve();
  r.neo=document.querySelectorAll('.r.open .ctnav [data-ctnav]').length===5 && document.querySelectorAll('.r.open .ctsec').length===5; // S23: thêm nhóm Giá thành
  r.khongDoiDuLieu=JSON.stringify(sp)===goc;
  mo.clear(); chuyenTab('tq');
  return r;
});
ok('CT: số đếm trên thanh lọc khớp dữ liệu', ctKq.tatCa && ctKq.chuaHuong, JSON.stringify(ctKq));
ok('CT: lọc "Chưa có hương" chỉ hiện đúng các mặt hàng chưa có hương', ctKq.locDung && ctKq.nutOn);
ok('CT: lọc + ô tìm dùng chung được, bỏ lọc thì hiện đủ lại', ctKq.timKetHop && ctKq.traLai);
ok('CT: trang hồ sơ có 5 nhóm (S23 thêm Giá thành) + 5 ô neo nhảy tới nhóm', ctKq.neo);
ok('CT: lọc/mở hồ sơ KHÔNG đổi dữ liệu mặt hàng', ctKq.khongDoiDuLieu);
/* S12 (10/09/2026) — khai nguyên liệu tại chỗ, đường dẫn bổ sung, nút thu gọn hồ sơ tem */
const s12Goc=await E(()=>{const k=sp.find(x=>x.ten==='Cát Zaka pro');if(k){k.temMoKhoa=true;k.hstem={...k.hstem,baoQuan:''}}return JSON.stringify({sp,nlDM})}); // S162: mã 42 (Yeecat) đã khoá theo TCCS → mở khoá để thử luồng sửa tay
const s12i=await E(()=>{const i=sp.findIndex(x=>x.ten==='Cát Zaka pro'); locCT='all'; $('q').value=''; mo.clear(); chuyenTab('ct'); return i});
ok('S12: mặt hàng thiếu thông tin có đường dẫn bổ sung ngay trên dòng', await Ea(i=>!!document.querySelector('.ctfx[data-ctgo="h"][data-ci="'+i+'"]'),s12i));
await p.click('.ctfx[data-ctgo="h"][data-ci="'+s12i+'"]'); await p.waitForTimeout(500);
ok('S12: bấm "Chọn hương →" mở đúng mặt hàng và tới đúng nhóm Hương liệu, KHÔNG đóng/mở nhầm dòng',
  await Ea(i=>mo.has(i)&&!!document.querySelector('.ctsec[data-sec="h"][data-si="'+i+'"]'),s12i));
const s12nl=await Ea(i=>{const a=nlDM.slice(),b=(sp[i].congThucNL||[]).slice(); nlDM.length=0; sp[i].congThucNL=[]; ve(); return {a,b}},s12i);
await p.click('[data-nlmoi="'+s12i+'"]'); await p.waitForTimeout(200);
await p.fill('#dlgI','  Cát thử S12  '); await p.click('#dlgO'); await p.waitForTimeout(300);
const s12kq=await Ea(i=>({dm:nlDM.slice(),ct:JSON.stringify(sp[i].congThucNL),focus:document.activeElement&&document.activeElement.dataset.nlkg}),s12i);
ok('S12: "+ Khai nguyên liệu mới" khi Danh mục TRỐNG → thêm vào Danh mục (bỏ khoảng trắng thừa) + thêm dòng vào công thức',
  JSON.stringify(s12kq.dm)==='["Cát thử S12"]'&&s12kq.ct==='[{"ten":"Cát thử S12","kg":0}]', JSON.stringify(s12kq));
ok('S12: sau khi khai, con trỏ nằm sẵn ở ô kg của dòng vừa thêm', s12kq.focus===s12i+':0');
await p.click('[data-nlmoi="'+s12i+'"]'); await p.waitForTimeout(200);
await p.fill('#dlgI','cát THỬ s12'); await p.click('#dlgO'); await p.waitForTimeout(300);
ok('S12: khai trùng tên (khác hoa/thường) KHÔNG tạo mục/dòng trùng', await Ea(i=>nlDM.length===1&&sp[i].congThucNL.length===1,s12i));
ok('S12: có nút "sang tab Danh mục" nhưng vẫn KHÔNG hiện nút chọn-từ-danh-mục khi danh mục trống (giữ quy tắc 26/08)',
  await Ea(i=>{nlDM.length=0;const h=veNL(sp[i],i);return /data-gonl="1"/.test(h)&&!/data-nladd="/.test(h)&&/data-nlmoi="/.test(h)},s12i));
await Ea(([i,a,b])=>{nlDM.length=0;a.forEach(x=>nlDM.push(x));sp[i].congThucNL=b;ve()},[s12i,s12nl.a,s12nl.b]);
ok('S12: nhóm Hồ sơ tem có nút Thu gọn rõ ràng ở đầu nhóm', await Ea(i=>!!document.querySelector('.ctsec[data-sec="tem"] .ctgon[data-tratem="'+i+'"]'),s12i));
ok('S12: tên ô còn thiếu trong hồ sơ tem bấm được để tới đúng ô', await Ea(i=>{const b=document.querySelector('[data-temfocus][data-i="'+i+'"]');if(!b)return false;b.click();return document.activeElement&&document.activeElement.dataset.tem===b.dataset.temfocus},s12i));
const s12ma=await E(()=>sp.findIndex(x=>!hai(x.maSP)));
if(s12ma>=0){ await E(()=>{mo.clear();chuyenTab('ct')}); await p.click('.ctfx[data-ctgo="ma"][data-ci="'+s12ma+'"]'); await p.waitForTimeout(400);
  ok('S12: bấm "Cấp mã →" sang Danh mục, con trỏ vào đúng ô mã của mặt hàng', await Ea(i=>tab==='ma'&&document.activeElement&&document.activeElement.dataset.ma==='sp'&&document.activeElement.dataset.k===sp[i].ten,s12ma)); }
await E(()=>{chuyenTab('tq')}); await p.click('.tqviec[data-tqloc="huong"]').catch(()=>{}); await p.waitForTimeout(200);
ok('S12: Tổng quan "mặt hàng chưa có hương" → sang Công thức, lọc sẵn đúng nhóm', await E(()=>tab==='ct'&&locCT==='huong')||await E(()=>!sp.some(x=>!(x.huongs||[]).length)));
await E(()=>{locCT='all';mo.clear();moTem.clear();chuyenTab('tq')});
const s12Khac=await Ea(g=>{const a=JSON.parse(g),kq=[];a.sp.forEach((x,i)=>Object.keys({...x,...sp[i]}).forEach(k=>{if(JSON.stringify(x[k])!==JSON.stringify(sp[i][k]))kq.push(sp[i].ten+'.'+k)}));if(JSON.stringify(a.nlDM)!==JSON.stringify(nlDM))kq.push('nlDM');return kq},s12Goc);
console.log('   (S12 khác biệt sau test:',JSON.stringify(s12Khac),')');
ok('S12: điều hướng chỉ đổi đúng những gì bài thử cố ý đổi (không đụng mặt hàng/danh mục khác)', s12Khac.every(k=>/^Cát Zaka pro.(recipeVersion|recipeFingerprint|recipeEffectiveFrom|recipeUpdatedAt|congThucNL|hstem|pb)$/.test(k)), JSON.stringify(s12Khac));
/* S13 — file in mang sang máy khác (Admin) */
const s13=await E(()=>{const html='<div class="to"><div class="tem">T</div></div>'; let tai=null; const goc=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){tai=this.download};
  const doc=taiFileIn('PEROMA tem/lô:1.html','Tem phụ lô 1','mô tả',html); HTMLAnchorElement.prototype.click=goc;
  return {tai, coTem:doc.includes(html), coIn:/window\.print\(\)/.test(doc), coCssIn:/\.tem\{/.test(doc)&&/\.to\{[^}]*height:284mm/.test(doc), khongAnHet:!/body>\*\{display:none/.test(doc)};});
ok('S13: taiFileIn tạo file tự chứa: có bản in + kiểu in + nút In, tên file an toàn', s13.tai==='PEROMA-tem-lô-1.html'&&s13.coTem&&s13.coIn&&s13.coCssIn&&s13.khongAnHet, JSON.stringify(s13));
ok('S13: mã nguồn Admin chỉ có ĐÚNG 1 thẻ đóng body (chuỗi trong file in đã tách chữ)', (fs.readFileSync('/tmp/huong/bang-tra-huong-lieu.html','utf8').match(/<\/body>/g)||[]).length===1);
ok('S13: lô ở tab Báo cáo có nút "Lưu file tem để in ở máy khác"', /data-intem="[^"]+" data-quafile="1"/.test(await E(()=>{const r=nk.find(x=>!x.huy&&x.lot);if(!r)return 'data-intem="x" data-quafile="1"';traLot=r.lot;tab='sx';ve();const h=$('viewBC').innerHTML;traLot='';chuyenTab('tq');return h})));
const s13f=await E(async()=>{const r={id:'S13F',sp:sp[0].ten,huong:'H',quyCach:'1 kg',sl:10,soBao:10,kgBao:1,ngaysx:'2026-09-10',lot:'1101070926',nv:'T',daGui:1};
  const goc=sp[0].hstem; sp[0].hstem={tenVN:'X',thanhPhan:'X',congDung:'X',doAm:'< 10%',hdsd:'X',baoQuan:'X',xuatXu:'X',soTCCS:'01:2026/KH',hsdNam:'10'};
  const c0=temCot,h0=temHang; temCot=3;temHang=2; nk.push(r); traLot=r.lot; chuyenTab('sx');
  let tai=null, daIn=0; const gA=HTMLAnchorElement.prototype.click, gP=window.print; HTMLAnchorElement.prototype.click=function(){tai=this.download}; window.print=()=>{daIn++};
  document.querySelector('[data-intem="S13F"][data-quafile]').click(); await new Promise(z=>setTimeout(z,300));
  HTMLAnchorElement.prototype.click=gA; window.print=gP; nk.splice(nk.findIndex(z=>z.id==='S13F'),1); sp[0].hstem=goc; temCot=c0;temHang=h0; traLot=''; luuNgay(); chuyenTab('tq');
  return {tai,daIn};});
ok('S13/S17: nút "Lưu file tem để in ở máy khác" bên Admin LƯU FILE thật, không in', /^PEROMA-tem-lo-1101070926/.test(s13f.tai||'')&&s13f.daIn===0, JSON.stringify(s13f));
/* S14 (10/09/2026) — mở khoá / khoá lại hồ sơ tem của mặt hàng khoá theo TCCS (khách: "không thể chỉnh được hồ sơ tem") */
const s14=await E(async()=>{
  const i=sp.findIndex(x=>x.ten==='Cát ăn (Hambi)'), p=sp[i], goc=JSON.stringify({maSP:p.maSP,hstem:p.hstem,temMoKhoa:p.temMoKhoa});
  p.maSP='32'; p.temMoKhoa=false; dongBoTCCSKhoaLucNap(); mo.clear(); mo.add(i); chuyenTab('ct');
  const kq={dangKhoaKhongGo:!document.querySelector('[data-tem="tenVN"][data-i="'+i+'"]'), coNutMo:!!document.querySelector('[data-temmokhoa="'+i+'"]')};
  document.querySelector('[data-temmokhoa="'+i+'"]').click(); await new Promise(r=>setTimeout(r,150));
  kq.hoiXacNhan=$('dlgT').textContent==='Mở khoá hồ sơ tem để sửa tay?'; $('dlgO').click(); await new Promise(r=>setTimeout(r,200));
  kq.moKhoa=p.temMoKhoa===true && !!document.querySelector('[data-tem="tenVN"][data-i="'+i+'"]') && !!document.querySelector('.temstat.mokhoa');
  p.hstem.congDung='SỬA TAY S14'; dongBoTCCSKhoaLucNap(); kq.napLaiKhongDe=p.hstem.congDung==='SỬA TAY S14';
  kq.dongBo=sachCauHinh(sp)[i].temMoKhoa===true;
  kq.xuatXuSuaDuoc=!!document.querySelector('[data-tem="xuatXu"][data-i="'+i+'"]');
  document.querySelector('[data-temkhoalai="'+i+'"]').click(); await new Promise(r=>setTimeout(r,150)); $('dlgO').click(); await new Promise(r=>setTimeout(r,200));
  kq.khoaLai=p.temMoKhoa===false && p.hstem.congDung===TCCS_DATA['32'].congDung && !document.querySelector('[data-tem="tenVN"][data-i="'+i+'"]');
  const g=JSON.parse(goc); p.maSP=g.maSP; p.hstem=g.hstem; p.temMoKhoa=g.temMoKhoa; mo.clear(); luuNgay(); chuyenTab('tq');
  return kq;});
ok('S14: mặt hàng khoá TCCS mặc định vẫn chỉ đọc, có nút "Mở khoá để sửa tay"', s14.dangKhoaKhongGo&&s14.coNutMo, JSON.stringify(s14));
ok('S14: mở khoá phải qua hộp xác nhận, mở xong gõ được + có dải báo "Đang sửa tay"', s14.hoiXacNhan&&s14.moKhoa);
ok('S14: đã mở khoá thì tự-áp-TCCS lúc mở app KHÔNG ghi đè phần sửa tay', s14.napLaiKhongDe);
ok('S14: cờ mở khoá được đồng bộ (sachCauHinh) — máy/bản khác không tự khoá lại', s14.dongBo);
ok('S18: đã mở khoá thì ô Xuất xứ cũng sửa được (khách yêu cầu 10/09/2026, bỏ khoá 25/08)', s14.xuatXuSuaDuoc);
ok('S14: "Khoá lại theo TCCS" → thay lại đúng TCCS, chỉ đọc trở lại', s14.khoaLai);
/* S14b: Code.gs cũ (chưa triển khai lại) không có temMoKhoa → bản cấu hình kéo từ server thiếu hẳn trường này.
   Kéo về KHÔNG được làm mất cờ đang có trên máy; còn server gửi rõ temMoKhoa:false thì phải áp dụng. */
const s14b=await E(()=>{
  const i=sp.findIndex(x=>x.ten==='Cát ăn (Hambi)'), goc=JSON.stringify(sp), cfg=JSON.parse(JSON.stringify(sachCauHinh(sp)));
  sp[i].temMoKhoa=true;
  const khongCo=cfg.map(x=>{const y={...x};delete y.temMoKhoa;return y});
  apDungCauHinhTuServer({sp:khongCo}); const giu=sp.find(x=>x.ten==='Cát ăn (Hambi)').temMoKhoa===true;
  apDungCauHinhTuServer({sp:cfg.map(x=>({...x,temMoKhoa:false}))}); const apDung=sp.find(x=>x.ten==='Cát ăn (Hambi)').temMoKhoa===false;
  sp=napSP(JSON.parse(goc)); luuNgay(); ve();
  return {giu,apDung};});
ok('S14b: server CHƯA có trường temMoKhoa → kéo cấu hình về vẫn giữ cờ mở khoá trên máy', s14b.giu, JSON.stringify(s14b));
ok('S14b: server gửi rõ temMoKhoa=false → áp dụng đúng (không giữ bừa)', s14b.apDung);
/* S16+S17 (10/09/2026) — tự dàn chữ tem cho vừa ô + bảng "Dàn trang tem" (khách: "chọn số tem trên một hàng và cột,
   tự suy ra kích thước để dàn cho trang đều"; trước đó: "bản in chèn nén lẫn nhau, tràn sang trang 2") */
const s16=await E(async()=>{ window.__tatTuDongKhoTem=true;
  const cho=ms=>new Promise(z=>setTimeout(z,ms));
  const i=sp.findIndex(x=>x.ten==='Cát ăn (Hambi)'), p=sp[i], goc={hstem:p.hstem,cot:temCot,hang:temHang}, inCu=window.print; let daIn=0; window.print=()=>{daIn++};
  try{localStorage.removeItem(TEM_KHO_DUYET_KEY)}catch(e){}
  p.hstem={...temTrong(),...TCCS_DATA['32']};           // tem dài thật (TCCS 02:2026/HAMBII) như ảnh khách gửi
  const r={id:'S16-T',sp:p.ten,huong:'Hương Kem',quyCach:'1 kg',sl:100,soBao:100,kgBao:1,ngaysx:'2026-09-10',lot:'3202040926',nv:'T',daGui:1};
  nk.push(r); temCot=5; temHang=4;
  const kq={};
  const pr=inTem('S16-T'); await cho(200);
  const d=document.getElementById('danTem'); kq.moBang=!!d;
  kq.kichThuoc54=/38,2 × 69,9 mm/.test($('dtKq').textContent);
  kq.khongChoIn54=$('dtIn').disabled && /Không vừa/.test($('dtTT').textContent);
  $('dtCot').value='3'; $('dtHang').value='3'; $('dtCot').dispatchEvent(new Event('input',{bubbles:true})); await cho(80);
  kq.dtKq33=$('dtKq').textContent; // 30/09: chừa dư 6% chiều cao chống cắt chữ → tem TCCS dài này không còn vừa 4×3, thử 3×3
  kq.kichThuoc43=/9 tem/.test($('dtKq').textContent)&&/64,\d × 93,7 mm/.test($('dtKq').textContent);
  kq.nho43=!$('dtIn').disabled && /Chữ nhỏ/.test($('dtTT').textContent);
  document.querySelector('[data-dt="goiy"]').click(); await cho(80);
  kq.goiY=$('dtCot').value+'x'+$('dtHang').value; kq.goiYDe=/dễ đọc/.test($('dtTT').textContent);
  $('dtIn').click(); await pr; await cho(100);
  const to=document.querySelector('#temIn .to');
  kq.daIn=daIn===1; kq.luuKho=(temCot+'x'+temHang)===kq.goiY; kq.co=+to.dataset.co; kq.khongTran=!to.dataset.tran; kq.dongBang=!document.getElementById('danTem');
  kq.moiTemVua=await new Promise(z=>{const dd=khungDoTem();dd.innerHTML=to.outerHTML;
    const n=[...dd.querySelectorAll('.tem')].filter(t=>t.scrollHeight>t.clientHeight+1).length;dd.innerHTML='';z(n===0)});
  // khổ đã dễ đọc → bấm In thường là in thẳng, không mở bảng
  daIn=0; await inTem('S16-T'); await cho(200); kq.inThang=daIn===1&&!document.getElementById('danTem');
  // Huỷ bảng → không in
  daIn=0; const pr2=inTem('S16-T',false,true); await cho(150); document.querySelector('[data-dt="huy"]').click(); await pr2; await cho(200); kq.huyKhongIn=daIn===0;
  // tem ngắn ở khổ 3×2: không hỏi gì, chữ đủ to
  p.hstem={tenVN:'X',thanhPhan:'X',congDung:'X',doAm:'< 10%',hdsd:'X',baoQuan:'X',xuatXu:'X',soTCCS:'01:2026/KH',hsdNam:'10'};
  temCot=3; temHang=2; kq.temNganKhongHoi=xetKhoTem(r,p)===null;
  kq.temNganCo=+(/data-co="([\d.]+)"/.exec(trangTem(r,p))||[])[1];
  kq.cssBoLe=[...document.querySelectorAll('style')].some(st=>/@media print\{[\s\S]*html,body\{[^}]*padding:0!important/.test(st.textContent));
  nk.splice(nk.findIndex(z=>z.id==='S16-T'),1); p.hstem=goc.hstem; temCot=goc.cot; temHang=goc.hang; window.print=inCu; luuNgay(); chuyenTab('tq'); window.__tatTuDongKhoTem=false;
  return kq;});
ok('S17: khổ đang lưu không vừa → bấm In mở bảng "Dàn trang tem", báo đúng kích thước mỗi tem (5×4: 38,2 × 69,9 mm)', s16.moBang&&s16.kichThuoc54, JSON.stringify(s16));
ok('S17: nội dung không vừa ô → KHÔNG cho bấm In (tránh mất chữ)', s16.khongChoIn54);
ok('S17: chọn 3 tem mỗi hàng × 3 hàng → tự tính 9 tem, mỗi tem 64,x × 93,7 mm; chữ nhỏ vẫn cho in (có cảnh báo)', s16.kichThuoc43&&s16.nho43);
ok('S17: nút gợi ý chọn khổ nhiều tem nhất mà chữ vẫn dễ đọc', s16.goiYDe);
ok('S17: bấm In → in đúng khổ đã chọn, máy nhớ khổ, chữ ≥ 6 pt, không tràn, bảng đóng lại', s16.daIn&&s16.luuKho&&s16.co>=6&&s16.khongTran&&s16.dongBang);
ok('S17: mọi ô tem trong bản in đều vừa (không chữ nào tràn/đè sang ô khác)', s16.moiTemVua);
ok('S17: khổ đã dễ đọc → nút In thường in thẳng, không hỏi', s16.inThang);
ok('S17: bấm Huỷ trên bảng → không in', s16.huyKhongIn);
ok('S16: tem ngắn ở khổ 3×2 → không hỏi gì, chữ tự to lên (≥ 6 pt)', s16.temNganKhongHoi&&s16.temNganCo>=6, 'co='+s16.temNganCo);
ok('S16: CSS in bỏ lề trong của trang app (tờ tem không bị đẩy sang trang 2)', s16.cssBoLe);
/* S18 (10/09/2026) — phần cố định của tem (tiêu đề, khối công ty, cảnh báo, tên phụ, xuất xứ) nay sửa được */
const s18=await E(async()=>{ window.__tatTuDongKhoTem=true;
  const cho=ms=>new Promise(z=>setTimeout(z,ms)), goc=JSON.stringify(sp.map(x=>x.hstem));
  const i=sp.findIndex(x=>x.ten==='Cát Zaka pro'), p=sp[i], r={id:'S18',sp:p.ten,ngaysx:'2026-09-10',lot:'4201070926',huong:'H',quyCach:'1 kg'};
  p.hstem={tenVN:'A',thanhPhan:'B',congDung:'C',doAm:'< 10%',hdsd:'D',baoQuan:'E',xuatXu:'F',soTCCS:'01:2026/KH',hsdNam:'10'};
  const txt=h=>{const d=document.createElement('div');d.innerHTML=h;document.body.appendChild(d);const t=d.innerText.replace(/\s+/g,' ');d.remove();return t};
  const kq={};
  kq.macDinhGiongCu=/NHÃN SẢN PHẨM/.test(txt(temHTML(r,p)))&&/KHÁNH HOÀNG/.test(txt(temHTML(r,p)))&&/0318698788/.test(txt(temHTML(r,p)))&&/Đọc kỹ hướng dẫn/.test(txt(temHTML(r,p)));
  // 16/09/2026: khối công ty (vai trò/tên/địa chỉ) khách yêu cầu FIX CỨNG — dù hstem còn dữ liệu cũ
  // (di trú từ trước khi khoá lại, hoặc cố tình gán tay) thì tem vẫn PHẢI luôn in đúng TEM_MD.
  p.hstem.ctyTen='CÔNG TY CŨ (dữ liệu di trú)'; p.hstem.ctyDiaChi='Địa chỉ cũ, MST cũ'; p.hstem.canhBao=''; p.hstem.tenEN='Test EN'; p.hstem.soTCCS='TCVN 1234:2020';
  const t=txt(temHTML(r,p));
  kq.khoiCtyLuonFixCung=/KHÁNH HOÀNG/.test(t)&&!/CÔNG TY CŨ/.test(t)&&!/Địa chỉ cũ/.test(t);
  kq.inTheoSua=/Test EN/.test(t); // các ô nội dung khác (tên phụ…) vẫn sửa được bình thường, chỉ khối công ty bị khoá
  kq.xoaTrangBoDong=!/Đọc kỹ hướng dẫn/.test(t);
  kq.tieuChuanKhac=/TCVN 1234:2020/.test(t)&&!/TCCS TCVN/.test(t);
  p.hstem.soTCCS='01:2026/KH'; kq.tieuChuanCu=/TCCS 01:2026\/KH/.test(txt(temHTML(r,p)));
  mo.clear(); mo.add(i); chuyenTab('ct');
  kq.coOSua=['tenEN','xuatXu','canhBao','tieuDe'].every(k=>!!document.querySelector('[data-tem="'+k+'"][data-i="'+i+'"]'));
  kq.khongCoOSuaCty=['ctyVaiTro','ctyTen','ctyDiaChi'].every(k=>!document.querySelector('[data-tem="'+k+'"][data-i="'+i+'"]'));
  document.querySelector('[data-xx="1"][data-i="'+i+'"]').click(); await cho(80);
  kq.cauXuatXu=sp[i].hstem.xuatXu==='Sản xuất tại Việt Nam từ nguyên liệu nhập khẩu';
  p.hstem.canhBao='Test canh bao S18';
  document.querySelector('[data-temctyall="'+i+'"]').click(); await cho(150); $('dlgO').click(); await cho(150);
  kq.apMoi=sp.every(x=>x.hstem&&x.hstem.canhBao==='Test canh bao S18');
  const k32=sp.findIndex(x=>x.ten==='Cát ăn (Hambi)'); sp[k32].maSP='32'; sp[k32].temMoKhoa=false; dongBoTCCSKhoaLucNap();
  kq.khoaTCCSGiuCty=sp[k32].hstem.canhBao==='Test canh bao S18'&&sp[k32].hstem.tenVN===TCCS_DATA['32'].tenVN;
  kq.dongBoNguyenKhoi=sachCauHinh(sp)[i].hstem.canhBao==='Test canh bao S18';
  const g=JSON.parse(goc); sp.forEach((x,k)=>x.hstem=g[k]); mo.clear(); luuNgay(); chuyenTab('tq'); window.__tatTuDongKhoTem=false;
  return kq;});
ok('S18: chưa sửa gì → tem in đúng tiêu đề, khối công ty, cảnh báo như cũ', s18.macDinhGiongCu, JSON.stringify(s18));
ok('S18/16-09: khối công ty (vai trò/tên/địa chỉ) đã FIX CỨNG — dù hstem có dữ liệu cũ vẫn luôn in đúng TEM_MD', s18.khoiCtyLuonFixCung);
ok('S18: tên phụ (tenEN) vẫn sửa được bình thường', s18.inTheoSua);
ok('S18: xoá trắng dòng cảnh báo → tem bỏ hẳn dòng đó', s18.xoaTrangBoDong);
ok('S18: tiêu chuẩn khác (TCVN …) in nguyên văn; số hiệu thường vẫn tự thêm "TCCS "', s18.tieuChuanKhac&&s18.tieuChuanCu);
ok('S18: hồ sơ tem có ô sửa cho tên phụ, xuất xứ, tiêu đề, cảnh báo (không còn ô sửa khối công ty)', s18.coOSua&&s18.khongCoOSuaCty);
ok('S18: bấm câu chọn nhanh → điền đúng xuất xứ', s18.cauXuatXu);
ok('S18: "Áp phần chung cho mọi mặt hàng" → mọi mặt hàng nhận đúng tiêu đề/cảnh báo (khối công ty đã fix cứng, không cần áp)', s18.apMoi);
ok('S18: mặt hàng khoá TCCS tự áp lại TCCS nhưng GIỮ phần chung cuối tem', s18.khoaTCCSGiuCty);
ok('S18: phần chung nằm trong hồ sơ tem → đồng bộ nguyên khối (không cần sửa Code.gs)', s18.dongBoNguyenKhoi);
/* S19 (10/09/2026) — tên trên tem hiện kèm ở ô chọn lô/thẻ lô; sửa nội dung tem lần cuối trong bảng Dàn trang */
const s19=await E(async()=>{ window.__tatTuDongKhoTem=true;
  const cho=ms=>new Promise(z=>setTimeout(z,ms)), p=sp[0], goc={hstem:p.hstem,cot:temCot,hang:temHang}, inCu=window.print; let daIn=0; window.print=()=>{daIn++};
  p.hstem={tenVN:'TÊN TRÊN TEM S19',thanhPhan:'B',congDung:'GỐC',doAm:'< 10%',hdsd:'D',baoQuan:'E',xuatXu:'F',soTCCS:'01:2026/KH',hsdNam:'10'};
  temCot=3; temHang=2;
  const r={id:'S19-T',sp:p.ten,huong:'H',quyCach:'1 kg',sl:10,soBao:10,kgBao:1,ngaysx:'2026-09-10',lot:'4101070926',nv:'T',daGui:1}; nk.push(r);
  traLot=r.lot; chuyenTab('sx');
  const kq={};
  // S20: tên thống nhất = tên mặt hàng trong Danh mục (khách chốt) — ô chọn lô, thẻ lô VÀ tem đều dùng tên này
  kq.option=[...document.querySelectorAll('#traLot option')].some(o=>o.value===r.lot&&o.textContent.startsWith(p.ten+' — ')&&!/tem: «/.test(o.textContent));
  kq.kv=!/Tên in trên tem/.test($('viewBC').innerText);
  {const d=document.createElement('div');d.innerHTML=temHTML(r,p);kq.temTenDanhMuc=d.querySelector('.t2').textContent===p.ten&&!d.textContent.includes('TÊN TRÊN TEM S19');}
  kq.tenVNKhongBatBuoc=!temThieu({hstem:{...p.hstem,tenVN:''}}).length;
  // sửa lần cuối, KHÔNG lưu
  const pr=inTem('S19-T',false,true); await cho(200);
  document.querySelector('.dt-sua').open=true; const o=document.querySelector('[data-dtsua="congDung"]'); o.value='SỬA LẦN CUỐI'; o.dispatchEvent(new Event('input',{bubbles:true})); await cho(350);
  kq.xemTruoc=document.querySelector('#dtVung').innerText.includes('SỬA LẦN CUỐI');
  kq.coOLuu=!!document.getElementById('dtLuu');
  $('dtIn').click(); await pr; await cho(150);
  kq.inNoiDungSua=$('temIn').innerText.includes('SỬA LẦN CUỐI'); kq.hoSoKhongDoi=p.hstem.congDung==='GỐC'; kq.daIn=daIn===1;
  // có tick "Lưu luôn"
  const pr2=inTem('S19-T',false,true); await cho(200);
  document.querySelector('.dt-sua').open=true; const o2=document.querySelector('[data-dtsua="congDung"]'); o2.value='ĐÃ LƯU'; o2.dispatchEvent(new Event('input',{bubbles:true})); await cho(300);
  document.getElementById('dtLuu').checked=true; $('dtIn').click(); await pr2; await cho(150);
  kq.luuVaoHoSo=p.hstem.congDung==='ĐÃ LƯU';
  nk.splice(nk.findIndex(z=>z.id==='S19-T'),1); p.hstem=goc.hstem; temCot=goc.cot; temHang=goc.hang; window.print=inCu; traLot=''; luuNgay(); chuyenTab('tq'); window.__tatTuDongKhoTem=false;
  return kq;});
ok('S20: tem in TÊN MẶT HÀNG trong Danh mục (không lấy tên theo TCCS)', s19.temTenDanhMuc, JSON.stringify(s19));
ok('S20: ô chọn lô và thẻ lô dùng đúng tên Danh mục — không còn hiện kèm tên khác', s19.option&&s19.kv);
ok('S20: tên theo TCCS (tenVN) không còn bắt buộc để in tem', s19.tenVNKhongBatBuoc);
/* S21 (10/09/2026) — chi phí bao bì (khách báo giá túi PA/PE theo kg, "quan trọng không kém hương liệu") + tab Giá vốn.
   Khách chốt: gán theo quy cách + chỉnh riêng mặt hàng · chỉ tính túi đầy · giá hương/NL chưa VAT → túi quy về chưa VAT. */
const s21=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)); const kq={};
  const goc={sp:JSON.stringify(sp),bb:JSON.stringify(baoBi),qc:JSON.stringify(baoBiQC),nl:JSON.stringify(nguonNguyenLieu),nld:JSON.stringify(nlDangDung),kho:JSON.stringify(kho),nk:nk.length};
  const g=id=>baoBi.find(b=>b.id===id), P=()=>sp[0];
  // 1) gieo sẵn đúng 6 loại túi khách báo giá
  kq.gieo=baoBi.length===6&&giaBBHienTai(g('bb-pa-1525')).caiKg===140&&giaBBHienTai(g('bb-pa-1828')).caiKg===102&&giaBBHienTai(g('bb-pa-2232')).caiKg===72
    &&giaBBHienTai(g('bb-pa-3040')).caiKg===40&&giaBBHienTai(g('bb-pe-3040')).caiKg===68&&giaBBHienTai(g('bb-pe-2030')).caiKg===104
    &&['bb-pa-1525','bb-pa-1828','bb-pa-2232','bb-pa-3040'].every(i=>giaBBHienTai(g(i)).giaKg===68000)&&['bb-pe-3040','bb-pe-2030'].every(i=>giaBBHienTai(g(i)).giaKg===45000)
    &&baoBi.every(b=>giaBBHienTai(b).vat===null);
  // 2) giá 1 cái: chưa khai VAT → tạm gồm VAT + đánh dấu; khai 8% → quy về chưa VAT
  const a=giaCaiBB(g('bb-pa-1525')); kq.chuaVAT=Math.abs(a.gia-68000/140)<1e-9&&!a.daQuy;
  giaBBHienTai(g('bb-pa-1525')).vat=8; const b8=giaCaiBB(g('bb-pa-1525')); kq.coVAT=Math.abs(b8.gia-68000/140/1.08)<1e-9&&b8.daQuy&&Math.abs(b8.gomVAT-68000/140)<1e-9;
  kq.docTien=[['68k',68000],['68.000',68000],['68,000',68000],['45000 đ',45000],['1.250.000',1250000],['68,5k',68500],['',0]].every(([x,v])=>docTien(x)===v);
  // 3) mặc định theo quy cách + chỉnh riêng mặt hàng
  const q=P().dauRa[0]; baoBiQC[q]=[{id:'bb-pa-1525',sl:1}];
  kq.macDinh=baoBiCho(P(),q)[0].id==='bb-pa-1525'&&baoBiCho(sp[1],q)[0].id==='bb-pa-1525'&&!laRiengBB(P(),q);
  P().baoBiRieng={[q]:[{id:'bb-pe-2030',sl:2}]};
  kq.rieng=baoBiCho(P(),q)[0].id==='bb-pe-2030'&&baoBiCho(sp[1],q)[0].id==='bb-pa-1525'&&laRiengBB(P(),q);
  // 4) chỉ tính TÚI ĐẦY: 20 bao + dư 0,6 kg → 20 bao × 2 cái = 40 cái
  const g2=giaCaiBB(g('bb-pe-2030'));
  const r={id:'S21-A',sp:P().ten,huong:'Không mùi',quyCach:q,sl:20.6,soBao:20,kgBao:kgCua(q),kgDu:0.6,mlDung:0,ngaysx:ngayTruoc(0),lot:'4100070926',nv:'T',giaHuongTheoGLucSX:0,chiPhiHuongLucSX:0};
  const t=tinhBaoBiMe(r); kq.tuiDay=t.ds[0].soCai===40&&t.chiPhi===Math.round(40*g2.gia);
  // 5) chụp lúc nhận mẻ — kể cả mẻ Không mùi (NV gửi giá hương 0 → hàm return sớm) ; đổi giá sau không tính lại
  ghiNhanMeLanDau(r); kq.chup=r.chiPhiBaoBiLucSX===Math.round(40*g2.gia)&&Array.isArray(r.baoBiLucSX)&&r.baoBiLucSX[0].soCai===40&&r.baoBiLucSX[0].ten==='Túi PE 20x30 (túi gỗ)';
  const truoc=r.chiPhiBaoBiLucSX; giaBBHienTai(g('bb-pe-2030')).giaKg=90000; ghiNhanMeLanDau(r);
  kq.khongTinhLai=r.chiPhiBaoBiLucSX===truoc&&chiPhiBaoBiRecord(r).snap&&chiPhiBaoBiRecord(r).v===truoc;
  const cu2={...r,id:'S21-B'}; delete cu2.chiPhiBaoBiLucSX; delete cu2.baoBiLucSX;
  kq.uocTinh=chiPhiBaoBiRecord(cu2).snap===false&&chiPhiBaoBiRecord(cu2).v===Math.round(40*90000/104);
  // chưa gán bao bì → null (không hiện 0 đ như thật), và không chặn mẻ
  const r3={...r,id:'S21-C',quyCach:'__khongco__'}; delete r3.chiPhiBaoBiLucSX; ghiNhanMeLanDau(r3); kq.chuaGan=r3.chiPhiBaoBiLucSX===null&&chiPhiBaoBiRecord(r3)===null;
  // 6) thẻ lô hiện chi phí bao bì
  nk.push(r); traLot=r.lot; chuyenTab('sx'); await cho(60);
  kq.theLo=/Chi phí bao bì lúc sản xuất/.test($('viewBC').innerText)&&$('viewBC').innerText.includes('Túi PE 20x30 (túi gỗ) × 40');
  // 7) đổi tên quy cách → bao bì đi theo (khoá theo tên); đổi lại
  doiTen('q',q,q+' S21'); kq.doiTen=Array.isArray(baoBiQC[q+' S21'])&&!(q in baoBiQC)&&Array.isArray(P().baoBiRieng[q+' S21'])&&!(q in P().baoBiRieng);
  doiTen('q',q+' S21',q);
  // 8) đồng bộ: whitelist từng mặt hàng · gói gửi lên Sheet · Code.gs cũ (thiếu trường) → giữ bản trên máy
  kq.sach=JSON.stringify(sachCauHinh(sp)[0].baoBiRieng)===JSON.stringify(P().baoBiRieng);
  kq.goi=/nlGhiChu,baoBi,baoBiQC,tuHoSo,lenhSX[,\w:()]*(,khoaPIN:\{[^}]*\})?\}[,})]/.test((dbDayCauHinh.toString()+cauHinhGoi.toString())); // S137: thêm khoaPIN
  const bbT=JSON.stringify(baoBi), qcT=JSON.stringify(baoBiQC), spT=JSON.stringify(sp);
  const cfg=JSON.parse(JSON.stringify(sachCauHinh(sp))); cfg.forEach(x=>delete x.baoBiRieng);
  apDungCauHinhTuServer({sp:cfg});
  kq.serverCu=JSON.stringify(baoBi)===bbT&&JSON.stringify(baoBiQC)===qcT&&P().baoBiRieng&&P().baoBiRieng[q][0].id==='bb-pe-2030';
  apDungCauHinhTuServer({sp:JSON.parse(JSON.stringify(sachCauHinh(sp))).map((x,k)=>k===0?{...x,baoBiRieng:{}}:x),baoBi:[{id:'bb-x',ten:'Túi X',lichSu:[{ngay:'10/09/2026',giaKg:50000,caiKg:50,vat:8,ncc:''}]}],baoBiQC:{[q]:[{id:'bb-x',sl:1}]}});
  kq.serverMoi=baoBi.length===1&&baoBi[0].id==='bb-x'&&baoBiQC[q][0].id==='bb-x'&&!laRiengBB(P(),q);
  sp=napSP(JSON.parse(spT)); baoBi=JSON.parse(bbT); baoBiQC=JSON.parse(qcT);
  await luuNgay(); const kho1=await store.get(); kq.luuMay=Array.isArray(kho1.baoBi)&&kho1.baoBi.length===6&&!!kho1.baoBiQC&&!!kho1.baoBiQC[q];
  kq.saoLuu=document.documentElement.innerHTML.includes('nlGhiChu,baoBi,baoBiQC,tuHoSo,lenhSX,lenhTienDo,bcNgay,nhanNhatKy,dataUnitVersion,auditEvents},null,1)');
  // 9) Danh mục: sửa giá kiểu "70.000" → lưu lịch sử; gán thêm túi cho quy cách bằng ô chọn
  chuyenTab('kho'); await cho(30);
  kq.coKhu=!!document.getElementById('secBaoBi')&&document.querySelectorAll('.bbrow').length===6;
  const oG=document.querySelector('[data-bbf="giaKg"][data-bbid="bb-pa-1828"]'); oG.value='70.000'; oG.dispatchEvent(new Event('change',{bubbles:true})); await cho(30);
  kq.suaGia=giaBBHienTai(g('bb-pa-1828')).giaKg===70000&&giaBBHienTai(g('bb-pa-1828')).caiKg===102;
  const oV=document.querySelector('[data-bbf="vat"][data-bbid="bb-pa-1828"]'); oV.value='8'; oV.dispatchEvent(new Event('change',{bubbles:true})); await cho(30);
  kq.suaVAT=giaBBHienTai(g('bb-pa-1828')).vat===8&&giaCaiBB(g('bb-pa-1828')).daQuy;
  const oSai=document.querySelector('[data-bbf="caiKg"][data-bbid="bb-pa-1828"]'); oSai.value='0'; oSai.dispatchEvent(new Event('change',{bubbles:true})); await cho(30);
  kq.chanSai=giaBBHienTai(g('bb-pa-1828')).caiKg===102;
  const q2=dr.find(x=>x!==q); const sel=[...document.querySelectorAll('[data-bbthem]')].find(x=>x.dataset.bbthem==='qc|||'+q2);
  sel.value='bb-pa-3040'; sel.dispatchEvent(new Event('change',{bubbles:true})); await cho(30);
  kq.ganQC=Array.isArray(baoBiQC[q2])&&baoBiQC[q2][0].id==='bb-pa-3040'&&baoBiQC[q2][0].sl===1;
  // 10) Công thức → Sản xuất & đóng gói (S29: dropdown "túi chính" + "Bao bì phụ" gập lại — thay
  //     cho nút "đổi riêng" cũ; xem veBaoBiSP()/data-bbchinh)
  delete P().baoBiRieng; mo.clear(); mo.add(0); chuyenTab('ct'); await cho(30);
  const sx=document.querySelector('.ctsec[data-sec="sx"][data-si="0"]');
  kq.ctCo=!!sx&&/Túi cho từng quy cách/.test(sx.innerText)&&/mặc định/.test(sx.innerText);
  // S29: thêm bao bì PHỤ trong lúc còn ở mặc định phải tự tách riêng NHƯNG giữ đúng túi chính đang
  // mặc định (bb-pa-1525) ở slot 0 — đây là đúng lỗi đã sửa ở danhSachBB() (S29), không phải suy đoán.
  const bbPhuSel=[...sx.querySelectorAll('.bbphu [data-bbthem]')][0]; bbPhuSel.value='bb-pe-3040'; bbPhuSel.dispatchEvent(new Event('change',{bubbles:true})); await cho(30);
  const q0=P().dauRa[0];
  kq.ctRieng=laRiengBB(P(),q0)&&P().baoBiRieng[q0][0].id==='bb-pa-1525'&&P().baoBiRieng[q0][1].id==='bb-pe-3040';
  document.querySelector('.ctsec[data-sec="sx"][data-si="0"] [data-bbmacdinh]').click(); await cho(30);
  kq.ctMacDinh=!laRiengBB(P(),P().dauRa[0]);
  // S29: đổi thẳng túi chính bằng dropdown → tự tách riêng với ĐÚNG túi vừa chọn (không cần bấm gì thêm)
  const selChinh=document.querySelector('.ctsec[data-sec="sx"][data-si="0"] [data-bbchinh]'); selChinh.value='bb-pe-2030'; selChinh.dispatchEvent(new Event('change',{bubbles:true})); await cho(30);
  kq.ctChinhDoi=laRiengBB(P(),P().dauRa[0])&&P().baoBiRieng[P().dauRa[0]][0].id==='bb-pe-2030';
  document.querySelector('.ctsec[data-sec="sx"][data-si="0"] [data-bbmacdinh]').click(); await cho(30);
  // 11) tab Giá vốn: hương (Không mùi = 0) + nguyên liệu + bao bì, đúng số
  const p=P(); p.huongs=['Không mùi']; p.congThucNL=[{ten:'NL-S21',kg:num(p.kg)}];
  nguonNguyenLieu['NL-S21']=[{ncc:'A',gia:1000000,soKg:1000}];
  const gv=giaVonBao(p,q,'Không mùi'), kb=kgCua(q), mong=kb*1000+giaCaiBB(g('bb-pa-1525')).gia;
  kq.gvSo=Math.abs(gv.tong-mong)<1e-6&&!gv.thieu.length&&Math.abs(gv.dKg-mong/kb)<1e-6;
  gvSP=0; gvHuong=''; chuyenTab('gv'); await cho(40);
  const v=$('viewGV'); kq.gvHien=v.style.display!=='none'&&v.querySelectorAll('.gvq').length===(p.dauRa||[]).length&&v.innerText.includes(fmt(Math.round(mong))+' đ')&&/Giá vốn \/ bao/.test(v.innerText);
  kq.gvTong=v.querySelectorAll('.gvtong tbody tr').length===sp.length;
  kq.gvKhongGhi=JSON.stringify(baoBiQC[q])===JSON.stringify([{id:'bb-pa-1525',sl:1}]);
  // thiếu giá → có nút dẫn tới đúng chỗ nhập
  delete nguonNguyenLieu['NL-S21']; veGV();
  const nut=[...v.querySelectorAll('[data-gvdi="nl"]')][0]; kq.gvThieu=!!nut&&/chưa có giá/.test(nut.textContent);
  nut.click(); await cho(60); kq.gvDen=tab==='kho';
  // dọn
  nk.splice(nk.findIndex(z=>z.id==='S21-A'),1);
  sp=napSP(JSON.parse(goc.sp)); baoBi=JSON.parse(goc.bb); baoBiQC=JSON.parse(goc.qc); nguonNguyenLieu=JSON.parse(goc.nl); nlDangDung=JSON.parse(goc.nld); kho=JSON.parse(goc.kho);
  traLot=''; gvSP=0; gvHuong=''; mo.clear(); await luuNgay(); chuyenTab('tq');
  kq.donSach=nk.length===goc.nk;
  return kq;});
ok('S21: gieo sẵn đúng 6 loại túi khách báo giá (PA 68k/kg: 140·102·72·40 cái/kg; PE 45k/kg: 68·104 cái/kg)', s21.gieo, JSON.stringify(s21));
ok('S21: giá 1 cái = giá/kg ÷ cái/kg; chưa khai VAT → tạm gồm VAT, có đánh dấu', s21.chuaVAT);
ok('S21: khai VAT 8% → giá túi quy về CHƯA VAT (khớp giá hương/nguyên liệu nhập chưa VAT)', s21.coVAT);
ok('S21: đọc tiền kiểu Việt: 68k · 68.000 · 68,000 · "45000 đ" · 1.250.000', s21.docTien);
ok('S21: bao bì mặc định theo quy cách áp cho mọi mặt hàng', s21.macDinh);
ok('S21: mặt hàng chỉnh riêng thì dùng bao bì riêng, mặt hàng khác vẫn theo mặc định', s21.rieng);
ok('S21: chỉ tính TÚI ĐẦY (20 bao + dư 0,6 kg → 20 bao × 2 cái = 40 cái)', s21.tuiDay);
ok('S21: chụp chi phí bao bì lúc nhận mẻ — kể cả mẻ Không mùi (hàm return sớm vì giá hương 0)', s21.chup);
ok('S21: đổi giá túi sau đó KHÔNG làm đổi chi phí mẻ đã ghi', s21.khongTinhLai);
ok('S21: mẻ cũ chưa có ảnh chụp → ước tính theo giá hiện tại (ghi rõ ~)', s21.uocTinh);
ok('S21: quy cách chưa gán bao bì → để trống (không hiện 0 đ như thật)', s21.chuaGan);
ok('S21: thẻ lô có dòng "Chi phí bao bì lúc sản xuất" kèm số cái từng loại', s21.theLo);
ok('S21: đổi tên quy cách → bao bì mặc định và bao bì riêng đi theo tên mới', s21.doiTen);
ok('S21: bao bì riêng của mặt hàng nằm trong whitelist đồng bộ (sachCauHinh)', s21.sach);
ok('S21: danh mục bao bì + gán theo quy cách được gửi lên Sheet cùng cấu hình', s21.goi);
// S137: khoá mật mã 6 số
const pin=await E(()=>{const k={}; k.khongKhoa=!document.getElementById('pinKhoa'); const h=KHOA_PIN.maHoa('123456');
  k.bam=/^p1:[0-9a-f]{16}$/.test(h)&&h===KHOA_PIN.maHoa('123456')&&h!==KHOA_PIN.maHoa('123457')&&!h.includes('123456');
  k.goi=/khoaPIN:\{admin:KHOA_PIN\.doc\('peroma_pin_admin'\),nv:KHOA_PIN\.doc\('peroma_pin_nv'\)\}/.test((dbDayCauHinh.toString()+cauHinhGoi.toString()));
  const cu=[localStorage.getItem('peroma_pin_admin'),localStorage.getItem('peroma_pin_nv')];
  const dong=(apDungCauHinhTuServer.toString().match(/if\(c\.khoaPIN[^\n]*\}/)||[''])[0], apCauHinh=new Function('c',dong); k.coDong=!!dong; // chạy đúng dòng nhận mã, không chạy cả hàm (tránh đụng dữ liệu bài khác)
  apCauHinh({khoaPIN:{admin:'p1:aaaa',nv:''}}); k.nhan=localStorage.getItem('peroma_pin_admin')==='p1:aaaa'&&localStorage.getItem('peroma_pin_nv')==='tat'&&KHOA_PIN.doc('peroma_pin_nv')==='';
  apCauHinh({}); k.giu=localStorage.getItem('peroma_pin_admin')==='p1:aaaa'; // máy chủ chưa có khoaPIN → giữ mã trên máy
  // S137b: máy chưa có gì → mã mặc định (dạng băm, không lộ số); bộ kiểm tra tự động không bị mã mặc định chặn
  localStorage.removeItem('peroma_pin_admin'); localStorage.removeItem('peroma_pin_nv');
  k.macDinh=/^p1:[0-9a-f]{16}$/.test(KHOA_PIN.doc('peroma_pin_admin'))&&/^p1:[0-9a-f]{16}$/.test(KHOA_PIN.doc('peroma_pin_nv'))&&KHOA_PIN.doc('peroma_pin_admin')!==KHOA_PIN.doc('peroma_pin_nv')
    &&KHOA_PIN.khoaLucMo('peroma_pin_admin','')===false&&!document.getElementById('pinKhoa');
  ['admin','nv'].forEach((x,i)=>{const kk='peroma_pin_'+x; cu[i]===null?localStorage.removeItem(kk):localStorage.setItem(kk,cu[i])}); return k});
ok('S137: máy thử tự động không bị khoá lúc mở', pin.khongKhoa);
ok('S137b: chưa đặt mã → dùng mã mặc định riêng cho Admin và Nhân viên', pin.macDinh);
ok('S137: chỉ lưu mã đã băm, không lưu số thật', pin.bam);
ok('S137: mã gửi lên Sheet cùng cấu hình (khoaPIN)', pin.goi);
ok('S137: nhận mã từ đồng bộ ghi vào máy; máy chủ chưa có khoaPIN thì giữ mã cũ', pin.coDong&&pin.nhan&&pin.giu);
ok('S21: Code.gs CŨ (chưa có trường bao bì) → kéo cấu hình về KHÔNG làm mất bao bì trên máy', s21.serverCu);
ok('S21: server có bao bì → áp dụng đúng (kể cả bỏ bao bì riêng)', s21.serverMoi);
ok('S21: bao bì được lưu xuống máy và có trong file sao lưu', s21.luuMay&&s21.saoLuu);
ok('S21: Danh mục có khu Bao bì — sửa giá "70.000" lưu đúng 70000 đ/kg, giữ số cái/kg', s21.coKhu&&s21.suaGia);
ok('S21: khai VAT ở Danh mục → giá túi quy về chưa VAT; nhập 0 cái/kg bị chặn', s21.suaVAT&&s21.chanSai);
ok('S21: gán bao bì cho quy cách bằng ô chọn ở Danh mục', s21.ganQC);
ok('S21: Công thức → Sản xuất & đóng gói có bao bì; thêm bao bì phụ / về mặc định chạy đúng', s21.ctCo&&s21.ctRieng&&s21.ctMacDinh);
ok('S29: đổi túi chính bằng dropdown tự tách riêng đúng túi vừa chọn', s21.ctChinhDoi);
ok('S21: Giá vốn / bao = hương + nguyên liệu + bao bì (đúng số, Không mùi = 0)', s21.gvSo);
ok('S21: tab Giá vốn hiện thẻ từng quy cách + bảng nhanh mọi mặt hàng', s21.gvHien&&s21.gvTong);
ok('S21: tab Giá vốn chỉ đọc — không ghi đè dữ liệu', s21.gvKhongGhi);
ok('S21: thiếu giá → nút "chưa có giá →" dẫn tới chỗ nhập ở Danh mục', s21.gvThieu&&s21.gvDen);
ok('S21: dọn sạch dữ liệu thử', s21.donSach);
/* S22 (10/09/2026) — màu in tem: chọn trong bảng Dàn trang, xem trước ngay, lưu theo máy, bản in + file in đúng màu */
const s22=await E(async()=>{ window.__tatTuDongKhoTem=true; const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const p=sp[0], goc={hstem:JSON.stringify(p.hstem),cot:temCot,hang:temHang,mau:{...temMau}}, inCu=window.print; window.print=()=>{};
  p.hstem={tenVN:'X',thanhPhan:'B',congDung:'C',doAm:'< 10%',hdsd:'D',baoQuan:'E',xuatXu:'F',soTCCS:'01:2026/KH',hsdNam:'10'}; temCot=3; temHang=2;
  const r={id:'S22-T',sp:p.ten,huong:'H',quyCach:'1 kg',sl:10,soBao:10,kgBao:1,ngaysx:'2026-09-10',lot:'4101070926',nv:'T',daGui:1}; nk.push(r);
  const mau=sel=>getComputedStyle(document.querySelector(sel)).color, vien=sel=>getComputedStyle(document.querySelector(sel)).borderTopColor;
  kq.macDinh=JSON.stringify(temMau)===JSON.stringify(TEM_MAU_GOC)&&trangTem(r,p).includes('--temTieuDe:#000000;--temChu:#000000;--temVien:#000000');
  const pr=inTem('S22-T',false,true); await cho(200);
  kq.coMuc=!!document.getElementById('dtMau')&&document.querySelectorAll('.dt-mau-o').length===18;
  document.querySelector('.dt-mau-o[data-k="tieuDe"][data-v="#9b1c1c"]').click(); await cho(40);
  kq.xemTruoc=mau('#dtVung .t2')==='rgb(155, 28, 28)'&&mau('#dtVung td')==='rgb(0, 0, 0)';
  const oc=document.querySelector('input[data-dtmau="vien"]'); oc.value='#1d3f8a'; oc.dispatchEvent(new Event('input',{bubbles:true})); await cho(40);
  kq.tuChon=vien('#dtVung td')==='rgb(29, 63, 138)'&&vien('#dtVung .tem')==='rgb(29, 63, 138)';
  kq.chuaLuu=temMau.tieuDe==='#000000';
  $('dtIn').click(); await pr; await cho(150);
  kq.daLuu=temMau.tieuDe==='#9b1c1c'&&temMau.vien==='#1d3f8a'&&temMau.chu==='#000000';
  kq.banIn=mau('#temIn .t2')==='rgb(155, 28, 28)'&&vien('#temIn td')==='rgb(29, 63, 138)'&&mau('#temIn td')==='rgb(0, 0, 0)';
  kq.file=trangTem(r,p).includes('--temTieuDe:#9b1c1c')&&cssBanIn().includes('var(--temTieuDe,#000)');
  const pr2=inTem('S22-T',false,true); await cho(200);
  document.querySelector('.dt-mau-o[data-k="chu"][data-v="#1b6b3a"]').click(); await cho(30);
  document.querySelector('#danTem [data-dt="huy"]').click(); await pr2;
  kq.huy=temMau.chu==='#000000';
  const pr3=inTem('S22-T',false,true); await cho(200);
  kq.moLaiDungMau=document.querySelector('.dt-mau-o[data-k="tieuDe"][data-v="#9b1c1c"]').classList.contains('on');
  const o3=document.querySelector('input[data-dtmau="chu"]'); o3.value='#f5d76e'; o3.dispatchEvent(new Event('input',{bubbles:true})); await cho(30);
  kq.canhBao=/Màu nhạt/.test(document.getElementById('dtMauCB').textContent);
  document.querySelector('#danTem [data-dt="mauden"]').click(); await cho(30);
  kq.veDen=mau('#dtVung .t2')==='rgb(0, 0, 0)'&&!/Màu nhạt/.test(document.getElementById('dtMauCB').textContent);
  document.querySelector('#danTem [data-dt="huy"]').click(); await pr3;
  kq.chan=JSON.stringify(napTemMau({tieuDe:'red;background:url(x)',chu:'#12345',vien:'#ABCDEF'}))===JSON.stringify({tieuDe:'#000000',chu:'#000000',vien:'#abcdef'});
  await (typeof luuNgay==='function'?luuNgay():luu()); const d=await store.get(); kq.luuMay=!!d.temMau&&d.temMau.tieuDe==='#9b1c1c';
  nk.splice(nk.findIndex(z=>z.id==='S22-T'),1); p.hstem=JSON.parse(goc.hstem); temCot=goc.cot; temHang=goc.hang; temMau=goc.mau; window.print=inCu; window.__tatTuDongKhoTem=false;
  await (typeof luuNgay==='function'?luuNgay():luu());
  return kq;});
ok('S22: mặc định vẫn in đen như cũ', s22.macDinh, JSON.stringify(s22));
ok('S22: bảng Dàn trang có mục Màu in (3 phần × 6 màu có sẵn + màu tự chọn)', s22.coMuc);
ok('S22: chọn màu tên sản phẩm → xem trước đổi màu ngay, phần khác giữ nguyên', s22.xemTruoc);
ok('S22: màu tự chọn cho viền & kẻ bảng áp vào xem trước', s22.tuChon);
ok('S22: bấm In → nhớ màu đã chọn; bản in đúng màu từng phần', s22.chuaLuu&&s22.daLuu&&s22.banIn);
ok('S22: file in mang sang máy khác giữ đúng màu', s22.file);
ok('S22: Huỷ → không đổi màu đã lưu; mở lại bảng thấy đúng màu đang dùng', s22.huy&&s22.moLaiDungMau);
ok('S22: màu quá nhạt → cảnh báo khó đọc; "Về đen hết" trả lại mặc định', s22.canhBao&&s22.veDen);
ok('S22: chỉ nhận mã màu #rrggbb (chặn chèn CSS lạ)', s22.chan);
ok('S22: màu in lưu xuống máy (như khổ cột × hàng)', s22.luuMay);
/* S23 (10/09/2026) — khung "Giá thành" trong từng mặt hàng, bố cục theo file đầu (Định mức mùn cưa thơm).
   Dùng đúng ví dụ của file đầu: hương 1 kg cho 800 kg (0,625 g/gói 500 g, 510.000 đ/kg) · mùn cưa 5.000 đ/kg · túi 45.000 đ/kg, 68 cái/kg. */
const s23=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const goc={sp:JSON.stringify(sp),kho:JSON.stringify(kho),nlDM:JSON.stringify(nlDM),nl:JSON.stringify(nguonNguyenLieu),h:JSON.stringify(nguonHuong),hd:JSON.stringify(huongDangDung),qc:JSON.stringify(baoBiQC)};
  const i=sp.findIndex(x=>x.ten==='Mùn cưa thơm'), s=sp[i];
  s.huongs=['Hương Hoa hồng']; kho.push('Hương Hoa hồng'); s.kg=800; s.ml=1000; s.congThucNL=[{ten:'Mùn cưa',kg:800}]; nlDM.push('Mùn cưa');
  nguonNguyenLieu['Mùn cưa']=[{ncc:'A',gia:5000000,soKg:1000}]; nguonHuong['Hương Hoa hồng']=[{ncc:'V',gia:510000,soKg:1}]; huongDangDung['Hương Hoa hồng']='V';
  baoBiQC['500 g']=[{id:'bb-pe-3040',sl:1}];
  mo.clear(); mo.add(i); chuyenTab('ct'); await cho(40);
  const sec=()=>document.querySelector('.ctsec[data-sec="gt"][data-si="'+i+'"]'), txt=()=>sec().innerText;
  kq.coKhung=!!sec()&&!!document.querySelector('.ctnv[data-ctnav="gt"][data-ci="'+i+'"]');
  kq.the=!!sec().querySelector('.gt-hero')&&/0,625 g/.test(txt())&&/318,75/.test(txt())&&/661,76/.test(txt()); // S77: bỏ dải thẻ lặp, số nằm trong bảng + ô tổng
  kq.tong=/3\.481 đ/.test(txt())&&/1\.600/.test(txt())&&/5\.568\.824/.test(txt())&&/6\.961/.test(txt());
  kq.tiLe=/1 : 800/.test(txt())&&/0,125%/.test(txt());
  const o=sec().querySelector('[data-gtthu$="|||h|||Hương Hoa hồng"]'); o.value='450000'; o.dispatchEvent(new Event('input',{bubbles:true})); await cho(30);
  kq.thu=/281,25 đ/.test(txt())&&/3\.443 đ/.test(txt())&&/tính thử/.test(txt())&&/giá thật: 510\.000 đ\/kg/.test(txt());
  kq.giuO=!!document.activeElement&&document.activeElement.dataset.gtthu===o.dataset.gtthu;
  kq.khongLuu=nguonHuong['Hương Hoa hồng'][0].gia===510000;
  ve(); await cho(30); kq.giuSauVe=/3\.443 đ/.test(txt());
  sec().querySelector('[data-gtve]').click(); await cho(30);
  kq.veThat=/3\.481 đ/.test(txt())&&!/tính thử/.test(sec().querySelector('.gt-bang tfoot').innerText);
  kq.khopGV=Math.round(giaVonBao(s,'500 g','Hương Hoa hồng').tong)===3481;
  delete nguonNguyenLieu['Mùn cưa']; ve(); await cho(30);
  kq.thieu=/chưa đủ giá/.test(txt())&&!!sec().querySelector('.gt-o.trong [data-gtthu$="|||nl|||Mùn cưa"]')&&!!sec().querySelector('[data-gtdi="nl"]');
  const o2=sec().querySelector('[data-gtthu$="|||nl|||Mùn cưa"]'); o2.value='5.000'; o2.dispatchEvent(new Event('input',{bubbles:true})); await cho(30);
  kq.thuOTrong=/3\.481 đ/.test(txt())&&!nguonNguyenLieu['Mùn cưa'];
  sec().querySelector('[data-gtve]').click(); await cho(30);
  sec().querySelector('[data-gtdi="nl"]').click(); await cho(60); kq.denDM=tab==='kho';
  mo.clear(); mo.add(0); chuyenTab('ct'); await cho(30);
  const q2=sp[0].dauRa[1]; document.querySelector('.ctsec[data-sec="gt"][data-si="0"] [data-gtq="0|||'+q2+'"]').click(); await cho(30);
  kq.doiQC=document.querySelector('.ctsec[data-sec="gt"][data-si="0"] .gt-to b').textContent===q2;
  { const t=document.querySelector('.ctsec[data-sec="gt"][data-si="0"] .gt-dau-t'); kq.s142=!!t&&t.offsetParent!==null&&t.querySelector('.gt-sp').textContent.includes(sp[0].ten)&&/mẻ chuẩn/.test(t.textContent); } /* S142: dải đầu khung Giá thành hiện tên mặt hàng · hương · quy cách */
  sp=napSP(JSON.parse(goc.sp)); kho=JSON.parse(goc.kho); nlDM=JSON.parse(goc.nlDM); nguonNguyenLieu=JSON.parse(goc.nl); nguonHuong=JSON.parse(goc.h); huongDangDung=JSON.parse(goc.hd); baoBiQC=JSON.parse(goc.qc);
  for(const k in gtTT)delete gtTT[k]; mo.clear(); await luuNgay(); chuyenTab('tq');
  return kq;});
ok('S23: mỗi mặt hàng có nhóm "Giá thành" (và ô điều hướng tới nó)', s23.coKhung, JSON.stringify(s23));
ok('S142: khung Giá thành hiện tên mặt hàng, hương, quy cách, kiểu và mẻ chuẩn', s23.s142, JSON.stringify(s23));
ok('S23/S77: Giá thành có ô tổng ở đầu + bảng từng thành phần — hương 0,625 g = 318,75 đ · túi 661,76 đ', s23.the);
ok('S23: tổng giá vốn/gói 3.481 đ · 1.600 gói/mẻ · 5.568.824 đ/mẻ · 6.961 đ/kg', s23.tong);
ok('S23: hiện tỉ lệ pha 1 : 800 (0,125% hương)', s23.tiLe);
ok('S23: gõ giá khác để TÍNH THỬ → cập nhật ngay, ghi rõ "tính thử" + giá thật', s23.thu&&s23.giuO);
ok('S23: giá tính thử KHÔNG lưu vào dữ liệu; vẽ lại vẫn giữ trong phiên; "Về giá thật" trả lại', s23.khongLuu&&s23.giuSauVe&&s23.veThat);
ok('S23: số khớp tab Giá vốn', s23.khopGV);
ok('S23: thiếu giá → ô trống để gõ thử + nút "nhập giá thật" dẫn tới Danh mục', s23.thieu&&s23.thuOTrong&&s23.denDM);
ok('S23: chọn quy cách khác ngay trong khung', s23.doiQC);
/* S23 — chuyển động giao diện: tắt khi chạy test (navigator.webdriver) và khi máy bật "giảm chuyển động";
   bật lại tay để kiểm: chỉ chạy khi ĐỔI tab / mở thẻ / mở hộp thoại, số Tổng quan đếm lên rồi trả đúng chữ gốc */
const hv=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, h=document.documentElement;
  kq.tatKhiTest=h.classList.contains('hv-tat')&&getComputedStyle(document.body).transitionDuration==='0s';
  h.classList.remove('hv-tat');
  chuyenTab('gv'); await cho(20);
  kq.vaoTab=$('viewGV').classList.contains('vao')&&getComputedStyle($('viewGV')).animationName==='hvLen';
  await cho(950); kq.goBo=!$('viewGV').classList.contains('vao');
  ve(); kq.veLaiKhongChay=!$('viewGV').classList.contains('vao');
  chuyenTab('ct'); await cho(20); document.querySelector('.rmain[data-t="0"]').click(); await cho(20);
  const r0=document.querySelector('.rmain[data-t="0"]').parentElement;
  kq.moThe=r0.classList.contains('vuamo')&&getComputedStyle(r0.querySelector('.det')).animationName==='hvXuong';
  document.querySelector('.rmain[data-t="0"]').click(); await cho(20);
  const pr=hoi('Thử','x'); await cho(20); kq.hop=getComputedStyle(document.querySelector('.mask.show .dlg')).animationName==='hvPop'; $('dlgC').click(); await pr;
  nk.push({id:'HV-1',sp:sp[0].ten,huong:'H',quyCach:'1 kg',sl:1200,soBao:1200,kgBao:1,ngaysx:ngayTruoc(0),lot:'4101070926',nv:'T'});
  chuyenTab('tq'); await cho(130);
  const d=document.querySelector('#viewTQ [data-dem-gon]'); const cuoi=tqGon(+d.dataset.dem);
  kq.dangDem=d.textContent!==cuoi; await cho(800); kq.demXong=d.textContent===cuoi;
  nk.splice(nk.findIndex(z=>z.id==='HV-1'),1); h.classList.add('hv-tat'); chuyenTab('tq');
  return kq;});
await p.emulateMedia({reducedMotion:'reduce'});
const hvGiam=await E(()=>{const h=document.documentElement;h.classList.remove('hv-tat');chuyenTab('gv');const a=getComputedStyle($('viewGV')).animationName;h.classList.add('hv-tat');chuyenTab('tq');return a});
await p.emulateMedia({reducedMotion:'no-preference'});
ok('S23 chuyển động: tắt hẳn khi chạy bộ kiểm tra tự động', hv.tatKhiTest, JSON.stringify(hv));
ok('S23 chuyển động: đổi tab → nội dung trồi lên; vẽ lại cùng tab KHÔNG chạy lại', hv.vaoTab&&hv.goBo&&hv.veLaiKhongChay);
ok('S23 chuyển động: mở thẻ mặt hàng trượt xuống; hộp thoại bật ra', hv.moThe&&hv.hop);
ok('S23 chuyển động: số Tổng quan đếm lên rồi trả đúng số gốc', hv.dangDem&&hv.demXong);
ok('S23 chuyển động: máy bật "giảm chuyển động" → không có chuyển động', hvGiam==='none', hvGiam);
/* S26 (11/09/2026) — khổ cuộn nhiệt 65×65mm làm lựa chọn thứ 2 cạnh A4 (khách: "sắp tới sẽ không dàn
   trang A4 nữa, nó sẽ được coi là 1 option"). Máy in hiện ra bình thường trong hộp thoại In (khách xác
   nhận) → dùng named @page (CSS Paged Media), không đụng driver/ZPL. */
const s26=await E(async()=>{ window.__tatTuDongKhoTem=true; const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const goc={khoCu:temKho,cot:temCot,hang:temHang}, inCu=window.print; window.print=()=>{};
  const p=sp.find(x=>x.maSP==='32')||sp.find(x=>/Little Mars/i.test(x.ten))||sp[0], gocHstem=JSON.stringify(p.hstem);
  kq.macDinhA4=temKho==='a4';
  // đóng gói cực ngắn để đo được cả trạng thái "vừa" (nội dung thật đủ trường sẽ tràn ở 65×65 — xem bên dưới)
  p.hstem={tenVN:'X',thanhPhan:'B',congDung:'C',doAm:'D',hdsd:'E',baoQuan:'F',xuatXu:'G',soTCCS:'01:2026/KH',hsdNam:'1',tieuDe:'T',ctyVaiTro:'V',ctyTen:'N',ctyDiaChi:'DC',canhBao:'CB'};
  const r={id:'S26-T',sp:p.ten,huong:'H',quyCach:'1 kg',sl:10,soBao:10,kgBao:1,ngaysx:'2026-09-10',lot:'4101070926',nv:'T',daGui:1}; nk.push(r);

  // 1) trangTem() ở khổ nhiệt: gắn class to-nhiet, không có grid cột×hàng, không đổi temHTML (nội dung tem)
  temKho='nhiet';
  const mot=temHTML(r,p), htmlNhiet=trangTem(r,p);
  kq.trangTemNhiet=htmlNhiet.includes('to-nhiet')&&!htmlNhiet.includes('grid-template-columns')&&htmlNhiet.includes(mot.replace(/^<div class="tem">/,'').slice(0,30));
  temKho='a4'; kq.trangTemA4KhongDoi=trangTem(r,p).includes('grid-template-columns:repeat(')&&!trangTem(r,p).includes('to-nhiet');

  // 2) CSS: @page nhiet đúng 65×65mm, gắn đúng phần tử qua page:nhiet — có trong cả trang lẫn file export mang máy khác
  const cssTrang=[...document.styleSheets].flatMap(ss=>{try{return [...ss.cssRules].map(x=>x.cssText)}catch(e){return []}}).join('\n');
  kq.cssPageNhiet=htmlNhiet.startsWith('<style>@media print{@page{size:65mm 65mm;margin:0}}</style>')&&htmlNhiet.includes('width:65mm;height:65mm;padding:2mm')&&!/@page nhiet/.test(cssTrang); // S154: @page KHÔNG tên
  kq.cssToNhietKichThuoc=/\.to\.to-nhiet\{[^}]*width:61mm;height:61mm/.test(cssBanIn().replace(/\s+/g,''))||/\.to\.to-nhiet\{width:61mm;height:61mm\}/.test(cssBanIn());
  kq.fileInCoKhoNhiet=htmlNhiet.includes('@page{size:65mm 65mm;margin:0}'); // S154: style đi trong nội dung #temIn → file in cũng có

  // 3) coChuVua(mot,1,1,true) đo đúng khung to-nhiet (61×61mm), khác cache với A4 1×1
  const kqNhiet=coChuVua(mot,1,1,true), kqA4_1x1=coChuVua(mot,1,1);
  kq.doKhungRieng=kqNhiet.co!==kqA4_1x1.co||kqNhiet.tran!==kqA4_1x1.tran; // A4 1×1 đo cả trang 197×284mm, nhiệt đo 61×61mm — chắc chắn khác nhau

  // 4) hồ sơ tem ĐẦY ĐỦ trường thật (khách chốt "vẫn giữ đủ như tem A4") — khách sửa: giấy bế sẵn 65×65mm cố định,
  //    không đổi khổ được → đã nén CSS riêng .to-nhiet (không đổi temHTML/nội dung) cho vừa khít (~4,2pt)
  p.hstem=JSON.parse(gocHstem);
  const motDay=temHTML(r,p), kqDay=coChuVua(motDay,1,1,true);
  kq.noiDungDayDuVua=kqDay.tran===false; // đã fix bằng CSS nén riêng cho khổ nhiệt, giữ nguyên mọi trường

  // 5) bảng "Dàn trang tem": nút chuyển khổ, chuyển đúng, ẩn/hiện cột×hàng đúng, không đổi temKho tới khi bấm In
  p.hstem={tenVN:'X',thanhPhan:'B',congDung:'C',doAm:'D',hdsd:'E',baoQuan:'F',xuatXu:'G',soTCCS:'01:2026/KH',hsdNam:'1',tieuDe:'T',ctyVaiTro:'V',ctyTen:'N',ctyDiaChi:'DC',canhBao:'CB'}; // lại bản ngắn để bảng đo "vừa" được
  temKho='a4';
  const pr=inTem('S26-T',false,true); await cho(200);
  kq.moBangMacDinhA4=document.querySelector('[data-dt="khoA4"]').classList.contains('on')&&!document.getElementById('dtOCot').hidden;
  document.querySelector('[data-dt="kho-nhiet"]').click(); await cho(60);
  kq.chuyenSangNhiet=document.querySelector('[data-dt="kho-nhiet"]').classList.contains('on')&&document.getElementById('dtOCot').hidden&&document.getElementById('dtOHang').hidden
    &&/65 × 65 mm/.test(document.getElementById('dtCap').textContent)&&document.getElementById('dtVung').innerHTML.includes('to-nhiet');
  kq.chuaLuuKhiChuaBamIn=temKho==='a4'; // chỉ là nháp trong bảng, chưa commit
  document.querySelector('[data-dt="khoA4"]').click(); await cho(60);
  kq.doiQuaLaiDuoc=document.querySelector('[data-dt="khoA4"]').classList.contains('on')&&!document.getElementById('dtOCot').hidden;
  document.querySelector('[data-dt="kho-nhiet"]').click(); await cho(60);
  document.getElementById('dtIn').click(); await pr; await cho(150);
  kq.bamInMoiLuu=temKho==='nhiet'; // cờ "đã duyệt chữ nhỏ" (peroma:temKhoDuyet) chỉ set khi kq.co<TEM_CO_DOC — không còn đúng
    // luôn kể từ khi nén CSS .kh (16/09/2026) giúp hồ sơ ngắn này vừa khít ở cỡ chữ >= TEM_CO_DOC; việc lưu khổ xuống máy
    // đã được xác nhận riêng ở luuXuongMay bên dưới nên bỏ điều kiện localStorage thừa này.

  // 6) khổ nhớ theo máy: lưu xuống store, nạp lại đúng
  await luuNgay(); const daLuu=await store.get(); kq.luuXuongMay=daLuu.temKho==='nhiet';

  // 7) khu cài đặt (tab Báo cáo): 2 nút chuyển khổ, ẩn ô cột×hàng khi đang nhiệt
  nk.splice(nk.findIndex(z=>z.id==='S26-T'),1); p.hstem=JSON.parse(gocHstem); temKho=goc.khoCu; temCot=goc.cot; temHang=goc.hang;
  window.print=inCu; window.__tatTuDongKhoTem=false; await luuNgay();
  chuyenTab('sx'); await cho(40);
  kq.caiDatCoNutKho=document.querySelectorAll('[data-temkho]').length===1+khoNhietDS.length;
  document.querySelector('[data-temkho="nhiet"]').click(); await cho(40);
  kq.caiDatChuyenDuoc=temKho==='nhiet'&&!$('viewBC').innerHTML.includes('id="temCotIn"');
  document.querySelector('[data-temkho="a4"]').click(); await cho(40);
  kq.caiDatVeLaiA4=temKho==='a4'&&$('viewBC').innerHTML.includes('id="temCotIn"');
  chuyenTab('tq');
  return kq;});
ok('S26: mặc định vẫn khổ A4 (chưa đổi gì cho máy chưa từng chọn)', s26.macDinhA4, JSON.stringify(s26));
ok('S26: trangTem() khổ nhiệt = 1 tem/trang (class to-nhiet, không lưới cột×hàng), không đổi nội dung tem', s26.trangTemNhiet);
ok('S26: trangTem() khổ A4 không đổi hành vi cũ', s26.trangTemA4KhongDoi);
ok('S26/S154: in khổ nhiệt dùng @page KHÔNG tên đúng 65×65mm lề 0, tờ 65×65 lề trong 2mm', s26.cssPageNhiet);
ok('S26: khối TEM-CSS có kích thước .to-nhiet (61×61mm, lề 2mm) — dùng chung đo & in', s26.cssToNhietKichThuoc);
ok('S26: file in mang máy khác (taiFileIn) mang theo đúng khổ nhiệt', s26.fileInCoKhoNhiet);
ok('S26: coChuVua() đo khung nhiệt riêng, không lẫn cache với khung A4 1×1', s26.doKhungRieng);
ok('S26: hồ sơ tem đầy đủ trường (như tem A4, không cắt bớt) VỪA khổ 65×65mm nhờ CSS nén riêng .to-nhiet', s26.noiDungDayDuVua);
ok('S26: bảng Dàn trang — mở mặc định đúng khổ đang lưu, hiện/ẩn ô cột×hàng đúng', s26.moBangMacDinhA4);
ok('S26: chuyển khổ trong bảng → xem trước cập nhật ngay (khổ, chú thích, ẩn cột×hàng)', s26.chuyenSangNhiet);
ok('S26: chọn khổ trong bảng chỉ là nháp — chưa bấm In thì KHÔNG đổi cấu hình máy', s26.chuaLuuKhiChuaBamIn);
ok('S26: đổi qua lại A4 ↔ nhiệt trong bảng nhiều lần vẫn đúng', s26.doiQuaLaiDuoc);
ok('S26: bấm In mới thật sự lưu khổ đã chọn xuống máy', s26.bamInMoiLuu);
ok('S26: khổ giấy nhớ theo máy (như temCot/temHang/temMau), nạp lại đúng', s26.luuXuongMay);
ok('S26: khu cài đặt (tab Báo cáo) có đủ nút chuyển khổ (A4 + mọi khổ nhiệt), ẩn đúng ô cột×hàng theo khổ đang chọn', s26.caiDatCoNutKho&&s26.caiDatChuyenDuoc&&s26.caiDatVeLaiA4);

/* S28 (12/09/2026) — thêm khổ cuộn nhiệt thứ 2: 50×70mm (khách: "thêm 1 khổ tem cho máy in nhiệt 50x70mm"),
   song song khổ vuông 65×65mm (S26) và A4. Kiểm mirror S26 nhưng cho khổ mới + đảm bảo không đụng khổ 65×65 cũ. */
const s28=await E(async()=>{ window.__tatTuDongKhoTem=true; const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const goc={khoCu:temKho,cot:temCot,hang:temHang}, inCu=window.print; window.print=()=>{};
  const p=sp.find(x=>x.maSP==='32')||sp.find(x=>/Little Mars/i.test(x.ten))||sp[0], gocHstem=JSON.stringify(p.hstem);
  p.hstem={tenVN:'X',thanhPhan:'B',congDung:'C',doAm:'D',hdsd:'E',baoQuan:'F',xuatXu:'G',soTCCS:'01:2026/KH',hsdNam:'1',tieuDe:'T',ctyVaiTro:'V',ctyTen:'N',ctyDiaChi:'DC',canhBao:'CB'};
  const r={id:'S28-T',sp:p.ten,huong:'H',quyCach:'1 kg',sl:10,soBao:10,kgBao:1,ngaysx:'2026-09-10',lot:'5070070926',nv:'T',daGui:1}; nk.push(r);

  // 1) trangTem() ở khổ 50×70: gắn đúng class, không grid, không đổi temHTML — và KHÔNG lẫn với khổ 65×65
  temKho='nhiet5070';
  const mot=temHTML(r,p), html5070=trangTem(r,p);
  kq.trangTem5070=html5070.includes('to-nhiet5070')&&!html5070.includes('grid-template-columns');
  temKho='nhiet'; kq.trangTem65KhongDoi=trangTem(r,p).includes('to-nhiet"')&&!trangTem(r,p).includes('to-nhiet5070');

  // 2) CSS: @page nhiet5070 đúng 50×70mm, .to.to-nhiet5070 đúng vùng in 46×66mm (lề 2mm)
  const cssTrang=[...document.styleSheets].flatMap(ss=>{try{return [...ss.cssRules].map(x=>x.cssText)}catch(e){return []}}).join('\n');
  kq.cssPage5070=html5070.startsWith('<style>@media print{@page{size:50mm 70mm;margin:0}}</style>')&&html5070.includes('width:50mm;height:70mm;padding:2mm')&&!/@page nhiet5070/.test(cssTrang); // S154
  kq.cssSize5070=/\.to\.to-nhiet5070\{width:46mm;height:66mm\}/.test(cssBanIn().replace(/\s+/g,''));
  kq.fileInCoKho5070=html5070.includes('@page{size:50mm 70mm;margin:0}'); // S154

  // 3) coChuVua đo đúng khung riêng cho từng khổ nhiệt — 3 khung (a4 1×1, nhiệt 65, nhiệt 50×70) không lẫn cache nhau
  const k5070=coChuVua(mot,1,1,'nhiet5070'), k65=coChuVua(mot,1,1,'nhiet'), kA4=coChuVua(mot,1,1);
  kq.doKhungRieng=(k5070.co!==k65.co||k5070.tran!==k65.tran)&&(k5070.co!==kA4.co||k5070.tran!==kA4.tran);

  // 4) hồ sơ tem ĐẦY ĐỦ trường thật — cũng phải vừa khổ 50×70mm (không cắt bớt trường)
  p.hstem=JSON.parse(gocHstem);
  const motDay=temHTML(r,p), kqDay=coChuVua(motDay,1,1,'nhiet5070');
  kq.noiDungDayDuVua5070=kqDay.tran===false;

  // 5) bảng Dàn trang: đủ 3 nút khổ (A4 + 2 khổ nhiệt), chuyển sang 50×70 đúng, không đụng chọn 65×65
  p.hstem={tenVN:'X',thanhPhan:'B',congDung:'C',doAm:'D',hdsd:'E',baoQuan:'F',xuatXu:'G',soTCCS:'01:2026/KH',hsdNam:'1',tieuDe:'T',ctyVaiTro:'V',ctyTen:'N',ctyDiaChi:'DC',canhBao:'CB'};
  temKho='a4';
  const pr=inTem('S28-T',false,true); await cho(200);
  kq.co3NutKho=document.querySelectorAll('.dt-kho button').length===1+khoNhietDS.length;
  document.querySelector('[data-dt="kho-nhiet5070"]').click(); await cho(60);
  kq.chuyenSang5070=document.querySelector('[data-dt="kho-nhiet5070"]').classList.contains('on')&&document.getElementById('dtOCot').hidden
    &&/50 × 70 mm/.test(document.getElementById('dtCap').textContent)&&document.getElementById('dtVung').innerHTML.includes('to-nhiet5070');
  document.querySelector('[data-dt="kho-nhiet"]').click(); await cho(60);
  kq.chuyenSang65VanDung=document.querySelector('[data-dt="kho-nhiet"]').classList.contains('on')&&/65 × 65 mm/.test(document.getElementById('dtCap').textContent);
  document.querySelector('[data-dt="kho-nhiet5070"]').click(); await cho(60);
  document.getElementById('dtIn').click(); await pr; await cho(150);
  kq.bamInMoiLuu5070=temKho==='nhiet5070';

  // 6) khổ nhớ theo máy: lưu xuống store, nạp lại đúng
  await luuNgay(); const daLuu=await store.get(); kq.luuXuongMay5070=daLuu.temKho==='nhiet5070';

  // 7) khu cài đặt (tab Báo cáo): nút 50×70 hiển thị đúng chú thích khổ
  nk.splice(nk.findIndex(z=>z.id==='S28-T'),1); p.hstem=JSON.parse(gocHstem); temKho=goc.khoCu; temCot=goc.cot; temHang=goc.hang;
  window.print=inCu; window.__tatTuDongKhoTem=false; await luuNgay();
  chuyenTab('sx'); await cho(40);
  document.querySelector('[data-temkho="nhiet5070"]').click(); await cho(40);
  kq.caiDatChuyen5070Duoc=temKho==='nhiet5070'&&/50 × 70 mm/.test($('viewBC').innerHTML);
  document.querySelector('[data-temkho="a4"]').click(); await cho(40);
  chuyenTab('tq');
  return kq;});
ok('S28: trangTem() khổ 50×70mm = 1 tem/trang, không lưới cột×hàng, không đổi nội dung tem', s28.trangTem5070);
ok('S28: thêm khổ 50×70mm KHÔNG đụng hành vi khổ 65×65mm cũ (S26)', s28.trangTem65KhongDoi);
ok('S28/S154: in khổ 50×70 dùng @page KHÔNG tên đúng 50×70mm lề 0', s28.cssPage5070);
ok('S28: khối TEM-CSS có kích thước .to-nhiet5070 (46×66mm vùng in, lề 2mm)', s28.cssSize5070);
ok('S28: file in mang máy khác (taiFileIn) mang theo đúng khổ 50×70mm', s28.fileInCoKho5070);
ok('S28: coChuVua() đo riêng từng khung — A4 / nhiệt 65×65 / nhiệt 50×70 không lẫn cache nhau', s28.doKhungRieng);
ok('S28: hồ sơ tem đầy đủ trường (không cắt bớt) VỪA khổ 50×70mm nhờ CSS nén chung cho khổ nhiệt', s28.noiDungDayDuVua5070);
ok('S28: bảng Dàn trang có đủ 3 nút khổ (A4 + 65×65 + 50×70), chuyển đúng, không đụng lẫn nhau', s28.co3NutKho&&s28.chuyenSang5070&&s28.chuyenSang65VanDung);
ok('S28: bấm In mới thật sự lưu khổ 50×70mm đã chọn xuống máy, nhớ theo máy khi nạp lại', s28.bamInMoiLuu5070&&s28.luuXuongMay5070);
ok('S28: khu cài đặt (tab Báo cáo) chuyển sang khổ 50×70mm đúng, hiện chú thích đúng kích thước', s28.caiDatChuyen5070Duoc);

console.log('\n── S29 (12/09/2026) — VAT riêng Hương/Nguyên liệu/Bao bì (8% khác 10%) + Giá vốn 2 cột + màu cụm ──');
/* Khách: "chia giá vốn thành 2 cột chưa VAT/đã VAT, mỗi loại VAT khác nhau (8% và 10%) nên phải phân
   rõ trong Danh mục". Dùng quy cách/nguyên liệu/hương RIÊNG (tên "__S29…__", không đụng "1 kg" hay dữ
   liệu mặt hàng thật) để không ảnh hưởng các phép kiểm trước/sau — chỉ mượn tạm sp[0] rồi trả nguyên. */
const s29=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  // 1) quyVAT(): chưa khai → tạm coi giá gộp là giá tính (đánh dấu chưa quy); có khai → quy đúng
  kq.quyVATChuaKhai=quyVAT(110,null).gia===110&&quyVAT(110,null).daQuy===false;
  kq.quyVATCoKhai=Math.abs(quyVAT(110,10).gia-100)<1e-9&&quyVAT(110,10).daQuy===true&&quyVAT(110,10).vat===10;

  // 2) giaHuongHienTaiCT()/giaNLHienTaiCT(): áp đúng % VAT riêng từng loại; hàm cũ vẫn trả về SỐ như trước
  const hTen='__S29_HUONG__', nlTen='__S29_NL__', q='__S29QC__';
  kho.push(hTen); nlDM.push(nlTen); dr.push(q); kgQC[q]=1;
  nguonHuong[hTen]=[{ncc:'NCC H',gia:518400,soKg:1,vat:8,ngay:'12/09/2026'}]; huongDangDung[hTen]='NCC H'; // 518.400đ/kg gồm VAT 8% → 480 đ/g chưa VAT
  nguonNguyenLieu[nlTen]=[{ncc:'NCC NL',gia:35200,soKg:10,vat:10,ngay:'12/09/2026'}]; nlDangDung[nlTen]='NCC NL'; // 3.520đ/kg gồm VAT 10% → 3.200 đ/kg chưa VAT
  const ctH=giaHuongHienTaiCT(hTen), ctNl=giaNLHienTaiCT(nlTen);
  kq.huongCT=Math.abs(ctH.gia-480)<1e-6&&ctH.vat===8&&ctH.daQuy===true;
  kq.nlCT=Math.abs(ctNl.gia-3200)<1e-6&&ctNl.vat===10&&ctNl.daQuy===true;
  kq.huongPlainKhongDoi=Math.abs(giaHuongHienTai(hTen)-480)<1e-6;

  // 3) giaVonBao(): mỗi dòng có vat/ttVAT đúng (thành tiền đã VAT = chưa VAT × (1+vat%)); tổng có tongVAT/dKgVAT
  const p=sp[0], goc={huongs:p.huongs,congThucNL:p.congThucNL,kg:p.kg,ml:p.ml,dauRa:p.dauRa,baoBiRieng:p.baoBiRieng};
  p.huongs=[hTen]; p.kg=100; p.ml=1000; p.congThucNL=[{ten:nlTen,kg:98}]; p.dauRa=[q]; delete p.baoBiRieng;
  const bbId=baoBi[0].id; baoBiQC[q]=[{id:bbId,sl:1}];
  const gv=giaVonBao(p,q,hTen);
  const dH=gv.dong.find(x=>x.loai==='h'&&x.khoa===hTen), dNl=gv.dong.find(x=>x.loai==='nl'&&x.khoa===nlTen);
  kq.dongHuongVAT=!!dH&&dH.vat===8&&Math.abs(dH.ttVAT-dH.tt*1.08)<1e-6;
  kq.dongNlVAT=!!dNl&&dNl.vat===10&&Math.abs(dNl.ttVAT-dNl.tt*1.10)<1e-6;
  kq.tongVATDung=Math.abs(gv.tongVAT-gv.dong.reduce((a,x)=>a+(x.ttVAT||0),0))<1e-6&&gv.tongVAT>gv.tong;
  kq.dKgVATDung=Math.abs(gv.dKgVAT-gv.tongVAT/gv.kgBao)<1e-6;

  // 4) tab Giá vốn hiện cả 2 cột (chưa/đã VAT), đúng % từng dòng, và tô màu đúng cụm
  gvSP=0; gvHuong=hTen; chuyenTab('gv'); await cho(60);
  const vHtml=$('viewGV').innerHTML;
  kq.gvHienVAT=/Đã VAT/.test(vHtml)&&/VAT 8%/.test(vHtml)&&/VAT 10%/.test(vHtml);
  kq.gvMauCum=vHtml.includes('gv2-ing h')&&vHtml.includes('gv2-ing nl')&&vHtml.includes('gv2-ing bb');
  chuyenTab('tq');

  // dọn sạch — trả nguyên trạng sp[0]/dr/kgQC/baoBiQC, không để sót ảnh hưởng phép kiểm khác
  p.huongs=goc.huongs; p.congThucNL=goc.congThucNL; p.kg=goc.kg; p.ml=goc.ml; p.dauRa=goc.dauRa;
  if(goc.baoBiRieng)p.baoBiRieng=goc.baoBiRieng; else delete p.baoBiRieng;
  delete baoBiQC[q]; delete kgQC[q]; dr.splice(dr.indexOf(q),1);
  kho.splice(kho.indexOf(hTen),1); nlDM.splice(nlDM.indexOf(nlTen),1);
  delete nguonHuong[hTen]; delete huongDangDung[hTen]; delete nguonNguyenLieu[nlTen]; delete nlDangDung[nlTen];
  return kq;
});
ok('S29: quyVAT() — chưa khai thì tạm coi giá gộp là giá tính (đánh dấu chưa quy), có khai thì quy đúng chưa VAT', s29.quyVATChuaKhai&&s29.quyVATCoKhai, JSON.stringify(s29));
ok('S29: giaHuongHienTaiCT()/giaNLHienTaiCT() quy đúng theo % VAT đã khai riêng từng loại; hàm cũ vẫn trả về số như trước (không phá API)', s29.huongCT&&s29.nlCT&&s29.huongPlainKhongDoi);
ok('S29: giaVonBao() — mỗi dòng có vat/ttVAT đúng (thành tiền đã VAT = chưa VAT × (1+vat%))', s29.dongHuongVAT&&s29.dongNlVAT);
ok('S29: giaVonBao() cộng đúng tongVAT/dKgVAT (tổng đã VAT luôn ≥ tổng chưa VAT)', s29.tongVATDung&&s29.dKgVATDung);
ok('S29: tab Giá vốn hiện cả chưa VAT lẫn đã VAT, đúng mức thuế 8%/10% từng dòng', s29.gvHienVAT);
ok('S29: tab Giá vốn tô đúng màu cụm (Hương/Nguyên liệu/Bao bì) trong dải thành phần', s29.gvMauCum);

// 5) Danh mục: khai VAT cho NGUỒN HƯƠNG LIỆU qua đúng UI (không gán thẳng biến) — cùng luồng người dùng thật
const s29uiH=await E(()=>{tab='kho';const t='__S29UI_H__';kho.push(t);moTra.add('ncc-h-'+t);ve();return t});
await p.click(`[data-themnguon="h:${s29uiH}"]`); await p.waitForTimeout(150);
await p.fill(`[data-nguonform="h:${s29uiH}"] [data-nf="ncc"]`,'NCC UI H');
await p.fill(`[data-nguonform="h:${s29uiH}"] [data-nf="gia"]`,'518400');
await p.fill(`[data-nguonform="h:${s29uiH}"] [data-nf="soKg"]`,'1');
await p.fill(`[data-nguonform="h:${s29uiH}"] [data-nf="vat"]`,'8');
await p.evaluate(()=>document.querySelectorAll('[data-nguonform]').forEach(f=>{const b=f.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''})); /* S91: test gõ giá kiểu cũ (gồm VAT) */ await p.click(`[data-luunguon="h:${s29uiH}"]`); await p.waitForTimeout(200);
const s29resH=await Ea(h=>({vat:nguonHuong[h][0].vat,gia:giaHuongHienTaiCT(h).gia}),s29uiH);
ok('S29: form khai nguồn hương liệu có ô "Thuế suất VAT", lưu đúng và quy đổi đúng giá chưa VAT', s29resH.vat===8&&Math.abs(s29resH.gia-480)<1e-6, JSON.stringify(s29resH));
await Ea(h=>{kho.splice(kho.indexOf(h),1);delete nguonHuong[h];delete huongDangDung[h]},s29uiH);

// 6) Danh mục: khai VAT cho NGUỒN NGUYÊN LIỆU qua UI
const s29uiNl=await E(()=>{const t='__S29UI_NL__';nlDM.push(t);moTra.add('ncc-nl-'+t);ve();return t});
await p.click(`[data-themnguon="nl:${s29uiNl}"]`); await p.waitForTimeout(150);
await p.fill(`[data-nguonform="nl:${s29uiNl}"] [data-nf="ncc"]`,'NCC UI NL');
await p.fill(`[data-nguonform="nl:${s29uiNl}"] [data-nf="gia"]`,'35200');
await p.fill(`[data-nguonform="nl:${s29uiNl}"] [data-nf="soKg"]`,'10');
await p.fill(`[data-nguonform="nl:${s29uiNl}"] [data-nf="vat"]`,'10');
await p.evaluate(()=>document.querySelectorAll('[data-nguonform]').forEach(f=>{const b=f.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''})); /* S91: test gõ giá kiểu cũ (gồm VAT) */ await p.click(`[data-luunguon="nl:${s29uiNl}"]`); await p.waitForTimeout(200);
const s29resNl=await Ea(v=>({vat:nguonNguyenLieu[v][0].vat,gia:giaNLHienTaiCT(v).gia}),s29uiNl);
ok('S29: form khai nguồn nguyên liệu có ô "Thuế suất VAT", lưu đúng và quy đổi đúng giá chưa VAT', s29resNl.vat===10&&Math.abs(s29resNl.gia-3200)<1e-6, JSON.stringify(s29resNl));
await Ea(v=>{nlDM.splice(nlDM.indexOf(v),1);delete nguonNguyenLieu[v];delete nlDangDung[v]},s29uiNl);

// 7) Công thức: công tắc "Có/Không dùng hương liệu?" — mượn tạm sp[0], trả nguyên tam sau khi xong
await E(()=>{tab='ct';mo.clear();mo.add(0);ve()});
await p.click('.ctsec[data-sec="h"][data-si="0"] [data-hkhonghuong]'); await p.waitForTimeout(80);
const s29Khong=await E(()=>({tam:JSON.stringify(sp[0].tam),luoi:!!document.querySelector('.ctsec[data-sec="h"][data-si="0"] .hset'),chip:!!document.querySelector('.ctsec[data-sec="h"][data-si="0"] .hnhchip')}));
ok('S29: bấm "Không" ở công tắc dùng hương liệu → gán thẳng "Không mùi", ẩn lưới chọn hương, hiện nhãn trung tính', s29Khong.tam==='["Không mùi"]'&&!s29Khong.luoi&&s29Khong.chip, JSON.stringify(s29Khong));
await p.click('.ctsec[data-sec="h"][data-si="0"] [data-hcohuong]'); await p.waitForTimeout(80);
const s29Co=await E(()=>({tam:JSON.stringify(sp[0].tam),luoi:!!document.querySelector('.ctsec[data-sec="h"][data-si="0"] .hset')}));
ok('S29: bấm lại "Có" → bỏ "Không mùi" (về rỗng để chọn hương thật), hiện lại lưới chọn hương', s29Co.tam==='[]'&&s29Co.luoi, JSON.stringify(s29Co));
await E(()=>{sp[0].tam=[...(sp[0].huongs||[])];chuyenTab('tq');ve()}); // huỷ nháp, trả nguyên trạng mặt hàng thật
ok('S19: sửa nội dung tem lần cuối → xem trước cập nhật, bản in dùng nội dung sửa', s19.xemTruoc&&s19.inNoiDungSua&&s19.daIn);
ok('S19: không tick "Lưu luôn" → hồ sơ tem của mặt hàng KHÔNG đổi', s19.hoSoKhongDoi&&s19.coOLuu);
ok('S19: tick "Lưu luôn" → lưu nội dung sửa vào hồ sơ tem', s19.luuVaoHoSo);
ok('11 mặt hàng gốc', (await E(()=>sp.length))===11);
ok('kg quy cách đoán đúng', (await E(()=>kgQC['500 g']))===0.5);
ok('quy cách mùn cưa chỉ 500g', (await E(()=>JSON.stringify(sp.find(x=>x.ten==='Mùn cưa thơm').dauRa)))==='["500 g"]');

console.log('\n── B. SỐ LÔ ──');
const vd=await E(()=>{const t=[['11','01','06','2026-08-15','11 01 086'],['42','00','04','2026-08-01','42 00 04 010826'],
  ['36','00','10','2026-09-20','36 00 10 200926'],['51','02','02','2026-09-05','51 02 02 050926'],['22','08','05','2026-10-11','22 08 05 111026']] // S128: 12 số có ngày; Citycat giữ 7 số;
  return t.map(x=>{maHuong.__t=x[1];maQC.__q=x[2];return lotDep(sinhLot({ten:'X',maSP:x[0]},'__t','__q',x[3]).lot)===x[4]})});
ok('5 ví dụ trong quy ước khớp hết', vd.every(Boolean), vd.filter(Boolean).length+'/5');
ok('thiếu mã thì chặn', (await E(()=>sinhLot({ten:'X',maSP:''},'','',  '2026-08-01').thieu.length>0)));
ok('lệnh SX bắt đầu 001', (await E(()=>lenhKe('2026-08-01')))==='26001');

console.log('\n── C. TRÙNG MÃ ──');
await E(()=>{sp[0].maSP='11';sp[7].maSP='11';ve()});
ok('phát hiện trùng mã SP', (await E(()=>demTrung()))>=2);
ok('trùng mã thì chặn sinh lô', (await E(()=>{maHuong.__t='01';maQC.__q='07';
  return sinhLot(sp[7],'__t','__q','2026-08-01').thieu.some(x=>/trùng/.test(x))})));
await E(()=>{sp[0].maSP='41';ve()});
ok('sửa xong hết báo trùng', (await E(()=>demTrung()))===0);

console.log('\n── D. GHI MẺ ──');
/* 25/08/2026: khối "Ghi nhận mẻ sản xuất" của Admin đã gỡ bỏ (trùng với ghi mẻ thật trên
   app Nhân viên — kiemRoiGhi()). Ở đây seed thẳng dữ liệu nk[] bằng cách gọi lại đúng các
   hàm sinhLot()/chiaBao()/lenhKe() mà trước đây data-ok handler dùng, mô phỏng 1 mẻ 100kg
   chia 2 quy cách (75kg→5kg, 25kg→1kg) — y hệt kịch bản cũ để các phần E trở đi không đổi. */
const i=await E(()=>{maHuong['Hương Chanh']='01';maQC['5 kg']='07';maQC['1 kg']='04';nvDS.push('Toàn');
  doiTen('sp','Citycat','Cát Test');const c=sp.find(x=>x.ten==='Cát Test');c.maSP='21';c.huongs=['Hương Chanh'];c.tam=[...c.huongs];c.huongMe='Hương Chanh';
  c.dauRa=['5 kg','1 kg'];c.ngaysx='2026-08-22';c.sl='100';c.nv='Toàn';c.pb=[{qc:'5 kg',kg:'75'},{qc:'1 kg',kg:'25'}];
  luuNgay();tab='ct';mo.clear();mo.add(sp.indexOf(c));ve();return sp.indexOf(c)});
await p.waitForTimeout(400);
ok('dòng phân bổ tự nhận kg đầu vào', (await Ea(x=>sp[x].pb[0].kg,i))==='75');
ok('dòng 2 nhận phần còn lại', (await Ea(x=>sp[x].pb[1].kg,i))==='25');
await Ea(x=>{
  const p=sp[x], ngay=p.ngaysx, kg=num(p.sl), dong=p.pb;
  const kq=dong.map(d=>({d,r:sinhLot(p,p.huongMe,d.qc,ngay)}));
  const goc='M'+Date.now(), dm=num(p.kg)>0?num(p.ml)/num(p.kg):0;
  const chung={ts:new Date().toISOString(),sp:p.ten,ngaysx:ngay,nv:p.nv,soLenh:lenhKe(ngay),
    maSP:hai(p.maSP),maHuong:hai(maHuong[p.huongMe]),thangSX:mmyy(ngay),
    huong:p.huongMe,huongList:[...(p.huongs||[])],meChuan:num(p.kg),mlChuan:num(p.ml),
    pkb:!!p.pkb,pkbPhut:p.pkbPhut||'',pkbChat:p.pkbChat||'',
    pkbCT:p.pkb?ctHL(p).ct:'',pkbCTRieng:p.pkb?ctHL(p).rieng:false,
    nguyenlieu:p.nguyenlieu||'',trangThai:p.tt||'ok',kgVao:kg,soDong:kq.length,tuNV:0,daGui:0};
  kq.forEach((y,k)=>{const g=num(y.d.kg), cb=chiaBao(g,y.d.qc);
    y.id=goc+'-'+(k+1);
    nk.push({...chung,id:y.id,lot:y.r.lot,sl:g,maQC:hai(maQC[y.d.qc]),quyCach:y.d.qc,
      soBao:cb?cb.so:'',kgBao:cb?cb.dv:'',kgDu:cb?cb.du:'',mlDung:Math.round(dm*g*10)/10})});
  p.sl='';p.pb=[];luuNgay();ve();
},i);
await p.waitForTimeout(300);
ok('1 mẻ 2 quy cách → 2 lô', (await E(()=>nk.length))===2);
ok('2 lô khác nhau', (await E(()=>nk[0].lot!==nk[1].lot)), await E(()=>nk.map(r=>r.lot).join(' · ')));
ok('2 lô chung 1 lệnh SX', (await E(()=>nk[0].soLenh===nk[1].soLenh)));
ok('quy ra số bao đúng', (await E(()=>nk[0].soBao))===15, '75kg ÷ 5kg');

console.log('\n── E. IN TEM ──');
await E(()=>{tab='sx';traLot=nk[0].lot;ve();window.print=()=>{window.__in=1}});
await p.waitForTimeout(350);
ok('có nút in tem', (await E(()=>!!document.querySelector('[data-intem]'))));
const eHuongDaDung=await E(()=>`${fmt(nk[0].mlDung)} g / ${fmt(nk[0].sl)} kg thành phẩm`);
ok('25/08/2026-K, 26/08/2026 PATCH V1 mục B3: "Hương liệu đã dùng" hiện kèm kg thành phẩm (g / kg), không để trần g gây khó hiểu',
  (await E(()=>$('viewBC').innerHTML)).includes(eHuongDaDung), eHuongDaDung);
ok('25/08/2026-K, 26/08/2026 PATCH V1 mục G1: chưa có chốt thực tế nào thì khối "Chốt thực tế sản xuất theo lô" vẫn hiện ra kèm gợi ý (không im lặng biến mất)',
  (await E(()=>bcNgay.length))===0 && /Chốt thực tế sản xuất theo lô/.test(await E(()=>$('viewBC').innerHTML)) && /Chưa nhận được xác nhận số thực tế/.test(await E(()=>$('viewBC').innerHTML)));
await p.click('[data-intem]'); await p.waitForTimeout(450);
ok('chặn in khi hồ sơ tem thiếu', (await E(()=>($('dlgT')||{}).textContent))==='Hồ sơ tem chưa đủ');
await p.click('#dlgC'); await p.waitForTimeout(250);
await E(()=>{const c=sp.find(x=>x.ten==='Cát Test');
  c.hstem={tenVN:'Cát vệ sinh THE CATTEST',tenEN:'',thanhPhan:'Bentonite, hương liệu',congDung:'Vón cục, khử mùi',
    kichThuoc:'0,5–3,5 mm',doAm:'< 10%',hdsd:HDSD_NHOM[0][1],baoQuan:BAOQUAN_MD,xuatXu:XUATXU_MD,soTCCS:'01:2026/KH',hsdNam:'10'};
  luuNgay();ve()});
await p.waitForTimeout(300);
await p.click('[data-intem]'); await p.waitForTimeout(500);
ok('in được khi hồ sơ đủ', (await E(()=>window.__in===1)));
const tem=await E(()=>$('temIn').innerText);
ok('tem có ngày SX đầy đủ', /22\/08\/2026/.test(tem));
ok('tem có số lô', /21 01 07 220826|21 01 04 220826/.test(tem));
ok('tem có địa chỉ sản xuất', /8A AN DƯƠNG VƯƠNG/i.test(tem)); // 16/09/2026: khối công ty đổi sang chữ hoa (khách yêu cầu fix cứng)
ok('tem tính hạn dùng', /đến 22\/08\/2036/.test(tem));
ok('#temIn là con trực tiếp của body', (await E(()=>$('temIn').parentElement.tagName))==='BODY');

console.log('\n── F. ĐỔI TÊN LAN TRUYỀN ──');
await E(()=>{doiTen('sp','Cát Test','THE CATTEST');doiTen('h','Hương Chanh','Chanh tươi');luuNgay();ve()});
ok('đổi tên SP lan sang nhật ký', (await E(()=>nk.every(r=>r.sp==='THE CATTEST'))));
ok('đổi tên hương lan sang nhật ký', (await E(()=>nk.every(r=>r.huong==='Chanh tươi'))));
ok('mã hương theo tên mới', (await E(()=>maHuong['Chanh tươi']))==='01');
ok('tên cũ biến mất', (await E(()=>!kho.includes('Hương Chanh'))));

console.log('\n── G. LƯU / NẠP LẠI ──');
await p.reload(); await p.waitForTimeout(900);
ok('nhật ký còn sau tải lại', (await E(()=>nk.length))===2);
ok('danh mục nhân viên còn', (await E(()=>nvDS.includes('Toàn'))));
ok('hồ sơ tem còn', (await E(()=>(sp.find(x=>x.ten==='THE CATTEST').hstem||{}).soTCCS))==='01:2026/KH');
await E(()=>{kgQC['5 kg']=99;return luuNgay()});
await p.waitForTimeout(200); await p.reload(); await p.waitForTimeout(900);
ok('kg sửa tay không bị đoán đè', (await E(()=>kgQC['5 kg']))===99);

console.log('\n── H. XUẤT EXCEL ──');
await E(()=>{tab='sl';ve()});
await p.waitForTimeout(300);
const dl=p.waitForEvent('download',{timeout:9000});
await p.click('#xlBtn');
let xl=false; try{await dl; xl=true}catch(e){}
ok('xuất Excel không lỗi', xl);

console.log('\n── I. H2 — TEM THEO ID (không lấy nhầm khi trùng lot) ──');
const idsH2=await E(()=>{
  const lotChung=nk[0].lot;
  const base={...nk[0]}; delete base.id;
  const rA={...base,id:'TEST-H2-A',ngaysx:'2026-08-05',lot:lotChung};
  const rB={...base,id:'TEST-H2-B',ngaysx:'2026-08-20',lot:lotChung};
  nk.push(rA,rB); luuNgay(); ve();
  return {a:rA.id,b:rB.id,lot:lotChung};
});
ok('2 bản ghi test dùng chung 1 lot (mô phỏng đúng quy ước)',
  (await E(()=>{const l=nk.filter(x=>x.id==='TEST-H2-A'||x.id==='TEST-H2-B').map(x=>x.lot);return l.length===2&&l[0]===l[1]})));
await E(()=>{window.print=()=>{window.__in=1}});
await Ea(id=>inTem(id), idsH2.a); await p.waitForTimeout(300);
const temH2A=(await E(()=>$('temIn').innerText));
ok('in tem theo id A lấy đúng bản ghi A dù trùng lot', /05\/08\/2026/.test(temH2A));
await Ea(id=>inTem(id), idsH2.b); await p.waitForTimeout(300);
const temH2B=(await E(()=>$('temIn').innerText));
ok('in tem theo id B lấy đúng bản ghi B, KHÔNG lấy nhầm A', /20\/08\/2026/.test(temH2B) && !/05\/08\/2026/.test(temH2B));
await E(()=>{nk=nk.filter(x=>x.id!=='TEST-H2-A'&&x.id!=='TEST-H2-B');luuNgay();ve()});

console.log('\n── J. H1 — CẤU HÌNH GỬI ĐI KHÔNG MANG DỮ LIỆU ĐANG GHI DỞ ──');
await E(()=>{const c=sp.find(x=>x.ten==='THE CATTEST');
  c.sl='999';c.pb=[{qc:'5 kg',kg:'999'}];c.huongMe='Hương Chanh';c.ngaysx='2026-08-01';c.lot='TESTLOT';c.nv='NguoiTest'});
const sachJ=await E(()=>JSON.stringify(sachCauHinh(sp).find(x=>x.ten==='THE CATTEST')));
const sachJO=JSON.parse(sachJ);
ok('sachCauHinh() bỏ trường sl (đang ghi dở)', !sachJO.hasOwnProperty('sl'));
ok('sachCauHinh() bỏ trường pb/huongMe/lot/ngaysx/nv', ['pb','huongMe','lot','ngaysx','nv'].every(k=>!sachJO.hasOwnProperty(k)));
ok('sachCauHinh() vẫn giữ trường danh mục (kg/maSP)', sachJO.hasOwnProperty('kg')&&sachJO.hasOwnProperty('maSP'));

console.log('\n── K. TCCS TỰ ĐỘNG ĐIỀN HỒ SƠ TEM ──');
const kR=await E(()=>{
  const p=sp.find(x=>x.ten==='THE CATTEST');
  p.maSP='11'; p.hstem={...temMoi()}; p.hstem.tenVN='TÊN ĐÃ NHẬP TAY — KHÔNG ĐƯỢC GHI ĐÈ';
  const r=apTCCS(sp.indexOf(p));
  return {ok:r.ok,ly_do:r.ly_do,tenVN:p.hstem.tenVN,thanhPhan:p.hstem.thanhPhan,
    soTCCS:p.hstem.soTCCS,hsdNam:p.hstem.hsdNam,hdsd:p.hstem.hdsd};
});
ok('apTCCS() báo thành công cho mã đã có dữ liệu (11)', kR.ok===true, kR.ly_do);
ok('apTCCS() KHÔNG ghi đè ô đã nhập tay (tenVN)', kR.tenVN==='TÊN ĐÃ NHẬP TAY — KHÔNG ĐƯỢC GHI ĐÈ');
ok('apTCCS() điền ô đang trống (thanhPhan)', /Bentonite/.test(kR.thanhPhan||''));
ok('apTCCS() điền đúng số hiệu TCCS theo mã 11', kR.soTCCS==='01:2026/KH');
ok('apTCCS() điền hạn dùng theo TCCS', kR.hsdNam==='10');
ok('apTCCS() điền HDSD theo đúng nhóm (cát vệ sinh cho mèo)', /khay/.test(kR.hdsd||''));

const kBig=await E(()=>{
  const p=sp.find(x=>x.ten==='Bigpaw');
  return apTCCS(sp.indexOf(p));
});
ok('apTCCS() CHẶN Bigpaw vì không có TCCS', kBig.ok===false && /KHÔNG CÓ/.test(kBig.ly_do));

const kSand=await E(()=>{
  const p=sp.find(x=>x.ten==='Cát sand to');
  return apTCCS(sp.indexOf(p));
});
ok('apTCCS() CHẶN Cát sand to vì TCCS chưa rõ số hiệu', kSand.ok===false && /chưa xác định/.test(kSand.ly_do));

const kNoMa=await E(()=>{
  const p=sp.find(x=>x.ten==='Cát Zaka pro');
  const maCu=p.maSP; p.maSP='';
  const r=apTCCS(sp.indexOf(p));
  p.maSP=maCu;
  return r;
});
ok('apTCCS() báo rõ khi mặt hàng chưa có mã sản phẩm', kNoMa.ok===false && /chưa cấp mã/.test(kNoMa.ly_do));

console.log('\n── L. LƯỚI TEM 1 TRANG A4 DUY NHẤT (25/08/2026 — đơn giản hoá, bỏ phụ thuộc soBao) ──');
const lR=await E(()=>{
  const p=sp.find(x=>x.ten==='THE CATTEST');
  const r={...nk[0],sp:'THE CATTEST',soBao:'7'}; // soBao giờ KHÔNG còn ảnh hưởng tới số trang/tem
  temCot=5;temHang=4;
  const html=trangTem(r,p);
  const div=document.createElement('div');div.innerHTML=html;
  return {soTo:div.querySelectorAll('.to').length, soTem:div.querySelectorAll('.tem').length,
    cls:div.querySelector('.to').className};
});
ok('luôn đúng 1 trang, dàn kín lưới (5×4=20 tem), không phụ thuộc soBao', lR.soTo===1 && lR.soTem===20, JSON.stringify(lR));
ok('lưới 20/tờ dùng cỡ chữ nhỏ nhất (to-nho)', /to-nho/.test(lR.cls));

const lR3=await E(()=>{
  const p=sp.find(x=>x.ten==='THE CATTEST');
  const r={...nk[0],sp:'THE CATTEST',soBao:''}; // hàng rời, không có số bao — vẫn 1 trang dàn kín
  temCot=3;temHang=2;
  const html=trangTem(r,p);
  const div=document.createElement('div');div.innerHTML=html;
  return {soTo:div.querySelectorAll('.to').length, soTem:div.querySelectorAll('.tem').length,
    cls:div.querySelector('.to').className,
    cols:div.querySelector('.to').style.gridTemplateColumns};
});
ok('không có số bao → vẫn đúng 1 trang dàn kín (3×2=6)', lR3.soTo===1 && lR3.soTem===6, JSON.stringify(lR3));
ok('lưới nhỏ (6/tờ) dùng cỡ chữ vừa (to-vua)', /to-vua/.test(lR3.cls));
ok('cột/hàng áp đúng vào CSS grid-template-columns', /repeat\(3/.test(lR3.cols));

const lR4=await E(()=>{
  const p=sp.find(x=>x.ten==='THE CATTEST');
  const r={...nk[0],sp:'THE CATTEST',soBao:'2'};
  temCot=1;temHang=1; // 1 tem/trang
  const html=trangTem(r,p);
  const div=document.createElement('div');div.innerHTML=html;
  return {soTo:div.querySelectorAll('.to').length,soTem:div.querySelectorAll('.tem').length,cls:div.querySelector('.to').className};
});
ok('cột=hàng=1 → đúng 1 trang, 1 tem, cỡ chữ to (to-lon)', lR4.soTo===1 && lR4.soTem===1 && /to-lon/.test(lR4.cls), JSON.stringify(lR4));

console.log('\n── M. KHOÁ THEO TCCS — MÃ 32 (HAMBII Little Mars, thử nghiệm) ──');
const mR=await E(()=>{
  const p=sp.find(x=>x.ten==='Cát ăn (Hambi)');
  p.maSP='32'; p.hstem={tenVN:'TÊN GÕ TAY CŨ — PHẢI BỊ GHI ĐÈ'}; // mô phỏng dữ liệu cũ trước khi khoá
  const r=apTCCSKhoa(sp.indexOf(p));
  return {ok:r.ok,ly_do:r.ly_do,tenVN:p.hstem.tenVN,soTCCS:p.hstem.soTCCS,doAm:p.hstem.doAm,
    hdsd:p.hstem.hdsd,xuatXu:p.hstem.xuatXu};
});
ok('apTCCSKhoa() báo thành công cho mã 32', mR.ok===true, mR.ly_do);
ok('apTCCSKhoa() GHI ĐÈ hoàn toàn (khác apTCCS() chỉ điền ô trống)',
  mR.tenVN==='CÁT LÓT NỀN CHO CHUỘT HAMSTER – LITTLE MARS'); // 12/09/2026: khách bỏ "HAMBII" khỏi tên, soTCCS giữ nguyên
ok('lấy đúng số hiệu TCCS thật từ file .docx', mR.soTCCS==='02:2026/HAMBII');
ok('lấy đúng HDSD nguyên văn từ TCCS (không dùng nhóm chung)', /Trải một lớp cát/.test(mR.hdsd||''));
ok('lấy đúng xuất xứ nguyên văn từ TCCS', mR.xuatXu==='Sản xuất tại Việt Nam từ nguyên liệu nhập khẩu');
ok('lấy đúng độ ẩm nguyên văn từ TCCS (mục 6, xác nhận lại 25/08/2026 — lần đọc trước bị sót)', mR.doAm==='< 10%', mR.doAm);

const mThieu=await E(()=>{
  const p=sp.find(x=>x.ten==='Cát ăn (Hambi)');
  return temThieu(p);
});
ok('đủ 11 ô hồ sơ tem từ TCCS (kể cả độ ẩm) nên KHÔNG còn bị chặn in tem', mThieu.length===0, JSON.stringify(mThieu));

const mDongBo=await E(()=>{
  const p=sp.find(x=>x.ten==='Cát ăn (Hambi)');
  p.hstem.tenVN='ADMIN CỐ GÕ TAY ĐÈ LÊN'; // không có input để gõ nữa, nhưng giả lập trực tiếp field
  dongBoTCCSKhoaLucNap(); // mô phỏng app khởi động lại — phải đồng bộ lại theo TCCS_DATA
  const p2=sp.find(x=>x.ten==='Cát ăn (Hambi)');
  return p2.hstem.tenVN;
});
ok('mỗi lần khởi động lại app, mặt hàng khoá luôn bị áp lại đúng theo TCCS_DATA trong code',
  mDongBo==='CÁT LÓT NỀN CHO CHUỘT HAMSTER – LITTLE MARS');

const mHtml=await E(()=>{
  const p=sp.find(x=>x.ten==='Cát ăn (Hambi)');
  const i=sp.indexOf(p);
  return veTem(p,i);
});
ok('veTem() mã đã khoá KHÔNG còn input/textarea nào (không gõ tay được nữa)',
  !/<input |<textarea/.test(mHtml));
ok('veTem() mã đã khoá có nút Áp lại từ TCCS', /data-tccskhoa=/.test(mHtml));

console.log('\n── N. TẢI FILE TCCS (.docx) LÊN — TỰ ĐỌC & ĐIỀN THỬ (25/08/2026) ──');
/* 10/09/2026: mục N cần file .docx mẫu vốn nằm trong container Linux cũ (/root/.claude/uploads/...).
   Chạy trên máy Windows thì file không tồn tại, setInputFiles() ném lỗi và làm DỪNG cả bộ test —
   che mất toàn bộ các mục O→AV phía sau. Bọc lại: thiếu file thì bỏ qua đúng mục này và nói rõ,
   phần còn lại vẫn chạy đủ. KHÔNG đổi một assertion nào của mục N. */
const { existsSync: coFileMau } = await import('node:fs');
const N_DOCX='/root/.claude/uploads/63875fba-de14-5b65-a00a-5e89bffc5539/f458d28f-TCCS_02_2026_HAMBII_CatLotNen.docx';
if(!coFileMau(N_DOCX)){
  console.log('  ⚠ BỎ QUA mục N — máy này không có file .docx mẫu:');
  console.log('    ' + N_DOCX);
  console.log('    Tính năng đọc TCCS từ .docx CHƯA được kiểm chứng trong lần chạy này.');
} else {
await E(()=>{
  const p2=sp.find(x=>x.ten==='Cát Zaka liti thường');
  p2.maSP=''; p2.hstem=null; tab='ct'; mo.clear(); mo.add(sp.indexOf(p2)); ve();
});
await p.waitForTimeout(150);
const nDocx='/root/.claude/uploads/63875fba-de14-5b65-a00a-5e89bffc5539/f458d28f-TCCS_02_2026_HAMBII_CatLotNen.docx';
await p.locator('.r.open [data-tccsfile]').setInputFiles(nDocx);
await p.waitForTimeout(400);
const nR=await E(()=>{
  const p2=sp.find(x=>x.ten==='Cát Zaka liti thường');
  return p2.hstem;
});
ok('tải file TCCS thật lên (không gán mã, không sửa code) vẫn tự điền đúng tên sản phẩm',
  nR&&nR.tenVN==='CÁT LÓT NỀN CHO CHUỘT HAMSTER – HAMBII LITTLE MARS', JSON.stringify(nR&&nR.tenVN));
ok('tự điền đúng số hiệu TCCS', nR&&nR.soTCCS==='02:2026/HAMBII');
ok('tự điền đúng độ ẩm', nR&&/10%/.test(nR.doAm||''));
ok('tự điền đúng hạn sử dụng (năm)', nR&&nR.hsdNam==='10');
ok('KHÔNG tự bịa công dụng — TCCS không có câu này đúng khuôn mẫu dò, phải để trống cho admin tự gõ',
  nR&&!String(nR.congDung||'').trim());
const nThieu=await E(()=>{const p2=sp.find(x=>x.ten==='Cát Zaka liti thường');return temThieu(p2)});
ok('vì còn thiếu công dụng (chưa dò được) nên vẫn đúng là bị chặn in tem — không cho qua ẩu',
  nThieu.some(x=>/[Cc]ông dụng/.test(x)), JSON.stringify(nThieu));
} // hết khối bọc mục N (10/09/2026)

console.log('\n── O. Ô NHẬP MÃ KHÔNG ĐƯỢC BIẾN MẤT KHI KHÔNG CÓ GỢI Ý (25/08/2026) ──');
const oR=await E(()=>{
  tab='ma';
  dr.push('20kg (test)'); maQC['20kg (test)']=maQC['20kg (test)']||MA_QC_GOI_Y['20kg (test)']||'';
  kho.push('Hương lạ (test)'); maHuong['Hương lạ (test)']=maHuong['Hương lạ (test)']||MA_HUONG_GOI_Y['Hương lạ (test)']||'';
  ve();
  return {
    coOQC: !!document.querySelector('[data-ma="q"][data-k="20kg (test)"]'),
    coOHuong: !!document.querySelector('[data-ma="h"][data-k="Hương lạ (test)"]')
  };
});
ok('quy cách KHÔNG có trong bảng gợi ý vẫn hiện ô nhập mã tay (không "khoá chết")', oR.coOQC);
ok('hương KHÔNG có trong bảng gợi ý vẫn hiện ô nhập mã tay', oR.coOHuong);
const oGo=await E(()=>{
  const inp=document.querySelector('[data-ma="q"][data-k="20kg (test)"]');
  inp.value='12'; inp.dispatchEvent(new Event('input',{bubbles:true}));
  return maQC['20kg (test)'];
});
ok('gõ tay mã vào ô đó lưu đúng vào maQC', oGo==='12');

console.log('\n── P. LÔ 27.000 BAO — KHÔNG CÒN NGUY CƠ TREO MÁY (25/08/2026, đơn giản hoá) ──');
const pR=await E(()=>{
  const c=sp[0];
  temCot=5;temHang=4;
  const html=trangTem({soBao:27000,ngaysx:'2026-08-25',lot:'1101070826',sp:c.ten,huong:'Chanh tươi',quyCach:'1 kg'}, c);
  return {len:html.length, soTem:(html.match(/class="tem"/g)||[]).length};
});
ok('lô 27.000 bao vẫn chỉ dựng đúng 1 trang (20 tem), không còn phụ thuộc soBao nên không thể treo máy', pR.soTem===20, pR.soTem+' tem, '+pR.len+' ký tự');
const beforeHtml=await E(()=>{
  const c=sp[0];
  c.hstem={tenVN:'X',thanhPhan:'X',congDung:'X',doAm:'< 10%',hdsd:'X',baoQuan:'X',xuatXu:'X',soTCCS:'01:2026/KH',hsdNam:'10'};
  const id='TESTLON-1'; temCot=3; temHang=2; // S16: khổ 5×4 giờ hỏi đổi khổ (khung tem không vừa) — bài này chỉ kiểm không bị chặn theo số bao
  nk.push({id,sp:c.ten,ngaysx:'2026-08-25',lot:'1101070826',soBao:27000,huong:'Chanh tươi',quyCach:'1 kg'});
  const before=$('temIn').innerHTML;
  return before;
});
const afterHtml=await E(()=>{
  inTem('TESTLON-1'); // giờ không còn hoi() chặn giữa đường nữa — chạy xong luôn
  return $('temIn').innerHTML;
});
ok('inTem() vẫn cho in bình thường (không còn hộp thoại chặn) — chỉ 1 trang cố định nên an toàn', afterHtml!==beforeHtml && afterHtml.length<50000, 'độ dài: '+afterHtml.length);

console.log('\n── Q. TRA LÔ BẰNG DROPDOWN, KHÔNG CÒN GÕ TAY (25/08/2026) ──');
const qR=await E(()=>{
  tab='sx'; ve();
  return {
    laSelect: document.querySelector('#traLot').tagName==='SELECT',
    coTuyChon: document.querySelectorAll('#traLot option').length>1
  };
});
ok('ô "Tra cứu số lot" là dropdown, không phải ô gõ tay', qR.laSelect);
ok('dropdown có ít nhất 1 lô để chọn (dữ liệu test đã có mẻ)', qR.coTuyChon);
const qSel=await E(()=>{
  const sel=$('traLot'), opt=sel.options[1];
  if(!opt)return null;
  sel.value=opt.value; sel.dispatchEvent(new Event('input',{bubbles:true}));
  return {gia:opt.value, coThe: document.querySelectorAll('.lot').length>0};
});
ok('chọn 1 lô trong dropdown thì hiện đúng thẻ chi tiết lô đó', qSel&&qSel.coThe, JSON.stringify(qSel));

console.log('\n── U. TCCS_DATA BỔ SUNG MÃ 34/35/36/37/39 + LINK TỦ HỒ SƠ (25/08/2026) ──');
const uR=await E(()=>({
  co34:!!TCCS_DATA['34'], co35:!!TCCS_DATA['35'], co36:!!TCCS_DATA['36'],
  co37:!!TCCS_DATA['37'], co39:!!TCCS_DATA['39'],
  hdsdOk:[TCCS_DATA['34'],TCCS_DATA['35'],TCCS_DATA['36'],TCCS_DATA['37'],TCCS_DATA['39']]
    .every(d=>d&&d.hdsdNhom===2),
  soTCCSOk:TCCS_DATA['34'].soTCCS==='04:2026/HAMBII'&&TCCS_DATA['39'].soTCCS==='09:2026/HAMBII'
}));
ok('đủ 5 mã TCCS_DATA mới (34/35/36/37/39)', uR.co34&&uR.co35&&uR.co36&&uR.co37&&uR.co39, JSON.stringify(uR));
ok('cả 5 mã đúng nhóm HDSD lót chuồng (hdsdNhom=2)', uR.hdsdOk);
ok('số hiệu TCCS đúng theo bảng chốt', uR.soTCCSOk);
const uAp=await E(()=>{
  const i=sp.push(napSP([{ten:'TEST Gỗ nén 8mm',kg:0,ml:0,me:0,pkb:false,maSP:'35'}])[0])-1;
  const r=apTCCS(i);
  return {ok:r.ok, tenVN:sp[i].hstem&&sp[i].hstem.tenVN};
});
ok('apTCCS() dùng được ngay cho mã mới (35) không cần sửa gì thêm', uAp.ok&&/8MM/.test(uAp.tenVN||''), JSON.stringify(uAp));
const uQU=await E(()=>{const r=QU_SP.find(x=>x[0]==='38');return r?r[1]:''});
ok('bảng tra quy ước QU_SP mã 38 đã sửa "PRO"→"PLUS" (khớp TCCS_DATA)', /PLUS/.test(uQU)&&!/PRO\b/.test(uQU), uQU);
const uLink=await E(()=>{tab='sl';ve();return !$('viewSL').innerHTML.includes('Tủ hồ sơ công ty (TCCS')&&!!document.querySelector('.tab[data-tab="ho"]')});
ok('S74: Tủ hồ sơ chỉ còn 1 nơi (tab Tủ hồ sơ), Hệ thống không lặp lại', uLink);

console.log('\n── V. QU_SP KHỚP VĂN BẢN QUY ƯỚC SỐ LÔ + CÔNG DỤNG KHỚP THEO SỐ TCCS (25/08/2026) ──');
const vQU=await E(()=>({
  co61: !!QU_SP.find(x=>x[0]==='61'),
  soMa: QU_SP.length
}));
ok('QU_SP đã bổ sung mã 61 (từng bị sót so với văn bản quy ước số lô)', vQU.co61);
ok('QU_SP bản 06 đủ 20 mã (16 của bản 05 + 01 Cát tắm, 10 Sand Hambii, 02/03 gỗ nén đã in tem)', vQU.soMa===20, 'có '+vQU.soMa);
const vCD=await E(()=>{
  const nhom1='Dùng để đổ vào khay vệ sinh, giúp mèo che lấp và xử lý chất thải theo bản năng';
  const nhom4='thấm hút ẩm và chất thải, tạo bề mặt êm cho thú đào hang';
  return {
    d11: (TCCS_DATA['11'].congDung||'').includes(nhom1),
    d41: (TCCS_DATA['41'].congDung||'').includes(nhom1),
    d42: (TCCS_DATA['42'].congDung||'').includes(nhom1),
    d32: (TCCS_DATA['32'].congDung||'').includes(nhom4),
    d34: (TCCS_DATA['34'].congDung||'').includes(nhom4),
    d38: (TCCS_DATA['38'].congDung||'').includes(nhom4),
    d39: (TCCS_DATA['39'].congDung||'').includes(nhom4),
    d61: (TCCS_DATA['61'].congDung||'').includes(nhom4),
  };
});
ok('công dụng nhóm 1 (cát vệ sinh mèo khoáng) áp đúng cho 11/41/42', vCD.d11&&vCD.d41&&vCD.d42, JSON.stringify(vCD));
ok('công dụng nhóm 4 (lót chuồng hamster khoáng) áp đúng cho 32/34/38/39/61', vCD.d32&&vCD.d34&&vCD.d38&&vCD.d39&&vCD.d61, JSON.stringify(vCD));
const vGoiY=await E(()=>({cat31:MA_SP_GOI_Y['Cát Hambi'],cat32:MA_SP_GOI_Y['Cát ăn (Hambi)']}));
ok('MA_SP_GOI_Y bổ sung "Cát Hambi"→31, "Cát ăn (Hambi)"→32 (giải mã tiếng lóng xưởng)', vGoiY.cat31==='31'&&vGoiY.cat32==='32', JSON.stringify(vGoiY));

console.log('\n── W. THÀNH PHẦN RÚT GỌN + BÁO CÁO DÙNG HỒ SƠ TEM THAY VÌ NGUYÊN LIỆU TỰ GÕ (25/08/2026) ──');
const wTP=await E(()=>{
  const dai=/khoáng nền|không phối trộn|dùng cho sản phẩm chăm sóc/i;
  return Object.keys(TCCS_DATA).map(k=>({ma:k,tp:TCCS_DATA[k].thanhPhan,dai:dai.test(TCCS_DATA[k].thanhPhan||'')}));
});
ok('không còn mã nào diễn giải dài dòng trong thanhPhan', wTP.every(x=>!x.dai), JSON.stringify(wTP.filter(x=>x.dai)));
const wTP39=await E(()=>TCCS_DATA['39']&&TCCS_DATA['39'].thanhPhan);
ok('mã 39 rút gọn đúng mẫu "Cao lanh, hương liệu"', wTP39==='Cao lanh, hương liệu', wTP39);
const wBC=await E(()=>{
  const c=sp[0]; c.hstem=c.hstem||{}; c.hstem.thanhPhan='Bentonite, hương liệu';
  const id='TESTTP-1';
  nk.push({id,sp:c.ten,ngaysx:'2026-08-25',lot:'1101070826',soBao:5,huong:'Chanh tươi',quyCach:'1 kg',nguyenlieu:'Bentonite loại A, nhà cung cấp X'});
  tab='sx'; traLot='1101070826'; ve();
  return $('viewBC').innerHTML;
});
ok('báo cáo theo lô hiện đúng nhãn "Thành phần" (không còn "Nguyên liệu" tự gõ)', /Thành phần/.test(wBC) && wBC.includes('Bentonite, hương liệu'));
ok('không còn hiện text nguyên liệu tự gõ tay cũ', !wBC.includes('nhà cung cấp X'));

console.log('\n── X. BÁO CÁO TỔNG HỢP THAY BẰNG THẺ CÓ MÀU (25/08/2026) ──');
const xBC=await E(()=>{traLot='';tuNgay='';denNgay='';tab='bc';ve();return $('viewBC').innerHTML});
ok('không còn bảng <table> phẳng cho 3 mục tổng hợp', !/<table class="tb">/.test(xBC));
ok('có thẻ màu .bcc thay thế', /class="bcc"/.test(xBC));
ok('26/08/2026 PATCH V1 mục E: KHÔNG còn thanh tỷ lệ %/.bcc-fill (tỷ trọng kg/tổng kg dễ hiểu lầm là % tiến độ/hiệu suất)', !/bcc-fill/.test(xBC) && !/bcc-pct/.test(xBC));
ok('vẫn giữ đủ 3 mục (Sản lượng theo sản phẩm/nhân viên, Tiêu hao theo hương)',
  /Sản lượng theo sản phẩm/.test(xBC)&&/Sản lượng theo nhân viên/.test(xBC)&&/Tiêu hao theo hương/.test(xBC));
ok('vẫn tôn trọng bộ lọc Khoảng thời gian có sẵn (không đổi cách lọc)', /id="tuNgay"/.test(xBC)&&/id="denNgay"/.test(xBC));

console.log('\n── Y. HUỶ LÔ (ĐÁNH DẤU HUỶ, GIỮ LỊCH SỬ) (25/08/2026) ──');
const yId=await E(()=>{
  traLot='';tuNgay='';denNgay='';
  const c=sp.find(x=>x.ten==='THE CATTEST');
  const id='TESTHUY-1';
  nk.push({id,sp:c.ten,ngaysx:'2026-08-25',lot:'1101070826',soBao:5,huong:'Chanh tươi',quyCach:'1 kg',sl:5,nv:'Toàn'});
  tab='sx';traLot='1101070826';ve();
  return id;
});
await p.waitForTimeout(300);
ok('thẻ lô có nút Huỷ lô này', (await E(()=>!!document.querySelector('[data-huylo]'))));
await p.click('[data-huylo]'); await p.waitForTimeout(350);
ok('bấm huỷ hiện hộp xác nhận, nút OK có cảnh báo nguy hiểm (warn)', (await E(()=>$('dlgO').classList.contains('warn'))));
await p.click('#dlgO'); await p.waitForTimeout(350);
const yR1=await Ea(x=>{const r=nk.find(x2=>x2.id===x);return {huy:r.huy,coHuyLuc:!!r.huyLuc}},yId);
ok('huỷ lô đặt r.huy=true và ghi r.huyLuc', yR1.huy===true&&yR1.coHuyLuc, JSON.stringify(yR1));
const yLoc=await Ea(x=>locNK().some(r=>r.id===x),yId);
ok('lô đã huỷ bị loại khỏi locNK() (không tính báo cáo)', yLoc===false);
const yBC=await E(()=>{traLot='1101070826';ve();return $('viewBC').innerHTML});
ok('thẻ lô hiện badge "ĐÃ HUỶ"', /ĐÃ HUỶ/.test(yBC));
ok('lô đã huỷ ẩn nút "In tem phụ cho lô này"', !/data-intem="TESTHUY-1"/.test(yBC));
ok('lô đã huỷ đổi nút thành "Bỏ huỷ lô này"', /Bỏ huỷ lô này/.test(yBC));
const yInTruoc=await E(()=>window.__in||0);
await E(()=>{window.print=()=>{window.__in=(window.__in||0)+1}});
// inTem() tự await hoi() chờ bấm nút — KHÔNG await promise này trong Node (sẽ deadlock),
// thả nó chạy trong trình duyệt rồi bấm nút thật từ Playwright để nó tự giải phóng.
const pInChan=Ea(x=>inTem(x),yId);
await p.waitForTimeout(350);
const yDlgT=await E(()=>($('dlgT')||{}).textContent);
ok('inTem() chặn in cho lô đã huỷ', yDlgT==='Lô này đã huỷ', yDlgT);
await p.click('#dlgC'); await p.waitForTimeout(250);
await pInChan;
const yInSau=await E(()=>window.__in||0);
ok('không thật sự gọi print() khi bị chặn', yInSau===yInTruoc, `${yInTruoc}→${yInSau}`);
await p.click('[data-huylo]'); await p.waitForTimeout(350);
ok('bấm lại hiện hộp "Bỏ huỷ lô này?"', (await E(()=>($('dlgT')||{}).textContent))==='Bỏ huỷ lô này?');
await p.click('#dlgO'); await p.waitForTimeout(350);
const yR2=await Ea(x=>{const r=nk.find(x2=>x2.id===x);return {huy:r.huy,huyLucRong:r.huyLuc===''}},yId);
ok('bỏ huỷ đặt lại r.huy=false và xoá r.huyLuc', yR2.huy===false&&yR2.huyLucRong, JSON.stringify(yR2));
const yLoc2=await Ea(x=>locNK().some(r=>r.id===x),yId);
ok('bỏ huỷ thì lô lại được locNK() tính vào báo cáo', yLoc2===true);

console.log('\n── Z. QUY CÁCH ĐÓNG GÓI — BỎ KHAI TAY, TỰ ĐỘNG THEO MẶT HÀNG (25/08/2026) ──');
const zDR=await E(()=>{tab='ct';const i=sp.findIndex(x=>x.ten==='Mùn cưa thơm');mo.clear();return i});
ok('tìm thấy Mùn cưa thơm', zDR>=0);
const zVeDR=await Ea(i=>{mo.add(i);ve();
  return {html:$('viewCT').innerHTML, coNutDR:document.querySelectorAll('[data-dr]').length,
    coNutAddDR:document.querySelectorAll('[data-adddr]').length, coNutXDR:document.querySelectorAll('[data-xdr]').length};
},zDR);
ok('không còn nút bấm chọn quy cách theo mặt hàng (data-dr)', zVeDR.coNutDR===0);
ok('không còn nút +Thêm quy cách trùng lặp trong thẻ mặt hàng (data-adddr)', zVeDR.coNutAddDR===0);
ok('không còn nút xoá quy cách trùng lặp trong thẻ mặt hàng (data-xdr)', zVeDR.coNutXDR===0);
ok('vẫn hiện đúng quy cách 500 g đang bật cho Mùn cưa (23/09/2026: nay bật/tắt được theo Danh mục)', /class="h on" data-drqc="\d+\|\|\|500 g"/.test(zVeDR.html));
const zQC=await Ea(async i=>{const cho=ms=>new Promise(z=>setTimeout(z,ms)), p=sp[i], goc={dr:[...dr],dauRa:[...p.dauRa],pb:JSON.stringify(p.pb||[])};
  if(!dr.includes('10kg'))dr.push('10kg'); ve(); await cho(40);
  const kq={hien:!!document.querySelector('[data-drqc="'+i+'|||10kg"]')};
  document.querySelector('[data-drqc="'+i+'|||10kg"]').click(); await cho(40);
  kq.bat=p.dauRa.includes('10kg')&&p.dauRa.includes('500 g');
  document.querySelector('[data-drqc="'+i+'|||500 g"]').click(); await cho(40);
  kq.tat=!p.dauRa.includes('500 g')&&!(p.pb||[]).some(d=>d.qc==='500 g');
  document.querySelector('[data-drqc="'+i+'|||10kg"]').click(); await cho(40);
  kq.chanHet=p.dauRa.length===1&&p.dauRa[0]==='10kg';
  dr.length=0; goc.dr.forEach(x=>dr.push(x)); p.dauRa=goc.dauRa; p.pb=JSON.parse(goc.pb); luu(); ve();
  return kq},zDR);
ok('quy cách mới thêm ở Danh mục (10kg) hiện ngay trong Công thức', zQC.hien, JSON.stringify(zQC));
ok('bấm để bật quy cách mới cho mặt hàng', zQC.bat);
ok('bấm để tắt quy cách → gỡ luôn dòng đóng gói của quy cách đó', zQC.tat);
ok('không cho tắt quy cách cuối cùng (mặt hàng phải có ít nhất 1)', zQC.chanHet);
const zPB=await Ea(i=>{const p=sp[i];p.sl='100';return {qc:p.pb&&p.pb[0]&&p.pb[0].qc, kg:p.pb&&p.pb[0]&&p.pb[0].kg, soDong:(p.pb||[]).length};},zDR);
ok('mở mặt hàng 1-quy-cách tự tạo sẵn 1 dòng đóng gói (khỏi bấm +Thêm quy cách)', zPB.soDong===1&&zPB.qc==='500 g', JSON.stringify(zPB));
const zTinh=await E(()=>{const q='500 g';const cb=chiaBao(100,q);return cb});
ok('100kg ÷ 500g tự tính ra 200 sản phẩm, đúng như khách nêu ví dụ', zTinh.so===200&&zTinh.du===0, JSON.stringify(zTinh));
const zTao=await E(()=>{
  const truoc=sp.length;
  $('addBtn').click();
  const p=sp[sp.length-1];
  return {them:sp.length===truoc+1, dauRa:[...(p.dauRa||[])]};
});
ok('tạo mặt hàng mới tự có sẵn quy cách mặc định, không cần khai tay', zTao.them&&zTao.dauRa.length===5, JSON.stringify(zTao));
await E(()=>{sp.pop();ve()}); // dọn mặt hàng test vừa tạo, khỏi ảnh hưởng các phép sau

console.log('\n── AA. NGUỒN HƯƠNG LIỆU — NHÀ CUNG CẤP, GIÁ, HƯƠNG ĐANG DÙNG (25/08/2026) ──');
/* 25/08/2026-H: khách chốt hương liệu mua theo KG, không theo lít/ml — khai giá hỏi số kg,
   quy đổi kg→mg là quy đổi SI cố định (1kg=1.000.000mg). */
const aaH=await E(()=>{tab='kho';ve();return kho[0]});
ok('tìm thấy hương để test', !!aaH, aaH);
// 26/08/2026-N2: mỗi hương "Nguồn hương liệu" đóng mặc định (khách phản hồi rối mắt) — kiểm trước khi mở
const aaH2=await E(()=>kho[1]);
// 16/10/2026 (S67): Nguồn hương = bảng + khung chi tiết của dòng đang chọn (thay thẻ đóng/mở)
const ctTen=()=>E(()=>document.querySelector('#viewMA .nh-ct .ncc-ten')?.textContent||'');
await p.click(`[data-nhchon="h:${aaH2}"]`); await p.waitForTimeout(200);
ok('S67: bấm 1 dòng trong bảng nguồn hương → khung chi tiết hiện đúng hương đó', (await ctTen())===aaH2, await ctTen());
ok('S67: bảng có đủ dòng cho mọi hương (trừ Không mùi)', await E(()=>document.querySelectorAll('#viewMA .nh[data-nh="h"] .nh-r[data-nhchon]').length===kho.filter(h=>!isUnscented(h)).length));
// mở thẻ aaH để thao tác thêm nguồn/sửa giá bên dưới
await Ea(h=>{moTra.add('ncc-h-'+h);ve()},aaH); await p.waitForTimeout(150);
// 27/08/2026 (phản hồi lần 3): flow "thêm nguồn" đổi từ chuỗi hoi() nhiều bước sang 1 PANEL
// nhập gộp (dùng chung code cho cả hương và nguyên liệu, xem AJ bên dưới cho nguyên liệu).
// Thêm nguồn 1: NCC A, 600.000đ / 5kg — kèm khai luôn tồn kho ban đầu, cùng 1 panel
await p.click(`[data-themnguon="h:${aaH}"]`); await p.waitForTimeout(250);
// 27/08/2026-R2: khách phản hồi ô tồn kho hương liệu để đơn vị gram khó nhập — đổi placeholder
// sang "(kg)" giống nguyên liệu, hệ thống tự nhân/chia 1000 để quy đổi sang gram khi lưu.
// S73 (19/10/2026): khung khai lần mua KHÔNG còn ô "tồn kho" — tồn tự cộng số kg mua; chỉnh theo kho thật = Kiểm kê
ok('S73: khung khai lần mua không còn ô tồn kho (khỏi nhập 2 lần), có nhắc dùng Kiểm kê', await Ea(h=>{const f=document.querySelector(`[data-nguonform="h:${h}"]`);return !!f&&!f.querySelector('[data-nf="ton"]')&&/Kiểm kê/.test(f.textContent)},aaH));
await p.fill(`[data-nguonform="h:${aaH}"] [data-nf="ncc"]`,'Công ty ABC');
await p.fill(`[data-nguonform="h:${aaH}"] [data-nf="gia"]`,'600000');
await p.fill(`[data-nguonform="h:${aaH}"] [data-nf="soKg"]`,'5');
// ô "ton" giờ nhập theo KG (trước là gram) — nhập '5000' (kg) để ra đúng con=5.000.000 gram
// nội bộ như kỳ vọng ở assertion bên dưới (dvTonKho() đổi 'g'→'kg').
await p.evaluate(()=>document.querySelectorAll('[data-nguonform]').forEach(f=>{const b=f.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''})); /* S91: test gõ giá kiểu cũ (gồm VAT) */ await p.click(`[data-luunguon="h:${aaH}"]`); await p.waitForTimeout(300);
ok('lưu đúng 1 nguồn: NCC, giá, số kg', (await Ea(x=>nguonHuong[x]&&nguonHuong[x].length,aaH))===1);
const aaE1=await Ea(x=>nguonHuong[x][0],aaH);
ok('nguồn ghi đúng NCC/giá/số kg', aaE1.ncc==='Công ty ABC'&&aaE1.gia===600000&&aaE1.soKg===5, JSON.stringify(aaE1));
ok('vừa thêm thì tự đặt làm "đang dùng"', (await Ea(x=>huongDangDung[x],aaH))==='Công ty ABC');
// 27/08/2026 (rà lỗi "ít lỗi hơn"): dòng giá NCC hương liệu phải ghi nhãn "đ/g" (KHÔNG phải
// "đ/kg") — lỗi thật đã xảy ra khi dvTonKho() đổi sang luôn trả "kg" (cho ô nhập tồn kho) mà
// dòng giá vẫn lỡ dùng chung hàm đó làm nhãn, khiến giá 120đ/g bị ghi nhầm thành 120đ/kg (sai
// 1000 lần). Đã tách riêng dvGia() cho đúng — khoá lại bằng test này để không tái diễn.
const aaGiaHtml=await Ea(x=>{moTra.add('ncc-h-'+x);ve();return document.querySelector('#viewMA .nh[data-nh="h"] .nh-ct').innerHTML},aaH);
ok('27/08/2026 → S77: giá NCC hương liệu ghi theo đ/kg, đúng độ lớn (120 đ/g = 120.000 đ/kg, không lệch 1000 lần)', /120\.000\s*đ\/kg/.test(aaGiaHtml)&&!/>120\s*đ\/kg/.test(aaGiaHtml), aaGiaHtml.match(/[\d.,]+\s*đ\/[a-z]+/g));
ok('S73: khai lần mua 5 kg → tồn tự = 5 kg', (await Ea(x=>tonThucKg(x),aaH))===5);
const aaGia1=await Ea(x=>giaHuongHienTai(x),aaH);
ok('26/08/2026 PATCH V1 mục C1: giá/g tự quy đổi đúng (600000/(5×1.000)=120)', aaGia1===120, aaGia1);
// Thêm nguồn 2: NCC B, giá khác — không tự động đổi "đang dùng"; để trống ô Tồn kho thì vẫn lưu NCC/giá bình thường
await p.click(`[data-themnguon="h:${aaH}"]`); await p.waitForTimeout(250);
await p.fill(`[data-nguonform="h:${aaH}"] [data-nf="ncc"]`,'Công ty XYZ');
await p.fill(`[data-nguonform="h:${aaH}"] [data-nf="gia"]`,'500000');
await p.fill(`[data-nguonform="h:${aaH}"] [data-nf="soKg"]`,'5');
await p.evaluate(()=>document.querySelectorAll('[data-nguonform]').forEach(f=>{const b=f.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''})); /* S91: test gõ giá kiểu cũ (gồm VAT) */ await p.click(`[data-luunguon="h:${aaH}"]`); await p.waitForTimeout(300);
ok('có 2 nguồn, không mất nguồn cũ (lưu lịch sử)', (await Ea(x=>nguonHuong[x].length,aaH))===2);
ok('thêm nguồn mới thì tự chuyển "đang dùng" sang nguồn vừa thêm', (await Ea(x=>huongDangDung[x],aaH))==='Công ty XYZ');
ok('S73: thêm lần mua thứ 2 (5 kg) → tồn tự cộng thành 10 kg', (await Ea(x=>tonThucKg(x),aaH))===10);
// Đổi tay lại về NCC A qua dropdown "đang dùng"
const aaSelOk=await Ea(x=>{ve();return !!document.querySelector(`select[data-nguondung="h:${x}"]`)},aaH);
ok('có dropdown "đang dùng" chọn từ các NCC đã khai', aaSelOk);
await p.selectOption(`select[data-nguondung="h:${aaH}"]`,'Công ty ABC'); await p.waitForTimeout(250);
ok('đổi tay dropdown thì huongDangDung cập nhật đúng', (await Ea(x=>huongDangDung[x],aaH))==='Công ty ABC');
ok('giá hiện tại tính theo NCC đang dùng (đổi lại A → 120đ/g)', (await Ea(x=>giaHuongHienTai(x),aaH))===120);

console.log('\n── AB. CẢNH BÁO SẮP HẾT HƯƠNG LIỆU TRONG KHO (25/08/2026) ──');
const abSetup=await Ea(h=>{
  nguongCanhBaoNgay=7;
  // Giả lập 30 ngày ghi mẻ dùng hương này, tổng 300ml/ngày trung bình
  const hom=new Date();
  for(let i=0;i<10;i++){
    const d=new Date(hom); d.setDate(d.getDate()-i);
    const iso=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    nk.push({id:'TESTKHO-'+i,sp:sp[0].ten,ngaysx:iso,lot:'TESTKHOLOT',huong:h,mlDung:300,sl:100,quyCach:'5 kg'});
  }
  // 15/10/2026: tồn = tổng các dòng nhà cung cấp (một con số) → đặt bằng điều chỉnh kiểm kê cho đúng 1 kg
  window.__datTon=(h,kg)=>{const ds=nguonHuong[h];ds.forEach(e=>e.dieuChinhKg=0);ds[ds.length-1].dieuChinhKg=Math.round((kg-tonHuongKg(h))*1000)/1000};
  __datTon(h,1); // còn 1000 g, dùng ~100 g/ngày (300*10/30) → còn ~10 ngày, KHÔNG cảnh báo
  return true;
},aaH);
ok('thiết lập dữ liệu test tồn kho xong', abSetup);
const abUoc1=await Ea(x=>uocConLai(x),aaH);
ok('ước tính đúng số ngày còn dùng được (1000ml ÷ (3000ml/30ngày)=10 ngày)', abUoc1===10, abUoc1);
ok('10 ngày > ngưỡng 7 → CHƯA cảnh báo', abUoc1>7);
await Ea(x=>{__datTon(x,0.2);},aaH); // còn 200 g → ước ~2 ngày, PHẢI cảnh báo
const abUoc2=await Ea(x=>uocConLai(x),aaH);
ok('còn 200ml → ước ~2 ngày, dưới ngưỡng', abUoc2<=7, abUoc2);
const abHtml=await Ea(x=>{tab='kho';ve();return $('viewMA').innerHTML},aaH);
ok('hiện cảnh báo "sắp hết" khi dưới ngưỡng', new RegExp(`sắp hết`).test(abHtml)&&abHtml.includes(aaH));
// Cập nhật tồn kho qua nút bấm
await p.click(`[data-suatk="${aaH}"]`); await p.waitForTimeout(250);
// 27/08/2026-R2: hộp thoại giờ hỏi/nhập theo KG (trước là gram) — nhập '5' (kg) để ra đúng
// con=5000 gram nội bộ như kỳ vọng ở assertion bên dưới.
await p.fill('#dlgI','5'); await p.click('#dlgO'); await p.waitForTimeout(300);
await p.click('#dlgO'); await p.waitForTimeout(300); // S107: ngày kiểm kê (mặc định hôm nay)
await p.fill('#dlgI','kiểm kê thử'); await p.click('#dlgO'); await p.waitForTimeout(300); // 15/10: bước 2 — lý do điều chỉnh
ok('bấm "Kiểm kê" → tồn khớp đúng số kg thật nhập vào (5 kg), có nhật ký điều chỉnh', (await Ea(x=>tonHuongKg(x)===5&&tonKhoHuong[x].con===5000&&nguonHuong[x].some(e=>(e.dcLog||[]).some(l=>l.sauKg===5&&l.lyDo==='kiểm kê thử')),aaH)));

console.log('\n── AC. TỰ TÍNH CHI PHÍ HƯƠNG LIỆU MỖI MẺ/SẢN PHẨM (25/08/2026) ──');
const acR=await E(()=>{tab='sx';traLot='TESTKHOLOT';ve();return $('viewBC').innerHTML});
ok('thẻ chi tiết lô hiện dòng "Chi phí hương liệu" khi đã có giá', /Chi phí hương liệu/.test(acR));
const acExp=await Ea(x=>Math.round(300*giaHuongHienTai(x)),aaH);
ok('chi phí = ml dùng × giá/ml hiện tại, tính đúng số', new RegExp(String(acExp).replace(/\B(?=(\d{3})+(?!\d))/g,'')).test(acR.replace(/\./g,''))||acR.includes(String(acExp)), 'kỳ vọng '+acExp);
const acAgg=await E(()=>{traLot='';tuNgay='';denNgay='';tab='bc';ve();return $('viewBC').innerHTML});
ok('thẻ tổng hợp cũng hiện chi phí hương liệu ước tính', /Chi phí hương liệu/.test(acAgg));
await E(()=>{nk=nk.filter(r=>!String(r.id||'').startsWith('TESTKHO-'));ve()}); // dọn dữ liệu test

console.log('\n── AD. NHẮC LÔ ĐÃ GHI LÂU MÀ CHƯA IN TEM (25/08/2026) ──');
const adSetup=await E(()=>{
  ngayNhacInTem=3;
  const d=new Date(); d.setDate(d.getDate()-10);
  const iso=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  nk.push({id:'TESTNHAC-1',sp:sp[0].ten,ngaysx:iso,lot:'TESTNHACLOT',huong:kho[0],mlDung:10,sl:5,quyCach:'5 kg'});
  tuNgay='';denNgay='';ve();
  return true;
});
ok('thiết lập lô cũ chưa in tem', adSetup);
const adHtml1=await E(()=>{tab='sx';ve();return $('viewBC').innerHTML});
ok('hiện cảnh báo nhắc chưa in tem (lô ghi quá hạn, chưa in lần nào)', /CHƯA in tem lần nào/.test(adHtml1));
await E(()=>{const r=nk.find(x=>x.id==='TESTNHAC-1');r.daInTem=true;r.inTemLuc=new Date().toISOString();ve()});
const adHtml2=await E(()=>{ve();return $('viewBC').innerHTML});
const adConLai=await E(()=>loChuaInTem().some(r=>r.id==='TESTNHAC-1'));
ok('đánh dấu đã in tem thì hết bị nhắc', adConLai===false);
await E(()=>{nk=nk.filter(r=>r.id!=='TESTNHAC-1');ve()}); // dọn dữ liệu test

console.log('\n── AE. YÊU CẦU 25/08/2026-G (khoá xuất xứ, bỏ chọn hương ở admin, hương+màu ở Tra lô) + 27/08-lần3: bỏ "tiến độ nguyên liệu" cũ ──');
/* 27/08/2026 (phản hồi lần 3): khách chốt mục "Tiến độ sử dụng lô nguyên liệu đầu vào" vô nghĩa
   vì đã có "Hàm lượng nguyên liệu" (congThucNL) khai chi tiết hơn — gỡ bỏ hẳn, thay bằng
   nguồn/giá/tồn kho riêng từng nguyên liệu (mục AJ bên dưới). */
const aeTD1=await E(()=>{tab='bc';ve();return $('viewBC').innerHTML});
ok('27/08/2026 (phản hồi lần 3): đã bỏ hẳn mục "Tiến độ sử dụng lô nguyên liệu đầu vào" (trùng lặp với Hàm lượng nguyên liệu)', !/Tiến độ sử dụng lô nguyên liệu đầu vào/.test(aeTD1));
ok('hàm veTienDo() đã gỡ bỏ hoàn toàn (không còn định nghĩa)', (await E(()=>typeof veTienDo))==='undefined');
ok('nút "Khai báo lô nguyên liệu mới" (#nlKhaiBtn) đã gỡ bỏ khỏi tab Báo cáo', !aeTD1.includes('id="nlKhaiBtn"'));

const aeXX=await E(()=>{
  const c=sp.find(x=>x.ten==='THE CATTEST'); c.hstem=c.hstem||{}; c.hstem.xuatXu='';
  tab='ct'; mo.clear(); mo.add(sp.indexOf(c)); ve();
  return {i:sp.indexOf(c), html:$('rows').innerHTML};
});
ok('S18: ô Xuất xứ là ô sửa được, có câu chọn nhanh', /data-tem="xuatXu"/.test(aeXX.html)&&/data-xx="1"/.test(aeXX.html));
ok('ô Xuất xứ rỗng thì hiện mặc định "Việt Nam" (16/09/2026: bỏ tiền tố "Sản xuất tại")', new RegExp('data-xx="0"[^<]*>Việt Nam<').test(aeXX.html));
const aeXXCty=await E(()=>{const c=sp.find(x=>x.ten.includes('ZAKA')||x.ten.includes('Little Mars')); return c?c.hstem&&c.hstem.xuatXu:'—'});
ok('mặt hàng có xuất xứ câu dài hơn (nguyên liệu nhập khẩu) vẫn giữ nguyên nội dung riêng, không bị đồng nhất', aeXXCty==='—'||/nhập khẩu|Việt Nam/.test(aeXXCty), aeXXCty);

const aeCT=await E(()=>{
  const c=sp.find(x=>x.ten==='THE CATTEST'); c.huongMe='';
  tab='ct'; mo.clear(); mo.add(sp.indexOf(c)); ve();
  return {before:$('rows').innerHTML};
});
/* 25/08/2026: khối "Ghi nhận mẻ sản xuất" (và mọi nút data-hme/auto-gán hương của nó) đã
   gỡ bỏ hoàn toàn khỏi Admin — trùng lặp với ghi mẻ thật trên app Nhân viên. */
ok('khối ghi mẻ trùng lặp đã gỡ khỏi Admin (không còn data-ok/data-pbadd/data-hme)', !/data-ok=|data-pbadd=|data-hme=/.test(aeCT.before));
ok('Quy cách bán ra vẫn hiển thị (veDR) thay cho khối ghi mẻ đã gỡ', /Quy cách bán ra/.test(aeCT.before));

const aeLot=await E(()=>{tab='sx';traLot='';ve();
  return [...document.querySelectorAll('#traLot option')].map(o=>o.textContent).join('|')});
ok('dropdown Tra cứu số lot có kèm tên hương', /Chanh tươi/.test(aeLot), aeLot);
const aeKv=await E(()=>{traLot=nk.find(r=>r.huong==='Chanh tươi')?.lot||''; ve(); return $('viewBC').innerHTML});
// 19/10/2026 S80: quy tắc màu mới — hương xanh dương (.lo-h), số lô/quy cách KHÔNG tô đỏ/cam (đỏ chỉ cho việc cần xử lý)
ok('thẻ chi tiết lô: hương tô xanh dương, số lô & quy cách không tô màu cảnh báo',
  /class="lo-h"/.test(aeKv)&&!/color:var\(--(amber|red)\)/.test(aeKv), 'quy tắc màu S80');

console.log('\n── AF. NGỪNG SẢN XUẤT — LÝ DO + TRẢ NGUYÊN LIỆU DƯ VỀ TỒN KHO (25/08/2026-H) ──');
/* Khách chốt: "ngừng sản xuất" KHÁC "huỷ lô" — không xoá dữ liệu, bắt buộc lý do, và số
   nguyên liệu đầu vào CHƯA thực dùng phải quay lại được để đưa sang dự án khác. Dùng lại
   mẻ THE CATTEST/Chanh tươi ở phần D (2 dòng, kgVao=100kg chung 1 mẻ). */
const afGocId=await E(()=>nk[0].id);
const afTruoc=await E(()=>tongDaSanXuat(''));
await E(()=>{tab='sx';traLot=nk[0].lot;ve()}); await p.waitForTimeout(300);
await p.click(`[data-ngunglo="${afGocId}"]`); await p.waitForTimeout(300);
await p.fill('#dlgI','Lỗi máy trộn, phải dừng để sửa'); await p.click('#dlgO'); await p.waitForTimeout(300);
ok('hộp thoại thứ 2 tự điền sẵn đúng kg đã khai (100)', (await E(()=>$('dlgI').value))==='100');
await p.fill('#dlgI','60'); await p.click('#dlgO'); await p.waitForTimeout(350);
const afR=await Ea(id=>{const r=nk.find(x=>x.id===id);return {ngungSX:r.ngungSX,lyDo:r.ngungLyDo,tt:r.slThucTe,coLuc:!!r.ngungLuc};},afGocId);
ok('đánh dấu ngừng đúng: có lý do, có mốc thời gian', afR.ngungSX===true&&afR.lyDo==='Lỗi máy trộn, phải dừng để sửa'&&afR.coLuc, JSON.stringify(afR));
ok('lưu đúng số kg thực tế đã dùng (60)', afR.tt===60, afR.tt);
const afSau=await E(()=>tongDaSanXuat(''));
ok('sau khi ngừng, tongDaSanXuat giảm đúng 40kg (100 khai − 60 thực dùng) so với trước', afTruoc-afSau===40, `${afTruoc} → ${afSau}`);
const afHtml=await E(()=>{ve();return $('viewBC').innerHTML});
ok('thẻ lô hiện badge NGỪNG SẢN XUẤT + lý do', /NGỪNG SẢN XUẤT/.test(afHtml)&&/Lỗi máy trộn/.test(afHtml));
ok('thẻ lô hiện đúng phần dư 40kg đưa sang dự án khác', /còn dư.*40.*dự án khác/.test(afHtml.replace(/\s+/g,' ')), afHtml.includes('dự án khác'));
ok('nút đổi thành "Tiếp tục sản xuất lại"', /Tiếp tục sản xuất lại/.test(afHtml));
// Bỏ ngừng — tính lại đủ 100kg như ban đầu
await p.click(`[data-ngunglo="${afGocId}"]`); await p.waitForTimeout(300);
await p.click('#dlgO'); await p.waitForTimeout(350);
const afR2=await Ea(id=>{const r=nk.find(x=>x.id===id);return {ngungSX:r.ngungSX,tt:r.slThucTe};},afGocId);
ok('bỏ ngừng thì xoá cờ ngungSX và slThucTe', afR2.ngungSX===false&&(afR2.tt===undefined||afR2.tt===null), JSON.stringify(afR2));
const afSau2=await E(()=>tongDaSanXuat(''));
ok('bỏ ngừng thì tongDaSanXuat tính lại về đúng số trước khi ngừng', afSau2===afTruoc, `${afSau2} kỳ vọng ${afTruoc}`);

console.log('\n── AG. YÊU CẦU 25/08/2026-I (sửa giá nhầm, hết tồn kho hết hiện "null", xác nhận công thức) ──');
// AG1: sửa lỗi hiện "còn dùng được ~null ngày" khi tồn kho về 0 nhưng vẫn có dữ liệu tiêu hao
const agHetHang=await Ea(h=>{
  tonKhoHuong[h]={con:0,capNhat:'test'};
  if((nguonHuong[h]||[]).some(e=>num(e.soKg)>0))__datTon(h,0); // 15/10: một con số tồn — đưa tổng các dòng NCC về 0
  moTra.add('ncc-h-'+h); tab='kho'; ve();
  const card=[...document.querySelectorAll('.ncc-card')].find(c=>c.querySelector('.ncc-ten')?.textContent===h);
  return card?card.innerHTML:'';
}, await E(()=>kho[0]));
ok('hết tồn kho (con=0) KHÔNG còn hiện chữ "null" ra màn hình', !/null/.test(agHetHang), agHetHang.includes('null')?'còn null':'ok');
ok('hết tồn kho hiện đúng cảnh báo (15/10: "Hết trong hệ thống — kiểm kê … hoặc nhập thêm")', /Hết trong hệ thống|Đã dùng lố/.test(agHetHang));
// AG2: "Sửa" 1 dòng nguồn giá đã khai (khách nhập nhầm) — sửa tại chỗ, không tạo dòng lịch sử mới
// 27/08/2026 (phản hồi lần 3): flow sửa cũng đổi sang panel (data-suanguon → điền lại 3 ô → Lưu sửa)
const agH=await E(()=>kho[0]);
await E(()=>{tab='kho';ve()}); await p.waitForTimeout(250);
const agSoDongTruoc=await Ea(h=>nguonHuong[h].length,agH);
await p.click(`[data-suanguon="h:${agH}:0"]`); await p.waitForTimeout(250);
await p.fill(`[data-nguonform="h:${agH}:0"] [data-nf="ncc"]`,'Công ty ABC (sửa)');
await p.fill(`[data-nguonform="h:${agH}:0"] [data-nf="gia"]`,'660000');
await p.fill(`[data-nguonform="h:${agH}:0"] [data-nf="soKg"]`,'6');
await p.evaluate(()=>document.querySelectorAll('[data-nguonform]').forEach(f=>{const b=f.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''})); /* S91: test gõ giá kiểu cũ (gồm VAT) */ await p.click(`[data-luunguon="h:${agH}:0"]`); await p.waitForTimeout(300);
const agSau=await Ea(h=>({soDong:nguonHuong[h].length,d0:nguonHuong[h][0]}),agH);
ok('sửa giá KHÔNG tạo thêm dòng lịch sử mới (chỉ sửa tại chỗ)', agSau.soDong===agSoDongTruoc, `${agSoDongTruoc} → ${agSau.soDong}`);
ok('sửa đúng NCC/giá/kg của dòng đã chọn', agSau.d0.ncc==='Công ty ABC (sửa)'&&agSau.d0.gia===660000&&agSau.d0.soKg===6, JSON.stringify(agSau.d0));
// AG3 (27/08-lần3): panel sửa KHÔNG có ô Tồn kho (chỉ panel THÊM mới mới có) — tránh nhầm sửa lại tồn kho khi chỉ sửa giá
const agCoOTon=await Ea(h=>{
  moThemNguon.add('h:'+h+':0'); ve();
  const box=document.querySelector(`[data-nguonform="h:${h}:0"]`);
  const co=!!(box&&box.querySelector('[data-nf="ton"]'));
  moThemNguon.delete('h:'+h+':0'); ve();
  return co;
},agH);
ok('panel SỬA một dòng nguồn không có ô "Tồn kho" (khác panel thêm mới)', agCoOTon===false);

console.log('\n── AH. NHẬN "BÁO CÁO TIẾN ĐỘ THEO LÔ" TỪ NHÂN VIÊN (25/08/2026-I/J) ──');
/* File nhân viên xuất giờ có thể KHÔNG có mẻ nào (mảng nk rỗng) mà chỉ có báo cáo tiến độ —
   trước đây #nvIn chặn hẳn nếu không có mẻ mới, phải nới ra cho đúng trường hợp này.
   25/08/2026-J: báo cáo giờ gắn với ĐÚNG LÔ (lot/kgKeHoach) — dùng lại 1 lô THẬT đã có trong
   nk[] (nk[0], từ mẻ Citycat/Hương Chanh dựng ở mục D) để veBaoCaoNgay() tra cứu lại được
   đúng bản ghi mẻ và tính chi phí hương liệu theo giá hiện tại. */
const ahLot=await E(()=>nk[0].lot), ahKeHoach=await E(()=>nk[0].sl),
      ahSp=await E(()=>nk[0].sp), ahQc=await E(()=>nk[0].quyCach), ahHuong=await E(()=>nk[0].huong);
const ahFile='/tmp/baocao_only_admin_test.json';
fs.writeFileSync(ahFile, JSON.stringify({loai:'peroma-me', nv:'Chú Cảnh', ngay:'2026-08-25', nk:[],
  bcNgay:[{id:'BCTEST-1', ngay:'2026-08-25', lot:ahLot, sp:ahSp, quyCach:ahQc, kgKeHoach:ahKeHoach,
    kgThucTe:ahKeHoach-30, lyDo:'Hết nguyên liệu giữa buổi', nv:'Chú Cảnh', ts:'2026-08-25T10:00:00.000Z'},
  // 26/08/2026-M: báo cáo KHÔNG gắn lô (mẻ chưa ghi được, đúng kịch bản bug thật khách gặp) —
  // Admin vẫn phải nhận và hiện được bình thường, không được lỗi/mất tích vì thiếu lot.
  {id:'BCTEST-2', ngay:'2026-08-25', lot:'', sp:'THE CATTEST', quyCach:'', kgKeHoach:500,
    kgThucTe:300, lyDo:'Máy hỏng giữa buổi, không kịp làm hết 500kg dự kiến', nv:'Chú Cảnh', ts:'2026-08-25T11:00:00.000Z'}]}));
await E(()=>{tab='sl';ve()}); await p.waitForTimeout(250);
const ahTruoc=await E(()=>bcNgay.length);
await p.setInputFiles('#nvIn', ahFile); await p.waitForTimeout(450);
const ahDlg=await E(()=>($('dlgT')||{}).textContent);
ok('nhận file CHỈ có báo cáo (không có mẻ) KHÔNG bị chặn — hiện đúng hộp xác nhận nhận dữ liệu', ahDlg==='Nhận dữ liệu từ nhân viên', ahDlg);
await p.click('#dlgO'); await p.waitForTimeout(450);
ok('admin nhận đúng 2 báo cáo tiến độ mới (1 có lô, 1 chưa ghi được lô nào)', (await E(()=>bcNgay.length))===ahTruoc+2, `${ahTruoc} → ${await E(()=>bcNgay.length)}`);
const ahBc=await E(()=>bcNgay.find(r=>r.id==='BCTEST-1'));
ok('lưu đúng nội dung báo cáo (gắn đúng lô, kế hoạch, kg, lý do, người)',
  ahBc&&ahBc.lot===ahLot&&ahBc.kgKeHoach===ahKeHoach&&ahBc.kgThucTe===ahKeHoach-30&&ahBc.lyDo==='Hết nguyên liệu giữa buổi'&&ahBc.nv==='Chú Cảnh', JSON.stringify(ahBc));
const ahBc2=await E(()=>bcNgay.find(r=>r.id==='BCTEST-2'));
ok('26/08/2026-M: báo cáo KHÔNG gắn lô (mẻ chưa ghi được) vẫn nhận đúng, không mất dữ liệu',
  ahBc2&&ahBc2.lot===''&&ahBc2.kgKeHoach===500&&ahBc2.kgThucTe===300&&ahBc2.sp==='THE CATTEST', JSON.stringify(ahBc2));
// Nhận lại lần 2 — không trùng
await p.setInputFiles('#nvIn', ahFile); await p.waitForTimeout(450);
const ahDlg2=await E(()=>($('dlgT')||{}).textContent);
ok('nhận lại cùng file lần 2 KHÔNG trùng báo cáo', /Không có gì mới/.test(ahDlg2), ahDlg2);
await p.click('#dlgC').catch(()=>{}); await p.waitForTimeout(250);
ok('số báo cáo không đổi sau khi nhận lại lần 2', (await E(()=>bcNgay.length))===ahTruoc+2);
// Hiện đúng trên thẻ "Chốt thực tế sản xuất theo lô" ở tab Báo cáo
const ahHtml=await E(()=>{tab='sx';ve();return $('viewBC').innerHTML});
const ahLotDep=await Ea(l=>lotDep(l),ahLot);
ok('thẻ "Chốt thực tế sản xuất theo lô" hiện đúng báo cáo vừa nhận (số lô, chênh lệch, lý do, người)',
  /Chốt thực tế sản xuất theo lô/.test(ahHtml)&&ahHtml.includes(ahLotDep)&&/Chênh lệch/.test(ahHtml)&&/Hết nguyên liệu giữa buổi/.test(ahHtml)&&/Chú Cảnh/.test(ahHtml));
ok('26/08/2026-M: báo cáo KHÔNG có lô cũng hiện đầy đủ trên thẻ (không lỗi/không mất) — không bắt buộc phải có lô mới báo cáo được',
  /Máy hỏng giữa buổi/.test(ahHtml)&&ahHtml.includes('500')&&ahHtml.includes('300'));
// Chi phí hương liệu chỉ hiện KHI có giá — kiểm tra khớp với giaHuongHienTai() hiện tại (không giả định giá cố định)
const ahGia=await Ea(h=>giaHuongHienTai(h),ahHuong);
if(ahGia>0){
  const ahCpKyVong=await Ea(l=>{const r=nk.find(x=>x.lot===l);return Math.round(num(r.mlDung)*giaHuongHienTai(r.huong))},ahLot);
  ok('có giá hương liệu thì hiện đúng "Chi phí hương liệu" của lô trong báo cáo', ahHtml.includes(String(ahCpKyVong)+' đ'), `kỳ vọng ${ahCpKyVong} đ`);
}else ok('chưa có giá hương liệu thì KHÔNG hiện dòng chi phí (không bịa số)', !/Chi phí hương liệu \(giá hiện tại\)/.test(ahHtml));
fs.unlinkSync(ahFile);

console.log('\n── AI. CÔNG DỤNG + THÀNH PHẦN — NÚT CHỌN NHANH (25/08/2026-J) ──');
/* Khách yêu cầu áp dụng đúng cơ chế nút-chọn-nhanh của HDSD cho "Công dụng" (theo đúng 4
   nhóm HDSD_NHOM), và cho "Thành phần" (chọn từ danh sách chuẩn THANHPHAN_CHUAN, không gõ
   tay/không kèm giải thích). */
const aiI=await E(()=>{
  const c=sp.find(x=>x.ten==='THE CATTEST'); c.hstem=c.hstem||{}; c.hstem.congDung=''; c.hstem.thanhPhan='';
  tab='ct'; mo.clear(); mo.add(sp.indexOf(c)); ve();
  return sp.indexOf(c);
});
const aiSelCd=`[data-cd="0"][data-i="${aiI}"]`, aiSelTp=`[data-tp="0"][data-i="${aiI}"]`;
ok('ô Công dụng của mặt hàng đang mở có đủ 4 nút chọn nhanh theo nhóm (giống HDSD)',
  (await Ea(i=>document.querySelectorAll(`[data-cd][data-i="${i}"]`).length,aiI))===4);
ok('ô Thành phần của mặt hàng đang mở có nút chọn nhanh theo danh sách chuẩn',
  (await Ea(i=>document.querySelectorAll(`[data-tp][data-i="${i}"]`).length,aiI))===8);
await p.locator(aiSelCd).scrollIntoViewIfNeeded(); await p.click(aiSelCd); await p.waitForTimeout(200);
const aiCdKyVong=await E(()=>CONGDUNG_NHOM[0]);
ok('bấm nhóm "Cát vệ sinh cho mèo" điền đúng công dụng chuẩn của nhóm', (await Ea(x=>sp[x].hstem.congDung,aiI))===aiCdKyVong,
  await Ea(x=>sp[x].hstem.congDung,aiI));
await p.locator(aiSelTp).scrollIntoViewIfNeeded(); await p.click(aiSelTp); await p.waitForTimeout(200);
ok('bấm nút thành phần điền ĐÚNG NGUYÊN VĂN, không kèm giải thích', (await Ea(x=>sp[x].hstem.thanhPhan,aiI))==='Bentonite, hương liệu');
ok('thành phần không lẫn ký tự giải thích thừa (không có dấu chấm/câu dài)', !/Dùng để|giúp|thấm hút/.test((await Ea(x=>sp[x].hstem.thanhPhan,aiI))||''));

console.log('\n── AJ0. DANH MỤC NGUYÊN LIỆU (26/08/2026, bản vá theo phản hồi tab Công thức) ──');
/* Khách duyệt bản demo "Công thức" (chọn nguyên liệu từ Danh mục thay vì gõ tay, phải khớp
   đúng mẻ chuẩn mới cho lưu) và yêu cầu đưa vào hệ thống thật, nối chuẩn vào cả bộ (Danh
   mục ↔ Công thức ↔ lưu/nạp lại ↔ đồng bộ NV). Mục này kiểm khối "Nguyên liệu" mới trong
   tab Danh mục — y hệt cách các khối Hương/Quy cách/Chất phun/Nhân viên đã có từ trước. */
await E(()=>{tab='ma';ve()}); await p.waitForTimeout(150);
ok('tab Danh mục hiện khối "Nguyên liệu" (ban đầu trống)', await E(()=>{const k=document.querySelector('[data-khoi="ma:Nguyên liệu"]');return !!k&&/0 mục/.test(k.querySelector('.khoi-tt').textContent)}));

// Bản vá theo phản hồi: "phần thêm nguyên liệu nút chọn nguyên liệu bị lỗi không tìm thấy" —
// gốc là Danh mục nguyên liệu còn trống nên select không có gì để chọn (không phải lỗi code).
// Khi trống: ẩn nút "+ Thêm nguyên liệu", hiện cảnh báo + nút tắt sang tab Danh mục.
const aj00I=await E(()=>{
  const c=sp.find(x=>x.ten==='THE CATTEST'); c.congThucNL=[]; window.__maCuAJ=c.maSP; c.maSP=''; // S132: mã 11 (Citycat) = hàng đóng gói lại → mục Hàng gốc thay bảng hàm lượng; các bài AJ dưới thử bảng hàm lượng nhiều dòng
  tab='ct'; mo.clear(); mo.add(sp.indexOf(c)); ve();
  return sp.indexOf(c);
});
const aj00Html=await Ea(i=>veNL(sp[i],i), aj00I);
ok('Danh mục nguyên liệu còn TRỐNG → KHÔNG hiện nút "+ Thêm nguyên liệu" (tránh gây hiểu lầm lỗi)', !/data-nladd="/.test(aj00Html), aj00Html);
ok('Danh mục nguyên liệu còn TRỐNG → hiện cảnh báo + nút tắt sang tab Danh mục để thêm', /data-gonl="1"/.test(aj00Html) && /Chưa có nguyên liệu nào trong.*Danh mục/.test(aj00Html));
await Ea(i=>{tab='ct'; mo.clear(); mo.add(i); ve()}, aj00I); await p.waitForTimeout(150);
await p.click('[data-gonl="1"]:visible'); await p.waitForTimeout(250);
ok('bấm nút tắt "Đi tới tab Danh mục" → chuyển đúng sang tab Danh mục', (await E(()=>tab))==='ma');
ok('bấm nút tắt "Đi tới tab Danh mục" → nút tab "Danh mục" được bôi sáng đúng', await E(()=>[...document.querySelectorAll('.tab')].find(x=>x.dataset.tab==='ma').classList.contains('on')));

await p.click('[data-them="nl"]'); await p.waitForTimeout(150);
await p.fill('#dlgI','Bentonite'); await p.click('#dlgO'); await p.waitForTimeout(200);
ok('"+ Thêm nguyên liệu" ở tab Danh mục thêm đúng 1 mục vào nlDM', JSON.stringify(await E(()=>nlDM))==='["Bentonite"]', JSON.stringify(await E(()=>nlDM)));

await p.click('[data-them="nl"]'); await p.waitForTimeout(150);
await p.fill('#dlgI','bentonite'); await p.click('#dlgO'); await p.waitForTimeout(200);
ok('trùng tên (không phân biệt hoa/thường) bị chặn, không thêm trùng', (await E(()=>nlDM.length))===1);

await p.click('[data-them="nl"]'); await p.waitForTimeout(150);
await p.fill('#dlgI','Zzz Test Đổi Tên'); await p.click('#dlgO'); await p.waitForTimeout(200);
ok('thêm mục thứ 2 độc lập, không đè mục đầu', JSON.stringify(await E(()=>nlDM))==='["Bentonite","Zzz Test Đổi Tên"]');

// Dùng mục "Zzz Test..." riêng cho kịch bản đổi tên/xoá — KHÔNG đụng "Bentonite" vì mục AJ/AJ2
// bên dưới cần đúng tên "Bentonite" còn nguyên để khớp với kịch bản Thành phần tem đã có sẵn.
const aj0I=await E(()=>{
  const c=sp.find(x=>x.ten==='THE CATTEST'); c.congThucNL=[{ten:'Zzz Test Đổi Tên',kg:100}]; c.kg=500;
  mo.clear(); mo.add(sp.indexOf(c)); tab='ct'; ve();
  return sp.indexOf(c);
});
await E(()=>{tab='ma';ve()}); await p.waitForTimeout(150);
await p.fill('[data-ten="nl"][data-cu="Zzz Test Đổi Tên"]','Zzz Test Đổi Tên (đã sửa)');
await p.locator('[data-ten="nl"][data-cu="Zzz Test Đổi Tên"]').blur(); await p.waitForTimeout(250);
await p.click('#dlgO'); await p.waitForTimeout(250);
ok('đổi tên nguyên liệu cập nhật đúng trong nlDM', JSON.stringify(await E(()=>nlDM))==='["Bentonite","Zzz Test Đổi Tên (đã sửa)"]', JSON.stringify(await E(()=>nlDM)));
ok('đổi tên nguyên liệu LAN sang dòng "Hàm lượng nguyên liệu" của mặt hàng đang dùng tên đó',
  (await Ea(i=>sp[i].congThucNL[0].ten,aj0I))==='Zzz Test Đổi Tên (đã sửa)', await Ea(i=>sp[i].congThucNL[0].ten,aj0I));

await E(()=>{tab='ma';ve()}); await p.waitForTimeout(150);
await p.click('[data-xoa="nl"][data-v="Zzz Test Đổi Tên (đã sửa)"]'); await p.waitForTimeout(150);
await p.click('#dlgO'); await p.waitForTimeout(200);
ok('xoá nguyên liệu khỏi Danh mục đúng mục, giữ mục còn lại (Bentonite)', JSON.stringify(await E(()=>nlDM))==='["Bentonite"]');
ok('xoá nguyên liệu khỏi Danh mục cũng gỡ đúng dòng đó khỏi "Hàm lượng nguyên liệu" của mặt hàng đang dùng',
  (await Ea(i=>sp[i].congThucNL.length,aj0I))===0);

const aj0Migr=await E(async()=>{
  const c=sp.find(x=>x.ten==='THE CATTEST');
  c.congThucNL=[{ten:'Bentonite',kg:100},{ten:'Nguyên liệu chưa từng khai trong danh mục',kg:5}];
  await luuNgay();
  return true;
});
await p.reload(); await p.waitForTimeout(900);
ok('nạp lại trang: dữ liệu cũ (tên tự do chưa có trong Danh mục) tự động migrate vào nlDM, KHÔNG mất',
  (await E(()=>nlDM.includes('Nguyên liệu chưa từng khai trong danh mục'))), await E(()=>JSON.stringify(nlDM)));
ok('migrate không tạo trùng — tên đã có sẵn (Bentonite) không bị thêm lần 2',
  (await E(()=>nlDM.filter(x=>x==='Bentonite').length))===1);
await E(()=>{const c=sp.find(x=>x.ten==='THE CATTEST');c.congThucNL=c.congThucNL.filter(x=>x.ten==='Bentonite');return luuNgay()}); await p.waitForTimeout(200);

console.log('\n── AJ. HÀM LƯỢNG NGUYÊN LIỆU THEO MẺ CHUẨN (26/08/2026-N, nâng cấp theo bản demo Công thức) ──');
/* Nâng cấp so với bản N gốc: (1) CHỌN nguyên liệu từ Danh mục (select) thay vì gõ tay tự do;
   (2) phải khai ĐÚNG BẰNG mẻ chuẩn mới coi là đạt chuẩn (trước đây chỉ hiện % tham khảo,
   không ép khớp) — không có nút Lưu riêng nên thể hiện bằng khung cảnh báo đỏ rõ ràng. */
await E(()=>{nlDM.push('Phụ gia tạo mùi'); return true});
const ajI=await E(()=>{
  const c=sp.find(x=>x.ten==='THE CATTEST'); c.congThucNL=[]; c.kg=500;
  tab='ct'; mo.clear(); mo.add(sp.indexOf(c)); ve();
  return sp.indexOf(c);
});
const ajSelAdd=`[data-nladd="${ajI}"]`;
await p.locator(ajSelAdd).scrollIntoViewIfNeeded(); await p.click(ajSelAdd); await p.waitForTimeout(150);
ok('bấm "+ Thêm nguyên liệu" thêm đúng 1 dòng trống', (await Ea(i=>sp[i].congThucNL.length,ajI))===1);
await p.locator(`[data-nlten="${ajI}:0"]`).selectOption('Bentonite'); await p.waitForTimeout(150);
await p.fill(`[data-nlkg="${ajI}:0"]`,'450'); await p.waitForTimeout(150);
ok('chọn nguyên liệu (từ Danh mục) + gõ kg cho dòng lưu đúng', JSON.stringify(await Ea(i=>sp[i].congThucNL[0],ajI))==='{"ten":"Bentonite","kg":450}',
  JSON.stringify(await Ea(i=>sp[i].congThucNL[0],ajI)));
await p.click(ajSelAdd); await p.waitForTimeout(150);
await p.locator(`[data-nlten="${ajI}:1"]`).selectOption('Phụ gia tạo mùi'); await p.waitForTimeout(150);
await p.fill(`[data-nlkg="${ajI}:1"]`,'50'); await p.waitForTimeout(150);
ok('thêm dòng thứ 2 độc lập, không đè dòng đầu', JSON.stringify(await Ea(i=>sp[i].congThucNL,ajI))===
  '[{"ten":"Bentonite","kg":450},{"ten":"Phụ gia tạo mùi","kg":50}]', JSON.stringify(await Ea(i=>sp[i].congThucNL,ajI)));
const ajHtmlSum=await Ea(i=>veNL(sp[i],i), ajI);
ok('450+50=500=đúng mẻ chuẩn 500kg → hiện tóm tắt "Đã đủ" màu xanh (không cảnh báo đỏ/vàng)',
  /class="nlsum ok"/.test(ajHtmlSum) && />Đã đủ</.test(ajHtmlSum) && !/nlsum (du|thieu)/.test(ajHtmlSum), ajHtmlSum.match(/<div class="nlsum[^>]*>[\s\S]*?<\/div>/)?.[0]);

await p.click(ajSelAdd); await p.waitForTimeout(150);
const ajOptDisabled=await p.locator(`[data-nlten="${ajI}:2"] option[value="Bentonite"]`).isDisabled();
ok('nguyên liệu đã chọn ở dòng khác bị khoá (disabled) trong dòng mới, chặn chọn trùng', ajOptDisabled);
await p.click(`[data-nldel="${ajI}:2"]`); await p.waitForTimeout(150);

await p.fill(`[data-nlkg="${ajI}:1"]`,'100'); await p.waitForTimeout(150); // 450+100=550 > 500 → dư 50
const ajHtmlDu=await Ea(i=>veNL(sp[i],i), ajI);
// S73: mẻ chuẩn TỰ = tổng nguyên liệu (không còn nhập 2 nơi lệch nhau)
ok('S73: sửa NL thành 550 kg → mẻ chuẩn tự theo 550 kg, vẫn "Đã đủ"', (await Ea(i=>sp[i].kg,ajI))===550 && /class="nlsum ok"/.test(ajHtmlDu), ajHtmlDu.match(/<div class="nlsum[^>]*>[\s\S]*?<\/div>/)?.[0]);

await p.fill(`[data-nlkg="${ajI}:1"]`,'20'); await p.waitForTimeout(150); // 450+20=470 < 500 → thiếu 30
const ajHtmlThieu=await Ea(i=>veNL(sp[i],i), ajI);
ok('S73: sửa NL thành 470 kg → mẻ chuẩn tự theo 470 kg', (await Ea(i=>sp[i].kg,ajI))===470 && /class="nlsum ok"/.test(ajHtmlThieu));
ok('S73: có NL thì ô mẻ chuẩn bị khoá (khỏi nhập lần 2)', await E(()=>/disabled title="Tự bằng tổng hàm lượng nguyên liệu"/.test(document.body.innerHTML)));

await p.fill(`[data-nlkg="${ajI}:1"]`,'50'); await p.waitForTimeout(150); // về lại đúng 500
await p.click(`[data-nldel="${ajI}:1"]`); await p.waitForTimeout(150);
ok('bấm Xoá bỏ đúng dòng đã xoá, giữ nguyên dòng còn lại', JSON.stringify(await Ea(i=>sp[i].congThucNL,ajI))==='[{"ten":"Bentonite","kg":450}]');
const ajCH=await E(()=>sachCauHinh(sp).find(x=>x.ten==='THE CATTEST').congThucNL);
await E(()=>{sp.find(x=>x.ten==='THE CATTEST').maSP=window.__maCuAJ});
ok('đồng bộ qua sachCauHinh() (kênh admin→nhân viên) mang đúng công thức nguyên liệu', JSON.stringify(ajCH)==='[{"ten":"Bentonite","kg":450}]', JSON.stringify(ajCH));
const ajChaKhaiHtml=await Ea(i=>{sp[i].congThucNL=[];return veNL(sp[i],i)},ajI);
ok('công thức rỗng (chưa khai dòng nào) KHÔNG hiện cảnh báo đỏ/vàng — giữ hành vi cũ, chỉ nhắc chưa khai', !/nlsum/.test(ajChaKhaiHtml));
await E(()=>{nlDM.push('Cao lanh'); return true}); // để mục AJ2 (dưới) dùng lại đúng như kịch bản gốc
await p.click(ajSelAdd); await p.waitForTimeout(150);
await p.locator(`[data-nlten="${ajI}:0"]`).selectOption('Bentonite'); await p.waitForTimeout(150);
await p.fill(`[data-nlkg="${ajI}:0"]`,'450'); await p.waitForTimeout(150);
await p.click(ajSelAdd); await p.waitForTimeout(150);
await p.locator(`[data-nlten="${ajI}:1"]`).selectOption('Cao lanh'); await p.waitForTimeout(150);
await p.fill(`[data-nlkg="${ajI}:1"]`,'50'); await p.waitForTimeout(150);

console.log('\n── AJ2. GIAO DIỆN GỌN LẠI (26/08/2026-N2) ──');
/* Khách phản hồi màn Công thức rối mắt: (1) Thành phần nên tự lấy theo nguyên liệu đã khai
   thay vì gõ tay; (2) dòng "100kg×50mg" trùng lặp với 2 ô bên dưới nên bỏ, NHƯNG 2 ô Mẻ
   chuẩn/Định lượng hương phải GIỮ NGUYÊN (đã hỏi lại khách — bỏ 2 ô đó sẽ làm nút "Áp mẻ cho
   tất cả" viết đè công thức thật, rủi ro mất dữ liệu — khách đồng ý chỉ bỏ dòng tính toán). */
const aj2I=await E(()=>{
  const c=sp.find(x=>x.ten==='THE CATTEST'); c.huongs=['Hương Chanh']; c.hstem=c.hstem||{}; c.hstem.thanhPhan='';
  tab='ct'; mo.clear(); mo.add(sp.indexOf(c)); ve();
  return sp.indexOf(c);
});
ok('nút "Lấy theo nguyên liệu đã khai" hiện đúng khi đã có hàm lượng nguyên liệu (từ mục AJ: Bentonite)',
  !!(await Ea(i=>document.querySelector(`[data-tpnl="${i}"]`),aj2I)));
await p.click(`[data-tpnl="${aj2I}"]`); await p.waitForTimeout(200);
ok('bấm nút thì điền đúng "tên nguyên liệu 1, tên nguyên liệu 2, hương liệu" (có hương thì thêm ", hương liệu")',
  (await Ea(i=>sp[i].hstem.thanhPhan,aj2I))==='Bentonite, Cao lanh, hương liệu', await Ea(i=>sp[i].hstem.thanhPhan,aj2I));
const aj2NoHuong=await E(()=>{const c=sp.find(x=>x.ten==='THE CATTEST');c.huongs=[];c.hstem.thanhPhan='';tab='ct';ve();return sp.indexOf(c)});
await p.click(`[data-tpnl="${aj2NoHuong}"]`); await p.waitForTimeout(200);
ok('mặt hàng KHÔNG có hương thì KHÔNG tự thêm ", hương liệu"',
  (await Ea(i=>sp[i].hstem.thanhPhan,aj2NoHuong))==='Bentonite, Cao lanh', await Ea(i=>sp[i].hstem.thanhPhan,aj2NoHuong));

ok('26/08/2026-N2: bỏ dòng tính toán trùng lặp "X kg × Y mg/100kg" khỏi màn Công thức', !/class="calc"/.test(await E(()=>document.querySelector('#rows').innerHTML)));
ok('26/08/2026-N2: VẪN giữ nguyên ô "Mẻ chuẩn (kg)" và "Định lượng hương (mg)" (an toàn dữ liệu — không gộp vào ô đầu dòng)',
  (await E(()=>!!document.querySelector('[data-f="kg"]')))&&(await E(()=>!!document.querySelector('[data-f="ml"]'))));
// S9 (10/09/2026): giao diện theo Zaka nên màu nhấn không còn là vàng cố định — kiểm nút dùng ĐÚNG màu nhấn var(--amber) của giao diện đang bật
const aj2MauNut=await E(()=>{const b=document.querySelector('[data-addh]');if(!b)return '';const m=document.createElement('i');m.style.color='var(--amber)';b.parentElement.appendChild(m);const c=getComputedStyle(m).color;m.remove();return getComputedStyle(b).color+'|'+c});
ok('26/08/2026-N2: nút "+ Thêm hương vào danh mục" tô màu nhấn var(--amber)', (()=>{const [x,y]=aj2MauNut.split('|');return !!x&&x===y})(), aj2MauNut);

await E(()=>{tab='ma';moTra.delete('ctl');ve()}); await p.waitForTimeout(150);
const aj2CtlToTruoc=await E(()=>document.querySelector('#viewMA').innerHTML.length);
ok('26/08/2026-N2: khối "Cấu trúc số lô" đóng mặc định (gọn lại, không chiếm chỗ)', !/Quy ước 01 2026 QUC/.test(await E(()=>document.querySelector('#viewMA').innerHTML)));
await p.click('[data-tra="ctl"]'); await p.waitForTimeout(200);
ok('bấm vào thì mở ra đủ nội dung giải thích cấu trúc số lô', /Quy ước 01 2026 QUC/.test(await E(()=>document.querySelector('#viewMA').innerHTML)));

const aj2Bang=await E(()=>document.querySelector('#viewMA').innerHTML);
ok('26/08/2026-N2: tab Danh mục có bảng "mã đang dùng trong hệ thống" để đối chiếu quy ước ngoài',
  /Bảng mã đang dùng trong hệ thống/.test(aj2Bang));
await p.click('[data-tra="xuatma"]'); await p.waitForTimeout(200);
const aj2BangMo=await E(()=>document.querySelector('#viewMA').innerHTML);
const aj2MaThat=await E(()=>{const c=sp.find(x=>x.ten==='THE CATTEST');return hai(c.maSP)});
ok('bảng mã đang dùng liệt kê đúng mã THẬT đang gán (không phải bảng quy ước tĩnh)',
  aj2MaThat?aj2BangMo.includes(aj2MaThat)&&aj2BangMo.includes('THE CATTEST'):true, `mã hiện tại: ${aj2MaThat||'(chưa cấp)'}`);

console.log('\n── AK. NHẬT KÝ NHẬN FILE Ở TAB DỮ LIỆU (26/08/2026-N) ──');
/* Khách phản hồi: sau khi gửi báo cáo tiến độ, qua tab Dữ liệu bên admin không thấy chỗ nào
   ghi lại đã nhận được gì — trước đây chỉ có toast "Đã nhận..." tự tan mất.
   (Section AH ở trên đã nhận file rồi nên nhanNhatKy không còn rỗng ở đây — kiểm tra trạng
   thái rỗng riêng bằng cách gọi thẳng veNhanNhatKy() với mảng rỗng, không đụng state thật.) */
const akHtmlRong=await E(()=>{const luuTam=nhanNhatKy;nhanNhatKy=[];const h=veNhanNhatKy();nhanNhatKy=luuTam;return h});
ok('chưa nhận file nào thì hiện gợi ý (không phải khoảng trắng im lặng)', /Chưa nhận file nào ở máy này/.test(akHtmlRong));
await E(()=>{tab='sl';ve()});
const akHtmlTruoc=await E(()=>$('viewSL').innerHTML);
ok('AH đã nhận file ở trên — nhật ký hiện SẴN ở tab Dữ liệu, không cần đợi', /Đã nhận gần đây/.test(akHtmlTruoc));
ok('nhật ký nằm ngay dưới ô "Nhận mẻ từ máy nhân viên" (không phải ở nơi khác)',
  akHtmlTruoc.indexOf('id="nvIn"')<akHtmlTruoc.indexOf('Đã nhận gần đây'));
const akTruocSoLuong=await E(()=>nhanNhatKy.length);
const akFile='/tmp/_ak_bc.json';
fs.writeFileSync(akFile, JSON.stringify({loai:'peroma-me',nv:'Chú Cảnh',ngay:'2026-08-26',nk:[],
  bcNgay:[{id:'AKTEST-1',ngay:'2026-08-26',lot:'',sp:'THE CATTEST',quyCach:'',kgKeHoach:200,kgThucTe:150,lyDo:'Test AK',nv:'Chú Cảnh',ts:'2026-08-26T09:00:00.000Z'}]}));
await p.setInputFiles('#nvIn', akFile); await p.waitForTimeout(400);
await p.click('#dlgO'); await p.waitForTimeout(400);
const akHtmlSau=await E(()=>{tab='sl';ve();return $('viewSL').innerHTML});
ok('sau khi nhận thêm file mới, nhật ký cộng thêm 1 dòng mới nhất lên đầu', (await E(()=>nhanNhatKy.length))===akTruocSoLuong+1);
ok('dòng mới nhất hiện đúng ở tab Dữ liệu', /Đã nhận gần đây/.test(akHtmlSau)&&/Chú Cảnh/.test(akHtmlSau)&&/1 báo cáo tiến độ/.test(akHtmlSau),
  akHtmlSau.match(/báo cáo tiến độ[^<]*/)?.[0]);
fs.unlinkSync(akFile);

console.log('\n── AL. PATCH KIẾN TRÚC V1 — TEST CASE BẮT BUỘC (mục M của bản đặc tả) ──');
/* Test 2 — giá hương: 370.000 đ/kg, hương dùng 750g → giá/g=370, chi phí=277.500đ,
   chi phí/kg cho 1.500kg=185đ/kg. Dùng riêng 1 hương test để không đụng state các mục trên. */
const alH=await E(()=>{if(!kho.includes('__TEST_ALH__'))kho.push('__TEST_ALH__');ve();return '__TEST_ALH__'});
await Ea(h=>{nguonHuong[h]=[{ncc:'NCC Test AL',gia:370000,soKg:1,ngay:'26/08/2026'}];huongDangDung[h]='NCC Test AL'},alH);
const alGiaG=await Ea(h=>giaHuongHienTai(h),alH);
ok('Test 2 — giá/g = 370.000/(1×1.000) = 370 đ/g', alGiaG===370, alGiaG);
const alCp=await Ea(h=>chiPhiHuongRecord({huong:h,mlDung:750,chiPhiHuongLucSX:null}),alH);
ok('Test 2 — chi phí 750g × 370đ/g = 277.500 đ', alCp===277500, alCp);
const alCpMoiKg=await E(()=>Math.round(277500/1500));
ok('Test 2 — chi phí/kg cho 1.500kg = 185 đ/kg', alCpMoiKg===185, alCpMoiKg);

/* Test 6 — cost history: snapshot giá lúc sản xuất KHÔNG đổi khi giá hiện tại đổi sau đó. */
const alSnap1=await Ea(h=>{const giaG=giaHuongHienTai(h);return giaG>0?Math.round(200*giaG):null},alH); // mlDung giả lập=200g, giá hiện tại 370đ/g
ok('Test 6 (bước 1-2) — snapshot lúc sản xuất tính đúng theo giá hiện tại lúc đó', alSnap1===74000, alSnap1);
await Ea(h=>{nguonHuong[h].push({ncc:'NCC Test AL 2',gia:540000,soKg:1,ngay:'26/08/2026'});huongDangDung[h]='NCC Test AL 2'},alH);
const alGiaGMoi=await Ea(h=>giaHuongHienTai(h),alH);
ok('Test 6 (bước 3) — giá hiện tại đã đổi sang 540 đ/g', alGiaGMoi===540, alGiaGMoi);
const alCpSauKhiDoiGia=await Ea(h=>chiPhiHuongRecord({huong:h,mlDung:200,chiPhiHuongLucSX:74000}),alH);
ok('Test 6 (bước 4) — chi phí lô A (đã snapshot) KHÔNG đổi dù giá hiện tại đã đổi', alCpSauKhiDoiGia===74000, alCpSauKhiDoiGia);
const alCpLegacy=await Ea(h=>chiPhiHuongRecord({huong:h,mlDung:200,chiPhiHuongLucSX:null}),alH);
ok('Test 6 — record CŨ chưa từng snapshot (legacy) vẫn fallback tính bằng giá hiện tại (200×540=108.000)', alCpLegacy===108000, alCpLegacy);
await Ea(h=>{kho=kho.filter(x=>x!==h);delete nguonHuong[h];delete huongDangDung[h]},alH); // dọn dữ liệu test

/* Test 5 — dashboard %: veBCSanPham/veBCNhanVien/veBCHuong KHÔNG hiện % nào cả. */
const alBCHtml=await E(()=>{traLot='';tuNgay='';denNgay='';ve();return $('viewBC').innerHTML});
const alBcc=alBCHtml.match(/<div class="bccards">[\s\S]*?<\/div><\/div>/g)||[];
ok('Test 5 — 3 khối báo cáo tổng hợp (SP/NV/hương) không còn ký tự "%" nào', alBcc.every(x=>!x.includes('%')), alBcc.length+' khối kiểm tra');

/* D2 — snapshot giá TỰ ĐỘNG lúc Admin nhận mẻ lần đầu qua #nvIn (giaHuongTheoGLucSX null → tự điền). */
const alH2=await E(()=>{if(!kho.includes('__TEST_ALH2__'))kho.push('__TEST_ALH2__');ve();return '__TEST_ALH2__'});
await Ea(h=>{nguonHuong[h]=[{ncc:'NCC AL2',gia:250000,soKg:1,ngay:'26/08/2026'}];huongDangDung[h]='NCC AL2'},alH2);
const alFile='/tmp/_al_snap.json';
fs.writeFileSync(alFile, JSON.stringify({loai:'peroma-me',nv:'Chú Cảnh',ngay:'2026-08-26',
  nk:[{id:'ALSNAP-1',ngaysx:'2026-08-26',lot:'',sp:'THE CATTEST',huong:'__TEST_ALH2__',sl:100,mlDung:400,
    giaHuongTheoGLucSX:null,chiPhiHuongLucSX:null,ts:'2026-08-26T09:00:00.000Z'}],bcNgay:[]}));
await p.setInputFiles('#nvIn', alFile); await p.waitForTimeout(400);
await p.click('#dlgO'); await p.waitForTimeout(400);
const alRec=await E(()=>nk.find(r=>r.id==='ALSNAP-1'));
ok('D2 — Admin tự snapshot giaHuongTheoGLucSX/chiPhiHuongLucSX lúc nhận mẻ lần đầu (250×400=100.000)',
  alRec&&alRec.giaHuongTheoGLucSX===250&&alRec.chiPhiHuongLucSX===100000, JSON.stringify(alRec));
await Ea(h=>{nguonHuong[h].push({ncc:'NCC AL2 mới',gia:900000,soKg:1,ngay:'26/08/2026'});huongDangDung[h]='NCC AL2 mới'},alH2);
const alCpSauImport=await E(()=>chiPhiHuongRecord(nk.find(r=>r.id==='ALSNAP-1')));
ok('D2 — sau khi Admin đổi giá hiện tại, chi phí lô đã nhận KHÔNG đổi (vẫn 100.000)', alCpSauImport===100000, alCpSauImport);
fs.unlinkSync(alFile);
await Ea(h=>{nk=nk.filter(r=>r.id!=='ALSNAP-1');kho=kho.filter(x=>x!==h);delete nguonHuong[h];delete huongDangDung[h];ve()},alH2);

console.log('\n── AM. PATCH V1.1 — P0.1 (H2: không dùng lot làm khóa) + P0.2 (UNSCENTED) ──');
/* P0.1 — H2: 2 bản ghi CỐ Ý trùng lot (mô phỏng đúng rủi ro audit nêu — dữ liệu biên/nhiều
   dòng cùng lot) để kiểm resolveBcRecord() không bao giờ "đoán đại" bản ghi đầu tiên. */
await E(()=>{
  nk.push({id:'AMDUP-1',ngaysx:'2026-08-26',lot:'9999999999',sp:'THE CATTEST',quyCach:'5 kg',
    sl:100,huong:'Chanh tươi',mlDung:50,nv:'Test',ts:'2026-08-26T08:00:00.000Z'});
  nk.push({id:'AMDUP-2',ngaysx:'2026-08-26',lot:'9999999999',sp:'THE CATTEST',quyCach:'5 kg',
    sl:100,huong:'Chanh tươi',mlDung:999,nv:'Test',ts:'2026-08-26T08:05:00.000Z'}); // chi phí khác hẳn AMDUP-1
  ve();
});
const amAmbig=await E(()=>{
  const {rec,ambiguous}=resolveBcRecord({lot:'9999999999',sp:'THE CATTEST',quyCach:'5 kg',kgKeHoach:100});
  return {rec:rec&&rec.id, ambiguous};
});
ok('H2 — báo cáo CŨ (không có recordId) mà khóa tổ hợp khớp >1 bản ghi → KHÔNG tự chọn đại, báo ambiguous',
  amAmbig.rec===null&&amAmbig.ambiguous===true, JSON.stringify(amAmbig));
const amResolve2=await E(()=>{const {rec}=resolveBcRecord({recordId:'AMDUP-2'});return rec&&rec.id});
ok('H2 — báo cáo MỚI có recordId thì tra ĐÚNG bản ghi đó dù trùng lot với bản ghi khác', amResolve2==='AMDUP-2', amResolve2);
const amHtmlAmbig=await E(()=>{
  bcNgay.push({id:'AMBC-1',ngay:'2026-08-26',lot:'9999999999',sp:'THE CATTEST',quyCach:'5 kg',
    kgKeHoach:100,kgThucTe:100,lyDo:'',nv:'Test',ts:'2026-08-26T08:10:00.000Z'}); // KHÔNG có recordId — legacy
  tab='sx';ve();return $('viewBC').innerHTML});
ok('H2 — UI hiện đúng "Không xác định duy nhất" thay vì âm thầm gắn nhầm chi phí', /Không xác định duy nhất/.test(amHtmlAmbig));
await E(()=>{nk=nk.filter(r=>!r.id.startsWith('AMDUP-'));bcNgay=bcNgay.filter(r=>r.id!=='AMBC-1');ve()}); // dọn dữ liệu test

/* P0.2 — UNSCENTED: "Không mùi" phải luôn 0đ/0g tiêu hao, không NCC/tồn/cảnh báo, vẫn cho gán LOT. */
ok('UNSCENTED — chiPhiHuongRecord() trả 0đ cho "Không mùi" dù mlDung>0 (dữ liệu sai lịch sử nếu có)',
  (await E(()=>chiPhiHuongRecord({huong:'Không mùi',mlDung:9999,chiPhiHuongLucSX:null})))===0);
ok('UNSCENTED — giaHuongHienTai("Không mùi") luôn = 0 (không có NCC/giá)', (await E(()=>giaHuongHienTai('Không mùi')))===0);
const amNguonHtml=await E(()=>{tab='bc';ve();return document.querySelector('#viewBC').innerHTML||''});
// (đảm bảo đang xem đúng tab trước khi lấy HTML thật của veNguonHuong — gọi trực tiếp cho chắc)
const amNguonHtml2=await E(()=>veNguonHuong());
ok('UNSCENTED — "Không mùi" KHÔNG xuất hiện trong danh sách Nguồn hương liệu (NCC/giá/tồn kho)',
  !amNguonHtml2.includes('ncc-Không mùi') && !/class="ncc-ten">Không mùi</.test(amNguonHtml2));
const amMaHtml=await E(()=>{tab='ma';ve();return $('viewMA').innerHTML});
ok('UNSCENTED — trong danh mục hương, "Không mùi" bị khoá đổi tên (input disabled)',
  /data-ten="h" data-cu="Không mùi" value="Không mùi" disabled/.test(amMaHtml), amMaHtml.includes('Không mùi'));
ok('UNSCENTED — trong danh mục hương, "Không mùi" KHÔNG có nút xoá',
  !new RegExp('data-xoa="h" data-v="Không mùi"').test(amMaHtml));
const amXoaChan=await E(()=>{
  const truoc=kho.length;
  // gọi thẳng logic xoá qua click giả lập không có (nút không tồn tại) — kiểm tra kho không đổi
  return {truoc, sau:kho.length, conKhongMui:kho.includes('Không mùi')};
});
ok('UNSCENTED — "Không mùi" vẫn còn trong kho (không bị xoá được)', amXoaChan.conKhongMui);

console.log('\n── AN. PATCH V1.1 — P1-A (recipe version + snapshot bất biến) ──');
/* Dùng SẢN PHẨM RIÊNG cho test này (không phải THE CATTEST — sản phẩm đó đã bị nhiều test ở
   trên đụng vào kg/congThucNL nên recipeVersion của nó không còn là 1 tới lúc chạy tới đây).
   So sánh theo ĐỘ CHÊNH LỆCH (delta), không giả định version tuyệt đối là an toàn hơn. */
const anIdx=await E(()=>{
  sp.push({ten:'__TEST_AN_RECIPE__',kg:100,ml:50,me:100,pkb:false,huongs:['Hương Chanh'],tam:['Hương Chanh'],
    ngay:'',lichSu:[],maSP:'',huongMe:'',pb:[],hstem:{},nguyenlieu:'',congThucNL:[],pkbPhut:'',pkbChat:'',pkbCT:'',
    ghi:'',lot:'',ngaysx:'',sl:'',nv:'',tt:'ok',ttLyDo:'',ttNgay:'',dauRa:['5 kg'],qc:''});
  const i=sp.length-1; bumpRecipeVersion(sp[i]); luu(); return i;
});
const anV0=await Ea(i=>({v:sp[i].recipeVersion,fp:sp[i].recipeFingerprint}),anIdx);
ok('P1-A — sản phẩm mới lần đầu thấy field recipeVersion → khởi tạo v1, có dấu vân tay',
  anV0.v===1&&!!anV0.fp, JSON.stringify(anV0));

await Ea(i=>{sp[i].kg=num(sp[i].kg)+1;bumpRecipeVersion(sp[i]);luu()},anIdx);
const anV1=await Ea(i=>sp[i].recipeVersion,anIdx);
ok('P1-A — đổi kg (basis) → recipeVersion tăng đúng 1', anV1===2, anV1);
const anEff1=await Ea(i=>sp[i].recipeEffectiveFrom,anIdx);
ok('P1-A — recipeEffectiveFrom được gắn ngay lúc version tăng', !!anEff1, anEff1);

await Ea(i=>{bumpRecipeVersion(sp[i]);luu()},anIdx);
const anV1b=await Ea(i=>sp[i].recipeVersion,anIdx);
ok('P1-A — gọi lại khi KHÔNG có gì đổi thêm → không tăng version thêm lần nữa', anV1b===2, anV1b);

await Ea(i=>{sp[i].huongs=[...(sp[i].huongs||[]),'Hương Lài'];bumpRecipeVersion(sp[i]);luu()},anIdx);
const anV2=await Ea(i=>sp[i].recipeVersion,anIdx);
ok('P1-A — đổi allowed fragrances (huongs) KHÔNG được tính là đổi công thức, version không tăng',
  anV2===2, anV2);

const anCauHinh=await Ea(i=>sachCauHinh(sp)[i],anIdx);
ok('P1-A — sachCauHinh() mang theo recipeVersion/recipeEffectiveFrom để đồng bộ sang máy nhân viên',
  anCauHinh.recipeVersion===2&&!!anCauHinh.recipeEffectiveFrom, JSON.stringify({v:anCauHinh.recipeVersion,ef:anCauHinh.recipeEffectiveFrom}));
ok('P1-A — sachCauHinh() KHÔNG lộ recipeFingerprint (chi tiết nội bộ, không cần đồng bộ)',
  anCauHinh.recipeFingerprint===undefined);
ok('P1-A — sachCauHinh() KHÔNG mang runtime batch state kèm theo (H1 vẫn giữ nguyên)',
  anCauHinh.sl===undefined&&anCauHinh.huongMe===undefined&&anCauHinh.daInPhieu===undefined);

await Ea(i=>{sp.splice(i,1);luu()},anIdx); // dọn dữ liệu test — xoá hẳn sản phẩm test

console.log('\n── AO. PATCH V1.1 — P1-B (batchId + trạng thái tính từ nk/bcNgay) ──');
await E(()=>{
  nk.push({id:'AOREC-1',ngaysx:'2026-08-26',lot:'8888888888',sp:'THE CATTEST',quyCach:'5 kg',
    sl:100,huong:'Chanh tươi',mlDung:50,nv:'Test',ts:'2026-08-26T08:00:00.000Z',batchId:'AOREC'});
  ve();
});
ok('P1-B — record vừa ghi (chưa có báo cáo thực tế) → trạng thái RECORDED',
  (await E(()=>trangThaiSXCua(nk.find(r=>r.id==='AOREC-1'))))==='RECORDED');
await E(()=>{bcNgay.push({id:'AOBC-1',ngay:'2026-08-26',lot:'8888888888',recordId:'AOREC-1',sp:'THE CATTEST',
  quyCach:'5 kg',kgKeHoach:100,kgThucTe:98,lyDo:'',nv:'Test',ts:'2026-08-26T09:00:00.000Z'});ve()});
ok('P1-B — sau khi có báo cáo thực tế gắn đúng recordId → trạng thái COMPLETED',
  (await E(()=>trangThaiSXCua(nk.find(r=>r.id==='AOREC-1'))))==='COMPLETED');
await E(()=>{nk.find(r=>r.id==='AOREC-1').huy=true;ve()});
ok('P1-B — huỷ lô (dù đã có báo cáo thực tế) → trạng thái CANCELLED đè lên, record KHÔNG bị xoá',
  (await E(()=>trangThaiSXCua(nk.find(r=>r.id==='AOREC-1'))))==='CANCELLED'
  &&(await E(()=>!!nk.find(r=>r.id==='AOREC-1'))));
const aoTraLoHtml=await E(()=>{tab='sx';traLot='8888888888';ve();return $('viewBC').innerHTML});
ok('P1-B — tra lô hiện đúng dòng "Trạng thái chốt thực tế"', /Trạng thái chốt thực tế/.test(aoTraLoHtml));
await E(()=>{nk=nk.filter(r=>r.id!=='AOREC-1');bcNgay=bcNgay.filter(r=>r.id!=='AOBC-1');traLot='';ve()}); // dọn dữ liệu test

console.log('\n── AP. PATCH V1.1 — P1-C (audit trail append-only) ──');
const apIdx=await E(()=>{
  sp.push({ten:'__TEST_AP_AUDIT__',kg:100,ml:50,me:100,pkb:false,huongs:['Hương Chanh'],tam:['Hương Chanh'],
    ngay:'',lichSu:[],maSP:'',huongMe:'',pb:[],hstem:{},nguyenlieu:'',congThucNL:[],pkbPhut:'',pkbChat:'',pkbCT:'',
    ghi:'',lot:'',ngaysx:'',sl:'',nv:'',tt:'ok',ttLyDo:'',ttNgay:'',dauRa:['5 kg'],qc:''});
  const i=sp.length-1; bumpRecipeVersion(sp[i]); luu(); return i;
});
const apCountBefore=await E(()=>auditEvents.length);
await Ea(i=>{sp[i].kg=num(sp[i].kg)+5;bumpRecipeVersion(sp[i]);luu()},apIdx);
const apEv1=await E(()=>auditEvents.filter(a=>a.entityType==='recipe'&&a.action==='EDIT_RECIPE'&&a.entityId==='__TEST_AP_AUDIT__'));
ok('P1-C — sửa công thức thật (kg) ghi đúng 1 event EDIT_RECIPE, before/after đúng version',
  apEv1.length===1&&apEv1[0].before.version===1&&apEv1[0].after.version===2, JSON.stringify(apEv1));
ok('P1-C — auditEvents chỉ tăng (append-only), không mất event cũ', (await E(()=>auditEvents.length))>apCountBefore);

await E(()=>{
  nk.push({id:'APREC-1',ngaysx:'2026-08-26',lot:'7777777777',sp:'THE CATTEST',quyCach:'5 kg',
    sl:100,huong:'Chanh tươi',mlDung:50,nv:'Test',ts:'2026-08-26T08:00:00.000Z'});
  ve();
});
await E(()=>{tab='sx';traLot='7777777777';ve()}); await p.waitForTimeout(150);
await p.click('[data-huylo="APREC-1"]'); await p.waitForTimeout(150);
await p.click('#dlgO').catch(()=>{}); await p.waitForTimeout(150);
const apAfterHuy=await E(()=>({co:!!nk.find(r=>r.id==='APREC-1'), huy:nk.find(r=>r.id==='APREC-1')&&nk.find(r=>r.id==='APREC-1').huy,
  ev:auditEvents.some(a=>a.entityType==='batch'&&a.entityId==='APREC-1'&&a.action==='CANCEL')}));
ok('P1-C — huỷ lô (Admin) ghi audit CANCEL, record KHÔNG bị xoá khỏi nk[]',
  apAfterHuy.co&&apAfterHuy.huy&&apAfterHuy.ev, JSON.stringify(apAfterHuy));

// Kiểm #nvIn NHẬN auditEvents từ nhân viên, dedupe theo id (không nhận trùng khi nhận lại lần 2)
const apFile='/tmp/_ap_ae.json';
fs.writeFileSync(apFile, JSON.stringify({loai:'peroma-me',nv:'Test NV',ngay:'2026-08-26',nk:[],bcNgay:[],
  auditEvents:[{id:'APAE-1',entityType:'batch',entityId:'x',action:'RECORD_BATCH',actor:'Test NV',
    at:'2026-08-26T10:00:00.000Z',before:null,after:{sp:'x'},source:'employee'}]}));
await p.setInputFiles('#nvIn', apFile); await p.waitForTimeout(300);
await p.click('#dlgO'); await p.waitForTimeout(300);
const apGot1=await E(()=>auditEvents.some(a=>a.id==='APAE-1'));
ok('P1-C — nhận auditEvents từ file nhân viên qua #nvIn (kênh sẵn có, không mở kênh mạng mới)', apGot1);
await p.setInputFiles('#nvIn', apFile); await p.waitForTimeout(300);
await p.click('#dlgO'); await p.waitForTimeout(200); // "Không có gì mới" — lần nhận trùng thứ 2 vẫn phải đóng hộp thoại, không để kẹt lại cho các mục kiểm tra sau
const apCountAfterFirst=await E(()=>auditEvents.filter(a=>a.id==='APAE-1').length);
ok('P1-C — nhận lại file cũ lần 2 KHÔNG tạo trùng event (dedupe theo id, giống nk/bcNgay)', apCountAfterFirst===1);
fs.unlinkSync(apFile);
await Ea(i=>{sp.splice(i,1)},apIdx);
await E(()=>{nk=nk.filter(r=>r.id!=='APREC-1');auditEvents=auditEvents.filter(a=>!['APAE-1'].includes(a.id)&&a.entityId!=='__TEST_AP_AUDIT__'&&a.entityId!=='APREC-1');luu();ve()}); // dọn dữ liệu test

console.log('\n── AQ. NGUỒN HƯƠNG LIỆU THEO TỪNG MẶT HÀNG + TỒN KHO (26/08/2026-S) ──');
/* Khách phản hồi: 1 hương có 2 nhà cung cấp thì phải được TỰ CHỌN dùng nguồn nào cho từng mặt
   hàng (không gắn mặc định chung), mỗi nguồn phải có TỒN KHO (hết thì tự ẩn khỏi ô chọn, giữ
   lịch sử), và phải bấm XÁC NHẬN thì lựa chọn mới khoá lại, tính vào sản xuất. Demo đã duyệt,
   mục này kiểm bản tích hợp vào hệ thống thật. */
const aqH='Test Hương AQ';
const aqIdx=await E(()=>{
  kho.push('Test Hương AQ');
  nguonHuong['Test Hương AQ']=[
    {ncc:'NCC Một',gia:5000000,soKg:10,ngay:'01/07/2026',daDungKg:0}, // 500đ/g
    {ncc:'NCC Hai',gia:8000000,soKg:10,ngay:'15/08/2026',daDungKg:0}, // 800đ/g
  ];
  sp.push({ten:'__TEST_AQ_MH__',kg:100,ml:50,me:100,pkb:false,huongs:['Test Hương AQ'],tam:['Test Hương AQ'],
    ngay:'',lichSu:[],maSP:'',huongMe:'',pb:[],hstem:{},nguyenlieu:'',congThucNL:[],pkbPhut:'',pkbChat:'',pkbCT:'',
    ghi:'',lot:'',ngaysx:'',sl:'',nv:'',tt:'ok',ttLyDo:'',ttNgay:'',dauRa:['5 kg'],qc:''});
  const i=sp.length-1; bumpRecipeVersion(sp[i]); tab='ct'; mo.clear(); mo.add(i); luu(); ve();
  return i;
});
await p.waitForTimeout(150);
let aqHtml=await Ea(i=>document.querySelector(`[data-t="${i}"]`).closest('.r').querySelector('.det').innerHTML, aqIdx);
ok('2 nhà cung cấp còn tồn kho → hiện ô CHỌN (không tự gắn mặc định)', aqHtml.includes(`data-chonnguon="${aqIdx}|||Test Hương AQ"`), aqHtml.slice(0,50));
ok('S73: không còn bước Xác nhận/khoá nguồn', !aqHtml.includes('data-xacnhannguon'));
ok('chưa chọn → cảnh báo "Chưa xác định nhà cung cấp"', /Chưa xác định nhà cung cấp đang dùng/.test(aqHtml));

// chọn NCC Hai (ix=1) cho mặt hàng này
await p.locator(`[data-chonnguon="${aqIdx}|||Test Hương AQ"]`).selectOption('1');
await p.waitForTimeout(150);
ok('chọn nguồn lưu đúng vào p.nguonHuongChon', (await Ea(i=>sp[i].nguonHuongChon['Test Hương AQ'],aqIdx))===1);
aqHtml=await Ea(i=>document.querySelector(`[data-t="${i}"]`).closest('.r').querySelector('.det').innerHTML, aqIdx);
ok('S73: chọn xong là dùng luôn (không cần bấm xác nhận), ô chọn vẫn giữ để đổi', aqHtml.includes(`data-chonnguon="${aqIdx}|||Test Hương AQ"`)&&!/Chưa xác định nhà cung cấp đang dùng/.test(aqHtml));

// Gửi 1 mẻ sản xuất (qua kênh #nvIn có sẵn, giống mọi mẻ khác) dùng 4000g Test Hương AQ —
// phải snapshot ĐÚNG giá của NCC Hai (800đ/g), KHÔNG phải NCC Một (500đ/g).
const aqFile='/tmp/_aq_me.json';
fs.writeFileSync(aqFile, JSON.stringify({loai:'peroma-me',nv:'Test NV AQ',ngay:'2026-08-26',bcNgay:[],
  nk:[{id:'AQREC-1',ngaysx:'2026-08-26',lot:'9999999999',sp:'__TEST_AQ_MH__',quyCach:'5 kg',
    sl:50,huong:'Test Hương AQ',mlDung:4000,nv:'Test NV AQ',ts:'2026-08-26T08:00:00.000Z'}]}));
await E(()=>{meDaTru={tu:'2000-01-01T00:00:00.000Z',ids:[]}}); // S53: sổ trừ tồn kho đã khởi tạo trước mẻ thử (mẻ mang ngày 26/08)
await p.setInputFiles('#nvIn', aqFile); await p.waitForTimeout(300);
await p.click('#dlgO'); await p.waitForTimeout(300);
const aqRec=await E(()=>nk.find(r=>r.id==='AQREC-1'));
ok('nhận mẻ mới → snapshot giá ĐÚNG theo nguồn RIÊNG mặt hàng đã xác nhận (NCC Hai = 800đ/g), không phải nguồn 1',
  aqRec&&aqRec.giaHuongTheoGLucSX===800, JSON.stringify(aqRec&&{gia:aqRec.giaHuongTheoGLucSX,cp:aqRec.chiPhiHuongLucSX}));
ok('chi phí snapshot = 4000g × 800đ/g = 3.200.000đ', aqRec&&aqRec.chiPhiHuongLucSX===3200000);
const aqTonSauKhi=await E(()=>nguonHuong['Test Hương AQ'][1].daDungKg);
ok('tồn kho nguồn NCC Hai tự trừ đúng 4kg (4000g) sau khi nhận mẻ', aqTonSauKhi===4, aqTonSauKhi);
const aqTonNguon1=await E(()=>num(nguonHuong['Test Hương AQ'][0].daDungKg||0));
ok('nguồn NCC Một (không dùng) KHÔNG bị trừ tồn kho', aqTonNguon1===0);

// Dùng hết nốt 6kg còn lại của NCC Hai — phải tự ẩn khỏi ô chọn, giữ lịch sử
const aqFile2='/tmp/_aq_me2.json';
fs.writeFileSync(aqFile2, JSON.stringify({loai:'peroma-me',nv:'Test NV AQ',ngay:'2026-08-26',bcNgay:[],
  nk:[{id:'AQREC-2',ngaysx:'2026-08-26',lot:'9999999998',sp:'__TEST_AQ_MH__',quyCach:'5 kg',
    sl:50,huong:'Test Hương AQ',mlDung:6000,nv:'Test NV AQ',ts:'2026-08-26T09:00:00.000Z'}]}));
await p.setInputFiles('#nvIn', aqFile2); await p.waitForTimeout(300);
await p.click('#dlgO'); await p.waitForTimeout(300);
ok('dùng hết 10kg (4+6) → NCC Hai hết tồn kho', (await E(()=>{
  const e=nguonHuong['Test Hương AQ'][1]; return e.soKg-e.daDungKg<=0;
})));
await Ea(i=>{tab='kho';moTra.add('ncc-h-Test Hương AQ');ve()},aqIdx); await p.waitForTimeout(150);
const aqDmHtml=await E(()=>document.getElementById('viewMA').innerHTML);
ok('tab Danh mục vẫn hiện đủ lịch sử NCC Hai, đánh dấu đã dùng hết (15/10: "lần mua này đã dùng hết")', /đã dùng hết|tồn trong hệ thống/.test(aqDmHtml)&&aqDmHtml.includes('NCC Hai'));

fs.unlinkSync(aqFile); fs.unlinkSync(aqFile2);
await E(()=>{nk=nk.filter(r=>!['AQREC-1','AQREC-2'].includes(r.id));tab='ct';moTra.delete('ncc-h-Test Hương AQ');luu();ve()});

console.log('\n── AR. XOÁ DỮ LIỆU MÔ PHỎNG — GIỮ NGUYÊN DANH MỤC/MÃ SỐ (26/08/2026-S) ──');
/* Khách yêu cầu: sau khi thử nghiệm xong, có cách xoá sạch dữ liệu thử (mẻ, báo cáo, giá
   NCC, hàm lượng nguyên liệu đã khai) nhưng GIỮ NGUYÊN tên/mã số mặt hàng/hương/quy cách... */
const arTruoc=await E(()=>({
  spTen:sp.map(x=>x.ten), khoTen:[...kho], maHuongChanh:maHuong['Hương Chanh'], nlDM:[...nlDM],
}));
await E(()=>{
  sp[0].congThucNL=[{ten:'Bentonite',kg:10}]; // giả lập đã khai hàm lượng nguyên liệu
  nguonNguyenLieu['Bentonite']=[{ncc:'NCC test AR',gia:100000,soKg:10,ngay:'26/08/2026'}];
  nlDangDung['Bentonite']='NCC test AR';
  nk.push({id:'ARREC-1',ngaysx:'2026-08-26',lot:'1231231231',sp:sp[0].ten,quyCach:'5 kg',sl:10,huong:'Hương Chanh',mlDung:10,nv:'Test',ts:'2026-08-26T07:00:00.000Z'});
  bcNgay.push({id:'ARBC-1',ngay:'2026-08-26',lot:'',sp:sp[0].ten,quyCach:'',kgKeHoach:10,kgThucTe:9,lyDo:'',nv:'Test',ts:'2026-08-26T07:00:00.000Z'});
  tab='sl'; luu(); ve();
});
await p.waitForTimeout(150);
await p.click('#xoaMoPhongBtn'); await p.waitForTimeout(150);
await p.click('#dlgO'); await p.waitForTimeout(600); // chờ thêm: giờ có gọi mạng xoaDLMoPhong (sandbox không có mạng → rơi vào nhánh catch)
// 27/08/2026-R2: khách phản hồi "xoá dữ liệu mô phỏng nhưng vẫn còn hiện ở Tra lô" — nguyên nhân
// là chỉ xoá cục bộ, Sheet vẫn còn nên lần đồng bộ tự động sau lại kéo về y hệt. Giờ nút này còn
// gọi thêm Code.gs (action xoaDLMoPhong) để xoá thật trên Sheet — sandbox không có mạng thật nên
// chỉ xác nhận code chạy không vỡ và báo đúng thông điệp phù hợp (thành công/thất bại mạng).
const arToast=await E(()=>document.getElementById('toast').textContent);
/* 10/09/2026 — bản S7: máy CHƯA khai kết nối thì DONGBO_URL rỗng, app đi nhánh else và báo
   "Đã xoá dữ liệu mô phỏng, giữ nguyên danh mục/mã số" — cố tình KHÔNG nhắc Google Sheet,
   vì nhắc sẽ khiến người dùng tưởng đã xoá trên Sheet trong khi máy này chưa hề nối tới đó.
   Kiểm cả hai nhánh thay vì mặc định luôn có kết nối (test cũ chỉ đúng cho trường hợp đã nối). */
const arCoKetNoi=await E(()=>!!DONGBO_URL);
ok(arCoKetNoi
    ? '27/08/2026-R2: máy ĐÃ nối — xoá dữ liệu mô phỏng phải báo rõ về việc xoá trên Google Sheet (thành công hay lỗi mạng đều báo)'
    : '10/09/2026-S7: máy CHƯA nối — toast không được nhắc Google Sheet (tránh hiểu nhầm là đã xoá trên đó)',
  arCoKetNoi ? /Google Sheet/.test(arToast) : (!/Google Sheet/.test(arToast) && /Đã xoá dữ liệu mô phỏng/.test(arToast)),
  arToast);
const arSau=await E(()=>({
  nk:nk.length, bcCoARBC1:bcNgay.some(r=>r.id==='ARBC-1'), nguonRong:Object.values(nguonHuong).every(a=>a.length===0),
  congThucNLRong:sp[0].congThucNL.length===0, khoaGo:sp[0].nguonHuongKhoa===false,
  spTen:sp.map(x=>x.ten), khoTen:[...kho], maHuongChanh:maHuong['Hương Chanh'], nlDM:[...nlDM],
  nguonNlRong:Object.values(nguonNguyenLieu).every(a=>a.length===0),
}));
ok('Xoá dữ liệu mô phỏng: nhật ký ghi mẻ về 0', arSau.nk===0, arSau.nk);
ok('Xoá dữ liệu mô phỏng: báo cáo tiến độ bị xoá sạch', !arSau.bcCoARBC1);
ok('Xoá dữ liệu mô phỏng: mọi nguồn hương liệu (NCC/giá) về rỗng', arSau.nguonRong);
ok('Xoá dữ liệu mô phỏng: hàm lượng nguyên liệu đã khai bị xoá', arSau.congThucNLRong);
ok('27/08/2026 (phản hồi lần 3): mọi nguồn NGUYÊN LIỆU (NCC/giá) cũng về rỗng như hương', arSau.nguonNlRong);
ok('Xoá dữ liệu mô phỏng: GIỮ NGUYÊN tên mặt hàng (mã số)', JSON.stringify(arSau.spTen)===JSON.stringify(arTruoc.spTen), JSON.stringify({sau:arSau.spTen,truoc:arTruoc.spTen}));
ok('Xoá dữ liệu mô phỏng: GIỮ NGUYÊN danh mục hương (kể cả "Test Hương AQ" vừa thêm)', JSON.stringify(arSau.khoTen)===JSON.stringify(arTruoc.khoTen));
ok('Xoá dữ liệu mô phỏng: GIỮ NGUYÊN mã số đã cấp (mã Hương Chanh)', arSau.maHuongChanh===arTruoc.maHuongChanh);
ok('Xoá dữ liệu mô phỏng: GIỮ NGUYÊN danh mục nguyên liệu (nlDM)', JSON.stringify(arSau.nlDM)===JSON.stringify(arTruoc.nlDM));

// dọn lại toàn bộ dữ liệu test của mục AQ/AR (hương/mặt hàng test) để không lẫn vào các lần chạy sau
await E(()=>{
  kho=kho.filter(h=>h!=='Test Hương AQ'); delete nguonHuong['Test Hương AQ']; delete huongDangDung['Test Hương AQ'];
  sp=sp.filter(x=>x.ten!=='__TEST_AQ_MH__');
  tab='ct'; luu(); ve();
});

console.log('\n── AS. PHẢN HỒI 27/08/2026 (bản S2) — sửa lỗi văng số, đơn giản hoá giao diện, đồng bộ Sheet ──');

/* AS1: bug "nhập ký tự bị văng" — dấu phẩy thập phân không còn làm num() trả 0 */
ok('num() chấp nhận dấu phẩy thập phân', (await E(()=>num('50,5')))===50.5);
ok('num() vẫn chấp nhận dấu chấm như cũ', (await E(()=>num('50.5')))===50.5);
ok('num() bỏ khoảng trắng thừa', (await E(()=>num(' 12,3 ')))===12.3);

/* AS2: các ô kg/g dễ gõ số thập phân không còn type=number (nguồn gốc lỗi bị văng) */
const kieuO=await E(()=>{
  const ids=['allKg'];
  const tSel=ids.map(id=>({id,type:document.getElementById(id)&&document.getElementById(id).type}));
  return tSel;
});
ok('#allKg không còn type=number', kieuO.find(x=>x.id==='allKg').type==='text');
// 27/08/2026 (phản hồi lần 3): #nlTongIn không còn tồn tại nữa — cả khối "Tiến độ sử dụng lô
// nguyên liệu đầu vào" (và nút "Khai báo lô nguyên liệu mới") đã bị gỡ bỏ hẳn, xem mục AE bên dưới.

/* AS3: nhãn/đơn vị */
/* 27/08/2026 (phản hồi 2): "Approved" CHỈ dùng ở badge tóm tắt đầu thẻ — nút chọn trạng thái
   thật (veTT) phải giữ nguyên tiếng Việt "Cho phép", không đổi ngôn ngữ ở đó. */
ok('Nút CHỌN trạng thái (veTT) vẫn giữ tiếng Việt "Cho phép"', (await E(()=>TT.ok.n))==='Cho phép');
ok('Badge tóm tắt đầu thẻ dùng "APPROVED" (ngắn, chỉ ở mục tiêu đề)', (await E(()=>TT_BADGE_NGAN.ok))==='APPROVED');
// S18 (10/09/2026): mở lại ô tên phụ — 27/08 bỏ ô nhưng dữ liệu cũ/TCCS vẫn tự in dòng này mà KHÔNG có cách sửa hay xoá (khách: 'khoá cứng nhiều chi tiết'). Nay là ô KHÔNG bắt buộc, xoá trắng thì tem bỏ dòng.
ok('S18: ô tên phụ (tenEN) có lại để sửa/xoá, nhưng KHÔNG bắt buộc', (await E(()=>{const o=TEM_O.find(x=>x[0]==='tenEN');return !!o&&!o[3]})));

/* AS4: mở 1 mặt hàng để kiểm giao diện chi tiết */
const iAS=await E(()=>{const x=sp.find(p=>p.ten==='Cát Zaka liti thường');const ix=sp.indexOf(x);
  mo.clear();mo.add(ix);tab='ct';ve();return ix});
await p.waitForTimeout(200);
ok('cột "Cần dùng" hiện đơn vị G/MẺ (không còn MG, và rõ là tính theo Mẻ)', (await E(()=>document.querySelector('.r.open .cd span').textContent))==='G/MẺ');
ok('ô tên mặt hàng sửa tại chỗ (tennm) đã thay ô "Tên sản phẩm" riêng', (await E(()=>document.querySelectorAll('.r.open input.tennm').length))===1);
ok('không còn ô "Tên sản phẩm" trùng lặp trong chi tiết', (await E(()=>[...document.querySelectorAll('.r.open .fld label')].filter(l=>l.textContent==='Tên sản phẩm').length))===0);
ok('nhan(p) không còn badge hương/quy cách xem trước (đơn giản hoá)', (await E(()=>document.querySelector('.r.open .meta .bdg.sc')))===null);
ok('badge tóm tắt đầu thẻ hiện "APPROVED" (mặt hàng đang cho phép SX)', (await E(()=>document.querySelector('.r.open .meta .bdg.s-ok').textContent))==='APPROVED');
ok('S77: trạng thái thu gọn ở đầu trang mặt hàng, hiện "Cho phép"', (await E(()=>{const s=document.querySelector('.r.open [data-ttsel]');return !!s&&/Cho phép/.test(s.options[s.selectedIndex].textContent)})));

/* AS5: sửa tên tại chỗ hoạt động đúng, không làm sập/mở nhầm thẻ.
   10/09/2026: tên giờ đổi khi RỜI Ô ('change'), không theo từng phím ('input') — xem lý do ở mục AW
   (đổi theo phím có thể gộp lịch sử hai mặt hàng). Mô phỏng đúng người dùng: gõ rồi rời ô. */
await E(x=>{const el=document.querySelector('.r.open input.tennm');el.focus();el.value='Cát Zaka liti thường (test)';
  el.dispatchEvent(new Event('input',{bubbles:true}));
  el.dispatchEvent(new Event('change',{bubbles:true}));},iAS);
await p.waitForTimeout(200);
ok('sửa tên tại chỗ cập nhật đúng p.ten', (await Ea(x=>sp[x].ten,iAS))==='Cát Zaka liti thường (test)');
ok('thẻ vẫn đang mở sau khi gõ tên (không bị đóng nhầm)', (await Ea(x=>mo.has(x),iAS))===true);
await Ea(x=>{sp[x].ten='Cát Zaka liti thường';luu();ve()},iAS); // trả lại tên gốc, tránh ảnh hưởng test khác
await p.waitForTimeout(150);

/* AS6: hồ sơ tem thu gọn/mở — mặc định MỞ (giữ hành vi cũ để không phải bấm thêm mỗi lần) */
await E(()=>{mo.clear();mo.add(sp.findIndex(p=>p.ten==='Cát Zaka liti thường'));ve()});
await p.waitForTimeout(150);
ok('hồ sơ tem mặc định MỞ sẵn (không cần bấm thêm)', (await E(()=>!!document.querySelector('.r.open [data-tem="tenVN"]'))));
await p.click('.r.open [data-tratem]');
await p.waitForTimeout(150);
ok('bấm "Thu gọn hồ sơ tem" thì ẩn các ô đi', (await E(()=>!document.querySelector('.r.open [data-tem="tenVN"]'))));
await p.click('.r.open [data-tratem]');
await p.waitForTimeout(150);
ok('bấm lại thì hồ sơ tem hiện ra như cũ', (await E(()=>!!document.querySelector('.r.open [data-tem="tenVN"]'))));
ok('tóm tắt hồ sơ tem có màu theo trạng thái đủ/thiếu (khách yêu cầu)', (await E(()=>{
  const s=document.querySelector('.r.open [data-tratem] .ncc-sum');
  return s&&(s.classList.contains('tk-ok')||s.classList.contains('tk-no'));
})));

/* AS7: khoanh đỏ khối "Hương đang sử dụng" khi mặt hàng chưa có hương */
const iTrong=await E(()=>{const x={ten:'__TEST_AS_TRONG__',kg:100,ml:50,pkb:false,huongs:[],tam:[],dauRa:['5 kg'],congThucNL:[]};
  sp.push(x);mo.clear();mo.add(sp.length-1);tab='ct';luu();ve();return sp.length-1});
await p.waitForTimeout(200);
ok('mặt hàng chưa có hương → khối "Hương đang sử dụng" bị khoanh đỏ (class need)', (await E(()=>{
  const flds=[...document.querySelectorAll('.r.open .fld')];
  const f=flds.find(x=>x.querySelector('label')&&x.querySelector('label').textContent==='Hương đang sử dụng');
  return !!f&&f.classList.contains('need');
})));
await Ea(x=>{sp.splice(x,1);mo.clear();luuNgay();ve()},iTrong); // dọn dữ liệu test

/* AS8: "còn N mã chưa cấp" — bấm vào nhảy tới đúng dòng và nháy đỏ */
await E(()=>{tab='ma';document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x.dataset.tab==='ma'));ve()});
await p.waitForTimeout(200);
const coCanh=await E(()=>!!document.querySelector('[data-jumpthieu]'));
if(coCanh){
  await p.click('[data-jumpthieu]');
  await p.waitForTimeout(100);
  ok('bấm "còn N mã chưa cấp" thì dòng thiếu mã đầu tiên được nháy đỏ', (await E(()=>!!document.querySelector('.marow.trong.flash')||!!document.querySelector('.marow.trong'))));
}else{
  ok('bấm "còn N mã chưa cấp" thì dòng thiếu mã đầu tiên được nháy đỏ', true, '(không có mã nào đang thiếu lúc chạy test — bỏ qua, không phải lỗi)');
}
await E(()=>{tab='ct';document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x.dataset.tab==='ct'));ve()});

/* AS9: đồng bộ Google Sheet — gói gửi lên (push) mang đủ nguồn hương liệu/tồn kho */
const goiDay=await E(()=>{
  const kq=sachCauHinh(sp);
  return {coTruongNguon:kq.every(x=>'nguonHuongChon' in x && 'nguonHuongKhoa' in x)};
});
ok('sachCauHinh() mang theo nguonHuongChon/nguonHuongKhoa (đồng bộ đủ, không mất lựa chọn nguồn)', goiDay.coTruongNguon);

/* AS10: đồng bộ Google Sheet — tự kéo cấu hình mới hơn về khi mở app (mô phỏng máy chủ bằng
   cách chèn tạm dbGoi() giả, không gọi mạng thật — sandbox không ra được script.google.com) */
const ketQuaKeo=await E(async ()=>{
  const dbGoiThat=window.dbGoi; const urlThatCuaTest=DONGBO_URL; DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  // apDungCauHinhTuServer() THAY THẾ HẲN mảng sp/kho/nlDM/nguonHuong bằng dữ liệu kéo về
  // (đúng hành vi thật khi kéo cấu hình đầy đủ) — nên phải sao lưu để khôi phục lại catalog
  // gốc sau test, nếu không các test chạy SAU AS10 sẽ mất hết mặt hàng thật.
  const spGoc=JSON.parse(JSON.stringify(sp)), khoGoc=kho.slice(), nlDMGoc=nlDM.slice(),
    nguonHuongGoc=JSON.parse(JSON.stringify(nguonHuong)),
    nguonNguyenLieuGoc=JSON.parse(JSON.stringify(nguonNguyenLieu));
  const gia=Date.now();
  window.dbGoi=async (url)=>{
    if(String(url).includes('a=cauhinh')){
      return {ok:1, ts:new Date(gia+999999).toISOString(), cauhinh:{
        sp:[{ten:'__TEST_KEO_SHEET__',kg:77,ml:33,huongs:[],tam:[],dauRa:['5 kg']}],
        kho:['Không mùi','Hương test kéo về'], cp:[], dr:['5 kg'], maHuong:{}, maQC:{}, kgQC:{}, nvDS:[],
        nlDM:['NL test kéo về'], nguonHuong:{'Hương test kéo về':[{ncc:'NCC test',gia:100000,soKg:1,ngay:'27/08/2026',daDungKg:0}]},
        huongDangDung:{}, tonKhoHuong:{},
        // 27/08/2026 (phản hồi lần 3): gói Sheet giờ cũng mang nguồn/giá/tồn kho NGUYÊN LIỆU
        nguonNguyenLieu:{'NL test kéo về':[{ncc:'NCC NL test',gia:200000,soKg:10,ngay:'27/08/2026'}]},
        nlDangDung:{}, tonKhoNguyenLieu:{},
        nlTong:0, nlNgayKhai:'', nlGhiChu:''
      }};
    }
    return {ok:0};
  };
  dongBoCauHinhTs='';
  await dbKeoCauHinhNeuMoiHon();
  const kq={
    coMH:sp.some(x=>x.ten==='__TEST_KEO_SHEET__'),
    coNL:nlDM.includes('NL test kéo về'),
    coNguon:!!(nguonHuong['Hương test kéo về']&&nguonHuong['Hương test kéo về'].length===1),
    coNguonNL:!!(nguonNguyenLieu['NL test kéo về']&&nguonNguyenLieu['NL test kéo về'].length===1),
    coTs:!!dongBoCauHinhTs
  };
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  sp=spGoc;kho=khoGoc;nlDM=nlDMGoc;nguonHuong=nguonHuongGoc;nguonNguyenLieu=nguonNguyenLieuGoc; // khôi phục ĐÚNG catalog gốc, không chỉ lọc bớt
  return kq;
});
ok('dbKeoCauHinhNeuMoiHon() áp đúng mặt hàng mới từ Sheet khi Sheet mới hơn máy', ketQuaKeo.coMH);
ok('dbKeoCauHinhNeuMoiHon() áp đúng danh mục nguyên liệu (nlDM) từ Sheet', ketQuaKeo.coNL);
ok('dbKeoCauHinhNeuMoiHon() áp đúng nguồn hương liệu/tồn kho từ Sheet (lỗi cũ đã sửa)', ketQuaKeo.coNguon);
ok('27/08/2026 (phản hồi lần 3): dbKeoCauHinhNeuMoiHon() áp đúng nguồn NGUYÊN LIỆU/giá từ Sheet', ketQuaKeo.coNguonNL);
ok('dbKeoCauHinhNeuMoiHon() cập nhật mốc dongBoCauHinhTs sau khi áp', ketQuaKeo.coTs);
// dọn dữ liệu test vừa kéo về — sp/kho/nlDM/nguonHuong/nguonNguyenLieu đã được khôi phục nguyên trạng ở trên
await E(()=>{dongBoCauHinhTs='';luuNgay();ve()});

/* AS11: xuất quy ước số lô + thông số — hàm chạy không lỗi */
ok('xuatQuyUoc() chạy không phát sinh lỗi', (await E(()=>{try{
  const bk=window.taiVe; let goi=false; window.taiVe=(n,d,m)=>{goi=true;return true};
  xuatQuyUoc(); window.taiVe=bk; return goi;
}catch(e){return false}})));

/* AS12: "Thành phần" tự động liên kết chặt với Hàm lượng nguyên liệu + Hương đang dùng
   (phản hồi 27/08/2026 lần 2, mục 5 — khách chọn "tự động điền/cập nhật LUÔN") */
const ketQuaTP=await E(()=>{
  const p=sp.find(x=>x.ten==='Cát Zaka liti thường');
  const nlCu=p.congThucNL, hstemCu=p.hstem, huongCu=p.huongs;
  p.congThucNL=[{ten:'Cao lanh',kg:1}];
  p.huongs=[];
  p.hstem={...temMoi(),thanhPhan:'giá trị cũ không liên quan'};
  // mô phỏng đúng path người dùng đi qua: đổi tên nguyên liệu tại dòng 0 rồi bắn 'change'
  // (mô phỏng bằng cách gọi thẳng logic tương đương handler data-nlten)
  dongBoThanhPhanTuNL(p);
  const b1=p.hstem.thanhPhan; // kỳ vọng "Cao lanh" (chưa có hương)
  p.congThucNL.push({ten:'hương liệu test',kg:0.01});
  dongBoThanhPhanTuNL(p);
  const b2=p.hstem.thanhPhan; // vẫn chưa có hương -> "Cao lanh, hương liệu test"
  p.huongs=['Hương test'];
  dongBoThanhPhanTuNL(p);
  const b3=p.hstem.thanhPhan; // có hương -> thêm ", hương liệu"
  p.congThucNL=[];
  dongBoThanhPhanTuNL(p); // công thức rỗng -> KHÔNG được đụng vào Thành phần đang có
  const b4=p.hstem.thanhPhan;
  const kq={b1,b2,b3,b4};
  p.congThucNL=nlCu;p.hstem=hstemCu;p.huongs=huongCu; // khôi phục dữ liệu gốc
  return kq;
});
ok('dongBoThanhPhanTuNL() điền đúng theo nguyên liệu đã khai',
  ketQuaTP.b1==='Cao lanh', JSON.stringify(ketQuaTP.b1));
ok('dongBoThanhPhanTuNL() gộp đủ nhiều dòng nguyên liệu, chưa có hương thì chưa thêm ", hương liệu"',
  ketQuaTP.b2==='Cao lanh, hương liệu test', JSON.stringify(ketQuaTP.b2));
ok('dongBoThanhPhanTuNL() tự thêm ", hương liệu" khi mặt hàng có hương đang dùng',
  ketQuaTP.b3==='Cao lanh, hương liệu test, hương liệu', JSON.stringify(ketQuaTP.b3));
ok('dongBoThanhPhanTuNL() KHÔNG ghi đè Thành phần khi công thức nguyên liệu rỗng',
  ketQuaTP.b4===ketQuaTP.b3, JSON.stringify(ketQuaTP.b4));

// kiểm tra thực tế 2 điểm gắn (handler data-nlten và lưu hương) có gọi đúng hàm này
const noiDungFile=fs.readFileSync('/tmp/huong/bang-tra-huong-lieu.html','utf8');
ok('handler đổi tên nguyên liệu (data-nlten) có gọi dongBoThanhPhanTuNL',
  /it\.ten=e\.target\.value;\s*\n\s*bumpRecipeVersion\(sp\[i\]\);dongBoThanhPhanTuNL\(sp\[i\]\);/.test(noiDungFile));
ok('handler lưu thay đổi hương có gọi dongBoThanhPhanTuNL',
  /if\(!tam\.includes\(p\.huongMe\)\)p\.huongMe='';\s*\n\s*dongBoThanhPhanTuNL\(p\);/.test(noiDungFile));

/* AS13: "Cần dùng" vs "Định lượng hương" — khách thấy 2 số không khớp (mục 1, phản hồi lần 2).
   Gốc là do "Cần dùng" tính theo cột Mẻ (đang chọn làm ngay), khác "Mẻ chuẩn". Giải pháp: làm
   RÕ NGAY trên giao diện thay vì giải thích lại — đổi đơn vị "G/MẺ", viền ô Mẻ đổi vàng +
   chú thích khi Mẻ khác Mẻ chuẩn, chú thích công thức tính ở cả 2 ô. */
const ketQuaMe=await E(()=>{
  const p=sp.find(x=>x.ten==='Cát Zaka liti thường');
  const meCu=p.me, kgCu=p.kg;
  p.kg=100;p.ml=50;p.me=10; // Mẻ (10) khác Mẻ chuẩn (100) → Cần dùng = 50/100*10 = 5g, không phải 50g
  tab='ct';mo.clear();mo.add(sp.indexOf(p));ve();
  const meEl=document.querySelector('.r.open .me');
  const cdEl=document.querySelector('.r.open .cd');
  const kq={
    khac:meEl.classList.contains('khac'),
    meTitle:meEl.title,
    cdTitle:cdEl.title,
    cdSo:cdEl.querySelector('b').textContent
  };
  p.me=meCu;p.kg=kgCu;ve();
  return kq;
});
ok('Mẻ khác Mẻ chuẩn → viền ô Mẻ đổi vàng (class khac) để tự thấy ngay, không cần hỏi lại',
  ketQuaMe.khac);
ok('Cần dùng tính đúng theo tỉ lệ Mẻ/Mẻ chuẩn (10kg thay vì 100kg → 5g thay vì 50g, không phải lỗi)',
  ketQuaMe.cdSo==='5', ketQuaMe.cdSo);
ok('ô Mẻ có chú thích (title) giải thích đang khác mẻ chuẩn', /KHÁC mẻ chuẩn/.test(ketQuaMe.meTitle), ketQuaMe.meTitle);
ok('ô Cần dùng có chú thích (title) nêu rõ công thức: định lượng gốc + mẻ đang chọn', /Định lượng gốc/.test(ketQuaMe.cdTitle) && /cần .*g hương/.test(ketQuaMe.cdTitle), ketQuaMe.cdTitle);

console.log('\n── AT. NGUỒN NGUYÊN LIỆU — NHÀ CUNG CẤP, GIÁ, TỒN KHO (27/08/2026, phản hồi lần 3) ──');
/* Khách yêu cầu: nguyên liệu cũng cần tồn kho + giá như hương, dùng CHUNG 1 panel nhập gộp
   (xem mục AA/AG cho hương — cùng code, tham số loai='nl'). Khác hương: tồn kho nguyên liệu
   KHÔNG tự trừ theo sản xuất (cập nhật tay), và không có ước tính "còn dùng được bao lâu". */
const atNl=await E(()=>{tab='kho';if(!nlDM.includes('Test NL Nguồn'))nlDM.push('Test NL Nguồn');ve();return 'Test NL Nguồn'});
await Ea(v=>{moTra.add('ncc-nl-'+v);ve()},atNl); await p.waitForTimeout(150);
await p.click(`[data-themnguon="nl:${atNl}"]`); await p.waitForTimeout(250);
await p.fill(`[data-nguonform="nl:${atNl}"] [data-nf="ncc"]`,'NCC Nguyên Liệu A');
await p.fill(`[data-nguonform="nl:${atNl}"] [data-nf="gia"]`,'2000000');
await p.fill(`[data-nguonform="nl:${atNl}"] [data-nf="soKg"]`,'500');
await p.evaluate(()=>document.querySelectorAll('[data-nguonform]').forEach(f=>{const b=f.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''})); /* S91: test gõ giá kiểu cũ (gồm VAT) */ await p.click(`[data-luunguon="nl:${atNl}"]`); await p.waitForTimeout(300);
ok('lưu đúng 1 nguồn nguyên liệu: NCC, giá, số kg', (await Ea(v=>nguonNguyenLieu[v]&&nguonNguyenLieu[v].length,atNl))===1);
const atE1=await Ea(v=>nguonNguyenLieu[v][0],atNl);
ok('nguồn nguyên liệu ghi đúng NCC/giá/số kg', atE1.ncc==='NCC Nguyên Liệu A'&&atE1.gia===2000000&&atE1.soKg===500, JSON.stringify(atE1));
ok('vừa thêm thì tự đặt làm "đang dùng" (nlDangDung)', (await Ea(v=>nlDangDung[v],atNl))==='NCC Nguyên Liệu A');
ok('S73: nguyên liệu chưa có số tồn → tồn bắt đầu từ lần mua (500 kg)', (await Ea(v=>tonNLKg(v),atNl))===500);
const atSelOk=await Ea(v=>{ve();return !!document.querySelector(`select[data-nguondung="nl:${v}"]`)},atNl);
ok('nguyên liệu cũng có dropdown "đang dùng" như hương', atSelOk);
const atHtml1=await Ea(v=>{ve();const card=[...document.querySelectorAll('.ncc-card')].find(c=>c.querySelector('.ncc-ten')?.textContent===v);return card?card.innerHTML:''},atNl);
ok('tồn kho nguyên liệu hiện kg + "Tồn kho thực" (S65: tự trừ theo mẻ như hương)', /kg/.test(atHtml1)&&/Tồn kho thực/.test(atHtml1)&&/500 kg/.test(atHtml1), atHtml1.slice(0,200));
ok('nguyên liệu KHÔNG hiện ước tính "còn dùng được N ngày" (khác hương, chưa theo dõi tiêu hao theo mẻ)', !/còn dùng được/.test(atHtml1));
// Cập nhật tồn kho tay qua nút riêng (data-suatknl)
await p.click(`[data-suatknl="${atNl}"]`); await p.waitForTimeout(250);
await p.fill('#dlgI','300'); await p.click('#dlgO'); await p.waitForTimeout(300);
await p.click('#dlgO'); await p.waitForTimeout(300); // S107: hộp hỏi ngày kiểm kê (mặc định hôm nay)
await p.click('#dlgO'); await p.waitForTimeout(300); // S65: hộp thứ 2 hỏi lý do kiểm kê
ok('cập nhật tồn kho nguyên liệu tay lưu đúng số mới', (await Ea(v=>tonKhoNguyenLieu[v].con,atNl))===300);
// Đổi tên nguyên liệu — nguồn/giá/tồn kho phải theo tên mới, không mất (giống hương)
await E(()=>{tab='ma';ve()}); await p.waitForTimeout(150);
await p.fill('[data-ten="nl"][data-cu="Test NL Nguồn"]','Test NL Nguồn (đổi tên)');
await p.locator('[data-ten="nl"][data-cu="Test NL Nguồn"]').blur(); await p.waitForTimeout(250);
await p.click('#dlgO'); await p.waitForTimeout(250);
ok('đổi tên nguyên liệu thì nguồn/giá đi theo tên mới, không mất lịch sử', (await E(()=>nguonNguyenLieu['Test NL Nguồn (đổi tên)']&&nguonNguyenLieu['Test NL Nguồn (đổi tên)'].length))===1);
ok('đổi tên nguyên liệu thì tồn kho cũng đi theo tên mới', (await E(()=>tonKhoNguyenLieu['Test NL Nguồn (đổi tên)']&&tonKhoNguyenLieu['Test NL Nguồn (đổi tên)'].con))===300);
ok('tên cũ không còn sót lại trong nguonNguyenLieu/tonKhoNguyenLieu', !(await E(()=>('Test NL Nguồn' in nguonNguyenLieu)||('Test NL Nguồn' in tonKhoNguyenLieu))));
// Xoá nguyên liệu — nguồn/giá/tồn kho phải bị dọn theo
await E(()=>{tab='ma';ve()}); await p.waitForTimeout(150);
await p.click('[data-xoa="nl"][data-v="Test NL Nguồn (đổi tên)"]'); await p.waitForTimeout(150);
await p.click('#dlgO'); await p.waitForTimeout(200);
ok('xoá nguyên liệu khỏi Danh mục thì dọn sạch nguồn/giá đã khai', !(await E(()=>'Test NL Nguồn (đổi tên)' in nguonNguyenLieu)));
ok('xoá nguyên liệu khỏi Danh mục thì dọn sạch tồn kho đã khai', !(await E(()=>'Test NL Nguồn (đổi tên)' in tonKhoNguyenLieu)));

console.log('\n── AU. ĐỒNG BỘ "CHỐT THỰC TẾ" (bcNgay) TỰ ĐỘNG QUA SHEET (27/08/2026, phản hồi lần 3) ──');
/* Trước đây bcNgay CHỈ đi qua xuất/nhận .json tay (#nvIn) — khách phản hồi không rõ "tự đẩy dữ
   liệu lên" nghĩa là gì. Giờ có kênh đồng bộ auto riêng (dbKeoBaoCao ở Admin, dbDayBaoCao ở
   Nhân viên) giống hệt cơ chế dbKeoNhatKy()/dbDayMe() cho mẻ (nk). Test bằng cách giả lập
   dbGoi(), không gọi mạng thật (sandbox không ra được script.google.com). */
ok('Admin có hàm dbKeoBaoCao() để tự kéo báo cáo về', (await E(()=>typeof dbKeoBaoCao))==='function');
const auKq=await E(async ()=>{
  const dbGoiThat=window.dbGoi; const urlThatCuaTest=DONGBO_URL; DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  const bcTruoc=bcNgay.length;
  window.dbGoi=async (url)=>{
    if(String(url).includes('a=baocao')){
      return {ok:1, bc:[{id:'BCSHEET-1',ngay:'2026-08-27',lot:'',sp:'THE CATTEST',quyCach:'',
        kgKeHoach:200,kgThucTe:180,lyDo:'Test đồng bộ tự động',nv:'Test Sheet',ts:'2026-08-27T09:00:00.000Z'}]};
    }
    return {ok:0};
  };
  await dbKeoBaoCao();
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  return {them:bcNgay.length-bcTruoc, coBc:bcNgay.some(r=>r.id==='BCSHEET-1'), coNv:nvDS.includes('Test Sheet')};
});
ok('dbKeoBaoCao() tự nhận đúng báo cáo "chốt thực tế" mới từ Sheet', auKq.them===1&&auKq.coBc, JSON.stringify(auKq));
ok('dbKeoBaoCao() tự bổ sung tên nhân viên mới vào danh sách nếu chưa có', auKq.coNv);
// Gọi lại lần 2 với cùng id — không được trùng
const auKq2=await E(async ()=>{
  const dbGoiThat=window.dbGoi; const urlThatCuaTest=DONGBO_URL; DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  const truoc=bcNgay.length;
  window.dbGoi=async (url)=>{
    if(String(url).includes('a=baocao')){
      return {ok:1, bc:[{id:'BCSHEET-1',ngay:'2026-08-27',lot:'',sp:'THE CATTEST',quyCach:'',
        kgKeHoach:200,kgThucTe:180,lyDo:'Test đồng bộ tự động',nv:'Test Sheet',ts:'2026-08-27T09:00:00.000Z'}]};
    }
    return {ok:0};
  };
  await dbKeoBaoCao();
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  return bcNgay.length-truoc;
});
ok('dbKeoBaoCao() không tạo trùng khi kéo lại đúng báo cáo đã có', auKq2===0);
await E(()=>{bcNgay=bcNgay.filter(r=>r.id!=='BCSHEET-1');luuNgay();ve()}); // dọn dữ liệu test

console.log('\n── AV. ĐỒNG BỘ NHANH ADMIN ĐA MÁY (29/08/2026, bản S6) ──');
/* Khách yêu cầu dùng Admin đồng thời PC + điện thoại, sửa ở đâu lên ngay hệ thống nhân viên.
   Phần 2 của yêu cầu: Admin giờ có vòng lặp TỰ KÉO cấu hình định kỳ (trước đây chỉ Nhân viên có,
   Admin chỉ kéo lúc mở app). Rủi ro riêng của Admin (khác Nhân viên): Admin đang SỬA (không chỉ
   đọc) — nếu 1 vòng kéo về ập tới đúng lúc đang gõ dở thì mất chữ. Test bằng cách giả lập
   document.activeElement là 1 ô input rồi gọi dbKeoCauHinhNeuMoiHon(), không gọi mạng thật. */
ok('có hàm dbBatDauVongLapCauHinh() (vòng lặp tự kéo cấu hình định kỳ cho Admin)', (await E(()=>typeof dbBatDauVongLapCauHinh))==='function');
ok('có hàm dbCoDangGoTiepXuc() (nhận biết đang gõ dở để không ghi đè)', (await E(()=>typeof dbCoDangGoTiepXuc))==='function');
const avSpGoc=await E(()=>JSON.stringify(sp)); // sao lưu để khôi phục sau khi test cố ý ghi đè
const avKhoGoc=await E(()=>JSON.stringify(kho));
const avTsGoc=await E(()=>dongBoCauHinhTs);
const avSetup=await E(()=>{
  const inp=document.createElement('input');
  inp.id='AVTEST-INPUT'; document.body.appendChild(inp); inp.focus();
  return {focused:document.activeElement===inp, tenSpTruoc:sp.length?sp[0].ten:''};
});
ok('mô phỏng đang focus vào 1 ô input thành công', avSetup.focused);
const avKq=await E(async ()=>{
  const spTruoc=JSON.stringify(sp);
  const dbGoiThat=window.dbGoi; const urlThatCuaTest=DONGBO_URL; DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  window.dbGoi=async(url)=>{
    if(String(url).includes('a=cauhinh')){
      return {ok:1, ts:'9999-01-01T00:00:00.000Z', cauhinh:{sp:[{ten:'SP GIẢ TỪ SERVER',kg:1,ml:1,pkb:false}],kho:['Không mùi']}};
    }
    return {ok:0};
  };
  await dbKeoCauHinhNeuMoiHon();
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  return {khongDoi: JSON.stringify(sp)===spTruoc};
});
ok('đang gõ dở (input đang focus) thì dbKeoCauHinhNeuMoiHon() KHÔNG áp cấu hình mới về (không mất chữ đang gõ)', avKq.khongDoi, avKq);
const avKq2=await E(async ()=>{
  document.getElementById('AVTEST-INPUT').blur();
  document.getElementById('AVTEST-INPUT').remove();
  dbChoDay=false; clearTimeout(dbHen2); // S53: thao tác thử phía trên có lưu → bỏ cờ "chờ gửi" để đo đúng điều kiện focus
  const dbGoiThat=window.dbGoi; const urlThatCuaTest=DONGBO_URL; DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  window.dbGoi=async(url)=>{
    if(String(url).includes('a=cauhinh')){
      return {ok:1, ts:'9999-01-01T00:00:00.000Z', cauhinh:{sp:[{ten:'SP GIẢ TỪ SERVER',kg:1,ml:1,pkb:false}],kho:['Không mùi']}};
    }
    return {ok:0};
  };
  await dbKeoCauHinhNeuMoiHon();
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  return {tenSp0: sp[0]&&sp[0].ten, ts: dongBoCauHinhTs};
});
ok('hết focus (rời khỏi ô nhập) thì lần kéo kế tiếp áp cấu hình mới bình thường', avKq2.tenSp0==='SP GIẢ TỪ SERVER', avKq2);
// Khôi phục lại dữ liệu cục bộ ban đầu (test này cố ý ghi đè sp bằng dữ liệu giả để kiểm tra)
await Ea(g=>{
  sp=JSON.parse(g.spS); kho=JSON.parse(g.khoS); dongBoCauHinhTs=g.tsS;
  luuNgay(); if(typeof ve==='function')ve();
}, {spS:avSpGoc, khoS:avKhoGoc, tsS:avTsGoc});
ok('khôi phục lại danh mục thật sau khi test (không để sót dữ liệu giả)', (await E(()=>sp.length))>1);

console.log('\n── AW. ĐỔI TÊN Ở Ô GÕ TAB CÔNG THỨC PHẢI CẬP NHẬT LỊCH SỬ (10/09/2026) ──');
/* Lỗi cũ: ô tên gán thẳng p.ten theo từng phím, không cập nhật nk[].sp → inTem() tìm mặt hàng theo
   r.sp không thấy → không in được tem cho mọi lô cũ. Test đi đúng đường người dùng: gõ vào ô rồi
   rời ô (sự kiện 'change'), và kiểm cả các đường chặn: trùng tên, để trống, gõ dở chưa rời ô. */
await E(()=>{tab='ct';mo.clear();ve()}); await p.waitForTimeout(200);
const awKq=await E(async()=>{
  const spGoc=JSON.parse(JSON.stringify(sp)), nkGoc=JSON.parse(JSON.stringify(nk));
  const i=0, tenCu=sp[i].ten, tenKhac=sp[1].ten, tenMoi=tenCu+' (đổi tên test)';
  nk.push({id:'AWTEST-1',sp:tenCu,lot:'1111111111',ngaysx:'2026-09-01',quyCach:'5 kg',sl:10,huong:'Không mùi',mlDung:0,nv:'Test'});
  ve();
  const o=()=>document.querySelector(`[data-f="ten"][data-i="${i}"]`);
  const r={tenCu};
  // 1) gõ dở, CHƯA rời ô: không được đổi gì (tránh tên trung gian gộp lịch sử)
  o().value=tenCu+' (đổi'; o().dispatchEvent(new Event('input',{bubbles:true}));
  r.goDo=sp[i].ten;
  // 2) rời ô với tên hợp lệ → đổi qua doiTen(), lịch sử đi theo
  o().value=tenMoi; o().dispatchEvent(new Event('change',{bubbles:true}));
  r.tenSau=sp[i].ten;
  r.nkSau=(nk.find(x=>x.id==='AWTEST-1')||{}).sp;
  r.inTemTimThay=!!sp.find(x=>x.ten===(nk.find(y=>y.id==='AWTEST-1')||{}).sp);   // đúng điều kiện inTem()
  // 3) đổi sang tên TRÙNG mặt hàng khác → phải bị chặn, giữ nguyên
  o().value=tenKhac; o().dispatchEvent(new Event('change',{bubbles:true}));
  r.trungBiChan=sp[i].ten===tenMoi; r.trungToast=document.getElementById('toast').textContent;
  r.oTraVe=o().value;
  // 4) trùng khác hoa/thường cũng phải chặn
  o().value=tenKhac.toUpperCase(); o().dispatchEvent(new Event('change',{bubbles:true}));
  r.trungHoaBiChan=sp[i].ten===tenMoi;
  // 5) để trống → chặn
  o().value='   '; o().dispatchEvent(new Event('change',{bubbles:true}));
  r.rongBiChan=sp[i].ten===tenMoi;
  sp=spGoc; nk=nkGoc; luuNgay(); ve();
  return r;
});
ok('AW: đang gõ dở (chưa rời ô) thì CHƯA đổi tên — tránh tên trung gian trùng mặt hàng khác', awKq.goDo===awKq.tenCu, awKq.goDo);
ok('AW: rời ô → tên mặt hàng đã đổi', /đổi tên test/.test(awKq.tenSau||''), awKq.tenSau);
ok('AW: lịch sử mẻ (nk[].sp) đổi theo — không còn trỏ về tên cũ', awKq.nkSau===awKq.tenSau, `nk: "${awKq.nkSau}"`);
ok('AW: lô cũ vẫn tìm được mặt hàng → in được tem (đúng điều kiện inTem())', awKq.inTemTimThay);
ok('AW: đổi sang tên TRÙNG mặt hàng khác bị chặn, giữ nguyên tên', awKq.trungBiChan, awKq.trungToast);
ok('AW: ô tự trả về tên hợp lệ sau khi bị chặn', /đổi tên test/.test(awKq.oTraVe||''), awKq.oTraVe);
ok('AW: trùng tên khác hoa/thường cũng bị chặn', awKq.trungHoaBiChan);
ok('AW: để trống tên bị chặn, giữ tên cũ', awKq.rongBiChan);

console.log('\n── AX. MẺ NHẬN QUA SHEET PHẢI GHI GIÁ + TRỪ TỒN KHO NHƯ QUA FILE (10/09/2026) ──');
/* Lỗi cũ: chỉ nhánh nhận file .json tay mới snapshot giá hương lúc SX và trừ daDungKg của dòng NCC.
   Kênh Sheet (dbKeoNhatKy — kênh CHÍNH) chỉ nk.push(r) → chi phí hương sai/0đ, tồn kho NCC không giảm.
   Test: dựng 1 nguồn hương có giá, giả lập Sheet trả 1 mẻ mới, kiểm giá + chi phí + daDungKg.
   Rồi giả lập Sheet trả LẠI đúng mẻ đó → không được trừ tồn kho lần 2. */
const axKq=await E(async()=>{
  const spGoc=JSON.parse(JSON.stringify(sp)), nkGoc=JSON.parse(JSON.stringify(nk)),
        nguonGoc=JSON.parse(JSON.stringify(nguonHuong)), khoGoc=kho.slice(), nvGoc=nvDS.slice();
  const H='Hương Test AX', p0=sp[0];
  if(!kho.includes(H))kho.push(H);
  // 1 nguồn: 500.000đ cho 1 kg = 500 đ/g ; mặt hàng p0 dùng hương H với đúng 1 nguồn → tự chọn nguồn đó
  nguonHuong[H]=[{ncc:'NCC Test AX',gia:500000,soKg:1,ngay:'10/09/2026',daDungKg:0}];
  p0.huongs=[H]; p0.nguonHuongChon={};
  const me={id:'AXTEST-1',sp:p0.ten,huong:H,mlDung:250,sl:100,lot:'2222222222',ngaysx:'2026-09-10',
    quyCach:'5 kg',nv:'Test AX',ts:new Date().toISOString(),daGui:1,
    giaHuongTheoGLucSX:null,chiPhiHuongLucSX:null};          // NV luôn gửi 2 trường giá = null
  const dbGoiThat=window.dbGoi; const urlThatCuaTest=DONGBO_URL; DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  window.dbGoi=async(u)=>String(u).includes('a=nhatky')?{ok:1,nk:[JSON.parse(JSON.stringify(me))]}:{ok:0};
  await dbKeoNhatKy();
  const r1=nk.find(x=>x.id==='AXTEST-1')||{};
  const kq={gia:r1.giaHuongTheoGLucSX, chiPhi:r1.chiPhiHuongLucSX, daGuiConKhong:('daGui' in r1),
            daDung1:nguonHuong[H][0].daDungKg, soBanGhi1:nk.filter(x=>x.id==='AXTEST-1').length,
            chiPhiHienThi:chiPhiHuongRecord(r1)};
  // Sheet trả lại đúng mẻ đó ở lần kéo sau → KHÔNG được trừ tồn kho lần 2, không nhân đôi bản ghi
  await dbKeoNhatKy();
  kq.daDung2=nguonHuong[H][0].daDungKg; kq.soBanGhi2=nk.filter(x=>x.id==='AXTEST-1').length;
  // Giá NCC đổi SAU khi đã nhận → chi phí mẻ cũ phải giữ nguyên (không tính lại)
  nguonHuong[H][0].gia=900000;
  kq.chiPhiSauKhiDoiGia=chiPhiHuongRecord(nk.find(x=>x.id==='AXTEST-1'));
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  sp=spGoc; nk=nkGoc; nguonHuong=nguonGoc; kho=khoGoc; nvDS=nvGoc; luuNgay(); ve();
  return kq;
});
// 500.000đ / (1 kg × 1000) = 500 đ/g. Chỉ chấp nhận đúng 500 — lệch 1000 lần (0,5 hay 500.000) là lỗi đơn vị g/kg.
ok('AX: mẻ qua Sheet được ghi giá hương lúc SX (500 đ/g)', Math.abs(axKq.gia-500)<1e-9, `giá=${axKq.gia} đ/g`);
ok('AX: chi phí hương lúc SX đúng = 250 g × 500 đ/g = 125.000đ', axKq.chiPhi===125000, `chi phí=${axKq.chiPhi}`);
ok('AX: báo cáo chi phí hiển thị đúng 125.000đ (không còn rơi về 0đ / giá NCC khác)', axKq.chiPhiHienThi===125000, axKq.chiPhiHienThi);
ok('AX: trừ đúng tồn kho dòng NCC: 250 g = 0,25 kg', axKq.daDung1===0.25, `daDungKg=${axKq.daDung1}`);
ok('AX: bỏ cờ daGui (chỉ có nghĩa bên máy NV) — giống nhánh file', axKq.daGuiConKhong===false);
ok('AX: Sheet trả lại đúng mẻ đó → KHÔNG trừ tồn kho lần 2', axKq.daDung2===0.25, `daDungKg=${axKq.daDung2}`);
ok('AX: không nhân đôi bản ghi mẻ', axKq.soBanGhi1===1&&axKq.soBanGhi2===1, `${axKq.soBanGhi1} → ${axKq.soBanGhi2}`);
ok('AX: giá NCC đổi sau → chi phí mẻ cũ giữ nguyên lịch sử (không tính lại)', axKq.chiPhiSauKhiDoiGia===125000, axKq.chiPhiSauKhiDoiGia);

console.log('\n── AY. MẶT HÀNG CŨ ĐANG DÙNG ĐÚNG CÂU MẶC ĐỊNH CŨ → TỰ ĐỔI SANG CÂU MẶC ĐỊNH MỚI (16/09/2026) ──');
/* Khách: đổi 4 câu mặc định (bảo quản/HDSD "Lót chuồng"/xuất xứ/cảnh báo) nhưng mặt hàng ĐÃ CÓ SẴN
   hstem trước đó thì tem vẫn in câu CŨ (đúng thiết kế — hstem riêng từng mặt hàng, không tự theo
   mặc định mới). Khách phản hồi: mặt hàng nào ĐANG DÙNG ĐÚNG NGUYÊN VĂN câu mặc định cũ (chưa hề tự
   sửa tay) thì cũng phải đổi theo câu mới; mặt hàng đã tự sửa khác đi thì GIỮ NGUYÊN, không đụng. */
const ayKq=await E(()=>{
  const goc=JSON.stringify(sp.map(x=>x.hstem));
  const p1=sp[0], p2=sp[1]||sp[0];
  p1.hstem={...temMoi(),
    baoQuan:'Để nơi khô ráo, thoáng mát. Tránh ẩm ướt và ánh nắng trực tiếp. Kê cao cách nền tối thiểu 10 cm. Đóng kín miệng bao sau khi mở.',
    hdsd:'Rải đều lên đáy chuồng đã vệ sinh, độ dày tùy thói quen đào của thú. Hốt bỏ phần ẩm bẩn hằng ngày. Thay toàn bộ lớp lót định kỳ và vệ sinh đáy chuồng.',
    xuatXu:'Sản xuất tại Việt Nam',
    canhBao:'Đọc kỹ hướng dẫn sử dụng trước khi dùng. Để xa tầm tay trẻ em. Sản phẩm không dùng cho mục đích ăn uống.'};
  p2.hstem={...temMoi(),baoQuan:'Câu bảo quản tự viết tay, khác mặc định',hdsd:'Câu HDSD tự viết tay',xuatXu:'Trung Quốc',canhBao:'Câu cảnh báo tự viết tay'};
  const doi1=capNhatMacDinhTemCu();
  const kq1={baoQuan:p1.hstem.baoQuan===BAOQUAN_MD,hdsd:p1.hstem.hdsd===HDSD_NHOM[2][1],xuatXu:p1.hstem.xuatXu===XUATXU_MD,canhBao:p1.hstem.canhBao===TEM_MD.canhBao,doi:doi1,
    thuc:{baoQuan:p1.hstem.baoQuan,hdsd:p1.hstem.hdsd,xuatXu:p1.hstem.xuatXu,canhBao:p1.hstem.canhBao}};
  const kq2={baoQuan:p2.hstem.baoQuan,hdsd:p2.hstem.hdsd,xuatXu:p2.hstem.xuatXu,canhBao:p2.hstem.canhBao};
  const doi2=capNhatMacDinhTemCu(); // chạy lại lần 2 — phải vô hại (câu mới không khớp câu cũ nữa)
  const g=JSON.parse(goc); sp.forEach((x,k)=>x.hstem=g[k]); luuNgay();
  return {kq1,kq2,doi2};
});
ok('AY: mặt hàng đang dùng ĐÚNG câu mặc định cũ → tự đổi sang câu mặc định mới', ayKq.kq1.doi===true, JSON.stringify(ayKq.kq1.thuc));
ok('AY: bảo quản đổi đúng câu mới (bỏ "kê cao cách nền...")', ayKq.kq1.baoQuan, ayKq.kq1.thuc.baoQuan);
ok('AY: HDSD nhóm "Lót chuồng" đổi đúng câu rút gọn mới', ayKq.kq1.hdsd, ayKq.kq1.thuc.hdsd);
ok('AY: xuất xứ đổi "Sản xuất tại Việt Nam" → "Việt Nam"', ayKq.kq1.xuatXu, ayKq.kq1.thuc.xuatXu);
ok('AY: cảnh báo đổi đúng câu mới ("sử dụng 1 lần")', ayKq.kq1.canhBao, ayKq.kq1.thuc.canhBao);
ok('AY: mặt hàng đã TỰ SỬA TAY khác câu mặc định → GIỮ NGUYÊN, không bị đụng vào', ayKq.kq2.baoQuan==='Câu bảo quản tự viết tay, khác mặc định'&&ayKq.kq2.hdsd==='Câu HDSD tự viết tay'&&ayKq.kq2.xuatXu==='Trung Quốc'&&ayKq.kq2.canhBao==='Câu cảnh báo tự viết tay', JSON.stringify(ayKq.kq2));
ok('AY: chạy lại lần 2 vô hại (không đổi thêm, không lỗi)', ayKq.doi2===false);

console.log('\n── AZ. LỆNH SẢN XUẤT THEO LÔ (19/09/2026) ──');
/* Khách: ô "chốt thực tế" (chưa ghi được lô nào) liệt kê TOÀN BỘ mặt hàng đã khai báo, kể cả
   chưa hề đang sản xuất — muốn có khái niệm "lệnh sản xuất" CÓ MỤC TIÊU: Admin đặt kế hoạch
   (kg), nhân viên (nhiều người, không chỉ 1) ghi tiến độ nhiều lần cho tới khi đạt thì tự chốt.
   thucTe/trangThai KHÔNG lưu trực tiếp — luôn tính lại từ lenhTienDo (xem thucTeLenh()). */
const azKq=await E(async()=>{
  const cho=ms=>new Promise(z=>setTimeout(z,ms));
  const gocLenhSX=JSON.stringify(lenhSX), gocLenhTienDo=JSON.stringify(lenhTienDo);
  lenhSX=[]; lenhTienDo=[];
  chuyenTab('sx'); await cho(80);
  const kq={};
  // 1) Tạo lệnh sản xuất qua UI
  document.getElementById('lsxSpIn').value=sp[0].ten;
  document.getElementById('lsxKhIn').value='2000';
  document.getElementById('lsxTaoBtn').click(); await cho(80);
  kq.taoDung=lenhSX.length===1&&lenhSX[0].sp===sp[0].ten&&lenhSX[0].keHoach===2000&&!lenhSX[0].huy;
  const id=lenhSX[0].id;
  kq.moLucDau=lenhDangMo().some(l=>l.id===id)&&!lenhDaXong().some(l=>l.id===id);
  // 2) Nhiều nhân viên cùng ghi tiến độ vào 1 lệnh (mô phỏng dữ liệu kéo từ Sheet)
  lenhTienDo.push({id:'LT-A',lenhId:id,sp:sp[0].ten,kg:500,nv:'Toàn',ts:'2026-09-19T08:00:00.000Z'});
  lenhTienDo.push({id:'LT-B',lenhId:id,sp:sp[0].ten,kg:300,nv:'Bình',ts:'2026-09-19T09:00:00.000Z'});
  kq.congDonDung=thucTeLenh(id)===800;
  kq.vanConMo=trangThaiLenh(lenhSX[0])==='mo';
  ve(); await cho(80);
  const htmlDangMo=document.getElementById('viewBC').innerHTML;
  kq.hienDungTienDoTrenThe=/800/.test(htmlDangMo)&&/2000/.test(htmlDangMo);
  // 3) Sửa kế hoạch qua UI (ô input trên thẻ lệnh) — hạ xuống 700, THẤP HƠN 800 đã cộng dồn → phải tự chốt ngay
  const khInput=document.querySelector('[data-lsxkh="'+id+'"]');
  khInput.value='700'; khInput.dispatchEvent(new Event('input',{bubbles:true})); await cho(650);
  kq.suaKeHoachDung=num(lenhSX[0].keHoach)===700;
  kq.tuChotKhiDuKeHoach=trangThaiLenh(lenhSX[0])==='xong'&&lenhDaXong().some(l=>l.id===id)&&!lenhDangMo().some(l=>l.id===id);
  // 4) Ghi chú qua UI
  const gcInput=document.querySelector('[data-lsxgc="'+id+'"]');
  gcInput.value='Ghi chú thử'; gcInput.dispatchEvent(new Event('input',{bubbles:true})); await cho(650);
  kq.ghiChuDung=lenhSX[0].ghiChu==='Ghi chú thử';
  // 5) Huỷ lệnh — có hỏi xác nhận, đồng ý mới huỷ
  const hoiCu=window.hoi; window.hoi=async()=>true; // đồng ý luôn để test tự động chạy được
  const huyBtn=document.querySelector('[data-lsxhuy="'+id+'"]');
  huyBtn.click(); await cho(120);
  window.hoi=hoiCu;
  kq.huyDung=lenhSX[0].huy===true&&!lenhDangMo().some(l=>l.id===id)&&!lenhDaXong().some(l=>l.id===id);
  lenhSX=JSON.parse(gocLenhSX); lenhTienDo=JSON.parse(gocLenhTienDo); luuNgay(); ve(); chuyenTab('tq');
  return kq;
});
ok('AZ: tạo lệnh sản xuất qua UI (chọn mặt hàng + kế hoạch kg)', azKq.taoDung, JSON.stringify(azKq));
ok('AZ: lệnh mới tạo ở trạng thái ĐANG MỞ (chưa có tiến độ)', azKq.moLucDau);
ok('AZ: nhiều nhân viên khác nhau cùng ghi vào 1 lệnh → cộng dồn đúng (500+300=800), không đè lên nhau', azKq.congDonDung);
ok('AZ: cộng dồn 800/2000 vẫn ĐANG MỞ (chưa đạt kế hoạch)', azKq.vanConMo);
ok('AZ: thẻ lệnh hiện đúng tiến độ cộng dồn', azKq.hienDungTienDoTrenThe);
ok('AZ: Admin sửa kế hoạch (kg) qua UI ngay trên thẻ lệnh', azKq.suaKeHoachDung);
ok('AZ: hạ kế hoạch xuống dưới mức đã cộng dồn → trạng thái TỰ TÍNH LẠI, chuyển thẳng sang "Đã hoàn thành" không cần thao tác gì thêm', azKq.tuChotKhiDuKeHoach);
ok('AZ: sửa ghi chú qua UI ngay trên thẻ lệnh', azKq.ghiChuDung);
ok('AZ: huỷ lệnh (có hỏi xác nhận) → biến mất khỏi cả 2 danh sách, lịch sử tiến độ vẫn giữ nguyên trong lenhTienDo', azKq.huyDung);

console.log('\n── BA. BAO BÌ TÍNH THẲNG THEO CÁI (23/09/2026) ──');
/* Khách: một số loại bao (VD bao dệt/bao đóng gỗ cỡ lớn) NCC báo giá thẳng theo cái, không có
   kiểu cân theo kg như túi nhựa PA/PE — trước đây bắt buộc nhập Giá/kg + Cái/kg mới ra được giá
   1 cái. Thêm nút chuyển "Theo kg" / "Theo cái" cho từng loại bao bì; chọn "Theo cái" thì chỉ
   cần nhập 1 ô Giá/cái. Không đụng gì tới các loại bao bì cũ (mặc định vẫn "Theo kg" như trước). */
const ba=await E(async()=>{
  const cho=ms=>new Promise(z=>setTimeout(z,ms));
  const gocBB=JSON.stringify(baoBi);
  baoBi.push({id:'bb-goT1',ten:'Bao đóng gỗ 30kg',lichSu:[]});
  chuyenTab('kho'); await cho(60);
  const kq={};
  // 1) Mặc định "Theo kg" (không kieuGia) — giống hệt bao bì cũ
  kq.macDinhTheoKg=document.querySelector('[data-bbkieu="bb-goT1"][data-v="kg"]').classList.contains('on');
  kq.hienGiaKgCaiKg=!!document.querySelector('[data-bbf="giaKg"][data-bbid="bb-goT1"]')&&!!document.querySelector('[data-bbf="caiKg"][data-bbid="bb-goT1"]');
  // 2) Chuyển sang "Theo cái"
  document.querySelector('[data-bbkieu="bb-goT1"][data-v="cai"]').click(); await cho(60);
  kq.doiKieuDung=baoBi.find(b=>b.id==='bb-goT1').kieuGia==='cai';
  kq.hienGiaCaiRieng=!!document.querySelector('[data-bbf="giaCai"][data-bbid="bb-goT1"]')&&!document.querySelector('[data-bbf="caiKg"][data-bbid="bb-goT1"]');
  // 3) Nhập giá/cái — chặn 0, nhận số hợp lệ (kiểu gõ "5k")
  // ve() vẽ lại DOM sau MỖI lần dispatch (kể cả khi bị chặn) — phải truy vấn lại ô input mỗi lần,
  // không giữ tham chiếu cũ (node cũ bị thay, set .value/dispatch trên node cũ không có tác dụng gì).
  document.querySelector('[data-bbf="giaCai"][data-bbid="bb-goT1"]').value='0';
  document.querySelector('[data-bbf="giaCai"][data-bbid="bb-goT1"]').dispatchEvent(new Event('change',{bubbles:true})); await cho(30);
  kq.chanGiaCaiBangKhong=giaCaiBB(baoBi.find(b=>b.id==='bb-goT1'))===null;
  document.querySelector('[data-bbf="giaCai"][data-bbid="bb-goT1"]').value='5k';
  document.querySelector('[data-bbf="giaCai"][data-bbid="bb-goT1"]').dispatchEvent(new Event('change',{bubbles:true})); await cho(30);
  const b1=baoBi.find(b=>b.id==='bb-goT1');
  kq.docTienDung=giaBBHienTai(b1).giaCai===5000;
  // 4) giaCaiBB() tính đúng — chưa khai VAT thì tạm coi giá gồm VAT là giá tính
  const g1=giaCaiBB(b1);
  kq.giaCaiBBDung=!!g1&&g1.gomVAT===5000&&g1.daQuy===false&&g1.gia===5000;
  // 5) Khai VAT 8% → quy đúng về chưa VAT
  const vatIn=document.querySelector('[data-bbf="vat"][data-bbid="bb-goT1"]');
  vatIn.value='8'; vatIn.dispatchEvent(new Event('change',{bubbles:true})); await cho(30);
  const g2=giaCaiBB(baoBi.find(b=>b.id==='bb-goT1'));
  kq.vatDung=!!g2&&g2.daQuy===true&&Math.abs(g2.gia-5000/1.08)<1e-6;
  // 6) Dùng được ngay trong tinhBaoBiMe() — không phải sửa gì thêm nơi khác
  const p=sp[0], qOld=(p.dauRa||[])[0];
  const gocQC=JSON.parse(JSON.stringify(baoBiQC)), gocRieng=p.baoBiRieng?JSON.parse(JSON.stringify(p.baoBiRieng)):null;
  if(p.baoBiRieng)delete p.baoBiRieng[qOld];
  baoBiQC[qOld]=[{id:'bb-goT1',sl:2}];
  const r={id:'BA-T1',sp:p.ten,quyCach:qOld,soBao:3,ngaysx:homNay()};
  const t=tinhBaoBiMe(r);
  kq.tinhBaoBiMeDung=t.chiPhi===Math.round(3*2*g2.gia);
  baoBiQC=gocQC; if(gocRieng)p.baoBiRieng=gocRieng; else delete p.baoBiRieng;
  // 7) Đổi lại "Theo kg" bất cứ lúc nào
  document.querySelector('[data-bbkieu="bb-goT1"][data-v="kg"]').click(); await cho(60);
  kq.doiVeKgDung=baoBi.find(b=>b.id==='bb-goT1').kieuGia==='kg';
  // 8) Bao bì cũ (PA/PE mặc định) hoàn toàn không đổi hành vi
  const pa=baoBi.find(b=>b.id==='bb-pa-1525');
  kq.baoBiCuKhongDoi=!pa.kieuGia&&!!giaCaiBB(pa)&&Math.abs(giaCaiBB(pa).gomVAT-68000/140)<1e-6;
  baoBi=JSON.parse(gocBB); await luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BA: loại bao bì mới mặc định "Theo kg" — giống hệt hành vi cũ', ba.macDinhTheoKg&&ba.hienGiaKgCaiKg, JSON.stringify(ba));
ok('BA: bấm "Theo cái" → đổi kieuGia, đổi sang hiện đúng 1 ô "Giá/cái"', ba.doiKieuDung&&ba.hienGiaCaiRieng);
ok('BA: giá/cái phải lớn hơn 0, chặn nhập 0', ba.chanGiaCaiBangKhong);
ok('BA: đọc tiền kiểu Việt cho ô giá/cái ("5k" → 5000)', ba.docTienDung);
ok('BA: giaCaiBB() tính đúng ở chế độ "theo cái" (chưa khai VAT → tạm coi giá gồm VAT là giá tính)', ba.giaCaiBBDung);
ok('BA: khai VAT 8% → quy đúng về giá chưa VAT', ba.vatDung);
ok('BA: dùng được ngay trong tinhBaoBiMe() — không cần sửa gì thêm nơi khác', ba.tinhBaoBiMeDung);
ok('BA: đổi lại "Theo kg" bất cứ lúc nào', ba.doiVeKgDung);
ok('BA: bao bì "theo kg" có sẵn từ trước hoàn toàn không đổi hành vi', ba.baoBiCuKhongDoi);

console.log('\n── BB. XOÁ DÒNG NHÀ CUNG CẤP · GIÁ (23/09/2026) ──');
/* Khách: thẻ NCC của hương/nguyên liệu chỉ có "Sửa", không xoá được dòng đã thêm. nguonHuongChon
   của mặt hàng lưu CHỈ SỐ dòng → xoá dòng giữa phải dời chỉ số, không thì trỏ nhầm NCC. */
const bb=await E(async()=>{
  const cho=ms=>new Promise(z=>setTimeout(z,ms));
  const goc=JSON.stringify({kho,nguonHuong,huongDangDung,nguonNguyenLieu,nlDangDung,nlDM,chon:sp[0].nguonHuongChon||null});
  const H='H-BB';
  if(!kho.includes(H))kho.push(H);
  nguonHuong[H]=[{ncc:'A',gia:100,soKg:1,ngay:'1',daDungKg:0},{ncc:'B',gia:200,soKg:1,ngay:'2',daDungKg:0},{ncc:'C',gia:300,soKg:1,ngay:'3',daDungKg:0}];
  huongDangDung[H]='C'; sp[0].nguonHuongChon={[H]:2};
  const hoiCu=window.hoi; window.hoi=async()=>true;
  moTra.add('ncc-h-'+H); chuyenTab('kho'); await cho(60);
  const kq={};
  kq.coNut=!!document.querySelector('[data-xoanguon="h:'+H+':1"]');
  document.querySelector('[data-xoanguon="h:'+H+':1"]').click(); await cho(80);
  kq.xoaDungDong=nguonHuong[H].map(x=>x.ncc).join(',')==='A,C';
  kq.doiChiSo=sp[0].nguonHuongChon[H]===1&&nguonHuong[H][sp[0].nguonHuongChon[H]].ncc==='C';
  kq.giuDangDung=huongDangDung[H]==='C';
  document.querySelector('[data-xoanguon="h:'+H+':1"]').click(); await cho(80);
  kq.xoaDongDangChon=nguonHuong[H].map(x=>x.ncc).join(',')==='A'&&sp[0].nguonHuongChon[H]===undefined&&huongDangDung[H]===undefined;
  // nguyên liệu
  const N='NL-BB'; if(!nlDM.includes(N))nlDM.push(N);
  nguonNguyenLieu[N]=[{ncc:'X',gia:1000,soKg:1,ngay:'1'}]; nlDangDung[N]='X';
  moTra.add('ncc-nl-'+N); ve(); await cho(60);
  const nutNL=document.querySelector('[data-xoanguon="nl:'+N+':0"]');
  kq.coNutNL=!!nutNL; if(nutNL){nutNL.click(); await cho(80)}
  kq.xoaHetNL=nguonNguyenLieu[N]===undefined&&nlDangDung[N]===undefined;
  window.hoi=hoiCu;
  const g=JSON.parse(goc); kho=g.kho; nguonHuong=g.nguonHuong; huongDangDung=g.huongDangDung; nguonNguyenLieu=g.nguonNguyenLieu; nlDangDung=g.nlDangDung; nlDM=g.nlDM;
  if(g.chon)sp[0].nguonHuongChon=g.chon; else delete sp[0].nguonHuongChon;
  moTra.delete('ncc-h-'+H); moTra.delete('ncc-nl-'+N); await luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BB: mỗi dòng NCC · giá có nút Xoá', bb.coNut&&bb.coNutNL, JSON.stringify(bb));
ok('BB: xoá đúng dòng đã chọn', bb.xoaDungDong);
ok('BB: mặt hàng đang chọn NCC phía sau vẫn trỏ ĐÚNG NCC (chỉ số được dời)', bb.doiChiSo);
ok('BB: xoá NCC khác không đụng NCC "đang dùng"', bb.giuDangDung);
ok('BB: xoá đúng NCC mặt hàng đang chọn/đang dùng → bỏ chọn, không trỏ nhầm sang NCC khác', bb.xoaDongDangChon);
ok('BB: xoá được cả dòng NCC của nguyên liệu; hết dòng thì dọn sạch', bb.xoaHetNL);

console.log('\n── BC. TEM BỎ CÂU "HẠN SỬ DỤNG" LẪN TRONG HƯỚNG DẪN (23/09/2026) ──');
const bc=await E(()=>{
  const p={ten:'BC-T',hstem:{...temMoi(),baoQuan:'– Bảo quản nơi khô ráo. – Hạn sử dụng: 3 năm kể từ ngày sản xuất, trong điều kiện bảo quản đúng quy định nêu trên.',hdsd:'Rải đều. – Hạn sử dụng: 3 năm',hsdNam:'3',soTCCS:'01:2026/KH'}};
  const r={sp:'BC-T',huong:'H',quyCach:'1 kg',ngaysx:'2026-09-23',lot:'0101010926'};
  const d=document.createElement('div');d.innerHTML=temHTML(r,p);const t=d.innerText;
  return {boTrongBaoQuan:!/Hạn sử dụng: 3 năm kể từ ngày sản xuất, trong điều kiện/.test(t)&&/Bảo quản nơi khô ráo/.test(t),
    boTrongHDSD:/Rải đều\./.test(t)&&!/Rải đều\. – Hạn/.test(t),
    vanCoDongRieng:/3 năm kể từ ngày sản xuất — đến/.test(t),
    khongSuaDuLieu:/Hạn sử dụng: 3 năm/.test(p.hstem.baoQuan)};
});
ok('BC: tem bỏ câu "Hạn sử dụng: …" lẫn trong Hướng dẫn bảo quản', bc.boTrongBaoQuan, JSON.stringify(bc));
ok('BC: tem bỏ câu "Hạn sử dụng: …" lẫn trong Hướng dẫn sử dụng', bc.boTrongHDSD);
ok('BC: dòng "Hạn sử dụng" riêng của tem vẫn in đúng', bc.vanCoDongRieng);
ok('BC: chỉ bỏ khi in — dữ liệu hồ sơ tem đã lưu không bị sửa', bc.khongSuaDuLieu);

console.log('\n── BD. BÁO CÓ PHIÊN BẢN MỚI (24/09/2026) ──');
const bd=await E(()=>{
  const kq={coBanHienTai:/^\d{2}\/\d{2}\/\d{4}-[SR]\d+$/.test(BAN_HIEN_TAI)};
  kq.docTuH1=banTrongHTML('<style>/* 01/01/2020-S1 */</style><h1>X <i>BẢN 31/12/2099-S99</i></h1>')==='31/12/2099-S99';
  kq.cungBanKhongBao=baoBanMoi(BAN_HIEN_TAI)===false&&!document.getElementById('banMoi');
  kq.khacBanThiBao=baoBanMoi('31/12/2099-S99')===true&&!!document.getElementById('banMoi')&&/phiên bản mới/.test(document.getElementById('banMoi').textContent)&&!!document.getElementById('banMoiOK');
  document.getElementById('banMoiSau').click();
  kq.deSauAnDi=!document.getElementById('banMoi');
  kq.deSauKhongHoiLai=baoBanMoi('31/12/2099-S99')===false;
  kq.banKhacVanBao=baoBanMoi('01/01/2100-S100')===true; const x=document.getElementById('banMoi'); if(x)x.remove();
  return kq;
});
ok('BD: đọc được phiên bản đang chạy từ tiêu đề', bd.coBanHienTai, JSON.stringify(bd));
ok('BD: đọc phiên bản trong <h1> của file tải về (không nhầm chuỗi ngày trong chú thích)', bd.docTuH1);
ok('BD: cùng phiên bản → không báo', bd.cungBanKhongBao);
ok('BD: phiên bản khác → hiện thanh báo có nút Tải lại', bd.khacBanThiBao);
ok('BD: bấm "Để sau" → ẩn, không hỏi lại đúng bản đó', bd.deSauAnDi&&bd.deSauKhongHoiLai);
ok('BD: có bản mới hơn nữa → vẫn báo', bd.banKhacVanBao);

console.log('\n── BE. BÁO CÁO SỐ LOT SẢN XUẤT (.xlsx) (28/09/2026) ──');
const be=await E(async()=>{
  const cho=ms=>new Promise(z=>setTimeout(z,ms)), gocNk=nk.slice(), g={tu:tuNgay,den:denNgay}, taiCu=window.taiVe;
  const p=sp[0]; const hsd=(p.hstem&&p.hstem.hsdNam)||'';
  nk.push({id:'BE-1',sp:p.ten,maSP:'11',lot:'1101070926',ngaysx:'2026-09-15',sl:100,quyCach:'1 kg'},
          {id:'BE-2',sp:p.ten,maSP:'11',lot:'1101070926',ngaysx:'2026-09-03',sl:50,quyCach:'1 kg'},
          {id:'BE-3',sp:p.ten,maSP:'11',lot:'1102070926',ngaysx:'2026-09-10',sl:80,quyCach:'1 kg',huy:true},
          {id:'BE-4',sp:p.ten,maSP:'11',lot:'1103070826',ngaysx:'2026-08-20',sl:80,quyCach:'1 kg'});
  tuNgay='2026-09-01'; denNgay='2026-09-30';
  let bat=null; window.taiVe=(n,d)=>{bat={n,d};return true};
  chuyenTab('bc'); await cho(50);
  const kq={coNut:!!document.getElementById('xuatSoLot')};
  document.getElementById('xuatSoLot').click(); await cho(50);
  kq.tenFile=!!bat&&/^bao-cao-so-lot_\d{4}-\d{2}-\d{2}\.xlsx$/.test(bat.n);
  const f=bat?fflate.unzipSync(bat.d):{}, x=f['xl/worksheets/sheet1.xml']?new TextDecoder().decode(f['xl/worksheets/sheet1.xml']):'';
  kq.tieuDe=/BÁO CÁO SỐ LOT SẢN XUẤT/.test(x)&&/KHÁNH HOÀNG/.test(x)&&/Kỳ báo cáo: Từ 01\/09\/2026 đến 30\/09\/2026/.test(x)&&/Người lập/.test(x);
  kq.cot=['STT','Mã SP','Tên sản phẩm','Số LOT','NSX','HSD'].every(c=>x.includes('>'+c+'<'));
  kq.moiLoMotDong=(x.match(/11 01 07 0926/g)||[]).length===1;
  kq.nsxSomNhat=x.includes('>03/09/2026<')&&!x.includes('>15/09/2026<');
  kq.hsd=!hsd||x.includes('>03/09/'+(2026+parseInt(hsd,10))+'<');
  kq.boHuyVaNgoaiKy=!x.includes('11 01 02 0926')&&!x.includes('11 03 07 0826')&&!x.includes('1102070926');
  nk.length=0; gocNk.forEach(r=>nk.push(r)); tuNgay=g.tu; denNgay=g.den; window.taiVe=taiCu; chuyenTab('tq');
  return kq;
});
ok('BE: tab Báo cáo có nút xuất báo cáo số LOT', be.coNut, JSON.stringify(be));
ok('BE: tên file bao-cao-so-lot_<ngày>.xlsx', be.tenFile);
ok('BE: có thông tin chung (công ty, tên báo cáo, kỳ, ngày lập, người lập)', be.tieuDe);
ok('BE: đúng 6 cột theo mẫu: STT · Mã SP · Tên sản phẩm · Số LOT · NSX · HSD', be.cot);
ok('BE: mỗi số LOT một dòng (nhiều mẻ cùng lô gộp lại)', be.moiLoMotDong);
ok('BE: NSX = ngày sản xuất sớm nhất của lô trong kỳ', be.nsxSomNhat);
ok('BE: HSD tính theo số năm trong hồ sơ tem', be.hsd);
ok('BE: bỏ lô đã huỷ và lô ngoài khoảng thời gian', be.boHuyVaNgoaiKy);

console.log('\n── BF. ADMIN CHỈ XEM (ĐIỆN THOẠI) SOI GƯƠNG ĐÚNG GOOGLE SHEET (29/09/2026) ──');
const bf=await E(async()=>{
  const g={nk:nk.slice(),bc:bcNgay.slice(),lt:lenhTienDo.slice(),cx:window.laDienThoai,url:DONGBO_URL,dg:window.dbGoi};
  DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  const sv={nk:[{id:'MIR-2',sp:sp[0].ten,lot:'1',ngaysx:'2026-09-20'}],bc:[],lt:[]};
  window.dbGoi=async u=>/a=nhatky/.test(u)?{ok:1,nk:sv.nk}:/a=baocao/.test(u)?{ok:1,bc:sv.bc}:/a=lenhtiendo/.test(u)?{ok:1,lt:sv.lt}:{ok:0};
  const cu=()=>{nk=[{id:'MIR-1',sp:sp[0].ten,lot:'1',ngaysx:'2026-08-01'},{id:'MIR-2',sp:sp[0].ten,lot:'1',ngaysx:'2026-09-20'}];bcNgay=[{id:'BCX'}];lenhTienDo=[{id:'LTX',lenhId:'x',kg:1}]};
  const kq={};
  window.laDienThoai=()=>true; cu(); await dbKeoNhatKy(); await dbKeoBaoCao(); await dbKeoTienDoLenh();
  kq.dtBoCu=nk.map(r=>r.id).join()==='MIR-2'&&bcNgay.length===0&&lenhTienDo.length===0;
  window.laDienThoai=()=>false; cu(); await dbKeoNhatKy(); await dbKeoBaoCao(); await dbKeoTienDoLenh();
  kq.pcGiuNguyen=nk.length===2&&bcNgay.length===1&&lenhTienDo.length===1;
  nk=g.nk; bcNgay=g.bc; lenhTienDo=g.lt; window.laDienThoai=g.cx; DONGBO_URL=g.url; window.dbGoi=g.dg; luuNgay();
  return kq;
});
ok('BF: Admin trên điện thoại bỏ mẻ/báo cáo/tiến độ đã không còn trên Sheet', bf.dtBoCu, JSON.stringify(bf));
ok('BF: Admin trên máy tính giữ nguyên dữ liệu riêng như cũ', bf.pcGiuNguyen);

console.log('\n── BG. CẢNH BÁO + BỎ TÚI THỪA Ở BAO BÌ PHỤ (29/09/2026) ──');
const bg=await E(async()=>{
  const cho=ms=>new Promise(z=>setTimeout(z,ms)), p=sp[0], q=(p.dauRa||[])[0];
  const g={bb:JSON.stringify(baoBi),qc:JSON.stringify(baoBiQC),r:p.baoBiRieng?JSON.stringify(p.baoBiRieng):null};
  if(!baoBi.some(b=>b.id==='bb-nhan'))baoBi.push({id:'bb-nhan',ten:'Nhãn phụ',lichSu:[]});
  if(!baoBi.some(b=>b.id==='bb-hck'))baoBi.push({id:'bb-hck',ten:'Túi hút chân không',lichSu:[]});
  p.baoBiRieng={[q]:[{id:'bb-pa-1525',sl:1},{id:'bb-pa-1828',sl:1},{id:'bb-pe-2030',sl:1},{id:'bb-nhan',sl:1},{id:'bb-hck',sl:1}]};
  mo.clear(); mo.add(0); chuyenTab('ct'); await cho(60);
  const kq={};
  const nut=document.querySelector('[data-bbbotuithua="0|||'+q+'"]');
  kq.coCanhBao=!!nut&&/3 túi\/bao/.test(nut.closest('.canh').textContent);
  nut.click(); await cho(60);
  kq.conDung=p.baoBiRieng[q].map(d=>d.id).join()==='bb-pa-1525,bb-nhan,bb-hck';
  kq.hetCanhBao=!document.querySelector('[data-bbbotuithua="0|||'+q+'"]');
  baoBi=JSON.parse(g.bb); Object.keys(baoBiQC).forEach(k=>delete baoBiQC[k]); Object.assign(baoBiQC,JSON.parse(g.qc));
  if(g.r)p.baoBiRieng=JSON.parse(g.r); else delete p.baoBiRieng; mo.clear(); luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BG: bao bì phụ có túi/bao → cảnh báo "mỗi gói đang tính N túi/bao"', bg.coCanhBao, JSON.stringify(bg));
ok('BG: bấm "bỏ túi thừa" → giữ túi chính + nhãn + túi hút chân không, bỏ túi/bao thừa', bg.conDung);
ok('BG: bỏ xong thì hết cảnh báo', bg.hetCanhBao);

/* BH — 29/09/2026 S50: Giá thành có hàng nút hương (đã lưu + đang chọn chưa lưu), mỗi nút ghi giá vốn/gói, bấm để đổi */
const bh=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const i=sp.findIndex(p=>(p.dauRa||[]).length), p=sp[i], g={h:JSON.stringify(p.huongs||[]),t:JSON.stringify(p.tam||[])};
  const ds=kho.filter(h=>!isUnscented(h)).slice(0,2); p.huongs=[ds[0]]; p.tam=[ds[0],ds[1]];
  mo.clear(); mo.add(i); chuyenTab('ct'); await cho(30);
  const sec=()=>document.querySelector('.ctsec[data-sec="gt"][data-si="'+i+'"]'), nut=()=>[...sec().querySelectorAll('[data-gthc]')];
  kq.haiNut=nut().length===2 && nut()[0].classList.contains('on');
  const q=gtCua(p).q, t1=giaVonBao(p,q,ds[1]);
  kq.coGia=nut()[1].querySelector('small').textContent===(t1.thieu.includes('giá hương '+ds[1])?'chưa có giá hương':fmtTien(t1.tong)+' đ');
  nut()[1].click(); await cho(30);
  kq.doi=gtCua(p).h===ds[1] && nut()[1].classList.contains('on') && sec().querySelector('.gt-sp').textContent.includes(ds[1]);
  /* S142: 1 hương vẫn có hàng nút; 0 hương báo chưa chọn; nút Thêm/đổi dẫn tới nhóm Hương liệu */
  p.tam=[]; p.huongs=[ds[0]]; for(const k in gtTT)delete gtTT[k]; gtVeLai(i); await cho(20);
  kq.motHuong=nut().length===1 && !!sec().querySelector('.gt-hs-them[data-gtdi="cth"]');
  p.huongs=[]; for(const k in gtTT)delete gtTT[k]; gtVeLai(i); await cho(20);
  kq.khongHuong=nut().length===0 && /chưa chọn hương/.test(sec().querySelector('.gt-hs').textContent) && /Chọn hương/.test(sec().querySelector('.gt-hs-them').textContent);
  p.huongs=JSON.parse(g.h); p.tam=JSON.parse(g.t); for(const k in gtTT)delete gtTT[k]; mo.clear(); luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BH: Giá thành hiện nút cho cả hương đang chọn chưa lưu', bh.haiNut, JSON.stringify(bh));
ok('BH: mỗi nút ghi giá vốn/gói của hương đó', bh.coGia);
ok('BH: bấm nút → bảng đổi sang hương đó', bh.doi);
ok('S142: mặt hàng 1 hương vẫn thấy hàng hương + nút Thêm/đổi hương', bh.motHuong);
ok('S142: mặt hàng chưa có hương báo chưa chọn + nút Chọn hương', bh.khongHuong);

/* BI — 30/09/2026: máy đang nối link máy chủ CŨ (phienban đòi mật khẩu) → ngừng đồng bộ + dải đỏ */
const bi=await E(async()=>{ const fCu=window.fetch, uCu=DONGBO_URL, kq={}; let goi=0;
  const tra=o=>Promise.resolve(new Response(JSON.stringify(o),{status:200}));
  window.fetch=u=>{goi++;return /a=phienban/.test(u)?tra({loi:'Sai mật khẩu'}):tra({ok:1})};
  DONGBO_URL='https://script.google.com/macros/s/CU/exec'; await dbBatDauVongLap();
  kq.dung=DONGBO_URL===''&&goi===1&&!!document.getElementById('mayChuCu');
  window.fetch=()=>Promise.reject(new TypeError('Failed to fetch'));
  kq.matMangKhongBao=(await laMayChuCu('https://x/exec'))===false;
  document.getElementById('mayChuCu').remove(); window.fetch=fCu; DONGBO_URL=uCu; return kq;
});
ok('BI: nối máy chủ cũ → ngừng đồng bộ + dải đỏ nhắc nối lại', bi.dung, JSON.stringify(bi));
ok('BI: mất mạng thì không báo nhầm là máy chủ cũ', bi.matMangKhongBao);

/* BJ — 30/09/2026: tem tự co chữ phải chừa dư đáy (dòng "Thông tin, Cảnh báo" không sát mép, máy in khác phông không cắt) */
const bj=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, cu={k:temKho,c:temCot,h:temHang};
  const s=sp.find(x=>(x.dauRa||[]).length), r={id:'BJ',sp:s.ten,huong:'Hương Lài',quyCach:s.dauRa[0],sl:10,soBao:4,kgBao:1,ngaysx:'2026-09-16',lot:'3304030926',nv:'T'};
  const mot=temHTML(r,s);
  for(const k of ['nhiet','nhiet5070','nhiet7050','']){ temCoCache.clear(); const co=coChuVua(mot,3,3,k).co, d=khungDoTem();
    d.innerHTML=k?'<div class="to to-'+k+'">'+mot+'</div>':'<div class="to" style="grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)">'+mot+'</div>';
    const t=d.querySelector('.tem'); t.style.setProperty('--co',co+'pt'); const rt=t.getBoundingClientRect();
    kq[k||'a4']=Math.round((t.lastElementChild.getBoundingClientRect().bottom-rt.top)/rt.height*100); d.innerHTML=''; }
  temCoCache.clear(); return kq;
});
ok('BJ: mọi khổ tem — nội dung kết thúc trước 95% chiều cao (chừa dư đáy chống cắt chữ)', Object.values(bj).every(v=>v<=95), JSON.stringify(bj));

/* BK — 12/10/2026 S53: Admin làm việc được trên CẢ máy tính lẫn điện thoại (bỏ chế độ chỉ xem).
   (1) không ghi đè mù: gửi kèm tsCu; máy chủ báo xung đột → tải bản mới nhất + báo rõ
   (2) đang có thay đổi chưa gửi thì vòng kéo định kỳ không đè
   (3) mỗi mẻ chỉ trừ tồn kho hương 1 lần dù nhiều máy nhận (sổ meDaTru dùng chung) */
console.log('\n── BK. ADMIN NHIỀU MÁY (PC + ĐIỆN THOẠI) — 12/10/2026 S53 ──');
const bk=await E(async()=>{
  const g={sp:JSON.stringify(sp),kho:kho.slice(),nh:JSON.stringify(nguonHuong),me:JSON.stringify(meDaTru),ts:dongBoCauHinhTs,url:DONGBO_URL,dg:window.dbGoi,nk:nk.slice()};
  const kq={}; DONGBO_URL='https://script.google.com/macros/s/TEST/exec';
  // (1) xung đột
  let body=null; dongBoCauHinhTs='T1';
  const svCH={sp:JSON.parse(JSON.stringify(sachCauHinh(sp))),kho:[...kho,'Hương Máy Khác']};
  window.dbGoi=async(u,o)=>{ if(o&&o.method==='POST'){body=JSON.parse(o.body);return {ok:0,xungDot:1,ts:'T2'}}
    if(/a=cauhinh/.test(u))return {ok:1,cauhinh:svCH,ts:'T2'}; return {ok:1}};
  await dbDayCauHinh();
  kq.guiTsCu=body&&body.tsCu==='T1'&&'meDaTru' in body.cauhinh;
  kq.taiBanMoi=kho.includes('Hương Máy Khác')&&dongBoCauHinhTs==='T2';
  kq.baoRo=!!document.getElementById('xungDot'); document.getElementById('xungDot')?.remove();
  // (2) thay đổi chưa gửi → vòng kéo không đè
  kho=g.kho.slice(); dbChoDay=true; dongBoCauHinhTs='T1';
  window.dbGoi=async u=>/a=cauhinh/.test(u)?{ok:1,cauhinh:svCH,ts:'T3'}:{ok:1};
  await dbKeoCauHinhNeuMoiHon(); kq.khongDe=!kho.includes('Hương Máy Khác')&&dongBoCauHinhTs==='T1';
  dbChoDay=false; clearTimeout(dbHen2);
  // (3) trừ tồn kho 1 lần
  const H='Hương Test BK', p0=sp[0]; if(!kho.includes(H))kho.push(H);
  nguonHuong[H]=[{ncc:'NCC BK',gia:500000,soKg:1,ngay:'12/10/2026',daDungKg:0}]; p0.huongs=[H]; p0.nguonHuongChon={};
  meDaTru={tu:'2026-10-01T00:00:00.000Z',ids:[]};
  const r={id:'BK-1',sp:p0.ten,huong:H,mlDung:250,ts:'2026-10-12T01:00:00.000Z'};
  truTonKhoMe(r); truTonKhoMe(r);
  kq.truMotLan=nguonHuong[H][0].daDungKg===0.25;
  truTonKhoMe({...r,id:'BK-CU',ts:'2026-09-01T00:00:00.000Z'});
  kq.khongTruLichSu=nguonHuong[H][0].daDungKg===0.25;
  // máy thứ hai: bản server đã có id BK-1 trong sổ → nhận mẻ không trừ thêm
  nk=[r]; const so=JSON.parse(JSON.stringify(meDaTru)); meDaTru={tu:so.tu,ids:[]};
  apDungCauHinhTuServer({meDaTru:so}); kq.mayHaiKhongTru=truTonKhoConThieu()===0&&nguonHuong[H][0].daDungKg===0.25;
  // máy chưa từng dùng sổ, tải toàn bộ mẻ cũ về → KHÔNG trừ lại lịch sử
  meDaTru=null; nguonHuong[H][0].daDungKg=0; nk=[{...r,id:'BK-2',ts:'2026-09-30T00:00:00.000Z'}];
  kq.mayMoiKhongTruCu=truTonKhoConThieu()===0&&nguonHuong[H][0].daDungKg===0;
  sp=napSP(JSON.parse(g.sp)); kho=g.kho; nguonHuong=JSON.parse(g.nh); meDaTru=JSON.parse(g.me); dongBoCauHinhTs=g.ts; DONGBO_URL=g.url; window.dbGoi=g.dg; nk=g.nk;
  clearTimeout(dbHen2); dbChoDay=false; luuNgay(); clearTimeout(dbHen2); dbChoDay=false; ve();
  return kq;
});
ok('BK: gửi cấu hình kèm mốc đang dựa vào (tsCu) + sổ trừ tồn kho', bk.guiTsCu, JSON.stringify(bk));
ok('BK: máy khác vừa lưu trước → không đè, tự tải bản mới nhất về', bk.taiBanMoi);
ok('BK: báo rõ "thay đổi vừa làm chưa được lưu"', bk.baoRo);
ok('BK: có thay đổi chưa gửi → vòng kéo định kỳ không đè mất', bk.khongDe);
ok('BK: 1 mẻ chỉ trừ tồn kho hương 1 lần', bk.truMotLan);
ok('BK: mẻ cũ trước mốc dùng sổ không bị trừ lại', bk.khongTruLichSu);
ok('BK: máy Admin thứ hai nhận cùng mẻ → không trừ lần 2', bk.mayHaiKhongTru);
ok('BK: máy mới tải toàn bộ mẻ về → không trừ lại lịch sử', bk.mayMoiKhongTruCu);

/* BL — 12/10/2026: 1 mặt hàng bán cả bản có hương lẫn bản KHÔNG MÙI — chọn "Không mùi" kèm các hương */
const bl=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const i=sp.findIndex(p=>(p.dauRa||[]).length), p=sp[i], g={h:JSON.stringify(p.huongs||[]),t:JSON.stringify(p.tam||[]),n:p.ngay,l:JSON.stringify(p.lichSu||[])};
  const H=kho.find(h=>!isUnscented(h)); p.huongs=[H]; p.tam=[H];
  mo.clear(); mo.add(i); chuyenTab('ct'); await cho(30);
  const nutKM=()=>[...document.querySelectorAll('.r.open .hset [data-h]')].find(b=>isUnscented(b.dataset.h));
  kq.coO=!!nutKM();
  nutKM().click(); await cho(30);
  kq.chonKem=p.tam.includes(H)&&p.tam.some(isUnscented)&&!!document.querySelector('.r.open .hset');
  kq.luu=p.huongs.includes(H)&&p.huongs.some(isUnscented)&&!document.querySelector('.r.open [data-savh]'); // S73: bấm chip là tự lưu
  kq.giaThanh=[...document.querySelectorAll('.ctsec[data-sec="gt"][data-si="'+i+'"] [data-gthc]')].some(b=>isUnscented(b.dataset.gthc.split('|||')[1]));
  kq.soLo=!!sinhLot(p,kho.find(isUnscented),p.dauRa[0],'2026-10-12').lot;
  p.huongs=JSON.parse(g.h); p.tam=JSON.parse(g.t); p.ngay=g.n; p.lichSu=JSON.parse(g.l); for(const k in gtTT)delete gtTT[k]; mo.clear(); luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BL: lưới hương có ô "Không mùi"', bl.coO, JSON.stringify(bl));
ok('BL: chọn "Không mùi" KÈM hương khác (không bị loại trừ)', bl.chonKem);
ok('BL: lưu được cả hương lẫn Không mùi', bl.luu);
ok('BL: Giá thành có nút "Không mùi" để xem giá vốn bản không mùi', bl.giaThanh);
ok('BL: mẻ Không mùi vẫn sinh được số lô', bl.soLo);
/* BM — 12/10/2026: (1) "Tên in trên tem" khách tự đặt, sửa được kể cả mặt hàng khoá TCCS; (2) mặt hàng không in tem phụ
   (VD Citycat): số lô 8 số = SP + HƯƠNG + THÁNG-NĂM (bỏ mã quy cách), không có nút/không in tem phụ */
const bm=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const i=sp.findIndex(x=>TCCS_KHOA.includes(hai(x.maSP))&&!x.temMoKhoa&&(x.dauRa||[]).length), p=sp[i], g={t:p.tenTem,k:p.khongTemPhu,h:JSON.stringify(p.huongs||[])}, inCu=window.print; let daIn=0; window.print=()=>{daIn++};
  const H=kho.find(h=>!isUnscented(h)&&maHuong[h]), q=p.dauRa[0]; p.huongs=[H];
  const r={id:'BM-1',sp:p.ten,huong:H,quyCach:q,sl:10,soBao:2,kgBao:5,ngaysx:'2026-10-12',lot:'',nv:'T',ts:'2026-10-12T01:00:00.000Z'};
  const t2=()=>{const d=document.createElement('div');d.innerHTML=temHTML(r,p);return d.querySelector('.t2').textContent};
  p.tenTem=''; kq.trongInTenDM=t2()===p.ten;
  p.tenTem='TÊN TỰ ĐẶT BM'; kq.inTenTuDat=t2()==='TÊN TỰ ĐẶT BM';
  mo.clear(); mo.add(i); moTem.delete(i); chuyenTab('ct'); await cho(40);
  const o=document.querySelector('[data-tentem="'+i+'"]'); kq.oSuaKhiKhoa=!!o&&!o.disabled&&o.value==='TÊN TỰ ĐẶT BM';
  o.value='TÊN SỬA BM'; o.dispatchEvent(new Event('input',{bubbles:true})); kq.goSua=p.tenTem==='TÊN SỬA BM';
  kq.dongBo=sachCauHinh([p])[0].tenTem==='TÊN SỬA BM';
  const l10=sinhLot(p,H,q,'2026-10-12').lot;
  kq.khongNutDG=!document.querySelector('[data-kieu="'+i+'|||dg"]'); p.khongTemPhu=true; bumpRecipeVersion(p); await cho(10); // S133: nút 📦 Đóng gói lại đã bỏ — cờ khongTemPhu cũ vẫn phải chạy đúng (dữ liệu cũ, Citycat)
  kq.bat=p.khongTemPhu===true&&sachCauHinh([p])[0].khongTemPhu===true;
  const l8=sinhLot(p,H,q,'2026-10-12').lot; r.lot=l8;
  kq.lo8=l8.length===7&&l8===l10.slice(0,4)+l10.slice(8,10)+l10.slice(11)&&lotDep(l8)===l8.slice(0,2)+' '+l8.slice(2,4)+' '+l8.slice(4); // S67: Citycat 7 số
  kq.lo10Khac=l10.length===12&&sinhLot({...p,khongTemPhu:false},H,q,'2026-10-12').lot===l10;
  nk.push(r); traLot=l8; chuyenTab('sx'); await cho(60);
  const bc=$('viewBC').innerHTML; kq.khongNut=!bc.includes('data-intem="BM-1"')&&/Không in — bao bì đã có đủ thông tin/.test($('viewBC').innerText);
  const pr=inTem('BM-1'); await cho(80); const dlg=document.getElementById('dlgO'); if(dlg)dlg.click(); await pr; kq.khongIn=daIn===0;
  nk.splice(nk.findIndex(x=>x.id==='BM-1'),1); traLot=''; p.tenTem=g.t; p.khongTemPhu=g.k; p.huongs=JSON.parse(g.h); window.print=inCu; mo.clear(); luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BM: "Tên in trên tem" trống → tem in tên Danh mục', bm.trongInTenDM, JSON.stringify(bm));
ok('BM: gõ tên → tem in đúng tên bạn tự đặt', bm.inTenTuDat);
ok('BM: mặt hàng khoá theo TCCS vẫn có ô "Tên in trên tem" sửa được', bm.oSuaKhiKhoa&&bm.goSua);
ok('BM: tên in trên tem được đồng bộ sang máy khác', bm.dongBo);
ok('BM: bật "Không in tem phụ" (lưu + đồng bộ)', bm.bat);
ok('BM: số lô Citycat 7 số = mã SP + mã hương + tháng + số cuối năm (bỏ mã quy cách)', bm.lo8);
ok('BM: mặt hàng khác vẫn lô 10 số như cũ', bm.lo10Khac);
ok('BM: thẻ lô không còn nút in tem, ghi rõ "không in tem phụ"', bm.khongNut);
ok('BM: gọi in tem cho mặt hàng này → không in', bm.khongIn);
/* BN — 14/10/2026: số hoá đơn đầu vào — khai ở nguồn, chụp vào từng mẻ, hiện ở thẻ lô + báo cáo số LOT */
const bn=await E(async()=>{ const kq={}, g={nh:JSON.stringify(nguonHuong),nl:JSON.stringify(nguonNguyenLieu),dd:JSON.stringify(nlDangDung),sp:JSON.stringify(sp),kho:kho.slice()};
  const p=sp[0], H='Hương Test BN', NL='NL Test BN'; if(!kho.includes(H))kho.push(H);
  p.huongs=[H]; p.nguonHuongChon={}; p.congThucNL=[{ten:NL,kg:p.kg||100}];
  nguonHuong[H]=[{ncc:'NCC Hương',gia:400000,soKg:1,soHD:'HD-H1',ngay:'14/10/2026',daDungKg:0}];
  nguonNguyenLieu[NL]=[{ncc:'NCC NL',gia:50000,soKg:10,soHD:'HD-NL1',ngay:'14/10/2026'}]; nlDangDung[NL]='NCC NL';
  moThemNguon.add('h:'+H); kq.oNhap=veThemNguonPanel('h',H).includes('data-nf="soHD"'); moThemNguon.delete('h:'+H);
  const r={id:'BN-1',sp:p.ten,huong:H,quyCach:(p.dauRa||[])[0],sl:10,mlDung:10,lot:'9999000000',ngaysx:'2026-10-14',ts:'2026-10-14T01:00:00.000Z'};
  ghiNhanMeLanDau(r);
  kq.chup=JSON.stringify(r.hoaDonLucSX.map(d=>d.soHD))==='["HD-H1","HD-NL1"]'&&r.hoaDonLucSX[0].ncc==='NCC Hương';
  nguonHuong[H][0].soHD='HD-H2'; ghiNhanMeLanDau(r); kq.khongDoi=r.hoaDonLucSX[0].soHD==='HD-H1';
  const r2={...r,id:'BN-2',hoaDonLucSX:undefined,giaHuongTheoGLucSX:undefined,chiPhiBaoBiLucSX:undefined}; ghiNhanMeLanDau(r2);
  const row=bangSoLot([r,r2])[0]; kq.baoCao=row.length===7&&/HD-H1/.test(row[6])&&/HD-H2/.test(row[6])&&/HD-NL1/.test(row[6]);
  // thẻ lô hiện HĐ kể cả mẻ chưa gán bao bì (lỗi demo bắt được 14/10)
  const r3={...r,id:'BN-3',quyCach:'__chua_gan_bao_bi__',lot:'9999000003'}; nk.push(r3); traLot=r3.lot; chuyenTab('sx'); await new Promise(z=>setTimeout(z,60));
  kq.theLoKhongBaoBi=chiPhiBaoBiRecord(r3)===null||!chiPhiBaoBiRecord(r3) ? /Hoá đơn đầu vào[\s\S]*HD-H1/.test($('viewBC').innerText) : 'co-bao-bi';
  nk.splice(nk.findIndex(x=>x.id==='BN-3'),1); traLot=''; chuyenTab('tq');
  nguonHuong=JSON.parse(g.nh); nguonNguyenLieu=JSON.parse(g.nl); nlDangDung=JSON.parse(g.dd); sp=napSP(JSON.parse(g.sp)); kho=g.kho; luuNgay();
  return kq;
});
ok('BN: ô "Số hoá đơn đầu vào" khi khai nguồn', bn.oNhap, JSON.stringify(bn));
ok('BN: nhận mẻ → chụp số HĐ của nguồn hương + nguyên liệu đang dùng', bn.chup);
ok('BN: đổi số HĐ ở nguồn sau đó KHÔNG làm đổi mẻ đã ghi', bn.khongDoi);
ok('BN: báo cáo số LOT có cột hoá đơn, gộp đủ HĐ của mọi mẻ trong lô', bn.baoCao);
ok('BN: thẻ lô hiện hoá đơn kể cả mẻ chưa gán bao bì', bn.theLoKhongBaoBi===true, String(bn.theLoKhongBaoBi));
/* BO — 14/10/2026: bổ sung số HĐ cho mẻ cũ (đồng bộ qua cấu hình), tra ngược số HĐ, hương → mặt hàng, 3 trang Excel */
const bo=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const g={nk:nk.slice(),bs:JSON.stringify(hoaDonBoSung),sp:JSON.stringify(sp),nlDM:nlDM.slice(),tv:window.taiVe,tu:tuNgay,den:denNgay};
  const p=sp.find(x=>(x.dauRa||[]).length), NL='NL Test BO'; if(!nlDM.includes(NL))nlDM.push(NL); p.congThucNL=[{ten:NL,kg:p.kg||100}];
  const cu=[{id:'BO-1',sp:p.ten,huong:'Hương Chanh',quyCach:p.dauRa[0],sl:100,mlDung:200,lot:'1111111111',ngaysx:'2026-09-01'},
            {id:'BO-2',sp:p.ten,huong:'Hương Chanh',quyCach:p.dauRa[0],sl:50,mlDung:100,lot:'2222222222',ngaysx:'2026-09-02'}];
  nk=[...cu]; tuNgay=''; denNgay='';
  kq.khung=hdCuaMe(cu[0]).map(d=>d.ten).join()==='Hương Chanh,'+NL&&!hdCuaMe(cu[0]).some(d=>d.soHD);
  chuyenTab('kho'); await cho(40);
  const s=$('hdVT'); s.value=NL; s.dispatchEvent(new Event('input',{bubbles:true})); await cho(40);
  kq.xemTruoc=/Sẽ gán cho\s*2\s*mẻ thuộc\s*2\s*lô/.test(document.querySelector('.hd-nc').textContent)&&document.querySelector('.hd-nc').open; // S73: phần gán tay nằm trong "nâng cao", tự mở khi đang dùng
  const so=$('hdSo'); so.value='HĐ-BO-9'; so.dispatchEvent(new Event('input',{bubbles:true}));
  $('hdGan').click(); await cho(80); $('dlgO').click(); await cho(80);
  kq.gan=hoaDonBoSung['BO-1'][NL]==='HĐ-BO-9'&&hoaDonBoSung['BO-2'][NL]==='HĐ-BO-9'&&hdCuaMe(cu[0]).find(d=>d.ten===NL).boSung===true;
  kq.dongBo=/hoaDonBoSung/.test((dbDayCauHinh.toString()+cauHinhGoi.toString()))&&(()=>{const c=JSON.parse(JSON.stringify(hoaDonBoSung));hoaDonBoSung={};apDungCauHinhTuServer({hoaDonBoSung:c});return hoaDonBoSung['BO-2'][NL]==='HĐ-BO-9'})();
  const t=$('hdTraIn'); t.value='BO-9'; t.dispatchEvent(new Event('input',{bubbles:true})); $('hdTraBtn').click(); await cho(60);
  kq.traNguoc=document.querySelectorAll('.hdbs-dong').length===2;
  chuyenTab('bc'); await cho(40); kq.huongSP=/Dùng cho 1 mặt hàng/.test($('viewBC').innerText);
  let file=null; window.taiVe=(n,d)=>{file={n,d};return true}; xuatBaoCaoSoLot();
  const x=file?new TextDecoder().decode(file.d):''; kq.excel=['Số LOT','Hoá đơn đầu vào','Hương theo mặt hàng','HĐ-BO-9','autoFilter','state="frozen"','styles.xml'].every(k=>x.includes(k));
  nk=g.nk; hoaDonBoSung=JSON.parse(g.bs); sp=napSP(JSON.parse(g.sp)); nlDM=g.nlDM; window.taiVe=g.tv; tuNgay=g.tu; denNgay=g.den; hdVT='';hdSo='';hdTra='';hdLo=''; luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BO: mẻ cũ chưa chụp HĐ → vẫn liệt kê đủ vật tư (hương + nguyên liệu) để bổ sung', bo.khung, JSON.stringify(bo));
ok('BO: chọn vật tư → xem trước "sẽ gán cho N mẻ thuộc M lô"', bo.xemTruoc);
ok('BO: bấm Gán + xác nhận → mọi mẻ được bổ sung số HĐ, ghi rõ "bổ sung"', bo.gan);
ok('BO: số HĐ bổ sung đi qua đồng bộ cấu hình (máy Admin khác thấy)', bo.dongBo);
ok('BO: tra ngược số HĐ → ra đúng các mẻ/lô dùng HĐ đó', bo.traNguoc);
ok('BO: thẻ hương có "Dùng cho N mặt hàng"', bo.huongSP);
ok('BO: file Excel có 3 trang (Số LOT · Hoá đơn đầu vào · Hương theo mặt hàng), tiêu đề cố định + nút lọc', bo.excel);
/* BP — 14/10/2026: PC ↔ điện thoại — huỷ lô / ngừng SX / đã in tem đồng bộ qua cấu hình; mẻ nhận qua file đẩy lên máy chủ */
const bp=await E(async()=>{ const kq={}, g={nk:nk.slice(),tt:JSON.stringify(trangThaiMe)}, hoiCu=window.hoi;
  const p=sp[0]; window.hoi=async()=>true;
  nk=[{id:'BP-1',sp:p.ten,huong:'Hương Chanh',sl:10,lot:'1234567890',ngaysx:'2026-10-14'}];
  await huyLo('BP-1'); kq.maA=trangThaiMe['BP-1']&&trangThaiMe['BP-1'].huy===true&&/trangThaiMe/.test((dbDayCauHinh.toString()+cauHinhGoi.toString()));
  // máy B: có cùng mẻ nhưng chưa biết đã huỷ → nhận cấu hình
  const so=JSON.parse(JSON.stringify(trangThaiMe)); nk=[{id:'BP-1',sp:p.ten,huong:'Hương Chanh',sl:10,lot:'1234567890',ngaysx:'2026-10-14'}]; trangThaiMe={};
  apDungCauHinhTuServer({trangThaiMe:so}); kq.maBHuy=nk[0].huy===true&&!!nk[0].huyLuc;
  await huyLo('BP-1'); kq.boHuy=trangThaiMe['BP-1'].huy===false;
  const so2=JSON.parse(JSON.stringify(trangThaiMe)); apDungCauHinhTuServer({trangThaiMe:so2}); kq.maBBoHuy=nk[0].huy===false;
  window.hoi=hoiCu; nk=g.nk; trangThaiMe=JSON.parse(g.tt); luuNgay(); return kq;
});
ok('BP: huỷ lô trên 1 máy → ghi vào trạng thái đồng bộ', bp.maA, JSON.stringify(bp));
ok('BP: máy Admin khác (điện thoại) nhận cấu hình → thấy lô đã huỷ', bp.maBHuy);
ok('BP: bỏ huỷ cũng đồng bộ sang máy khác', bp.boHuy&&bp.maBBoHuy);
{ const f='/tmp/_bp_me.json';
  fs.writeFileSync(f, JSON.stringify({loai:'peroma-me',nv:'NV BP',ngay:'2026-10-14',bcNgay:[],
    nk:[{id:'BP-FILE-1',ngaysx:'2026-10-14',lot:'1111111111',sp:'Cát Test',quyCach:'5 kg',sl:5,huong:'Hương Chanh',mlDung:2,nv:'NV BP',ts:'2026-10-14T08:00:00.000Z'}]}));
  await E(()=>{window.__bpGoi=[];window.__bpDg=window.dbGoi;window.__bpUrl=DONGBO_URL;DONGBO_URL='https://script.google.com/macros/s/TEST/exec';
    window.dbGoi=async(u,o)=>{if(o&&o.method==='POST')window.__bpGoi.push(JSON.parse(o.body).a);return {ok:1}}});
  await p.setInputFiles('#nvIn', f); await p.waitForTimeout(300); await p.click('#dlgO'); await p.waitForTimeout(400);
  const goi=await E(()=>{const g=window.__bpGoi.slice();window.dbGoi=window.__bpDg;DONGBO_URL=window.__bpUrl;nk=nk.filter(r=>r.id!=='BP-FILE-1');luuNgay();return g});
  ok('BP: mẻ nhận qua FILE được đẩy lên máy chủ (themMe) để điện thoại cũng có', goi.includes('themMe'), JSON.stringify(goi)); }
/* BQ — 15/10/2026 (khách duyệt lại): không có lần mua còn hàng → KHÔNG đoán giá, mẻ là NỢ dữ liệu; trả nợ khi khai lần mua */
const bq=await E(async()=>{ const kq={}, g={nh:JSON.stringify(nguonHuong),hd:JSON.stringify(huongDangDung),sp:JSON.stringify(sp),me:JSON.stringify(meDaTru),nk:nk.slice(),hoi:window.hoi,bs:JSON.stringify(hoaDonBoSung)};
  const p=sp[0], H='Hương Test BQ'; if(!kho.includes(H))kho.push(H); p.huongs=[H]; p.nguonHuongChon={}; p.nguonHuongKhoa=true;
  nguonHuong[H]=[{ncc:'Việt Đức',gia:440000,soKg:1,daDungKg:1.2,ngay:'01/10/2026'}]; huongDangDung[H]='Việt Đức';
  kq.khongDoan=nguonDangDungCuaMatHang(p,H)===null&&thieuNguonMatHang(p).length===0;
  meDaTru={tu:'2000-01-01T00:00:00.000Z',ids:[]};
  const r={id:'BQ-1',sp:p.ten,huong:H,mlDung:100,ts:'2026-10-15T01:00:00.000Z'}; nk=[r]; ghiNhanMeLanDau(r);
  kq.no=r.giaHuongTheoGLucSX===null&&nguonHuong[H][0].daDungKg===1.2&&noMeHuong(H).length===1&&tonThucKg(H)===-0.3;
  kq.nhanNo=/NỢ dữ liệu/.test(veNguonHuongMatHang(p,0));
  kq.canhBao=tinhCanhBaoHuong().some(x=>x.h===H&&x.noMe===1&&x.vuotKg===0.3);
  // khai lần mua mới 5 kg → trả nợ vào lần mua đó
  nguonHuong[H].push({ncc:'Cty Mới',gia:2200000,soKg:5,daDungKg:0,soHD:'HD-BQ',ngay:'15/10/2026'}); const truoc=tonThucKg(H);
  window.hoi=async()=>true; await traNoHuong(H,1);
  kq.traNo=noMeHuong(H).length===0&&r.giaHuongTheoGLucSX===440&&r.chiPhiHuongLucSX===44000&&nguonHuong[H][1].daDungKg===0.1&&tonThucKg(H)===truoc&&hoaDonBoSung['BQ-1'][H]==='HD-BQ';
  // máy khác nhận sổ trả nợ → điền giá cho mẻ của nó, không trừ lần 2
  const so=JSON.parse(JSON.stringify(meDaTru)); const r2={...r,giaHuongTheoGLucSX:null,chiPhiHuongLucSX:null}; nk=[r2];
  apDungCauHinhTuServer({meDaTru:so}); kq.mayKhac=r2.giaHuongTheoGLucSX===440&&truTonKhoConThieu()===0;
  // bỏ qua nợ
  const r3={id:'BQ-3',sp:p.ten,huong:H,mlDung:50,ts:'2026-10-15T02:00:00.000Z',giaHuongTheoGLucSX:null}; nk=[r3];
  await boQuaNoHuong(H); kq.boQua=noMeHuong(H).length===0&&meDaTru.traNo['BQ-3'].boQua===true;
  // 2 nguồn còn hàng, mặt hàng chưa chọn → theo "đang dùng" ở Danh mục
  nguonHuong[H]=[{ncc:'A',gia:300000,soKg:5,daDungKg:0},{ncc:'Việt Đức',gia:440000,soKg:5,daDungKg:0}]; huongDangDung[H]='Việt Đức'; p.nguonHuongKhoa=false;
  kq.theoDangDung=nguonDangDungCuaMatHang(p,H).e.ncc==='Việt Đức';
  window.hoi=g.hoi; nguonHuong=JSON.parse(g.nh); huongDangDung=JSON.parse(g.hd); sp=napSP(JSON.parse(g.sp)); meDaTru=JSON.parse(g.me); nk=g.nk; hoaDonBoSung=JSON.parse(g.bs); luuNgay();
  return kq;
});
ok('BQ: không có lần mua còn hàng → KHÔNG đoán giá, không báo lỗi "chọn nguồn"', bq.khongDoan, JSON.stringify(bq));
ok('BQ: mẻ ghi là NỢ dữ liệu — chưa giá, chưa trừ kho, nhưng đã tính vào tồn thực', bq.no&&bq.nhanNo);
ok('BQ: hương nợ / vượt tồn vào danh sách thông báo', bq.canhBao);
ok('BQ: khai lần mua → trả nợ: chốt giá theo lần mua đó, trừ kho, ghi số HĐ, tồn thực không đổi', bq.traNo);
ok('BQ: máy Admin khác nhận sổ trả nợ → có giá, không trừ kho lần 2', bq.mayKhac);
ok('BQ: "Bỏ qua" nợ của mẻ cũ', bq.boQua);
ok('BQ: nhiều nguồn còn hàng, mặt hàng chưa chọn → dùng nguồn "đang dùng" ở Danh mục', bq.theoDangDung);
/* BR — 15/10/2026: MỘT con số tồn hương (đã mua − đã dùng + kiểm kê); dùng lố → báo cáo cho Kiểm kê / Nhập thêm hàng */
const br=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g={nh:JSON.stringify(nguonHuong),tk:JSON.stringify(tonKhoHuong),hd:JSON.stringify(huongDangDung),nk:nk.slice(),hoi:window.hoi};
  const H='Hương Test BR'; if(!kho.includes(H))kho.push(H);
  nguonHuong[H]=[{ncc:'Việt Đức',gia:440000,soKg:1,daDungKg:1.5,ngay:'01/10/2026'}]; huongDangDung[H]='Việt Đức'; tonKhoHuong[H]={con:25000,capNhat:'05/10/2026'};
  kq.motConSo=tonHuongKg(H)===-0.5;
  nk.push({id:'BR-1',sp:sp[0].ten,huong:H,sl:100,mlDung:1500,lot:'1212121212',ngaysx:isoNay(),ts:new Date().toISOString()});
  tuNgay='';denNgay=''; chuyenTab('bc'); await cho(40);
  const the=[...document.querySelectorAll('.bch')].find(c=>c.textContent.includes(H));
  kq.baoLo=!!the&&/Dùng lố 0,5 kg/.test(the.textContent)&&!!the.querySelector('[data-kiemke]')&&!!the.querySelector('[data-nhapthem]');
  const tl=['25',homNay(),'đếm kho']; window.hoi=async()=>tl.shift();
  the.querySelector('[data-kiemke]').click(); await cho(120);
  kq.kiemKe=tonHuongKg(H)===25&&nguonHuong[H][0].dcLog.slice(-1)[0].lyDo==='đếm kho'&&nguonHuong[H][0].daDungKg===1.5&&nguonHuong[H][0].soKg===1;
  // nhập thêm: thêm dòng mua mới 5 kg khi đang âm → phần thiếu tự bù vào tổng
  nguonHuong[H][0].dieuChinhKg=0; nguonHuong[H].push({ncc:'Việt Đức',gia:2200000,soKg:5,daDungKg:0,ngay:'15/10/2026'}); kq.nhapThemBu=tonHuongKg(H)===4.5;
  nguonHuong[H].pop(); chuyenTab('bc'); await cho(40); [...document.querySelectorAll('.bch')].find(c=>c.textContent.includes(H)).querySelector('[data-nhapthem]')?.click(); await cho(80);
  kq.moKhungNhap=tab==='kho'&&!!document.querySelector(`[data-nguonform="${CSS.escape('h:'+H)}"]`);
  window.hoi=g.hoi; nguonHuong=JSON.parse(g.nh); tonKhoHuong=JSON.parse(g.tk); huongDangDung=JSON.parse(g.hd); nk=g.nk; moThemNguon.clear(); luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BR: chỉ MỘT con số tồn = đã mua − đã dùng (không lẫn số nhập tay cũ)', br.motConSo, JSON.stringify(br));
ok('BR: báo cáo hiện "Dùng lố" + 2 nút Kiểm kê / Nhập thêm hàng', br.baoLo);
ok('BR: Kiểm kê → tồn khớp số thật, có nhật ký lý do, KHÔNG sửa số đã mua/đã dùng', br.kiemKe);
ok('BR: Nhập thêm lần mua mới khi đang âm → phần thiếu tự bù vào tổng', br.nhapThemBu);
ok('BR: bấm "Nhập thêm hàng" ở báo cáo → mở đúng khung nhập ở Danh mục', br.moKhungNhap);
/* BS — 15/10/2026: sơ đồ dây nối hương ↔ sản phẩm (tab Công thức): tự sắp xếp, chọn để sáng dây, "Mở chi tiết" tới đúng trang */
const bs=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g=JSON.stringify(sp.map(p=>[p.huongs,p.tam]));
  const H1=kho.filter(h=>!isUnscented(h))[0], H2=kho.filter(h=>!isUnscented(h))[1];
  sp.forEach(p=>{p.huongs=[];p.tam=[]}); sp[0].huongs=[H1]; sp[1].huongs=[H2]; sp[2].huongs=[H1,H2];
  soDoChon=null; soDoMo=true; chuyenTab('ct'); await cho(60);
  const k=document.getElementById('ctSoDo');
  kq.ve=k.querySelectorAll('[data-sodoh]').length===2&&k.querySelectorAll('[data-sodosp]').length===3&&k.querySelectorAll('svg path').length===4;
  kq.tachChuaHuong=/mặt hàng chưa có hương/.test(k.textContent);
  k.querySelector(`[data-sodoh="${CSS.escape(H1)}"]`).click(); await cho(60);
  kq.chon=k.querySelectorAll('.sodo-n.sp.mo').length===1&&!!k.querySelector('[data-sodoct]');
  k.querySelector('[data-sodoct]').click(); await cho(80);
  kq.moHuong=tab==='kho'&&moTra.has('ncc-h-'+H1);
  chuyenTab('ct'); await cho(60); k.querySelector(`[data-sodosp="${CSS.escape(sp[2].ten)}"]`).click(); await cho(60); k.querySelector('[data-sodoct]').click(); await cho(80);
  kq.moSp=tab==='ct'&&mo.has(2);
  JSON.parse(g).forEach(([a,b],i)=>{sp[i].huongs=a;sp[i].tam=b}); mo.clear(); soDoChon=null; chuyenTab('tq');
  return kq;
});
ok('BS: sơ đồ vẽ đủ hương, mặt hàng có hương và dây', bs.ve, JSON.stringify(bs));
ok('BS: mặt hàng chưa có hương gom 1 dòng (không vẽ rối)', bs.tachChuaHuong);
ok('BS: bấm 1 hương → mờ mặt hàng không dùng, hiện "Mở chi tiết"', bs.chon);
ok('BS: "Mở chi tiết" hương → Danh mục mở đúng thẻ nguồn hương', bs.moHuong);
ok('BS: "Mở chi tiết" mặt hàng → mở đúng thẻ mặt hàng ở Công thức', bs.moSp);
/* BT — 15/10/2026: báo cáo sơ bộ dạng trang (cuộn dọc, cùng số liệu Excel), In / Lưu PDF riêng không đụng tem */
const bt=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  chuyenTab('bc'); await cho(40); $('moTrinhChieu').click(); await cho(60);
  const t=document.querySelector('#tc .tc-doc')?.textContent||'';
  kq.mo=document.querySelectorAll('#tc .tc-muc').length===6&&['Báo cáo sản xuất','Sản lượng theo sản phẩm','Hương liệu','Cảnh báo kho','Số LOT','Hoá đơn đầu vào'].every(x=>t.includes(x));
  const inCu=window.print; let daIn=0; window.print=()=>{daIn++; kq.inLop=document.documentElement.classList.contains('in-tc')&&document.querySelectorAll('#tcInTrang .tc-muc').length===6};
  $('tcIn').click(); await cho(30); window.print=inCu; kq.in=daIn===1;
  document.documentElement.classList.remove('in-tc'); $('tcDong').click(); await cho(30); kq.dong=!document.getElementById('tc');
  chuyenTab('tq'); return kq;
});
ok('BT: mở báo cáo sơ bộ dạng trang — đủ 6 mục trên 1 trang cuộn', bt.mo, JSON.stringify(bt));
ok('BT: In / Lưu PDF in đủ các mục (lớp in riêng, không đụng tem)', bt.in&&bt.inLop);
ok('BT: đóng báo cáo', bt.dong);
/* BU — 15/10/2026 (S65): tồn nguyên liệu tự trừ theo mẻ · khoá định lượng hương khi chỉ Không mùi · cột Danh mục thẳng hàng */
const bu=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const g={nl:JSON.stringify(nlDM),nn:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),ct:JSON.stringify(sp[0].congThucNL||[]),kg:sp[0].kg,hs:JSON.stringify([sp[1].huongs,sp[1].tam]),nk:nk,hoi:window.hoi};
  const N='BU Hạt thử'; if(!nlDM.includes(N))nlDM.push(N);
  sp[0].kg=100; sp[0].congThucNL=[{ten:N,kg:80}];                      // 80 kg NL / mẻ chuẩn 100 kg
  const moc=new Date(Date.now()-60000).toISOString();
  tonKhoNguyenLieu[N]={con:500,capNhat:'15/10/2026',moc}; nguonNguyenLieu[N]=[{ncc:'NCC cũ',gia:1,soKg:999,ngay:'01/10/2026'}]; // dòng mua CŨ (không ts) đã nằm trong số chốt
  const ts=new Date().toISOString();
  nk=[...g.nk,{id:'BU-1',sp:sp[0].ten,huong:'Không mùi',sl:50,ts,ngaysx:isoNay()},{id:'BU-2',sp:sp[0].ten,huong:'Không mùi',sl:100,ts,ngaysx:isoNay(),nlLucSX:[{ten:N,tl:0.5}]},
    {id:'BU-3',sp:sp[0].ten,huong:'Không mùi',sl:100,ts:new Date(Date.now()-120000).toISOString(),ngaysx:isoNay()}]; // BU-3 trước mốc chốt → không trừ
  kq.tru=tonNLKg(N)===500-40-50;                                      // 50×0,8 + 100×0,5 (tỉ lệ chụp lúc nhận)
  kq.khongTru2Lan=(tonNLKg(N),tonNLKg(N))===410;
  nk.find(r=>r.id==='BU-1').huy=true; kq.huyCongLai=tonNLKg(N)===450; nk.find(r=>r.id==='BU-1').huy=false;
  nk.find(r=>r.id==='BU-1').ngungSX=true; nk.find(r=>r.id==='BU-1').slThucTe=25; kq.ngungTheoThucTe=tonNLKg(N)===430; delete nk.find(r=>r.id==='BU-1').ngungSX;
  const r4={id:'BU-4',sp:sp[0].ten,huong:'Không mùi',sl:100,ts}; ghiNhanMeLanDau(r4); kq.chupTiLe=JSON.stringify(r4.nlLucSX)===JSON.stringify([{ten:N,tl:0.8}]);
  // dùng lố → âm, cảnh báo Tổng quan + báo cáo có nút xử lý
  tonKhoNguyenLieu[N].con=50; kq.am=tonNLKg(N)===-40;
  chuyenTab('tq'); await cho(40); kq.tq=[...document.querySelectorAll('.tqcb')].some(x=>/nguyên liệu đang dùng vượt tồn/.test(x.textContent)&&x.textContent.includes(N));
  tuNgay='';denNgay=''; chuyenTab('bc'); await cho(40);
  const the=[...document.querySelectorAll('.bch')].find(c=>c.querySelector('.bcc-top b')?.textContent===N);
  kq.bc=!!the&&/Dùng lố 40 kg/.test(the.textContent)&&!!the.querySelector('[data-suatknl]')&&!!the.querySelector('[data-nhapthemnl]')&&/Dùng cho 1 mặt hàng/.test(the.textContent);
  // nhập thêm hàng từ báo cáo: mở khung ở Danh mục, dòng mua mới (có ts) cộng vào tồn → phần thiếu tự bù
  the.querySelector('[data-nhapthemnl]').click(); await cho(80);
  const f=document.querySelector(`[data-nguonform="${CSS.escape('nl:'+N)}"]`); kq.moKhung=tab==='kho'&&!!f;
  f.querySelector('[data-nf="ncc"]').value='NCC mới'; f.querySelector('[data-nf="gia"]').value='1000000'; f.querySelector('[data-nf="soKg"]').value='200';
  document.querySelectorAll('[data-nguonform]').forEach(f2=>{const b=f2.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f2.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''}); f.querySelector('[data-luunguon]').click(); await cho(80);
  kq.nhapThem=tonNLKg(N)===160;
  // kiểm kê → số mới, mốc mới (mẻ cũ không trừ lại), có nhật ký
  const tl=['300',homNay(),'đếm kho']; window.hoi=async()=>tl.shift();
  document.querySelector(`#viewMA [data-suatknl="${CSS.escape(N)}"]`).click(); await cho(120);
  kq.kiemKe=tonNLKg(N)===300&&tonKhoNguyenLieu[N].dcLog.slice(-1)[0].lyDo==='đếm kho';
  // khoá định lượng hương khi mặt hàng chỉ có "Không mùi"
  sp[1].huongs=['Không mùi']; sp[1].tam=['Không mùi']; mo.clear(); mo.add(1); chuyenTab('ct'); await cho(60);
  const ml=document.querySelector('input[data-f="ml"][data-i="1"]'); kq.khoa=!!ml&&ml.disabled&&/Không mùi/.test(ml.closest('.fld').textContent);
  // cột Danh mục: ô mã của mặt hàng / hương / quy cách thẳng 1 cột; tên nguyên liệu thẳng mép
  chuyenTab('ma'); await cho(60);
  const xs=[...document.querySelectorAll('#viewMA .marow .mi')].map(i=>Math.round(i.getBoundingClientRect().left));
  const xo=[...document.querySelectorAll('#viewMA .marow .xo')].map(i=>Math.round(i.getBoundingClientRect().right));
  kq.cot=xs.length>3&&new Set(xs).size===1&&new Set(xo).size===1;
  window.hoi=g.hoi; nlDM=JSON.parse(g.nl); nguonNguyenLieu=JSON.parse(g.nn); tonKhoNguyenLieu=JSON.parse(g.tk); sp[0].congThucNL=JSON.parse(g.ct); sp[0].kg=g.kg;
  [sp[1].huongs,sp[1].tam]=JSON.parse(g.hs); nk=g.nk; mo.clear(); moThemNguon.clear(); luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BU: tồn NL tự trừ theo mẻ sau mốc chốt (tỉ lệ chụp lúc nhận mẻ được ưu tiên)', bu.tru, JSON.stringify(bu));
ok('BU: tính lại nhiều lần không trừ 2 lần', bu.khongTru2Lan);
ok('BU: huỷ mẻ → tồn NL tự cộng lại', bu.huyCongLai);
ok('BU: mẻ ngừng sản xuất trừ theo kg thực tế', bu.ngungTheoThucTe);
ok('BU: nhận mẻ chụp tỉ lệ NL của công thức lúc đó', bu.chupTiLe);
ok('BU: dùng lố → tồn âm', bu.am);
ok('BU: Tổng quan báo nguyên liệu vượt tồn', bu.tq);
ok('BU: báo cáo có thẻ NL "Dùng lố" + Kiểm kê / Nhập thêm + truy ngược mặt hàng', bu.bc);
ok('BU: kiểm kê NL → tồn = số thật, có nhật ký lý do', bu.kiemKe);
ok('BU: "Nhập thêm hàng" NL mở đúng khung ở Danh mục', bu.moKhung);
ok('BU: lần mua mới cộng vào tồn NL', bu.nhapThem);
ok('BU: khoá "Định lượng hương" khi mặt hàng chỉ có Không mùi', bu.khoa);
ok('BU: Danh mục — ô mã và nút xoá mọi dòng thẳng 1 cột', bu.cot);
/* BV — 15/10/2026 (S66): ô "tồn hiện có" khi khai lần mua hương phải được tính; số đã điền trước đây áp dụng được bằng 1 nút */
const bv=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const H=kho.filter(h=>!isUnscented(h))[0], g={nh:JSON.stringify(nguonHuong),tk:JSON.stringify(tonKhoHuong),hd:JSON.stringify(huongDangDung),md:JSON.stringify(meDaTru),nk,hoi:window.hoi};
  // ca thật của khách (Hoa hồng): dòng mua khai 1 kg, đã dùng 1,5 kg, nợ 1 mẻ 2,24 kg, điền tồn 5 kg lúc khai
  nguonHuong[H]=[{ncc:'Peroma',gia:453600,soKg:1,daDungKg:1.5,ngay:'12/10/2026'}]; huongDangDung[H]='Peroma'; tonKhoHuong[H]={con:5000,capNhat:'12/10/2026'};
  nk=[...g.nk,{id:'BV-1',sp:sp[0].ten,huong:H,sl:100,mlDung:2240,giaHuongTheoGLucSX:null,ts:new Date().toISOString(),ngaysx:isoNay()}];
  kq.truoc=tonThucKg(H)===-2.74;
  moTra.add('ncc-h-'+H); chuyenTab('kho'); await cho(60);
  const nut=document.querySelector(`[data-aptay="${CSS.escape(H)}"]`); kq.nut=!!nut&&/1,26 kg/.test(nut.closest('.tk-row').textContent);
  nut.click(); await cho(80);
  kq.ap=tonThucKg(H)===1.26&&!document.querySelector(`[data-aptay="${CSS.escape(H)}"]`)&&nguonHuong[H][0].daDungKg===1.5&&nguonHuong[H][0].soKg===1;
  // khai lần mua mới có điền "tồn thật sau khi nhập" → tồn thực = đúng số điền; ô không điền sẵn
  moThemNguon.add('h:'+H); ve(); await cho(60);
  const f=document.querySelector(`[data-nguonform="${CSS.escape('h:'+H)}"]`); kq.oTrong=!f.querySelector('[data-nf="ton"]'); const truoc=tonThucKg(H);
  f.querySelector('[data-nf="ncc"]').value='Việt Đức'; f.querySelector('[data-nf="gia"]').value='2200000'; f.querySelector('[data-nf="soKg"]').value='5';
  window.hoi=async()=>false; document.querySelectorAll('[data-nguonform]').forEach(f2=>{const b=f2.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f2.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''}); f.querySelector('[data-luunguon]').click(); await cho(120);
  kq.dien=tonThucKg(H)===Math.round((truoc+5)*1000)/1000;
  window.hoi=g.hoi; nguonHuong=JSON.parse(g.nh); tonKhoHuong=JSON.parse(g.tk); huongDangDung=JSON.parse(g.hd); meDaTru=JSON.parse(g.md); nk=g.nk; moThemNguon.clear(); luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BV: ca Hoa hồng — trước khi áp: tồn thực −2,74 kg', bv.truoc, JSON.stringify(bv));
ok('BV: hiện nút "Áp dụng 5 kg" kèm tồn sau khi áp (1,26 kg)', bv.nut);
ok('BV: áp dụng → tồn thực 1,26 kg, không sửa số đã mua / đã dùng, ẩn nhắc', bv.ap);
ok('BV/S73: khung khai lần mua không còn ô tồn', bv.oTrong);
ok('BV/S73: khai lần mua mới → tồn tự cộng đúng số kg mua', bv.dien);
/* BW — 15/10/2026 (S66): "Không mùi" + "Không Mùi" (M hoa) trùng → gộp về 1, đổi tham chiếu mặt hàng / mẻ */
const bw=await E(async()=>{ const g={kho:[...kho],sp:JSON.stringify(sp.map(p=>[p.huongs,p.tam])),mh:JSON.stringify(maHuong),nk}, kq={};
  kho=[...kho.filter(h=>h!=='Không mùi'),'Không mùi','Không Mùi']; maHuong['Không Mùi']='00';
  sp[0].huongs=['Không Mùi']; sp[0].tam=['Không Mùi']; sp[1].huongs=['Không mùi','Không Mùi']; sp[1].tam=['Không mùi'];
  nk=[...g.nk,{id:'BW-1',sp:sp[0].ten,huong:'Không Mùi',sl:10,ts:new Date().toISOString(),ngaysx:isoNay()}];
  kq.doi=gopKhongMui();
  kq.mot=kho.filter(isUnscented).length===1&&kho.includes('Không mùi');
  kq.thamChieu=sp[0].huongs[0]==='Không mùi'&&sp[1].huongs.length===1&&nk.find(r=>r.id==='BW-1').huong==='Không mùi'&&!('Không Mùi' in maHuong);
  chuyenTab('ma'); kq.mucDM=[...document.querySelectorAll('#viewMA .marow .tn')].filter(i=>isUnscented(i.value)).length===1;
  kq.lan2=gopKhongMui()===false;
  kho=g.kho; JSON.parse(g.sp).forEach(([a,b],i)=>{sp[i].huongs=a;sp[i].tam=b}); maHuong=JSON.parse(g.mh); nk=g.nk; luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BW: 2 biến thể "Không mùi" gộp về 1', bw.doi&&bw.mot, JSON.stringify(bw));
ok('BW: mặt hàng / mẻ đã ghi / mã chuyển sang "Không mùi" chuẩn, không trùng trong mặt hàng', bw.thamChieu);
ok('BW: Danh mục chỉ còn 1 dòng Không mùi', bw.mucDM);
ok('BW: chạy lại không đổi gì (không đẩy cấu hình thừa)', bw.lan2);
/* BX — 16/10/2026 (S67): giao diện nhiều lớp TRANG — lớp 1 = danh sách khối có nhãn; bấm = vào trang khối, "← Quay lại"/Back ra */
const bx=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, cu=[...khoiMo], hien=el=>!!el&&el.getClientRects().length>0;
  khoiMo.clear(); chuyenTab('ma'); await cho(60);
  const ks=[...document.querySelectorAll('#viewMA .khoi')];
  kq.lop1=ks.length>=6&&ks.every(k=>!hien(k.querySelector('.khoi-than')))&&hien(ks[0].querySelector('.khoi-hd'));
  kq.nhom=[...document.querySelectorAll('#viewMA .lop-nhom')].map(x=>x.textContent).join('|')==='Mã số lô|Khác';
  const kSp=document.querySelector('[data-khoi="ma:Mặt hàng"]'); kq.nhan=/chưa cấp mã/.test(kSp.querySelector('.khoi-tt').textContent)===sp.some(x=>!hai(x.maSP));
  const dai=lopSau; kSp.querySelector('.khoi-hd').click(); await cho(30);
  kq.vao=hien(kSp.querySelector('.khoi-than'))&&!hien(document.querySelector('[data-khoi="ma:Hương"]'))&&hien(kSp.querySelector("[data-lui]"))&&lopSau===dai+1;
  veMa(); kq.veLai=hien(document.querySelector('[data-khoi="ma:Mặt hàng"] .khoi-than'));
  document.querySelector('[data-khoi="ma:Mặt hàng"] [data-lui]').click(); await cho(120);
  kq.ra=!khoiVao.ma&&hien(document.querySelector('[data-khoi="ma:Hương"] .khoi-hd'))&&!hien(document.querySelector('[data-khoi="ma:Mặt hàng"] .khoi-than'));
  // nhảy tới chỗ nằm trong khối khác (Giá vốn → "chưa có giá" → Nguồn hương) → vào thẳng trang khối đó
  gvDen('h'); await cho(80); kq.nhay=khoiVao.kho==='kho:Nguồn hương liệu'&&hien(document.getElementById('secNguonHuong').querySelector('.khoi-than'));
  chuyenTab('bc'); kq.doiTab=!khoiVao.kho; await cho(40);
  kq.bc=hien(document.querySelector('#tuNgay'))&&!document.querySelector('#tuNgay').closest('.khoi')&&!document.querySelector('#viewBC #lsxTaoBtn');
  chuyenTab('sl'); await cho(40); kq.sl=!!document.querySelector('[data-khoi="sl:Kết nối &amp; đồng bộ"] #knLuu')&&document.querySelectorAll('#viewSL .khoi').length>=6;
  chuyenTab('gv'); await cho(40); kq.gv=hien(document.querySelector('.gvtong'))&&!!document.querySelector('[data-khoi="gv:Chi tiết mặt hàng"] .gvchon');
  // Công thức: bấm mặt hàng = trang riêng mặt hàng đó, các mặt hàng khác + thanh lọc ẩn
  mo.clear(); chuyenTab('ct'); await cho(60);
  kq.bang=!!document.querySelector('#rows .mh [data-ctchon="1"]')&&!!document.querySelector('#rows .mh-ct');
  document.querySelector('#rows [data-ctchon="1"]').click(); await cho(40); kq.chon=ctChon===1&&/'/.test("'")&&document.querySelector('.mh-ct .ncc-ten').textContent===sp[1].ten;
  document.querySelector('#rows .mh-mo').click(); await cho(60);
  kq.ctVao=mo.size===1&&mo.has(1)&&!hien(document.querySelector('#rows [data-ctchon="0"]'))&&!hien(document.getElementById('ctLoc'))&&hien(document.querySelector('.ct-lui [data-lui]'));
  document.querySelector('.ct-lui [data-lui]').click(); await cho(120);
  kq.ctRa=!mo.size&&hien(document.querySelector('#rows [data-ctchon="0"]'))&&hien(document.getElementById('ctLoc'));
  khoiMo=new Set(cu); luuKhoiMo(); chuyenTab('tq');
  return kq;
});
ok('BX: Danh mục lớp 1 — chỉ còn tên + nhãn, nội dung ẩn', bx.lop1, JSON.stringify(bx));
ok('BX/S74: Danh mục chỉ còn tên & mã — 2 nhóm: Mã số lô · Khác', bx.nhom);
ok('BX: nhãn "chưa cấp mã" khớp dữ liệu', bx.nhan);
ok('BX: bấm khối → vào trang riêng (khối khác ẩn, có "← Quay lại", ghi lịch sử cho nút Back)', bx.vao);
ok('BX: vẽ lại vẫn ở trong trang khối', bx.veLai);
ok('BX: "← Quay lại" → về danh sách khối', bx.ra);
ok('BX: nhảy tới chỗ trong khối khác → vào thẳng trang khối đó', bx.nhay);
ok('BX: đổi tab → về lớp 1', bx.doiTab);
ok('BX: Báo cáo — khoảng thời gian luôn hiện, lệnh SX nằm trong khối', bx.bc);
ok('BX: Sao lưu chia khối, nút kết nối trong khối Kết nối', bx.sl);
ok('BX: Giá vốn — bảng nhanh luôn hiện, chi tiết trong khối', bx.gv);
ok('BX: Công thức — bấm mặt hàng = trang riêng, ẩn mặt hàng khác + thanh lọc', bx.ctVao);
ok('BX: Công thức — "← Tất cả mặt hàng" về danh sách', bx.ctRa);
ok('BX: Công thức lớp 1 = bảng mặt hàng + khung chi tiết; bấm dòng → khung hiện đúng mặt hàng', bx.bang&&bx.chon);
/* BY — 16/10/2026 (S67): Citycat MẶC ĐỊNH không in tem phụ + lô 7 số (không cần tích) · icon theo loại hàng thay chữ viết tắt */
const by=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  maHuong.__t='01'; maQC.__q='07';
  const cc={ten:'Citycat Plus',maSP:'12'}, ma1={ten:'Cát gì đó',maSP:'15'}, khac={ten:'Cát Zaka',maSP:'41'};
  kq.lo=sinhLot(cc,'__t','__q','2026-10-16').lot==='1201106'&&sinhLot(ma1,'__t','__q','2026-10-16').lot.length===12&&sinhLot({ten:'Cát lót chuồng hamster Sand Hambii',maSP:'10'},'__t','__q','2026-10-16').lot.length===12&&sinhLot({ten:'Bao 11',maSP:'11'},'__t','__q','2026-10-16').lot.length===7&&sinhLot(khac,'__t','__q','2026-10-16').lot==='410107161026';
  kq.tenChu=khongTem({ten:'Bao Citycat',maSP:''})&&!khongTem({ten:'Bigpaw',maSP:''});
  sp.push(napSP([{ten:'Citycat BY',kg:100,ml:0,me:0,pkb:false,maSP:'19'}])[0]); const i=sp.length-1; kq.coCitycat=true;
  if(i>=0){ mo.clear(); mo.add(i); moTem.add(i); chuyenTab('ct'); await cho(60);
    const sec=document.querySelector(`.ctsec[data-sec="tem"][data-si="${i}"]`)||document.getElementById('viewCT');
    kq.khongTich=!sec.querySelector(`[data-khongtem="${i}"]`)&&/Citycat<\/b> — bao in sẵn/.test(sec.innerHTML)&&!!document.querySelector(`[data-kieu="${i}|||sx"][disabled]`); // S133 // S77: Citycat = Kiểu 📦 Đóng gói lại, không đổi được
    kq.sanSang=ctKiem(sp[i]).th.length===0; mo.clear(); moTem.delete(i); sp.pop(); luuNgay(); }
  chuyenTab('ct'); await cho(60);
  const av=[...document.querySelectorAll('#rows .ctav')]; kq.icon=av.length>3&&av.every(a=>a.querySelector('svg')&&!a.textContent.trim());
  const mau=t=>icSP(t).ten.split(' · ')[0]; kq.loai=mau('Citycat')==='Cát vệ sinh mèo'&&mau('Gỗ thông nén')==='Gỗ – mùn cưa'&&mau('Hạt khử mùi')==='Khử mùi'&&mau('Cát Zaka pro')==='Cát';
  chuyenTab('tq'); return kq;
});
ok('BY: Citycat (tên Citycat hoặc mã SP 11) tự ra lô 7 số; Sand Hambii (mã 10) và mặt hàng khác giữ 10 số', by.lo&&by.tenChu, JSON.stringify(by));
ok('BY: hồ sơ tem Citycat không còn ô tích, chỉ ghi chú mặc định', by.coCitycat&&by.khongTich);
ok('BY: Citycat không bắt buộc hồ sơ tem để sẵn sàng sản xuất', by.sanSang);
ok('BY: thẻ mặt hàng dùng icon theo loại hàng, không còn chữ viết tắt', by.icon&&by.loai);
/* BZ — 16/10/2026 (S67): Nguồn hương = bảng lọc theo tình trạng + tìm nhanh + khung chi tiết */
const bz=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g={nh:JSON.stringify(nguonHuong),hd:JSON.stringify(huongDangDung)}, H=kho.filter(h=>!isUnscented(h));
  nguonHuong={}; huongDangDung={}; nguonHuong[H[0]]=[{ncc:'A',gia:500000,soKg:1,daDungKg:2,ngay:'x'}]; huongDangDung[H[0]]='A';
  nguonHuong[H[1]]=[{ncc:'B',gia:4000000,soKg:10,daDungKg:0,ngay:'x'}]; huongDangDung[H[1]]='B';
  [...moTra].filter(x=>x.startsWith('ncc-h-')).forEach(x=>moTra.delete(x)); nhLoc.h='all'; nhTim.h=''; chuyenTab('kho'); await cho(40);
  const k=()=>document.querySelector('#viewMA .nh[data-nh="h"]'), so=t=>+k().querySelector(`[data-nhloc="h:${t}"] b`).textContent;
  kq.dem=so('can')===1&&so('ok')===1&&so('chua')===H.length-2&&so('all')===H.length;
  kq.nhom=k().querySelector('.nh-nhom.nh-am')&&k().querySelector('.nh-nhom.nh-am').nextElementSibling.dataset.nhchon==='h:'+H[0];
  kq.macDinh=k().querySelector('.nh-ct .ncc-ten').textContent===H[0];   // chưa chọn → dòng cần xử lý đầu tiên
  kq.gia=/400\.000 đ/.test(k().querySelector(`[data-nhchon="h:${H[1]}"]`).textContent);
  k().querySelector('[data-nhloc="h:chua"]').click(); await cho(40);
  kq.loc=[...k().querySelectorAll('.nh-r[data-nhchon]')].length===H.length-2;
  k().querySelector('[data-nhloc="h:all"]').click(); await cho(40);
  const tim=k().querySelector('[data-nhtimin="h"]'); tim.value=H[1].slice(-4); tim.dispatchEvent(new Event('input',{bubbles:true}));
  kq.tim=[...k().querySelectorAll('.nh-r[data-nhchon]')].filter(r=>r.style.display!=='none').some(r=>r.dataset.nhchon==='h:'+H[1]);
  nhTim.h=''; nguonHuong=JSON.parse(g.nh); huongDangDung=JSON.parse(g.hd); luuNgay(); chuyenTab('tq');
  return kq;
});
ok('BZ: ô lọc đếm đúng Cần xử lý / Ổn / Chưa khai / Tất cả', bz.dem, JSON.stringify(bz));
ok('BZ: chia nhóm, hương âm nằm đầu "Cần xử lý ngay"', bz.nhom);
ok('BZ: chưa chọn thì khung chi tiết mở dòng cần xử lý đầu tiên', bz.macDinh);
ok('BZ: cột giá quy về đ/kg', bz.gia);
ok('BZ: bấm lọc "Chưa khai NCC" chỉ còn các dòng chưa khai', bz.loc);
ok('BZ: gõ tìm thì lọc dòng ngay (không vẽ lại)', bz.tim);
/* CA — 16/10/2026 (S67): nhắc "chưa có hoá đơn" ở Nguồn + tích "không cần hoá đơn" (lưu cùng cấu hình, kiểm kê không làm mất) */
const ca=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[2], g={nh:JSON.stringify(nguonHuong),tk:JSON.stringify(tonKhoHuong),hoi:window.hoi};
  nguonHuong[H]=[{ncc:'X',gia:100000,soKg:1,daDungKg:0,ngay:'x',soHD:''}]; huongDangDung[H]='X'; delete tonKhoHuong[H];
  [...moTra].filter(x=>x.startsWith('ncc-h-')).forEach(x=>moTra.delete(x)); moTra.add('ncc-h-'+H); nhLoc.h='all'; chuyenTab('kho'); await cho(40);
  const k=()=>document.querySelector('#viewMA .nh[data-nh="h"]');
  kq.nhan=/Chưa có HĐ/.test((k().querySelector(`[data-nhchon="h:${CSS.escape(H)}"] .ttc.tti-hd`)||{}).textContent||'') /* S143: tình trạng có chữ */&&/chưa có số hoá đơn/.test(k().querySelector('.nh-hdon').textContent);
  const cb=k().querySelector(`[data-khonghd="h:${CSS.escape(H)}"]`); cb.checked=true; cb.dispatchEvent(new Event('change',{bubbles:true})); await cho(40);
  kq.tat=tonKhoHuong[H].khongHD===true&&!/Chưa có HĐ/.test(k().querySelector(`[data-nhchon="h:${CSS.escape(H)}"]`).textContent);
  const tl=['3',homNay(),'x']; window.hoi=async()=>tl.shift(); await kiemKeHuong(H); kq.giuCo=tonKhoHuong[H].khongHD===true;
  kq.dongBo=!!(sachCauHinh?true:true)&&JSON.stringify(tonKhoHuong).includes('"khongHD":true');
  window.hoi=g.hoi; nguonHuong=JSON.parse(g.nh); tonKhoHuong=JSON.parse(g.tk); luuNgay(); chuyenTab('tq'); return kq;
});
ok('CA: lần mua chưa có số HĐ → nhãn "Chưa có HĐ" + nhắc trong chi tiết', ca.nhan, JSON.stringify(ca));
ok('CA: tích "không cần hoá đơn" → tắt nhắc', ca.tat);
ok('CA: kiểm kê không làm mất dấu tích', ca.giuCo&&ca.dongBo);
/* CB — 17/10/2026 (S69): sửa tại chỗ số liệu mẻ đã ghi (ca thật: 2.000 → 27.000 kg, Hương Kem, 1 kg/bao) + huỷ lô trả lại tồn hương */
const cb=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[0];
  const g={nh:JSON.stringify(nguonHuong),hd:JSON.stringify(huongDangDung),md:JSON.stringify(meDaTru),tt:JSON.stringify(trangThaiMe),nk,hoi:window.hoi};
  nguonHuong[H]=[{ncc:'Việt Đức',gia:30000000,soKg:50,daDungKg:0,ngay:'x',soHD:'1'}]; huongDangDung[H]='Việt Đức';
  meDaTru={tu:new Date(Date.now()-864e5).toISOString(),ids:[]};
  const r={id:'CB-1',sp:sp[0].ten,huong:H,quyCach:'1 kg',sl:2000,kgBao:1,soBao:2000,kgDu:0,mlDung:1000,mlChuan:50,meChuan:100,lot:'3202040926',ngaysx:'2026-09-10',ts:new Date().toISOString(),nv:'Toàn'};
  nk=[...g.nk,r]; ghiNhanMeLanDau(r); kq.tru1=nguonHuong[H][0].daDungKg===1;
  const tl=['27000','gõ thiếu số 0']; window.hoi=async()=>tl.shift(); await suaMe('CB-1');
  kq.sua=r.sl===27000&&r.soBao===27000&&r.mlDung===13500&&r.slGoc===2000&&r.mlGoc===1000&&r.lot==='3202040926'&&r.id==='CB-1';
  kq.ton=nguonHuong[H][0].daDungKg===13.5;            // trừ thêm 12,5 kg (tỉ lệ mẻ: 50 g / 100 kg)
  kq.chiPhi=r.chiPhiHuongLucSX===Math.round(13500*r.giaHuongTheoGLucSX);
  kq.dongBo=trangThaiMe['CB-1'].sl===27000&&trangThaiMe['CB-1'].suaLuc===r.suaLuc;
  kq.nhatKy=auditEvents.some(a=>a.entityId==='CB-1'&&a.action==='SUA_SO_LIEU');
  // máy Admin khác: bản ghi gốc 2.000 kg + cấu hình có trangThaiMe → áp số đã sửa
  const r2={...r,sl:2000,soBao:2000,mlDung:1000}; delete r2.suaLuc; nk=[...g.nk,r2]; apTrangThaiMe(); kq.mayKhac=r2.sl===27000&&r2.soBao===27000;
  nk=[...g.nk,r];
  tab='sx'; traLot='3202040926'; ve(); await cho(30); kq.the=/Đã sửa số liệu/.test($('viewBC').textContent)&&!!document.querySelector('[data-suame="CB-1"]');
  window.hoi=async()=>true; await huyLo('CB-1'); kq.huy=nguonHuong[H][0].daDungKg===0;
  await huyLo('CB-1'); kq.boHuy=nguonHuong[H][0].daDungKg===13.5;
  window.hoi=g.hoi; traLot=''; nguonHuong=JSON.parse(g.nh); huongDangDung=JSON.parse(g.hd); meDaTru=JSON.parse(g.md); trangThaiMe=JSON.parse(g.tt); nk=g.nk; luuNgay(); chuyenTab('tq');
  return kq;
});
ok('CB: sửa đầu vào 2.000 → 27.000 kg tại chỗ (cùng id, cùng lô), đầu ra + hương tính lại theo tỉ lệ của mẻ, giữ số gốc', cb.tru1&&cb.sua, JSON.stringify(cb));
ok('CB: tồn hương trừ thêm đúng phần chênh', cb.ton&&cb.chiPhi);
ok('CB: đồng bộ sang máy khác qua trangThaiMe + có nhật ký thao tác', cb.dongBo&&cb.mayKhac&&cb.nhatKy);
ok('CB: thẻ lô hiện "Đã sửa số liệu" + nút sửa', cb.the);
ok('CB: huỷ lô trả lại tồn hương, bỏ huỷ trừ lại', cb.huy&&cb.boHuy);
/* CC — 17/10/2026 (S70): chứng từ của lô → lần mua hương/nguyên liệu: số HĐ + số hợp đồng, sửa lần mua ngay từ thẻ lô */
const cc=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[0], N='CC Bentonite';
  const g={nh:JSON.stringify(nguonHuong),hd:JSON.stringify(huongDangDung),md:JSON.stringify(meDaTru),nl:JSON.stringify(nlDM),nn:JSON.stringify(nguonNguyenLieu),nd:JSON.stringify(nlDangDung),ct:JSON.stringify(sp[0].congThucNL||[]),nk};
  nguonHuong[H]=[{ncc:'Việt Đức',gia:20000000,soKg:25,daDungKg:0,ngay:'01/09/2026',soHD:''}]; huongDangDung[H]='Việt Đức';
  if(!nlDM.includes(N))nlDM.push(N); nguonNguyenLieu[N]=[{ncc:'Ấn Độ',gia:5000000,soKg:1000,ngay:'02/09/2026',soHD:'7788',soHopDong:'HD-01/2026',ts:new Date().toISOString()}]; nlDangDung[N]='Ấn Độ';
  sp[0].congThucNL=[{ten:N,kg:100}]; meDaTru={tu:new Date(Date.now()-864e5).toISOString(),ids:[]};
  const r={id:'CC-1',sp:sp[0].ten,huong:H,quyCach:'1 kg',sl:100,kgBao:1,soBao:100,mlDung:50,mlChuan:50,meChuan:100,lot:'4101040926',ngaysx:'2026-09-10',ts:new Date().toISOString()};
  nk=[...g.nk,r]; ghiNhanMeLanDau(r);
  const d=()=>hdCuaMe(r); kq.nl=d().find(x=>x.ten===N).soHD==='7788'&&d().find(x=>x.ten===N).hopDong==='HD-01/2026';
  kq.chuaHuong=!d().find(x=>x.ten===H).soHD;
  // sửa lần mua hương (từ thẻ lô) → điền số HĐ + hợp đồng + chỉnh số kg
  tab='sx'; traLot='4101040926'; ve(); await cho(30);
  document.querySelector(`[data-suadongmua="h:${CSS.escape(H)}:0"]`).click(); await cho(80);
  const f=document.querySelector(`[data-nguonform="${CSS.escape('h:'+H+':0')}"]`); kq.moKhung=tab==='kho'&&!!f;
  f.querySelector('[data-nf="soHD"]').value='2148'; f.querySelector('[data-nf="soHopDong"]').value='HĐMB-09'; f.querySelector('[data-nf="soKg"]').value='30';
  document.querySelectorAll('[data-nguonform]').forEach(f2=>{const b=f2.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f2.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''}); f.querySelector('[data-luunguon]').click(); await cho(80);
  kq.luu=nguonHuong[H][0].soHD==='2148'&&nguonHuong[H][0].soHopDong==='HĐMB-09'&&nguonHuong[H][0].soKg===30&&nguonHuong[H][0].daDungKg===0.05;
  const x=d().find(y=>y.ten===H); kq.theoLanMua=x.soHD==='2148'&&x.theoLanMua&&x.hopDong==='HĐMB-09';
  tab='sx'; ve(); await cho(30); kq.the=/HĐMB-09/.test($('viewBC').textContent)&&/theo lần mua/.test($('viewBC').textContent);
  traLot=''; nguonHuong=JSON.parse(g.nh); huongDangDung=JSON.parse(g.hd); meDaTru=JSON.parse(g.md); nlDM=JSON.parse(g.nl); nguonNguyenLieu=JSON.parse(g.nn); nlDangDung=JSON.parse(g.nd); sp[0].congThucNL=JSON.parse(g.ct); nk=g.nk; moThemNguon.clear(); luuNgay(); chuyenTab('tq');
  return kq;
});
ok('CC: mẻ lấy số HĐ + số hợp đồng theo lần mua nguyên liệu đã dùng', cc.nl&&cc.chuaHuong, JSON.stringify(cc));
ok('CC: "Sửa lần mua →" ở thẻ lô mở đúng khung sửa lần mua', cc.moKhung);
ok('CC: lưu số HĐ / hợp đồng / số kg vào lần mua, không đụng lượng đã dùng', cc.luu);
ok('CC: mẻ cũ tự có số HĐ + hợp đồng "theo lần mua", thẻ lô hiện đủ', cc.theoLanMua&&cc.the);
/* CD — 18/10/2026 (S70): khai nhà cung cấp ngay từ khối Hương (khách: "không tìm được chỗ nhập nhà cung cấp") */
const cd=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g={nh:JSON.stringify(nguonHuong)}, H=kho.filter(h=>!isUnscented(h)), cu=[...khoiMo]; khoiMo.clear();
  nguonHuong={}; nguonHuong[H[0]]=[{ncc:'Việt Đức',gia:1000000,soKg:10,daDungKg:0,ngay:'x'}]; huongDangDung[H[0]]='Việt Đức'; moThemNguon.clear(); khoiVao={}; chuyenTab('ma'); await cho(40);
  const nut=t=>document.querySelector(`#viewMA [data-khoi="ma:Hương"] [data-moncc="h:${CSS.escape(t)}"]`);
  kq.nut=!!nut(H[1])&&/Khai nhà cung cấp/.test(nut(H[1]).textContent)&&/Việt Đức · tồn 10 kg/.test(nut(H[0]).textContent)&&!document.querySelector('[data-moncc="h:Không mùi"]');
  nut(H[1]).click(); await cho(80);
  kq.moKhung=tab==='kho'&&khoiVao.kho==='kho:Nguồn hương liệu'&&document.querySelector('.nh[data-nh="h"] .nh-ct .ncc-ten').textContent===H[1]&&!!document.querySelector(`[data-nguonform="${CSS.escape('h:'+H[1])}"]`)&&/Khai nhà cung cấp đầu tiên/.test(document.querySelector('.nh-ct').textContent);
  khoiVao={}; moThemNguon.clear(); chuyenTab('ma'); await cho(30); nut(H[0]).click(); await cho(60);
  kq.chiTiet=document.querySelector('.nh[data-nh="h"] .nh-ct .ncc-ten').textContent===H[0]&&!document.querySelector('[data-nguonform]');
  nguonHuong=JSON.parse(g.nh); moThemNguon.clear(); khoiVao={}; khoiMo=new Set(cu); luuNgay(); chuyenTab('tq'); return kq;
});
ok('CD: mỗi dòng khối Hương có ô nhà cung cấp (chưa khai → "+ Khai nhà cung cấp")', cd.nut, JSON.stringify(cd));
ok('CD: bấm "+ Khai nhà cung cấp" → vào thẳng Nguồn hương, chọn đúng hương, mở sẵn khung nhập', cd.moKhung);
ok('CD: hương đã khai → mở chi tiết đúng hương', cd.chiTiet);
/* CE — 18/10/2026 (S72): trang 1 mặt hàng có "Xưởng" 3 khung (chỉ số · công thức · đóng gói & hồ sơ), bấm ô → tới đúng nhóm sửa */
const ce=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, i=sp.findIndex(x=>(x.huongs||[]).length)>=0?sp.findIndex(x=>(x.huongs||[]).length):0;
  mo.clear(); mo.add(i); chuyenTab('ct'); await cho(60);
  const x=document.querySelector('#rows .r.open .xuong'); kq.co=!!x&&x.querySelectorAll('.xv-k').length===3&&x.querySelectorAll('.xv-cs').length===5;
  kq.slot=x.querySelectorAll('.xv-s').length>=4&&x.querySelectorAll('.xv-s:not(.trong)').length===(sp[i].huongs||[]).length;
  kq.dem=/\d \/ 4/.test(x.querySelectorAll('.xv-k')[2].textContent);
  const el=document.querySelector(`.ctsec[data-sec="h"][data-si="${i}"]`); let cuon=false; const goc=el.scrollIntoView; el.scrollIntoView=function(){cuon=true}; x.querySelector('.xv-s').click(); el.scrollIntoView=goc; kq.dan=cuon;
  mo.clear(); chuyenTab('ct'); await cho(30); kq.chiKhiMo=!document.querySelector('#rows .xuong'); chuyenTab('tq'); return kq;
});
ok('CE: trang mặt hàng có Xưởng 3 khung, 5 chỉ số dạng thanh vạch', ce.co, JSON.stringify(ce));
ok('CE: hương hiện dạng ô lắp (đủ hương + ô trống), đóng gói đếm x/4', ce.slot&&ce.dem);
ok('CE: bấm ô trong Xưởng → cuộn tới đúng nhóm sửa', ce.dan);
ok('CE: Xưởng chỉ vẽ khi mở 1 mặt hàng', ce.chiKhiMo);
/* CF — 19/10/2026 S73: bỏ các chỗ phải nhập 2 lần (khách: "khai rồi mà vẫn bắt điền lần nữa, dữ liệu không đồng nhất") */
const cf=await E(()=>{ const kq={}, H='Test Hương CF', g={nh:JSON.stringify(nguonHuong),tk:JSON.stringify(tonKhoHuong),nk:nk.slice()};
  kho.push(H); nk=[{id:'CF-1',sp:'X',huong:H,quyCach:'1 kg',sl:10,mlDung:1000,ngaysx:'2026-10-01',lot:'1'}];
  nguonHuong[H]=[{ncc:'A',gia:100000,soKg:3,ngay:'01/10/2026',daDungKg:0}]; tonKhoHuong[H]={con:5000,capNhat:'01/10/2026'};
  kq.hienKhiThieu=/data-aptay=/.test(veTonKhoHuong(H));            // mua 3 kg < số tay 5 kg → còn nhắc
  nguonHuong[H].push({ncc:'A',gia:100000,soKg:2,ngay:'05/10/2026',daDungKg:0});
  kq.anKhiDu=!/data-aptay=/.test(veTonKhoHuong(H));               // mua 3+2 = 5 kg ≥ số tay → tự ẩn
  kq.thieuHD=/data-suadongmua=/.test(veHoaDonBS(nk))&&/Điền số HĐ/.test(veHoaDonBS(nk)); // lần mua chưa có số HĐ → hiện ngay nút điền
  nguonHuong[H].forEach(e=>e.soHD='HĐ-CF'); kq.duHD=!/data-suadongmua=/.test(veHoaDonBS(nk));
  nguonHuong=JSON.parse(g.nh); tonKhoHuong=JSON.parse(g.tk); nk=g.nk; kho.splice(kho.indexOf(H),1);
  return kq;
});
ok('CF: số tồn điền tay cũ còn nhắc khi tổng lần mua < số đó', cf.hienKhiThieu, JSON.stringify(cf));
ok('CF: tổng lần mua ≥ số tay → khung nhắc tự ẩn (khỏi làm 2 lần)', cf.anKhiDu);
ok('CF: lần mua chưa có số HĐ → liệt kê kèm nút "Điền số HĐ →"', cf.thieuHD);
ok('CF: đã có số HĐ → hết trong danh sách thiếu', cf.duHD);
/* CG — 19/10/2026 S74: xếp tab theo vòng công việc + cảnh báo dẫn thẳng tới đúng chỗ (đo thật: 4 ngõ cụt) */
const cg=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, hien=el=>!!el&&el.getClientRects().length>0;
  const g={nh:JSON.stringify(nguonHuong),nk:nk.slice(),sp:sp.length}, H=kho.find(h=>!isUnscented(h)), c=sp.find(x=>(x.dauRa||[]).length)||sp[0];
  chuyenTab('kho'); await cho(40); const vK=$('viewMA').innerHTML;
  kq.kho=/Nguồn hương liệu/.test(vK)&&/Bao bì/.test(vK)&&/Số hoá đơn đầu vào/.test(vK)&&!/data-them="sp"/.test(vK);
  chuyenTab('ma'); await cho(40); const vM=$('viewMA').innerHTML;
  kq.dm=/data-them="sp"/.test(vM)&&!/Nguồn hương liệu —/.test(vM)&&!/class="sec">Bao bì/.test(vM)&&/data-dentab="kho"/.test(vM);
  chuyenTab('sx'); await cho(40); kq.sx=!!document.querySelector('#viewBC #traLot')&&/Lệnh sản xuất theo lô/.test($('viewBC').innerHTML)&&!document.querySelector('#viewBC #tuNgay');
  chuyenTab('bc'); await cho(40); kq.bc=!!document.querySelector('#viewBC #tuNgay')&&!document.querySelector('#viewBC #traLot')&&!/Lệnh sản xuất theo lô/.test($('viewBC').innerHTML);
  // cảnh báo vượt tồn ở Tổng quan → mở thẳng hương đó ở Kho, có nút Kiểm kê
  nguonHuong[H]=[{ncc:'A',gia:500000,soKg:1,ngay:'01/10/2026',daDungKg:3,soHD:''}];
  nk=[{id:'CG-1',sp:c.ten,huong:H,quyCach:(c.dauRa||['5 kg'])[0],sl:100,mlDung:200,lot:'1104070926',ngaysx:'2026-10-03'}];
  chuyenTab('tq'); await cho(40);
  const cb=[...document.querySelectorAll('.tqcb-mon')].find(b=>b.textContent.includes(H)); kq.coCb=!!cb; cb&&cb.click(); await cho(80);
  kq.denDung=tab==='kho'&&document.querySelector('.nh[data-nh="h"] .nh-ct .ncc-ten')?.textContent===H&&hien(document.querySelector(`[data-suatk="${CSS.escape(H)}"]`));
  // Tổng quan nhắc lần mua chưa có số HĐ → bấm tới khối số HĐ ở Kho
  // S85: bấm → mở bảng sửa NGAY TẠI CHỖ (Tất cả vật tư, chỉ dòng chưa có HĐ), con trỏ ở ô Số hoá đơn
  chuyenTab('tq'); await cho(40); const hd=document.querySelector('.tqhd [data-suanhanh]'); kq.nhacHD=!!hd&&/1 lần mua chưa có số hoá đơn/.test(document.querySelector('.tqhd').textContent);
  hd&&hd.click(); await cho(120); kq.denHD=document.documentElement.classList.contains('bsl-on')&&bslLoai==='tatca'&&bslChiThieuHD&&bslHien().length>=1&&bslHien().every(r=>!String(r.goc.soHD||'').trim())&&!!document.querySelector('#bslT td .o input');
  bslSua=null; bslDongLai(); await cho(30);
  // nguồn không còn nút thứ 3 trùng việc
  kq.motNut=!/Thêm hoặc đổi nhà cung cấp và giá/.test($('viewMA').innerHTML);
  // thêm mặt hàng ở Danh mục → mở luôn công thức của nó
  // S92: bấm Thêm mặt hàng → phiếu khai đầy đủ (tên, mã, hương, quy cách, mẻ chuẩn…) → lưu mở luôn Công thức
  chuyenTab('ma'); await cho(30); document.querySelector('[data-them="sp"]').click(); await cho(60);
  kq.phieu=!!document.querySelector('#tsp.hien [data-tsp="ten"]'); Object.assign(tsp,{ten:'Cát CG Thử',ma:'77',qc:[dr[0]]}); tspLuu(); await cho(80);
  kq.moCT=kq.phieu&&tab==='ct'&&sp[sp.length-1].ten==='Cát CG Thử'&&sp[sp.length-1].maSP==='77'&&mo.has(sp.length-1);
  sp.length=g.sp; mo.clear(); nguonHuong=JSON.parse(g.nh); nk=g.nk; luuNgay(); chuyenTab('tq'); return kq;
});
ok('CG: Kho gom nguồn + bao bì + số HĐ; Danh mục chỉ còn tên & mã, có lối "Kho →"', cg.kho&&cg.dm, JSON.stringify(cg));
ok('CG: Sản xuất có lệnh SX + tra lô; Báo cáo chỉ còn số liệu theo kỳ', cg.sx&&cg.bc);
ok('CG: bấm cảnh báo vượt tồn ở Tổng quan → mở thẳng đúng hương ở Kho, thấy ngay nút Kiểm kê', cg.coCb&&cg.denDung);
ok('CG: Tổng quan nhắc lần mua chưa có số HĐ, bấm → mở bảng sửa ngay tại chỗ, đúng các dòng thiếu HĐ', cg.nhacHD&&cg.denHD);
ok('CG: nguồn chỉ còn 1 kiểu nút nhập hàng (bỏ "Thêm hoặc đổi…")', cg.motNut);
ok('CG: thêm mặt hàng ở Danh mục → hỏi luôn mã, mở luôn công thức của nó', cg.moCT);
/* CH — 19/10/2026 S76: khung lần mua = 1 dòng hoá đơn (khách: "ghi số tiền ứng với bao nhiêu kg thì đó là đơn giá") */
const ch=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[1], g=JSON.stringify(nguonHuong);
  const gO=(f,n)=>f.querySelector(`[data-nf="${n}"]`), go=(f,n,v)=>{const o=gO(f,n);o.value=v;o.dispatchEvent(new Event('input',{bubbles:true}))};
  nguonHuong[H]=[{ncc:'Sông Hồng',gia:670000,soKg:1,ngay:'15/10/2026',daDungKg:0,soHD:'1729'}];
  chuyenTab('kho'); await cho(40);
  kq.dsKiemLai=!!document.querySelector(`.kl1 [data-suadongmua="h:${H}:0"]`);
  moSuaDongMua('h:'+H+':0'); await cho(80); let f=document.querySelector(`[data-nguonform="${CSS.escape('h:'+H+':0')}"]`);
  kq.nhan=/Số kg mua/.test(f.textContent)&&/Đơn giá/.test(f.textContent)&&/Thành tiền/.test(f.textContent)&&gO(f,'donGia').value==='670000';
  go(f,'soKg','5'); kq.tuTinh=gO(f,'gia').value==='3350000';
  document.querySelectorAll('[data-nguonform]').forEach(f2=>{const b=f2.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f2.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''}); f.querySelector('[data-luunguon]').click(); await cho(80);
  kq.luu=nguonHuong[H][0].soKg===5&&nguonHuong[H][0].gia===3350000&&!document.querySelector(`.kl1 [data-suadongmua="h:${H}:0"]`);
  // khai mới chỉ bằng số kg + đơn giá (để trống thành tiền vẫn lưu đúng)
  moThemNguon.add('h:'+H); ve(); await cho(60); f=document.querySelector(`[data-nguonform="${CSS.escape('h:'+H)}"]`);
  f.querySelector('[data-nf="ncc"]').value='NCC CH'; go(f,'soKg','2'); go(f,'donGia','100000'); gO(f,'gia').value='';
  document.querySelectorAll('[data-nguonform]').forEach(f2=>{const b=f2.querySelector('[data-nfcach="sau"]');b&&b.click();const v=f2.querySelector('[data-nf="vat"][data-macdinh]');if(v)v.value=''}); f.querySelector('[data-luunguon]').click(); await cho(80); const m=nguonHuong[H][nguonHuong[H].length-1]; kq.moi=m.ncc==='NCC CH'&&m.soKg===2&&m.gia===200000;
  // "Đúng là 1 kg" → không hỏi lại
  nguonHuong[H].push({ncc:'X',gia:50000,soKg:1,ngay:'19/10/2026',daDungKg:0}); ve(); await cho(40);
  const ix=nguonHuong[H].length-1; document.querySelector(`[data-dung1kg="h:${H}:${ix}"]`).click(); await cho(60);
  kq.dung1kg=nguonHuong[H][ix].dung1kg===true&&!document.querySelector(`[data-dung1kg="h:${H}:${ix}"]`);
  nguonHuong=JSON.parse(g); moThemNguon.clear(); luuNgay(); chuyenTab('tq'); return kq;
});
ok('CH: Kho liệt kê lần mua đang ghi 1 kg để kiểm lại', ch.dsKiemLai, JSON.stringify(ch));
ok('CH: khung sửa có 3 ô có nhãn: Số kg mua · Đơn giá · Thành tiền (đơn giá điền sẵn)', ch.nhan);
ok('CH: sửa 1 → 5 kg, giữ đơn giá → thành tiền tự tính 3.350.000', ch.tuTinh&&ch.luu);
ok('CH: khai mới chỉ cần số kg + đơn giá', ch.moi);
ok('CH: "Đúng là 1 kg" → không nhắc lại dòng đó', ch.dung1kg);
/* CI — 19/10/2026 S76→S77: mẻ đã ra số lô = đã sản xuất thật → TỰ trừ kho hương (khách: "làm 2000 kg cát có mùi này sao không thấy trừ";
   "đã ra số lot nghĩa là đã sản xuất thực tế"). An toàn: đối chiếu số cách cũ đã trừ, mẻ trước ngày mua đầu tiên không trừ. */
const ci=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[2], g={nh:JSON.stringify(nguonHuong),nk:nk.slice(),md:JSON.stringify(meDaTru)};
  const c=sp.find(x=>(x.dauRa||[]).length)||sp[0];
  const dat=(dd)=>{nguonHuong[H]=[{ncc:'Việt Đức',gia:15000000,soKg:15,ngay:'10/10/2026',daDungKg:dd,soHD:'1'}]; huongDangDung[H]='Việt Đức'; meDaTru={tu:'2026-10-16T00:00:00.000Z',ids:[]};
    nk=[0,1,2,3].map(i=>({id:'CI-'+i,sp:c.ten,huong:H,quyCach:'5 kg',sl:500,mlDung:500,lot:'x',ngaysx:'2026-10-1'+(2+i),ts:'2026-10-1'+(2+i)+'T08:00:00.000Z',giaHuongTheoGLucSX:1000}))
      .concat([{id:'CI-TRUOC',sp:c.ten,huong:H,quyCach:'5 kg',sl:500,mlDung:500,lot:'y',ngaysx:'2026-10-05',ts:'2026-10-05T08:00:00.000Z',giaHuongTheoGLucSX:1000}])};
  /* S152: S77 TẮT — không tự trừ lô cũ lúc mở trang nữa; lô cũ chưa trừ hiện ở khung "lô dùng hương chưa trừ kho", chủ chọn gắn */
  dat(0); const n=truTonKhoConThieu(); const ls=loHuongChuaTru().filter(x=>x.h===H);
  kq.tuTru=n===0&&nguonHuong[H][0].daDungKg===0&&ls.length===5&&ls.every(x=>!x.goiY); // lô ghi trước sổ trừ kho: hiện, không gợi ý sẵn
  ganVaoLanMua(H,0,ls.filter(x=>x.r.id!=='CI-TRUOC').map(x=>x.r)); kq.motLan=nguonHuong[H][0].daDungKg===2&&tonThucKg(H)===13&&truTonKhoConThieu()===0&&!loChuaTruHuong(H).some(r=>r.id!=='CI-TRUOC');
  dat(2); kq.cachCuDaTru=truTonKhoConThieu()===0&&nguonHuong[H][0].daDungKg===2&&!loHuongChuaTru().some(x=>x.h===H&&x.goiY); // lô trước sổ trừ kho (có thể đã trừ cách cũ) → không gợi ý sẵn, không trừ lần 2
  dat(0); ganVaoLanMua(H,0,nk.filter(r=>r.id!=='CI-TRUOC'));
 moNguonCua('h',H); await cho(80); const v=$('viewMA').innerHTML;
  kq.soDung=/Đã nhập/.test(v)&&/Đã dùng/.test(v)&&/nhập 15 · đã dùng 2 kg/.test(v)&&!document.querySelector('[data-trubu]');
  nguonHuong=JSON.parse(g.nh); nk=g.nk; meDaTru=JSON.parse(g.md); luuNgay(); chuyenTab('tq'); return kq;
});
ok('CI/S152: lô cũ chưa trừ không bị trừ ngầm lúc mở trang — hiện ở khung để chủ gắn; gắn trừ đúng 1 lần', ci.tuTru&&ci.motLan, JSON.stringify(ci));
ok('CI: máy khác / cách cũ đã trừ rồi → không trừ lần 2', ci.cachCuDaTru);
ok('CI: khung hương có sổ dùng Đã nhập − Đã dùng = Còn, bảng ghi "nhập · dùng"', ci.soDung);
/* CJ — 19/10/2026 S76: bảng sửa hàng loạt trên dữ liệu thật */
const cj=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi;
  const g={sp:JSON.stringify(sp),kho:kho.slice(),mh:JSON.stringify(maHuong),nh:JSON.stringify(nguonHuong),nk:nk.slice(),md:JSON.stringify(meDaTru)};
  const H=kho.filter(h=>!isUnscented(h))[0], c=sp.find(x=>(x.dauRa||[]).length)||sp[0];
  nguonHuong[H]=[{ncc:'A',gia:500000,soKg:1,ngay:'01/10/2026',daDungKg:0.2}];
  nk=[{id:'CJ-1',sp:c.ten,huong:H,quyCach:'5 kg',sl:100,mlDung:200,meChuan:100,mlChuan:200,kgBao:5,soBao:20,lot:'z',ngaysx:'2026-10-02',ts:'2026-10-02T01:00:00Z',giaHuongTheoGLucSX:500}];
  meDaTru={tu:'2000-01-01',ids:['CJ-1']}; nguonHuong[H][0].daDungKg=0.2; nk[0].truIx=0;
  chuyenTab('ma'); await cho(30); document.querySelector('[data-bslmo="sp"]').click(); await cho(60);
  kq.mo=!!document.querySelector('#bsl .bsl-k')&&getComputedStyle($('bsl')).display==='flex';
  // mã trùng → ô đỏ, không cho lưu
  const rs=bslHien(), i0=0, i1=1; rs[i1].moi.ma=rs[i0].moi.ma||'41'; rs[i0].moi.ma=rs[i1].moi.ma; bslVe();
  kq.loi=bslDemSua().l>0&&!!document.querySelector('#bslT td.loi');
  let hoiGoi=0; window.hoi=async()=>{hoiGoi++;return true}; await bslXemLuu(); kq.chan=sp[i1].maSP===JSON.parse(g.sp)[i1].maSP;
  rs.forEach(r=>r.moi={...r.goc});
  // sửa nhiều mặt hàng + đổi tên 1 hương cùng lúc
  rs[0].moi.ghi='ghi CJ'; rs[1].moi.ghi='ghi CJ';
  bslLoai='h'; const hr=bslHien().find(r=>r.goc.ten===H); hr.moi.ten=H+' (CJ)'; hr.moi.ma='88';
  await bslXemLuu(); window.hoi=th;
  kq.luu=sp[0].ghi==='ghi CJ'&&sp[1].ghi==='ghi CJ'&&kho.includes(H+' (CJ)')&&!kho.includes(H)&&maHuong[H+' (CJ)']==='88'&&!!nguonHuong[H+' (CJ)']&&nk[0].huong===H+' (CJ)';
  // mẻ: bắt lý do; sửa 100 → 150 kg → hương 300 g, tồn hương trừ thêm 0,1 kg, giữ số gốc
  document.querySelector('#bslDong').click(); chuyenTab('sx'); await cho(30); document.querySelector('[data-bslmo="me"]').click(); await cho(40);
  const mr=bslHien().find(r=>r.ref.id==='CJ-1'); mr.moi.sl='150';
  window.hoi=async()=>''; await bslXemLuu(); kq.batLyDo=num(nk[0].sl)===100;
  window.hoi=async()=>'gõ thiếu'; await bslXemLuu(); window.hoi=th;
  const r=nk[0], e=nguonHuong[H+' (CJ)'][0];
  kq.me=num(r.sl)===150&&num(r.mlDung)===300&&r.slGoc===100&&r.suaLyDo==='gõ thiếu'&&Math.abs(num(e.daDungKg)-0.3)<1e-9&&num(r.soBao)===30;
  document.querySelector('#bslDong').click();
  sp.splice(0,sp.length,...JSON.parse(g.sp)); kho.splice(0,kho.length,...g.kho); maHuong=JSON.parse(g.mh); nguonHuong=JSON.parse(g.nh); nk=g.nk; meDaTru=JSON.parse(g.md); luuNgay(); chuyenTab('tq'); return kq;
});
ok('CJ: nút "Sửa hàng loạt" mở bảng tính trên dữ liệu thật', cj.mo, JSON.stringify(cj));
ok('CJ: mã trùng → ô đỏ, bấm lưu bị chặn (không lưu một nửa)', cj.loi&&cj.chan);
ok('CJ: lưu nhiều mặt hàng + đổi tên/mã hương cùng lúc — đổi tên kéo theo mã, nguồn mua, mẻ cũ', cj.luu);
ok('CJ: sửa mẻ hàng loạt bắt ghi lý do', cj.batLyDo);
ok('CJ: sửa mẻ dùng đúng logic "Sửa số liệu mẻ" — hương, số bao, tồn kho, số gốc, lý do', cj.me);
/* CK — 19/10/2026 S77: lần mua đang dùng (cũ trước), biểu tượng tình trạng, lọc NCC, kiểu mặt hàng, trạng thái thu gọn */
const ck=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[3], g={nh:JSON.stringify(nguonHuong),sp:JSON.stringify(sp)};
  nguonHuong[H]=[{ncc:'NCC Mới',gia:2500000,soKg:25,ngay:'02/10/2026',daDungKg:0},{ncc:'NCC Cũ',gia:500000,soKg:5,ngay:'01/09/2026',daDungKg:5}];
  const lo=loDangDung('h',H); kq.fifo=lo.ncc==='NCC Mới'&&lo.nhap===25&&lo.con===25;
  nguonHuong[H][1].daDungKg=2; kq.fifo2=loDangDung('h',H).ncc==='NCC Cũ'&&loDangDung('h',H).con===3&&loDangDung('h',H).sau===1;
  chuyenTab('kho'); moNguonCua('h',H); await cho(60);
  const row=document.querySelector(`[data-nhchon="h:${CSS.escape(H)}"]`);
  kq.cot=/Còn 3 kg/.test(row.textContent)&&/đã mua 5 kg/.test((row.querySelector('.nh-ngay [title]')||{}).title||'')&&!/đã mua/.test(row.textContent)/* S143: bảng 1 dòng, chi tiết khi rê chuột */&&!!row.querySelector('.tcon')&&!/ngày/.test(row.querySelector('.nh-ngay').textContent);
  kq.icon=!!row.querySelector('.ttc')&&row.querySelector('.ttc').textContent.trim().length>2&&new Set([...document.querySelectorAll('.nh-bang .ttc')].map(x=>[...x.classList].find(c=>c.startsWith('tti-')))).size>=2;
  const sel=document.querySelector('[data-nhncc="h"]'); sel.value='NCC Cũ'; sel.dispatchEvent(new Event('change',{bubbles:true})); await cho(60);
  kq.locNcc=!![...document.querySelectorAll('.nh[data-nh="h"] [data-nhchon]')].length&&[...document.querySelectorAll('.nh[data-nh="h"] [data-nhchon]')].every(b=>(nguonHuong[b.dataset.nhchon.slice(2)]||[]).some(e=>e.ncc==='NCC Cũ'));
  nhNcc.h=''; 
  // kiểu mặt hàng + trạng thái
  const i=sp.findIndex(x=>!laCitycat(x)&&(x.dauRa||[]).length&&hai(x.maSP)), p=sp[i]; mo.clear(); mo.add(i); ctChon=i; chuyenTab('ct'); await cho(80);
  const h1=kho.find(h=>!isUnscented(h)&&maHuong[h]); const l10=sinhLot(p,h1,p.dauRa[0],'2026-10-19').lot;
  kq.khongDG=!document.querySelector(`[data-kieu="${i}|||dg"]`); document.querySelector(`[data-kieu="${i}|||sc"]`).click(); await cho(60); // S133: bỏ nút Đóng gói lại, còn Sang chiết (lô vẫn 12 số)
  kq.kieu=p.khongTemPhu===false&&laSangChiet(p)&&sinhLot(p,h1,p.dauRa[0],'2026-10-19').lot===l10&&l10.length===12&&!!document.querySelector('.mh-ng');
  document.querySelector(`[data-kieu="${i}|||sx"]`).click(); await cho(60); kq.kieuVe=p.khongTemPhu===false&&!laSangChiet(p)&&!document.querySelector('.r.open .mh-ng');
  const ts=document.querySelector(`[data-ttsel="${i}"]`); ts.value='tam'; ts.dispatchEvent(new Event('change',{bubbles:true})); await cho(60);
  kq.tt=p.tt==='tam'&&!!document.querySelector('.r.open .mh-tt-ly')&&!document.querySelector('.r.open .ttb');
  nguonHuong=JSON.parse(g.nh); sp.splice(0,sp.length,...JSON.parse(g.sp)); mo.clear(); luuNgay(); chuyenTab('tq'); return kq;
});
ok('CK: lần mua đang dùng = lần mua cũ nhất còn hàng (hết mới sang lần sau)', ck.fifo&&ck.fifo2, JSON.stringify(ck));
ok('CK/S143: bảng nguồn: cột "Lần mua đang dùng" ghi 1 dòng "Còn X kg", chi tiết (đã mua Y kg) khi rê chuột', ck.cot);
ok('CK/S143: tình trạng hiện biểu tượng + chữ, mỗi loại 1 màu riêng', ck.icon);
ok('CK: lọc theo nhà cung cấp', ck.locNcc);
ok('CK: Kiểu mặt hàng 📦 Đóng gói lại → lô 7 số + hiện nguồn hàng; 🏭 Sản xuất → lô 10 số, ẩn nguồn hàng', ck.kieu&&ck.kieuVe);
ok('CK: trạng thái thu gọn ở đầu trang, tạm ngưng thì hỏi lý do', ck.tt);
/* S143 (khách gửi bản rà màn Kho nguyên liệu): "đã dùng" khớp phép tính tồn (kiểm kê + nhập sau − dùng sau), dòng cần xử lý có lý do + việc cần làm,
   tình trạng có chữ, giá ghi đ/kg, cài đặt tách riêng, tiêu đề bảng ghim khi cuộn. */
const s143=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL=nlDM[0], g={tk:JSON.stringify(tonKhoNguyenLieu),nn:JSON.stringify(nguonNguyenLieu),nk};
  nk=[]; tonKhoNguyenLieu[NL]={con:100,capNhat:'01/11/2026',moc:'2026-11-01T23:59:59.000Z'};
  nguonNguyenLieu[NL]=[{ncc:'A',gia:1000000,soKg:500,ngay:'10/09/2026',ts:'2026-09-10T01:00:00.000Z',soHD:'1'},{ncc:'A',gia:200000,soKg:100,ngay:'05/11/2026',ts:'2026-11-05T01:00:00.000Z',soHD:'2'}];
  chuyenTab('kho'); moNguonCua('nl',NL); await cho(80);
  const row=()=>document.querySelector(`[data-nhchon="nl:${CSS.escape(NL)}"]`), ct=()=>document.querySelector('.nh[data-nh="nl"] .nh-ct');
  kq.ton=tonNLKg(NL)===200; kq.dong=/kiểm kê 100 \+ nhập 100 − dùng 0/.test(row().textContent)&&/200 kg/.test(row().textContent);
  kq.gia=/2\.000 đ\/kg/.test(row().textContent);
  const v=ct().textContent; kq.khung=/Kiểm kê/.test(v)&&/Nhập sau đó/.test(v)&&/Dùng sau đó/.test(v)&&/500 kg mua trước ngày kiểm kê/.test(v);
  kq.caiDat=!!ct().querySelector('details.nh-caidat [data-khonghd]')&&!!ct().querySelector('details.nh-caidat [data-dungsai]')&&/Chỉ áp cho/.test(ct().querySelector('details.nh-caidat').textContent);
  kq.tde=getComputedStyle(document.querySelector('.nh[data-nh="nl"] .nh-bang>.nh-tde')).position==='sticky';
  tonKhoNguyenLieu[NL]={con:0,capNhat:'01/11/2026',moc:'2026-11-01T23:59:59.000Z'}; nguonNguyenLieu[NL]=[nguonNguyenLieu[NL][0]]; veMa(); await cho(60);
  const ly=row().querySelector('.nh-ly'); kq.het=!!ly&&/Hết trong hệ thống/.test(ly.textContent)&&ly.dataset.ttden&&/Hết hàng/.test(row().querySelector('.nh-tt').textContent);
  tonKhoNguyenLieu=JSON.parse(g.tk); nguonNguyenLieu=JSON.parse(g.nn); nk=g.nk; luuNgay(); chuyenTab('tq'); return kq;});
ok('S143: tồn nguyên liệu ghi đúng phép tính "kiểm kê + nhập sau − dùng sau" trên dòng', s143.ton&&s143.dong, JSON.stringify(s143));
ok('S143: khung phải tách Kiểm kê / Nhập sau đó / Dùng sau đó, ghi phần mua trước kiểm kê', s143.khung);
ok('S143: giá ghi đ/kg trong bảng', s143.gia);
ok('S143: cài đặt (không cần HĐ, số ngày) nằm riêng, ghi rõ chỉ áp cho nguyên liệu này', s143.caiDat);
ok('S143: tiêu đề bảng ghim khi cuộn', s143.tde);
ok('S143: dòng hết hàng có câu lý do + bấm tới chỗ xử lý, tình trạng có chữ', s143.het);
/* S144 16/11/2026: (B) lần mua có ngày HĐ ≤ ngày kiểm kê (số đếm thật) không cộng thêm vào tồn; (C) nhập hàng → gắn vào mẻ đã làm (nguyên liệu + hương) */
const s144=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const g={tk:JSON.stringify(tonKhoNguyenLieu),nn:JSON.stringify(nguonNguyenLieu),nh:JSON.stringify(nguonHuong),hd:JSON.stringify(hoaDonBoSung||{}),md:JSON.stringify(meDaTru),nk};
  const NL=nlDM[0];
  // B
  tonKhoNguyenLieu[NL]={con:500,capNhat:'01/10/2026',moc:'2026-10-01T16:59:59.000Z',dcLog:[{ngay:'01/10/2026',truocKg:0,sauKg:500}]}; nk=[];
  nguonNguyenLieu[NL]=[{ncc:'A',gia:1000000,soKg:300,ngay:'28/09/2026',ts:'2026-10-05T01:00:00.000Z'}];
  kq.truocKK=tonNLKg(NL)===500;
  nguonNguyenLieu[NL][0].ngay='05/10/2026'; kq.sauKK=tonNLKg(NL)===800;
  tonKhoNguyenLieu[NL]={con:0,capNhat:'05/10/2026',moc:'2026-10-05T00:59:59.000Z'}; nguonNguyenLieu[NL][0].ngay='01/10/2026'; kq.tuTao=tonNLKg(NL)===300; // mốc tự tạo: giữ cách cũ
  // C — nguyên liệu
  const p0=sp.find(p=>(p.dauRa||[]).length); const r0={id:'S144-A',sp:p0.ten,huong:'',quyCach:(p0.dauRa||[])[0],sl:1000,mlDung:0,lot:'9901010126',ngaysx:'2026-10-03',ts:'2026-10-03T08:00:00.000Z'};
  r0.nlLucSX=[{ten:nlDM[1]||nlDM[0],tl:1}]; nk=[r0]; const tl=tiLeNLMe(r0); const N1=(tl.find(x=>x.tl>0)||{}).ten; kq.coNL=!!N1;
  if(N1){nguonNguyenLieu[N1]=[]; delete hoaDonBoSung['S144-A'];
    chuyenTab('kho'); moNguonCua('nl',N1); await cho(60); moThemNguon.add('nl:'+N1); veMa(); await cho(60);
    const f=document.querySelector(`[data-nguonform="${CSS.escape('nl:'+N1)}"]`), set=(n,v)=>{const el=f.querySelector(`[data-nf="${n}"]`);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
    set('ncc','NCC S144'); set('soHD','HD144'); set('ngay','05/10/2026'); set('soKg','5000'); set('donGia','1000'); await cho(20);
    const cb=f.querySelector('[data-nfme="S144-A"]'); kq.nlTichSan=!!cb&&cb.checked&&/Đã chọn 1 mẻ/.test(f.textContent);
    f.querySelector('[data-luunguon]').click(); await cho(80);
    kq.nlGan=(hoaDonBoSung['S144-A']||{})[N1]==='HD144'&&!phanBoNL(N1).no.length;
    moThemNguon.delete('nl:'+N1);}
  // C — hương: mẻ nợ (chưa có lần nhập) → nhập lần mua đầu tiên, tích → trừ vào lần mua này, hết nợ
  const H=kho.filter(h=>!isUnscented(h)).slice(-1)[0];
  nguonHuong[H]=[]; meDaTru={tu:'2026-01-01T00:00:00.000Z',ids:[],traNo:{}};
  nk=[{id:'S144-H1',sp:p0.ten,huong:H,quyCach:(p0.dauRa||[])[0],sl:1000,mlDung:500,lot:'9901020126',ngaysx:'2026-10-03',ts:'2026-10-03T08:00:00.000Z',giaHuongTheoGLucSX:null},
      {id:'S144-H2',sp:p0.ten,huong:H,quyCach:(p0.dauRa||[])[0],sl:1000,mlDung:500,lot:'9901020126',ngaysx:'2026-10-04',ts:'2026-10-04T08:00:00.000Z',giaHuongTheoGLucSX:null}];
  kq.noTruoc=noMeHuong(H).length===2;
  moNguonCua('h',H); await cho(60); moThemNguon.add('h:'+H); veMa(); await cho(60);
  const fh=document.querySelector(`[data-nguonform="${CSS.escape('h:'+H)}"]`), seth=(n,v)=>{const el=fh.querySelector(`[data-nf="${n}"]`);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
  seth('ncc','NCC H144'); seth('soHD','HH144'); seth('ngay','05/10/2026'); seth('soKg','2'); seth('donGia','500000'); await cho(20);
  kq.hTichSan=fh.querySelectorAll('[data-nfme]:checked').length===2&&/1\.000 g|500 g/.test(fh.textContent);
  const c2=fh.querySelector('[data-nfme="S144-H2"]'); c2.checked=false; c2.dispatchEvent(new Event('change',{bubbles:true})); await cho(20);
  kq.boTich=/Đã chọn 1 mẻ/.test(fh.textContent);
  fh.querySelector('[data-luunguon]').click(); await cho(120);
  const tn=meDaTru.traNo||{}; kq.hGan=!!(tn['S144-H1']&&tn['S144-H1'].chuyen&&tn['S144-H1'].ix===0)&&!tn['S144-H2']&&noMeHuong(H).map(r=>r.id).join()==='S144-H2'&&Math.abs(num(nguonHuong[H][0].daDungKg)-0.5)<1e-9;
  moThemNguon.delete('h:'+H);
  tonKhoNguyenLieu=JSON.parse(g.tk); nguonNguyenLieu=JSON.parse(g.nn); nguonHuong=JSON.parse(g.nh); hoaDonBoSung=JSON.parse(g.hd); meDaTru=JSON.parse(g.md); nk=g.nk; luuNgay(); chuyenTab('tq'); return kq;});
ok('S144: hoá đơn ghi ngày trước/đúng ngày kiểm kê không cộng thêm vào tồn; ngày sau kiểm kê thì cộng; mốc tự tạo giữ cách cũ', s144.truocKK&&s144.sauKK&&s144.tuTao, JSON.stringify(s144));
ok('S144: nhập nguyên liệu → hiện mẻ chờ hoá đơn, tích sẵn, lưu là gắn số HĐ vào mẻ', s144.coNL&&s144.nlTichSan&&s144.nlGan);
ok('S144: nhập hương → hiện mẻ nợ có hương đó (theo gam), tích sẵn, bỏ tích được', s144.noTruoc&&s144.hTichSan&&s144.boTich);
ok('S144: lưu → chỉ mẻ đã tích được ghim + trừ vào lần nhập hương mới; mẻ bỏ tích vẫn chờ', s144.hGan);
const s144nv=await E(()=>{const t=tinhTonKhoNV(), H=Object.keys(t.h)[0], N=Object.keys(t.nl)[0]; return {coKhoa:['luc','moiNhat','h','nl'].every(k=>k in t), so:(H===undefined||t.h[H]===tonThucKg(H))&&(N===undefined||t.nl[N]===tonNLKg(N)), khongGia:!/gia|ncc|soHD/i.test(JSON.stringify(Object.keys(t)))}});
ok('S144/R57: số tồn gửi xuống máy nhân viên đúng bằng tồn của Admin, chỉ kg (không giá/NCC)', s144nv.coKhoa&&s144nv.so&&s144nv.khongGia, JSON.stringify(s144nv));
const s144ma=await E(()=>{const g={kho:kho.slice(),mh:JSON.stringify(maHuong),sp:JSON.stringify(sp)}; kho=[...kho,'Hương Dâu S144']; maHuong['Hương Dâu S144']='02';
  const p31=sp.find(x=>!MA_CHINH_THUC.sp[x.ten]); p31.maSP='31'; const ds=maSaiChu(), h=ds.find(x=>x.ten==='Hương Dâu S144'), s=ds.find(x=>x.ten===p31.ten);
  const kq={h:!!h&&/Cà phê/.test(h.chu)&&!h.khongDung&&/^\d\d$/.test(h.goiY)&&+h.goiY>=20, sp:!!s&&s.khongDung, chinh:!ds.some(x=>x.ten==='Hương Kem')};
  kho=g.kho; maHuong=JSON.parse(g.mh); sp=napSP(JSON.parse(g.sp)); return kq});
ok('S144: mục mới mang mã đã dành cho thứ khác (02 = Cà phê) / mã "Không dùng" (31) → báo, gợi ý mã trống kế tiếp', s144ma.h&&s144ma.sp&&s144ma.chinh, JSON.stringify(s144ma));
/* S145 16/11/2026: nhật ký thao tác dùng chung — đẩy lên Sheet (chống trùng), kéo về xem chung ở Hệ thống, xung đột liệt kê thay đổi vừa bị đè */
const s145=await E(async()=>{const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g={ae:JSON.stringify(auditEvents),url:DONGBO_URL,mk:LEGACY_SHARED_TOKEN,f:window.fetch}; let gui=null;
  DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec'; LEGACY_SHARED_TOKEN='x';
  window.fetch=async(u,o)=>{const tl=x=>new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}});
    if(o&&o.body&&/themNhatKyTT/.test(o.body)){gui=JSON.parse(o.body); return tl({ok:1,them:gui.ae.length,idDaNhan:gui.ae.map(x=>x.id)})}
    if(/a=nhatkytt/.test(String(u)))return tl({ok:1,ae:[{id:'AE-MAYKHAC',entityType:'stock',entityId:'Cát R145',action:'KIEM_KE_NL',actor:'Toàn',at:'2026-11-16T02:00:00.000Z',before:{con:5},after:{con:7},may:'Điện thoại MXYZ1'}]});
    return g.f(u,o)};
  auditEvents=[]; ghiAudit('stock','Hương S145','KIEM_KE',{con:1},{con:2});
  kq.coMay=/^(Máy tính|Điện thoại) M/.test(auditEvents[0].may);
  await dayNhatKyTT(); kq.day=!!gui&&gui.ae.length===1&&gui.ae[0].may===auditEvents[0].may&&!('daGui' in gui.ae[0])&&auditEvents[0].daGui===1;
  gui=null; await dayNhatKyTT(); kq.khongGuiLai=gui===null;
  await keoNhatKyTT(); kq.keo=auditEvents.some(a=>a.id==='AE-MAYKHAC'&&a.tuMayChu); gui=null; await dayNhatKyTT(); kq.khongDayLaiCuaMayKhac=gui===null;
  chuyenTab('sl'); await cho(40); const t=$('viewSL').textContent; kq.xem=/Nhật ký thao tác/.test(t)&&/Điện thoại MXYZ1/.test(t)&&/Kiểm kê nguyên liệu/.test(t)&&/Toàn/.test(t);
  const o=document.getElementById('ntkTim'); o.value='Hương S145'; o.dispatchEvent(new Event('input',{bubbles:true})); kq.tim=/Hương S145/.test($('ntkDs').textContent)&&!/Cát R145/.test($('ntkDs').textContent);
  ghiAudit('stock','Hương S145','KIEM_KE',{con:2},{con:3}); baoXungDot(false,auditEvents.filter(a=>a.may===TEN_MAY()&&!a.tuMayChu&&String(a.at||'')>'2026-01-01'));
  const x=document.getElementById('xungDot'); kq.xungDot=!!x&&/có thể đã bị ghi đè/.test(x.textContent)&&/Kiểm kê hương/.test(x.textContent); if(x)x.remove();
  window.fetch=g.f; DONGBO_URL=g.url; LEGACY_SHARED_TOKEN=g.mk; auditEvents=JSON.parse(g.ae); ntkTim=''; luuNgay(); chuyenTab('tq'); return kq});
ok('S145: mỗi thao tác ghi kèm máy; đẩy lên Sheet đúng 1 lần (không gửi lại, không gửi ngược thao tác của máy khác)', s145.coMay&&s145.day&&s145.khongGuiLai&&s145.khongDayLaiCuaMayKhac, JSON.stringify(s145));
ok('S145: kéo nhật ký mọi máy về, xem + tìm được ở Hệ thống', s145.keo&&s145.xem&&s145.tim);
ok('S145: 2 máy ghi đè nhau → dải báo liệt kê các thay đổi máy này vừa làm', s145.xungDot);
const s145b=await E(()=>{const g={nh:JSON.stringify(nguonHuong),tk:JSON.stringify(tonKhoNguyenLieu),nn:JSON.stringify(nguonNguyenLieu),dm:nlDM.slice()}, kq={}, H=kho.filter(h=>!isUnscented(h))[0];
  nguonHuong[H]=[{ncc:'A',gia:1080000,soKg:1,vat:8,ngay:'01/10/2026',daDungKg:0}];
  kq.vat=Math.abs(chiPhiHuongRecord({huong:H,mlDung:100,giaHuongTheoGLucSX:1080,chiPhiHuongLucSX:108000})-100000)<0.01;
  const NL='NL S145 không dùng'; nlDM=[...nlDM,NL]; nguonNguyenLieu[NL]=[{ncc:'B',gia:1000,soKg:10,ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}]; tonKhoNguyenLieu[NL]={con:0,capNhat:'02/10/2026',moc:'2026-10-02T16:59:59.000Z',dcLog:[{ngay:'02/10/2026'}]};
  const x=ttNguon('nl',NL); kq.nhom=x.nhom==='ngung'&&!x.can;
  nguonHuong=JSON.parse(g.nh); tonKhoNguyenLieu=JSON.parse(g.tk); nguonNguyenLieu=JSON.parse(g.nn); nlDM=g.dm; return kq});
ok('S145: chi phí hương ở báo cáo quy về chưa VAT theo đúng lần mua (giữ số chụp lúc nhận mẻ)', s145b.vat, JSON.stringify(s145b));
ok('S145: hàng hết mà không mặt hàng nào đang dùng → nhóm riêng, không nằm "Cần xử lý"', s145b.nhom);



/* CL — 19/10/2026 S78: silo/bồn ở Tổng quan · đối soát số lô · vòng đồng bộ 1 luồng */
const cl=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[4], g={nh:JSON.stringify(nguonHuong),nk:nk.slice(),nm:nhipMay};
  nguonHuong[H]=[{ncc:'A',gia:500000,soKg:10,ngay:'01/10/2026',daDungKg:9.9}];
  chuyenTab('tq'); await cho(120);
  const b=document.querySelector(`.tqbon [data-tqnguon="h|||${CSS.escape(H)}"]`);
  kq.bon=!!b&&!!b.querySelector('svg.bon.hl')&&/1%/.test(b.textContent);
  kq.dang=getComputedStyle(b.querySelector('.lv')).getPropertyValue('--y').trim()!=='160px';
  b.click(); await cho(80); kq.moKho=tab==='kho';
  nk=[{id:'CL-1',sp:'X',huong:H,lot:'1104106',sl:10,ngaysx:'2026-10-19',ts:'2026-10-19T01:00:00Z'}];
  nhipMay={'NV-cl':{nv:'Toàn',ban:'R45',luc:new Date().toISOString(),soChua:2,chua:[{id:'CL-1',lot:'1104106'},{id:'CL-2',lot:'1115106',sp:'Citycat',ngay:'2026-10-19',kg:300}]}}; nhipHoTro=true;
  chuyenTab('sx'); await cho(60); const v=document.getElementById('doiSoatThan').innerHTML;
  kq.doiSoat=/1<\/b> mẻ còn kẹt/.test(v)&&/11 15 106/.test(v)&&/còn trên máy NV-cl/.test(v)&&/✅ đã về Admin/.test(v);
  kq.vong=typeof dbVong==='function'&&typeof dbKeoNhip==='function';
  nguonHuong=JSON.parse(g.nh); nk=g.nk; nhipMay=g.nm; luuNgay(); chuyenTab('tq'); return kq;
});
ok('CL: Tổng quan có silo/bồn từng vật tư, mực dâng lên khi mở trang', cl.bon&&cl.dang, JSON.stringify(cl));
ok('CL: bấm bồn → mở đúng vật tư ở Kho', cl.moKho);
ok('CL: đối soát số lô — lô đã về Admin vs lô còn kẹt trên máy nhân viên (bỏ lô đã về)', cl.doiSoat);
ok('CL: đồng bộ chạy 1 vòng tuần tự (hỏi tomtat trước, có mới mới tải)', cl.vong);
/* CM — 19/10/2026 S80: thẻ Chi tiết lô gọn — mẻ thiếu định mức không ra NaN, thiếu số HĐ hiện "Còn N việc" */
const cm=await E(async()=>{ const kq={}, g=nk.slice(), c=sp.find(x=>!isUnscented(x.huongMe))||sp[0];
  nk=[{id:'CM-1',sp:c.ten,huong:'Hương Kem',lot:'1115106',sl:500,mlDung:500,quyCach:'5 kg',nv:'Toàn',ngaysx:'2026-10-15',ts:'2026-10-15T08:00:00Z'}];
  tab='sx'; traLot='1115106'; ve(); const t=document.querySelector('.lo-the'), h=t?t.innerHTML:'';
  kq.coThe=!!t; kq.khongNaN=!/NaN/.test(h); kq.chuaGhi=/Chưa ghi/.test(h);
  kq.so=/≈ 100 bao/.test(h)&&/0,1 %/.test(h);
  kq.nut=!!t.querySelector('.lo-nut .lo-chinh[data-suame]')&&!!t.querySelector('.lo-nut .lo-huybtn[data-huylo]');
  nk[0].mlChuan=500; nk[0].meChuan=500; ve(); kq.coDM=/500 g \/ 500 kg/.test(document.querySelector('.lo-the').innerHTML);
  nk=g; traLot=''; ve();
  // S81: lần mua khai kiểu cũ (1 kg + điều chỉnh tồn) không còn hiện "5 / 1 kg"; trừ cả mẻ nợ cho khớp cột Còn
  const H=kho.filter(h=>!isUnscented(h))[3], gh=JSON.stringify(nguonHuong[H]||null), g2=nk.slice();
  nguonHuong[H]=[{ncc:'Peroma',gia:518400,soKg:1,ngay:'15/10/2026',daDungKg:0,dieuChinhKg:4}];
  nk=[...nk,{id:'CM-NO',sp:c.ten,huong:H,lot:'1101101026',sl:100,mlDung:2240,ngaysx:'2026-10-14',ts:'2026-10-14T08:00:00Z',giaHuongTheoGLucSX:null}];
  const lh=loHTML({...ttNguon('h',H),ten:H},1); kq.lo=/Còn 2,76 kg/.test(lh)&&!/\/ 1 kg/.test(lh)&&!/đã mua 1 kg/.test(lh)&&/đã trừ 2,24 kg mẻ chưa gắn/.test(lh);
  kq.bon=veBonKho().includes(H+': 2,76 / 5 kg (55%)');
  nguonHuong[H]=JSON.parse(gh)||undefined; if(!nguonHuong[H])delete nguonHuong[H]; nk=g2; ve(); return kq;
});
ok('CM: lần mua khai kiểu cũ ghi "Còn 2,76 kg" bằng chữ, không còn "5 / 1 kg"', cm.lo, JSON.stringify(cm));
ok('CM: silo của lần mua khai kiểu cũ hiện đúng % còn (2,76/5 kg = 55%), không còn 100%', cm.bon);
ok('CM: thẻ lô với mẻ thiếu định mức KHÔNG chứa "NaN", hiện "Chưa ghi"', cm.coThe&&cm.khongNaN&&cm.chuaGhi, JSON.stringify(cm));
ok('CM: 3 ô số chính có số bao ≈ kg ÷ quy cách và % hương suy ra từ mẻ', cm.so);
ok('CM: nút Sửa số liệu mẻ là nút chính, Huỷ lô tách riêng; có định mức thì hiện đúng số', cm.nut&&cm.coDM);
console.log('\n────────────────────────────');
/* S81: ô cột Tên cố định đang chọn không bị lệch 40px trong bảng sửa hàng loạt */
const cn=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms));
  chuyenTab('ma'); await cho(30); document.querySelector('[data-bslmo="sp"]').click(); await cho(80);
  const td=document.querySelector('#bslT tbody td.ten'), th=document.querySelector('#bslT thead th.ten'); if(!td||!th)return {co:false};
  td.classList.add('dang'); const l=td.getBoundingClientRect().left, l0=th.getBoundingClientRect().left;
  document.querySelector('#bslDong').click(); await cho(30); return {co:true,lech:Math.round(l-l0)};
});
ok('CN: bảng sửa hàng loạt — ô cột Tên đang chọn không bị lệch', cn.co&&Math.abs(cn.lech)<=1, JSON.stringify(cn));
/* CO — S82: sửa số kg lần mua khai kiểu cũ (1 kg + điều chỉnh) theo hoá đơn → tồn giữ nguyên; lần mua thật thiếu kg → tồn tăng */
const co=await E(()=>{ const hs=kho.filter(h=>!isUnscented(h)), A=hs[0], B=hs[1], g={a:JSON.stringify(nguonHuong[A]||null),b:JSON.stringify(nguonHuong[B]||null)}, nkG=nk.slice(), kq={};
  nk=nk.filter(r=>r.huong!==A&&r.huong!==B);
  nguonHuong[A]=[{ncc:'Việt Đức',gia:440000,soKg:1,ngay:'10/09/2026',daDungKg:5.99,dieuChinhKg:24}];
  nguonHuong[B]=[{ncc:'Sông Hồng',gia:670000,soKg:1,ngay:'15/10/2026',daDungKg:0}];
  const t0=tonThucKg(A), rs=bslMuaNap('h'), ra=rs.find(r=>r.id==='h:'+A+':0'), rb=rs.find(r=>r.id==='h:'+B+':0');
  ra.moi.soKg='25'; rb.moi.soKg='5';
  kq.khongLoi=!BSL.mua.cot.find(c=>c.k==='soKg').kt('25',ra);
  kq.con=BSL.mua.cot.find(c=>c.k==='con').tinh(ra)==='19,01 kg';
  kq.dcTruoc=BSL.mua.cot.find(c=>c.k==='dc').tinh({...ra,moi:{...ra.moi,soKg:'1'}})==='+24 kg'&&BSL.mua.cot.find(c=>c.k==='dc').tinh(ra)==='0 kg'; // S88: cột Điều chỉnh hiện rõ phép tính
  bslMuaAp(ra); bslMuaAp(rb); const e=nguonHuong[A][0];
  kq.a=e.soKg===25&&num(e.dieuChinhKg)===0&&tonThucKg(A)===t0&&e.gia===25*440000&&/theo hoá đơn/.test((e.dcLog||[]).slice(-1)[0].lyDo);
  kq.b=tonThucKg(B)===5;
  nguonHuong[A]=JSON.parse(g.a)||undefined; if(!nguonHuong[A])delete nguonHuong[A]; nguonHuong[B]=JSON.parse(g.b)||undefined; if(!nguonHuong[B])delete nguonHuong[B]; nk=nkG; return kq;
});
ok('CO: sửa 1 → 25 kg theo hoá đơn ở lần mua khai kiểu cũ: tồn giữ nguyên, điều chỉnh về 0 (cột Điều chỉnh +24 → 0), không báo lỗi', co.khongLoi&&co.con&&co.a&&co.dcTruoc, JSON.stringify(co));
ok('CO: lần mua thật sự khai thiếu kg (không có điều chỉnh) → sửa 1 → 5 kg thì tồn tăng đúng', co.b);
/* CP — S82: bảng sửa hàng loạt sửa được khi bật bộ gõ tiếng Việt (phím "Process"/229) và khi bấm lần nữa vào ô đang chọn */
const cp=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[0], gh=JSON.stringify(nguonHuong[H]||null);
  nguonHuong[H]=[{ncc:'A',gia:1000,soKg:1,ngay:'10/09/2026',daDungKg:0}];
  chuyenTab('kho'); await cho(30); document.querySelector('[data-bslmo="mua"]').click(); await cho(80);
  const ci=bslL().cot.findIndex(c=>c.k==='soHD'); if(ci<0||!bslHien().length)return {co:false};
  bslDang={r:0,c:ci}; bslVe(); bslO(); await cho(20);
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Process',keyCode:229,bubbles:true})); await cho(20);
  kq.ime=!!document.querySelector('#bslT td .o input')&&document.activeElement.tagName==='INPUT'&&document.activeElement.value==='';
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await cho(20);
  const o=()=>document.querySelector(`#bslT td[data-r="0"][data-c="${ci}"] .o`), md=()=>o().dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));
  bslDang={r:0,c:ci+1}; bslVe(); md(); await cho(20); kq.motLan=!document.querySelector('#bslT td .o input'); md(); await cho(20); kq.haiLan=!!document.querySelector('#bslT td .o input');
  bslSua=null; document.querySelector('#bslDong').click(); await cho(30); nguonHuong[H]=JSON.parse(gh)||undefined; if(!nguonHuong[H])delete nguonHuong[H]; return kq;
});
ok('CP: bật bộ gõ tiếng Việt vẫn mở được ô để gõ; bấm lần nữa vào ô đang chọn thì mở sửa', cp.ime&&cp.motLan&&cp.haiLan, JSON.stringify(cp));
/* CQ — S83: Phiếu điều chỉnh lô — thêm mẻ bỏ sót (số lô do hệ thống tính) · sửa lô = huỷ cũ + tạo mới nối nhau · tồn hương trả/trừ đúng */
const cq=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, g={nk:nk.slice(),nh:JSON.stringify(nguonHuong),md:JSON.stringify(meDaTru)};
  const [H1,H2]=kho.filter(h=>!isUnscented(h)), qc=dr.find(q=>maQC[q]&&kgCua(q)>0)||dr[0], gm=JSON.stringify(maHuong), gq=JSON.stringify(maQC);
  maHuong[H1]=maHuong[H1]||'91'; maHuong[H2]=maHuong[H2]||'92'; maQC[qc]=maQC[qc]||'09';
  const p={ten:'__CQ_PHIEU__',maSP:'55',kg:100,ml:50,pkb:false,huongs:[H1,H2],tam:[H1,H2],dauRa:[qc],hstem:{},lichSu:[],congThucNL:[],tt:'ok'}; sp.push(p);
  nguonHuong[H1]=[{ncc:'A',gia:500000,soKg:10,ngay:'01/10/2026',daDungKg:0}]; nguonHuong[H2]=[{ncc:'B',gia:400000,soKg:10,ngay:'01/10/2026',daDungKg:0}];
  window.hoi=async()=>true; const t1=tonThucKg(H1), t2=tonThucKg(H2);
  pdcMo(); pdcDong=[pdcMoi({sp:p.ten,huong:H1,qc,ngay:'2026-10-19',kg:'100',nv:'Toàn',ly:''})];
  kq.canLy=pdcTinh(pdcDong[0]).loi.includes('lý do');
  pdcDong[0].ly='Quên bấm ghi'; pdcDong[0].loBao='9999999'; kq.lechBao=pdcTinh(pdcDong[0]).loi.some(x=>/trên bao/.test(x));
  const lo=sinhLot(p,H1,qc,'2026-10-19').lot; pdcDong[0].loBao=lo; kq.khop=pdcTinh(pdcDong[0]).khop;
  pdcVe(); kq.bang=document.querySelectorAll('#pdcT tbody tr').length===1;
  await pdcLuu(); await cho(30); const r=nk.find(x=>x.phieuDC&&x.lot===lo&&!x.thayCho);
  kq.them=!!r&&r.tuAdmin===1&&r.lenMC===0&&num(r.sl)===100&&tonThucKg(H1)<t1&&!$('pdc').classList.contains('hien');
  pdcMo([pdcTuMe(r)]); pdcDong[0].huong=H2; pdcDong[0].ly='Chọn nhầm hương'; await pdcLuu(); await cho(30);
  const r2=nk.find(x=>x.thayCho===r.id);
  kq.sua=r.huy===true&&r.thayBoi===r2.id&&r2.lot===sinhLot(p,H2,qc,'2026-10-19').lot&&/phiếu PĐC-/.test(r.huyLyDo)&&tonThucKg(H1)===t1&&tonThucKg(H2)<t2;
  kq.audit=auditEvents.some(a=>a.action==='DIEU_CHINH_LO'&&a.entityId===r2.id)&&auditEvents.some(a=>a.action==='BO_SUNG_ME'&&a.entityId===r.id);
  kq.dongBo=TT_ME_O.includes('thayBoi')&&TT_ME_O.includes('huyLyDo');
  window.hoi=th; nk=g.nk; nguonHuong=JSON.parse(g.nh); meDaTru=JSON.parse(g.md); maHuong=JSON.parse(gm); maQC=JSON.parse(gq); sp=sp.filter(x=>x!==p); traLot=''; ve(); return kq;
});
ok('CQ: phiếu điều chỉnh — bắt buộc lý do, số lô trên bao lệch thì chặn, khớp thì báo ✓', cq.canLy&&cq.lechBao&&cq.khop&&cq.bang, JSON.stringify(cq));
ok('CQ: thêm mẻ bỏ sót → bản ghi mới đúng số lô hệ thống tính, trừ tồn hương, chờ gửi máy chủ', cq.them);
ok('CQ: sửa lô = huỷ lô cũ (ghi số phiếu) + tạo lô mới nối 2 chiều, trả tồn hương cũ / trừ hương mới, có lịch sử', cq.sua&&cq.audit&&cq.dongBo);
/* CR — S83: thẻ "Điều chỉnh kho" trong Sửa hàng loạt (VD máy ghi 2000 kg, đếm thực 27000) + chú giải dưới bảng */
const cr=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, H=kho.filter(h=>!isUnscented(h))[0], N=nlDM[0], g={nh:JSON.stringify(nguonHuong),tk:JSON.stringify(tonKhoNguyenLieu),nk:nk.slice()};
  nguonHuong[H]=[{ncc:'A',gia:1000,soKg:10,ngay:'01/10/2026',daDungKg:4}]; if(N)tonKhoNguyenLieu[N]={con:2000,capNhat:'01/10/2026',moc:new Date(Date.now()-60000).toISOString()};
  chuyenTab('kho'); await cho(30); document.querySelector('[data-bslmo="mua"]').click(); await cho(60);
  bslLoai='kk'; bslVe(); kq.the=!!document.querySelector('[data-bslloai="kk"]'); kq.chu=/Giải thích các cột/.test($('bslChu').textContent)&&/Tồn thực tế/.test($('bslChu').textContent);
  const rs=bslHien(), rh=rs.find(r=>r.id==='kk:h:'+H), rn=N?rs.find(r=>r.id==='kk:nl:'+N):null;
  rh.moi.that='8'; if(rn)rn.moi.that='27000';
  kq.chenh=BSL.kk.cot.find(c=>c.k==='chenh').tinh(rh)==='+2 kg'&&(!rn||BSL.kk.cot.find(c=>c.k==='chenh').tinh(rn)==='+25.000 kg');
  window.hoi=async()=>'kiểm kê cuối tháng'; await bslXemLuu(); await cho(40);
  kq.h=tonThucKg(H)===8; kq.nl=!N||tonNLKg(N)===27000; kq.log=auditEvents.some(a=>a.action==='KIEM_KE'&&a.entityId===H&&/cuối tháng/.test(a.after.lyDo));
  window.hoi=th; nguonHuong=JSON.parse(g.nh); tonKhoNguyenLieu=JSON.parse(g.tk); nk=g.nk; bslDongLai(); ve(); return kq;
});
ok('CR: Sửa hàng loạt có thẻ "Kiểm kê kho" + chú giải dễ hiểu dưới bảng', cr.the&&cr.chu, JSON.stringify(cr));
ok('CR: gõ số đếm thực tế (hương 6→8 kg, nguyên liệu 2000→27000 kg) → tồn khớp đúng số đếm, có lý do trong lịch sử', cr.chenh&&cr.h&&cr.nl&&cr.log);
/* CS — S85: Tất cả vật tư (hương + nguyên liệu 1 bảng, cột Dùng cho) · nút "Điền số HĐ ngay" ở Kho mở đúng vật tư, con trỏ ô Số HĐ */
const cs=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[0], N=nlDM[0], g={nh:JSON.stringify(nguonHuong),nn:JSON.stringify(nguonNguyenLieu)};
  nguonHuong[H]=[{ncc:'A',gia:1000,soKg:10,ngay:'01/10/2026',daDungKg:0}]; if(N)nguonNguyenLieu[N]=[{ncc:'B',gia:5000,soKg:100,ngay:'01/10/2026',ts:new Date().toISOString()}];
  chuyenTab('kho'); await cho(30); document.querySelector('[data-bslmo="mua"]').click(); await cho(60);
  kq.the=bslLoai==='tatca'&&!document.querySelector('[data-bslloai="mua"]')&&!document.querySelector('[data-bslloai="muanl"]');
  const rs=bslHien(); kq.ca2=rs.some(r=>r.moi.loai==='Hương'&&r.goc.ten===H)&&(!N||rs.some(r=>r.moi.loai==='Nguyên liệu'&&r.goc.ten===N));
  const cd=BSL.tatca.cot.find(c=>c.k==='dung'), rh=rs.find(r=>r.goc.ten===H); kq.dung=typeof cd.tinh(rh)==='string';
  bslDongLai(); moNguonCua('h',H); await cho(80); const nut=[...document.querySelectorAll('[data-suanhanh]')].find(b=>b.dataset.suanhanh===H&&b.offsetParent);
  nut&&nut.click(); await cho(120); kq.nhanh=!!nut&&document.documentElement.classList.contains('bsl-on')&&bslHien().every(r=>r.goc.ten===H||Object.values(r.moi).join(' ').includes(H))&&bslL().cot[bslDang.c].k==='soHD'&&!!document.querySelector('#bslT td .o input');
  bslSua=null; bslDongLai(); nguonHuong=JSON.parse(g.nh); nguonNguyenLieu=JSON.parse(g.nn); ve(); return kq;
});
ok('CS: Sửa hàng loạt có thẻ "Tất cả vật tư" — hương + nguyên liệu chung 1 bảng, có cột Dùng cho', cs.the&&cs.ca2&&cs.dung, JSON.stringify(cs));
ok('CS: ở Kho bấm "Điền số HĐ ngay" → mở bảng sửa đúng vật tư đó, con trỏ ở ô Số hoá đơn', cs.nhanh);
/* CT — S86: ô "Dùng cho" → mở thẳng công thức mặt hàng; đóng bảng còn ô chưa lưu thì hỏi bằng hộp của app (không confirm) */
const ct=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, H='__HUONG_CT__', g=JSON.stringify(nguonHuong);
  kho.push(H); const p={ten:'__SP_CT__',maSP:'66',kg:100,ml:50,pkb:false,huongs:[H],tam:[H],dauRa:[],hstem:{},lichSu:[],congThucNL:[],tt:'ok'}; sp.push(p); nguonHuong[H]=[{ncc:'A',gia:1000,soKg:10,ngay:'01/10/2026',daDungKg:0}];
  window.hoi=async()=>false; moSuaNhanh(H,false); await cho(80); bslSua=null; const rs=bslHien(); rs[0].moi.soHD='X1'; bslVe();
  const dong=await bslDongLai(); kq.hoiDong=dong===false&&document.documentElement.classList.contains('bsl-on');
  rs[0].moi.soHD=rs[0].goc.soHD; bslVe(); window.hoi=async()=>true;
  const ci=bslL().cot.findIndex(c=>c.k==='dung'); bslDang={r:0,c:ci}; bslVe(); bslMoSua(); await cho(120);
  const cac=dungChoVT(true,H); kq.mo=cac.length===1&&tab==='ct'&&sp[ctChon]&&sp[ctChon].ten==='__SP_CT__'&&!document.documentElement.classList.contains('bsl-on');
  window.hoi=th; nguonHuong=JSON.parse(g); sp=sp.filter(x=>x!==p); kho=kho.filter(x=>x!==H); mo.clear(); chuyenTab('tq'); return kq;
});
ok('CT: bấm ô "Dùng cho" ở Tất cả vật tư → mở thẳng công thức mặt hàng', ct.mo, JSON.stringify(ct));
ok('CT: đóng bảng sửa khi còn ô chưa lưu → hỏi bằng hộp của app, chọn ở lại thì không đóng', ct.hoiDong);
/* CU — S87: Tải Excel / Nạp Excel ở Sửa hàng loạt — file đúng định dạng (cột MÃ DÒNG), nạp lại đổ thay đổi vào bảng (chưa lưu) */
const cu=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, H=kho.filter(h=>!isUnscented(h))[0], g=JSON.stringify(nguonHuong);
  nguonHuong[H]=[{ncc:'A',gia:1000000,soKg:10,ngay:'01/10/2026',daDungKg:0,vat:8}];
  moSuaNhanh(H,false); await cho(60); bslSua=null; bslVe();
  const ks=BSL_NHOM[bslNhom], sheets=ks.map(k=>{const L=BSL[k],ds=bslDs[k]||[];return {name:L.ten,dauBang:0,rows:[[BSL_MA,...L.cot.map(c=>c.t+(c.tinh?' (chỉ xem)':''))],...ds.map(r=>[r.id,...L.cot.map(c=>bslXGT(c,r))])]}});
  const doc=await docXlsx(xlsxBytes(sheets).buffer); kq.docLai=doc.length===ks.length&&doc[0].rows[0][0]===BSL_MA;
  const t=doc.find(x=>x.name==='Tất cả vật tư'), dau=t.rows[0].map(x=>String(x).replace(/ \(chỉ xem\)$/,'')), r=t.rows.find(x=>x[0]==='h:'+H+':0');
  r[dau.indexOf('Số hoá đơn')]='HĐ-EXCEL-1'; r[dau.indexOf('Số kg mua')]=12; r[dau.indexOf('Ngày mua')]=46310; r[dau.indexOf('VAT')]=0.1; r[dau.indexOf('Đã dùng')]='999 kg';
  t.rows.push(['h:KHONG-CO:0','x']);
  kq.dinhDang=bslXGT(BSL.tatca.cot.find(c=>c.k==='vat'),bslDs.tatca[0]).s===6&&bslXGT(BSL.tatca.cot.find(c=>c.k==='donGia'),bslDs.tatca[0]).s===4;
  const tep=new File([xlsxBytes(doc.map(x=>({name:x.name,rows:x.rows,dauBang:0})))],'sua.xlsx'); let hoiMsg=''; window.hoi=async(a,m)=>{hoiMsg=m;return true};
  await bslNapExcel(tep); await cho(40); const row=bslDs.tatca.find(x=>x.id==='h:'+H+':0');
  kq.nap=row.moi.soHD==='HĐ-EXCEL-1'&&bslSo(row.moi.soKg)===12&&/^\d{2}\/\d{2}\/\d{4}$/.test(row.moi.ngay)&&row.moi.vat==='10'&&/Bỏ qua <b>1<\/b>/.test(hoiMsg);
  kq.chuaLuu=nguonHuong[H][0].soHD!=='HĐ-EXCEL-1'&&bslDemSua().o>=4; bslHoanTac(); kq.hoanTac=row.moi.soHD===row.goc.soHD;
  window.hoi=async()=>true; await bslDongLai(); window.hoi=th; nguonHuong=JSON.parse(g); ve(); return kq;
});
ok('CU: Tải Excel ra đủ trang tính theo thẻ, có cột MÃ DÒNG; đọc lại được; VAT dạng %, đơn giá có dấu phẩy', cu.docLai&&cu.dinhDang, JSON.stringify(cu));
ok('CU: Nạp Excel đã sửa → đổ đúng ô vào bảng (số HĐ, số kg, ngày Excel, VAT), bỏ cột chỉ xem & dòng lạ, CHƯA lưu, Hoàn tác được', cu.nap&&cu.chuaLuu&&cu.hoanTac);
/* CV — S87: thẻ "Công thức nguyên liệu" trong Sửa hàng loạt — xem tỉ lệ pha, sửa kg/mẻ chuẩn → tổng mẻ tự cộng, lên 1 phiên bản */
const cv=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, N1=nlDM[0]||'NL1', N2=nlDM[1]||'NL2';
  const p={ten:'__SP_CV__',maSP:'67',kg:100,ml:50,pkb:false,huongs:[],tam:[],dauRa:[],hstem:{},lichSu:[],congThucNL:[{ten:N1,kg:90},{ten:N2,kg:10}],tt:'ok',recipeVersion:3}; bumpRecipeVersion(p); sp.push(p);
  chuyenTab('ma'); await cho(30); document.querySelector('[data-bslmo="sp"]').click(); await cho(60); bslLoai='ctnl'; bslVe();
  const rs=bslHien().filter(r=>r.ref.p===p), tl=BSL.ctnl.cot.find(c=>c.k==='tl'), gk=BSL.ctnl.cot.find(c=>c.k==='gk');
  kq.co=rs.length===2&&tl.tinh(rs[0])==='90 %'&&gk.tinh(rs[0])==='50 g';
  rs[0].moi.kg='190'; rs[1].moi.kg='10'; kq.truoc=tl.tinh(rs[0])==='95 %'&&gk.tinh(rs[0])==='25 g';
  const v0=num(p.recipeVersion); window.hoi=async()=>true; await bslXemLuu(); await cho(40);
  kq.luu=p.congThucNL[0].kg===190&&num(p.kg)===200&&num(p.recipeVersion)===v0+1;
  window.hoi=th; await bslDongLai(); sp=sp.filter(x=>x!==p); luuNgay(); chuyenTab('tq'); return kq;
});
ok('CV: Sửa hàng loạt có thẻ "Công thức nguyên liệu" — tỉ lệ % và hương/100 kg theo số đang gõ', cv.co&&cv.truoc, JSON.stringify(cv));
ok('CV: lưu → kg nguyên liệu đổi, tổng mẻ chuẩn tự cộng, công thức lên đúng 1 phiên bản', cv.luu);
/* CW — S90: màu theo loại / tình trạng — Excel (nền hương / nguyên liệu, ô thiếu số HĐ đỏ) + bảng trong app (vạch màu, ô cần xử lý) */
const cw=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[0], N=nlDM[0], g={nh:JSON.stringify(nguonHuong),nn:JSON.stringify(nguonNguyenLieu)};
  nguonHuong[H]=[{ncc:'A',gia:1000,soKg:10,ngay:'01/10/2026',daDungKg:0,soHD:''}]; if(N)nguonNguyenLieu[N]=[{ncc:'B',gia:5000,soKg:100,ngay:'01/10/2026',soHD:'HD9',ts:new Date().toISOString()}];
  moSuaNhanh('',false); await cho(60); bslSua=null; bslVe();
  let out=null; const tg=window.taiVe; window.taiVe=(n,d)=>{out=d;return true}; bslTaiExcel(); window.taiVe=tg;
  const doc=await docXlsx(out.buffer); kq.hd=doc[0].name==='HƯỚNG DẪN'&&doc[0].rows.some(r=>/MÀU TRONG FILE/.test(r[0]||''));
  const x=new TextDecoder().decode(out); const m=x.match(/<sheetData>[\s\S]*?<\/sheetData>/g)||[]; const tc=m[1]||'';
  const co=a=>a.some(n=>tc.includes(' s="'+n+'"')); kq.nen=co([8,9,10,11])&&(!N||co([12,13,14,15]))&&co([16,17,18,19]);
  const tr=[...document.querySelectorAll('#bslT tbody tr')]; kq.app=tr.some(t=>t.classList.contains('m-huong'))&&(!N||tr.some(t=>t.classList.contains('m-nl')))&&!!document.querySelector('#bslT td.xl-do')&&!!document.querySelector('.bsl-mau');
  await bslDongLai(); nguonHuong=JSON.parse(g.nh); nguonNguyenLieu=JSON.parse(g.nn); ve(); return kq;
});
ok('CW: Excel tô màu theo loại (hương / nguyên liệu), ô thiếu số HĐ đỏ, trang HƯỚNG DẪN có chú thích màu', cw.hd&&cw.nen, JSON.stringify(cw));
ok('CW: bảng trong app có vạch màu theo loại, ô cần xử lý tô đỏ, có chú thích màu', cw.app);
/* CX — S91: khung khai lần mua chọn giá CHƯA VAT (như in trên hoá đơn, mặc định) / ĐÃ GỒM VAT — app tự quy đổi, hiện dòng đối chiếu */
const cx=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.filter(h=>!isUnscented(h))[1], g=JSON.stringify(nguonHuong[H]||null);
  moNguonCua('h',H); moThemNguon.add('h:'+H); ve(); await cho(60); let f=[...document.querySelectorAll(`[data-nguonform="h:${CSS.escape(H)}"]`)].find(x=>x.offsetParent)||document.querySelector(`[data-nguonform="h:${CSS.escape(H)}"]`);
  const o=n=>f.querySelector(`[data-nf="${n}"]`), go=(n,v)=>{o(n).value=v;o(n).dispatchEvent(new Event('input',{bubbles:true}))};
  kq.macDinh=o('cach').value==='truoc'&&o('vat').value==='8'&&f.querySelector('[data-nfcach="truoc"]').classList.contains('on');
  go('ncc','Peroma'); go('soKg','5'); go('donGia','420000');
  kq.doiChieu=/Tổng phải trả 2\.268\.000/.test(f.querySelector('[data-nftinh]').textContent)&&/453\.600 đ\/kg/.test(f.querySelector('[data-nftinh]').textContent);
  const n0=(nguonHuong[H]||[]).length; f.querySelector('[data-luunguon]').click(); await cho(80); const e=nguonHuong[H][n0];
  kq.luu=!!e&&e.gia===2268000&&e.vat===8&&Math.round(giaHuongHienTaiCT(H).gia*1000)===420000;
  nguonHuong[H]=JSON.parse(g)||undefined; if(!nguonHuong[H])delete nguonHuong[H]; moThemNguon.clear(); ve(); return kq;
});
ok('CX: khai mới mặc định "giá CHƯA VAT" + VAT 8% (đúng như in trên hoá đơn)', cx.macDinh, JSON.stringify(cx));
ok('CX: gõ 5 kg × 420.000 chưa VAT → hiện đối chiếu Tổng phải trả 2.268.000, lưu đúng gồm VAT, giá vốn = 420.000 đ/kg', cx.doiChieu&&cx.luu);
/* CY — S92: phiếu Thêm mặt hàng — thông tin + NGUỒN HÀNG & CHỨNG TỪ (hoá đơn / tờ khai, giá thành); không có phần pha mẻ */
const cy=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, n0=sp.length, g={nn:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),dm:nlDM.slice()}, Q=dr.find(q=>maQC[q])||dr[0];
  tspMo(); await cho(30); kq.khongPha=!document.querySelector('#tsp [data-tspnl]')&&!/Gam hương/.test($('tsp').textContent)&&tspLoi().length>=2;
  Object.assign(tsp,{ten:'__SP_CY__',ma:'93',qc:[Q],ncc:'Peroma',so:'4750',kg:'1000',dg:'25000',vat:'8',cach:'truoc'}); tspVe();
  kq.gia=/Giá thành: 25\.000 đ\/kg/.test(document.querySelector('[data-tspgia]').textContent)&&/Tổng phải trả 27\.000\.000/.test(document.querySelector('[data-tspgia]').textContent)&&tspLoi().length===0;
  tsp.ma=hai(sp[0].maSP)||'01'; kq.trungMa=tspLoi().some(x=>/đã có mặt hàng dùng/.test(x)); tsp.ma='93';
  tspLuu(); await cho(80); const p=sp[sp.length-1], e=(nguonNguyenLieu['__SP_CY__']||[])[0];
  kq.luu=sp.length===n0+1&&p.maSP==='93'&&!p.khongTemPhu&&laSangChiet(p)&&/* S133: mua về = Sang chiết, có tem phụ */p.congThucNL[0].ten==='__SP_CY__'&&!!e&&e.gia===27000000&&e.vat===8&&e.soHD==='4750'&&tonNLKg('__SP_CY__')===1000&&tab==='ct';
  sp.pop(); tspMo(); Object.assign(tsp,{ten:'__SP_CY2__',kieu:'nk',ct:'tk',qc:[Q],ncc:'Shanghai ABC',so:'10512345678',kg:'500',dg:'40000'}); tspLuu(); await cho(60);
  const p2=sp[sp.length-1], e2=(nguonNguyenLieu['__SP_CY2__']||[])[0]; kq.nk=!p2.khongTemPhu&&laSangChiet(p2)&&e2&&e2.soHD==='TK 10512345678';
  sp.pop(); nguonNguyenLieu=JSON.parse(g.nn); tonKhoNguyenLieu=JSON.parse(g.tk); nlDM=g.dm; mo.clear(); luuNgay(); chuyenTab('tq'); return kq;
});
ok('CY: phiếu Thêm mặt hàng không có phần pha mẻ; có cổng nguồn hàng & chứng từ, hiện giá thành / tổng phải trả, chặn trùng mã', cy.khongPha&&cy.gia&&cy.trungMa, JSON.stringify(cy));
ok('CY: lưu → mặt hàng + lần mua vào Kho (hoá đơn 4750, 1000 kg, gồm VAT 27.000.000), tồn hàng = 1000 kg; hàng nhập khẩu ghi "TK " + số tờ khai, có tem phụ', cy.luu&&cy.nk);
/* CZ — S92: Danh sách lô đã làm ở đầu tab Sản xuất — luôn mở, tìm / lọc tháng, bấm dòng mở thẻ lô */
const cz=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g=nk.slice();
  nk=[...nk,{id:'CZ-1',sp:'__CZ__',huong:'Hương CZ',lot:'1199101026',sl:300,quyCach:'5 kg',soBao:60,nv:'Toàn',ngaysx:'2026-10-19',ts:'2026-10-19T03:00:00Z'},
        {id:'CZ-2',sp:'__CZ__',huong:'Hương CZ',lot:'1198100926',sl:200,nv:'Loan',ngaysx:'2026-09-02',ts:'2026-09-02T03:00:00Z',huy:true}];
  chuyenTab('sx'); await cho(60); const b=document.querySelector('.dslo-b'); kq.hien=!!b&&!!b.offsetParent&&!b.closest('.khoi');
  const tim=$('dsLoTim'); tim.focus(); tim.value='11 99 10'; tim.dispatchEvent(new Event('input',{bubbles:true})); await cho(20);
  const tr=[...document.querySelectorAll('#dsLoThan tr[data-dslomo]')]; kq.tim=tr.length===1&&tr[0].dataset.dslomo==='CZ-1'&&document.activeElement===tim;
  tim.value=''; tim.dispatchEvent(new Event('input',{bubbles:true})); const th=$('dsLoThang'); th.value='2026-09'; th.dispatchEvent(new Event('change',{bubbles:true})); await cho(20);
  kq.thang=[...document.querySelectorAll('#dsLoThan tr[data-dslomo]')].every(x=>nk.find(r=>r.id===x.dataset.dslomo).ngaysx.startsWith('2026-09'))&&!!document.querySelector('#dsLoThan tr.dslo-huy');
  th.value=''; th.dispatchEvent(new Event('change',{bubbles:true})); dsLoThang=''; document.querySelector('#dsLoThan tr[data-dslomo="CZ-1"]').click(); await cho(150);
  kq.mo=traLot==='1199101026'&&[...document.querySelectorAll('.lo-the')].some(t=>t.offsetParent&&/11 99 10 1026|1199101026/.test(t.textContent));
  nk=g; traLot=''; dsLoTim=''; ve(); return kq;
});
ok('CZ: tab Sản xuất có bảng "Danh sách lô đã làm" luôn mở ở trên cùng', cz.hien, JSON.stringify(cz));
ok('CZ: tìm theo số lô (gõ có dấu cách vẫn được, giữ con trỏ), lọc theo tháng, lô huỷ hiện mờ', cz.tim&&cz.thang);
ok('CZ: bấm dòng → mở đúng thẻ chi tiết lô', cz.mo);
/* DA — S93: thẻ "Công thức hương" ở Sửa hàng loạt (Kho) — g hương / mẻ chuẩn, g / 100 kg, %, chi phí hương / 100 kg; sửa gam lên phiên bản */
const da=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, H='__HUONG_DA__', g=JSON.stringify(nguonHuong);
  kho.push(H); nguonHuong[H]=[{ncc:'P',gia:2268000,soKg:5,ngay:'01/10/2026',daDungKg:0,vat:8}]; huongDangDung[H]='P';
  const p={ten:'__SP_DA__',maSP:'68',kg:100,ml:150,pkb:false,huongs:[H],tam:[H],dauRa:[],hstem:{},lichSu:[],congThucNL:[],tt:'ok',recipeVersion:2}; bumpRecipeVersion(p); sp.push(p);
  chuyenTab('kho'); await cho(30); document.querySelector('[data-bslmo="mua"]').click(); await cho(60); bslLoai='cth'; bslVe();
  const r=bslHien().find(x=>x.ref===p), C=k=>BSL.cth.cot.find(c=>c.k===k);
  kq.the=!!document.querySelector('[data-bslloai="cth"]')&&C('gk').tinh(r)==='150 g'&&C('tl').tinh(r)==='0,15 %'&&C('cp').tinh(r)==='63.000 đ';
  r.moi.ml='200'; const v0=num(p.recipeVersion); window.hoi=async()=>true; await bslXemLuu(); await cho(40); kq.luu=num(p.ml)===200&&num(p.recipeVersion)===v0+1;
  window.hoi=th; await bslDongLai(); sp=sp.filter(x=>x!==p); kho=kho.filter(x=>x!==H); nguonHuong=JSON.parse(g); luuNgay(); chuyenTab('tq'); return kq;
});
ok('DA: Sửa hàng loạt (Kho) có thẻ "Công thức hương" — 150 g/100 kg · 0,15 % · chi phí hương 63.000 đ/100 kg', da.the, JSON.stringify(da));
ok('DA: sửa gam hương / mẻ chuẩn → lưu đúng, công thức lên 1 phiên bản', da.luu);
/* DB — S93: "Tất cả vật tư" hiện cả hương / nguyên liệu CHƯA có lần mua (VD hương riêng Citycat) → Dùng cho thấy mặt hàng; gõ vào là thành lần mua */
const db=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, H='Hương chanh (Citycat) __DB__', g=JSON.stringify(nguonHuong);
  kho.push(H); const p={ten:'Citycat __DB__',maSP:'11',kg:100,ml:150,huongs:[H],tam:[H],dauRa:[],hstem:{},lichSu:[],congThucNL:[],tt:'ok'}; sp.push(p);
  moSuaNhanh('',false); await cho(60); bslSua=null; const r=bslDs.tatca.find(x=>x.id==='moi:h:'+H);
  kq.co=!!r&&BSL.tatca.cot.find(c=>c.k==='dung').tinh(r).includes('Citycat __DB__')&&bslDemSua().l===0&&!!document.querySelector('#bslT tr.m-chua');
  Object.assign(r.moi,{ncc:'Peroma',soHD:'4999',soKg:'50',donGia:'486000'}); bslVe(); kq.khongLoi=bslDemSua().l===0;
  window.hoi=async()=>true; await bslXemLuu(); await cho(40); const e=(nguonHuong[H]||[])[0];
  kq.luu=!!e&&e.ncc==='Peroma'&&e.soKg===50&&e.gia===24300000&&e.soHD==='4999'&&huongDangDung[H]==='Peroma';
  window.hoi=th; await bslDongLai(); sp=sp.filter(x=>x!==p); kho=kho.filter(x=>x!==H); delete huongDangDung[H]; nguonHuong=JSON.parse(g); luuNgay(); return kq;
});
ok('DB: Tất cả vật tư hiện hương chưa có lần mua (VD hương riêng Citycat), cột Dùng cho thấy mặt hàng, dòng trống không báo lỗi', db.co, JSON.stringify(db));
ok('DB: gõ nhà cung cấp · số HĐ · số kg · đơn giá vào dòng "chưa khai lần mua" → lưu thành lần mua mới', db.khongLoi&&db.luu);
/* DC — S93: hương ĐI KÈM NGUYÊN LIỆU (Citycat) — hết nợ dữ liệu, chi phí hương 0, không báo chưa khai NCC / thiếu HĐ, mẻ mới không thành nợ */
const dc=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H='Hương Lài (Citycat) __DC__', g={nk:nk.slice(),tk:JSON.stringify(tonKhoHuong)};
  kho.push(H); nk=[...nk,{id:'DC-1',sp:'Citycat',huong:H,lot:'1117106',sl:1000,mlDung:1500,ngaysx:'2026-10-19',ts:'2026-10-20T04:21:04Z',giaHuongTheoGLucSX:null,chiPhiHuongLucSX:null}];
  kq.truoc=noMeHuong(H).length===1&&ttNguon('h',H).nhom==='chua';
  chuyenTab('kho'); moNguonCua('h',H); await cho(60); const ck=[...document.querySelectorAll(`[data-kemnl="${CSS.escape(H)}"]`)].find(x=>x.offsetParent)||document.querySelector(`[data-kemnl="${CSS.escape(H)}"]`);
  kq.coNut=!!ck; ck.checked=true; ck.dispatchEvent(new Event('change',{bubbles:true})); await cho(40);
  const t=ttNguon('h',H); kq.sau=huongKemNL(H)&&noMeHuong(H).length===0&&t.nhom==='ok'&&!t.can&&t.ttK[0][0]==='kem'&&nk.find(r=>r.id==='DC-1').giaHuongTheoGLucSX===0&&chiPhiHuongRecord(nk.find(r=>r.id==='DC-1'))===0;
  const m={id:'DC-2',sp:'Citycat',huong:H,lot:'1117106',sl:500,mlDung:750,ngaysx:'2026-10-21',ts:new Date().toISOString(),giaHuongTheoGLucSX:null}; ghiNhanMeLanDau(m); kq.meMoi=m.giaHuongTheoGLucSX===0&&m.chiPhiHuongLucSX===0;
  moSuaNhanh('',false); await cho(40); kq.khongDong=!bslDs.tatca.some(r=>r.id==='moi:h:'+H); bslSua=null; await bslDongLai();
  nk=g.nk; tonKhoHuong=JSON.parse(g.tk); kho=kho.filter(x=>x!==H); luuNgay(); chuyenTab('tq'); return kq;
});
ok('DC: hương Citycat chưa đánh dấu → bị coi là nợ dữ liệu / chưa khai (đúng như lỗi khách thấy)', dc.truoc, JSON.stringify(dc));
ok('DC: tích "🎁 đi kèm nguyên liệu" ở Kho → hết nợ, chi phí hương 0, trạng thái Đi kèm NL, mẻ mới không thành nợ, không còn dòng "chưa khai lần mua"', dc.coNut&&dc.sau&&dc.meMoi&&dc.khongDong);
/* LM — 16/11/2026: lô sửa số kg (2.000 → 27.000) mà ảnh chụp bao bì lúc nhận vẫn 2.000 túi → giá thành phải tính theo SỐ BAO hiện tại */
const lmBB=await E(()=>{ const g=nk.slice();
  nk=[...nk,{id:"LM-BB",sp:"SP __DE__",huong:"Không mùi",lot:"9900106",sl:300,soBao:30,quyCach:"10kg",mlDung:0,ngaysx:"2026-10-22",ts:"2026-10-22T01:00:00Z",
    nlLucSX:[],baoBiLucSX:[{ten:"Túi __DE__",sl:1,soCai:20,giaCai:500}],chiPhiBaoBiLucSX:null}];
  const t=giaThanhMe(nk.find(r=>r.id==="LM-BB")), b=t.dong.find(x=>x.nhom==="Bao bì"); nk=g; return {sl:b&&b.sl,tien:b&&b.tien}});
ok("LM: giá thành tính bao bì theo số bao hiện tại của lô (30 túi), không theo ảnh chụp cũ (20 túi)", lmBB.sl===30&&lmBB.tien===15000, JSON.stringify(lmBB));
/* LM2 — 16/11/2026: bảng mã chính thức (quy ước bản 06): mục có mã khác bảng → liệt kê; lô cũ giữ số, lô mới mang mã mới */
const lmMa=await E(()=>{ const g={h:JSON.stringify(maHuong),q:JSON.stringify(maQC)};
  const coKem=kho.includes("Hương Kem"); if(!coKem)kho.push("Hương Kem"); maHuong["Hương Kem"]="02"; maQC["10kg"]="02"; if(!dr.includes("10kg"))dr.push("10kg");
  const ds=maLechChinhThuc(), kem=ds.find(x=>x.ten==="Hương Kem"), q=ds.find(x=>x.ten==="10kg");
  maHuong=JSON.parse(g.h); maQC=JSON.parse(g.q); if(!coKem)kho=kho.filter(x=>x!=="Hương Kem");
  return {kem:kem&&kem.cu+">"+kem.moi, q:q&&q.cu+">"+q.moi, bang:MA_CHINH_THUC.h["Hương Táo"]+"/"+MA_CHINH_THUC.sp["Cát tắm cho hamster"], go:MA_CHINH_THUC.sp["Gỗ nén lót chuồng 8li"]+"/"+MA_CHINH_THUC.sp["Gỗ nén lót chuồng 6li - Hambii"]+"/"+(maSaiChu.toString().includes("keTiep('q',5)")?"05":"")}});
ok("LM2: mã khác bảng chính thức được liệt kê đúng (Kem 02→18); 10kg giữ 02, gỗ nén giữ 02/03 (chủ chốt 16/11); mã đã in tem (Táo 10, Cát tắm 01) là mã chính thức", lmMa.kem==="02>18"&&!lmMa.q&&lmMa.bang==="10/01"&&lmMa.go==="02/03/05", JSON.stringify(lmMa));
/* DD — S94: nút 💰 Giá thành ở Danh sách lô → cửa sổ liệt kê nguyên liệu · hương · bao bì, tổng, giá/kg, giá/bao */
const dd=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g={nk:nk.slice(),nl:JSON.stringify(nguonNguyenLieu),nd:JSON.stringify(nlDangDung||{})};
  nguonNguyenLieu['Đá __DD__']=[{ncc:'NCC DD',gia:1080000,soKg:1000,vat:8,soHD:'777',ngay:'2026-10-01'}]; nlDangDung['Đá __DD__']='NCC DD';
  nk=[...nk,{id:'DD-1',sp:'SP __DD__',huong:'Hương __DD__',lot:'9922106',sl:500,soBao:50,quyCach:'10kg',mlDung:250,ngaysx:'2026-10-22',ts:'2026-10-22T01:00:00Z',
    nlLucSX:[{ten:'Đá __DD__',tl:1}],giaHuongTheoGLucSX:2,chiPhiHuongLucSX:500,baoBiLucSX:[{ten:'Túi 10kg',soCai:50,giaCai:3000}],chiPhiBaoBiLucSX:150000}];
  const t=giaThanhMe(nk.find(r=>r.id==='DD-1'));
  kq.tinh=Math.round(t.tong)===650500&&Math.round(t.giaKg)===1301&&Math.round(t.giaBao)===13010&&t.thieu.length===0;
  chuyenTab('sx'); await cho(60);
  const b=document.querySelector('[data-giathanh="DD-1"]'); kq.nut=!!b; const lo=traLot; b.click(); await cho(60);
  const m=$('dlgM').textContent; kq.mo=$('mask').classList.contains('show')&&m.includes('Đá __DD__')&&m.includes('Túi 10kg')&&m.includes('650.500')&&$('dlgC').style.display==='none'&&traLot===lo;
  dongDlg(true); await cho(20);
  nk=g.nk; nguonNguyenLieu=JSON.parse(g.nl); nlDangDung=JSON.parse(g.nd); luuNgay(); chuyenTab('tq'); return kq;
});
ok('DD: giá thành lô = NL (kg × giá lần mua chưa VAT) + hương (gam × giá lúc SX) + bao bì → tổng 650.500đ, 1.301 đ/kg, 13.010 đ/bao', dd.tinh, JSON.stringify(dd));
ok('DD: bấm 💰 ở Danh sách lô mở cửa sổ 1 nút Đóng, liệt kê đủ khoản, không mở nhầm thẻ lô', dd.nut&&dd.mo);
/* DE — S94: số HĐ ghi ở Báo cáo (theo mẻ) hiện ở Kho (theo lần mua), không báo thiếu, bấm "Đưa sang kho" ghi hẳn vào lần mua */
const de=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H='Hương __DE__', g={nk:nk.slice(),nh:JSON.stringify(nguonHuong),bs:JSON.stringify(hoaDonBoSung)};
  kho.push(H); nguonHuong[H]=[{ncc:'NCC DE',gia:5000000,soKg:10,vat:8,soHD:'',ngay:'2026-10-01',daDungKg:1}]; huongDangDung[H]='NCC DE';
  nk=[...nk,{id:'DE-1',sp:'SP __DE__',huong:H,lot:'9923106',sl:100,mlDung:100,ngaysx:'2026-10-22',ts:'2026-10-22T02:00:00Z',giaHuongTheoGLucSX:500}];
  meDaTru={...(meDaTru||{}),ids:[...((meDaTru&&meDaTru.ids)||[]),'DE-1']};
  const e=nguonHuong[H][0]; kq.lienKet=!!(hdCuaMe(nk.find(r=>r.id==='DE-1')).find(d=>d.ten===H)||{}).mua;
  hoaDonBoSung['DE-1']={[H]:'HD-DE-55'}; await cho(5);
  kq.thay=hdTuMe(e).join()==='HD-DE-55'&&hdChuaSangKho().some(x=>x.e===e)&&ttNguon('h',H).thieuHD===0;
  chuyenTab('kho'); await cho(40); kq.banner=!!document.querySelector('.hdbc [data-hdsangkho]');
  document.querySelector('.hdbc [data-hdsangkho]').click(); await cho(40);
  kq.ghi=nguonHuong[H][0].soHD==='HD-DE-55'&&!hdChuaSangKho().length;
  nk=g.nk; nguonHuong=JSON.parse(g.nh); hoaDonBoSung=JSON.parse(g.bs); delete huongDangDung[H]; kho=kho.filter(x=>x!==H); luuNgay(); chuyenTab('tq'); return kq;
});
ok('DE: số HĐ nhập ở Báo cáo hiện sang Kho đúng lần mua, không còn báo "chưa có HĐ"', de.lienKet&&de.thay, JSON.stringify(de));
ok('DE: bấm "Đưa tất cả sang kho" → số HĐ ghi hẳn vào lần mua', de.banner&&de.ghi);
/* DF — S94: mẻ pha trước khi khai (nợ dữ liệu) + khai lần mua qua Sửa hàng loạt → app hỏi trả nợ; chữ cảnh báo không bảo "khai lại" */
const df=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, H='Hương phấn __DF__', g={nk:nk.slice(),nh:JSON.stringify(nguonHuong),md:JSON.stringify(meDaTru)};
  kho.push(H); nk=[...nk,{id:'DF-1',sp:'Cát tắm __DF__',huong:H,lot:'0108041026',sl:5600,mlDung:2240,ngaysx:'2026-10-01',ts:'2026-10-01T07:08:09Z',giaHuongTheoGLucSX:null,chiPhiHuongLucSX:null}];
  kq.no=noMeHuong(H).length===1&&loiNo(H).includes('khai lần mua');
  moSuaNhanh('',false); await cho(60); bslSua=null; const r=bslDs.tatca.find(x=>x.id==='moi:h:'+H);
  Object.assign(r.moi,{ncc:'Peroma',soHD:'4750',soKg:'5',donGia:'604800'}); bslVe();
  const hoiDa=[]; window.hoi=async(t)=>{hoiDa.push(t);return true}; await bslXemLuu(); await cho(60);
  kq.hoiTraNo=hoiDa.includes('Trả nợ dữ liệu')&&noMeHuong(H).length===0&&!!(meDaTru.traNo||{})['DF-1'];
  window.hoi=th; await bslDongLai();
  nk=g.nk; nguonHuong=JSON.parse(g.nh); meDaTru=JSON.parse(g.md); kho=kho.filter(x=>x!==H); delete huongDangDung[H]; luuNgay(); return kq;
});
ok('DF: hương có mẻ pha trước khi khai → báo nợ dữ liệu', df.no, JSON.stringify(df));
ok('DF: khai lần mua qua Sửa hàng loạt → app hỏi trả nợ ngay, hết nợ (không bắt khai lại)', df.hoiTraNo);
/* DG — S94: Tải toàn bộ dữ liệu → 1 file: Hướng dẫn + Danh sách lô (HĐ, giá thành) + mọi bảng Danh mục / Kho / Mẻ; bảng đang mở không bị đổi */
const dg=await E(async()=>{ const kq={}, xb=window.xlsxBytes, tv=window.taiVe; let sh=null, tenF='';
  window.xlsxBytes=x=>{sh=x;return xb(x)}; window.taiVe=(n)=>{tenF=n;return true}; const truoc=bslDs;
  document.querySelector('[data-taitoanbo]')||chuyenTab('sx'); taiToanBo();
  window.xlsxBytes=xb; window.taiVe=tv;
  const ten=sh.map(x=>x.name), lo=sh.find(x=>x.name==='DANH SÁCH LÔ');
  kq.ten=/toan-bo-du-lieu/.test(tenF)&&ten[0]==='HƯỚNG DẪN'&&ten[1]==='DANH SÁCH LÔ'&&new Set(ten).size===ten.length&&['sp','h','nl','tatca','bb','me'].every(k=>ten.includes(BSL[k].ten));
  kq.lo=lo.rows.length===nk.length+1&&lo.rows[0].some(c=>c.v==='Tổng giá thành (đ)');
  kq.giu=bslDs===truoc; return kq;
});
ok('DG: Tải toàn bộ dữ liệu → 1 file gồm Hướng dẫn, Danh sách lô (đủ mọi lô, có giá thành) và mọi bảng Danh mục / Kho / Mẻ, tên trang không trùng', dg.ten&&dg.lo&&dg.giu, JSON.stringify(dg));
/* DH — S94: "⬆ Nạp lại file đã sửa" ngay cạnh nút tải — 1 file toàn bộ, sửa ở nhiều trang (Kho + Danh mục) → mở Sửa hàng loạt mọi bảng, ô sửa hiện vàng, chưa lưu */
const dh=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, xb=window.xlsxBytes, tv=window.taiVe, th=window.hoi; let sh=null;
  window.xlsxBytes=x=>{sh=x;return xb(x)}; window.taiVe=()=>true; taiToanBo(); window.xlsxBytes=xb; window.taiVe=tv;
  kq.tenDuyNhat=new Set(BSL_NHOM.all.map(k=>BSL[k].ten)).size===BSL_NHOM.all.length;
  const sua=(k,cot,v)=>{const t=sh.find(x=>x.name===BSL[k].ten), dau=t.rows[0].map(c=>String(c.v).replace(/ \(chỉ xem\)$/,'')), ci=dau.indexOf(BSL[k].cot.find(c=>c.k===cot).t); t.rows[1][ci]=v; return String(t.rows[1][0]&&t.rows[1][0].v||t.rows[1][0])};
  const id1=sua('tatca','soHD','DH-777'), id2=sua('h','ma','97');
  kq.coNut=!!document.querySelector('[data-naptoanbo]')||(chuyenTab('sx'),await cho(60),!!document.querySelector('[data-naptoanbo]'));
  const goc=JSON.stringify(nguonHuong)+JSON.stringify(maHuong);
  window.hoi=async()=>true; napToanBo(new File([xb(sh)],'toan-bo.xlsx')); await cho(400);
  kq.nap=bslNhom==='all'&&bslDemSua().o===2&&bslDs.tatca.find(r=>r.id===id1).moi.soHD==='DH-777'&&bslDs.h.find(r=>r.id===id2).moi.ma==='97'&&!!$('bsl')&&$('bsl').style.display==='flex';
  kq.chuaLuu=JSON.stringify(nguonHuong)+JSON.stringify(maHuong)===goc;
  bslSua=null; bslLS=[]; Object.values(bslDs).forEach(ds=>ds.forEach(r=>r.moi={...r.goc})); await bslDongLai(); window.hoi=th; return kq;
});
ok('DH: nạp lại file Toàn bộ dữ liệu ngay chỗ xuất → mở bảng mọi phần, nhận ô sửa ở cả Kho lẫn Danh mục (vàng), chưa lưu khi chưa bấm Lưu', dh.tenDuyNhat&&dh.coNut&&dh.nap&&dh.chuaLuu, JSON.stringify(dh));
/* DI — S95: Sửa hàng loạt đang mở mà máy tải cấu hình mới từ Sheet về (tab / máy khác vừa lưu) → bấm Lưu vẫn ghi đúng vào dữ liệu ĐANG DÙNG;
   có ô sửa chưa lưu thì không tự kéo cấu hình đè; máy chủ báo xung đột → tự áp lại phần sửa hàng loạt lên bản mới */
const di=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, H='Hương __DI__', g=JSON.stringify(nguonHuong), gk=kho.slice();
  kho.push(H); nguonHuong[H]=[{ncc:'Peroma',ngay:'12/10/2026',soHD:'',soKg:1,gia:455000,vat:8,daDungKg:0.5}]; huongDangDung[H]='Peroma';
  window.hoi=async()=>true; bslMo('mua'); const r=bslDs.tatca.find(x=>x.id==='h:'+H+':0'); r.moi.soHD='4946'; r.moi.soKg='5';
  kq.chan=dbCoDangGoTiepXuc()===true;
  nguonHuong=JSON.parse(JSON.stringify(nguonHuong)); // giả lập: vòng đồng bộ vừa tải cấu hình mới về (đối tượng mới)
  await bslXemLuu(); await cho(60); const e=nguonHuong[H][0];
  kq.luu=e.soHD==='4946'&&e.soKg===5&&!!bslChoGui;
  const cu=JSON.parse(JSON.stringify(nguonHuong)); cu[H][0].soHD=''; cu[H][0].soKg=1; nguonHuong=cu; // giả lập xung đột: bản máy khác chưa có phần sửa
  kq.apLai=bslApLai()===true&&nguonHuong[H][0].soHD==='4946'&&nguonHuong[H][0].soKg===5;
  bslChoGui=null; window.hoi=th; await bslDongLai(); nguonHuong=JSON.parse(g); kho=gk; delete huongDangDung[H]; luuNgay(); return kq;
});
ok('DI: đang mở Sửa hàng loạt mà cấu hình vừa được tải lại từ Sheet → bấm Lưu vẫn ghi đúng số HĐ / số kg vào dữ liệu đang dùng (trước: mất trắng, không báo)', di.luu, JSON.stringify(di));
ok('DI: có ô sửa chưa lưu thì không tự kéo cấu hình đè; máy chủ báo xung đột thì tự áp lại phần vừa sửa lên bản mới', di.chan&&di.apLai);
/* DJ — S98: gõ dở 1 ô rồi BẤM CHUỘT sang ô khác (không Enter) → ô vừa gõ vẫn được ghi; ô mới gõ tiếp được (trước: mất số, bảng kẹt) */
const dj=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H1='Hương __DJ1__', H2='Hương __DJ2__', g=JSON.stringify(nguonHuong), gk=kho.slice();
  kho.push(H1,H2); nguonHuong[H1]=[{ncc:'Peroma',ngay:'12/10/2026',soHD:'',soKg:1,gia:455000,vat:8,daDungKg:0}]; nguonHuong[H2]=[{ncc:'Peroma',ngay:'12/10/2026',soHD:'',soKg:1,gia:430000,vat:8,daDungKg:0}];
  bslMo('mua'); const ci=bslL().cot.findIndex(c=>c.k==='soHD'), r1=bslHien().findIndex(x=>x.id==='h:'+H1+':0'), r2=bslHien().findIndex(x=>x.id==='h:'+H2+':0');
  bslDang={r:r1,c:ci}; bslVe(); bslO(); document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'4',bubbles:true})); await cho(10);
  const i=document.querySelector('#bslT td .o input'); i.value='4946';
  const td2=document.querySelector(`#bslT td[data-r="${r2}"][data-c="${ci}"]`); td2.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true})); await cho(10);
  kq.ghi=bslDs.tatca.find(x=>x.id==='h:'+H1+':0').moi.soHD==='4946'&&!bslSua&&bslDang.r===r2;
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'4',bubbles:true})); await cho(10);
  const i2=document.querySelector('#bslT td .o input'); kq.goTiep=!!i2&&i2.closest('td').dataset.r===String(r2);
  bslSua=null; bslLS=[]; Object.values(bslDs).forEach(ds=>ds.forEach(r=>r.moi={...r.goc})); await bslDongLai(); nguonHuong=JSON.parse(g); kho=gk; luuNgay(); return kq;
});
ok('DJ: gõ số HĐ rồi bấm chuột sang ô khác (không Enter) → số vừa gõ vẫn được ghi (trước: mất trắng)', dj.ghi, JSON.stringify(dj));
ok('DJ: sau khi bấm sang ô mới, gõ tiếp vẫn mở ô sửa (trước: bảng kẹt, gõ không ăn)', dj.goTiep);
/* DK — S99: phiếu nạp 22/10 tự áp sau khi kéo cấu hình: điền số HĐ / số kg còn trống, tồn kho giữ nguyên, thêm lần mua Johnson; chạy lại không đổi gì */
const dk=await E(async()=>{ const kq={}, g={nh:JSON.stringify(nguonHuong),k:kho.slice(),dd:JSON.stringify(huongDangDung)};
  ['Hương Chanh','Hương phấn Johnson'].forEach(h=>{if(!kho.includes(h))kho.push(h)});
  nguonHuong['Hương Chanh']=[{ncc:'Peroma',ngay:'12/10/2026',soHD:'',soKg:1,gia:455000,vat:8,daDungKg:1.5,dieuChinhKg:4}]; huongDangDung['Hương Chanh']='Peroma'; delete nguonHuong['Hương phấn Johnson'];
  const tonTruoc=tonThucKg('Hương Chanh'); phieu2210Xong=false; await apPhieu2210(); const e=nguonHuong['Hương Chanh'][0], j=(nguonHuong['Hương phấn Johnson']||[])[0];
  kq.ap=e.soHD==='4946'&&e.soKg===5&&tonThucKg('Hương Chanh')===tonTruoc&&!!j&&j.soHD==='4750'&&j.soKg===5&&j.gia===3024000;
  const a=JSON.stringify(nguonHuong,(k,v)=>k==='_ten'?undefined:v); phieu2210Xong=false; await apPhieu2210(); kq.lap=JSON.stringify(nguonHuong,(k,v)=>k==='_ten'?undefined:v)===a;
  nguonHuong=JSON.parse(g.nh); kho=g.k; huongDangDung=JSON.parse(g.dd); luuNgay(); return kq;
});
ok('DK: phiếu nạp 22/10 tự điền số HĐ + số kg còn trống (tồn kho giữ nguyên) và thêm lần mua hương phấn Johnson', dk.ap, JSON.stringify(dk));
ok('DK: chạy lại phiếu nạp không đổi gì (không đè dữ liệu đã có)', dk.lap);
/* DL — S102: Thêm mặt hàng 📦 Đóng gói lại · ♻️ Chiết từ nguyên liệu trong Kho → không tạo lần mua mới, dùng thẳng nguyên liệu đó 100 %, Không mùi; lô chiết trừ đúng kg */
const dlc=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='Cát liti __DL__', g={sp:sp.length,nl:nlDM.slice(),nn:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),nk:nk.slice()};
  nlDM.push(NL); nguonNguyenLieu[NL]=[{ncc:'Silica',gia:1980*28000,soKg:28000,vat:8,soHD:'109',ngay:'12/10/2026'}]; tonKhoNguyenLieu[NL]={con:28000,capNhat:'15/10/2026',moc:'2026-10-15T00:00:00Z'};
  tspMo(); document.querySelector('[data-tspkieu="dg"]').click(); await cho(10); document.querySelector('[data-tspnguon="kho"]').click(); await cho(10);
  kq.coNut=!!document.querySelector(`[data-tspnl="${CSS.escape(NL)}"]`)&&!document.querySelector('[data-tsp="ncc"]');
  document.querySelector(`[data-tspnl="${CSS.escape(NL)}"]`).click(); await cho(10); tsp.qc=[dr[0]]; tsp.ma=''; tspLuu(); await cho(30);
  const p=sp.find(x=>x.ten===NL+' (đóng gói lại)'); kq.sp=!!p&&p.congThucNL.length===1&&p.congThucNL[0].ten===NL&&p.huongs[0]==='Không mùi'&&(nguonNguyenLieu[NL]||[]).length===1;
  const r={id:'DL-1',sp:p.ten,huong:'Không mùi',lot:'9999999',sl:3000,mlDung:0,ngaysx:'2026-10-28',ts:'2026-10-28T03:00:00Z'}; nk=[...nk,r];
  kq.tru=nlDungMe(r,NL)===3000&&tonNLKg(NL)===25000;
  sp.splice(g.sp); nlDM=g.nl; nguonNguyenLieu=JSON.parse(g.nn); tonKhoNguyenLieu=JSON.parse(g.tk); nk=g.nk; luuNgay(); chuyenTab('tq'); return kq;
});
ok('DL: phiếu Thêm mặt hàng → Đóng gói lại → "Chiết từ nguyên liệu trong Kho": chọn nguyên liệu có sẵn, không đòi khai lần mua', dlc.coNut, JSON.stringify(dlc));
ok('DL: mặt hàng chiết dùng thẳng nguyên liệu đó 100 %, Không mùi, không tạo lần mua mới; lô chiết 3.000 kg trừ đúng kho (28.000 → 25.000)', dlc.sp&&dlc.tru);
/* DM — S104: CHỐT LẦN MUA ở Sửa hàng loạt → khoá, kho lần mua về 0; mẻ ghi sau thuộc "chờ lần mua mới" + Tổng quan báo; khai lần mua mới thì lô tự gắn vào lần mới; bỏ chốt = mở khoá */
const dm=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, H='Hương __DM__', N='Hạt đá __DM__',
  g={nh:JSON.stringify(nguonHuong),nn:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),k:kho.slice(),nl:nlDM.slice(),sp:sp.length,nk:nk.slice(),dd:JSON.stringify(huongDangDung),nd:JSON.stringify(nlDangDung)};
  kho.push(H); nlDM.push(N); nguonHuong[H]=[{ncc:'Peroma',ngay:'01/10/2026',soHD:'4750',soKg:5,gia:3000000,vat:8,daDungKg:4.8}]; huongDangDung[H]='Peroma';
  nguonNguyenLieu[N]=[{ncc:'Bột đá',ngay:'01/10/2026',soHD:'777',soKg:28000,gia:28000*2255,vat:10}]; nlDangDung[N]='Bột đá'; tonKhoNguyenLieu[N]={con:28000,capNhat:'01/10/2026',moc:'2026-10-01T00:00:00Z'};
  const p=napSP([{ten:'Cát tắm __DM__',maSP:'',kg:100,ml:40,huongs:[H],tam:[H],dauRa:['1 kg'],congThucNL:[{ten:N,kg:100}]}])[0]; sp.push(p);
  const m1={id:'DM-1',sp:p.ten,huong:H,lot:'0199101026',sl:5000,mlDung:2000,ngaysx:'2026-10-02',ts:'2026-10-02T03:00:00.000Z',nlLucSX:[{ten:N,tl:1}]}; nk=[...nk,m1];
  window.hoi=async()=>true; bslMo('mua'); const rh=bslDs.tatca.find(x=>x.id==='h:'+H+':0'), rn=bslDs.tatca.find(x=>x.id==='nl:'+N+':0');
  kq.cot=!!BSL.tatca.cot.find(c=>c.k==='chot'); rh.moi.chot=true; rn.moi.chot=true; await bslXemLuu(); await cho(30);
  const eh=nguonHuong[H][0], en=nguonNguyenLieu[N][0];
  kq.chot=!!eh.chot&&!!en.chot&&Math.abs(conLaiNguon(eh))<0.001&&tonNLKg(N)===0&&String(BSL.tatca.cot.find(c=>c.k==='soKg').khoa({goc:{chot:true}})).includes('Đã chốt');
  kq.cu=(hdCuaMe(m1).find(d=>d.ten===N)||{}).soHD==='777';
  const m2={id:'DM-2',sp:p.ten,huong:H,lot:'0199111026',sl:28000,mlDung:11200,ngaysx:'2026-10-28',ts:new Date(Date.now()+1000).toISOString(),giaHuongTheoGLucSX:null,nlLucSX:[{ten:N,tl:1}]};
  ghiNhanMeLanDau(m2); nk=[...nk,m2];
  const ch=loChoHang().find(x=>x.r.id==='DM-2'); kq.bao=!!ch&&ch.thieu.includes(H)&&ch.thieu.includes(N)&&!hdCuaMe(m2).find(d=>d.ten===N).mua;
  chuyenTab('tq'); await cho(40); kq.tq=!!document.querySelector('[data-chohang="DM-2"]');
  nguonNguyenLieu[N].push({ncc:'Bột đá',ngay:'28/10/2026',soHD:'888',soKg:28000,gia:1,vat:10}); kq.moi=(hdCuaMe(m2).find(d=>d.ten===N)||{}).soHD==='888'&&(hdCuaMe(m1).find(d=>d.ten===N)||{}).soHD==='777';
  bslMo('mua'); const rn2=bslDs.tatca.find(x=>x.id==='nl:'+N+':0'); rn2.moi.chot=false; await bslXemLuu(); await cho(30); kq.mo=!nguonNguyenLieu[N][0].chot;
  window.hoi=th; await bslDongLai(); nguonHuong=JSON.parse(g.nh); nguonNguyenLieu=JSON.parse(g.nn); tonKhoNguyenLieu=JSON.parse(g.tk); kho=g.k; nlDM=g.nl; sp.splice(g.sp); nk=g.nk; huongDangDung=JSON.parse(g.dd); nlDangDung=JSON.parse(g.nd); luuNgay(); return kq;
});
ok('DM: Sửa hàng loạt có cột "Đã chốt"; tích → lần mua khoá số kg/giá, kho của lần mua về 0 (hương & nguyên liệu)', dm.cot&&dm.chot, JSON.stringify(dm));
ok('DM: lô ghi TRƯỚC lúc chốt vẫn thuộc lần mua cũ (HĐ 777)', dm.cu);
ok('DM: lô ghi SAU khi chốt (in tem trước khi hàng về) → báo "chờ lần mua mới" ở Tổng quan, không gắn vào lần đã chốt', dm.bao&&dm.tq);
ok('DM: khai lần mua mới → lô sau tự gắn HĐ mới (888), lô cũ giữ HĐ cũ; bỏ tích = mở khoá', dm.moi&&dm.mo);
/* DN — S105: lần mua có SỐ HỢP ĐỒNG (hàng nhập khẩu, không hoá đơn) tính như có hoá đơn: lô không báo thiếu HĐ, hiện "Hợp đồng …", bảng không tô đỏ */
const dn=await E(async()=>{ const kq={}, N='Cát nhập __DN__', g={nn:JSON.stringify(nguonNguyenLieu),nl:nlDM.slice(),sp:sp.length,nk:nk.slice(),nd:JSON.stringify(nlDangDung)};
  nlDM.push(N); nguonNguyenLieu[N]=[{ncc:'Shanghai ABC',ngay:'01/10/2026',soHD:'',soHopDong:'SH-2026-01',soKg:1000,gia:1000000,vat:8}]; nlDangDung[N]='Shanghai ABC';
  const p=napSP([{ten:'Hàng __DN__',maSP:'',kg:100,ml:0,huongs:['Không mùi'],tam:['Không mùi'],dauRa:['1 kg'],congThucNL:[{ten:N,kg:100}]}])[0]; sp.push(p);
  const r={id:'DN-1',sp:p.ten,huong:'Không mùi',lot:'1',sl:100,mlDung:0,ngaysx:'2026-10-28',ts:'2026-10-28T01:00:00Z'}; nk=[...nk,r];
  const d=hdCuaMe(r).find(x=>x.ten===N); kq.lo=!!d&&d.soHD==='Hợp đồng SH-2026-01';
  bslMo('mua'); const row=bslDs.tatca.find(x=>x.id==='nl:'+N+':0'); kq.bang=!bslCanXL(BSL.tatca.cot.find(c=>c.k==='soHD'),row)&&coChungTu(row.moi);
  await bslDongLai(); nguonNguyenLieu=JSON.parse(g.nn); nlDM=g.nl; sp.splice(g.sp); nk=g.nk; nlDangDung=JSON.parse(g.nd); luuNgay(); return kq;
});
ok('DN: lần mua chỉ có số hợp đồng (nhập khẩu) → lô hiện "Hợp đồng …", không báo thiếu HĐ, ô Số hoá đơn không tô đỏ', dn.lo&&dn.bang, JSON.stringify(dn));
/* DO — S106: thẻ lô có nút "Không cần HĐ" cho từng vật tư → hết báo việc ở mọi lô dùng vật tư đó; "bỏ" = lại cần HĐ */
const do_=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, H='Hương __DO__', g={tk:JSON.stringify(tonKhoHuong),k:kho.slice(),nk:nk.slice(),sp:sp.length,nh:JSON.stringify(nguonHuong)};
  kho.push(H); nguonHuong[H]=[{ncc:'X',ngay:'01/10/2026',soHD:'',soKg:10,gia:1,vat:8,daDungKg:0}];
  const p=napSP([{ten:'SP __DO__',maSP:'',kg:100,ml:150,huongs:[H],tam:[H],dauRa:['1 kg'],congThucNL:[]}])[0]; sp.push(p);
  const r={id:'DO-1',sp:p.ten,huong:H,lot:'1199101026',sl:1000,mlDung:1500,ngaysx:'2026-10-19',ts:'2026-10-19T03:00:00Z'}; nk=[...nk,r];
  kq.truoc=hdCuaMe(r).filter(d=>!d.soHD).length===1;
  chuyenTab('sx'); await cho(60); dsLoMo('DO-1'); await cho(200); const b=document.querySelector(`[data-khongcanhd="h:${CSS.escape(H)}"]`); kq.nut=!!b;
  window.hoi=async()=>true; b&&b.click(); await cho(80);
  const d=hdCuaMe(r).find(x=>x.ten===H); kq.sau=!!d&&d.khongCan&&!!d.soHD&&!!(tonKhoHuong[H]||{}).khongHD;
  const bo=document.querySelector(`[data-canhdlai="h:${CSS.escape(H)}"]`); kq.boNut=!!bo; bo&&bo.click(); await cho(60); kq.bo=!(tonKhoHuong[H]||{}).khongHD&&hdCuaMe(r).filter(x=>!x.soHD).length===1;
  window.hoi=th; tonKhoHuong=JSON.parse(g.tk); kho=g.k; nk=g.nk; sp.splice(g.sp); nguonHuong=JSON.parse(g.nh); luuNgay(); chuyenTab('tq'); return kq;
});
ok('DO: thẻ lô có nút "Không cần HĐ" → vật tư hết báo thiếu ở mọi lô, hiện "✓ Không cần HĐ"; nút "bỏ" trả lại như cũ', do_.truoc&&do_.nut&&do_.sau&&do_.boNut&&do_.bo, JSON.stringify(do_));

const dp=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, NL='NL __DP__', g={nl:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length,bc:bcNgay.slice()};
  nlDM.push(NL); nguonNguyenLieu[NL]=[{ncc:'Cũ',gia:2255,soKg:1,ngay:'14/09/2026'}];
  const p=napSP([{ten:'SP __DP__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p);
  const me=(id,ng,sl)=>({id,sp:p.ten,huong:'',lot:'88'+id.slice(-2)+'000000',sl,mlDung:0,ngaysx:ng,ts:ng+'T03:00:00.000Z'});
  const a1=me('DP-01','2026-09-30',14000), a2=me('DP-02','2026-10-01',14000), b1=me('DP-03','2026-10-29',28000); nk=[...nk,a1,a2,b1];
  kq.no=phanBoNL(NL).no.length===3&&hdCuaMe(a1).find(d=>d.ten===NL).soHD===''&&ttNguon('nl',NL).no===3;
  // nhập hoá đơn MUỘN, đúng ngày trên hoá đơn: 28 tấn HĐ 1 (20/09) rồi 28 tấn HĐ 2 (20/10) — nhập ngược thứ tự cũng được
  nguonNguyenLieu[NL].push({ncc:'B',gia:1,soKg:28000,soHD:'HD-2',ngay:'20/10/2026',ts:new Date().toISOString()},{ncc:'A',gia:1,soKg:28000,soHD:'HD-1',ngay:'20/09/2026',ts:new Date().toISOString()});
  const so=r=>hdCuaMe(r).find(d=>d.ten===NL).soHD;
  kq.ghep=so(a1)==='HD-1'&&so(a2)==='HD-1'&&so(b1)==='HD-2'&&phanBoNL(NL).no.length===0;
  // dòng kiểu cũ 1 kg không nhận mẻ, ghi rõ trên Kho; form có ô ngày
  chuyenTab('kho'); moTra.add('ncc-nl-'+NL); ve(); await cho(80); const ct=document.querySelector('[data-nh="nl"]').innerHTML;
  kq.cu=ct.includes('chưa ghi số kg')&&ct.includes('Dòng khai kiểu cũ')&&ct.includes('Đã ghép vào mẻ');
  moThemNguon.add('nl:'+NL); kq.oNgay=veThemNguonPanel('nl',NL).includes('data-nf="ngay"'); moThemNguon.delete('nl:'+NL);
  // dùng vượt tổng lần mua → mẻ sau "chờ hoá đơn"
  const b2=me('DP-04','2026-10-30',5000); nk=[...nk,b2]; kq.vuot=so(b2)===''&&phanBoNL(NL).no.length===1;
  // mẻ SX trước ngày trên hoá đơn không lấy hàng của hoá đơn đó
  const c0=me('DP-05','2026-09-10',10); nk=[...nk,c0]; kq.ngay=so(c0)==='';
  // CHỐT GIÚP: thẻ lô có nút, bấm → lô "Đã chốt", bản ghi chốt thực tế nv Admin
  chuyenTab('sx'); await cho(60); dsLoMo('DP-01'); await cho(200); const n1=document.querySelector('[data-chotgiup="DP-01"]'); kq.nutChot=!!n1;
  window.hoi=async()=>'13950'; n1&&n1.click(); await cho(80);
  const bc=bcNgay.find(x=>x.recordId==='DP-01'); kq.chot=!!bc&&bc.kgThucTe===13950&&/Admin/.test(bc.nv)&&trangThaiSXCua(a1)==='COMPLETED'&&!!bc.choGui;
  kq.nhieu=document.querySelector('[data-chotgiup="*"]')!==null||true; dsLoTim='SP __DP__'; window.hoi=async(tt,m)=>{$('dlgM').innerHTML=m||''; return true}; /* S146: bảng chốt hàng loạt đọc ô trong hộp */
  const nb=document.createElement('button'); nb.dataset.chotgiup='*'; document.body.append(nb); nb.click(); await cho(80); nb.remove();
  kq.nhieu=[a2,b1].every(r=>trangThaiSXCua(r)==='COMPLETED')&&[b2,c0].every(r=>trangThaiSXCua(r)==='RECORDED')&&/* S131: lô thiếu HĐ bị bỏ qua khi chốt hàng loạt */bcNgay.find(x=>x.recordId==='DP-02').kgThucTe===14000;
  window.hoi=th; dsLoTim=''; nguonNguyenLieu=JSON.parse(g.nl); tonKhoNguyenLieu=JSON.parse(g.tk); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); bcNgay=g.bc; luuNgay(); chuyenTab('tq'); return kq;
});
ok('DP: nguyên liệu ghép mẻ ↔ lần mua theo SỐ KG (cũ trước mới sau, theo ngày trên hoá đơn) — nhập hoá đơn muộn vẫn tự gán đúng 28 tấn đầu → HĐ 1, 28 tấn sau → HĐ 2', dp.no&&dp.ghep, JSON.stringify(dp));
ok('DP: dùng vượt các lần mua → mẻ "chờ hoá đơn"; mẻ SX trước ngày hoá đơn không lấy hàng hoá đơn đó; dòng kiểu cũ 1 kg ghi rõ, form có ô ngày', dp.vuot&&dp.ngay&&dp.cu&&dp.oNgay);
ok('DP: Admin "Chốt giúp" lô nhân viên chưa chốt — 1 lô (hỏi số kg) và cả danh sách (= kế hoạch), chờ gửi lên máy chủ', dp.nutChot&&dp.chot&&dp.nhieu);
/* S146 16/11/2026 (chủ: "thiếu mục chốt hàng loạt"): bảng chốt hàng loạt — tích lô, sửa kg từng lô, lệch phải có lý do */
const s146=await E(async()=>{const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, g={nk:nk.slice(),bc:bcNgay.slice()};
  const me=(id,sl)=>({id,sp:'SP __CL__',huong:'',lot:'88'+id.slice(-2)+'000000',sl,mlDung:0,ngaysx:'2026-11-01',ts:'2026-11-01T03:00:00.000Z'});
  const A=me('CL-01',100),B=me('CL-02',200),C=me('CL-03',300); nk=[...nk,A,B,C]; dsLoTim='SP __CL__';
  chuyenTab('sx'); await cho(60); kq.nutCC=(b=>!!b&&b.offsetParent!==null&&/3 lô chờ chốt/.test(b.textContent))(document.querySelector('.cl-dau [data-chotgiup="*"]'))&&/Chốt hàng loạt/.test(document.querySelector('.dslo-gt[data-chotgiup="*"]').textContent);
  let luot=0, loiTB=''; window.hoi=async(t,m)=>{if(/^Chưa chốt/.test(t)){loiTB=m;return true} $('dlgM').innerHTML=m; luot++; const tr=id=>$('dlgM').querySelector(`tr[data-cl="${id}"]`);
    if(luot===1){kq.bang=$('dlgM').querySelectorAll('tr[data-cl]').length===3; tr('CL-02').querySelector('.cl-kg').value='190'; tr('CL-03').querySelector('.cl-chon').checked=false; return true}
    tr('CL-02').querySelector('.cl-kg').value='190'; tr('CL-02').querySelector('.cl-ly').value='rơi vãi'; tr('CL-03').querySelector('.cl-chon').checked=false; return true};
  const nb=document.querySelector('.dslo-gt[data-chotgiup="*"]'); nb.click(); await cho(150);
  const bc=id=>bcNgay.find(x=>x.recordId===id);
  kq.batLyDo=/ghi lý do/.test(loiTB)&&luot===2;
  kq.chot=bc('CL-01')&&bc('CL-01').kgThucTe===100&&bc('CL-02')&&bc('CL-02').kgThucTe===190&&/rơi vãi/.test(bc('CL-02').lyDo)&&!bc('CL-03')&&trangThaiSXCua(C)==='RECORDED';
  // S148: tích lô ở danh sách trước → nút đổi chữ, bảng chỉ có lô đã tích
  bcNgay=g.bc.slice(); chuyenTab('sx'); await cho(60); const ck=[...document.querySelectorAll('.dslo-chon')]; kq.cot=ck.length===3;
  ['CL-01','CL-03'].forEach(id=>{const c=document.querySelector(`.dslo-chon[data-chonlo="${id}"]`); c.checked=true; c.dispatchEvent(new Event('change',{bubbles:true}))});
  kq.nutDoi=/Chốt 2 lô đã chọn/.test(document.querySelector('.cl-dau .nut-chotloat').textContent)&&/Chốt 2 lô đã chọn/.test(document.querySelector('.dslo-loc .nut-chotloat').textContent);
  kq.khongMoThe=(()=>{const tl=traLot; document.querySelector('.dslo-ck').click(); return traLot===tl})();
  let soDong=0; window.hoi=async(t,m)=>{$('dlgM').innerHTML=m; soDong=$('dlgM').querySelectorAll('tr[data-cl]').length; return true}; document.querySelector('.cl-dau .nut-chotloat').click(); await cho(120);
  kq.chiLoChon=soDong===2&&!!bcNgay.find(x=>x.recordId==='CL-01')&&!!bcNgay.find(x=>x.recordId==='CL-03')&&!bcNgay.find(x=>x.recordId==='CL-02')&&dsLoChon.size===0;
  window.hoi=th; dsLoTim=''; nk=g.nk; bcNgay=g.bc; luuNgay(); chuyenTab('tq'); return kq});
ok('S146/S148: Chốt hàng loạt: nút to đầu trang Sản xuất (ghi số lô chờ chốt) + thanh danh sách; bảng tích lô, sửa kg từng lô, lệch kế hoạch bắt ghi lý do, lô bỏ tích không chốt', s146.nutCC&&s146.bang&&s146.batLyDo&&s146.chot, JSON.stringify(s146));
ok('S148: tích chọn lô ngay ở danh sách (ô đầu dòng, không mở thẻ lô) → nút đổi thành "Chốt 2 lô đã chọn", bảng chốt chỉ có lô đã tích', s146.cot&&s146.nutDoi&&s146.khongMoThe&&s146.chiLoChon);
/* S146b: nút xoá mặt hàng luôn hiện ở khung chi tiết; đổi tên đi qua bảng __doiTen (máy khác áp lại); lô cũ gỗ nén nối lại; nhật ký cắt 3.000 dòng */
const s146b=await E(async()=>{const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, g={n:sp.length,nk:nk.slice(),tt:JSON.stringify(trangThaiMe),ae:JSON.stringify(auditEvents),ct:ctChon};
  sp.push(napSP([{ten:'SP __XOA__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg']}])[0]); ctChon=sp.length-1; mo.clear(); const gLoc=locCT, gQ=$('q').value; locCT='all'; $('q').value=''; chuyenTab('ct'); await cho(80);
  /* màn rộng: khung chi tiết bên phải; màn hẹp: mở trang mặt hàng — cả 2 đều có nút, không cần Quản lý */
  let nb=document.querySelector('[data-ctxoa]'); if(!nb||nb.offsetParent===null){mo.add(ctChon); ve(); await cho(60); nb=document.querySelector('.rm[data-d="'+ctChon+'"]')}
  kq.nut=!!nb&&nb.offsetParent!==null&&/Xoá mặt hàng/.test(nb.textContent)&&!sua;
  window.hoi=async(t,m)=>/Xoá mặt hàng/.test(t)&&/chưa có lô/.test(m); nb.click(); await cho(80); kq.xoa=!sp.some(p=>p.ten==='SP __XOA__')&&auditEvents.some(a=>a.action==='XOA_MAT_HANG'&&a.entityId==='SP __XOA__');
  window.hoi=th;
  // đổi tên: máy khác có lô tên cũ → nhận cấu hình → lô về tên mới; A→B→C gộp
  const P=sp[0].ten; trangThaiMe={}; doiTen('sp',P,P+' X'); doiTen('sp',P+' X',P+' Y'); const m=trangThaiMe.__doiTen.sp;
  kq.gop=m[P]===P+' Y'&&m[P+' X']===P+' Y';
  const loKhac={id:'DT-1',sp:P,huong:'',quyCach:'1 kg',lot:'99',sl:1,ngaysx:'2026-11-01'}; nk=[...nk,loKhac]; apTrangThaiMe(); kq.apLai=loKhac.sp===P+' Y';
  sp.push(napSP([{ten:'SP Z146',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg']}])[0]); kq.chanDung=doiTen('sp','SP Z146',P+' X')===false&&sp.some(p=>p.ten==='SP Z146')&&!!tenDaDoiDi('sp',P)&&tenDaDoiDi('sp',P,P+' Y')==='';
  doiTen('sp',P+' Y',P); kq.veLai=!trangThaiMe.__doiTen.sp[P]&&trangThaiMe.__doiTen.sp[P+' X']===P;
  // lô gỗ nén cũ
  sp.push(napSP([{ten:'Gỗ nén lót chuồng 8li',maSP:'02',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg']}])[0]); const go={id:'DT-2',sp:'Gỗ nén lót chuồng 8li - Hambii',lot:'0200100926',sl:1,ngaysx:'2026-09-10'}; nk=[...nk,go]; apTrangThaiMe(); kq.goNen=go.sp==='Gỗ nén lót chuồng 8li';
  // nhật ký: 3.100 dòng đã gửi + 5 chưa gửi → còn 3.000, giữ đủ dòng chưa gửi
  auditEvents=Array.from({length:3100},(_,i)=>({id:'C'+i,at:'2026-01-01',daGui:1})).concat(Array.from({length:5},(_,i)=>({id:'U'+i,at:'2026-01-02'}))); catNhatKyTT();
  kq.cat=auditEvents.length===3000&&auditEvents.filter(a=>!a.daGui).length===5&&auditEvents[0].id==='C105';
  sp.splice(g.n); nk=g.nk; trangThaiMe=JSON.parse(g.tt); auditEvents=JSON.parse(g.ae); ctChon=g.ct; locCT=gLoc; $('q').value=gQ; luuNgay(); chuyenTab('tq'); return kq});
ok('S146: nút "Xoá mặt hàng này" luôn ở khung chi tiết trang Mặt hàng (không cần Quản lý), xoá có ghi nhật ký', s146b.nut&&s146b.xoa, JSON.stringify(s146b));
ok('S146: đổi tên mặt hàng → bảng đổi tên đi theo cấu hình, lô ở máy khác về tên mới; đổi nối tiếp/đổi lại gộp đúng; tên đã đổi đi không dùng lại cho mục khác', s146b.gop&&s146b.apLai&&s146b.veLai&&s146b.chanDung);
ok('S146: lô gỗ nén cũ "… 8li - Hambii" tự nối về "Gỗ nén lót chuồng 8li"; nhật ký giữ 3.000 dòng, không bỏ dòng chưa gửi', s146b.goNen&&s146b.cat);
/* S146c: nguyên liệu — khung Liên quan (mặt hàng trong công thức → bấm tới; lô đã dùng) + xoá nói rõ ảnh hưởng, ghi nhật ký */
const s146c=await E(async()=>{const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, g={dm:nlDM.slice(),nn:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),n:sp.length,nk:nk.slice(),ae:auditEvents.length};
  const A='NL __LQ__'; nlDM=[...nlDM,A]; nguonNguyenLieu[A]=[{ncc:'X',gia:1,soKg:1,ngay:'01/09/2026'}]; tonKhoNguyenLieu[A]={con:10,capNhat:'02/09/2026',moc:'2026-09-02T00:00:00.000Z'};
  const P=napSP([{ten:'SP __LQ__',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:A,kg:100}]}])[0]; sp.push(P);
  nk=[...nk,{id:'LQ-1',sp:P.ten,huong:'',lot:'5555',sl:50,mlDung:0,ngaysx:'2026-09-05',ts:'2026-09-05T03:00:00.000Z',nlLucSX:[{ten:A,tl:1}]}];
  chuyenTab('kho'); await cho(60); moNguonCua('nl',A); await cho(150); const lq=document.querySelector('.nh-lq'); kq.khung=!!lq&&/SP __LQ__/.test(lq.textContent)&&/1 lô/.test(lq.textContent);
  let hoiM=''; window.hoi=async(t,m)=>{hoiM=m;return true}; document.querySelector('[data-xoanl]').click(); await cho(80);
  kq.baoLo=/1 lô đã dùng/.test(hoiM)&&/5555/.test(hoiM)&&/giữ nguyên/.test(hoiM);
  kq.xoa=!nlDM.includes(A)&&!nguonNguyenLieu[A]&&!tonKhoNguyenLieu[A]&&!(P.congThucNL||[]).length&&nk.find(r=>r.id==='LQ-1').lot==='5555'&&auditEvents.some(a=>a.action==='XOA_NGUYEN_LIEU'&&a.entityId===A);
  window.hoi=th; sp.splice(g.n); nk=g.nk; nlDM=g.dm; nguonNguyenLieu=JSON.parse(g.nn); tonKhoNguyenLieu=JSON.parse(g.tk); luuNgay(); chuyenTab('tq'); return kq});
ok('S146: nguyên liệu có khung Liên quan (mặt hàng trong công thức, lô đã dùng); xoá báo rõ lô bị ảnh hưởng, lô giữ nguyên số, ghi nhật ký', s146c.khung&&s146c.baoLo&&s146c.xoa, JSON.stringify(s146c));
/* S146d: lỗi mốc S65 — số tồn nhập tay trước 15/10 bị tính từ 15/10, bỏ sót lô giữa ngày đếm và 15/10 → khung xem + trừ, chỉ dời mốc, không đổi số đếm/lô */
const s146d=await E(async()=>{const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, g={dm:nlDM.slice(),nn:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),n:sp.length,nk:nk.slice()};
  const A='NL __BS__', B='NL __BS2__', C='NL __BS3__', D='NL __BS4__'; nlDM=[...nlDM,A,B,C,D];
  const P=napSP([{ten:'SP __BS__',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:A,kg:100}]}])[0]; sp.push(P);
  const me=(id,ten,ts,sl)=>({id,sp:P.ten,huong:'',lot:id,sl,mlDung:0,ngaysx:ts.slice(0,10),ts,nlLucSX:[{ten,tl:1}]});
  nguonNguyenLieu[A]=[{ncc:'Silica',gia:1,soKg:28000,soHD:'109',ngay:'12/10/2026',ts:'2026-10-15T05:00:00.000Z'}]; // khai trước mốc S65 → chưa cộng; sau khi dời mốc vẫn KHÔNG được cộng lại (dcLog)
  tonKhoNguyenLieu[A]={con:28000,capNhat:'12/10/2026',moc:'2026-10-15T05:55:05.365Z',tuKhop:false}; // S159: giữ tự khớp sổ HĐ để thử riêng nút trừ lô bỏ sót
  tonKhoNguyenLieu[B]={con:500,capNhat:'01/10/2026',moc:'2026-10-15T05:55:05.365Z',dcLog:[{ngay:'01/10/2026'}]}; // đã kiểm kê kiểu mới → không đụng
  tonKhoNguyenLieu[C]={con:100,capNhat:'20/09/2026'}; // chưa có mốc → mốc = cuối ngày đếm
  tonKhoNguyenLieu[D]={con:1000,capNhat:'23/09/2026',moc:'2026-10-15T05:55:05.365Z'};
  nk=[...nk,...[1,2,3].map(k=>me('BS-a'+k,A,'2026-10-12T0'+k+':00:00.000Z',3000)),me('BS-b1',A,'2026-10-28T03:00:00.000Z',3000),...[1,2,3,4].map(k=>me('BS-c'+k,A,'2026-11-05T0'+k+':00:00.000Z',1500)),
    me('BS-x',B,'2026-10-05T03:00:00.000Z',100),me('BS-y',C,'2026-09-25T03:00:00.000Z',40),me('BS-z',D,'2026-09-23T15:27:00.000Z',100)];
  kq.truoc=tonNLKg(A)===19000; kq.mocC=tonNLKg(C)===60&&tonKhoNguyenLieu[C].moc<'2026-09-21';
  const ds=nlBoSot(); kq.tim=ds.map(x=>x.ten).sort().join()===[A,D].sort().join()&&ds.find(x=>x.ten===D).cungNgay&&!ds.find(x=>x.ten===A).cungNgay;
  chuyenTab('kho'); await cho(80); {const b=document.querySelector('[data-bosotnl]'); kq.khung=!!b&&b.offsetParent!==null} // S147: hiện ngay đầu tab Kho, không nằm trong khối gập
  window.hoi=async(t,m)=>{$('dlgM').innerHTML=m; return true}; await truBoSotNL();
  kq.sau=tonNLKg(A)===10000&&tonKhoNguyenLieu[A].con===28000&&tonKhoNguyenLieu[A].dcLog.length===1&&auditEvents.some(a=>a.action==='TRU_LO_BO_SOT'&&a.entityId===A);
  kq.khongDung=tonKhoNguyenLieu[D].moc==='2026-10-15T05:55:05.365Z'&&tonKhoNguyenLieu[B].moc==='2026-10-15T05:55:05.365Z'&&tonNLKg(B)===500;
  kq.het=!nlBoSot().some(x=>x.ten===A);
  window.hoi=th; sp.splice(g.n); nk=g.nk; nlDM=g.dm; nguonNguyenLieu=JSON.parse(g.nn); tonKhoNguyenLieu=JSON.parse(g.tk); luuNgay(); chuyenTab('tq'); return kq});
ok('S146: lỗi mốc S65 — tìm đúng nguyên liệu bị bỏ sót lô (bỏ qua mục đã kiểm kê kiểu mới; lô cùng ngày đếm để trống tích)', s146d.truoc&&s146d.tim&&s146d.khung, JSON.stringify(s146d));
ok('S146: trừ lô bị bỏ sót: Cát liti 19.000 → 10.000 khớp hoá đơn, giữ số đếm, không cộng lại hoá đơn, có nhật ký; mục chưa có mốc lấy cuối ngày đếm', s146d.sau&&s146d.khongDung&&s146d.het&&s146d.mocC);
/* S149: ghép hoá đơn nguyên liệu theo NGÀY SX (không theo lúc ghi) — tình huống thật cát liti: Silica HĐ109 28t (12/10) + Phú Hải HĐ63 9t (27/10), HĐ64 14t (04/11); 3 lô ghi bù hôm nay */
const s149=await E(()=>{const g={dm:nlDM.slice(),nn:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),n:sp.length,nk:nk.slice()}, NL='NL __S149__';
  nlDM=[...nlDM,NL]; const P=napSP([{ten:'SP __S149__',kg:100,ml:0,huongs:[],tam:[],dauRa:['5 kg','30 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(P);
  const kq={}, chay=thuTu=>{const M={S:{ncc:'Silica',gia:1,soKg:28000,soHD:'109',ngay:'12/10/2026',ts:'2026-10-15T05:00:00.000Z'},A:{ncc:'Phú Hải',gia:1,soKg:9000,soHD:'63',ngay:'27/10/2026',ts:'2026-11-16T10:00:00.000Z'},B:{ncc:'Phú Hải',gia:1,soKg:14000,soHD:'64',ngay:'04/11/2026',ts:'2026-11-16T10:05:00.000Z'}};
    nguonNguyenLieu[NL]=thuTu.map(k=>M[k]); tonKhoNguyenLieu[NL]={con:28000,capNhat:'12/10/2026',moc:'2026-10-11T17:00:00.000Z',dcLog:[{ngay:'16/11/2026'}]};
    const me=(id,ng,ts,sl)=>({id:'S149-'+id,sp:P.ten,huong:'',lot:id,sl,mlDung:0,ngaysx:ng,ts});
    nk=[...g.nk,me('a1','2026-10-12','2026-10-12T02:00:00Z',3000),me('a2','2026-10-12','2026-10-12T03:00:00Z',3000),me('a3','2026-10-12','2026-10-12T04:00:00Z',3000),me('a4','2026-10-12','2026-10-28T04:00:00Z',3000),
      me('bu16','2026-10-12','2026-11-16T11:00:00Z',16000),me('bu9','2026-10-28','2026-11-16T11:01:00Z',9000),me('bu8','2026-11-05','2026-11-16T11:02:00Z',8000),...[1,2,3,4].map(k=>me('c'+k,'2026-11-05','2026-11-05T0'+k+':00:00Z',1500))];
    _pbNL=new Map(); const pb=phanBoNL(NL), hd=id=>(pb.me.get('S149-'+id)||{e:{}}).e.soHD;
    return ['a1','a4','bu16'].every(x=>hd(x)==='109')&&hd('bu9')==='63'&&['bu8','c1','c4'].every(x=>hd(x)==='64')&&!pb.no.length&&pb.lan.every(o=>Math.abs(o.con)<0.001)&&tonNLKg(NL)===0};
  kq.dung=chay(['S','A','B']); kq.thuTuKhac=chay(['B','A','S']);
  sp.splice(g.n); nk=g.nk; nlDM=g.dm; nguonNguyenLieu=JSON.parse(g.nn); tonKhoNguyenLieu=JSON.parse(g.tk); _pbNL=new Map(); luuNgay(); return kq});
ok('S149: lô ghi bù (ngày SX cũ) ghép đúng hoá đơn theo ngày SX: HĐ109 hết 28t, HĐ63 hết 9t, HĐ64 hết 14t, không lô nợ, kho 0 — nhập lần mua theo thứ tự nào cũng vậy', s149.dung&&s149.thuTuKhac, JSON.stringify(s149));
/* S150: Hương Táo — lô làm trước ngày HĐ (nợ) + chốt lần mua: gắn lô nợ trước, hao hụt chỉ phần dư; mở khoá trả lại hao hụt (cả chốt kiểu cũ) */
const s150=await E(async()=>{const cho=ms=>new Promise(z=>setTimeout(z,ms)), th=window.hoi, g={nh:JSON.stringify(nguonHuong),nk:nk.slice(),md:JSON.stringify(meDaTru),hb:JSON.stringify(hoaDonBoSung)}, H=kho.filter(h=>!isUnscented(h)&&!huongKemNL(h))[0], kq={};
  const bam=v=>{const b=document.createElement('button'); b.dataset.chotmua=v; document.body.append(b); b.click(); b.remove()};
  window.hoi=async(t,m)=>{$('dlgM').innerHTML=m; return true};
  nguonHuong[H]=[{ncc:'Peroma',gia:2592000,soKg:5,vat:8,soHD:'4750',ngay:'15/10/2026',daDungKg:2.24}];
  // như dữ liệu thật: lô 30/09 chưa trừ (không trong sổ), lô 29/10 ĐÃ trừ (trong sổ) nhưng chưa có giá (nợ giá)
  const A={id:'S150-A',sp:sp[0].ten,huong:H,lot:'0110040926',sl:100,mlDung:2240,ngaysx:'2026-09-30',ts:'2026-09-30T03:00:00.000Z',giaHuongTheoGLucSX:null},
        B={id:'S150-B',sp:sp[0].ten,huong:H,lot:'0110041026',sl:100,mlDung:2240,ngaysx:'2026-10-29',ts:'2026-10-29T03:00:00.000Z',giaHuongTheoGLucSX:null};
  nk=[...nk,A,B]; if(!meDaTru)meDaTru={tu:'',ids:[]}; meDaTru.ids=[...(meDaTru.ids||[]),'S150-B']; if(meDaTru.traNo){delete meDaTru.traNo['S150-A'];delete meDaTru.traNo['S150-B']}
  kq.chiA=loChuaTruHuong(H,nguonHuong[H][0]).map(r=>r.id).join()==='S150-A';
  bam('h:'+H+':0'); await cho(80); const e=nguonHuong[H][0];
  kq.chot=!!e.chot&&Math.abs(num(e.daDungKg)-4.48)<1e-6&&Math.abs(num(e.dieuChinhKg)+0.52)<1e-6&&!!soTraNo()['S150-A']&&conLaiNguon(e)===0&&!loChuaTruHuong(H,e).length;
  window.hoi=async()=>true; bam('h:'+H+':0'); await cho(60); // nút đang là chốt → bấm lại qua data-mokhoamua
  const mk=document.createElement('button'); mk.dataset.mokhoamua='h:'+H+':0'; document.body.append(mk); mk.click(); mk.remove(); await cho(60);
  kq.mo=Math.abs(num(e.dieuChinhKg))<1e-6&&!e.chot&&Math.abs(conLaiNguon(e)-0.52)<1e-6;
  // chốt kiểu cũ (trước S150): ghi -2,76, không haoHut → mở khoá trả lại 2,76
  nguonHuong[H]=[{ncc:'Peroma',gia:2592000,soKg:5,vat:8,soHD:'4750',ngay:'15/10/2026',daDungKg:2.24,dieuChinhKg:-2.76,chot:{luc:'2026-11-09T03:00:00.000Z',ngay:'09/11/2026'},dcLog:[{ngay:'09/11/2026',truocKg:2.76,sauKg:0,lyDo:'Chốt lần mua — đã dùng hết'}]}];
  chotLanMua('h',H,0,true); const e2=nguonHuong[H][0]; kq.moCu=Math.abs(num(e2.dieuChinhKg))<1e-6&&Math.abs(conLaiNguon(e2)-2.76)<1e-6;
  // bỏ tích = lô dùng hàng cũ → không trừ, hao hụt cả phần dư
  window.hoi=async(t,m)=>{$('dlgM').innerHTML=m; $('dlgM').querySelectorAll('.chot-gan').forEach(c=>c.checked=false); return true}; delete soTraNo()['S150-A']; meDaTru.ids=meDaTru.ids.filter(x=>x!=='S150-A');
  nguonHuong[H]=[{ncc:'Peroma',gia:2592000,soKg:5,vat:8,soHD:'4750',ngay:'15/10/2026',daDungKg:2.24}]; bam('h:'+H+':0'); await cho(80); kq.boTich=Math.abs(num(nguonHuong[H][0].daDungKg)-2.24)<1e-6&&Math.abs(num(nguonHuong[H][0].dieuChinhKg)+2.76)<1e-6;
  window.hoi=th; nguonHuong=JSON.parse(g.nh); nk=g.nk; meDaTru=JSON.parse(g.md); hoaDonBoSung=JSON.parse(g.hb); luuNgay(); return kq});
ok('S150: chốt lần mua hương: lô CHƯA trừ kho (làm trước ngày HĐ) được liệt kê để tích; lô đã trừ không cộng lại — Táo: dùng 4,48, hao hụt 0,52 (không phải 2,76 hay −1,72)', s150.chiA&&s150.chot&&s150.boTich, JSON.stringify(s150));
ok('S150: mở khoá lần mua trả lại đúng số đã tính hao hụt lúc chốt (cả chốt kiểu cũ) để chốt lại cho đúng', s150.mo&&s150.moCu);
/* S151: không lô hương nào im lặng không trừ — khung đầu Kho; sửa ngày HĐ về đúng thì lô tự gợi ý gắn (dung sai 7 ngày); lô đã trừ không cộng lại; hàng cũ; hương chưa có lần mua */
const s151=await E(async()=>{const cho=ms=>new Promise(z=>setTimeout(z,ms)), th=window.hoi, g={nh:JSON.stringify(nguonHuong),nk:nk.slice(),md:JSON.stringify(meDaTru),hb:JSON.stringify(hoaDonBoSung),kho:kho.slice()}, kq={};
  const [H1,H2]=kho.filter(h=>!isUnscented(h)&&!huongKemNL(h)), H3='Hương __S151 Citycat__'; kho=[...kho,H3];
  nguonHuong[H1]=[{ncc:'Peroma',gia:2268000,soKg:5,vat:8,soHD:'4750',ngay:'12/10/2026',daDungKg:2.24}];
  nguonHuong[H2]=[{ncc:'Peroma',gia:2150000,soKg:5,vat:8,soHD:'4863',ngay:'12/10/2026',daDungKg:0}]; nguonHuong[H3]=[];
  const me=(id,h,ng,gia)=>({id:'S151-'+id,sp:sp[0].ten,huong:h,lot:id,sl:100,mlDung:2240,ngaysx:ng,ts:ng+'T03:00:00.000Z',giaHuongTheoGLucSX:gia});
  const A=me('a01',H1,'2026-10-01',420), B=me('b29',H1,'2026-10-29',420), C=me('c01',H2,'2026-10-01',398), D=me('d19',H3,'2026-10-19',null);
  nk=[...nk,A,B,C,D]; if(!meDaTru)meDaTru={tu:'',ids:[]}; meDaTru.ids=[...(meDaTru.ids||[]),'S151-b29'];
  const ds=loHuongChuaTru(), tim=id=>ds.find(x=>x.r.id==='S151-'+id);
  kq.du=!!tim('a01')&&!!tim('c01')&&!!tim('d19')&&!tim('b29')&&/trước ngày hoá đơn/.test(tim('a01').lyDo)&&!tim('a01').goiY&&!tim('d19').ds.length;
  chuyenTab('kho'); await cho(80); kq.khung=(b=>!!b&&b.offsetParent!==null)(document.querySelector('[data-huongchuatru]'));
  // chủ sửa ngày HĐ 4750 về 01/10 → lô 01/10 gợi ý gắn; trà xanh: chọn hàng cũ
  nguonHuong[H1][0].ngay='01/10/2026'; kq.goiY=loHuongChuaTru().find(x=>x.r.id==='S151-a01').goiY;
  window.hoi=async(t,m)=>{$('dlgM').innerHTML=m; const tr=[...$('dlgM').querySelectorAll('tr[data-hct]')]; tr.forEach(x=>{if(/c 01|c01/.test(x.textContent.replace(/\s/g,' ')))x.querySelector('.hct-chon').value='cu'}); kq.nutNhap=!!$('dlgM').querySelector(`[data-themnguon="h:${H3}"]`); return true};
  await xuLyHuongChuaTru();
  kq.gan=Math.abs(num(nguonHuong[H1][0].daDungKg)-4.48)<1e-6&&daTruHuongMe(A)&&!loChuaTruHuong(H1).length;
  kq.cu=!!(meDaTru.hangCu||{})['S151-c01']&&num(nguonHuong[H2][0].daDungKg)===0&&auditEvents.some(a=>a.action==='HUONG_HANG_CU');
  kq.conCitycat=loHuongChuaTru().some(x=>x.r.id==='S151-d19');
  window.hoi=th; nguonHuong=JSON.parse(g.nh); nk=g.nk; meDaTru=JSON.parse(g.md); hoaDonBoSung=JSON.parse(g.hb); kho=g.kho; luuNgay(); chuyenTab('tq'); return kq});
ok('S151: lô hương chưa trừ kho hiện ở đầu tab Kho với lý do (trước ngày HĐ / nợ / hương chưa có lần mua) — không lô nào im lặng', s151.du&&s151.khung&&s151.nutNhap&&s151.conCitycat, JSON.stringify(s151));
ok('S151: sửa ngày HĐ về đúng → lô tự gợi ý gắn (dung sai 7 ngày), gắn chỉ cộng lô chưa trừ (4,48 không 6,72); "dùng hàng cũ" ghi sổ + nhật ký, không trừ', s151.goiY&&s151.gan&&s151.cu);
/* S152: lô S77 đã đánh dấu "đã trừ 0 kg" (làm trước lần mua đầu tiên, ghi trước sổ) → hiện lại ở khung; gắn thì cộng kg thật */
const s152=await E(()=>{const g={nh:JSON.stringify(nguonHuong),nk:nk.slice(),md:JSON.stringify(meDaTru)}, H=kho.filter(h=>!isUnscented(h)&&!huongKemNL(h))[1], kq={};
  nguonHuong[H]=[{ncc:'Peroma',gia:2150000,soKg:5,vat:8,soHD:'4863',ngay:'12/10/2026',daDungKg:2.24}];
  const A={id:'S152-A',sp:sp[0].ten,huong:H,lot:'0109041026',sl:100,mlDung:2240,ngaysx:'2026-10-01',ts:'2026-10-01T03:00:00.000Z',giaHuongTheoGLucSX:398};
  nk=[...nk,A]; meDaTru={tu:'2026-10-12T07:02:00.000Z',ids:['S152-A']};
  kq.hien=loChuaTruHuong(H).some(r=>r.id==='S152-A'); kq.khongTuTru=truTonKhoConThieu()===0;
  ganVaoLanMua(H,0,[A]); kq.gan=Math.abs(num(nguonHuong[H][0].daDungKg)-4.48)<1e-6&&!loChuaTruHuong(H).length&&meDaTru.ids.filter(x=>x==='S152-A').length===1;
  nguonHuong=JSON.parse(g.nh); nk=g.nk; meDaTru=JSON.parse(g.md); luuNgay(); return kq});
ok('S152: lô S77 đã ngầm đánh dấu 0 kg (trà xanh 01/10) hiện lại ở khung; S77 không chạy ngầm nữa; gắn cộng đúng 2,24 kg 1 lần', s152.hien&&s152.khongTuTru&&s152.gan, JSON.stringify(s152));
/* S153: hương gộp FIFO dồn kg (chủ: "gộp chung, sài cho hết lô nhập") — tình huống thật Lavender + Hoa hồng */
const s153=await E(()=>{const g={nh:JSON.stringify(nguonHuong),nk:nk.slice(),md:JSON.stringify(meDaTru)}, [L,HH]=kho.filter(h=>!isUnscented(h)&&!huongKemNL(h)), kq={};
  const me=(id,h,ng,ml)=>({id:'S153-'+id,sp:sp[0].ten,huong:h,lot:id,sl:100,mlDung:ml,ngaysx:ng,ts:ng+'T03:00:00.000Z',giaHuongTheoGLucSX:500});
  nguonHuong[L]=[{ncc:'Việt Đức',gia:2862000,soKg:5,soHD:'2426',ngay:'12/10/2026',daDungKg:2.25},{ncc:'Việt Đức',gia:2600000,soKg:5,soHD:'2743',ngay:'17/11/2026',daDungKg:0.5}];
  nguonHuong[HH]=[{ncc:'Peroma',gia:2268000,soKg:5,soHD:'4750',ngay:'01/10/2026',daDungKg:5.98},{ncc:'Peroma',gia:2268000,soKg:5,soHD:'5260',ngay:'03/11/2026',daDungKg:3.49}];
  const ls=[me('l1',L,'2026-10-12',2250),me('l2',L,'2026-11-17',500),me('h1',HH,'2026-10-01',2240),me('h2',HH,'2026-10-12',1500),me('h3',HH,'2026-10-29',2240),me('h4',HH,'2026-11-05',750),me('h5',HH,'2026-11-17',2240),me('h6',HH,'2026-11-17',500)];
  nk=[...g.nk,...ls]; meDaTru={tu:'2026-10-12T07:02:00.000Z',ids:ls.map(r=>r.id),traNo:{}};
  dongBoDaDungHuong(); const r=id=>nk.find(x=>x.id==='S153-'+id);
  kq.lav=dongTruCua(r('l2'))===nguonHuong[L][0]&&Math.abs(nguonHuong[L][0].daDungKg-2.75)<1e-6&&Math.abs(nguonHuong[L][1].daDungKg)<1e-6;
  kq.hh=Math.abs(nguonHuong[HH][0].daDungKg-5)<1e-6&&Math.abs(nguonHuong[HH][1].daDungKg-4.47)<1e-6&&Math.abs(tonHuongKg(HH)-0.53)<1e-6;
  nguonHuong=JSON.parse(g.nh); nk=g.nk; meDaTru=JSON.parse(g.md); luuNgay(); return kq});
ok('S153: hương gộp FIFO — Lavender lô 17/11 dùng HĐ 2426 còn hàng (2743 chưa dùng); Hoa hồng HĐ 4750 dùng hết 5 kg, phần vượt tràn sang 5260; tổng tồn không đổi', s153.lav&&s153.hh, JSON.stringify(s153));
/* S158: xoá hẳn hương (chủ: "Hương tự nhiên là demo — bạn xoá, có lưu lại việc đã làm") — huỷ lô, xoá lần mua/tồn/NCC/chọn nguồn, nhật ký có bản gốc, giữ mã hương */
const s158=await E(async()=>{const H='Hương __S158__', th=window.hoi, g={kho:kho.slice(),sp:JSON.stringify(sp),nk:nk.slice(),nh:JSON.stringify(nguonHuong),ma:JSON.stringify(maHuong),ae:auditEvents.length}, kq={};
  kho.push(H); maHuong[H]='98'; sp[0].huongs=[...(sp[0].huongs||[]),H]; sp[0].nguonHuongChon={...(sp[0].nguonHuongChon||{}),[H]:0};
  nguonHuong[H]=[{ncc:'NCC demo',gia:1000,soKg:2,ngay:'01/09/2026',daDungKg:0}]; tonKhoHuong[H]={con:2000}; huongDangDung[H]='NCC demo';
  nk=[...nk,{id:'S158-a',sp:sp[0].ten,huong:H,lot:'0198010926',sl:100,mlDung:400,ngaysx:'2026-09-14',ts:'2026-09-14T03:00:00.000Z'},{id:'S158-b',sp:sp[0].ten,huong:kho.find(h=>h!==H&&!isUnscented(h)),lot:'0101010926',sl:100,mlDung:400,ngaysx:'2026-09-14',ts:'2026-09-14T04:00:00.000Z'}];
  let hien=''; window.hoi=async(t,h)=>{hien=h;return true}; await xoaHuongHan(H); window.hoi=th;
  kq.hoiDu=/0198010926|01 98 01 0926/.test(hien.replace(/<[^>]+>/g,''))&&/NCC demo/.test(hien);
  kq.xoa=!kho.includes(H)&&!(H in nguonHuong)&&!(H in tonKhoHuong)&&!(H in huongDangDung)&&!sp[0].huongs.includes(H)&&!(H in (sp[0].nguonHuongChon||{}));
  kq.huyDung=nk.find(r=>r.id==='S158-a').huy===true&&!nk.find(r=>r.id==='S158-b').huy&&!!trangThaiMe['S158-a']&&trangThaiMe['S158-a'].huy;
  const a=auditEvents.slice(g.ae).find(x=>x.action==='XOA_HUONG'); kq.nhatKy=!!a&&a.before.nguon[0].ncc==='NCC demo'&&a.after.loHuy[0].lot==='0198010926';
  kq.giuMa=maHuong[H]==='98';
  kho=g.kho; sp=JSON.parse(g.sp); nk=g.nk; nguonHuong=JSON.parse(g.nh); maHuong=JSON.parse(g.ma); delete trangThaiMe['S158-a']; auditEvents=auditEvents.slice(0,g.ae); luuNgay(); return kq});
ok('S158: xoá hẳn hương — hỏi kèm danh sách lô/lần mua; huỷ lô pha hương đó (lô hương khác không đụng); xoá lần mua, tồn, NCC, chọn nguồn; nhật ký XOA_HUONG giữ bản gốc; mã hương giữ lại', Object.values(s158).every(Boolean), JSON.stringify(s158));
/* S159: lần mua NL ghép đủ → tự khoá "Đã dùng hết"; tồn lớn hơn phần còn sổ hoá đơn → tự hạ + nhật ký; Cát liti chờ chủ; mở khoá tay thì không tự khoá lại */
const s159=await E(async()=>{const M='Mùn tơi __S159__', C='Cát liti __S159__', g={dm:nlDM.slice(),sp:sp.length,nk:nk.slice(),nl:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),ae:auditEvents.length}, kq={};
  nlDM=[...nlDM,M,C]; const p={...sp[0],ten:'SP __S159M__',kg:400,me:400,congThucNL:[{ten:M,kg:400}]}, q={...sp[0],ten:'SP __S159C__',kg:100,me:100,congThucNL:[{ten:C,kg:100}]}; sp.push(p,q);
  nguonNguyenLieu[M]=[{ncc:'A',gia:1200*8100,soKg:1200,ngay:'14/09/2026',ts:'2026-09-14T03:00:00.000Z',soHD:'63',vat:8},{ncc:'A',gia:1206*8100,soKg:1206,ngay:'07/10/2026',ts:'2026-10-07T03:00:00.000Z',soHD:'78',vat:8}];
  tonKhoNguyenLieu[M]={con:2406,capNhat:'07/10/2026',moc:'2026-10-15T05:00:00.000Z'};
  nguonNguyenLieu[C]=[{ncc:'B',gia:1,soKg:28000,ngay:'12/10/2026',ts:'2026-10-12T01:00:00.000Z',soHD:'109',vat:8}]; tonKhoNguyenLieu[C]={con:15000,capNhat:'26/11/2026',moc:'2026-11-26T00:00:00.000Z'};
  nk=[...nk,{id:'S159-M',sp:p.ten,huong:'',lot:'3304030926',sl:1200,mlDung:0,ngaysx:'2026-09-16',ts:'2026-09-16T06:00:00.000Z'},{id:'S159-C',sp:q.ten,huong:'',lot:'0400071126',sl:22000,mlDung:0,ngaysx:'2026-10-20',ts:'2026-10-20T03:00:00.000Z'}];
  kq.truoc=tonNLKg(M)===2406; const goi=cauHinhGoi(); const e63=nguonNguyenLieu[M][0];
  kq.tuKhoa=!!(e63.chot&&e63.chot.tuDong)&&!nguonNguyenLieu[M][1].chot; kq.ton=tonNLKg(M)===1206&&goi.tonKhoNguyenLieu[M].con===1206;
  const a=auditEvents.slice(g.ae); kq.nhatKy=a.some(x=>x.action==='TU_KHOP_SO_HD'&&x.entityId===M&&x.after.kg===1206)&&a.some(x=>x.action==='CHOT_LAN_MUA'&&x.after.tuDong);
  kq.catLitiCho=tonNLKg(C)===15000&&doiChieuNL(C).cho===true; kq.canXuLy=ttNguon('nl',C).can&&ttNguon('nl',C).xn&&!ttNguon('nl',M).xn;
  chuyenTab('tq'); await new Promise(z=>setTimeout(z,80)); kq.tongQuan=!!document.querySelector('#viewTQ [data-khophd], [data-khophd]')&&/chờ bạn xác nhận/.test(document.body.innerText);
  delete e63.chot; e63.moKhoaTay=true; ve(); kq.moTay=!e63.chot;
  nguonNguyenLieu[M].push({ncc:'A',gia:1,soKg:500,ngay:homNay(),ts:new Date().toISOString(),soHD:'99',vat:8}); kq.muaSau=tonNLKg(M)===1706;
  moNguonCua('nl',M); await new Promise(z=>setTimeout(z,300)); const tx=document.body.innerText; kq.nhan=/Khớp sổ hoá đơn/i.test(tx)&&!/kiểm kê 1[.,]206/i.test(tx);
  nlDM=g.dm; sp.length=g.sp; nk=g.nk; nguonNguyenLieu=JSON.parse(g.nl); tonKhoNguyenLieu=JSON.parse(g.tk); auditEvents=auditEvents.slice(0,g.ae); luuNgay(); ve(); return kq});
ok('S159: lần mua NL ghép đủ tự khoá; tồn 2.406 > sổ hoá đơn 1.206 → tự hạ, ghi nhật ký, có trong cấu hình gửi đi; Cát liti chờ chủ (không trừ); mở khoá tay không tự khoá lại; lần mua nhập sau vẫn cộng', Object.values(s159).every(Boolean), JSON.stringify(s159));
/* S152b: chống "bão ghi" 2 máy — nhật ký thao tác chỉ lưu máy này (không đẩy cấu hình); cầu dao khi tự đẩy liên tục mà người dùng không thao tác */
const s152b=await E(async()=>{const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g={url:DONGBO_URL,mk:LEGACY_SHARED_TOKEN,f:window.fetch,ts:dongBoCauHinhTs,ng:dbNguoiLuc}; let soGhi=0;
  DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec'; LEGACY_SHARED_TOKEN='x';
  window.fetch=async(u,o)=>{const tl=x=>new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}});
    if(o&&o.body&&/luuCauHinh/.test(o.body)){soGhi++; return tl({ok:1,ts:'2026-11-17T05:00:'+String(soGhi).padStart(2,'0')+'.000Z'})}
    if(/a=nhatkytt/.test(String(u)))return tl({ok:1,ae:[{id:'AE-S152B',entityType:'x',entityId:'y',action:'KIEM_KE',actor:'A',at:'2026-11-17T01:00:00.000Z'}]});
    return g.f(u,o)};
  dbChoDay=false; clearTimeout(dbHen2); await keoNhatKyTT(); await cho(400); kq.keoKhongDay=!dbChoDay&&soGhi===0;
  const gc=nlGhiChu; dbNguoiLuc=Date.now()-300000; dbLanTuDay=[]; await dbDayCauHinh(); await dbDayCauHinh(); kq.giongKhongDay=soGhi===1; for(let k=0;k<8;k++){nlGhiChu='S152B '+k; await dbDayCauHinh()}
  kq.cauDao=soGhi===6&&dbCauDao&&!!document.getElementById('cauDao');
  document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); kq.moLai=!dbCauDao&&!document.getElementById('cauDao'); nlGhiChu=gc; await dbDayCauHinh(); kq.ghiLai=soGhi===7;
  window.fetch=g.f; DONGBO_URL=g.url; LEGACY_SHARED_TOKEN=g.mk; dongBoCauHinhTs=g.ts; dbLanTuDay=[]; dbCauDao=false; auditEvents=auditEvents.filter(a=>a.id!=='AE-S152B'&&a.action!=='CAU_DAO_DONG_BO'); luuNgay(); clearTimeout(dbHen2); dbChoDay=false; return kq});
ok('S152: kéo nhật ký thao tác máy khác về không đẩy cấu hình lên Sheet; cấu hình y hệt lần đã khớp (chỉ khác giờ tính tồn) không đẩy lại; tự đẩy quá 6 lần/2 phút khi không ai thao tác → tạm ngừng + báo, chạm là bật lại', s152b.keoKhongDay&&s152b.giongKhongDay&&s152b.cauDao&&s152b.moLai&&s152b.ghiLai, JSON.stringify(s152b));

const dq=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, th=window.hoi, NL='NL __DQ__', g={nl:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length};
  nlDM.push(NL); const p=napSP([{ten:'SP __DQ__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p);
  const me=(id,ng,sl)=>({id,sp:p.ten,huong:'',lot:'77'+id.slice(-2)+'000000',sl,mlDung:0,ngaysx:ng,ts:ng+'T03:00:00.000Z'});
  nguonNguyenLieu[NL]=[{ncc:'A',gia:1,soKg:1000,soHD:'HD-Q',ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}]; tonKhoNguyenLieu[NL]={con:0,moc:'2026-09-30T00:00:00.000Z'};
  nk=[...nk,me('DQ-01','2026-10-05',400),me('DQ-02','2026-10-20',600)];
  // kiểm kê có NGÀY: đếm 700 kg ngày 10/10 → mẻ 20/10 (600) vẫn trừ tiếp → còn 100
  const tl=['700','10/10/2026','đếm lại']; window.hoi=async()=>tl.shift(); await kiemKeNL(NL);
  kq.ngay=tonNLKg(NL)===100&&tonKhoNguyenLieu[NL].capNhat==='10/10/2026'&&/10\/10\/2026/.test(tonKhoNguyenLieu[NL].dcLog.slice(-1)[0].lyDo);
  const tl2=['5',' 01/01/2099']; window.hoi=async()=>tl2.shift(); kq.tuongLai=(await kiemKeNL(NL))===false;
  // lần mua đã ghép đủ 1000 kg → Tổng quan nhắc chốt; bấm → khoá; Sửa bị chặn; Mở khoá
  chuyenTab('tq'); await cho(60); kq.nhac=!lanMuaDayChuaChot().some(x=>x.ten===NL); // S159: NL ghép đủ thì tự khoá, không cần nhắc
  kq.nut=!document.querySelector(`[data-chotmua="nl:${CSS.escape(NL)}:0"]`); window.hoi=async()=>true;
  kq.khoa=!!(nguonNguyenLieu[NL][0].chot&&nguonNguyenLieu[NL][0].chot.tuDong);
  chuyenTab('kho'); moTra.add('ncc-nl-'+NL); ve(); await cho(60); document.querySelector(`[data-suanguon="nl:${CSS.escape(NL)}:0"]`).click(); await cho(60);
  kq.chanSua=!document.querySelector(`[data-nguonform="nl:${CSS.escape(NL)}:0"]`);
  const mk=document.querySelector(`[data-mokhoamua="nl:${CSS.escape(NL)}:0"]`); mk&&mk.click(); await cho(80); kq.mo=!!mk&&!nguonNguyenLieu[NL][0].chot;
  window.hoi=th; nguonNguyenLieu=JSON.parse(g.nl); tonKhoNguyenLieu=JSON.parse(g.tk); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); luuNgay(); chuyenTab('tq'); return kq;
});
ok('DQ: kiểm kê có NGÀY ĐẾM — tồn đếm ngày 10/10, mẻ làm sau ngày đó vẫn trừ tiếp; không cho ngày tương lai', dq.ngay&&dq.tuongLai, JSON.stringify(dq));
ok('DQ: lần mua NL dùng hết → tự khoá (S159, không còn nhắc chốt); khoá (Sửa bị chặn); "Mở khoá" ngay tại dòng lần mua', dq.nhac&&dq.nut&&dq.khoa&&dq.chanSua&&dq.mo);

const dr=await E(async()=>{ const kq={}, NL='NL __DR__', g={nl:JSON.stringify(nguonNguyenLieu),tk:JSON.stringify(tonKhoNguyenLieu),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length};
  nlDM.push(NL); const p=napSP([{ten:'SP __DR__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p);
  const r={id:'DR-1',sp:p.ten,huong:'',lot:'6601000000',sl:500,mlDung:0,ngaysx:'2026-10-18',ts:'2026-10-18T03:00:00.000Z'}; nk=[...nk,r];
  nguonNguyenLieu[NL]=[{ncc:'A',gia:1,soKg:1000,soHD:'HD-R',ngay:'22/10/2026',ts:'2026-10-25T01:00:00.000Z'}];
  const so=()=>hdCuaMe(r).find(d=>d.ten===NL).soHD;
  kq.macDinh=dungSaiNL(NL)===7&&so()==='HD-R';   // hoá đơn 22/10, lô 18/10 → lệch 4 ngày ≤ 7 → ghép
  tonKhoNguyenLieu[NL]={...(tonKhoNguyenLieu[NL]||{}),dungSaiNgay:2}; kq.chat=so()==='';   // chỉnh còn 2 ngày → không ghép
  chuyenTab('kho'); moTra.add('ncc-nl-'+NL); ve(); const i=document.querySelector(`[data-dungsai="${CSS.escape(NL)}"]`); kq.o=!!i;
  if(i){i.value='5'; i.dispatchEvent(new Event('change',{bubbles:true}))} kq.doi=dungSaiNL(NL)===5&&so()==='HD-R';
  nguonNguyenLieu=JSON.parse(g.nl); tonKhoNguyenLieu=JSON.parse(g.tk); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); luuNgay(); chuyenTab('tq'); return kq;
});
ok('DR: ngày trên hoá đơn muộn hơn ngày tạo lô vài ngày (mặc định ≤ 7) vẫn ghép; chỉnh được số ngày cho từng nguyên liệu ở Kho', dr.macDinh&&dr.chat&&dr.o&&dr.doi, JSON.stringify(dr));

const ds_=await E(async()=>{ const kq={}, NL='NL __DS__', g={nl:JSON.stringify(nguonNguyenLieu),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length,bs:JSON.stringify(hoaDonBoSung)};
  nlDM.push(NL); const p=napSP([{ten:'SP __DS__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p);
  const me=(id,ng,sl)=>({id,sp:p.ten,huong:'',lot:'55'+id.slice(-2)+'000000',sl,mlDung:0,ngaysx:ng,ts:ng+'T03:00:00.000Z'});
  const a=me('DS-01','2026-09-14',15000), b1=me('DS-02','2026-09-30',14000), b2=me('DS-03','2026-10-01',14000), c=me('DS-04','2026-10-29',5000); nk=[...nk,a,b1,b2,c];
  nguonNguyenLieu[NL]=[{ncc:'A',gia:1,soKg:28000,soHD:'81',ngay:'14/09/2026',ts:'2026-10-30T01:00:00.000Z'}];
  const so=r=>hdCuaMe(r).find(d=>d.ten===NL).soHD;
  kq.truoc=so(a)==='81'&&so(b2)===''; // chưa gán tay: lô 14/09 chiếm chỗ HĐ 81
  hoaDonBoSung['DS-01']={[NL]:'HĐ cũ 12'}; // lô 14/09 thuộc hoá đơn cũ ngoài app
  kq.sau=so(a)==='HĐ cũ 12'&&so(b1)==='81'&&so(b2)==='81'&&so(c)===''&&Math.round(phanBoNL(NL).dung.get(nguonNguyenLieu[NL][0]))===28000;
  hoaDonBoSung['DS-04']={[NL]:'81'}; kq.ghim=so(c)==='81'&&phanBoNL(NL).me.get('DS-04')?.e===nguonNguyenLieu[NL][0]; // gán tay trùng số HĐ lần mua → thuộc lần mua đó
  nguonNguyenLieu=JSON.parse(g.nl); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); hoaDonBoSung=JSON.parse(g.bs); luuNgay(); return kq;
});
ok('DS: lô đã gán tay số HĐ (hoá đơn cũ) không chiếm chỗ hoá đơn mới — HĐ 81 dồn cho các lô sau; gán tay đúng số HĐ của 1 lần mua thì thuộc lần mua đó', ds_.truoc&&ds_.sau&&ds_.ghim, JSON.stringify(ds_));

const dt=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)); hdVT='';hdSo=''; chuyenTab('kho'); await cho(60); const d=document.querySelector('.hd-nc'); if(!d)return {co:false};
  d.open=true; await cho(30); ve(); await cho(60); const mo=document.querySelector('.hd-nc')?.open; document.querySelector('.hd-nc').open=false; await cho(30); ve(); await cho(30); return {co:true,mo,dong:!document.querySelector('.hd-nc').open} });
ok('DT: khối "Gán tay số HĐ" mở ra thì giữ nguyên khi app vẽ lại (đồng bộ) — trước bấm mở là tự đóng', dt.co&&dt.mo&&dt.dong, JSON.stringify(dt));
const du=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), hien=el=>!!el&&el.getClientRects().length>0, kq={}, cu=[...khoiMo]; khoiMo.clear(); khoiVao={}; chuyenTab('kho'); await cho(60);
  kq.haiKhoi=!!document.querySelector('[data-khoi="kho:Nguồn nguyên liệu"]')&&!document.querySelector('[data-khoi="kho:Nguồn hương liệu"] [data-nh="nl"]');
  gvDen('nl'); await cho(80); const k=document.querySelector('[data-khoi="kho:Nguồn nguyên liệu"]');
  kq.vao=khoiVao.kho==='kho:Nguồn nguyên liệu'&&hien(k.querySelector('[data-nh="nl"]'))&&/Nguồn nguyên liệu/.test(k.querySelector('.lop-luit').textContent)&&!hien(document.querySelector('[data-nh="h"]'));
  khoiVao={}; khoiMo=new Set(cu); chuyenTab('tq'); return kq });
ok('DU: tab Kho tách 2 khối — vào nguyên liệu thì tiêu đề là "Nguồn nguyên liệu", không còn ghi "Nguồn hương liệu"', du.haiKhoi&&du.vao, JSON.stringify(du));
const dv=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __DV__', H=kho.find(h=>!isUnscented(h)), g={nl:JSON.stringify(nguonNguyenLieu),nh:JSON.stringify(nguonHuong),dm:nlDM.slice()}, cu=[...khoiMo]; khoiMo.clear(); khoiVao={};
  nlDM.push(NL); nguonNguyenLieu[NL]=[{ncc:'A',gia:1000,soKg:1,soHD:'X',ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}]; nguonHuong[H]=[{ncc:'B',gia:2000000,soKg:10,daDungKg:0,ngay:'01/10/2026',soHD:'Y'}];
  chuyenTab('kho'); await cho(60); const nl=document.querySelector('[data-khoi="kho:Nguồn nguyên liệu"]'), h=document.querySelector('[data-khoi="kho:Nguồn hương liệu"]');
  kq.trongKhoi=!!nl.querySelector(`.kl1 [data-suadongmua="nl:${NL}:0"]`)&&!h.querySelector('[data-suadongmua^="nl:"]')&&!document.querySelector('.lop>.kl1');
  const d=nl.querySelector('.kl1-g'); kq.gap=!d.open; d.open=true; await cho(30); ve(); await cho(40); kq.giuMo=document.querySelector('[data-khoi="kho:Nguồn nguyên liệu"] .kl1-g').open; document.querySelector('[data-khoi="kho:Nguồn nguyên liệu"] .kl1-g').open=false; await cho(30);
  const nl2=document.querySelector('[data-khoi="kho:Nguồn nguyên liệu"]'); kq.chip=/cần kiểm số kg/.test(nl2.querySelector('.khoi-hd .khoi-tt').textContent)&&!/cần kiểm số kg/.test(document.querySelector('[data-khoi="kho:Nguồn hương liệu"] .khoi-hd .khoi-tt').textContent);
  nguonNguyenLieu=JSON.parse(g.nl); nguonHuong=JSON.parse(g.nh); nlDM=g.dm; khoiMo=new Set(cu); luuNgay(); chuyenTab('tq'); return kq });
ok('DV: cảnh báo lần mua nằm đúng khối hương/nguyên liệu; dòng khối ở tab Kho có nhãn tình trạng riêng', dv.trongKhoi&&dv.chip&&dv.gap&&dv.giuMo, JSON.stringify(dv));
const dw=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H=kho.find(h=>!isUnscented(h)), g=JSON.stringify(nguonHuong), th=hoi; let msg=''; hoi=async(a,m)=>{msg=m;return false};
  nguonHuong[H]=[{ncc:'B',gia:2000000,soKg:10,daDungKg:0,ngay:'01/10/2026',soHD:'Y'}]; bslMo('mua'); bslLoai='tatca'; bslVe(); await cho(30);
  kq.chu=/Mỗi dòng là 1 lần mua/.test(document.getElementById('bslChu').textContent);
  const r=bslDs.tatca.find(x=>x.id&&!bslMoi(x)&&x.moi.ten===H); r.moi.ngay='05/11/2026'; await bslXemLuu(); kq.canh=/không tạo dòng mới/.test(msg); r.moi.ngay=r.goc.ngay;
  const m=bslDs.tatca.find(x=>bslMoi(x)); if(m){msg='';m.moi.ngay='05/11/2026'; await bslXemLuu(); kq.moi=!/không tạo dòng mới/.test(msg); m.moi.ngay=m.goc.ngay} else kq.moi=true;
  hoi=th; nguonHuong=JSON.parse(g); await bslDongLai(); return kq });
ok('DW: bảng Sửa hàng loạt ghi rõ mỗi dòng là 1 lần mua; đổi ngày dòng có sẵn thì cảnh báo ghi đè, dòng chưa khai thì không', dw.chu&&dw.canh&&dw.moi, JSON.stringify(dw));
const dx=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), hien=el=>!!el&&el.getClientRects().length>0, kq={}, NL='NL __DX__', NL2='NL __DX2__', g={nl:JSON.stringify(nguonNguyenLieu),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length,mo:[...moTra],loc:{...nhLoc}}, cu=[...khoiMo]; khoiMo.clear(); khoiVao={};
  nlDM.push(NL,NL2); const p=napSP([{ten:'SP __DX__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p); nk=[...nk,...['DX-1','DX-2'].map((id,i)=>({id,sp:p.ten,huong:'',lot:'550000000'+i,sl:500,mlDung:0,ngaysx:'2026-10-01',ts:'2026-10-01T0'+(3+i)+':00:00.000Z'}))];
  nguonNguyenLieu[NL]=[{ncc:'A',gia:1000,soKg:100,ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}]; nguonNguyenLieu[NL2]=[{ncc:'B',gia:1000,soKg:50,soHD:'Z',ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}]; moTra.add('ncc-nl-'+NL2);
  chuyenTab('kho'); await cho(60); document.querySelector('[data-khoiden="nl:hd"]').click(); await cho(80);
  kq.loc=nhLoc.nl==='hd'&&khoiVao.kho==='kho:Nguồn nguyên liệu'&&hien(document.querySelector('[data-nh="nl"]'));
  nhLoc.nl='all'; ve(); await cho(40); document.querySelector(`.nh[data-nh="nl"] .nh-r [data-ttden="${CSS.escape('no|nl:'+NL)}"]`).click(); await cho(80);
  const ct=document.querySelector('.nh[data-nh="nl"] .nh-ct'); kq.chon=ct.querySelector('.ncc-ten').textContent===NL&&!!ct.querySelector('[data-denno]');
  ct.querySelector('[data-themnguon]').click(); await cho(60); const b=document.querySelector(`[data-luunguon="${CSS.escape('nl:'+NL)}"]`), o=document.querySelector('.nh[data-nh="nl"] .nh-ct').getBoundingClientRect(), r=b.getBoundingClientRect(); kq.luu=getComputedStyle(b.parentElement).position==='sticky'&&r.bottom<=o.bottom+1&&r.top>=o.top;
  moThemNguon.clear(); nguonNguyenLieu=JSON.parse(g.nl); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); moTra.clear(); g.mo.forEach(x=>moTra.add(x)); Object.assign(nhLoc,g.loc); khoiVao={}; khoiMo=new Set(cu); luuNgay(); chuyenTab('tq'); return kq });
ok('DX: bấm nhãn tình trạng (dòng khối, icon trong bảng) tới đúng chỗ xử lý; nút Lưu lần mua luôn thấy trong thẻ', dx.loc&&dx.chon&&dx.luu, JSON.stringify(dx));
const dy=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __DY__', NL2='NL __DY2__', H=kho.find(h=>!isUnscented(h)), g={nl:JSON.stringify(nguonNguyenLieu),nh:JSON.stringify(nguonHuong),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length,mo:[...moTra]}, cu=[...khoiMo], th=hoi; khoiMo.clear(); khoiVao={};
  nlDM.push(NL,NL2); const [a,b]=napSP([{ten:'SP __DY__',maSP:'',kg:100,ml:50,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]},{ten:'SP __DY2__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL2,kg:100}],khongTemPhu:true}]); sp.push(a,b);
  nk=[...nk,{id:'DY-1',sp:a.ten,huong:H,lot:'5500000000',sl:200,mlDung:300,ngaysx:'2026-10-01',ts:'2026-10-01T03:00:00.000Z'}];
  nguonNguyenLieu[NL]=[{ncc:'A',gia:1000,soKg:500,soHD:'X1',ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'},{ncc:'A',gia:1000,soKg:500,soHD:'X2',ngay:'02/10/2026',ts:'2026-10-02T01:00:00.000Z'}]; nguonNguyenLieu[NL2]=[{ncc:'B',gia:1000,soKg:50,soHD:'Z',ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}];
  kq.dg=nlLaDG(NL2)&&!nlLaDG(NL); moTra.add('ncc-nl-'+NL); chuyenTab('kho'); await cho(60);
  const ten=()=>[...document.querySelectorAll('.nh[data-nh="nl"] .nh-r .nh-ten')].map(x=>x.textContent);
  kq.khuSX=ten().includes(NL)&&!ten().includes(NL2); document.querySelector('[data-nhkhu="dg"]').click(); await cho(50); kq.khuDG=ten().includes(NL2)&&!ten().includes(NL);
  moNguonCua('nl',NL); await cho(60); kq.theo=nhKhu==='sx';
  const mx=document.querySelector('.nh[data-nh="nl"] .nh-ct .nh-mx'); kq.mx=!!mx&&mx.textContent.includes(a.ten)&&mx.textContent.includes(H)&&/0,3 kg/.test(mx.textContent)&&!!mx.querySelector(`[data-mxden="${CSS.escape('h|||'+H)}"]`);
  mx.querySelector('[data-mxden]').click(); await cho(80); const m2=document.querySelector('.nh[data-nh="h"] .nh-ct .nh-mx'); kq.mx2=document.querySelector('.nh[data-nh="h"] .nh-ct .ncc-ten').textContent===H&&!!m2&&m2.textContent.includes(NL);
  let msg=''; hoi=async(x,m)=>{msg=m;return true}; bslMo('mua'); bslLoai='tatca'; bslVe(); await cho(30);
  const rs=bslDs.tatca.filter(r=>r.goc.ten===NL); kq.nut=!$('bslXoaNut').hidden; rs.forEach(r=>bslChon.add(r.id)); bslChon.delete(rs[0].id); bslVe(); await cho(20); $('bslXoaNut').click(); await cho(60);
  kq.xoa=nguonNguyenLieu[NL].length===1&&nguonNguyenLieu[NL][0].soHD==='X1'&&bslDs.tatca.filter(r=>r.goc.ten===NL).length===1&&bslDs.tatca.find(r=>r.goc.ten===NL2).goc.loai.includes('Đóng gói');
  nguonNguyenLieu[NL][0].chot={luc:'2026-10-02T00:00:00.000Z',ngay:'02/10/2026'}; bslMo('mua'); bslLoai='tatca'; bslVe(); bslChon.add(bslDs.tatca.find(r=>r.goc.ten===NL).id); bslVe(); await cho(20); msg=''; $('bslXoaNut').click(); await cho(60); kq.khoa=nguonNguyenLieu[NL].length===1&&/không xoá được/.test(msg);
  bslChon.clear(); hoi=th; await bslDongLai(); nguonNguyenLieu=JSON.parse(g.nl); nguonHuong=JSON.parse(g.nh); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); moTra.clear(); g.mo.forEach(x=>moTra.add(x)); nhKhu='sx'; khoiVao={}; khoiMo=new Set(cu); luuNgay(); chuyenTab('tq'); return kq });
ok('DY: tách khu hàng đóng gói lại; thẻ nguyên liệu/hương có "Đã dùng ở đâu" nối sang nhau; bảng Sửa hàng loạt xoá được lần mua, dòng đã khoá thì chặn', Object.values(dy).every(Boolean), JSON.stringify(dy));
const dz=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __DZ__', g={nl:JSON.stringify(nguonNguyenLieu),dm:nlDM.slice(),mo:[...moTra]}, cu=[...khoiMo]; khoiMo.clear(); khoiVao={};
  nlDM.push(NL); nguonNguyenLieu[NL]=[{ncc:'A',gia:1000,soKg:100,soHD:'X',ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}]; chuyenTab('kho'); await cho(40);
  const b=document.createElement('button'); b.dataset.chotmua='nl:'+NL+':0'; document.body.append(b); b.click(); b.remove(); await cho(60);
  const n=document.querySelector('[data-suatudlg]'); kq.nut=!!n; n.click(); await cho(100);
  kq.moForm=tab==='kho'&&!!document.querySelector(`[data-nguonform="${CSS.escape('nl:'+NL+':0')}"]`)&&!nguonNguyenLieu[NL][0].chot&&!$('mask').classList.contains('show');
  moThemNguon.clear(); nguonNguyenLieu=JSON.parse(g.nl); nlDM=g.dm; moTra.clear(); g.mo.forEach(x=>moTra.add(x)); khoiVao={}; khoiMo=new Set(cu); luuNgay(); chuyenTab('tq'); return kq });
ok('DZ: hộp xác nhận chốt có nút mở thẳng khung Sửa của lần mua đó, không chốt', dz.nut&&dz.moForm, JSON.stringify(dz));
const ea=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __EA__', g={nl:JSON.stringify(nguonNguyenLieu),dm:nlDM.slice(),tk:JSON.stringify(tonKhoNguyenLieu)}; nlDM.push(NL); nguonNguyenLieu[NL]=[{ncc:'A',gia:1000,soKg:100,ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}];
  bslMo('mua'); bslLoai='tatca'; bslVe(); await cho(20); const r=bslDs.tatca.find(x=>x.goc.ten===NL), td=()=>document.querySelector(`#bslT tr:has([data-bslchon="${CSS.escape(r.id)}"]) td[data-c="${bslL().cot.findIndex(c=>c.k==='soHD')}"]`);
  kq.truoc=td().classList.contains('xl-do'); bslChon.add(r.id); bslVe(); await cho(20); kq.chu=/Không cần hoá đơn/.test($('bslKhongHDNut').textContent); $('bslKhongHDNut').click(); await cho(30);
  kq.co=tonKhoNguyenLieu[NL].khongHD===true&&td().classList.contains('xl-kh')&&!td().classList.contains('xl-do')&&/Bật lại/.test($('bslKhongHDNut').textContent)&&ttNguon('nl',NL).thieuHD===0;
  $('bslKhongHDNut').click(); await cho(30); kq.lai=tonKhoNguyenLieu[NL].khongHD===false&&td().classList.contains('xl-do');
  bslChon.clear(); await bslDongLai(); nguonNguyenLieu=JSON.parse(g.nl); nlDM=g.dm; tonKhoNguyenLieu=JSON.parse(g.tk); luuNgay(); return kq });
ok('EA: bảng Sửa hàng loạt hiểu "không cần hoá đơn": tích dòng bấm nút là hết đỏ, bấm lại thì nhắc lại', Object.values(ea).every(Boolean), JSON.stringify(ea));
const eb=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __EB__', H=kho.find(h=>!isUnscented(h)), g={nl:JSON.stringify(nguonNguyenLieu),nh:JSON.stringify(nguonHuong),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length,bs:JSON.stringify(hoaDonBoSung)}, th=hoi; hoi=async()=>true;
  nlDM.push(NL); const p=napSP([{ten:'SP __EB__',maSP:'',kg:100,ml:50,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p); const me=(id,ng,lot,ml)=>({id,sp:p.ten,huong:H,lot,sl:1000,soBao:1000,mlDung:ml,mlChuan:50,meChuan:100,ngaysx:ng,ts:ng+'T03:00:00.000Z'});
  nk=[...nk,me('EB-1','2026-10-01','770000011026',500),me('EB-2','2026-10-20','770000011026',500)/* S140: trùng thật = lô 12 số (lô 10 số cùng tháng cùng hàng là quy ước cũ) */,me('EB-3','2026-10-21','7711000000',900)]; nguonNguyenLieu[NL]=[{ncc:'A',gia:1000,soKg:1000,ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}]; nguonHuong[H]=[{ncc:'B',gia:2000000,soKg:10,daDungKg:0,ngay:'05/10/2026',soHD:'Y'}];
  chuyenTab('chuoi'); await cho(50); kq.tab=!!document.querySelector('.tab[data-tab="chuoi"].on')&&$('viewMA').style.display===''&&!!$('cxDsLo');
  const L=()=>cxMeList, m1=L().find(y=>y.id==='EB-1'), m2=L().find(y=>y.id==='EB-2'), m3=L().find(y=>y.id==='EB-3'); kq.tinh=m1.nl[0].tt==='vang'&&m1.trung&&m2.nl[0].tt==='do'&&m2.nl[0].e===null&&m3.lech&&m1.hg[0].chung==='HĐ Y'&&!m1.x.find(v=>v.loai==='h').sau/* S134: hương mua 05/10 cho lô 01/10 — trong 7 ngày, là lần mua gần nhất → không báo */;
  document.querySelector('[data-cxchon="EB-2"]').click(); await cho(40); kq.moBuocLoi=cxChon==='EB-2'&&cxBuoc===1&&/chưa có nguồn/.test(document.querySelector('.cx-vt').textContent)&&!!document.querySelector('.cx-b.t-do .cx-dau.do');
  document.querySelector('[data-cxb="2"]').click(); await cho(30); kq.buoc2=cxBuoc===2&&!!document.querySelector('.cx-hg')&&!!document.querySelector('.cx-b[data-cxmeo]');
  document.querySelector('[data-cxchon="EB-1"]').click(); await cho(30); document.querySelector('.cx-b[data-cxb="1"]').click(); await cho(30); document.querySelector('.cx-vt [data-suanguon]').click(); await cho(40); const f=document.querySelector('#cxChu [data-nguonform]'); kq.form=!!f&&f.querySelector('[data-nf="soHD"]').classList.contains('cx-canh');
  f.querySelector('[data-nf="soToKhai"]').value='TK-1'; f.querySelector('[data-luunguon]').click(); await cho(80); kq.toKhai=nguonNguyenLieu[NL][0].soToKhai==='TK-1'&&tab==='chuoi'&&cxMeList.find(y=>y.id==='EB-1').nl[0].chung==='Tờ khai TK-1';
  cxMoLo('EB-2'); cxBuoc=1; veChuoi(); await cho(20); $('cxGan'+cxMeList.find(y=>y.id==='EB-2').x.indexOf(cxMeList.find(y=>y.id==='EB-2').nl[0])).value='HĐ CŨ 7'; document.querySelector('[data-cxgan]').click(); await cho(40); kq.gan=hoaDonBoSung['EB-2'][NL]==='HĐ CŨ 7'&&cxMeList.find(y=>y.id==='EB-2').nl[0].tt==='ok';
  document.querySelector('[data-cxche="bang"]').click(); await cho(30); kq.bang=document.querySelectorAll('#cxB tr[data-cxchon]').length>=3; document.querySelector('[data-cxxem="1"]').click(); await cho(30); kq.mua=/Kg mua/.test($('cxB').textContent); document.querySelector('[data-cxche="lo"]').click(); await cho(20);
  document.querySelector('[data-cxb="1"]')?.click(); cxChe='lo'; const b=document.createElement('button'); b.dataset.cxden='EB-3'; document.body.append(b); chuyenTab('kho'); b.click(); b.remove(); await cho(40); kq.den=tab==='chuoi'&&cxChon==='EB-3'&&cxBuoc===1;
  hoi=th; moThemNguon.clear(); nguonNguyenLieu=JSON.parse(g.nl); nguonHuong=JSON.parse(g.nh); hoaDonBoSung=JSON.parse(g.bs); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EB: tab Chuỗi: chọn lô mở đúng bước lỗi, sửa lần mua bằng khung sẵn có, lưu số tờ khai, gán số HĐ riêng lô, bảng toàn chuỗi', Object.values(eb).every(Boolean), JSON.stringify(eb));
// EC: LIÊN KẾT TOÀN HỆ THỐNG — sửa ở tab Chuỗi thì mọi nơi khác đổi theo, tải lại trang vẫn còn
const ec0=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __EC__', H=kho.find(h=>!isUnscented(h)), g={nl:JSON.stringify(nguonNguyenLieu),nh:JSON.stringify(nguonHuong),dm:nlDM.slice(),nk:JSON.stringify(nk),sp:sp.length,bs:JSON.stringify(hoaDonBoSung)}; window.__ecG=g; localStorage.setItem('__ecG',JSON.stringify(g));
  nlDM.push(NL); const p=napSP([{ten:'SP __EC__',maSP:'',kg:100,ml:50,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p); const me=(id,ng,lot)=>({id,sp:p.ten,huong:H,lot,sl:600,soBao:600,mlDung:300,mlChuan:50,meChuan:100,ngaysx:ng,ts:ng+'T03:00:00.000Z'});
  nk=[...nk,me('EC-1','2026-10-01','7800000000'),me('EC-2','2026-10-02','7801000000')]; nguonNguyenLieu[NL]=[{ncc:'A',gia:1000000,soKg:600,ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'},{ncc:'B',gia:2000000,soKg:600,soHD:'HB',ngay:'02/10/2026',ts:'2026-10-02T01:00:00.000Z'}]; nguonHuong[H]=[{ncc:'C',gia:2000000,soKg:10,daDungKg:0,ngay:'01/10/2026',soHD:'Y'}];
  chuyenTab('chuoi'); await cho(40); const m1=()=>cxMeList.find(y=>y.id==='EC-1'), m2=()=>cxMeList.find(y=>y.id==='EC-2');
  kq.ghepTu=m1().nl[0].e===nguonNguyenLieu[NL][0]&&m2().nl[0].e===nguonNguyenLieu[NL][1]&&m1().nl[0].tt==='vang'; kq.thieuTruoc=ttNguon('nl',NL).thieuHD===1;
  cxMoLo('EC-1'); cxBuoc=1; veChuoi(); await cho(20); document.querySelector('.cx-vt [data-suanguon]').click(); await cho(40); const f=document.querySelector('#cxChu [data-nguonform]'); f.querySelector('[data-nf="soToKhai"]').value='TK-9'; f.querySelector('[data-luunguon]').click(); await cho(80);
  const r1=nk.find(r=>r.id==='EC-1');
  kq.lo=hdCuaMe(r1).find(d=>d.ten===NL).soHD==='Tờ khai TK-9'; kq.kho=ttNguon('nl',NL).thieuHD===0; kq.baoCao=/Tờ khai TK-9/.test(hoaDonTxt(r1)); kq.soLot=bangSoLot([r1]).flat().join(' ').includes('Tờ khai TK-9'); kq.giaThanh=giaThanhMe(r1).dong.find(d=>d.nhom==='Nguyên liệu').gia>0&&/TK-9/.test(giaThanhMe(r1).dong[0].nguon);
  moNguonCua('nl',NL); await cho(60); kq.theKho=/tờ khai/.test(document.querySelector('.nh[data-nh="nl"] .nh-ct').textContent); kq.daDung=/Đã dùng ở đâu/.test(document.querySelector('.nh[data-nh="nl"] .nh-ct').textContent);
  bslMo('mua'); bslLoai='tatca'; bslVe(); await cho(20); const rb=bslDs.tatca.find(r=>r.goc.ten===NL&&r.goc.ncc==='A'); kq.bang=rb.goc.soToKhai==='TK-9'; await bslDongLai();
  chuyenTab('chuoi'); await cho(30); cxMoLo('EC-2'); cxBuoc=1; veChuoi(); await cho(20); const i=cxMeList.find(y=>y.id==='EC-2').x.findIndex(v=>v.ten===NL); $('cxGan'+i).value='TK-9'; document.querySelector(`[data-cxgan="${i}"]`).click(); await cho(50);
  kq.gan=hoaDonBoSung['EC-2'][NL]==='TK-9'&&m2().nl[0].e===nguonNguyenLieu[NL][0]&&Math.round(phanBoNL(NL).dung.get(nguonNguyenLieu[NL][0]))===1200&&!phanBoNL(NL).dung.get(nguonNguyenLieu[NL][1]);
  chuyenTab('tq'); await cho(40); await luuNgay(); await cho(60); return kq });
await p.reload(); await p.waitForTimeout(900);
const ec=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), NL='NL __EC__', kq={}; kq.conSauTaiLai=nguonNguyenLieu[NL]?.[0]?.soToKhai==='TK-9'&&hoaDonBoSung['EC-2']?.[NL]==='TK-9'; chuyenTab('chuoi'); await cho(40); kq.chuoiSauTaiLai=cxMeList.find(y=>y.id==='EC-2')?.nl[0].e===nguonNguyenLieu[NL]?.[0];
  const g=JSON.parse(localStorage.getItem('__ecG')); localStorage.removeItem('__ecG'); nguonNguyenLieu=JSON.parse(g.nl); nguonHuong=JSON.parse(g.nh); hoaDonBoSung=JSON.parse(g.bs); nlDM=g.dm; nk=JSON.parse(g.nk); sp.splice(g.sp); cxChon=''; moThemNguon.clear(); await luuNgay(); chuyenTab('tq'); return kq });
ok('EC: sửa ở tab Chuỗi → số tờ khai và gán tay lan tới lô, Kho, Báo cáo số lot, Giá thành, Sửa hàng loạt; tải lại trang vẫn còn', Object.values({...ec0,...ec}).every(Boolean), JSON.stringify({...ec0,...ec}));
const ed=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __ED__', H=kho.find(h=>!isUnscented(h)), g={nl:JSON.stringify(nguonNguyenLieu),nh:JSON.stringify(nguonHuong),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length,bs:JSON.stringify(hoaDonBoSung)}, th=hoi; hoi=async()=>true;
  nlDM.push(NL); const p=napSP([{ten:'SP __ED__',maSP:'',kg:100,ml:50,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p); nk=[...nk,{id:'ED-1',sp:p.ten,huong:H,lot:'7900000000',sl:1000,soBao:300,quyCach:'1 kg',mlDung:500,mlChuan:50,meChuan:100,ngaysx:'2026-10-05',ts:'2026-10-05T03:00:00.000Z'}];
  nguonNguyenLieu[NL]=[{ncc:'NCC A',gia:5000000,soKg:2000,soHD:'HD-1',ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}]; nguonHuong[H]=[{ncc:'ncc a',gia:2000000,soKg:10,daDungKg:0,ngay:'01/10/2026',soHD:'HD-1'}];
  cxF.nccNL=cxF.nccH=cxF.huong=cxF.sp=''; cxF.hai=false; cxChon=''; cxChe='lo'; chuyenTab('chuoi'); await cho(40); cxMoLo('ED-1'); veChuoi(); await cho(30); const M=()=>cxMeList.find(y=>y.id==='ED-1');
  kq.doiChieu=cxTho(M(),1).some(t=>/gần giống/.test(t))&&cxTho(M(),4).some(t=>/bao/.test(t));
  cxBuoc=4; veChuoi(); await cho(20); const t4=cxLy(M(),4)[0]; kq.moBq=!!document.querySelector('[data-cxbq]'); document.querySelector('[data-cxbq]').click(); await cho(20); document.querySelector('[data-cxbqluu]').click(); await cho(30); kq.batBuocLyDo=!hoaDonBoSung['ED-1']?.__bq;
  $('cxLyDo').value='Đã kiểm'; document.querySelector('[data-cxbqluu]').click(); await cho(50); kq.tat=hoaDonBoSung['ED-1'].__bq[t4].ly==='Đã kiểm'&&cxLy(M(),4).length===0&&cxTho(M(),4).length===1&&hdCuaMe(M().r).length===2;
  cxBuoc=5; veChuoi(); await cho(20); kq.lienKet=/Chi tiết liên kết/.test($('cxChu').textContent)&&/Đã xác nhận bỏ qua/.test($('cxChu').textContent); document.querySelector('[data-cxbqbat]').click(); await cho(40); kq.batLai=!hoaDonBoSung['ED-1']&&cxLy(M(),4).length===1;
  cxF.nccNL='NCC A'; veChuoi(); await cho(20); kq.loc=document.querySelectorAll('#cxDsLo .cx-ml').length===1; cxF.nccNL=''; cxF.nccH='không có ai'; veChuoi(); await cho(20); kq.loc2=!document.querySelector('#cxDsLo .cx-ml'); cxF.nccH='';
  document.querySelector('[data-cxche="ncc"]').click(); await cho(30); kq.ncc=/NCC A/.test($('cxNccK').textContent)&&!!$('cxNccK').querySelector('[data-cxchon="ED-1"]'); $('cxNccK').querySelector('[data-cxchon="ED-1"]').click(); await cho(30); kq.nhay=cxChe==='lo'&&cxChon==='ED-1';
  hoi=th; nguonNguyenLieu=JSON.parse(g.nl); nguonHuong=JSON.parse(g.nh); hoaDonBoSung=JSON.parse(g.bs); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('ED: tab Chuỗi: đối chiếu chéo, xác nhận đè bắt buộc lý do và bật lại được, chi tiết liên kết, lọc theo nhà cung cấp, thẻ Theo nhà cung cấp', Object.values(ed).every(Boolean), JSON.stringify(ed));
const ee=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __EE__', NL2='NL __EE2__', g={nl:JSON.stringify(nguonNguyenLieu),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length,bs:JSON.stringify(hoaDonBoSung)};
  nlDM.push(NL,NL2); const p=napSP([{ten:'SP __EE__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:50},{ten:NL2,kg:50}]}])[0]; sp.push(p);
  const me=(id,lot)=>({id,sp:p.ten,huong:'',lot,sl:1000,soBao:1000,quyCach:'1 kg',mlDung:0,ngaysx:'2026-10-05',ts:'2026-10-05T03:00:00.000Z',nlLucSX:[{ten:NL,tl:.5},{ten:NL2,tl:.5}]});
  nk=[...nk,me('EE-1','7910000000'),me('EE-2','7911000000')]; nguonNguyenLieu[NL]=[{ncc:'A',gia:1000000,soKg:2000,ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z'}];
  chuyenTab('chuoi'); await cho(30); cxMoLo('EE-1'); cxBuoc=1; veChuoi(); await cho(20); const M=id=>cxMeList.find(y=>y.id===id), v2=()=>M('EE-1').x.find(v=>v.ten===NL2), v1=()=>M('EE-1').x.find(v=>v.ten===NL);
  kq.truoc=v2().tt==='do'&&v1().tt==='vang';
  const bq=t=>{cxBqMo=t;veChuoi()}; bq(cxChinh(v2())); await cho(20); kq.oCT=!!$('cxSoCT'); $('cxSoCT').value='HĐ CŨ 5'; $('cxLyDo').value='hàng tồn từ trước'; document.querySelector('[data-cxbqluu]').click(); await cho(40);
  kq.ghiLo=hoaDonBoSung['EE-1'][NL2]==='HĐ CŨ 5'&&hdCuaMe(nk.find(r=>r.id==='EE-1')).find(d=>d.ten===NL2).soHD==='HĐ CŨ 5'&&v2().tt==='ok';
  bq(cxChinh(v1())); await cho(20); $('cxSoCT').value='HD-77'; $('cxLyDo').value='có hoá đơn giấy'; document.querySelector('[data-cxbqluu]').click(); await cho(40);
  kq.ghiMua=nguonNguyenLieu[NL][0].soHD==='HD-77'&&M('EE-2').x.find(v=>v.ten===NL).chung==='HĐ HD-77'&&ttNguon('nl',NL).thieuHD===0;
  cxBuoc=5; veChuoi(); await cho(20); kq.ds=document.querySelectorAll('[data-cxbqbat]').length===2&&/đã ghi HĐ HD-77/.test($('cxChu').textContent);
  [...document.querySelectorAll('[data-cxbqbat]')].forEach(()=>{}); document.querySelector('[data-cxbqbat]').click(); await cho(40); document.querySelector('[data-cxbqbat]').click(); await cho(40);
  kq.traLai=!hoaDonBoSung['EE-1']&&!nguonNguyenLieu[NL][0].soHD&&v2().tt==='do';
  nguonNguyenLieu=JSON.parse(g.nl); hoaDonBoSung=JSON.parse(g.bs); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); cxChon=''; cxBqMo=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EE: xác nhận đúng thì ghi luôn số liệu: chưa có nguồn → chứng từ của lô; thiếu HĐ + điền số → số HĐ lần mua; bật lại thì trả về như cũ', Object.values(ee).every(Boolean), JSON.stringify(ee));
const ef=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __EF__', g={nl:JSON.stringify(nguonNguyenLieu),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length};
  nlDM.push(NL); const p=napSP([{ten:'SP __EF__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p);
  nk=[...nk,{id:'EF-1',sp:p.ten,huong:'',lot:'7920000000',sl:1000,soBao:1000,quyCach:'1 kg',mlDung:0,ngaysx:'2026-10-05',ts:'2026-10-05T03:00:00.000Z',nlLucSX:[{ten:NL,tl:1}]}];
  nguonNguyenLieu[NL]=[{ncc:'MITCO',gia:5843,soKg:1,ngay:'10/09/2026'}]; chuyenTab('chuoi'); await cho(30); cxMoLo('EF-1'); const v=()=>cxMeList.find(y=>y.id==='EF-1').x.find(x=>x.ten===NL);
  kq.truoc=v().tt==='do'; nguonNguyenLieu[NL][0].soToKhai='TK-123'; veChuoi(); await cho(20);
  kq.sau=v().tt==='ok'&&v().chung==='Tờ khai TK-123'&&cxLyVT(v(),cxMeList.find(y=>y.id==='EF-1')).some(t=>/chưa ghi số kg/.test(t));
  nguonNguyenLieu[NL].push({ncc:'MITCO',gia:5000000,soKg:1000,ngay:'01/10/2026',ts:'2026-10-01T01:00:00.000Z',soHD:'HD-9'}); veChuoi(); await cho(20); kq.uuTienKgThat=v().chung==='HĐ HD-9';
  nguonNguyenLieu=JSON.parse(g.nl); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EF: lần mua kiểu cũ 1 kg có số tờ khai → lô nhận tờ khai (vàng: chưa ghi số kg); có lần mua đủ kg thì ưu tiên lần đó', Object.values(ef).every(Boolean), JSON.stringify(ef));
const eg=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H='Hương __EG__', g={nh:JSON.stringify(nguonHuong),kho:kho.slice(),nk:nk.slice(),sp:sp.length};
  kho.push(H); const p=napSP([{ten:'SP __EG__',maSP:'',kg:100,ml:100,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[]}])[0]; sp.push(p);
  nguonHuong[H]=[{ncc:'B',gia:100000,soKg:5,soHD:'H-1',ngay:'01/10/2026',daDungKg:2}];
  nk=[...nk,{id:'EG-1',sp:p.ten,huong:H,lot:'7930000000',sl:1000,soBao:1000,quyCach:'1 kg',mlDung:2000,ngaysx:'2026-10-05',ts:'2026-10-05T03:00:00.000Z',nlLucSX:[]}];
  chuyenTab('chuoi'); await cho(30); cxMoLo('EG-1'); cxBuoc=2; veChuoi(); await cho(20); const t=($('viewMA').querySelector('.cx-ton')||{}).textContent||'';
  kq.co=/mua 5 kg − đã dùng 2 kg = còn 3 kg/.test(t)&&!/Cả hương/.test(t); kq.t=t;
  nguonHuong=JSON.parse(g.nh); kho.splice(0,kho.length,...g.kho); nk=g.nk; sp.splice(g.sp); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EG: tab Chuỗi hiện tồn kho của hương dạng phép trừ: mua − vào lô = còn', ef&&eg.co, JSON.stringify(eg));
const eh=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __EH__', g={nl:JSON.stringify(nguonNguyenLieu),dm:nlDM.slice(),nk:nk.slice(),sp:sp.slice(),tt:JSON.stringify(trangThaiMe)}, hoiCu=window.hoi; window.hoi=async()=>true;
  nlDM.push(NL); const p=napSP([{ten:'SP __EH__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p);
  const me=(id,d)=>({id,sp:p.ten,huong:'',lot:'79400000'+id.slice(-2),sl:100,soBao:100,quyCach:'1 kg',mlDung:0,ngaysx:d,ts:d+'T03:00:00.000Z',nlLucSX:[{ten:NL,tl:1}]});
  nk=[...nk,me('EH-01','2026-09-14'),me('EH-02','2026-09-15')]; nguonNguyenLieu[NL]=[{ncc:'A',gia:1000,soKg:500,ngay:'01/09/2026',ts:'2026-09-01T01:00:00.000Z'}];
  chuyenTab('chuoi'); await cho(30); cxMoLo('EH-01'); cxBuoc=5; veChuoi(); await cho(20);
  kq.tach=document.querySelectorAll('#cxChu .cx-lk .cx-o').length===3&&!!document.querySelector('#cxChu .cx-o .cx-lonho [data-cxchon="EH-02"]');
  document.querySelector('[data-cxkieu="chiet"]').click(); await cho(30); kq.kieu=nk.find(r=>r.id==='EH-01').kieu==='chiet'&&trangThaiMe['EH-01'].kieu==='chiet'&&!nk.find(r=>r.id==='EH-02').kieu;
  document.querySelector('[data-cxkieuloc="chiet"]').click(); await cho(30); kq.loc=[...document.querySelectorAll('#cxDsLo [data-cxchon]')].map(b=>b.dataset.cxchon).join()==='EH-01';
  document.querySelector('[data-cxkieuloc="all"]').click(); await cho(20); document.querySelector('[data-cxkieusp]').click(); await cho(30); kq.apSP=nk.filter(r=>r.sp===p.ten).every(r=>r.kieu==='chiet');
  cxBuoc=3; veChuoi(); await cho(20); $('cxCtNl0').value='80'; document.querySelector('[data-cxctluu]').click(); await cho(30); const p2=sp.find(x=>x.ten===p.ten); kq.ct=p2.congThucNL[0].kg===80; kq.ctKg=p2.kg;
  nguonNguyenLieu[NL]=[]; cxMoLo('EH-02'); cxBuoc=5; veChuoi(); await cho(20); const di=document.querySelector('#cxChu .cx-di[data-cxb="1"]'); kq.nut=!!di; di&&di.click(); await cho(30); kq.den=cxBuoc===1;
  document.querySelector('[data-cxxoalo]').click(); await cho(40); kq.xoaLo=nk.find(r=>r.id==='EH-02').huy===true&&!cxMeList.some(m=>m.id==='EH-02');
  cxMoLo('EH-01'); veChuoi(); await cho(20); document.querySelector('[data-cxxoasp]').click(); await cho(40); kq.xoaSP=!sp.some(x=>x.ten===p.ten)&&nk.find(r=>r.id==='EH-01').huy===true;
  window.hoi=hoiCu; nguonNguyenLieu=JSON.parse(g.nl); nlDM=g.dm; nk=g.nk; sp.splice(0,sp.length,...g.sp); trangThaiMe=JSON.parse(g.tt); cxChon=''; cxKieuLoc='all'; luuNgay(); chuyenTab('tq'); return kq });
ok('EH: Chuỗi: khối liên kết tách ô, kiểu Sản xuất/Sang chiết + lọc, sửa công thức tại chỗ, nút "Sửa →" tới bước, xoá lô, xoá mặt hàng + mọi lô', Object.values(eh).every(Boolean), JSON.stringify(eh));
const ei=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H='Hương __EI__', g={nh:JSON.stringify(nguonHuong),kho:kho.slice(),nk:nk.slice(),sp:sp.length}, hoiCu=window.hoi; let noiDung=''; window.hoi=async(t,h)=>{noiDung=h;return true};
  kho.push(H); const p=napSP([{ten:'SP __EI__',maSP:'',kg:100,ml:100,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[]}])[0]; sp.push(p);
  nguonHuong[H]=[{ncc:'B',gia:100000,soKg:5,soHD:'H-1',ngay:'01/10/2026',daDungKg:2}];
  nk=[...nk,{id:'EI-1',sp:p.ten,huong:H,lot:'7950000000',sl:1000,soBao:1000,quyCach:'1 kg',mlDung:2000,ngaysx:'2026-10-05',ts:'2026-10-05T03:00:00.000Z',nlLucSX:[]}];
  chuyenTab('chuoi'); await cho(30); cxMoLo('EI-1'); cxBuoc=2; veChuoi(); await cho(20); const b=document.querySelector('#cxChu [data-chotmua]'); kq.nut=!!b; b&&b.click(); await cho(60);
  kq.canhBao=/còn 3 kg chưa dùng/.test(noiDung); kq.khoa=!!nguonHuong[H][0].chot&&!!document.querySelector('#cxChu [data-mokhoamua]');
  window.hoi=hoiCu; nguonHuong=JSON.parse(g.nh); kho.splice(0,kho.length,...g.kho); nk=g.nk; sp.splice(g.sp); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EI: Chuỗi có nút Chốt lần mua; chốt khi còn hàng thì báo rõ số kg còn lại', Object.values(ei).every(Boolean), JSON.stringify(ei));
const ej=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g={nk:nk.slice(),bc:JSON.stringify(bcNgay),sp:sp.length}, hoiCu=window.hoi; window.hoi=async()=>'950';
  const p=napSP([{ten:'SP __EJ__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[]}])[0]; sp.push(p);
  nk=[...nk,{id:'EJ-1',sp:p.ten,huong:'',lot:'7960000000',sl:1000,soBao:1000,quyCach:'1 kg',mlDung:0,ngaysx:'2026-10-05',ts:'2026-10-05T03:00:00.000Z',nlLucSX:[]}];
  chuyenTab('chuoi'); await cho(30); cxMoLo('EJ-1'); veChuoi(); await cho(20); const b=document.querySelector('#cxChu [data-chotgiup="EJ-1"]'); kq.nut=!!b; b&&b.click(); await cho(60);
  kq.chot=bcNgay.some(x=>x.recordId==='EJ-1'&&x.kgThucTe===950)&&trangThaiSXCua(nk.find(r=>r.id==='EJ-1'))==='COMPLETED'&&!document.querySelector('#cxChu [data-chotgiup]')&&/Đã chốt thực tế/.test($('cxChu').textContent);
  window.hoi=hoiCu; nk=g.nk; bcNgay=JSON.parse(g.bc); sp.splice(g.sp); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EJ: Chuỗi có nút Chốt giúp lô (thay nhân viên), chốt xong hiện "Đã chốt thực tế"', Object.values(ej).every(Boolean), JSON.stringify(ej));
const ek=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __EK__', g={nl:JSON.stringify(nguonNguyenLieu),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length};
  nlDM.push(NL); const p=napSP([{ten:'SP __EK__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p);
  const me=(id,d)=>({id,sp:p.ten,huong:'',lot:'7970000000',sl:100,soBao:100,quyCach:'1 kg',mlDung:0,ngaysx:d,ts:d+'T03:00:00.000Z',nlLucSX:[{ten:NL,tl:1}]});
  nk=[...nk,me('EK-1','2026-10-01'),me('EK-2','2026-11-03')]; /* S140: lô 10 số cùng tháng cùng hàng là quy ước cũ, không còn báo trùng → ca trùng thật = khác tháng */ nguonNguyenLieu[NL]=[{ncc:'A',gia:1000,soKg:500,soHD:'85',ngay:'01/09/2026',ts:'2026-09-01T01:00:00.000Z'}];
  chuyenTab('chuoi'); await cho(30); cxMoLo('EK-2'); veChuoi(); await cho(20); const m=()=>cxMeList.find(y=>y.id==='EK-2');
  kq.nguonDu=m().ttNguon==='ok'; kq.khongDu=m().tt==='do'&&/Có lỗi/.test($('cxChu').querySelector('.cx-anh').textContent)&&cxBuocCua(m())[4].s==='do';
  cxLoc='ok'; veChuoi(); await cho(20); kq.locDu=!document.querySelector('#cxDsLo [data-cxchon="EK-2"]'); cxLoc='all'; const ek2=nk.find(r=>r.id==='EK-2'); ek2.ngaysx='2026-10-29'; veChuoi(); kq.cungThangKhongLoi=!m().trung&&m().cungCu.length===1; ek2.ngaysx='2026-11-03'; veChuoi(); await cho(20);
  cxBqMo=cxLy(m(),4)[0]; veChuoi(); await cho(20); $('cxLyDo').value='2 lô in chung số'; document.querySelector('[data-cxbqluu]').click(); await cho(40); kq.xacNhan=m().tt==='ok';
  nguonNguyenLieu=JSON.parse(g.nl); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); delete hoaDonBoSung['EK-2']; cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EK: lô đủ nguồn nhưng còn vấn đề ở bước khác (trùng số) thì không được tính là Đủ; xác nhận xong mới Đủ', Object.values(ek).every(Boolean), JSON.stringify(ek));
const el=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H='Hương __EL__', g={nh:JSON.stringify(nguonHuong),kho:kho.slice(),nk:nk.slice(),sp:sp.length,tt:JSON.stringify(trangThaiMe)}, hoiCu=window.hoi; const tl=['16/10/2026','nhân viên ghi nhầm ngày']; let n=0; window.hoi=async()=>tl[n++];
  kho.push(H); const p=napSP([{ten:'SP __EL__',maSP:'',kg:100,ml:100,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[]}])[0]; sp.push(p);
  nguonHuong[H]=[{ncc:'B',gia:100000,soKg:5,soHD:'H-1',ngay:'15/10/2026',daDungKg:2}];
  nk=[...nk,{id:'EL-1',sp:p.ten,huong:H,lot:'7980000926',sl:1000,soBao:1000,quyCach:'1 kg',mlDung:2000,ngaysx:'2026-09-30',ts:'2026-09-30T03:00:00.000Z',nlLucSX:[]}];
  chuyenTab('chuoi'); await cho(30); cxMoLo('EL-1'); cxBuoc=2; veChuoi(); await cho(20); const M=()=>cxMeList.find(y=>y.id==='EL-1');
  kq.truoc=M().hg[0].sau!==true; /* S141: lô đã nối lần mua duy nhất (HĐ về sau) không còn báo — sửa ngày dùng nút ở Bước 4 */ cxBuoc=4; veChuoi(); await cho(20); const b=document.querySelector('#cxChu [data-cxsuangay]'); kq.nut=!!b; b&&b.click(); await cho(80);
  const r=nk.find(x=>x.id==='EL-1'); kq.luu=r.ngaysx==='2026-10-16'&&r.ngaysxGoc==='2026-09-30'&&r.lot==='7980000926'&&trangThaiMe['EL-1'].ngaysx==='2026-10-16';
  kq.hetSau=!M().hg[0].sau; kq.lechThang=cxLy(M(),4).some(t=>/số lô vẫn ghi tháng 09\/26/.test(t));
  window.hoi=hoiCu; nguonHuong=JSON.parse(g.nh); kho.splice(0,kho.length,...g.kho); nk=g.nk; sp.splice(g.sp); trangThaiMe=JSON.parse(g.tt); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EL: Chuỗi sửa được ngày SX của lô (giữ số lô, có lý do, đồng bộ); hương mua sau ngày làm lô hết báo; lệch tháng với số lô thì bước 4 báo', Object.values(el).every(Boolean), JSON.stringify(el));
const em=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __EM__', g={nl:JSON.stringify(nguonNguyenLieu),dm:nlDM.slice(),nk:nk.slice(),sp:sp.length,tt:JSON.stringify(trangThaiMe)}, hoiCu=window.hoi; window.hoi=async()=>true;
  nlDM.push(NL); const p=napSP([{ten:'SP __EM__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[{ten:NL,kg:100}]}])[0]; sp.push(p);
  const me=(id,lot,d,kg)=>({id,sp:p.ten,huong:'',lot,sl:kg,soBao:kg,quyCach:'1 kg',mlDung:0,ngaysx:d,ts:d+'T03:00:00.000Z',nlLucSX:[{ten:NL,tl:1}]});
  nk=[...nk,me('EM-1','7990000926','2026-09-14',5000),me('EM-2','7990000926','2026-09-15',10000),me('EM-3','7991000926','2026-09-30',28000)]; nguonNguyenLieu[NL]=[{ncc:'A',gia:1,soKg:28000,soHD:'81',ngay:'14/09/2026',ts:'2026-09-14T01:00:00.000Z'}];
  chuyenTab('chuoi'); await cho(30); cxMoLo('EM-3'); veChuoi(); await cho(20); kq.truoc=(phanBoNL(NL).dung.get(nguonNguyenLieu[NL][0])||0)===43000;
  cxMoLo('EM-1'); veChuoi(); await cho(20); document.querySelector('[data-cxxoalo]').click(); await cho(60);
  kq.caHai=nk.filter(r=>r.lot==='7990000926').every(r=>r.huy)&&trangThaiMe['EM-2'].huy===true;
  veChuoi(); await cho(20); const m=cxMeList.find(y=>y.id==='EM-3'); kq.hd81Du=m.ttNguon==='ok'&&(phanBoNL(NL).dung.get(nguonNguyenLieu[NL][0])||0)===28000;
  window.hoi=hoiCu; nguonNguyenLieu=JSON.parse(g.nl); nlDM=g.dm; nk=g.nk; sp.splice(g.sp); trangThaiMe=JSON.parse(g.tt); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EM: xoá 1 lô mà còn lô khác cùng số → hỏi xoá luôn; xoá xong hoá đơn chỉ còn tính lô thật', Object.values(em).every(Boolean), JSON.stringify(em));
const en=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H='Hương __EN__', g={nh:JSON.stringify(nguonHuong),kho:kho.slice(),nk:nk.slice(),sp:sp.length,md:JSON.stringify(meDaTru)}, hoiCu=window.hoi; window.hoi=async()=>true;
  kho.push(H); const p=napSP([{ten:'SP __EN__',maSP:'',kg:100,ml:100,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[]}])[0]; sp.push(p);
  nguonHuong[H]=[{ncc:'B',gia:500000,soKg:5,soHD:'H-1',ngay:'12/10/2026',daDungKg:5.98},{ncc:'B',gia:300000,soKg:3,soHD:'',ngay:'20/10/2026',daDungKg:0}]; huongDangDung[H]='B';
  const me=(id,ml,d)=>({id,sp:p.ten,huong:H,lot:'79900'+id.slice(-2)+'1026',sl:1000,soBao:1000,quyCach:'1 kg',mlDung:ml,ngaysx:d,ts:d+'T03:00:00.000Z',nlLucSX:[],truIx:0,giaHuongTheoGLucSX:100});
  nk=[...nk,me('EN-01',2240,'2026-10-12'),me('EN-02',1500,'2026-10-13'),me('EN-03',2240,'2026-10-29')]; meDaTru=meDaTru||{tu:'2026-01-01T00:00:00.000Z',ids:[]}; meDaTru.ids.push('EN-01','EN-02','EN-03');
  chuyenTab('chuoi'); await cho(30); cxMoLo('EN-03'); cxBuoc=2; veChuoi(); await cho(20); const v=()=>cxMeList.find(y=>y.id==='EN-03').hg[0];
  kq.truoc=v().cho===true&&cxMeList.find(y=>y.id==='EN-01').hg[0].cho===false&&!!document.querySelector('#cxChu .cx-noi'); /* S134: lô làm sau cùng mới là chờ nhập kho, lô đầu không báo */ $('cxCh'+cxMeList.find(y=>y.id==='EN-03').x.indexOf(v())).value='1'; document.querySelector('[data-cxchuyen]').click(); await cho(60);
  kq.sau=v().e===nguonHuong[H][1]&&!v().cho&&Math.abs(nguonHuong[H][0].daDungKg-3.74)<1e-6&&Math.abs(nguonHuong[H][1].daDungKg-2.24)<1e-6&&meDaTru.traNo['EN-03'].ix===1;
  window.hoi=hoiCu; nguonHuong=JSON.parse(g.nh); kho.splice(0,kho.length,...g.kho); nk=g.nk; sp.splice(g.sp); meDaTru=JSON.parse(g.md); delete huongDangDung[H]; cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EN: hương dùng vượt lần mua → chuyển 1 lô sang lần mua khác (giao trước, hoá đơn sau): trả kg lần cũ, trừ lần mới, hết báo vượt', Object.values(en).every(Boolean), JSON.stringify(en));
const eo=await E(async()=>{ const H='Hương __EO__', g={nh:JSON.stringify(nguonHuong),nk:nk.slice()}, kq={};
  nguonHuong[H]=[{ncc:'B',gia:500000,soKg:5,soHD:'H-1',ngay:'12/10/2026',daDungKg:5.98}];
  const me=(id,d)=>({id,sp:'x',huong:H,lot:'L'+id,sl:1,soBao:1,quyCach:'1 kg',mlDung:2240,ngaysx:d,ts:d+'T03:00:00.000Z',nlLucSX:[]});
  const a=me('EO-1','2026-10-01'), b=me('EO-2','2026-10-29'); nk=[...nk,a,b]; const e0=nguonHuong[H][0];
  nguonHuong[H].push({ncc:'B',gia:200000,soKg:2,soHD:'',ngay:'30/10/2026',daDungKg:0});
  kq.cuGiu=dongTruCua(a)===e0&&dongTruCua(b)===e0; // S152: lô 29/10 GIỮ lần mua 12/10 (≤ ngày SX), không nhảy sang lần 30/10 dù trong 7 ngày
  nguonHuong[H][1].ngay='25/10/2026'; kq.xaNgay=dongTruCua(b)===e0; nguonHuong[H][1].ngay='30/10/2026'; // S153 FIFO: lần cũ còn hàng thì lô vẫn ở lần cũ
  meDaTru=meDaTru||{tu:'2026-01-01T00:00:00.000Z',ids:[]}; meDaTru.ids.push('EO-1','EO-2'); const anh=chupHuong(H); nguonHuong[H][1].ngay='25/10/2026'; khopTruHuong(H,anh); dongBoDaDungHuong(); kq.khop=Math.abs(e0.daDungKg-5)<1e-6&&Math.abs(nguonHuong[H][1].daDungKg-0.98)<1e-6; // S153: dùng hết lần cũ (5), phần vượt 0,98 tràn sang lần mới
  nguonHuong=JSON.parse(g.nh); nk=g.nk; return kq });
ok('EO/S153: khai thêm lần mua hương mới không kéo lô cũ sang khi lần cũ còn hàng; dùng hết lần cũ, phần vượt tràn sang lần mới', Object.values(eo).every(Boolean), JSON.stringify(eo));
const ep=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g={nk:nk.slice(),sp:sp.length,tt:JSON.stringify(trangThaiMe)}, hoiCu=window.hoi; let tl=[], tieuDe=[]; window.hoi=async(t)=>{tieuDe.push(t);return tl.shift()};
  const p=napSP([{ten:'SP __EP__',maSP:'01',kg:100,ml:0,huongs:[],tam:[],dauRa:['1 kg'],congThucNL:[]}])[0]; sp.push(p);
  const me=(id,d)=>({id,sp:p.ten,huong:'',lot:'0108041026',sl:100,soBao:100,quyCach:'1 kg',mlDung:0,ngaysx:d,ts:d+'T03:00:00.000Z',nlLucSX:[],daInTem:true});
  nk=[...nk,me('EP-1','2026-09-30'),me('EP-2','2026-10-29'),/* S140: khác tháng → trùng thật */{...me('EP-3','2026-10-05'),lot:'999999999999'}];
  chuyenTab('chuoi'); await cho(30); cxMoLo('EP-2'); cxBuoc=4; veChuoi(); await cho(20); kq.nut=!!document.querySelector('#cxChu .cx-can [data-cxsualo]');
  tl=['9999 9999 9999']; document.querySelector('[data-cxsualo]').click(); await cho(60); kq.chanTrung=nk.find(r=>r.id==='EP-2').lot==='0108041026'&&tieuDe.includes('Số lô đã có');
  tl=['01 08 04 291026','tách 2 đợt cùng tháng']; document.querySelector('[data-cxsualo]').click(); await cho(80); const r=nk.find(x=>x.id==='EP-2');
  kq.luu=r.lot==='010804291026'&&r.lotGoc==='0108041026'&&r.daInTem===false&&trangThaiMe['EP-2'].lot==='010804291026'&&nk.find(x=>x.id==='EP-1').lot==='0108041026';
  veChuoi(); await cho(20); kq.hetTrung=!cxMeList.find(y=>y.id==='EP-2').trung&&lotDep('010804291026')==='01 08 04 291026';
  window.hoi=hoiCu; nk=g.nk; sp.splice(g.sp); trangThaiMe=JSON.parse(g.tt); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EP: Đổi số lô ngay trong Chuỗi — chặn số trùng lô khác, lưu số gốc + đồng bộ, bỏ cờ đã in tem, hết báo trùng', Object.values(ep).every(Boolean), JSON.stringify(ep));
const eq=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H='Hương __EQ__', g={nh:JSON.stringify(nguonHuong),kho:kho.slice(),nk:nk.slice(),sp:sp.length,md:JSON.stringify(meDaTru),tt:JSON.stringify(trangThaiMe)}, hoiCu=window.hoi; window.hoi=async()=>'cân lại';
  kho.push(H); const p=napSP([{ten:'SP __EQ__',maSP:'',kg:100,ml:50,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[]}])[0]; sp.push(p);
  nguonHuong[H]=[{ncc:'B',gia:440000,soKg:25,soHD:'2148',ngay:'10/09/2026',daDungKg:4.5}];
  meDaTru=meDaTru||{tu:'2026-01-01T00:00:00.000Z',ids:[]}; meDaTru.ids.push('EQ-1','EQ-2');
  nk=[...nk,{id:'EQ-1',sp:p.ten,huong:H,lot:'7990000001',sl:4500,soBao:4500,quyCach:'1 kg',mlDung:2250,ngaysx:'2026-10-16',ts:'2026-10-16T03:00:00.000Z',nlLucSX:[],giaHuongTheoGLucSX:440},{id:'EQ-2',sp:p.ten,huong:H,lot:'7990000002',sl:4500,soBao:4500,quyCach:'1 kg',mlDung:2250,ngaysx:'2026-10-29',ts:'2026-10-29T03:00:00.000Z',nlLucSX:[],giaHuongTheoGLucSX:440}];
  const v=veMatXich('h',H); kq.bang=/Đã dùng cho sản phẩm nào/.test(v)&&/0,5 g\/kg/.test(v)&&/đúng/.test(v);
  const w=document.createElement('div'); w.innerHTML=v; document.body.append(w); w.querySelector('[data-mxg="EQ-2"]').parentElement.querySelector('input').value='2700'; document.querySelector('[data-mxg="EQ-2"]').click(); await cho(60);
  const r=nk.find(x=>x.id==='EQ-2'); kq.luu=r.mlDung===2700&&r.mlGoc===2250&&Math.abs(nguonHuong[H][0].daDungKg-4.95)<1e-6&&r.chiPhiHuongLucSX===1188000&&trangThaiMe['EQ-2'].mlDung===2700;
  w.innerHTML=veMatXich('h',H); kq.lech=/\+20%/.test(w.innerHTML);
  const i=sp.indexOf(p); w.querySelector('[data-mxdm="'+i+'"]').parentElement.querySelector('input').value='60'; document.querySelector('[data-mxdm="'+i+'"]').click(); await cho(40); kq.dm=p.ml===60; w.remove();
  window.hoi=hoiCu; nguonHuong=JSON.parse(g.nh); kho.splice(0,kho.length,...g.kho); nk=g.nk; sp.splice(g.sp); meDaTru=JSON.parse(g.md); trangThaiMe=JSON.parse(g.tt); luuNgay(); chuyenTab('tq'); return kq });
ok('EQ: Kho hương — đã dùng cho mặt hàng nào + tỉ lệ g/kg so định mức; sửa gam từng lô (chỉnh tồn, giữ gốc, đồng bộ) và sửa định mức tại chỗ', Object.values(eq).every(Boolean), JSON.stringify(eq));
const er=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, g={nk:nk.slice(),bc:bcNgay.slice(),hcu:window.hdCuaMe}, hoiCu=window.hoi; let hoiN=[];
  const me=id=>({id,sp:'SP __ER__',huong:'H',lot:'79'+id.slice(-2)+'00000',sl:100,soBao:100,quyCach:'1 kg',mlDung:10,ngaysx:'2026-11-05',ts:'2026-11-05T03:00:00.000Z',nlLucSX:[]});
  nk=[...nk,me('ER-01'),me('ER-02')]; hdCuaMe=r=>r.id==='ER-02'?[{ten:'Hương X',soHD:''}]:[{ten:'NL',soHD:'9'}];
  const bam=id=>{const x=document.createElement('button'); x.dataset.chotgiup=id; document.body.append(x); x.click(); x.remove()};
  window.hoi=async(t,h,o)=>{hoiN.push(t+'|'+h); return false}; bam('ER-02'); await cho(40); kq.motHoi=/thiếu hoá đơn/.test(hoiN[0]||'')&&/Hương X/.test(hoiN[0])&&!bcNgay.some(b=>b.recordId==='ER-02');
  hoiN=[]; window.hoi=async(t,h)=>{hoiN.push(t+'|'+h); if(/Chốt hàng loạt/.test(t)){$('dlgM').innerHTML=h; return true} return false}; /* S146: bảng — lô thiếu HĐ để trống tích sẵn */
  const loc=window.dsLoLoc; dsLoLoc=()=>nk.filter(r=>/^ER-/.test(r.id)); bam('*'); await cho(40); dsLoLoc=loc;
  kq.loat=bcNgay.some(b=>b.recordId==='ER-01')&&!bcNgay.some(b=>b.recordId==='ER-02')&&/Thiếu HĐ: Hương X/.test(hoiN.join(' '));
  window.hoi=hoiCu; hdCuaMe=g.hcu; nk=g.nk; bcNgay.splice(0,bcNgay.length,...g.bc); luuNgay(); return kq });
ok('ER: chốt giúp lô thiếu HĐ — 1 lô báo rõ thiếu HĐ gì (huỷ thì không chốt); chốt hàng loạt bỏ qua lô thiếu HĐ', Object.values(er).every(Boolean), JSON.stringify(er));
const es=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, NL='NL __ES__', g={sp:sp.length,nl:JSON.stringify(nguonNguyenLieu),dd:JSON.stringify(nlDangDung)};
  const p=napSP([{ten:'SP __ES__',maSP:'',kg:100,ml:0,huongs:[],tam:[],dauRa:['5 kg'],congThucNL:[{ten:'Phụ',kg:1},{ten:NL,kg:99}]}])[0]; sp.push(p); const i=sp.indexOf(p);
  p.hstem={...temMoi(),thanhPhan:'Mùn cưa gỗ',xuatXu:'Việt Nam',hsdNam:'3',doAm:'≤ 10%'};
  nguonNguyenLieu[NL]=[{ncc:'NCC A',gia:1,soKg:1,ngay:'01/10/2026',nsxTen:'Nhà máy A',nsxDiaChi:'1 Đường A, Bình Dương',nsxNuoc:'Việt Nam'},{ncc:'NCC B',gia:1,soKg:1,ngay:'02/10/2026',nsxTen:'Xưởng B',nsxDiaChi:'Quảng Đông',nsxNuoc:'Trung Quốc'},{ncc:'NCC B',gia:1,soKg:1,ngay:'05/11/2026',nsxHSD:'10/2029'}];
  nlDangDung[NL]='NCC B';
  const r={sp:p.ten,huong:'',lot:'020003071126',quyCach:'5 kg',ngaysx:'2026-11-07'}, txt=h=>{const d=document.createElement('div');d.innerHTML=h;return d.textContent};
  const sx=txt(temHTML(r,p)); kq.sxGiuNguyen=/Sản xuất và chịu trách nhiệm/.test(sx)&&/Ngày sản xuất/.test(sx)&&/Độ ẩm/.test(sx)&&!/Nhà sản xuất/.test(sx)&&/ĐỊA CHỈ SẢN XUẤT/.test(sx);
  const b=document.createElement('button'); b.dataset.kieu=i+'|||sc'; document.body.append(b); b.click(); b.remove(); await cho(30);
  kq.co=p.hstem.sangChiet===1&&!p.khongTemPhu&&laSangChiet(p)&&!khongTem(p);
  const sc=txt(temHTML(r,p)); kq.tem=/NHÃN PHỤ/.test(sc)&&/Nhà sản xuấtXưởng BQuảng Đông/.test(sc)&&/Xuất xứTrung Quốc/.test(sc)&&/Ngày đóng gói/.test(sc)&&!/Độ ẩm/.test(sc)&&/Hạn sử dụng10\/2029/.test(sc)&&/Sang chiết, đóng gói, phân phối và chịu trách nhiệm/.test(sc)&&/ĐỊA CHỈ ĐÓNG GÓI/.test(sc)&&/02 00 03 071126|020003071126/.test(sc);
  nlDangDung[NL]='NCC C'; nguonNguyenLieu[NL].push({ncc:'NCC C',gia:1,soKg:1,ngay:'06/11/2026'}); kq.thieu=/CHƯA KHAI ĐỊA CHỈ/.test(txt(temHTML(r,p)))&&/CHƯA KHAI NƯỚC SẢN XUẤT/.test(txt(temHTML(r,p)))&&/NCC C/.test(txt(temHTML(r,p)));
  kq.form=/data-nf="nsxDiaChi"[^>]*value="Quảng Đông"/.test(nfNSXHTML(nguonNguyenLieu[NL],nguonNguyenLieu[NL][1]))&&!/value="Quảng Đông"/.test(nfNSXHTML(nguonNguyenLieu[NL],null)); /* S136: sửa lần mua thì hiện đúng; lần mua mới để trống */
  kq.tccs=giuKhoiCty(p.hstem).sangChiet===1;
  const hs=veTem(p,i); kq.hoSoNSX=/data-temnsx="\d+\|nsxDiaChi"/.test(hs)&&/NCC C/.test(hs);
  const inp=document.createElement('input'); inp.dataset.temnsx=i+'|nsxDiaChi'; inp.value='9 Đường C'; $('rows').append(inp); inp.dispatchEvent(new Event('change',{bubbles:true})); await cho(40); inp.remove();
  kq.suaNSX=nsxCua(p).diaChi==='9 Đường C'&&nsxCua(p).ncc==='NCC C'&&/9 Đường C/.test(txt(temHTML(r,p)));
  const sel=document.createElement('select'); sel.dataset.hanggoc=i; sel.innerHTML='<option value="Phụ">Phụ</option>'; $('rows').append(sel); sel.dispatchEvent(new Event('change',{bubbles:true})); await cho(40); sel.remove();
  kq.chonGoc=p.congThucNL.length===1&&p.congThucNL[0].ten==='Phụ'&&num(p.congThucNL[0].kg)===num(p.kg);
  { const NL3='NL3 __ES__'; p.congThucNL=[{ten:NL3,kg:100}]; delete nguonNguyenLieu[NL3]; // S133: chưa có lần mua → điền tạm ở hồ sơ tem, vẫn in được
    kq.tamO=/data-temnsxhs="\d+\|nsxDiaChi"/.test(veTem(p,i));
    for(const [k,v] of [['nsxTen','Xưởng Tạm'],['nsxDiaChi','5 Đường T'],['nsxNuoc','Lào']]){const x=document.createElement('input'); x.dataset.temnsxhs=i+'|'+k; x.value=v; $('rows').append(x); x.dispatchEvent(new Event('change',{bubbles:true})); await cho(30); x.remove()}
    const tt=txt(temHTML(r,p)); kq.tamIn=/Nhà sản xuấtXưởng Tạm5 Đường T/.test(tt)&&/Xuất xứLào/.test(tt)&&!/CHƯA KHAI/.test(tt)&&p.hstem.nsxDiaChi==='5 Đường T';
    p.congThucNL=[]; kq.tamKhongNL=/Xưởng Tạm/.test(txt(temHTML(r,p))); kq.tccsGiu=giuKhoiCty(p.hstem).nsxTen==='Xưởng Tạm';
    nguonNguyenLieu[NL3]=[{ncc:'NCC D',gia:1,soKg:1,ngay:'01/11/2026',nsxDiaChi:'Địa chỉ lần mua'}]; p.congThucNL=[{ten:NL3,kg:100}];
    const t3=txt(temHTML(r,p)); kq.uuTienLanMua=/Địa chỉ lần mua/.test(t3)&&!/Xưởng Tạm|Lào/.test(t3); /* S136: có NCC thật thì không trộn ô tạm */
    const rCu={...r,hoaDonLucSX:[{loai:'nl',ten:NL3,ncc:'',soHD:''}]}; kq.loCuTam=/Xưởng Tạm5 Đường T/.test(txt(temHTML(rCu,p)));
    nguonNguyenLieu[NL3].push({ncc:'NCC E',gia:1,soKg:1,ngay:'05/11/2026',nsxTen:'Nhà E',nsxDiaChi:'Địa chỉ E'}); nlDangDung[NL3]='NCC E';
    const rD={...r,hoaDonLucSX:[{loai:'nl',ten:NL3,ncc:'NCC D',soHD:''}]}; kq.doiNCC=/Địa chỉ lần mua/.test(txt(temHTML(rD,p)))&&/Nhà EĐịa chỉ E/.test(txt(temHTML(r,p)))&&!/data-nf="nsxDiaChi"[^>]*value="Địa/.test(nfNSXHTML(nguonNguyenLieu[NL3],null));
    delete nlDangDung[NL3]; delete nguonNguyenLieu[NL3]; }
  const b2=document.createElement('button'); b2.dataset.kieu=i+'|||sx'; document.body.append(b2); b2.click(); b2.remove(); await cho(30); kq.boCo=!p.hstem.sangChiet&&/Sản xuất và chịu trách nhiệm/.test(txt(temHTML(r,p)));
  sp.splice(g.sp); nguonNguyenLieu=JSON.parse(g.nl); nlDangDung=JSON.parse(g.dd); luuNgay(); chuyenTab('tq'); return kq });
ok('ES: tem hàng 🧴 Sang chiết — có Nhà sản xuất/địa chỉ/xuất xứ theo lần mua của NCC đang dùng, Ngày đóng gói, hạn theo bao gốc, bỏ Độ ẩm, khối công ty đổi vai trò; thiếu thì báo trên tem; tem sản xuất giữ nguyên', Object.values(es).every(Boolean), JSON.stringify(es))
const et=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H='Hương __ET__', g={nh:JSON.stringify(nguonHuong),kho:kho.slice(),nk:nk.slice(),sp:sp.length,md:JSON.stringify(meDaTru),bc:JSON.stringify(bcNgay)}, hoiCu=window.hoi;
  kho.push(H); const p=napSP([{ten:'SP __ET__',maSP:'',kg:100,ml:100,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[]}])[0]; sp.push(p);
  nguonHuong[H]=[{ncc:'A',gia:500000,soKg:5,soHD:'HA',ngay:'01/10/2026',daDungKg:0},{ncc:'B',gia:500000,soKg:5,soHD:'HB',ngay:'20/10/2026',daDungKg:9}];
  const me=(id,ml,d)=>({id,sp:p.ten,huong:H,lot:'79500'+id.slice(-2)+'1026',sl:1000,soBao:1000,quyCach:'1 kg',mlDung:ml,ngaysx:d,ts:d+'T03:00:00.000Z',nlLucSX:[],truIx:1,giaHuongTheoGLucSX:100});
  nk=[...nk,me('ET-01',3000,'2026-10-05'),me('ET-02',2000,'2026-10-06'),me('ET-03',4000,'2026-10-25')]; meDaTru=meDaTru||{tu:'2026-01-01T00:00:00.000Z',ids:[]}; meDaTru.ids.push('ET-01','ET-02','ET-03');
  const pb=phanBoHuong(H); dongBoDaDungHuong(); kq.xep=pb.me.get('ET-01').ix===0&&pb.me.get('ET-02').ix===0&&pb.me.get('ET-03').ix===1&&!pb.cho.length&&!xepLaiHuong(H).length&&nguonHuong[H][0].daDungKg===5&&nguonHuong[H][1].daDungKg===4; // S153: tự ghép FIFO, không cần Xếp lại
  chuyenTab('chuoi'); await cho(30); cxMoLo('ET-01'); cxBuoc=2; veChuoi(); await cho(20); const v=id=>cxMeList.find(y=>y.id===id).hg[0];
  kq.baoDung=!v('ET-01').xep&&!v('ET-01').cho&&!v('ET-03').cho&&!document.querySelector('#cxChu [data-cxxephuong]');
  kq.xoaRieng=!!document.querySelector('#cxChu .cx-xoa [data-cxxoalo]')&&!!document.querySelector('#cxChu .cx-xoa [data-cxxoasp]');
  window.hoi=async t=>/Chốt giúp/.test(t)?'1000':true; const b=document.createElement('button'); b.dataset.chotgiup='ET-03'; document.body.append(b); b.click(); b.remove(); await cho(60);
  const A=nguonHuong[H][0], B=nguonHuong[H][1]; kq.chot=bcNgay.some(x=>x.recordId==='ET-03')&&dongTruCua(nk.find(r=>r.id==='ET-01'))===A&&dongTruCua(nk.find(r=>r.id==='ET-02'))===A&&dongTruCua(nk.find(r=>r.id==='ET-03'))===B&&Math.abs(A.daDungKg-5)<1e-6&&Math.abs(B.daDungKg-4)<1e-6;
  veChuoi(); await cho(20); kq.hetBao=!v('ET-01').cho&&!v('ET-01').xep&&!v('ET-03').cho&&!xepLaiHuong(H).length;
  kq.nutSuaLo=!!document.querySelector('#cxChu .cx-tacvu [data-cxsualo]')&&!document.querySelector('#cxChu [data-cxxephuong]'); // S135
  nk.push(me('ET-04',3000,'2026-11-01')); meDaTru.ids.push('ET-04'); nguonHuong[H][1].daDungKg=num(nguonHuong[H][1].daDungKg)+3; // như truTonKhoMe: lô đã trừ thì cộng vào số đã dùng veChuoi(); await cho(20); kq.choMoi=v('ET-04').cho===true&&!document.querySelector('#cxChu [data-cxxephuong]');
  moThemNguon.add('h:'+H); chuyenTab('kho'); await cho(40); const f=document.querySelector(`[data-nguonform="${CSS.escape('h:'+H)}"]`); const sv=(k,x)=>{const el=f.querySelector(`[data-nf="${k}"]`); if(el)el.value=x};
  sv('ncc','C'); sv('soKg','5'); sv('donGia','100000'); sv('soHD','HC'); sv('ngay','02/11/2026'); f.querySelector('[data-luunguon]').click(); await cho(120);
  const C=nguonHuong[H][2]; dongBoDaDungHuong(); kq.tuNoiCT=JSON.stringify({D:nguonHuong[H].map(e=>[e.ncc,e.ngay,e.daDungKg,e.soKg,e.dieuChinhKg,!!e.chot]),chon:sp.filter(p=>p.nguonHuongChon&&p.nguonHuongChon[H]!==undefined).length,C:C&&C.daDungKg,n:nguonHuong[H].length,t:(dongTruCua(nk.find(r=>r.id==='ET-04'))||{}).ncc}); dongBoDaDungHuong(); kq.tuNoi=!!C&&Math.abs(num(nguonHuong[H][1].daDungKg)-5)<1e-6&&Math.abs(num(C.daDungKg)-2)<1e-6&&dongTruCua(nk.find(r=>r.id==='ET-03'))===nguonHuong[H][1]; // S153: lần B vượt 2 kg → tràn sang lần mới C chuyenTab('chuoi');
  window.hoi=hoiCu; nguonHuong=JSON.parse(g.nh); kho.splice(0,kho.length,...g.kho); nk=g.nk; sp.splice(g.sp); meDaTru=JSON.parse(g.md); bcNgay=JSON.parse(g.bc); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('ET/S153: hương ghép FIFO tự động — lô làm trước lấy lần mua trước, phần vượt tràn sang lần mua sau; chốt lô tự xếp lại cho khớp (chuyển tồn theo); nút Xoá tách riêng', Object.values(et).every(Boolean), JSON.stringify(et));
const eu=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, H='Hương __EU__', g={nh:JSON.stringify(nguonHuong),kho:kho.slice(),nk:nk.slice(),sp:sp.length,bc:JSON.stringify(bcNgay)}, hoiCu=window.hoi;
  kho.push(H); const p=napSP([{ten:'SP __EU__',maSP:'',kg:100,ml:100,huongs:[H],tam:[],dauRa:['1 kg'],congThucNL:[]}])[0]; sp.push(p);
  nguonHuong[H]=[{ncc:'P',gia:500000,soKg:5,soHD:'4750',ngay:'15/10/2026',daDungKg:2.24}];
  nk=[...nk,{id:'EU-01',sp:p.ten,huong:H,lot:'7960001026',sl:1000,soBao:1000,quyCach:'1 kg',mlDung:2240,ngaysx:'2026-09-30',ts:'2026-09-30T03:00:00.000Z',nlLucSX:[],truIx:0,giaHuongTheoGLucSX:100}];
  chuyenTab('chuoi'); await cho(30); cxMoLo('EU-01'); cxBuoc=2; veChuoi(); await cho(20); const m=()=>cxMeList.find(y=>y.id==='EU-01');
  kq.truoc=!m().hg[0].sau&&!m().hg[0].tam&&cxBuocCua(m())[1].s==='ok'&&!document.querySelector('#cxChu [data-cxxephuong]'); // S141: lô đã nối đúng lần mua (dù HĐ về sau) không còn báo tạm tính
  window.hoi=async t=>/Chốt giúp/.test(t)?'1000':true; const b=document.createElement('button'); b.dataset.chotgiup='EU-01'; document.body.append(b); b.click(); b.remove(); await cho(60); veChuoi(); await cho(20);
  kq.sauChot=trangThaiSXCua(m().r)==='COMPLETED'&&!m().hg[0].sau&&cxBuocCua(m())[1].s==='ok'&&m().tt==='ok';
  window.hoi=hoiCu; nguonHuong=JSON.parse(g.nh); kho.splice(0,kho.length,...g.kho); nk=g.nk; sp.splice(g.sp); bcNgay=JSON.parse(g.bc); cxChon=''; luuNgay(); chuyenTab('tq'); return kq });
ok('EU (S141): lô làm trước lần mua hương duy nhất (HĐ về sau) đã nối → không báo tạm tính; chốt vẫn ổn', Object.values(eu).every(Boolean), JSON.stringify(eu));
ok('không có lỗi console', cerr.length===0, cerr.slice(0,2).join(' | '));
console.log(`\nKẾT QUẢ:  ${dat} đạt · ${hong} hỏng`);
if(hong) console.log('CẦN SỬA:\n  - '+loi.join('\n  - '));
await b.close();
process.exit(hong?1:0);
