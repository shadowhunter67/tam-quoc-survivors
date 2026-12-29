// Hai phe theo tuần: thứ Hai mỗi người nhận một cờ, trận nào cũng góp điểm, cuối tuần phe nhiều điểm hơn thắng.
// Mỗi người một dòng ở phe/t{tuần}/nguoi/{uid}. Luật ở firestore.rules. Phần tính điểm (HaiPhe.TINH) không đụng tới mạng hay trang, test-sim.js kiểm thẳng.
(function (root) {
  'use strict';
  const GOC = 320400000, TUAN = 604800000, NGAY = 86400000, PHE = ['Quân Đỏ', 'Quân Xanh'], TOP = 30, KHOA = 'tst-hp', NHO = 'tst-hp-nho', HAN = 300000;
  // giờ hẹn đánh chung: thứ Sáu (0 là thứ Hai) từ 17 tới 19 giờ, giờ Việt Nam. Chỉ trận nhóm được nhân đôi. Đổi giờ thì chỉ sửa ở đây
  const HEN = { ngay: 4, tu: 17, den: 19 }, THANG = [60, 65, 70, 75], THUA = 30, DAY = 20, TRAN = 150, SO = 3, NHO_VAN = 8;
  const tuan = (ms = Date.now()) => Math.floor((ms - GOC) / TUAN), ngay = ms => Math.floor((ms - GOC) % TUAN / NGAY), gioHen = ms => ngay(ms) === HEN.ngay && (h => h >= HEN.tu && h < HEN.den)((ms - GOC) % NGAY / 3600000);
  const tong = a => a.reduce((x, y) => x + y, 0), so = x => Math.max(0, Math.floor(+x) || 0), lon = (a, n) => a.slice().sort((x, y) => y - x).slice(0, n);
  const nen = h => h.length ? tong(lon(h, SO)) / Math.min(SO, h.length) : 0; // mức thường ngày: trung bình 3 trận tốt nhất trong 8 trận gần đây, nên cố tình thua vài trận không hạ được mức
  const moi = (phe, cu) => ({ phe, t: 0, d: [0, 0, 0, 0, 0, 0, 0], b: [], bn: 0, m: [], nd: cu && cu.nd || [], nn: cu && cu.nn || [], tr: 0, cu: 0, ng: 0, hon: 0, so: 0 });
  // cộng một trận v = { l: lúc xong, k: 'don' | 'nhom' | 'tran', t: giây, d: trận 0..3, thang, ct } vào dòng d. Trả { d, diem, them: thực cộng bao nhiêu, pt, doi }
  function gop(d, v) {
    if (d.m.includes(v.l)) return { d, diem: 0, them: 0, trung: true };
    const x = Object.assign({}, d, { d: d.d.slice(), m: d.m.concat(v.l).slice(-10), so: d.so + 1 }), n = ngay(v.l), k = v.k === 'nhom' ? 'nn' : 'nd'; let diem, pt = 0;
    if (v.k === 'tran') diem = v.thang ? THANG[v.d] || THANG[0] : THUA;
    else { const g = nen(d[k]); pt = g ? Math.round(100 * v.t / g) : 0; diem = g ? Math.max(DAY, Math.min(TRAN, pt)) : 100; x[k] = d[k].concat(so(v.t)).slice(-NHO_VAN); if (g) x.hon = Math.max(d.hon, Math.min(999, pt)); }
    const doi = v.k === 'nhom' && gioHen(v.l); if (doi) diem *= 2;
    const ct = v.ct || []; x.tr += so(ct[1]); if (v.k === 'nhom') { x.ng += so(ct[4]); x.cu += so(ct[6]); }
    if (n > x.bn) { x.bn = n; x.b = []; } if (n === x.bn) { x.b = lon(x.b.concat(diem), SO); x.d[n] = Math.max(x.d[n], tong(x.b)); } // trận của ngày đã qua mà giờ mới gửi được thì chỉ tính vào thống kê
    x.t = tong(x.d); return { d: x, diem, them: x.t - d.t, pt, doi };
  }
  // điểm hai bên: chỉ tính số người góp nhiều nhất bằng nhau ở mỗi bên, để bên đông hơn không được lợi
  function diemPhe(r) { const P = [0, 1].map(p => r.filter(x => x.phe === p).sort((a, b) => b.t - a.t)), n = Math.min(P[0].length, P[1].length); return { P, n, diem: P.map(L => tong(L.slice(0, n || L.length).map(x => so(x.t)))) }; }
  const thang = r => { const { diem, n } = diemPhe(r); return !n || diem[0] === diem[1] ? -1 : diem[0] > diem[1] ? 0 : 1; }; // -1: hòa, hoặc có bên không ai chơi
  function chon(r, u) { const { P, diem } = diemPhe(r), a = P[0].length - P[1].length || diem[0] - diem[1]; return a ? +(a > 0) : [...String(u)].reduce((h, c) => h + c.charCodeAt(0), 0) % 2; } // vào bên ít người hơn, bằng nhau thì bên ít điểm hơn
  const HIEU = [['hon', 'Vượt chính mình', v => v + '% mức thường ngày', 101], ['tr', 'Phá trùm', v => root.Sim.soGon(v) + ' sát thương lên trùm', 1], ['cu', 'Cứu tinh', v => 'cứu đồng đội ' + v + ' lần', 1], ['ng', 'Nằm mà vẫn vui', v => 'nằm xuống ' + v + ' lần', 1]];
  const danhHieu = r => HIEU.map(([k, ten, ta, can]) => { const x = r.reduce((a, b) => !a || so(b[k]) > so(a[k]) ? b : a, null); return x && so(x[k]) >= can ? { ten, x, ta: ta(so(x[k])) } : null; }).filter(Boolean);
  const TINH = { tuan, ngay, gioHen, nen, moi, gop, diemPhe, thang, chon, danhHieu, HEN, PHE, TUAN, GOC };

  // H = { TK, overlay(html), docTen(), ghiTen(tên), locTen, esc }
  root.HaiPhe = H => {
    const { TK, esc, locTen } = H, $ = i => document.getElementById(i), doc = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }, ghi = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) { /* trình duyệt chặn lưu */ } };
    const minh = () => doc(KHOA), vao = () => !!minh().bat && TK.co, chieu = (F, w, u) => F.D.doc(F.db, 'phe', 't' + w, 'nguoi', u), dungDong = d => d && (d.phe === 0 || d.phe === 1) && typeof d.t === 'number';
    let dang = null, lan = 0, ve = null, loi = '', nhoTuan = doc(NHO);
    const vaKq = new Map(); // lúc xong trận -> kết quả góp điểm, cho màn cuối trận
    async function lay(w, moiNhat) { // các dòng của một tuần. Tuần này nhớ 5 phút, tuần đã qua thì nhớ luôn
      const c = nhoTuan[w]; if (c && !moiNhat && (w < tuan() ? c.xong : Date.now() >= c.luc && Date.now() - c.luc < HAN)) return c.r;
      const F = await TK.tai(), D = F.D, u = F.auth.currentUser && F.auth.currentUser.uid, luc = Date.now(), q = await D.getDocs(D.query(D.collection(F.db, 'phe', 't' + w, 'nguoi'), D.orderBy('t', 'desc'), D.limit(TOP)));
      const r = q.docs.map(x => { const d = x.data(); return { id: x.id, toi: x.id === u, ten: locTen(d.ten) || 'Người chơi', phe: d.phe, t: so(d.t), b: Array.isArray(d.b) ? d.b.map(so) : [], bn: so(d.bn), tr: so(d.tr), cu: so(d.cu), ng: so(d.ng), hon: so(d.hon) }; }).filter(dungDong);
      for (const k in nhoTuan) if (+k < tuan() - 1) delete nhoTuan[k]; nhoTuan[w] = { luc, r, xong: w < tuan(luc) }; ghi(NHO, nhoTuan); return r;
    }
    function nop(v) { // hết một trận: ghi nhớ rồi gửi. Chưa nhận cờ thì không ghi gì
      if (!vao() || !(v.t >= 60)) return null; const o = minh(); o.cho = (o.cho || []).filter(x => tuan(x.l) === tuan()).concat(v).slice(-20); ghi(KHOA, o); return gui().then(() => vaKq.get(v.l) || null);
    }
    function gui() { // gửi các trận đang chờ; sang tuần mới thì nhận cờ mới. Mỗi lúc một lượt
      if (dang) return dang.then(gui); const o0 = minh(); if (!vao() || (o0.tuan === tuan() && !(o0.cho || []).length && !o0.lai)) return Promise.resolve(); loi = '';
      return dang = (async () => {
        const F = await TK.tai(), u = F.auth.currentUser && F.auth.currentUser.uid; if (!u) return; const w = tuan(), s = await F.D.getDoc(chieu(F, w, u)), cho = (minh().cho || []).filter(v => tuan(v.l) === w), ten = locTen(H.docTen()) || 'Người chơi'; let d = s.exists() ? s.data() : null, doi = !d || d.ten !== ten;
        if (!d) { const cu = await F.D.getDoc(chieu(F, w - 1, u)); d = moi(chon(await lay(w, true), u), cu.exists() ? cu.data() : null); }
        const kq = []; for (const v of cho) { const g = gop(d, v); if (!g.trung) doi = true; d = g.d; kq.push([v.l, Object.assign({ phe: d.phe }, g)]); }
        if (doi) { await F.D.setDoc(chieu(F, w, u), Object.assign({}, d, { ten, luc: F.D.serverTimestamp() })); if (nhoTuan[w]) nhoTuan[w].luc = 0; }
        for (const [l, g] of kq) vaKq.set(l, g); const o = minh(), xong = new Set(cho.map(v => v.l)); o.cho = (o.cho || []).filter(v => tuan(v.l) === w && !xong.has(v.l)); o.tuan = w; o.phe = d.phe; delete o.lai; ghi(KHOA, o);
      })().catch(e => { console.warn('Hai phe', e); loi = 'Chưa góp điểm được. Trận đã chơi được giữ trên máy này, lần sau tự gửi lại.' + (e.code ? ' (' + e.code + ')' : ''); }).finally(() => { dang = null; });
    }
    const la = p => `<i class="co${p}" aria-hidden="true"></i>`, con = () => { const m = Math.max(1, Math.ceil((GOC + (tuan() + 1) * TUAN - Date.now()) / 60000)), h = Math.floor(m / 60); return h >= 24 ? Math.floor(h / 24) + ' ngày ' + h % 24 + ' giờ' : h ? h + ' giờ ' + m % 60 + ' phút' : m + ' phút'; }, nghin = n => n.toLocaleString('vi-VN');
    function dai(el, quay) { // dải nhỏ ở trang chính
      if (!el) return; const v = (t) => { if (el.isConnected) { el.innerHTML = `<button class="hpd">${t}</button>`; el.firstChild.onclick = () => mo(quay); } };
      if (!vao()) return v('Hai phe tranh tài: nhận cờ tuần này'); v('Hai phe tuần này');
      gui().then(() => lay(tuan())).then(r => { const { diem } = diemPhe(r); v(`${la(0)}Đỏ <b>${nghin(diem[0])}</b> <span>gặp</span> <b>${nghin(diem[1])}</b> Xanh${la(1)}`); }, () => { /* mất mạng: giữ dòng chữ thường */ });
    }
    const cot = (p, L, toi) => `<div class="hpp p${p}"><h3>${la(p)}${PHE[p]}</h3>${L.length ? `<ol>${L.slice(0, 3).map(x => `<li${x.toi ? ' class="toi"' : ''}><span>${esc(x.ten)}</span><b>${nghin(x.t)}</b></li>`).join('')}</ol>${L.length > 3 ? `<p>Cùng góp sức: ${L.slice(3).map(x => x.toi ? `<b>${esc(x.ten)}</b>` : esc(x.ten)).join(', ')}</p>` : ''}` : '<p>Chưa có ai nhận cờ.</p>'}</div>`; // chỉ nêu điểm 3 người đầu, không chỉ ra ai góp ít nhất
    const hieu = r => { const L = danhHieu(r); return L.length ? `<ul class="hph">${L.map(h => `<li><b>${h.ten}</b><span>${la(h.x.phe)}${esc(h.x.ten)}, ${h.ta}</span></li>`).join('')}</ul>` : ''; };
    function mo(quay) { if (quay) ve = quay; veBang(); }
    function veBang() {
      const L = ++lan, co = vao(), w = tuan(); H.overlay(`<h2>Hai phe tuần này</h2><div id="hpN"><p>Đang tải...</p></div><p class="got" id="hpT" role="status"></p>
        ${co ? '' : `<div class="xhf"><label>Tên hiện cho mọi người <input id="hpI" maxlength="16" value="${esc(H.docTen())}" placeholder="Tối đa 16 chữ"></label><button class="go" id="hpG">Nhận cờ</button></div><p class="phu">${TK.co ? '' : 'Bấm vào sẽ mở đăng nhập Google. '}Mọi người thấy tên bạn nhập, phe, điểm và các danh hiệu tuần, không thấy email.</p>`}
        <div class="hpl"><b>Cách tính</b><ul><li>Trận 5: đạt mức thường ngày của chính bạn được 100 điểm, vượt thì được tới ${TRAN}. Mức này tính riêng cho đơn và nhóm.</li><li>Trận 1 đến 4: thắng được ${THANG[0]} đến ${THANG[3]} điểm, thua vẫn được ${THUA}.</li><li>Mỗi ngày chỉ tính ${SO} trận nhiều điểm nhất.</li><li>Thứ Sáu ${HEN.tu} đến ${HEN.den} giờ: đánh nhóm được điểm gấp đôi.</li><li>Hai bên lệch người thì chỉ tính số người góp nhiều nhất bằng nhau.</li></ul></div><div class="row"><button class="alt" id="hpV">Quay lại</button></div>`);
      const o = () => L === lan && $('hpN'); $('hpV').onclick = () => { lan++; ve(); }; if ($('hpG')) $('hpG').onclick = nhanCo;
      gui().then(() => Promise.all([lay(w), lay(w - 1)])).then(([r, truoc]) => {
        if (!o()) return; const { P, n, diem } = diemPhe(r), t = r.find(x => x.toi), T = tong(diem), th = thang(truoc), dt = diemPhe(truoc).diem, hom = t && t.bn === ngay(Date.now()) ? t.b : [];
        $('hpN').innerHTML = `<div class="hps"><b>${nghin(diem[0])}</b><span>Còn ${con()}</span><b>${nghin(diem[1])}</b></div><div class="hpb" role="img" aria-label="${PHE[0]} ${diem[0]} điểm, ${PHE[1]} ${diem[1]} điểm"><i style="width:${T ? Math.max(4, Math.min(96, 100 * diem[0] / T)) : 50}%"></i></div>
          ${t && co ? `<p class="hpm">Bạn thuộc ${la(t.phe)}<b>${PHE[t.phe]}</b>, đã góp ${nghin(t.t)} điểm. ${hom.length ? `Hôm nay tính: ${hom.join(', ')}${hom.length < SO ? `, còn ${SO - hom.length} trận` : ''}.` : 'Hôm nay chưa đánh trận nào.'}</p>` : ''}
          <div class="hp2">${cot(0, P[0])}${cot(1, P[1])}</div>${n && P[0].length !== P[1].length ? `<p class="phu">Đang tính ${n} người góp nhiều nhất mỗi bên.</p>` : ''}${hieu(r)}
          ${truoc.length ? `<div class="hpt"><h3>Tuần trước: ${th < 0 ? 'hòa' : PHE[th] + ' thắng'}, ${nghin(dt[0])} gặp ${nghin(dt[1])}</h3>${th < 0 ? '' : `<p>${esc(truoc.filter(x => x.phe === th).map(x => x.ten).join(', '))} được mang cờ trên bảng xếp hạng tuần này.</p>`}${hieu(truoc)}</div>` : ''}`; $('hpT').textContent = loi;
      }, e => { console.warn('Hai phe', e); if (o()) { $('hpN').innerHTML = '<p>Chưa tải được bảng hai phe. Kiểm tra mạng rồi mở lại.</p>'; $('hpT').textContent = loi; } });
    }
    async function nhanCo() {
      const t = locTen($('hpI').value), L = lan, bao = m => { if (L === lan && $('hpT')) $('hpT').textContent = m; }; if (!t) { bao('Hãy nhập tên trước.'); $('hpI').focus(); return; }
      H.ghiTen(t); $('hpG').disabled = true; if (!TK.co) { const l = await TK.vao(); if (!TK.co) { if (L === lan && $('hpG')) { $('hpG').disabled = false; bao(l || 'Chưa đăng nhập nên chưa nhận cờ được.'); } return; } }
      const o = minh(); o.bat = 1; o.lai = 1; ghi(KHOA, o); bao('Đang nhận cờ...'); await gui(); if (loi && minh().tuan !== tuan()) { const o = minh(); delete o.bat; ghi(KHOA, o); if (L === lan && $('hpG')) { $('hpG').disabled = false; bao('Chưa nhận cờ được, thử lại sau.' + (/\(.*\)$/.exec(loi) || [''])[0].replace(/^/, ' ')); } return; } if (L === lan) veBang();
    }
    const loiKq = g => { const p = PHE[g.phe]; return g.them > 0 ? `Góp ${g.them} điểm cho ${p}${g.pt ? `, bằng ${g.pt}% mức thường ngày` : ''}${g.doi ? ', giờ hẹn nhân đôi' : ''}.` : `Trận này ${g.diem} điểm, chưa hơn 3 trận tốt nhất hôm nay nên không cộng thêm cho ${p}.`; };
    let co1 = null; const mangCo = async () => { if (co1 && co1.w === tuan()) return co1.f; const w = tuan(), r = await lay(w - 1).catch(() => null); if (!r) return () => ''; const th = thang(r), S = new Set(r.filter(x => x.phe === th).map(x => x.id)), f = id => th >= 0 && S.has(id) ? la(th) : ''; co1 = { w, f }; return f; }; // cờ cho người thuộc phe thắng tuần trước
    return { nop, gui, vao, mo, dai, loiKq, loi: () => loi, mangCo };
  };
  root.HaiPhe.TINH = TINH;
})(typeof window !== 'undefined' ? window : globalThis);
