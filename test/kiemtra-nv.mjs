/* BỘ KIỂM TRA — Peroma bản nhân viên.  Chạy: node kiemtra-nv.mjs */
import {chromium} from 'playwright';
import fs from 'fs';
const CHROME=process.env.PEROMA_CHROME||(process.env.CI?undefined:'C:/Program Files/Google/Chrome/Application/chrome.exe'); // S23: CI dùng Chromium của Playwright
let dat=0,hong=0;const loi=[];
const ok=(t,c,g='')=>{c?dat++:(hong++,loi.push(t));console.log(`${c?'✓':'✗ HỎNG'}  ${t}${g?'  → '+g:''}`)};

/* 10/09/2026 — SỬA TEST PHỤ THUỘC THỜI GIAN (lỗi có sẵn, không do bản S7/R5).
   Số lô = SS HH QQ MMYY, phần MMYY lấy từ NGÀY SẢN XUẤT (xem sinhLot()). Mẻ ghi qua giao diện
   trong bộ test này không ấn định ngày nên app dùng ngày hôm nay → MMYY là tháng chạy test.
   Trước đây test viết cứng '0826' (tháng 8/2026), nên từ 01/09/2026 trở đi là hỏng dù app vẫn
   chạy đúng — đã kiểm chứng bằng cách chạy lại bản gốc chưa sửa: hỏng y hệt 2 test này.
   Chỉ áp cho mẻ ghi qua giao diện. Các chỗ nk.push() thủ công có ngaysx cố định '2026-08-25'
   thì GIỮ NGUYÊN '1101070826' vì chúng tự đặt ngày, không phụ thuộc hôm nay. */
const _homNay=new Date();
const MMYY_NAY=String(_homNay.getMonth()+1).padStart(2,'0')+String(_homNay.getFullYear()).slice(-2);
const DDMMYY_NAY=String(_homNay.getDate()).padStart(2,'0')+MMYY_NAY; // 05/11/2026 R50: số lô có ngày
const LOT_UI='210107'+DDMMYY_NAY;              // lô của mẻ ghi qua giao diện
const LOT_UI_CACH='21 01 07 '+DDMMYY_NAY;      // dạng có dấu cách khi hiển thị/in

// cấu hình giả lập bản admin xuất ra
const CAU_HINH={v:8,sp:[
 {ten:'Cát Test',kg:100,ml:100,me:100,maSP:'21',pkb:true,pkbChat:'DD A',pkbPhut:'5',pkbCT:'Nước 8L + A 350ml',
  huongs:['Hương Chanh','Hương Lài'],tam:[],dauRa:['5 kg','1 kg'],tt:'ok',nguyenlieu:'',
  congThucNL:[{ten:'Bentonite',kg:90},{ten:'Phụ gia tạo mùi',kg:10}],
  hstem:{tenVN:'Cát vệ sinh THE CITYCAT',tenEN:'',thanhPhan:'Bentonite, hương liệu',congDung:'Vón cục, khử mùi',
    kichThuoc:'0,5–3,5 mm',doAm:'< 10%',hdsd:'Đổ khay 5–7 cm',baoQuan:'Khô ráo',xuatXu:'Sản xuất tại Việt Nam',
    soTCCS:'01:2026/KH',hsdNam:'10'}},
 {ten:'Cát tạm ngưng',kg:100,ml:50,me:100,maSP:'41',pkb:false,huongs:['Hương Chanh'],tam:[],
  dauRa:['5 kg'],tt:'tam',ttLyDo:'Chờ nguyên liệu',hstem:{}},
 {ten:'Cát đình chỉ',kg:100,ml:50,me:100,maSP:'42',pkb:false,huongs:['Hương Chanh'],tam:[],
  dauRa:['5 kg'],tt:'dinh',ttLyDo:'Lỗi chất lượng',hstem:{}}],
 kho:['Hương Chanh','Hương Lài'],cp:[{ten:'DD A',ct:'Nước 10L + A 200ml'}],dr:['5 kg','1 kg'],
 maHuong:{'Hương Chanh':'01','Hương Lài':'04'},maQC:{'5 kg':'07','1 kg':'04'},
 kgQC:{'5 kg':5,'1 kg':1},nvDS:['Toàn','Chú Cảnh']};
fs.writeFileSync('/tmp/nv/cauhinh.json',JSON.stringify(CAU_HINH));

const b=await chromium.launch({executablePath:CHROME});
/* S16 (10/09/2026): in tem giờ tự dàn chữ — nội dung tem dài ở khổ 5×4 thì app HỎI đổi khổ trước khi in.
   Các bài test cũ (kiểm đúng bản ghi / đúng id, không kiểm khổ) không trả lời hộp này nên sẽ chờ mãi. Tự bấm
   "In khổ đề xuất" giùm; bài test S16 tự tắt bằng window.__tatTuDongKhoTem=true để kiểm hộp thoại thật. */
const TU_KHO_TEM=()=>{setInterval(()=>{const t=document.getElementById('dlgT'),m=document.getElementById('mask'),o=document.getElementById('dlgO');
  if(!t||!m||!o||window.__tatTuDongKhoTem)return;
  if(/Khổ này không đủ chỗ cho tem|Chữ trên tem sẽ rất nhỏ/.test(t.textContent)&&getComputedStyle(m).display!=='none')o.click();
  const d=document.getElementById('danTem'); if(d){const n=document.getElementById('dtIn'); if(n&&!n.disabled)n.click(); else {const g=d.querySelector('[data-dt="goiy"]'); if(g)g.click()}}},40)};
const ctx=await b.newContext({acceptDownloads:true}); await ctx.addInitScript(TU_KHO_TEM);
const p=await ctx.newPage(); const cerr=[];
p.on('pageerror',e=>cerr.push('PAGEERROR '+e.message));
p.on('console',m=>{if(m.type()==='error')cerr.push(m.text())});
await p.goto('http://127.0.0.1:8777/nv/peroma-nhanvien.html'); await p.waitForTimeout(700);
const E=f=>p.evaluate(f); const Ea=(f,a)=>p.evaluate(f,a);

console.log('\n── A. LẦN ĐẦU MỞ ──');
ok('nhắc nạp cấu hình', /Nạp cấu hình/.test(await E(()=>$('view').innerText)));
ok('không có mặt hàng nào', (await E(()=>sp.length))===0);

console.log('\n── B. NẠP CẤU HÌNH ──');
await p.click('[data-tab="them"]'); await p.click('#view .them-o[data-tab="dl"]'); await p.waitForTimeout(300);
await p.setInputFiles('#fIn','/tmp/nv/cauhinh.json'); await p.waitForTimeout(400);
await p.click('#dlgO'); await p.waitForTimeout(500);
ok('nạp được 3 mặt hàng', (await E(()=>sp.length))===3);
ok('nạp danh mục nhân viên', (await E(()=>nvDS.length))===2);
ok('nạp mã quy cách', (await E(()=>maQC['5 kg']))==='07');

console.log('\n── C. CHỌN TÊN ──');
await p.click('#whoBtn'); await p.waitForTimeout(300);
await p.click('[data-cn="Toàn"]'); await p.waitForTimeout(250);
await p.click('#dlgO'); await p.waitForTimeout(300);
ok('nhớ tên nhân viên', (await E(()=>toi))==='Toàn');

console.log('\n── D. KHÓA QUYỀN ──');
const html=fs.readFileSync('/tmp/nv/peroma-nhanvien.html','utf8');
ok('không có tab Danh mục', !/data-tab="ma"/.test(html));
ok('không có hàm đổi tên', !/function doiTen/.test(html));
ok('không sửa được định mức', !/data-f="ml"|data-f="kg"/.test(html));
ok('không có nút xoá mặt hàng', !/data-xoasp|Xoá mặt hàng/.test(html));

console.log('\n── E. TRẠNG THÁI SẢN XUẤT ──');
await p.click('[data-tab="me"]'); await p.waitForTimeout(300);
await p.click('[data-sp="2"]'); await p.waitForTimeout(350);
ok('chặn mặt hàng đình chỉ', /đình chỉ sản xuất/i.test(await E(()=>$('view').innerText)));
await p.click('[data-back]'); await p.waitForTimeout(300);
await p.click('[data-sp="1"]'); await p.waitForTimeout(350);
ok('cảnh báo mặt hàng tạm ngưng', /tạm ngưng/i.test(await E(()=>$('view').innerText)));
await p.click('[data-back]'); await p.waitForTimeout(300);

console.log('\n── F. GÕ SỐ KG (27/08/2026, phản hồi lần 4: bỏ hẳn cảnh báo "gõ nhầm số") ──');
/* Khách đọc đi đọc lại vẫn không hiểu cảnh báo "lệch rất xa mẻ chuẩn" có tác dụng gì, và khung
   đỏ tạo cảm giác đang làm sai — đã bỏ hẳn cả khung đỏ (class xau) lẫn đoạn giải thích. */
await p.click('[data-sp="0"]'); await p.waitForTimeout(350);
await p.click('[data-f="sl"]'); await p.keyboard.type('1000',{delay:60}); await p.waitForTimeout(350);
ok('27/08/2026 (phản hồi lần 4): gõ số kg lệch xa mẻ chuẩn KHÔNG còn hiện cảnh báo nào nữa', !/lệch rất xa/.test(await E(()=>$('view').innerText)));
ok('27/08/2026 (phản hồi lần 4): ô nhập kg KHÔNG còn viền đỏ (bỏ class "xau")', !(await E(()=>document.querySelector('[data-f="sl"]').classList.contains('xau'))));
await p.keyboard.press('Control+a'); await p.keyboard.type('100',{delay:60}); await p.waitForTimeout(350);
ok('tính hương liệu đúng', /100/.test(await E(()=>document.querySelector('.big .v').textContent)), '100kg → 100ml');
ok('gõ đủ 3 chữ số, không mất con trỏ', (await E(()=>sp[0].sl))==='100');

console.log('\n── F2. HÀM LƯỢNG NGUYÊN LIỆU — CHỈ XEM, KHÔNG SỬA (26/08/2026-N) ──');
/* Tính năng mới: admin khai hàm lượng nguyên liệu (kg/mẻ chuẩn), nhân viên chỉ xem đã quy đổi
   theo đúng số kg đang sản xuất — không có ô nào cho nhân viên sửa được. */
const f2Txt=await E(()=>$('view').innerText);
ok('hiện đúng tên + kg từng nguyên liệu (100kg = đúng mẻ chuẩn, không quy đổi)',
  /Bentonite/.test(f2Txt)&&/90/.test(f2Txt)&&/Phụ gia tạo mùi/.test(f2Txt)&&/10/.test(f2Txt), f2Txt.match(/Hàm lượng[^\n]*\n[^\n]*\n[^\n]*/)?.[0]);
ok('không có ô nhập nào cho hàm lượng nguyên liệu (nhân viên không sửa được)',
  (await E(()=>document.querySelectorAll('[data-nlten],[data-nlkg],[data-nladd],[data-nldel]').length))===0);
await p.click('[data-f="sl"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('50',{delay:60}); await p.waitForTimeout(350);
const f2Txt2=await E(()=>$('view').innerText);
ok('đổi sản lượng còn 50kg (nửa mẻ chuẩn) thì hàm lượng tự quy đổi còn một nửa (45kg/5kg)',
  /45/.test(f2Txt2)&&/\b5\b/.test(f2Txt2), f2Txt2.match(/Hàm lượng[^\n]*\n[^\n]*\n[^\n]*/)?.[0]);
await p.keyboard.press('Control+a'); await p.keyboard.type('100',{delay:60}); await p.waitForTimeout(350);

console.log('\n── G. PHÂN BỔ ──');
await p.click('[data-h="Hương Chanh"]'); await p.waitForTimeout(350);
await p.click('[data-pbadd]'); await p.waitForTimeout(400);
ok('dòng đầu tự nhận kg', (await E(()=>sp[0].pb[0].kg))==='100');
ok('hiện số bao', /20 bao/.test(await E(()=>$('view').innerText)), '100 ÷ 5');
ok('hiện số lô', /21 01 07 0826|21 01 07/.test(await E(()=>$('view').innerText).then(t=>t.replace(/\s+/g,' '))) || /1101 07/.test(''), await E(()=>{const m=$('view').innerText.match(/Số lô\s+([\d ]+)/);return m?m[1].trim():'—'}));
const gDom=await E(()=>$('view').innerHTML);
ok('25/08/2026-J: khối "Đóng gói" nằm TRƯỚC khối "Phiếu công thức" trong màn pha mẻ',
  gDom.indexOf('Đóng gói')>=0 && gDom.indexOf('Phiếu công thức')>gDom.indexOf('Đóng gói'),
  `Đóng gói@${gDom.indexOf('Đóng gói')} · Phiếu công thức@${gDom.indexOf('Phiếu công thức')}`);

console.log('\n── G2. PHIẾU CÔNG THỨC — BẮT IN + XÁC NHẬN TRƯỚC KHI GHI (25/08/2026) ──');
ok('chưa in/xác nhận thì nút Ghi mẻ bị khoá', await E(()=>document.querySelector('[data-kiem]').disabled));
// 27/08/2026 (phản hồi lần 4): trước khi xác nhận, nút phiếu ghi rõ đây là bản in ĐỂ KIỂM TRA
ok('27/08/2026 (phản hồi lần 4): trước khi xác nhận, nút ghi "Phiếu xác nhận công thức"',
  (await E(()=>document.querySelector('[data-inphieu]').textContent))==='Phiếu xác nhận công thức');
await E(()=>{window.print=()=>{window.__inCT=(window.__inCT||0)+1}});
await p.click('[data-inphieu]'); await p.waitForTimeout(350);
ok('bấm In phiếu công thức có gọi print()', (await E(()=>window.__inCT))===1);
ok('sau khi in, đánh dấu daInPhieu nhưng CHƯA tự xác nhận', await E(()=>sp[0].daInPhieu===true && sp[0].xacNhanCT===false));
ok('nút Ghi mẻ vẫn khoá cho tới khi xác nhận', await E(()=>document.querySelector('[data-kiem]').disabled));
const g2Phieu1=await E(()=>$('temIn').innerHTML);
ok('25/08/2026-I: phiếu công thức có số lô', /Số lô/.test(g2Phieu1)&&g2Phieu1.replace(/s+/g,' ').includes(LOT_UI_CACH), 'mong đợi: '+LOT_UI_CACH);
ok('25/08/2026-J: phiếu có dòng "Quy cách đóng gói" riêng (không còn "5 kg: ..." trần trụi)',
  /Quy cách đóng gói/.test(g2Phieu1), g2Phieu1.match(/Quy cách đóng gói[^<]*<\/td><td>[^<]*/)?.[0]);
// 27/08/2026 (phản hồi lần 3): khách chốt "Quy cách đã có 5kg, số lô ghi thêm lần nữa làm gì?" —
// khi CHỈ có 1 quy cách, dòng Số lô không lặp lại "Quy cách X ·" nữa (đã có ở dòng riêng trên);
// chỉ lặp lại tiền tố này khi mặt hàng có NHIỀU quy cách/dòng cùng lúc (tránh nhầm lô của dòng nào).
ok('25/08/2026-J → 27/08/2026-lần3: dòng Số lô KHÔNG lặp lại "Quy cách X ·" khi chỉ có 1 quy cách (đã có dòng riêng ở trên)',
  /Số lô<\/td><td>Số lô <b>/.test(g2Phieu1) && !/Quy cách <b>5 kg<\/b> · Số lô/.test(g2Phieu1), g2Phieu1.match(/Số lô[^<]*<\/td><td>[^<]*/)?.[0]);
ok('25/08/2026-I: nhãn chữ ký đổi thành "người chịu trách nhiệm sản xuất" (không còn "người pha")', /Chữ ký người chịu trách nhiệm sản xuất/.test(g2Phieu1)&&!/Chữ ký người pha:/.test(g2Phieu1));
ok('26/08/2026-N: phiếu công thức in kèm dòng "Hàm lượng nguyên liệu" đúng số đã quy đổi', /Hàm lượng nguyên liệu/.test(g2Phieu1)&&/Bentonite[^<]*<b>90<\/b>/.test(g2Phieu1)&&/Phụ gia tạo mùi[^<]*<b>10<\/b>/.test(g2Phieu1), g2Phieu1.match(/Hàm lượng nguyên liệu[^<]*<\/td><td>[^<]*(?:<br>[^<]*)*/)?.[0]);
// 27/08/2026 (phản hồi lần 4): chú thích cũ SAI ("+ hương liệu mới bằng đủ") đã sửa lại — hương
// liệu KHÔNG tính vào trọng lượng nguyên liệu, các dòng nguyên liệu cộng lại đã đủ số kg đầu vào.
ok('27/08/2026 (phản hồi lần 4): chú thích không còn nói phải cộng thêm hương liệu mới đủ cân', !/\+ hương liệu\) mới bằng đủ/.test(g2Phieu1));
ok('27/08/2026 (phản hồi lần 4): chú thích nói rõ hương liệu KHÔNG tính vào trọng lượng nguyên liệu', /hương liệu tính riêng theo gram[^<]*không tính vào trọng lượng nguyên liệu/.test(g2Phieu1), g2Phieu1.match(/\* mỗi dòng[^<]*/)?.[0]);
// Đầu ra trên phiếu: chỉ 1 quy cách thì KHÔNG lặp lại "5 kg:" ở đầu (đã có dòng Quy cách đóng gói riêng)
ok('27/08/2026 (phản hồi lần 4): dòng "Đầu ra" trên phiếu không lặp lại "5 kg:" khi chỉ có 1 quy cách',
  /Đầu ra<\/td><td><b>\d+<\/b> bao × 5 kg/.test(g2Phieu1) && !/Đầu ra<\/td><td>5 kg: /.test(g2Phieu1), g2Phieu1.match(/Đầu ra[^<]*<\/td><td>[^<]*/)?.[0]);
await p.click('[data-xnct]'); await p.waitForTimeout(300);
ok('bấm Xác nhận công thức đúng thì mở khoá nút Ghi mẻ', await E(()=>sp[0].xacNhanCT===true && !document.querySelector('[data-kiem]').disabled));
ok('xác nhận lưu đúng tên người xác nhận', (await E(()=>sp[0].xacNhanCTBoi))==='Toàn');
ok('27/08/2026 (phản hồi lần 4): sau khi xác nhận, nút tự đổi lại thành "In phiếu công thức"',
  (await E(()=>document.querySelector('[data-inphieu]').textContent))==='In phiếu công thức');
// In lại phiếu SAU khi đã xác nhận (không sửa gì) → tự điền tên vào chỗ chữ ký, KHÔNG bắt xác nhận lại
await p.click('[data-inphieu]'); await p.waitForTimeout(350);
ok('in lại (không sửa gì) thì GIỮ NGUYÊN đã xác nhận, không bắt xác nhận lại', await E(()=>sp[0].xacNhanCT===true && !document.querySelector('[data-kiem]').disabled));
const g2Phieu2=await E(()=>$('temIn').innerHTML);
ok('25/08/2026-I: in lại sau khi xác nhận thì tự điền tên người xác nhận vào chữ ký', /Chữ ký người chịu trách nhiệm sản xuất: Toàn/.test(g2Phieu2), g2Phieu2.match(/Chữ ký[^<]*/)?.[0]);
// Sửa số liệu SAU khi đã xác nhận rồi in lại → phải bắt xác nhận lại (an toàn), không được giữ chữ ký cũ
await p.click('[data-f="sl"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('120',{delay:50}); await p.waitForTimeout(300);
await p.click('[data-inphieu]'); await p.waitForTimeout(350);
ok('sửa số liệu SAU khi xác nhận rồi in lại thì BẮT xác nhận lại (an toàn dữ liệu)', await E(()=>sp[0].xacNhanCT===false && document.querySelector('[data-kiem]').disabled));
ok('27/08/2026 (phản hồi lần 4): mất xác nhận thì nút lại đổi về "Phiếu xác nhận công thức"',
  (await E(()=>document.querySelector('[data-inphieu]').textContent))==='Phiếu xác nhận công thức');
await p.click('[data-f="sl"]'); await p.keyboard.press('Control+a'); await p.keyboard.type('100',{delay:50}); await p.waitForTimeout(300);
await p.click('[data-inphieu]'); await p.waitForTimeout(350);
await p.click('[data-xnct]'); await p.waitForTimeout(300);

console.log('\n── H. GHI MẺ (27/08/2026, phản hồi lần 4: bỏ bước "Đọc lại trước khi ghi") ──');
/* Khách yêu cầu bỏ hẳn hộp thoại đọc lại — nút đổi tên "Kiểm tra rồi ghi" → "Xác nhận", bấm là
   ghi thẳng luôn (an toàn dữ liệu vẫn còn ở bước in phiếu + xác nhận công thức trước đó). */
ok('27/08/2026 (phản hồi lần 4): nút đổi tên thành "Xác nhận"', (await E(()=>document.querySelector('[data-kiem]').textContent))==='Xác nhận');
await p.click('[data-kiem]'); await p.waitForTimeout(500);
ok('27/08/2026 (phản hồi lần 4): bấm Xác nhận KHÔNG còn hiện hộp thoại đọc lại — ghi thẳng luôn', !(await E(()=>!!document.getElementById('mask')&&getComputedStyle(document.getElementById('mask')).display!=='none')));

console.log('\n── I. GHI MẺ ──');
ok('ghi được 1 lô', (await E(()=>nk.length))===1);
ok('số lô đúng', (await E(()=>nk[0].lot))===LOT_UI, 'mong đợi: '+LOT_UI);
ok('lưu tên người pha', (await E(()=>nk[0].nv))==='Toàn');
ok('dọn sạch ô nhập sau khi ghi', (await E(()=>sp[0].sl==='' && sp[0].pb.length===0 && sp[0].huongMe==='')));
// 27/08/2026 (phản hồi lần 4): hộp thoại "Đã ghi xong" đã bỏ theo yêu cầu — thay bằng toast nhanh
const nkId0=await E(()=>nk[0].id);
ok('27/08/2026 (phản hồi lần 4): ghi xong báo qua toast (không còn hộp thoại phải bấm)', /Đã lưu 1 lô/.test(await E(()=>document.getElementById('toast').textContent)));
await Ea(id=>{tab='lo';traLot=nk.find(x=>x.id===id).lot;ve()},nkId0); await p.waitForTimeout(300);
await E(()=>{window.print=()=>{window.__inTemGhi=1}});
await p.click('[data-intem]'); await p.waitForTimeout(400);
ok('vẫn in tem được bình thường qua tab Tra lô', (await E(()=>window.__inTemGhi===1)));
await Ea(()=>{tab='me';moSP=-1;ve()});

console.log('\n── J. CHỐNG LỖI 3 · GHI TRÙNG ──');
await p.click('[data-sp="0"]'); await p.waitForTimeout(350);
await p.click('[data-f="sl"]'); await p.keyboard.type('100',{delay:50});
await p.click('[data-h="Hương Chanh"]'); await p.waitForTimeout(350);
await p.click('[data-pbadd]'); await p.waitForTimeout(400);
await p.click('[data-inphieu]'); await p.waitForTimeout(350);
await p.click('[data-xnct]'); await p.waitForTimeout(300);
await p.click('[data-kiem]'); await p.waitForTimeout(500);
const tr=await E(()=>$('dlgT').textContent);
ok('phát hiện mẻ trùng', /đã ghi rồi/.test(tr), tr);
await p.click('#dlgC'); await p.waitForTimeout(300);
ok('bấm nhầm thì không ghi thêm', (await E(()=>nk.length))===1);

console.log('\n── K. CHỐNG LỖI 4 · QUÊN GHI MẺ ──');
ok('thanh trên đếm mẻ hôm nay', /Hôm nay đã ghi/.test(await E(()=>$('hom').innerText)),
   await E(()=>$('hom').innerText.trim()));

console.log('\n── L. TRA LÔ & IN TEM ──');
await p.click('[data-tab="lo"]'); await p.waitForTimeout(300);
// R47: mẻ trên vẫn đang dở (đã ra số lô, bấm "bấm nhầm" nên chưa ghi) → rời tab phải hỏi lại ngay, liệt kê số lô
const r47hoi=await E(()=>({t:$('dlgT').textContent,m:$('dlgM').innerText,o:$('dlgO').textContent,c:$('dlgC').textContent,mo:$('mask').classList.contains('show')}));
ok('R47: rời tab khi mẻ đã ra số lô mà chưa ghi → hiện hộp hỏi ngay, có số lô, nút "Ở lại ghi mẻ" / "Vẫn rời đi"',
  /CHƯA được ghi/.test(r47hoi.t)&&/lô/.test(r47hoi.m)&&r47hoi.o==='Ở lại ghi mẻ'&&r47hoi.c==='Vẫn rời đi', JSON.stringify(r47hoi));
await p.click('#dlgO'); await p.waitForTimeout(250);
ok('R47: bấm "Ở lại ghi mẻ" → quay về đúng mặt hàng đang dở', await E(()=>tab==='me'&&moSP>=0));
await p.click('[data-tab="lo"]'); await p.waitForTimeout(300); await p.click('#dlgC'); await p.waitForTimeout(300);
await p.selectOption('#oLot',LOT_UI); await p.waitForTimeout(400);
ok('tra ra lô', /Cát Test/.test(await E(()=>$('view').innerText)));
const lHuongDaDung=await Ea(lot=>{const r=nk.find(x=>x.lot===lot);return `${fmt(num(r.mlDung))} g`},LOT_UI);
ok('27/08/2026 (phản hồi lần 4): "Hương liệu đã dùng" chỉ còn hiện đúng số g (bỏ "/ N kg thành phẩm")', (await E(()=>$('view').innerHTML)).includes(`<span>Hương liệu đã dùng</span><b style="color:var(--cy)">${lHuongDaDung}</b>`), lHuongDaDung);
const lDauVaoHtml=await E(()=>$('view').innerHTML);
ok('27/08/2026 (phản hồi lần 4): dòng "Đầu vào" thay cho "Số lượng", đứng trước "Đầu ra"',
  /<span>Đầu vào<\/span>/.test(lDauVaoHtml) && !/<span>Số lượng<\/span>/.test(lDauVaoHtml)
  && lDauVaoHtml.indexOf('<span>Đầu vào</span>')<lDauVaoHtml.indexOf('<span>Đầu ra</span>'), lDauVaoHtml.indexOf('<span>Đầu vào</span>')+' vs '+lDauVaoHtml.indexOf('<span>Đầu ra</span>'));
ok('27/08/2026 (phản hồi lần 4): "Đầu ra" bỏ phần "× N kg" (đã có ở dòng Quy cách)', !/Đầu ra<\/span><b[^>]*>[^<]*×/.test(lDauVaoHtml));
// 27/08/2026 (phản hồi lần 4): nút thu gọn cho thẻ lô
ok('thẻ lô có tiêu đề bấm được để thu gọn (data-thulo)', await E(()=>!!document.querySelector('[data-thulo]')));
ok('mặc định thẻ lô đang MỞ (chưa ai bấm thu gọn)', /<span>Sản phẩm<\/span>/.test(lDauVaoHtml));
await p.click('[data-thulo]'); await p.waitForTimeout(200);
const lThuGonHtml=await E(()=>$('view').innerHTML);
ok('bấm vào tiêu đề thì thu gọn — ẩn chi tiết bên trong', !/<span>Sản phẩm<\/span>/.test(lThuGonHtml));
await p.click('[data-thulo]'); await p.waitForTimeout(200);
ok('bấm lại thì mở ra như cũ', /<span>Sản phẩm<\/span>/.test(await E(()=>$('view').innerHTML)));
await E(()=>{window.print=()=>{window.__in=1}});
await p.click('[data-intem]'); await p.waitForTimeout(500);
ok('in được tem', (await E(()=>window.__in===1)));
const tem=await E(()=>$('temIn').innerText);
ok('tem có số lô', tem.replace(/s+/g,' ').includes(LOT_UI_CACH), 'mong đợi: '+LOT_UI_CACH);
ok('tem có địa chỉ sản xuất', /8A AN DƯƠNG VƯƠNG/i.test(tem)); // 16/09/2026: khối công ty đổi sang chữ hoa (khách yêu cầu fix cứng)
ok('tem có hạn dùng', /đến 22\/08\/2036|đến \d{2}\/\d{2}\/20\d{2}/.test(tem));
ok('#temIn là con trực tiếp của body', (await E(()=>$('temIn').parentElement.tagName))==='BODY');

console.log('\n── M. CÔNG THỨC PHUN (chỉ đọc) ──');
await p.click('[data-tab="them"]'); await p.click('#view .them-o[data-tab="cp"]'); await p.waitForTimeout(350);
const cpt=await E(()=>$('view').innerText);
ok('hiện công thức riêng của mặt hàng', /Nước 8L \+ A 350ml/.test(cpt));
ok('ghi rõ là công thức riêng', /riêng cho mặt hàng này/i.test(cpt));
ok('không có ô sửa công thức', (await E(()=>document.querySelectorAll('#view textarea').length))===0);

console.log('\n── N. GỬI MẺ CHO QUẢN LÝ ──');
await p.click('[data-tab="them"]'); await p.click('#view .them-o[data-tab="dl"]'); await p.waitForTimeout(350);
const dl=p.waitForEvent('download',{timeout:8000});
await p.click('[data-xuat]');
let xu=false,ten='';
try{const d=await dl; ten=d.suggestedFilename(); xu=true}catch(e){}
ok('tải được file mẻ', xu, ten);
ok('R42: xuất file đánh dấu đã xuất (daXuat), KHÔNG chặn việc tự gửi lên hệ thống', (await E(()=>nk.every(r=>r.daXuat===1))));

console.log('\n── O. TẢI LẠI TRANG ──');
await p.reload(); await p.waitForTimeout(800);
ok('cấu hình còn', (await E(()=>sp.length))===3);
ok('mẻ đã ghi còn', (await E(()=>nk.length))===1);
ok('tên nhân viên còn', (await E(()=>toi))==='Toàn');

console.log('\n── P. H2 — TEM THEO ID (không lấy nhầm khi trùng lot) ──');
const idsP=await E(()=>{
  const lotChung=nk[0].lot;
  const base={...nk[0]}; delete base.id;
  const rA={...base,id:'TEST-H2-A',ngaysx:'2026-08-05',lot:lotChung};
  const rB={...base,id:'TEST-H2-B',ngaysx:'2026-08-20',lot:lotChung};
  nk.push(rA,rB); luu(); ve();
  return {a:rA.id,b:rB.id};
});
ok('2 bản ghi test dùng chung 1 lot (mô phỏng đúng quy ước)',
  (await E(()=>{const l=nk.filter(x=>x.id==='TEST-H2-A'||x.id==='TEST-H2-B').map(x=>x.lot);return l.length===2&&l[0]===l[1]})));
await E(()=>{window.print=()=>{window.__in=1}});
await Ea(id=>inTem(id), idsP.a); await p.waitForTimeout(300);
const temPA=(await E(()=>$('temIn').innerText));
ok('in tem theo id A lấy đúng bản ghi A dù trùng lot', /05\/08\/2026/.test(temPA));
await Ea(id=>inTem(id), idsP.b); await p.waitForTimeout(300);
const temPB=(await E(()=>$('temIn').innerText));
ok('in tem theo id B lấy đúng bản ghi B, KHÔNG lấy nhầm A', /20\/08\/2026/.test(temPB) && !/05\/08\/2026/.test(temPB));
await E(()=>{nk=nk.filter(x=>x.id!=='TEST-H2-A'&&x.id!=='TEST-H2-B');luu();ve()});

console.log('\n── Q. H1 — NẠP CẤU HÌNH MỚI GIỮ NGUYÊN MẺ ĐANG GÕ DỞ ──');
await E(()=>{const p0=sp[0]; p0.sl='55';p0.pb=[{qc:'5 kg',kg:'55'}];p0.huongMe='Hương Lài';p0.ngaysx='2026-08-09';p0.lot='DANGGO';p0.nv='AiDoDangGo'});
const qRes=await E(()=>{
  // Mô phỏng cấu hình "sạch" từ server (giống sachCauHinh() bên admin — không có sl/pb/huongMe/lot/ngaysx/nv),
  // nhưng đổi 1 giá trị catalog (kg) để xác nhận phần catalog vẫn được cập nhật.
  const serverSp = sp.map(x=>({ten:x.ten,kg:x.ten==='Cát Test'?123:x.kg,ml:x.ml,pkb:x.pkb,huongs:x.huongs,tam:x.tam,
    dauRa:x.dauRa,maSP:x.maSP,hstem:x.hstem,pkbChat:x.pkbChat,pkbPhut:x.pkbPhut,pkbCT:x.pkbCT,tt:x.tt,ttLyDo:x.ttLyDo}));
  sp = apCauHinhVaoSP(sp, serverSp);
  luu(); ve();
  return {sl:sp[0].sl, huongMe:sp[0].huongMe, ngaysx:sp[0].ngaysx, lot:sp[0].lot, nv:sp[0].nv, kg:sp[0].kg, pbKg:sp[0].pb[0]&&sp[0].pb[0].kg};
});
ok('nạp cấu hình mới KHÔNG xoá số kg đang gõ dở', qRes.sl==='55');
ok('nạp cấu hình mới KHÔNG xoá phân bổ đang gõ dở', qRes.pbKg==='55');
ok('nạp cấu hình mới KHÔNG xoá hương đang chọn dở', qRes.huongMe==='Hương Lài');
ok('nạp cấu hình mới KHÔNG xoá ngày SX đang chọn dở', qRes.ngaysx==='2026-08-09');
ok('cấu hình catalog (kg) vẫn được cập nhật từ server', qRes.kg===123);

console.log('\n── R. LƯỚI TEM 1 TRANG A4 DUY NHẤT (25/08/2026 — đơn giản hoá, bỏ phụ thuộc soBao) ──');
const rR=await E(()=>{
  const r={...nk[0],soBao:'9'}; // soBao giờ KHÔNG còn ảnh hưởng tới số trang/tem
  const p=sp.find(x=>x.ten===r.sp)||sp[0];
  temCot=5;temHang=4;
  const html=trangTem(r,p);
  const div=document.createElement('div');div.innerHTML=html;
  return {soTo:div.querySelectorAll('.to').length, soTem:div.querySelectorAll('.tem').length};
});
ok('luôn đúng 1 trang, dàn kín lưới (5×4=20 tem), không phụ thuộc soBao', rR.soTo===1 && rR.soTem===20, JSON.stringify(rR));

const rR2=await E(()=>{
  const r={...nk[0],soBao:''};
  const p=sp.find(x=>x.ten===r.sp)||sp[0];
  temCot=2;temHang=2;
  const html=trangTem(r,p);
  const div=document.createElement('div');div.innerHTML=html;
  return {soTo:div.querySelectorAll('.to').length, soTem:div.querySelectorAll('.tem').length};
});
ok('không có số bao → vẫn đúng 1 trang dàn kín (2×2=4)', rR2.soTo===1 && rR2.soTem===4, JSON.stringify(rR2));

console.log('\n── S. LÔ 27.000 BAO — KHÔNG CÒN NGUY CƠ TREO MÁY (25/08/2026, đơn giản hoá) ──');
const sR=await E(()=>{
  temCot=5;temHang=4;
  const pp=sp[0];
  const html=trangTem({soBao:27000,sp:pp.ten},pp);
  return (html.match(/class="tem"/g)||[]).length;
});
ok('lô 27.000 bao vẫn chỉ dựng đúng 1 trang (20 tem), không thể treo máy', sR===20, sR+' tem');
const sBefore=await E(()=>{
  const pp=sp[0];
  pp.hstem={tenVN:'X',thanhPhan:'X',congDung:'X',doAm:'< 10%',hdsd:'X',baoQuan:'X',xuatXu:'X',soTCCS:'01:2026/KH',hsdNam:'10'};
  const id='TESTLON-NV-1'; temCot=3; temHang=2; // S16/R10: xem ghi chú cùng chỗ bên kiemtra.mjs
  nk.push({id,sp:pp.ten,ngaysx:'2026-08-25',lot:'1101070826',soBao:27000,huong:pp.huongs&&pp.huongs[0]||'',quyCach:'1 kg'});
  const before=$('temIn').innerHTML;
  return before;
});
const sAfter=await E(()=>{
  inTem('TESTLON-NV-1'); // không còn hoi() chặn giữa đường nữa
  return $('temIn').innerHTML;
});
ok('inTem() vẫn cho in bình thường (không còn hộp thoại chặn) — chỉ 1 trang cố định nên an toàn', sAfter!==sBefore && sAfter.length<50000, 'độ dài: '+sAfter.length);

console.log('\n── T. TRA LÔ BẰNG DROPDOWN, KHÔNG CÒN GÕ TAY (25/08/2026) ──');
const tR=await E(()=>{
  tab='lo'; ve();
  return {laSelect: document.querySelector('#oLot').tagName==='SELECT',
    coTuyChon: document.querySelectorAll('#oLot option').length>1};
});
ok('ô tra lô là dropdown, không phải ô gõ tay', tR.laSelect);
ok('dropdown có lô để chọn', tR.coTuyChon);
const tSel=await E(()=>{
  const sel=$('oLot'), opt=sel.options[1];
  if(!opt)return null;
  sel.value=opt.value; sel.dispatchEvent(new Event('input',{bubbles:true}));
  return document.querySelectorAll('.card.lot').length>0;
});
ok('chọn 1 lô trong dropdown thì hiện đúng thẻ chi tiết', tSel===true);

console.log('\n── U. LINK TỦ HỒ SƠ CÔNG TY Ở TAB DỮ LIỆU (25/08/2026) ──');
const uLink=await E(()=>{tab='dl';ve();return $('view').innerHTML.includes('claude.ai/code/artifact/d1e828c4-2883-42c8-9e05-8b1336e44677')});
ok('link tủ hồ sơ công ty có trong tab Dữ liệu', uLink);

console.log('\n── V. HUỶ LÔ (ĐÁNH DẤU HUỶ, GIỮ LỊCH SỬ) (25/08/2026) ──');
const vId=await E(()=>{
  const pp=sp[0];
  const id='TESTHUY-NV-1';
  nk.push({id,sp:pp.ten,ngaysx:'2026-08-25',lot:'1101070826',soBao:5,huong:pp.huongs&&pp.huongs[0]||'',quyCach:'1 kg',sl:5,nv:'Toàn',ts:'2099-01-01T00:00:00.000Z'});
  tab='lo'; traLot='1101070826'; ve();
  return id;
});
await p.waitForTimeout(300);
ok('thẻ lô có nút Huỷ lô này', (await E(()=>!!document.querySelector('[data-huylo]'))));
await p.click('[data-huylo]'); await p.waitForTimeout(350);
ok('bấm huỷ hiện hộp xác nhận có cảnh báo nguy hiểm (nền đỏ)', (await E(()=>$('dlgO').style.background!=='')));
await p.click('#dlgO'); await p.waitForTimeout(350);
const vR1=await Ea(x=>{const r=nk.find(x2=>x2.id===x);return {huy:r.huy,coHuyLuc:!!r.huyLuc}},vId);
ok('huỷ lô đặt r.huy=true và ghi r.huyLuc', vR1.huy===true&&vR1.coHuyLuc, JSON.stringify(vR1));
const vBC=await E(()=>{tab='lo';traLot='1101070826';ve();return $('view').innerHTML});
ok('thẻ lô hiện badge "ĐÃ HUỶ"', /ĐÃ HUỶ/.test(vBC));
ok('lô đã huỷ ẩn nút "In tem phụ cho lô này"', !/data-intem="TESTHUY-NV-1"/.test(vBC));
ok('lô đã huỷ đổi nút thành "Bỏ huỷ lô này"', /Bỏ huỷ lô này/.test(vBC));
const vInTruoc=await E(()=>window.__in2||0);
await E(()=>{window.print=()=>{window.__in2=(window.__in2||0)+1}});
// inTem() tự await hoi() chờ bấm nút — KHÔNG await promise này trong Node (deadlock),
// thả chạy trong trình duyệt rồi bấm nút thật từ Playwright để giải phóng nó.
const pInChan=Ea(x=>inTem(x),vId);
await p.waitForTimeout(350);
const vDlgT=await E(()=>($('dlgT')||{}).textContent);
ok('inTem() chặn in cho lô đã huỷ', vDlgT==='Lô này đã huỷ', vDlgT);
await p.click('#dlgC'); await p.waitForTimeout(250);
await pInChan;
const vInSau=await E(()=>window.__in2||0);
ok('không thật sự gọi print() khi bị chặn', vInSau===vInTruoc, `${vInTruoc}→${vInSau}`);
await p.click('[data-huylo]'); await p.waitForTimeout(350);
ok('bấm lại hiện hộp "Bỏ huỷ lô này?"', (await E(()=>($('dlgT')||{}).textContent))==='Bỏ huỷ lô này?');
await p.click('#dlgO'); await p.waitForTimeout(350);
const vR2=await Ea(x=>{const r=nk.find(x2=>x2.id===x);return {huy:r.huy,huyLucRong:r.huyLuc===''}},vId);
ok('bỏ huỷ đặt lại r.huy=false và xoá r.huyLuc', vR2.huy===false&&vR2.huyLucRong, JSON.stringify(vR2));

console.log('\n── W. QUY CÁCH ĐÓNG GÓI — TỰ ĐỘNG KHI CHỈ CÓ 1 LỰA CHỌN (25/08/2026) ──');
const wI=await E(()=>sp.findIndex(x=>x.ten==='Cát tạm ngưng')); // sẵn dauRa:['5 kg'] — chỉ 1 quy cách
ok('tìm thấy mặt hàng test (chỉ 1 quy cách hợp lệ)', wI>=0);
await Ea(x=>{sp[x].pb=[];tab='me';ve();},wI); // đảm bảo bắt đầu từ trạng thái rỗng, đúng tab danh sách
await p.click(`[data-sp="${wI}"]`); await p.waitForTimeout(300);
const wPB=await Ea(x=>({soDong:(sp[x].pb||[]).length, qc:sp[x].pb&&sp[x].pb[0]&&sp[x].pb[0].qc}),wI);
ok('mở mặt hàng chỉ-1-quy-cách tự tạo sẵn dòng đóng gói, khỏi bấm "+ Thêm quy cách"', wPB.soDong===1&&wPB.qc==='5 kg', JSON.stringify(wPB));
const wTinh=await E(()=>chiaBao(100,'5 kg'));
ok('100kg ÷ 5kg tự tính ra 20 bao, đúng cách khách nêu ví dụ (đổi sang mốc 500g/Mùn cưa cũng cùng công thức)', wTinh.so===20&&wTinh.du===0, JSON.stringify(wTinh));
await p.click('[data-back]'); await p.waitForTimeout(200);

console.log('\n── X. YÊU CẦU 25/08/2026-F (nhãn, tiến độ nguyên liệu, hương trong dropdown, màu ưu tiên) ──');
ok('26/08/2026 PATCH V1 mục F2: nhãn "kg đầu vào" đổi thành "Đầu vào dự kiến / kế hoạch sản xuất"', /Định làm bao nhiêu kg/.test(fs.readFileSync('/tmp/nv/peroma-nhanvien.html','utf8')));
const xOLot=await E(()=>{tab='lo';traLot='';ve();return [...document.querySelectorAll('#oLot option')].map(o=>o.textContent).join('|')});
ok('dropdown chọn lô có kèm tên hương', /Hương Chanh/.test(xOLot), xOLot);
const xKv=await E(()=>{traLot='1101070826';ve();return $('view').innerHTML});
ok('thẻ Tra lô tô màu ưu tiên Hương/Quy cách/Số bao', /color:var\(--cy\)/.test(xKv)&&/color:var\(--am\)/.test(xKv)&&/color:var\(--pur\)/.test(xKv), 'có đủ 3 màu ưu tiên');
// 27/08/2026 (phản hồi lần 3): khách chốt "Tiến độ sử dụng lô nguyên liệu đầu vào" vô nghĩa vì
// đã có "Hàm lượng nguyên liệu" khai chi tiết hơn — gỡ bỏ hẳn khỏi tab Pha mẻ (giống bên Admin).
const xTD=await Ea(v=>{nlTong=v.tong; nlNgayKhai=v.ngay; tab='me'; moSP=-1; ve();
  return {html:$('view').innerHTML}},{tong:200,ngay:'2000-01-01T00:00:00.000Z'});
ok('27/08/2026 (phản hồi lần 3): tab Pha mẻ đã bỏ hẳn thẻ "Tiến độ nguyên liệu đầu vào" (trùng lặp)', !/Tiến độ nguyên liệu đầu vào/.test(xTD.html));
ok('hàm veTienDo() bên Nhân viên cũng đã gỡ bỏ hoàn toàn', (await E(()=>typeof veTienDo))==='undefined');
await Ea(v=>{nlTong=0;nlNgayKhai='';tab='me';ve()},0);

console.log('\n── Y. BÁO CÁO TIẾN ĐỘ THEO LÔ (25/08/2026-J) ──');
/* Khách chốt 25/08/2026-J: gắn báo cáo với ĐÚNG LÔ đã ghi trong ngày (chọn từ nk[]) — kế
   hoạch lấy thẳng từ r.sl lúc pha mẻ, nhập kg thực tế + lý do nếu chưa đạt. Test riêng biệt:
   gửi báo cáo mà KHÔNG ghi mẻ nào mới, xuất file vẫn phải cho phép (trước đây xuatMe() chặn
   khi không có mẻ mới — phải nới ra cho cả báo cáo). */
await E(()=>{tab='bc';ve()}); await p.waitForTimeout(300);
ok('có tab Báo cáo, hiện form chọn lô để gửi báo cáo', await E(()=>!!document.getElementById('bcGuiBtn')&&!!document.getElementById('bcLotIn')));
const yLotId=await E(()=>nk[0].id);
ok('dropdown chọn lô liệt kê đúng lô đã ghi hôm nay', await Ea(id=>!!document.querySelector(`#bcLotIn option[value="${id}"]`),yLotId));
await p.click('#bcGuiBtn'); await p.waitForTimeout(200);
ok('chưa chọn lô thì báo lỗi, không lưu', (await E(()=>bcNgay.length))===0);
await p.selectOption('#bcLotIn', yLotId);
await p.fill('#bcKgIn','45');
await p.fill('#bcLyDoIn','Hư máy trộn giữa buổi');
await p.click('#bcGuiBtn'); await p.waitForTimeout(300);
ok('gửi báo cáo thành công', (await E(()=>bcNgay.length))===1);
const yBc=await E(()=>bcNgay[0]);
ok('lưu đúng nội dung báo cáo, gắn đúng lô + kế hoạch lấy từ nk',
  yBc.kgThucTe===45&&yBc.lyDo==='Hư máy trộn giữa buổi'&&yBc.sp==='Cát Test'&&yBc.nv==='Toàn'&&
  yBc.lot===LOT_UI&&yBc.kgKeHoach===100, JSON.stringify(yBc));   // LOT_UI = lô theo tháng chạy test (chú thích đầu file)
const yHtml=await E(()=>{ve();return $('view').innerHTML});
ok('26/08/2026 PATCH V1 mục G2: báo cáo vừa gửi hiện ngay trong danh sách "hôm nay" (kèm chênh lệch trung tính, không còn "Thiếu/Dư")',
  /Hư máy trộn giữa buổi/.test(yHtml)&&/45/.test(yHtml)&&/Chênh lệch/.test(yHtml)&&/-55 kg/.test(yHtml)&&/-55,00%/.test(yHtml)&&!/Thiếu/.test(yHtml)&&!/Dư /.test(yHtml));
// Xoá hết mẻ chưa gửi để dựng đúng kịch bản "chỉ có báo cáo mới, không có mẻ mới" —
// trước đây xuatMe() chặn hẳn khi mảng mẻ chưa gửi rỗng, dù có báo cáo mới cũng không xuất được.
await E(()=>{nk.forEach(r=>{if(!r.daGui)r.daGui=1})});
ok('dựng xong kịch bản: không còn mẻ chưa gửi', (await E(()=>nk.filter(r=>!r.daGui).length))===0);
await E(()=>{tab='dl';ve()}); await p.waitForTimeout(250);
const dl2=p.waitForEvent('download',{timeout:9000});
await p.click('[data-xuat]');
const f2=await dl2; await f2.saveAs('/tmp/nv/baocao_only.json');
ok('KHÔNG có mẻ mới nhưng CÓ báo cáo mới thì vẫn xuất được file (đã nới lỏng điều kiện xuatMe())', fs.existsSync('/tmp/nv/baocao_only.json'));
const yFile=JSON.parse(fs.readFileSync('/tmp/nv/baocao_only.json','utf8'));

console.log('\n── Y2. BÁO CÁO KHI MẺ CHƯA GHI ĐƯỢC LÔ NÀO (26/08/2026-M — bug thật khách gặp) ──');
/* Đúng kịch bản gốc của tính năng: "dự định làm 500kg nhưng trục trặc chỉ làm được 300kg" —
   ghi mẻ chỉ tạo bản ghi khi ĐÃ XONG + xác nhận công thức, nên mẻ dở dang/hỏng giữa chừng
   KHÔNG BAO GIỜ có lô để chọn. Bản J/K bắt phải chọn lô mới gửi được báo cáo → đúng lúc cần
   nhất thì không gửi được gì cả. Test: gửi báo cáo cho 1 mặt hàng KHÔNG chọn lô, tự nhập kế
   hoạch tay — vẫn phải gửi được. */
await E(()=>{tab='bc';ve()}); await p.waitForTimeout(300);
ok('form vẫn LUÔN có ô chọn mặt hàng trực tiếp (không bắt buộc phải có lô mới báo cáo được)', await E(()=>!!document.getElementById('bcSpIn')&&!!document.getElementById('bcKeHoachIn')));
await p.click('#bcGuiBtn'); await p.waitForTimeout(200);
const y2TruocSoLuong=await E(()=>bcNgay.length);
await p.selectOption('#bcSpIn','1');
await p.click('#bcGuiBtn'); await p.waitForTimeout(200);
ok('chọn mặt hàng nhưng CHƯA nhập kế hoạch thì báo lỗi, không lưu', (await E(()=>bcNgay.length))===y2TruocSoLuong);
await p.fill('#bcKeHoachIn','500');
await p.fill('#bcKgIn','300');
await p.fill('#bcLyDoIn','Máy hỏng giữa buổi, không kịp làm hết 500kg dự kiến');
await p.click('#bcGuiBtn'); await p.waitForTimeout(300);
ok('gửi được báo cáo dù mẻ CHƯA ghi lô nào — đúng bug khách gặp thực tế', (await E(()=>bcNgay.length))===y2TruocSoLuong+1);
const y2Bc=await E(()=>bcNgay[bcNgay.length-1]);
ok('lưu đúng nội dung: không có lot/quyCach, kế hoạch/thực tế lấy đúng số tự nhập',
  y2Bc.lot===''&&y2Bc.quyCach===''&&y2Bc.kgKeHoach===500&&y2Bc.kgThucTe===300&&y2Bc.sp===(await E(()=>sp[1].ten)), JSON.stringify(y2Bc));
const y2Html=await E(()=>{ve();return $('view').innerHTML});
ok('hiện đúng trong danh sách "hôm nay" dù không có số lô (không báo lỗi/không trắng trang)',
  /Máy hỏng giữa buổi/.test(y2Html)&&/Chênh lệch/.test(y2Html)&&/-200 kg/.test(y2Html)&&/-40,00%/.test(y2Html));
ok('file xuất mang đúng báo cáo, mảng mẻ rỗng', yFile.bcNgay.length===1&&yFile.nk.length===0, `nk=${yFile.nk.length} bcNgay=${yFile.bcNgay.length}`);

console.log('\n── Z. PATCH KIẾN TRÚC V1 — TEST CASE BẮT BUỘC (mục M của bản đặc tả) ──');
/* Test 1 — công thức hương: mẻ chuẩn 100kg, hương chuẩn 50g, kế hoạch 1.500kg → cần 750g.
   Dùng thẳng lieu() — công thức số học giữ nguyên, chỉ semantic đổi mg→g. */
const zLieu=await E(()=>lieu({kg:100,ml:50},1500));
ok('Test 1 — hương cần = 50 × (1500/100) = 750 g (không phải 750 mg)', zLieu===750, zLieu);

/* Test 3/4 — variance: dùng thẳng helper variance() vừa thêm cho veBaoCao(). */
const z3=await E(()=>variance(500,503.5));
ok('Test 3 — variance dôi: 500→503,5kg = +3,5kg', z3.v===3.5, JSON.stringify(z3));
ok('Test 3 — variance dôi: +0,70%', z3.pct===0.7, JSON.stringify(z3));
const z3Str=await E(()=>variPctStr(0.7));
ok('Test 3 — chuỗi hiển thị đúng "+0,70%"', z3Str==='+0,70%', z3Str);
const z4=await E(()=>variance(500,437));
ok('Test 4 — variance hụt: 500→437kg = -63kg', z4.v===-63, JSON.stringify(z4));
ok('Test 4 — variance hụt: -12,60%', z4.pct===-12.6, JSON.stringify(z4));
const z4Str=await E(()=>variPctStr(-12.6));
ok('Test 4 — chuỗi hiển thị đúng "-12,60%"', z4Str==='-12,60%', z4Str);
ok('Test 4 — vượt ngưỡng cảnh báo NGUONG_VARIANCE_PCT=2% (12,6% > 2%)', await E(()=>Math.abs(-12.6)>NGUONG_VARIANCE_PCT));

/* Test 7 — xác nhận công thức: sửa nội dung sau khi đã xác nhận thì phải HỦY trạng thái xác
   nhận, bắt xác nhận lại trước khi ghi mẻ được (gate trong kiemRoiGhi(), giữ nguyên logic cũ). */
await E(()=>{tab='me';moSP=0;toi='Toàn';const p=sp[0];p.sl='100';p.huongMe='Hương Chanh';
  p.pb=[{qc:'5 kg',kg:'100'}];ve()}); await p.waitForTimeout(200);
await E(()=>{window.print=()=>{}});
await p.click('[data-inphieu="1"]'); await p.waitForTimeout(200);
await p.click('[data-xnct="1"]'); await p.waitForTimeout(200);
const z7Truoc=await E(()=>sp[0].xacNhanCT);
ok('Test 7 — đã xác nhận công thức thì xacNhanCT=true', z7Truoc===true);
await E(()=>{sp[0].sl='250';ve()}); // sửa kg SAU khi đã xác nhận
await p.click('[data-inphieu="1"]'); await p.waitForTimeout(200); // in lại phiếu với nội dung đã đổi
const z7Sau=await E(()=>sp[0].xacNhanCT);
ok('Test 7 — sửa nội dung (kg) SAU khi xác nhận rồi in lại thì hệ thống tự HỦY xác nhận, bắt xác nhận lại',
  z7Sau===false, z7Sau);
const z7Nut=await E(()=>document.querySelector('[data-kiem="1"]')?.disabled);
ok('Test 7 — nút "Xác nhận" bị khoá lại cho tới khi xác nhận lại', z7Nut===true);
await E(()=>{tab='me';moSP=-1;sp[0].sl='';sp[0].pb=[];sp[0].huongMe='';sp[0].daInPhieu=false;sp[0].xacNhanCT=false;ve()}); // dọn dữ liệu test

console.log('\n── AA. PATCH V1.1 — P0.1 (H2: recordId) + P0.2 (UNSCENTED) ──');
/* P0.2 — UNSCENTED: chọn "Không mùi" cho mặt hàng test, kiểm tra 0g/0đ xuyên suốt phiếu,
   xác nhận, và bản ghi ghi mẻ thật (không chỉ preview). */
await E(()=>{
  if(!kho.includes('Không mùi'))kho.push('Không mùi');
  maHuong['Không mùi']=maHuong['Không mùi']||'00'; // đúng mã hệ thống thật (xem MA_HUONG_GOI_Y bên Admin)
  sp[0].huongs=[...(sp[0].huongs||[]),'Không mùi'];
  tab='me';moSP=0;toi='Toàn';sp[0].sl='100';sp[0].huongMe='Không mùi';sp[0].pb=[{qc:'5 kg',kg:'100'}];
  ve();
});
await p.waitForTimeout(200);
const aaDoseHtml=await E(()=>document.querySelector('.big .s')?.textContent);
ok('UNSCENTED — khối "Hương liệu cần đổ" hiện rõ "Không mùi · không dùng hương liệu"', aaDoseHtml==='Không mùi · không dùng hương liệu', aaDoseHtml);
const aaDoseVal=await E(()=>document.querySelector('.big .v')?.textContent);
ok('UNSCENTED — số hương hiện "0" (không phải theo định lượng hương thật của mặt hàng)', aaDoseVal==='0', aaDoseVal);
// gõ lại kg để test capNhat() (đường patch DOM riêng, khác đường vẽ lại ve()) cũng đúng 0g
await p.fill('[data-f="sl"]','250'); await p.waitForTimeout(150);
const aaDoseHtml2=await E(()=>document.querySelector('.big .s')?.textContent);
ok('UNSCENTED — gõ lại kg (qua capNhat(), không phải vẽ lại) vẫn giữ đúng "0g/không dùng hương liệu"', aaDoseHtml2==='Không mùi · không dùng hương liệu', aaDoseHtml2);
await E(()=>{sp[0].sl='100';ve()}); // trả lại 100kg cho các bước sau
const aaPhieu=await E(()=>phieuHTML(sp[0]));
ok('UNSCENTED — phiếu công thức in đúng "0 g" cho hương liệu cần đổ', /Hương liệu cần đổ[\s\S]*?0 g/.test(aaPhieu), aaPhieu.match(/Hương liệu cần đổ[^<]*<\/td><td[^>]*>[^<]*/)?.[0]);
await E(()=>{window.print=()=>{}});
await p.click('[data-inphieu="1"]'); await p.waitForTimeout(200);
await p.click('[data-xnct="1"]'); await p.waitForTimeout(200);
await p.click('[data-kiem="1"]'); await p.waitForTimeout(400); // 27/08/2026-lần4: ghi thẳng, không còn qua 2 hộp thoại
const aaRec=await E(()=>nk.slice().reverse().find(r=>r.sp==='Cát Test'&&r.huong==='Không mùi'));
ok('UNSCENTED — bản ghi ghi mẻ thật: mlDung=0, giaHuongTheoGLucSX=0, chiPhiHuongLucSX=0',
  aaRec&&aaRec.mlDung===0&&aaRec.giaHuongTheoGLucSX===0&&aaRec.chiPhiHuongLucSX===0, JSON.stringify(aaRec));
ok('UNSCENTED — vẫn sinh LOT bình thường (mã hương 00)', aaRec&&aaRec.maHuong==='00'&&!!aaRec.lot, aaRec&&aaRec.lot);

/* P0.1 — H2: khi chọn báo cáo gắn với 1 lô đã ghi hôm nay, bcNgay phải kèm recordId=nk.id —
   đây mới là khóa Admin dùng để tra đúng bản ghi, không còn dựa vào lot nữa. */
await E(()=>{tab='bc';ve()}); await p.waitForTimeout(200);
const aaRecordIdCheck=await E(()=>{
  const dsLo=nk.filter(r=>!r.huy&&r.ngaysx===isoNay());
  return dsLo.length>0;
});
if(aaRecordIdCheck){
  await p.selectOption('#bcLotIn', {index:1}).catch(()=>{});
  await p.fill('#bcKgIn','90');
  await p.click('#bcGuiBtn'); await p.waitForTimeout(300);
  const aaBc=await E(()=>bcNgay[bcNgay.length-1]);
  const aaExpectId=await E(()=>{const opt=document.querySelector('#bcLotIn option[value]:not([value=""])');return opt&&opt.value});
  ok('H2 — gửi báo cáo theo lô đã ghi thì tự kèm recordId=nk.id (không chỉ lot)', !!aaBc.recordId, JSON.stringify(aaBc));
}else ok('H2 — (bỏ qua, không có lô nào ghi hôm nay để test recordId)', true);

console.log('\n── AB. PATCH V1.1 — P1-A (recipe version/snapshot + đúng giờ xác nhận) ──');
ok('P1-A — bản ghi ghi mẻ đã có ở AA mang theo recipeVersion và recipeSnapshot đầy đủ',
  aaRec&&aaRec.recipeVersion===1&&aaRec.recipeSnapshot&&aaRec.recipeSnapshot.productName==='Cát Test'
  &&aaRec.recipeSnapshot.selectedFragrance==='Không mùi'&&aaRec.recipeSnapshot.selectedDoseG===0,
  JSON.stringify(aaRec&&aaRec.recipeSnapshot));
ok('P1-A (acceptance #5) — xacNhanCTLuc là giờ lúc BẤM XÁC NHẬN, không phải giờ ghi mẻ (2 mốc khác nhau)',
  aaRec&&aaRec.xacNhanCTLuc&&aaRec.xacNhanCTLuc!==aaRec.ts, JSON.stringify({xacNhanCTLuc:aaRec&&aaRec.xacNhanCTLuc,ts:aaRec&&aaRec.ts}));

// Xác nhận rồi ĐỢI một chút trước khi ghi mẻ — kiểm chắc timestamp xác nhận không bị ghi đè bởi lúc ghi.
await E(()=>{tab='me';moSP=0;toi='Toàn';sp[0].sl='120';sp[0].huongMe='Hương Chanh';sp[0].pb=[{qc:'5 kg',kg:'120'}];
  sp[0].daInPhieu=false;sp[0].xacNhanCT=false;sp[0].xacNhanCTBoi='';sp[0].xacNhanCTSnap='';sp[0].xacNhanCTLuc='';ve()});
await E(()=>{window.print=()=>{}});
await p.click('[data-inphieu="1"]'); await p.waitForTimeout(150);
await p.click('[data-xnct="1"]'); await p.waitForTimeout(150);
const abXnLuc=await E(()=>sp[0].xacNhanCTLuc);
await p.waitForTimeout(600); // đợi rõ ràng để 2 mốc thời gian không thể trùng nhau tình cờ
await p.click('[data-kiem="1"]'); await p.waitForTimeout(400); // 27/08/2026-lần4: ghi thẳng, không còn qua 2 hộp thoại
const abRec=await E(()=>nk.slice().reverse().find(r=>r.sp==='Cát Test'&&r.huong==='Hương Chanh'&&r.kgVao===120));
ok('P1-A — record dùng ĐÚNG timestamp đã lưu lúc xác nhận (không tạo mới lúc ghi mẻ dù cách nhau >0,5s)',
  abRec&&abRec.xacNhanCTLuc===abXnLuc, JSON.stringify({luuLai:abXnLuc,trenRecord:abRec&&abRec.xacNhanCTLuc}));
ok('P1-A — phiếu công thức in ra có dòng "Phiên bản công thức"',
  /Phiên bản công thức/.test(await E(()=>phieuHTML(sp[0]))));
await E(()=>{tab='me';moSP=-1;sp[0].sl='';sp[0].pb=[];sp[0].huongMe='';sp[0].daInPhieu=false;sp[0].xacNhanCT=false;
  sp[0].xacNhanCTBoi='';sp[0].xacNhanCTSnap='';sp[0].xacNhanCTLuc='';ve()}); // dọn dữ liệu test

console.log('\n── AC. PATCH V1.1 — P1-B (batchId + trạng thái tối giản) ──');
ok('P1-B — bản ghi ghi mẻ ở AB mang batchId (đúng bằng phần trước dấu "-" của id)',
  abRec&&abRec.batchId&&abRec.id.startsWith(abRec.batchId+'-'), JSON.stringify({id:abRec&&abRec.id,batchId:abRec&&abRec.batchId}));
ok('P1-B — trước khi có báo cáo thực tế, trạng thái là RECORDED',
  (await Ea(id=>trangThaiSXCua(nk.find(r=>r.id===id)),abRec.id))==='RECORDED');
await Ea(id=>{bcNgay.push({id:'ACBC-1',ngay:isoNay(),recordId:id,lot:nk.find(r=>r.id===id).lot,
  sp:'Cát Test',quyCach:'5 kg',kgKeHoach:120,kgThucTe:118,lyDo:'',nv:'Toàn',ts:new Date().toISOString()});ve()},abRec.id);
ok('P1-B — sau khi gửi báo cáo thực tế gắn recordId → trạng thái COMPLETED',
  (await Ea(id=>trangThaiSXCua(nk.find(r=>r.id===id)),abRec.id))==='COMPLETED');
await Ea(id=>{tab='lo';traLot=nk.find(r=>r.id===id).lot;ve()},abRec.id); await p.waitForTimeout(150);
const acHtml=await E(()=>document.querySelector('#view').innerHTML);
ok('P1-B — thẻ tra lô hiện dòng "Trạng thái" với nhãn "Đã chốt thực tế"', /Đã chốt thực tế/.test(acHtml));
await Ea(id=>{bcNgay=bcNgay.filter(r=>r.id!=='ACBC-1');tab='lo';traLot='';ve()},abRec.id); // dọn dữ liệu test

console.log('\n── AD. PATCH V1.1 — P1-C (audit trail append-only) ──');
const adEvents=await Ea(id=>auditEvents.filter(a=>a.entityType==='batch'&&a.entityId===id),abRec.batchId);
ok('P1-C — có event RECORD_BATCH ghi lại đúng lúc ghi mẻ (đợt AB)', adEvents.some(a=>a.action==='RECORD_BATCH'), JSON.stringify(adEvents.map(a=>a.action)));
const adRecipeEvents=await E(()=>auditEvents.filter(a=>a.entityType==='recipe'&&a.action==='CONFIRM_RECIPE').length);
ok('P1-C — có ít nhất 1 event CONFIRM_RECIPE (đợt xác nhận công thức đã làm ở AB)', adRecipeEvents>0, adRecipeEvents);
const adPrintEvents=await E(()=>auditEvents.filter(a=>a.entityType==='recipe'&&a.action==='PRINT_RECIPE').length);
ok('P1-C — có ít nhất 1 event PRINT_RECIPE', adPrintEvents>0, adPrintEvents);
const adCountBefore=await E(()=>auditEvents.length);
await Ea(id=>{tab='lo';traLot=nk.find(r=>r.id===id).lot;ve()},abRec.id); await p.waitForTimeout(150);
await Ea(id=>document.querySelector(`[data-huylo="${id}"]`)?.click(),abRec.id); await p.waitForTimeout(150);
await p.click('#dlgO').catch(()=>{}); await p.waitForTimeout(200); // hộp thoại xác nhận huỷ
const adAfterCancel=await Ea(id=>({co:!!nk.find(r=>r.id===id), ev:auditEvents.some(a=>a.entityType==='batch'&&a.entityId===id&&a.action==='CANCEL')}),abRec.id);
ok('P1-C — huỷ lô ghi audit CANCEL và record KHÔNG bị xoá khỏi nk[]', adAfterCancel.co&&adAfterCancel.ev, JSON.stringify(adAfterCancel));
await Ea(id=>{const r=nk.find(x=>x.id===id); if(r){r.huy=false;r.huyLuc=''}; ve()},abRec.id); // dọn dữ liệu test — bỏ huỷ lại
ok('P1-C — auditEvents chỉ được APPEND, không có event nào bị mất so với trước (đếm tăng, không giảm)',
  (await E(()=>auditEvents.length))>=adCountBefore);

console.log('\n── AE. PHẢN HỒI 27/08/2026 (lần 3) — phiếu công thức, "Đầu ra", ngày SX tự sửa, đồng bộ báo cáo ──');
/* AE1: veLo() đổi nhãn "Số bao/túi" (hoặc "Số bao") → "Đầu ra" */
const aeLoHtml=await Ea(id=>{tab='lo';traLot=nk.find(r=>r.id===id).lot;ve();return $('view').innerHTML},abRec.id);
ok('27/08/2026 (phản hồi lần 3): tab Tra lô đổi nhãn "Số bao" → "Đầu ra"', /<span>Đầu ra<\/span>/.test(aeLoHtml), aeLoHtml.match(/<span>[^<]*<\/span><b[^>]*>[\d.]+ (kg|bao|túi)/)?.[0]);

/* AE2: ngaysxTuSua() — mẻ CHƯA in phiếu, ngày SX cũ hơn hôm nay thì tự sửa lại đúng ngày thực,
   nhưng mẻ ĐÃ in phiếu thì giữ nguyên ngày đã in (an toàn dữ liệu, khớp phiếu đã phát cho NV) */
const aeNgayTruoc='2020-01-01';
await Ea(v=>{const p=sp[0]; p.daInPhieu=false; p.ngaysx=v; moSP=-1; tab='me'; ve()},aeNgayTruoc);
await p.click(`[data-sp="0"]`); await p.waitForTimeout(200);
ok('27/08/2026 (phản hồi lần 3): mẻ CHƯA in phiếu, ngày SX cũ → mở lại thì ngaysxTuSua() tự sửa về đúng hôm nay',
  (await E(()=>sp[0].ngaysx))===(await E(()=>isoNay())), await E(()=>sp[0].ngaysx));
await Ea(v=>{const p=sp[0]; p.ngaysx=v; p.daInPhieu=true; tab='me'; moSP=-1; ve()},aeNgayTruoc);
await p.click(`[data-sp="0"]`); await p.waitForTimeout(200);
ok('mẻ ĐÃ in phiếu thì KHÔNG tự sửa ngày (giữ đúng ngày đã in cho NV, an toàn)', (await E(()=>sp[0].ngaysx))===aeNgayTruoc);
await Ea(()=>{sp[0].daInPhieu=false;sp[0].ngaysx=isoNay();ve()}); // dọn lại trạng thái gốc cho các test sau
/* AE3 — 30/09/2026: NV tự chọn ngày mai → gõ số kg / đồng bộ vẽ lại KHÔNG được nhảy về hôm nay; sang ngày khác mới tự sửa */
const ae3=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), p=sp[0], kq={};
  p.daInPhieu=false; p.ngaysxChon=''; moSP=0; tab='me'; ve(); await cho(20);
  const d=new Date(); d.setDate(d.getDate()+1); const mai=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const o=document.querySelector('[data-f="ngaysx"]'); o.value=mai; o.dispatchEvent(new Event('input',{bubbles:true})); await cho(20);
  ve(); await cho(20); ve(); await cho(20);
  kq.giu=p.ngaysx===mai && document.querySelector('[data-f="ngaysx"]').value===mai;
  p.ngaysxChon='2000-01-01'; ve(); await cho(20); kq.hetHan=p.ngaysx===isoNay();
  p.ngaysxChon=''; moSP=-1; ve(); return kq;
});
ok('AE3: NV chọn ngày mai → vẽ lại vẫn giữ ngày mai (không nhảy về hôm nay)', ae3.giu, JSON.stringify(ae3));
ok('AE3: sang ngày khác (ngày chọn đã cũ) thì vẫn tự sửa về hôm nay như trước', ae3.hetHan);

/* AE3: bcSpOptions() — mục chọn mặt hàng ở tab Báo cáo (khi mẻ hôm nay chưa ghi được) giờ liệt
   kê kèm hương/mẻ chuẩn/lần gần nhất gần giống cách "tra số lô" (khách: "làm giống mục tra số
   lot, cái đó dễ hơn"), thay vì chỉ trơ tên mặt hàng như trước. */
const aeBcHtml=await E(()=>{tab='bc';ve();return document.getElementById('bcSpIn').innerHTML});
ok('27/08/2026 (phản hồi lần 3): mục chọn mặt hàng ở Báo cáo kèm theo Mẻ chuẩn (kg), giống độ chi tiết của tra số lô', /Mẻ chuẩn \d/.test(aeBcHtml), aeBcHtml.slice(0,200));

/* AE4: dbDayBaoCao() tồn tại và tự đẩy ngay khi bấm "Xác nhận số thực tế" (không cần thao tác
   tay như trước — khách phản hồi không rõ "tự đẩy dữ liệu lên" nghĩa là gì). Mô phỏng dbGoi(),
   không gọi mạng thật. */
ok('hàm dbDayBaoCao() tồn tại (nhân viên không cần tự đẩy file tay nữa)', (await E(()=>typeof dbDayBaoCao))==='function');
const aeAuto=await E(async()=>{
  const dbGoiThat=window.dbGoi; const urlThatCuaTest=DONGBO_URL; DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec'; let goiVoiAction=null;
  window.dbGoi=async(url,opt)=>{ if(opt&&opt.body){try{goiVoiAction=JSON.parse(opt.body).a}catch(e){}} return {ok:1}; };
  const truoc=bcNgay.length;
  bcNgay.push({id:'AETEST-1',ngay:isoNay(),lot:'',sp:'Cát Test',quyCach:'',kgKeHoach:100,kgThucTe:90,lyDo:'',nv:'Toàn',ts:new Date().toISOString()});
  await dbDayBaoCao([bcNgay[bcNgay.length-1]]);
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  const kq={them:bcNgay.length-truoc, action:goiVoiAction, daGui:bcNgay[bcNgay.length-1].daGui};
  bcNgay.pop();
  return kq;
});
ok('dbDayBaoCao() gọi đúng action "themBaoCao" lên server', aeAuto.action==='themBaoCao', JSON.stringify(aeAuto));
ok('dbDayBaoCao() đánh dấu daGui=1 sau khi đẩy thành công', aeAuto.daGui===1, JSON.stringify(aeAuto));

console.log('\n── AF. "ADMIN TOÀN QUYỀN" — MÁY NHÂN VIÊN TỰ NHẬN LỆNH XOÁ MÔ PHỎNG (27/08/2026-R3) ──');
/* Khách phản hồi: không muốn có nút xoá riêng bên máy nhân viên — Admin phải toàn quyền. Đổi
   sang: máy nhân viên tự nhận lệnh xoá qua đúng kênh đồng bộ cấu hình định kỳ (dbKeoCauHinh, mỗi
   20 giây/lần) — server trả kèm "xoaMocTs" (mốc lần Admin xoá gần nhất), máy so với mốc ĐÃ ÁP
   (xoaMocApDung) của chính máy đó, khác thì tự xoá nk/bcNgay, KHÔNG đụng sp/kho/cấu hình đang
   nhập dở (giữ invariant H1). Mô phỏng dbGoi() trả về xoaMocTs mới, không gọi mạng thật. */
const afSetup=await E(()=>{
  nk.push({id:'AFTEST-NK',ngaysx:isoNay(),lot:'9999999999',sp:'Cát Test',quyCach:'5 kg',sl:10,huong:'Hương Chanh',mlDung:5,nv:'Test',ts:new Date().toISOString(),daGui:1});
  bcNgay.push({id:'AFTEST-BC',ngay:isoNay(),lot:'',sp:'Cát Test',quyCach:'',kgKeHoach:10,kgThucTe:9,lyDo:'',nv:'Test',ts:new Date().toISOString(),daGui:1});
  const spTruoc=sp.map(x=>x.ten);
  return {nk:nk.length,bc:bcNgay.length,spTruoc};
});
ok('dựng sẵn có mẻ/báo cáo trên máy để test tự xoá', afSetup.nk>0&&afSetup.bc>0, JSON.stringify(afSetup));
const afKq=await E(async()=>{
  const dbGoiThat=window.dbGoi; const urlThatCuaTest=DONGBO_URL; DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  window.dbGoi=async()=>({ok:1, cauhinh:{sp:[],kho:[]}, xoaMocTs:'2026-08-27T10:00:00.000Z'});
  await dbKeoCauHinh();
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  return {nk:nk.length, bc:bcNgay.length, sp:sp.length, xoaMocApDung, toast:document.getElementById('toast').textContent};
});
ok('27/08/2026-R3: nhận mốc xoaMocTs mới khác mốc đã áp → tự xoá sạch mẻ đã ghi trên máy', afKq.nk===0, afKq.nk);
ok('27/08/2026-R3: tự xoá sạch báo cáo chốt thực tế trên máy', afKq.bc===0, afKq.bc);
ok('27/08/2026-R3: KHÔNG đụng cấu hình mặt hàng (sp vẫn còn, không bị xoá theo)', afKq.sp>0, afKq.sp);
ok('27/08/2026-R3: lưu lại đúng mốc đã áp (xoaMocApDung)', afKq.xoaMocApDung==='2026-08-27T10:00:00.000Z', afKq.xoaMocApDung);
ok('27/08/2026-R3: có báo cho nhân viên biết máy vừa tự xoá theo lệnh quản lý', /Quản lý vừa xoá dữ liệu mô phỏng/.test(afKq.toast), afKq.toast);
// Đồng bộ lại lần nữa với ĐÚNG mốc cũ (chưa đổi) — không được xoá thêm lần nữa / không báo lại
const afKq2=await E(async()=>{
  nk.push({id:'AFTEST-NK2',ngaysx:isoNay(),lot:'8888888888',sp:'Cát Test',quyCach:'5 kg',sl:10,huong:'Hương Chanh',mlDung:5,nv:'Test',ts:new Date().toISOString(),daGui:1});
  const dbGoiThat=window.dbGoi; const urlThatCuaTest=DONGBO_URL; DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  window.dbGoi=async()=>({ok:1, cauhinh:{sp:[],kho:[]}, xoaMocTs:'2026-08-27T10:00:00.000Z'});
  await dbKeoCauHinh();
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  return {nk:nk.length};
});
ok('27/08/2026-R3: mốc KHÔNG đổi thì lần đồng bộ sau không tự xoá lại mẻ vừa ghi mới', afKq2.nk===1, afKq2.nk);
// dọn lại dữ liệu test
await E(()=>{nk=nk.filter(r=>!r.id.startsWith('AFTEST-'));bcNgay=bcNgay.filter(r=>!r.id.startsWith('AFTEST-'));xoaMocApDung='';luu()});

console.log('\n── AG. KHÔNG NHẢY NHẦM MẶT HÀNG KHI ADMIN ĐỔI DANH MỤC (10/09/2026) ──');
/* Tái hiện đúng lỗi: NV đang mở 1 mặt hàng (moSP là SỐ THỨ TỰ), Admin xoá 1 mặt hàng đứng TRƯỚC
   nó → lần đồng bộ cấu hình kế tiếp trả mảng mới lệch vị trí. Trước khi sửa, màn hình lặng lẽ
   chuyển sang mặt hàng khác và NV ghi nhầm. Đồng thời kiểm dữ liệu đang gõ dở vẫn còn (H1). */
const agKq=await E(async()=>{
  const goc=JSON.parse(JSON.stringify(sp));
  const moTruoc=Math.min(2,sp.length-1);            // mở mặt hàng ở vị trí thứ 3
  moSP=moTruoc;
  const tenDangMo=sp[moSP].ten;
  sp[moSP].sl='321';                                // đang gõ dở kg — phải còn nguyên sau đồng bộ
  const cauHinhMoi=goc.filter((x,i)=>i!==0)        // Admin xoá mặt hàng đứng ĐẦU (trước mặt hàng đang mở)
    .map(x=>({...x,sl:'',pb:[],huongMe:'',ngaysx:''}));
  const dbGoiThat=window.dbGoi; const urlThatCuaTest=DONGBO_URL; DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  window.dbGoi=async()=>({ok:1, cauhinh:{sp:cauHinhMoi,kho}});
  await dbKeoCauHinh();
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  const r={tenDangMo, moTruoc, moSau:moSP, tenSau:sp[moSP]?sp[moSP].ten:'(không có)', slSau:sp[moSP]?sp[moSP].sl:'(không có)'};
  // kịch bản 2: chính mặt hàng đang mở bị Admin xoá → phải quay về danh sách + báo rõ
  const cauHinh2=sp.filter(x=>x.ten!==tenDangMo).map(x=>({...x,sl:'',pb:[],huongMe:'',ngaysx:''}));
  window.dbGoi=async()=>({ok:1, cauhinh:{sp:cauHinh2,kho}});
  DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec';
  await dbKeoCauHinh();
  window.dbGoi=dbGoiThat; DONGBO_URL=urlThatCuaTest;
  r.moSauXoa=moSP; r.toast=document.getElementById('toast').textContent;
  // trả danh mục về nguyên trạng cho các phần test khác
  sp=goc; moSP=-1; luu();
  return r;
});
ok('AG: Admin xoá mặt hàng đứng trước → NV vẫn đang mở ĐÚNG mặt hàng cũ (theo tên, không theo số thứ tự)',
  agKq.tenSau===agKq.tenDangMo, `trước "${agKq.tenDangMo}" (vị trí ${agKq.moTruoc}) → sau "${agKq.tenSau}" (vị trí ${agKq.moSau})`);
ok('AG: vị trí đã được dời theo đúng mặt hàng (lùi 1 vì mặt hàng đầu bị xoá)', agKq.moSau===agKq.moTruoc-1, `${agKq.moTruoc} → ${agKq.moSau}`);
ok('AG: số kg đang gõ dở vẫn còn nguyên (không vi phạm H1)', agKq.slSau==='321', agKq.slSau);
ok('AG: chính mặt hàng đang mở bị xoá → quay về danh sách (moSP=-1), không trỏ sang hàng khác', agKq.moSauXoa===-1, agKq.moSauXoa);
ok('AG: có báo rõ cho NV biết mặt hàng vừa bị xoá/đổi tên', /vừa xoá hoặc đổi tên mặt hàng/.test(agKq.toast), agKq.toast);

console.log('\n── R9. MÁY IN HỎNG: LƯU FILE IN + LÔ DO MÁY KHÁC GHI (10/09/2026) ──');
const r9=await E(()=>{const pp=sp[0];
  pp.hstem={tenVN:'X',thanhPhan:'X',congDung:'X',doAm:'< 10%',hdsd:'X',baoQuan:'X',xuatXu:'X',soTCCS:'01:2026/KH',hsdNam:'10'};
  nk.push({id:'R9-A1',sp:pp.ten,huong:(pp.huongs||[])[0]||'',quyCach:'5 kg',sl:100,soBao:20,ngaysx:'2026-09-10',ts:'2026-09-10T08:00:00',lot:'1101070926',nv:'Toàn',daGui:1});
  tab='lo';traLot='1101070926';ve(); return {coNutFile:!!document.querySelector('[data-intem="R9-A1"][data-quafile]'), nutInVanDauTien:document.querySelector('[data-intem]').dataset.quafile===undefined};});
ok('R9: thẻ lô có nút "Lưu file tem để in ở máy khác", nút In thường vẫn đứng trước', r9.coNutFile&&r9.nutInVanDauTien);
const [r9dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-intem="R9-A1"][data-quafile]')]);
const r9f=r9dl.suggestedFilename(); const r9html=fs.readFileSync(await r9dl.path(),'utf8');
ok('R9: lưu được file .html tên có số lô', /^PEROMA-tem-lo-1101070926-.*\.html$/.test(r9f), r9f);
ok('R9: file tự chứa đủ tem (đúng số ô 1 tờ) + nút In, không cần Peroma', (r9html.match(/class="tem"/g)||[]).length===await E(()=>temCot*temHang) && /window\.print\(\)/.test(r9html));
ok('R9: file KHÔNG chứa mật khẩu / địa chỉ Apps Script / dữ liệu khác', !/script\.google|macros\/s\/|"mk"|nguonHuong|auditEvents/.test(r9html));
ok('R9: lưu file = đã tạo bản in → đánh dấu đã in như bấm In', await E(()=>nk.find(r=>r.id==='R9-A1').daInTem===true));
const r9ht=await E(async()=>{const urlCu=DONGBO_URL, mkCu=LEGACY_SHARED_TOKEN, that=window.fetch, nkTruoc=JSON.stringify(nk);
  DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec'; LEGACY_SHARED_TOKEN='x';
  window.fetch=async(u,o)=>/a=nhatky/.test(String(u))?new Response(JSON.stringify({ok:1,nk:[
    {id:'R9-A1',sp:sp[0].ten,lot:'1101070926',ngaysx:'2026-09-10'},
    {id:'R9-B7',sp:sp[0].ten,huong:'Hương X',quyCach:'5 kg',sl:50,soBao:10,ngaysx:'2026-09-09',ts:'2026-09-09T09:00:00',lot:'1101070925',nv:'Loan'}]}),{headers:{'Content-Type':'application/json'}}):that(u,o);
  await taiLoHeThong(); traLot='1101070925'; ve();
  const kq={soHT:nkHT.length, boTrung:!nkHT.some(r=>r.id==='R9-A1'), trongChon:[...document.querySelectorAll('#oLot option')].some(o=>/máy khác/.test(o.textContent)),
    nhan:!!document.querySelector('.htnhan'), khongHuy:!document.querySelector('[data-huylo="R9-B7"]'), coIn:!!document.querySelector('[data-intem="R9-B7"]')};
  await inTem('R9-B7'); kq.inDuoc=/1101070925|11 01 07 0925/.test($('temIn').innerHTML);
  kq.khongGopNk=JSON.stringify(nk)===nkTruoc; await luu(); kq.khongLuu=!JSON.stringify(Object.entries(localStorage).filter(([k])=>k!=='peroma_nkHT')).includes('R9-B7'); // R42: chỉ nhớ riêng ở peroma_nkHT, không lẫn vào dữ liệu máy
  window.fetch=that; DONGBO_URL=urlCu; LEGACY_SHARED_TOKEN=mkCu; nkHT=[]; nkHTLuc=''; traLot=''; ve(); return kq;});
ok('R9: tải lô máy khác qua hệ thống — bỏ mẻ máy này đã có, chỉ thêm mẻ của máy khác', r9ht.soHT===1&&r9ht.boTrung, JSON.stringify(r9ht));
ok('R9: lô máy khác hiện trong ô chọn (ghi "máy khác") và có nhãn chỉ xem & in', r9ht.trongChon&&r9ht.nhan);
ok('R9: lô máy khác KHÔNG có nút Huỷ lô, vẫn in được tem', r9ht.khongHuy&&r9ht.coIn&&r9ht.inDuoc);
ok('R9: lô máy khác KHÔNG gộp vào dữ liệu máy này (chỉ nhớ riêng để xem/in), không thể gửi trùng lên Sheet', r9ht.khongGopNk&&r9ht.khongLuu);
/* R56 14/11/2026 (khách: "máy tôi 27.000 kg, máy nhân viên vẫn 2.000 — lệch sau khi đã điều chỉnh"): số Admin sửa tay phải áp cả cho lô do MÁY KHÁC ghi */
const r56=await E(async()=>{const urlCu=DONGBO_URL, mkCu=LEGACY_SHARED_TOKEN, that=window.fetch, cho=ms=>new Promise(z=>setTimeout(z,ms));
  DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec'; LEGACY_SHARED_TOKEN='x';
  const goc={id:'R56-B',sp:sp[0].ten,huong:'Hương X',quyCach:'1 kg',sl:2000,soBao:2000,mlDung:1000,ngaysx:'2026-09-10',ts:'2026-09-10T09:00:00',lot:'3202040926',nv:'Toàn'};
  const sua={suaLuc:'2026-11-13T08:00:00.000Z',suaLyDo:'Khớp giấy tờ',sl:27000,slGoc:2000,soBao:27000,soBaoGoc:2000,mlDung:13500,mlGoc:1000};
  window.fetch=async(u,o)=>/a=nhatky/.test(String(u))?new Response(JSON.stringify({ok:1,nk:[goc]}),{headers:{'Content-Type':'application/json'}})
    :/a=cauhinh/.test(String(u))?new Response(JSON.stringify({ok:1,cauhinh:{trangThaiMe:{'R56-B':sua}}}),{headers:{'Content-Type':'application/json'}}):that(u,o);
  const kq={}; await taiLoHeThong(1); kq.truoc=nkHT.find(r=>r.id==='R56-B').sl===2000;
  dbDangKeo=false; await dbKeoCauHinh(); await cho(30); const r=()=>nkHT.find(r=>r.id==='R56-B');
  kq.sau=r().sl===27000&&r().soBao===27000&&r().mlDung===13500;
  traLot='3202040926'; ve(); await cho(30); const the=document.body.textContent; kq.hien=/Quản lý đã sửa/.test(the)&&/2\.000 → 27\.000 kg/.test(the);
  await taiLoHeThong(1); kq.taiLai=r().sl===27000; // tải lại số gốc từ Sheet vẫn giữ số đã sửa
  await inTem('R56-B'); kq.tem=!/2\.000 kg|2000 kg/.test($('temIn').innerHTML);
  kq.khongGopNk=!nk.some(x=>x.id==='R56-B');
  window.fetch=that; DONGBO_URL=urlCu; LEGACY_SHARED_TOKEN=mkCu; nkHT=[]; nkHTLuc=''; traLot=''; ttMeCH=null; try{localStorage.removeItem('peroma_ttMe')}catch(e){} ve(); return kq;});
ok('R56: lô máy khác nhận số Admin sửa tay (2.000 → 27.000 kg) qua đồng bộ cấu hình', r56.truoc&&r56.sau, JSON.stringify(r56));
ok('R56: thẻ lô máy khác hiện "Quản lý đã sửa 2.000 → 27.000 kg"', r56.hien);
ok('R56: tự tải lại lô máy khác (2 phút/lần) vẫn giữ số đã sửa', r56.taiLai);
ok('R56: in tem lô máy khác theo số đã sửa, vẫn không gộp vào dữ liệu máy này', r56.tem&&r56.khongGopNk);
/* R58 16/11/2026: Admin đổi tên mặt hàng/hương → bảng __doiTen trong trangThaiMe; lô máy này + lô máy khác về tên mới */
const r58=await E(()=>{const g={nk:nk.slice(),ht:nkHT.slice(),tt:ttMeCH};
  const a={id:'R58-A',sp:'SP cũ R58',huong:'H cũ',quyCach:'1 kg',lot:'1',sl:1}, b={id:'R58-B',sp:'SP cũ R58',huong:'H khác',lot:'2',sl:1};
  nk=[...nk,a]; nkHT=[b]; ttMeCH={__doiTen:{sp:{'SP cũ R58':'SP mới R58'},h:{'H cũ':'H mới'}}}; apSuaMe(nk); apSuaMe(nkHT);
  const kq={a:a.sp==='SP mới R58'&&a.huong==='H mới', b:b.sp==='SP mới R58'&&b.huong==='H khác'};
  nk=g.nk; nkHT=g.ht; ttMeCH=g.tt; return kq});
ok('R58: lô cũ (máy này + máy khác) theo tên mới khi Admin đổi tên mặt hàng/hương', r58.a&&r58.b, JSON.stringify(r58));
/* R57 16/11/2026: tab Kho — tồn (kg) Admin gửi xuống, máy này tự trừ mẻ mới (cả máy khác); tra lô / hương / còn pha được; pha mẻ báo đủ-thiếu */
const r57=await E(async()=>{const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, p=sp[0];
  const g={ct:JSON.stringify(p.congThucNL||[]),kg:p.kg,ml:p.ml,hs:JSON.stringify(p.huongs||[]),hm:p.huongMe,sl:p.sl,nk:JSON.stringify(nk),ht:JSON.stringify(nkHT)};
  p.kg=1000; p.ml=500; p.congThucNL=[{ten:'Cát R57',kg:1000}]; const H=(p.huongs||[]).find(h=>!isUnscented(h))||'Hương R57'; if(!(p.huongs||[]).includes(H))p.huongs=[...(p.huongs||[]),H];
  tonKhoNV={luc:'2026-11-16T01:00:00.000Z',moiNhat:'2026-11-16T00:00:00.000Z',h:{[H]:2},nl:{'Cát R57':5000}};
  nkHT=[{id:'R57-K',sp:p.ten,huong:H,sl:1000,mlDung:500,ts:'2026-11-16T02:00:00.000Z',ngaysx:'2026-11-16',lot:'9999990926',nv:'Toàn',_heThong:true},
        {id:'R57-CU',sp:p.ten,huong:H,sl:1000,mlDung:500,ts:'2026-11-15T02:00:00.000Z',ngaysx:'2026-11-15',lot:'9999980926',nv:'Toàn',_heThong:true}];
  kq.tru=khoTon('h',H)===1.5&&khoTon('nl','Cát R57')===4000; // chỉ trừ mẻ sau mốc Admin đã tính
  tab='kho'; khoMan='ton'; ve(); await cho(20); const v=()=>$('view').textContent;
  kq.ton=/Cát R57/.test(v())&&/4\.000 kg/.test(v())&&/đã trừ thêm 1 mẻ/.test(v())&&!/đ\/kg|Nhà cung cấp|hoá đơn/i.test(v());
  document.querySelector('[data-khodi="lo|nl|Cát R57"]').click(); await cho(20); kq.loc=/Đang lọc mẻ có dùng/.test(v())&&!!document.getElementById('kh-lo-R57-K');
  khoMoLo='R57-K'; ve(); await cho(20); kq.moLo=document.getElementById('kh-lo-R57-K').open;
  document.querySelector('#kh-lo-R57-K [data-khodi^="ton|h|"]').click(); await cho(20); kq.veTon=khoMan==='ton'&&!!document.getElementById('kh-h-'+H);
  khoMan='cpd'; khoMoCpd=p.ten; ve(); await cho(20); kq.cpd=/tối đa/.test(v())&&/3\.000 kg/.test(v());
  khoMan='huong'; khoH=H; ve(); await cho(20); kq.huong=/99 99 99 0926/.test(v())&&/99 99 98 0926/.test(v())&&/đúng định mức/.test(v()); kq.huongTxt=v().slice(0,300);
  tab='me'; moSP=0; p.huongMe=H; p.sl=4000; ve(); await cho(20); const dt=$('duThieu').textContent; kq.pha=/thiếu 0,5 kg/.test(dt)&&/Vẫn ghi mẻ được/.test(dt);
  p.congThucNL=JSON.parse(g.ct); p.kg=g.kg; p.ml=g.ml; p.huongs=JSON.parse(g.hs); p.huongMe=g.hm; p.sl=g.sl; nk=JSON.parse(g.nk); nkHT=JSON.parse(g.ht);
  tonKhoNV=null; try{localStorage.removeItem('peroma_tonKhoNV')}catch(e){} khoMan='ton'; moSP=-1; tab='me'; ve(); return kq;});
ok('R57: tồn = số Admin gửi − mẻ ghi sau mốc (cả mẻ máy khác)', r57.tru, JSON.stringify(r57));
ok('R57: tab Kho chỉ hiện số kg, không giá/nhà cung cấp/hoá đơn', r57.ton);
ok('R57: "Các lô ›" lọc sẵn theo nguyên liệu; mở 1 mẻ; bấm tên hương → về đúng dòng tồn kho', r57.loc&&r57.moLo&&r57.veTon);
ok('R57: còn pha được tính theo thứ hết trước; hương dùng cho mặt hàng nào có đúng/lệch định mức', r57.cpd&&r57.huong);
ok('R57: pha mẻ báo thiếu theo sổ kho, vẫn cho ghi', r57.pha);


/* R13: nhân viên được sửa nội dung tem lần cuối CHỈ cho lần in đó — không có ô lưu, cấu hình quản lý không đổi */
const r13=await E(async()=>{ window.__tatTuDongKhoTem=true; const cho=ms=>new Promise(z=>setTimeout(z,ms));
  const pp=sp[0], goc=JSON.stringify(pp.hstem), inCu=window.print; window.print=()=>{};
  pp.hstem={tenVN:'X',thanhPhan:'X',congDung:'GỐC',doAm:'< 10%',hdsd:'X',baoQuan:'X',xuatXu:'X',soTCCS:'01:2026/KH',hsdNam:'10'}; temCot=3; temHang=2;
  nk.push({id:'R13-1',sp:pp.ten,huong:'H',quyCach:'5 kg',sl:10,soBao:2,kgBao:5,ngaysx:'2026-09-10',lot:'1101070926',nv:'T',daGui:1});
  const pr=inTem('R13-1',false,true); await cho(200);
  const kq={coOLuu:!!document.getElementById('dtLuu')};
  const o=document.querySelector('[data-dtsua="congDung"]'); o.value='NV SỬA'; o.dispatchEvent(new Event('input',{bubbles:true})); await cho(300);
  $('dtIn').click(); await pr; await cho(100);
  kq.inSua=$('temIn').innerText.includes('NV SỬA'); kq.khongDoi=pp.hstem.congDung==='GỐC';
  nk.splice(nk.findIndex(z=>z.id==='R13-1'),1); pp.hstem=JSON.parse(goc); window.print=inCu; window.__tatTuDongKhoTem=false; await luu();
  return kq;});
ok('R13: nhân viên sửa tem lần cuối → bản in dùng nội dung sửa, KHÔNG có ô lưu, hồ sơ tem không đổi', r13.inSua&&!r13.coOLuu&&r13.khongDoi, JSON.stringify(r13));
/* R15 (10/09/2026) — màu in tem: chọn trong bảng Dàn trang, xem trước ngay, lưu theo máy, bản in + file in đúng màu */
const s22=await E(async()=>{ window.__tatTuDongKhoTem=true; const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const p=sp[0], goc={hstem:JSON.stringify(p.hstem),cot:temCot,hang:temHang,mau:{...temMau}}, inCu=window.print; window.print=()=>{};
  p.hstem={tenVN:'X',thanhPhan:'B',congDung:'C',doAm:'< 10%',hdsd:'D',baoQuan:'E',xuatXu:'F',soTCCS:'01:2026/KH',hsdNam:'10'}; temCot=3; temHang=2;
  const r={id:'S22-T',sp:p.ten,huong:'H',quyCach:'1 kg',sl:10,soBao:10,kgBao:1,ngaysx:'2026-09-10',lot:'1101070926',nv:'T',daGui:1}; nk.push(r);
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
ok('R15: mặc định vẫn in đen như cũ', s22.macDinh, JSON.stringify(s22));
ok('R15: bảng Dàn trang có mục Màu in (3 phần × 6 màu có sẵn + màu tự chọn)', s22.coMuc);
ok('R15: chọn màu tên sản phẩm → xem trước đổi màu ngay, phần khác giữ nguyên', s22.xemTruoc);
ok('R15: màu tự chọn cho viền & kẻ bảng áp vào xem trước', s22.tuChon);
ok('R15: bấm In → nhớ màu đã chọn; bản in đúng màu từng phần', s22.chuaLuu&&s22.daLuu&&s22.banIn);
ok('R15: file in mang sang máy khác giữ đúng màu', s22.file);
ok('R15: Huỷ → không đổi màu đã lưu; mở lại bảng thấy đúng màu đang dùng', s22.huy&&s22.moLaiDungMau);
ok('R15: màu quá nhạt → cảnh báo khó đọc; "Về đen hết" trả lại mặc định', s22.canhBao&&s22.veDen);
ok('R15: chỉ nhận mã màu #rrggbb (chặn chèn CSS lạ)', s22.chan);
ok('R15: màu in lưu xuống máy (như khổ cột × hàng)', s22.luuMay);
/* R16 — chuyển động giao diện (bản nhân viên): tắt khi test, bật lại tay để kiểm */
const hvNv=await E(async()=>{ const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={}, h=document.documentElement;
  kq.tatKhiTest=h.classList.contains('hv-tat');
  h.classList.remove('hv-tat'); const tCu=tab;
  tab=tab==='lo'?'bc':'lo'; ve(); await cho(20); kq.vaoTab=$('view').classList.contains('vao')&&getComputedStyle($('view')).animationName==='hvLen';
  await cho(950); ve(); kq.veLaiKhongChay=!$('view').classList.contains('vao');
  h.classList.add('hv-tat'); tab=tCu; ve();
  return kq;});
ok('R16 chuyển động: tắt khi chạy test; đổi tab → nội dung trồi lên, vẽ lại cùng tab không chạy lại', hvNv.tatKhiTest&&hvNv.vaoTab&&hvNv.veLaiKhongChay, JSON.stringify(hvNv));
/* R19 (11/09/2026) — khổ cuộn nhiệt 65×65mm, bản nhân viên (đồng bộ ý nghĩa với Admin S26) */
const r19=await E(async()=>{ window.__tatTuDongKhoTem=true; const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const goc={khoCu:temKho}, inCu=window.print; window.print=()=>{};
  const pp=sp[0], gocHstem=JSON.stringify(pp.hstem);
  kq.macDinhA4=temKho==='a4';
  pp.hstem={tenVN:'X',thanhPhan:'B',congDung:'C',doAm:'D',hdsd:'E',baoQuan:'F',xuatXu:'G',soTCCS:'01:2026/KH',hsdNam:'1'}; temCot=3; temHang=2;
  nk.push({id:'R19-1',sp:pp.ten,huong:'H',quyCach:'5 kg',sl:10,soBao:2,kgBao:5,ngaysx:'2026-09-11',lot:'1101070926',nv:'T',daGui:1});
  temKho='nhiet';
  const htmlNhiet=trangTem(nk.find(z=>z.id==='R19-1'),pp);
  kq.trangTemNhiet=htmlNhiet.includes('to-nhiet')&&!htmlNhiet.includes('grid-template-columns');
  temKho='a4';
  const pr=inTem('R19-1',false,true); await cho(200);
  document.querySelector('[data-dt="kho-nhiet"]').click(); await cho(60);
  kq.chuyenTrongBang=document.querySelector('[data-dt="kho-nhiet"]').classList.contains('on')&&document.getElementById('dtOCot').hidden;
  document.getElementById('dtIn').click(); await pr; await cho(150);
  kq.bamInMoiLuu=temKho==='nhiet';
  tab='lo'; ve(); await cho(40);
  kq.caiDatCoNutKho=document.querySelectorAll('[data-temkho]').length===1+khoNhietDS.length&&document.querySelector('[data-temkho="nhiet"]').classList.contains('on');
  document.querySelector('[data-temkho="a4"]').click(); await cho(40);
  kq.caiDatChuyenVeA4=temKho==='a4'&&document.getElementById('temCotIn');
  nk.splice(nk.findIndex(z=>z.id==='R19-1'),1); pp.hstem=JSON.parse(gocHstem); temKho=goc.khoCu;
  window.print=inCu; window.__tatTuDongKhoTem=false; await luu();
  return kq;});
ok('R19: mặc định vẫn khổ A4', r19.macDinhA4, JSON.stringify(r19));
ok('R19: trangTem() khổ nhiệt = 1 tem/trang, không lưới cột×hàng', r19.trangTemNhiet);
ok('R19: chuyển khổ trong bảng Dàn trang tem đúng, ẩn ô cột×hàng', r19.chuyenTrongBang);
ok('R19: bấm In mới lưu khổ đã chọn', r19.bamInMoiLuu);
ok('R19: khu cài đặt (tab Tra lô) có nút chuyển khổ, chuyển qua lại đúng', r19.caiDatCoNutKho&&r19.caiDatChuyenVeA4);

/* R20 (12/09/2026) — thêm khổ cuộn nhiệt thứ 2: 50×70mm, bản nhân viên (đồng bộ ý nghĩa với Admin S28) */
const r20=await E(async()=>{ window.__tatTuDongKhoTem=true; const cho=ms=>new Promise(z=>setTimeout(z,ms)), kq={};
  const goc={khoCu:temKho}, inCu=window.print; window.print=()=>{};
  const pp=sp[0], gocHstem=JSON.stringify(pp.hstem);
  pp.hstem={tenVN:'X',thanhPhan:'B',congDung:'C',doAm:'D',hdsd:'E',baoQuan:'F',xuatXu:'G',soTCCS:'01:2026/KH',hsdNam:'1'}; temCot=3; temHang=2;
  nk.push({id:'R20-1',sp:pp.ten,huong:'H',quyCach:'5 kg',sl:10,soBao:2,kgBao:5,ngaysx:'2026-09-11',lot:'5070070926',nv:'T',daGui:1});
  temKho='nhiet5070';
  const html5070=trangTem(nk.find(z=>z.id==='R20-1'),pp);
  kq.trangTem5070=html5070.includes('to-nhiet5070')&&!html5070.includes('grid-template-columns');
  temKho='nhiet'; kq.trangTem65KhongDoi=trangTem(nk.find(z=>z.id==='R20-1'),pp).includes('to-nhiet"')&&!trangTem(nk.find(z=>z.id==='R20-1'),pp).includes('to-nhiet5070');
  temKho='a4';
  const pr=inTem('R20-1',false,true); await cho(200);
  document.querySelector('[data-dt="kho-nhiet5070"]').click(); await cho(60);
  kq.chuyenTrongBang5070=document.querySelector('[data-dt="kho-nhiet5070"]').classList.contains('on')&&document.getElementById('dtOCot').hidden;
  document.getElementById('dtIn').click(); await pr; await cho(150);
  kq.bamInMoiLuu5070=temKho==='nhiet5070';
  tab='lo'; ve(); await cho(40);
  kq.caiDatCoNutKho5070=document.querySelector('[data-temkho="nhiet5070"]')&&document.querySelector('[data-temkho="nhiet5070"]').classList.contains('on');
  document.querySelector('[data-temkho="a4"]').click(); await cho(40);
  kq.caiDatChuyenVeA4=temKho==='a4'&&document.getElementById('temCotIn');
  nk.splice(nk.findIndex(z=>z.id==='R20-1'),1); pp.hstem=JSON.parse(gocHstem); temKho=goc.khoCu;
  window.print=inCu; window.__tatTuDongKhoTem=false; await luu();
  return kq;});
ok('R20: trangTem() khổ 50×70mm = 1 tem/trang, không lưới cột×hàng', r20.trangTem5070);
ok('R20: thêm khổ 50×70mm KHÔNG đụng hành vi khổ 65×65mm cũ (R19)', r20.trangTem65KhongDoi);
ok('R20: chuyển khổ 50×70mm trong bảng Dàn trang tem đúng, ẩn ô cột×hàng', r20.chuyenTrongBang5070);
ok('R20: bấm In mới lưu khổ 50×70mm đã chọn', r20.bamInMoiLuu5070);
ok('R20: khu cài đặt (tab Tra lô) có nút khổ 50×70mm, chuyển qua lại đúng', r20.caiDatCoNutKho5070&&r20.caiDatChuyenVeA4);
await E(()=>{const i=nk.findIndex(r=>r.id==='R9-A1');if(i>=0)nk.splice(i,1);luu();ve()});

console.log('\n── S21. LỆNH SẢN XUẤT THEO LÔ (19/09/2026) ──');
/* Khách: ô "chốt thực tế" (chưa ghi được lô nào) liệt kê TOÀN BỘ mặt hàng đã khai báo — thêm
   khái niệm "lệnh sản xuất" CÓ MỤC TIÊU do Admin tạo (lenhSX, đồng bộ qua cấu hình), nhân viên
   chỉ thấy lệnh ĐANG MỞ và ghi tiến độ (lenhTienDo, nhiều người cùng ghi 1 lệnh) cho tới khi đạt
   thì tự chốt — KHÔNG đụng gì tới form bcSpIn/bcKeHoachIn/bcGuiBtn cũ (vẫn của riêng nó, xem S26 test). */
const s21=await E(async()=>{
  const cho=ms=>new Promise(z=>setTimeout(z,ms));
  const gocLenhSX=JSON.stringify(lenhSX), gocLenhTienDo=JSON.stringify(lenhTienDo);
  lenhSX=[]; lenhTienDo=[]; toi='Toàn';
  tab='bc'; ve(); await cho(60);
  const kq={};
  kq.chuaCoLenh=/Chưa có lệnh sản xuất nào đang mở/.test(document.getElementById('view').innerHTML);
  kq.formCuVanCon=!!document.getElementById('bcSpIn')&&!!document.getElementById('bcKeHoachIn')&&!!document.getElementById('bcGuiBtn');
  // Admin đã tạo 1 lệnh (mô phỏng dữ liệu kéo về qua cauhinh)
  lenhSX.push({id:'LSX-T1',sp:sp[0].ten,keHoach:1000,ghiChu:'Ưu tiên hoàn thành trước cuối tuần',ngayTao:'2026-09-19',huy:false});
  ve(); await cho(60);
  const optT1=document.querySelector('#lsxChonIn option[value="LSX-T1"]');
  kq.hienDungODropdown=!!optT1&&/còn thiếu/.test(optT1.textContent)&&optT1.textContent.includes(fmt(1000));
  kq.hienGhiChu=/Ưu tiên hoàn thành trước cuối tuần/.test(document.getElementById('view').innerHTML);
  // Chưa chọn lệnh, chưa nhập kg — bấm gửi phải báo lỗi, không ghi gì
  document.getElementById('lsxGuiBtn').click(); await cho(80);
  kq.chuaChonBaoLoi=lenhTienDo.length===0;
  // Ghi tiến độ lần 1 — CHƯA đủ kế hoạch
  document.getElementById('lsxChonIn').value='LSX-T1';
  document.getElementById('lsxKgIn').value='600';
  document.getElementById('lsxGuiBtn').click(); await cho(150);
  kq.ghiLan1Dung=lenhTienDo.length===1&&lenhTienDo[0].kg===600&&lenhTienDo[0].nv==='Toàn'&&lenhTienDo[0].lenhId==='LSX-T1';
  kq.vanConMoSauLan1=lenhDangMo().some(l=>l.id==='LSX-T1');
  const html2=document.getElementById('view').innerHTML;
  kq.hienTienDoSauLan1=html2.includes(fmt(600))&&html2.includes(fmt(1000));
  // Ghi tiến độ lần 2 (nhân viên KHÁC) — ĐỦ kế hoạch → tự chốt, biến mất khỏi dropdown chọn
  toi='Bình';
  document.getElementById('lsxChonIn').value='LSX-T1';
  document.getElementById('lsxKgIn').value='400';
  document.getElementById('lsxGuiBtn').click(); await cho(150);
  kq.congDonHaiNguoiDung=thucTeLenh('LSX-T1')===1000;
  kq.tuChotSauKhiDu=trangThaiLenh(lenhSX[0])==='xong'&&!lenhDangMo().some(l=>l.id==='LSX-T1');
  const html3=document.getElementById('view').innerHTML;
  kq.bienMatKhoiDropdownSauKhiXong=!/id="lsxChonIn"/.test(html3)||!/LSX-T1/.test((document.getElementById('lsxChonIn')||{innerHTML:''}).innerHTML);
  lenhSX=JSON.parse(gocLenhSX); lenhTienDo=JSON.parse(gocLenhTienDo); toi=''; await luu(); ve();
  return kq;
});
ok('S21: chưa có lệnh nào đang mở → hiện đúng thông báo', s21.chuaCoLenh, JSON.stringify(s21));
ok('S21: form "Chốt thực tế sản xuất" cũ (bcSpIn/bcKeHoachIn/bcGuiBtn) vẫn còn nguyên, không bị đụng vào', s21.formCuVanCon);
ok('S21: lệnh Admin tạo hiện đúng trong dropdown, kèm số kg còn thiếu', s21.hienDungODropdown);
ok('S21: hiện đúng ghi chú của lệnh', s21.hienGhiChu);
ok('S21: chưa chọn lệnh/chưa nhập kg thì báo lỗi, không ghi gì', s21.chuaChonBaoLoi);
ok('S21: ghi tiến độ lần 1 (600/1000) — lưu đúng nội dung, đúng người ghi', s21.ghiLan1Dung);
ok('S21: 600/1000 vẫn ĐANG MỞ (chưa đạt kế hoạch)', s21.vanConMoSauLan1);
ok('S21: hiện đúng tiến độ cộng dồn trên màn hình', s21.hienTienDoSauLan1);
ok('S21: 2 nhân viên KHÁC NHAU cùng ghi vào 1 lệnh → cộng dồn đúng (600+400=1000), không đè lên nhau', s21.congDonHaiNguoiDung);
ok('S21: đủ kế hoạch → tự động chốt (trangThaiLenh=xong)', s21.tuChotSauKhiDu);
ok('S21: lệnh đã chốt biến mất khỏi dropdown chọn (không còn hiện cho nhân viên ghi thêm)', s21.bienMatKhoiDropdownSauKhiXong);

console.log('\n── S22. BÁO CÓ PHIÊN BẢN MỚI (24/09/2026) ──');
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
ok('S22: đọc được phiên bản đang chạy từ tiêu đề', bd.coBanHienTai, JSON.stringify(bd));
ok('S22: đọc phiên bản trong <h1> của file tải về (không nhầm chuỗi ngày trong chú thích)', bd.docTuH1);
ok('S22: cùng phiên bản → không báo', bd.cungBanKhongBao);
ok('S22: phiên bản khác → hiện thanh báo có nút Tải lại', bd.khacBanThiBao);
ok('S22: bấm "Để sau" → ẩn, không hỏi lại đúng bản đó', bd.deSauAnDi&&bd.deSauKhongHoiLai);
ok('S22: có bản mới hơn nữa → vẫn báo', bd.banKhacVanBao);

console.log('\n── S23. NỐI MÁY CHỦ: BÁO LỖI RÕ + TỰ THỬ LẠI KHI CHẬM (28/09/2026) ──');
/* Khách báo "Không gọi được: signal is aborted without reason" khi dán link + mật khẩu (hết giờ chờ).
   Giả lập fetch: hết giờ = reject AbortError (đúng lỗi trình duyệt ném khi abort). */
const s23=await E(async()=>{
  const cho=ms=>new Promise(z=>setTimeout(z,ms)), fetchCu=window.fetch, KCu=localStorage.getItem(KETNOI_KEY), uCu=DONGBO_URL, mCu=LEGACY_SHARED_TOKEN;
  const U='https://script.google.com/macros/s/TEST/exec', kq={};
  const hetGio=()=>Promise.reject(new DOMException('signal is aborted without reason','AbortError'));
  const tra=o=>Promise.resolve(new Response(JSON.stringify(o),{status:200}));
  const bam=async()=>{tab='dl';ve();await cho(30);$('knUrl').value=U;$('knMk').value='mk';$('knLuu').click();await cho(150);return $('knKq').textContent};
  // 1) dbGoi đổi lỗi hết giờ sang tiếng Việt
  window.fetch=()=>hetGio();
  try{await dbGoi(U,{},3000)}catch(e){kq.dbGoiTiengViet=/không trả lời sau 3 giây/.test(e.message)&&!/aborted/.test(e.message)}
  // 2) không tới được máy chủ (phienban hết giờ) → báo lỗi mạng/địa chỉ, kèm hướng dẫn
  const t1=await bam(); kq.loiMang=/Không tới được máy chủ/.test(t1)&&/4G/.test(t1)&&!/aborted/.test(t1);
  // 3) tới được, cauhinh lần 1 hết giờ, lần 2 OK → tự thử lại và nối thành công
  let lan=0; window.fetch=(u)=>{ if(/a=phienban/.test(u))return tra({ok:1,phienBan:'x'}); if(/a=cauhinh/.test(u)){lan++; return lan===1?hetGio():tra({ok:1,cauhinh:null})} return tra({ok:1}) };
  const t2=await bam(); kq.thuLaiThanhCong=lan>=2&&/Đã nối/.test(t2); kq.t2=t2.slice(0,60);
  // 4) sai mật khẩu vẫn báo đúng lời máy chủ
  window.fetch=(u)=>/a=phienban/.test(u)?tra({ok:1}):tra({loi:'Sai mật khẩu'});
  const t3=await bam(); kq.saiMatKhau=/Sai mật khẩu/.test(t3);
  // 5) 30/09: link máy chủ CŨ (phienban đòi mật khẩu) → không nối, báo rõ
  let goiCH=0; window.fetch=(u)=>{ if(/a=cauhinh/.test(u))goiCH++; return tra({loi:'Sai mật khẩu'}) };
  const t4=await bam(); kq.chanCu=/MÁY CHỦ CŨ/.test(t4)&&goiCH===0;
  // 6) mở app đang nối sẵn link cũ → dừng đồng bộ + dải đỏ cố định; nối lại link mới thì dải đỏ biến mất
  DONGBO_URL=U; goiCH=0; await dbBatDauVongLap(); await cho(20);
  kq.moAppCu=DONGBO_URL===''&&!!document.getElementById('mayChuCu')&&goiCH===0;
  window.fetch=(u)=>/a=phienban/.test(u)?tra({ok:1,phienBan:'x'}):tra({ok:1,cauhinh:null});
  const t5=await bam(); kq.noiLai=/Đã nối/.test(t5)&&!document.getElementById('mayChuCu');
  window.fetch=fetchCu; DONGBO_URL=uCu; LEGACY_SHARED_TOKEN=mCu;
  if(KCu===null)localStorage.removeItem(KETNOI_KEY); else localStorage.setItem(KETNOI_KEY,KCu);
  tab='me'; ve(); return kq;
});
ok('S23: hết giờ chờ → báo tiếng Việt "Máy chủ không trả lời sau N giây" (không còn "signal is aborted")', s23.dbGoiTiengViet, JSON.stringify(s23));
ok('S23: không tới được máy chủ → báo rõ là lỗi mạng/địa chỉ, kèm cách kiểm tra', s23.loiMang);
ok('S23: máy chủ chậm lần đầu → tự thử lại, nối được', s23.thuLaiThanhCong);
ok('S23: sai mật khẩu vẫn báo đúng lời máy chủ', s23.saiMatKhau);
ok('S24: dán link máy chủ CŨ → báo rõ, không nối', s23.chanCu);
ok('S24: mở app đang nối máy chủ cũ → ngừng đồng bộ + dải đỏ nhắc nối lại', s23.moAppCu);
ok('S24: nối lại link mới → dải đỏ biến mất', s23.noiLai);

/* S25 — 12/10/2026: khớp bản Admin — mặt hàng "không in tem phụ" ra số lô 8 số (bỏ mã quy cách) + không in tem; tem in "Tên in trên tem" */
const s25=await E(async()=>{ const kq={}, p=sp.find(x=>(x.dauRa||[]).length&&x.maSP), g={k:p.khongTemPhu,t:p.tenTem};
  const H=Object.keys(maHuong).find(h=>maHuong[h]&&!isUnscented(h)), q=p.dauRa.find(x=>maQC[x])||p.dauRa[0];
  p.khongTemPhu=false; const l10=sinhLot(p,H,q,'2026-10-12').lot;
  p.khongTemPhu=true; const l8=sinhLot(p,H,q,'2026-10-12').lot;
  kq.thieu=sinhLot(p,H,q,'2026-10-12').thieu; kq.l10=l10; kq.l8=l8; kq.lo=l10.length===12&&l8.length===7&&l8===l10.slice(0,4)+l10.slice(8,10)+l10.slice(11)&&lotDep(l8).split(' ').length===3;
  const r={id:'S25',sp:p.ten,huong:H,quyCach:q,sl:1,soBao:1,kgBao:1,ngaysx:'2026-10-12',lot:l8,nv:'T'};
  const d=document.createElement('div'); p.tenTem='TÊN S25'; d.innerHTML=temHTML(r,p); kq.ten=d.querySelector('.t2').textContent==='TÊN S25';
  const inCu=window.print; let n=0; window.print=()=>{n++}; nk.push(r);
  const pr=inTem('S25'); await new Promise(z=>setTimeout(z,80)); const o=document.getElementById('dlgO'); if(o)o.click(); await pr; kq.khongIn=n===0;
  nk.splice(nk.findIndex(x=>x.id==='S25'),1); window.print=inCu; p.khongTemPhu=g.k; p.tenTem=g.t; return kq;
});
ok('S25: không in tem phụ → số lô Citycat 7 số = SP+hương+tháng+số cuối năm (bỏ mã quy cách), mặt hàng khác giữ 10 số', s25.lo, JSON.stringify(s25));
ok('S25: tem in "Tên in trên tem" Admin đặt', s25.ten);
ok('S25: mặt hàng không in tem phụ → bấm in không in', s25.khongIn);
/* S26 — 15/10/2026: thông báo hương vượt tồn thực tế (Admin gửi qua cấu hình) hiện trên màn chính + chỗ chọn hương */
const s26=await E(()=>{ const g=JSON.stringify(canhBaoHuong), p=sp[0], hCu=JSON.stringify(p.huongs||[]), hm=p.huongMe, kq={};
  const H=(p.huongs||[])[0]||kho.find(h=>!isUnscented(h)); p.huongs=[H]; p.huongMe=H;
  canhBaoHuong=[{h:H,vuotKg:1.24,noMe:1}]; moSP=-1; tab='me'; ve();
  kq.banner=/Hương dùng nhiều hơn số trong kho/.test(document.body.innerText)&&document.body.innerText.includes(H);
  moSP=0; ve(); kq.choChon=/báo quản lý/.test(document.body.innerText)&&[...document.querySelectorAll('[data-h]')].some(b=>/⚠/.test(b.textContent));
  canhBaoHuong=[]; moSP=-1; ve(); kq.hetThiAn=!/Hương dùng nhiều hơn số trong kho/.test(document.body.innerText);
  canhBaoHuong=JSON.parse(g); p.huongs=JSON.parse(hCu); p.huongMe=hm; ve(); return kq;
});
ok('S26: màn chính hiện "Thông báo kho hương" khi Admin báo vượt tồn', s26.banner, JSON.stringify(s26));
ok('S26: chọn đúng hương đó khi pha → nhắc "báo quản lý", nút hương có ⚠', s26.choChon);
ok('S26: không còn cảnh báo thì ẩn thông báo', s26.hetThiAn);
/* R43 — 19/10/2026: nhiều quy cách → dòng cuối TỰ = tổng mẻ − các dòng trên (khỏi tự trừ rồi gõ lần 2) */
const r43=await E(()=>{ const i=sp.findIndex(p=>(p.dauRa||[]).length>=2); if(i<0)return {bo:1}; const p=sp[i], g=JSON.stringify({pb:p.pb,sl:p.sl}), kq={};
  moSP=i; tab='me'; p.sl='100'; p.pb=[{qc:p.dauRa[0],kg:''},{qc:p.dauRa[1],kg:''}]; ve();
  const o=document.querySelector('[data-pbk="0"]'); o.value='60'; o.dispatchEvent(new Event('input',{bubbles:true}));
  kq.conLai=p.pb[1].kg==='40'&&document.querySelector('[data-pbk="1"]').value==='40';
  const t=document.querySelector('[data-pbk="1"]'); t.value='30'; t.dispatchEvent(new Event('input',{bubbles:true}));
  o.value='50'; o.dispatchEvent(new Event('input',{bubbles:true})); kq.tayGiu=p.pb[1].kg==='30';
  Object.assign(p,JSON.parse(g)); moSP=-1; ve(); return kq;
});
ok('R43: gõ dòng quy cách đầu 60/100 kg → dòng cuối tự 40 kg', r43.bo||r43.conLai, JSON.stringify(r43));
ok('R43: đã tự sửa dòng cuối thì không bị ghi đè', r43.bo||r43.tayGiu);
console.log('\n────────────────────────────');
/* R47: vòng đồng bộ 1 luồng — gửi mẻ TRƯỚC, hỏi tomtat, chỉ tải cấu hình/nhật ký khi có thay đổi */
const r47=await E(async()=>{ const g={u:DONGBO_URL,d:window.dbGoi,nk:nk.slice()}, goi=[];
  DONGBO_URL='http://127.0.0.1:8777/gia-lap-exec'; nvVongDang=false; nvVongSo=0; nvTs=''; nvSoMe=-1; nvLanCh=0; nvLanNk=0;
  window.dbGoi=async(u,o)=>{const a=o&&o.body?JSON.parse(o.body).a:(String(u).match(/[?&]a=(\w+)/)||[])[1]; goi.push(a);
    if(a==='tomtat')return {ok:1,ts:'T1',soMe:5}; if(a==='cauhinh')return {ok:1}; if(a==='nhatky')return {ok:1,nk:[]}; if(a==='lenhtiendo')return {ok:1,lt:[]}; return {ok:1}};
  nk.push({id:'R47-1',sp:'X',lot:'1101101026',sl:1,ts:new Date().toISOString(),daGui:0});
  await nvVong(); const l1=goi.slice(); goi.length=0; await nvVong(); const l2=goi.slice();
  const kq={l1,l2,truoc:l1[0]==='themMe'&&l1.indexOf('themMe')<l1.indexOf('tomtat'),daGui:nk.find(r=>r.id==='R47-1').daGui===1,
    lan2:l2.includes('tomtat')&&!l2.includes('cauhinh')&&!l2.includes('nhatky')&&!l2.includes('themMe')};
  window.dbGoi=g.d; DONGBO_URL=g.u; nk=g.nk; luu(); return kq;
});
ok('R47: vòng đồng bộ gửi mẻ trước, rồi mới hỏi máy chủ; lần sau không đổi gì thì không tải lại cấu hình/nhật ký', r47.truoc&&r47.daGui&&r47.lan2, JSON.stringify(r47));
const mkLoai=await E(()=>{tab='dl';ve();const i=document.getElementById('knMk');return i?i.type:''});
ok('R47: ô mật khẩu kết nối hiện dạng che (•••)', mkLoai==='password', mkLoai);
const r49=await E(()=>{const g=nk.slice(); nk=[...nk,{id:'R49-a',lot:'0108041026',sp:'Cát tắm cho hamster',huong:'Hương phấn Johnson',quyCach:'1 kg',ngaysx:'2026-10-01',ts:'2026-10-01T07:08:09.020Z'},{id:'R49-b',lot:'0108041026',sp:'Cát tắm cho hamster',huong:'Hương phấn Johnson',quyCach:'1 kg',ngaysx:'2026-10-29',ts:'2026-10-29T01:35:08.716Z'}];
  tab='lo'; traLot=''; ve(); const o=[...document.querySelectorAll('#oLot option')].filter(x=>x.value==='0108041026'); const t=o.map(x=>x.textContent).join('|');
  traLot='0108041026'; ve(); const the=document.querySelectorAll('.card.lot').length; nk=g; traLot=''; ve(); return {mot:o.length===1, duNgay:/01\/10\/2026 và 29\/10\/2026 \(2 mẻ\)/.test(t), the, t}});
ok('R49: 2 mẻ cùng số lô → dropdown 1 dòng ghi đủ cả 2 ngày, chọn vào hiện đủ 2 thẻ', r49.mot&&r49.duNgay&&r49.the===2, JSON.stringify(r49));
const r50=await E(()=>{const g=nk.slice(); const r={id:'R50-a',lot:'0108041026',sp:'x',huong:'h',quyCach:'1 kg',ngaysx:'2026-10-29',ts:'2026-10-29T01:00:00.000Z'}; nk=[...nk,r];
  const c={trangThaiMe:{'R50-a':{suaLuc:'2026-11-05T01:00:00.000Z',lot:'010804291026',ngaysx:'2026-10-30'}}}; if(c.trangThaiMe&&typeof c.trangThaiMe==='object')nk.forEach(x=>{const o=c.trangThaiMe[x.id];if(o&&o.suaLuc)['lot','ngaysx'].forEach(k=>{if(k in o)x[k]=o[k]})});
  const kq={lot:r.lot,ngay:r.ngaysx,dep:lotDep('010804291026'),moi:sinhLot({ten:'Cát tắm',maSP:'01'},Object.keys(maHuong)[0]||'',Object.keys(maQC)[0]||'','2026-10-29').lot}; nk=g; return kq});
ok('R50: số lô mới 12 số có ngày (SS HH QQ DDMMYY), đọc đúng dạng có cách', r50.dep==='01 08 04 291026'&&(!r50.moi||/^\d{6}291026$/.test(r50.moi)), JSON.stringify(r50));
/* R60 26/11/2026: ẩn tab Chốt thực tế · Tra mọi lô ô tháng · số tồn tô cam khi dưới mức nên đặt hàng */
const r60=await E(()=>{const g=[nkHT,tonKhoNV]; const d=new Date(Date.now()-5*864e5).toISOString().slice(0,10);
  nkHT=[{id:'R60-a',sp:sp[0].ten,huong:'Hương R60',sl:1000,mlDung:2000,ts:d+'T02:00:00.000Z',ngaysx:d,lot:'1111110000',nv:'Toàn',_heThong:true}];
  tonKhoNV={luc:d+'T03:00:00.000Z',moiNhat:d+'T03:00:00.000Z',h:{'Hương R60':1,'Hương R60b':1},nl:{}};
  tab='kho'; khoMan='ton'; ve(); const o=t=>(document.getElementById('kh-h-'+t)||{querySelector:()=>null}).querySelector('.kh-dat');
  const cam=!!o('Hương R60'), khongCam=!!document.getElementById('kh-h-Hương R60b')&&!o('Hương R60b');
  khoMan='lo'; khoLoc={sp:'',h:'',nl:'',q:''}; ve(); const thang=/Tháng \d+/.test(document.querySelector('#kh-lo-R60-a summary').textContent);
  const an=getComputedStyle(document.querySelector('[data-tab="bc"]')).display==='none';
  [nkHT,tonKhoNV]=g; tab='me'; ve(); return {cam,khongCam,thang,an}});
ok('R60: số tồn dưới mức nên đặt tô cam (mục không dùng thì không), Tra mọi lô có ô tháng, ẩn tab Chốt thực tế', r60.cam&&r60.khongCam&&r60.thang&&r60.an, JSON.stringify(r60));
{ // R65: menu gom còn Pha mẻ · Tra lô · Thêm; Thêm mở trang 4 ô, bấm ô sang đúng mục, nút Thêm vẫn sáng
  await p.click('[data-tab="them"]'); await p.waitForTimeout(250);
  const r65=await E(()=>({chinh:[...document.querySelectorAll('.tabs .tab')].filter(t=>getComputedStyle(t).display!=='none').map(t=>t.dataset.tab).join(),o:document.querySelectorAll('#view .them-o').length}));
  await p.click('#view .them-o[data-tab="kho"]'); await p.waitForTimeout(250);
  const sau=await E(()=>tab+'|'+document.querySelector('.tab[data-tab="them"]').classList.contains('on')+'|'+document.querySelector('#tabs2 [data-tab="kho"]').classList.contains('on'));
  ok('R65: menu chính chỉ còn Pha mẻ · Tra lô · Thêm; trang Thêm có 4 ô; bấm ô Kho sang Kho, nút Thêm vẫn sáng', r65.chinh==='me,lo,them'&&r65.o===4&&sau==='kho|true|true', JSON.stringify(r65)+' '+sau);
  await p.click('[data-tab="me"]'); await p.waitForTimeout(200);
}
ok('không có lỗi console', cerr.length===0, cerr.slice(0,2).join(' | '));
console.log(`\nKẾT QUẢ:  ${dat} đạt · ${hong} hỏng`);
if(hong)console.log('CẦN SỬA:\n  - '+loi.join('\n  - '));
await b.close(); process.exit(hong?1:0);
