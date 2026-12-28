// Mã nhận quà. Bạn tạo mã trên trang Firebase: ma/{MÃ} = { qua: câu viết tay, toida?: số lượt, han?: ngày hết hạn }; trò chơi tự thêm da (số lượt đã nhận) và ma/{MÃ}/nguoi/{uid}.
// Câu quà, mỗi món cách nhau dấu ";":  5000 vàng; 20 huyền thiết; Thanh Công Bảo Kiếm +3; Lục Cẩm Chiến Bào khắc Áo của Nam; danh hiệu Chiến Thần; báu vật ngẫu nhiên; bộ Giang Đông Mãnh Hổ (đủ bốn món bộ riêng của một tướng, rèn sẵn +5); đổi bộ Giang Đông Mãnh Hổ sang Xích Bích Đô Đốc (ba món riêng của bộ cũ thành ba món riêng của bộ mới, giữ bậc rèn)
(function (root) {
  'use strict';
  const TB = root.TrangBi, khongDau = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
  const loc = (t, n) => [...String(t).replace(/[\p{C}<>\\"&]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, n).join('').trim(), TEN = {}; for (const k in TB.MON) TEN[khongDau(TB.MON[k].ten)] = k; const BO = {}; for (const c in TB.BR) BO[khongDau(TB.BR[c][0])] = c;
  const sach = t => khongDau(t).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20); // mã người chơi gõ: bỏ dấu, dấu cách, gạch nối
  function doc(cau) { // câu quà -> danh sách món; có chỗ không hiểu thì null, để không ai mất lượt vì mã viết sai
    const L = []; for (const s of String(cau || '').normalize('NFC').split(/[;\n]/).map(x => x.trim()).filter(Boolean)) {
      const k = khongDau(s); let m;
      if ((m = /^([\d.,]+) ?vang$/.exec(k))) { const v = +m[1].replace(/[.,]/g, ''); if (!(v > 0 && v <= 1e6)) return null; L.push({ vang: v }); }
      else if ((m = /^(\d+) ?huyen thiet$/.exec(k))) { const v = +m[1]; if (!(v > 0 && v <= 1000)) return null; L.push({ thiet: v }); }
      else if (/^danh hieu /.test(k)) { const t = loc(s.replace(/^\S+\s+\S+\s+/, ''), 24); if (!t) return null; L.push({ dh: t }); }
      else if (/^bau vat ngau nhien$/.test(k)) L.push({ bv: 1 });
      else if ((m = /^bo (.+?)(?: ?\+ ?(10|\d))?$/.exec(k)) && BO[m[1]]) for (const ma of TB.cua(BO[m[1]])) L.push({ ma, lv: +(m[2] || TB.MAX), khac: '' }); // bộ riêng của tướng: đủ bốn món, không ghi bậc thì là +5
      else if ((m = /^doi bo (.+?) sang (?:bo )?(.+)$/.exec(k))) { const a = BO[m[1]], b = BO[m[2]]; if (!a || !b || a === b || L.some(q => q.doi)) return null; L.push({ doi: [a, b] }); }
      else { const [mon, ...kh] = s.split(/\s+khắc\s+/i), q = /^(.*?)(?:\s*\+\s*(10|\d))?$/.exec(mon.trim()), ma = TB.la(q[1]) ? q[1] : TEN[khongDau(q[1])], khac = loc(kh.join(' khắc '), 24); if (!ma || (kh.length && !khac) || +(q[2] || 0) > TB.tran(TB.MON[ma])) return null; L.push({ ma, lv: +(q[2] || 0), khac }); }
    } return L.length ? L : null;
  }
  // Đổi bộ riêng: món cùng ô thành món cùng ô, món lẻ còn lại thành món lẻ của bộ mới. Báu vật thường (món thứ tư) của cả hai tướng không đụng tới
  const mon3 = c => TB.cua(c).filter(k => TB.MON[k].rieng), DAU = 'ABCDEFGHIJK';
  const capDoi = (a, b) => { const A = mon3(a), B = mon3(b), o = k => TB.MON[k].o, du = B.filter(y => !A.some(x => o(x) === o(y))); return A.map(x => [x, B.find(y => o(y) === o(x)) || du.shift()]); };
  const thieuDoi = (save, L) => { return L.some(x => x.doi && !TB.coBo(save.kho, x.doi[0])) ? 'Mã này để đổi một bộ trang bị mà kho của bạn chưa có. Bạn chưa mất lượt.' : ''; }; // không nêu tên: bộ riêng là bí mật
  // Tab hoặc máy còn chạy bản cũ không biết ba món mới nên sẽ bỏ chúng khỏi bản lưu, nhưng vẫn giữ danh sách mã đã nhận: ghi thêm một dấu DOI<TƯỚNG><bậc ba món> vào đó để giuDoi trả lại
  const laDau = (x, c) => { const m = /^DOI([A-Z]+)([A-KX]{3})$/.exec(x), t = m && Object.keys(TB.BR).find(k => k.toUpperCase() === m[1]); return t && (!c || c === t) ? [t, m[2]] : null; };
  // Đổi bộ xong mà chưa có báu vật thường của tướng mới thì tặng luôn cho đủ bốn món, bậc bằng món thấp nhất trong ba món vừa đổi
  function buBau(save, c) { const g = 'h:' + c, B = mon3(c).filter(k => Object.hasOwn(save.kho, k)); if (!B.length || Object.hasOwn(save.kho, g)) return ''; save.kho[g] = Math.min(...B.map(k => save.kho[k])); return g; }
  // mỗi lần lưu: dấu ghi theo bậc đang có, để phần rèn thêm sau khi đổi cũng không mất
  function capDau(save) { save.ma = save.ma.map(x => { const d = laDau(x); return d ? x.slice(0, -3) + mon3(d[0]).map((k, i) => Object.hasOwn(save.kho, k) ? DAU[Math.max(save.kho[k], DAU.indexOf(d[1][i]))] : d[1][i]).join('') : x; }); }
  function giuDoi(save) { for (const x of save.ma) { const d = laDau(x); if (d) mon3(d[0]).forEach((k, i) => { const lv = DAU.indexOf(d[1][i]), o = TB.MON[k].o; if (lv < 0 || Object.hasOwn(save.kho, k)) return; save.kho[k] = lv; if (!save.mac[o]) save.mac[o] = k; }); const g = d && buBau(save, d[0]); if (g && !save.mac[TB.MON[g].o]) save.mac[TB.MON[g].o] = g; } return save; }
  function doiBo(save, [a, b], L) {
    const R = [], C = capDoi(a, b).filter(([x]) => Object.hasOwn(save.kho, x)), mac = C.some(([x]) => save.mac[TB.MON[x].o] === x); if (!C.length) return R;
    for (const [x, y] of C) { const m = TB.MON[y]; save.kho[y] = Math.max(save.kho[x], Object.hasOwn(save.kho, y) ? save.kho[y] : 0); delete save.kho[x]; if (save.mac[TB.MON[x].o] === x) delete save.mac[TB.MON[x].o]; if (save.khac[x]) { if (!save.khac[y]) save.khac[y] = save.khac[x]; delete save.khac[x]; }
      R.push({ hinh: y, bac: m.bac, ten: m.ten + (save.kho[y] ? ' +' + save.kho[y] : ''), ta: 'Đổi từ ' + TB.MON[x].ten }); }
    if (!L.some(q => q.ma === 'h:' + b)) { // món thứ tư: chưa có thì tặng, và ít nhất bằng bậc món thứ tư của bộ cũ (món cũ vẫn giữ). Mã đã ghi kèm món đó thì để dòng sau trao
      const g = 'h:' + b, bu = buBau(save, b), cu = save.kho['h:' + a] | 0, len = save.kho[g] < cu; if (len) save.kho[g] = cu; if (bu || len) R.push({ hinh: g, bac: 'h', ten: TB.MON[g].ten + (save.kho[g] ? ' +' + save.kho[g] : ''), ta: bu ? 'Tặng kèm cho đủ bộ' : 'Lên bằng bậc ' + TB.MON['h:' + a].ten }); }
    if (mac) { for (const [, y] of C) save.mac[TB.MON[y].o] = y; const g = 'h:' + b; if (Object.hasOwn(save.kho, g)) save.mac[TB.MON[g].o] = g; if (save.char === a) save.char = b; } // đang mặc bộ cũ thì mặc luôn bộ mới, đang chọn tướng cũ thì chuyển sang tướng mới
    save.ma = save.ma.filter(x => !laDau(x, a) && !laDau(x, b)); save.ma.push('DOI' + b.toUpperCase() + mon3(b).map(k => Object.hasOwn(save.kho, k) ? DAU[save.kho[k]] : 'X').join('')); return R;
  }
  function trao(save, L, rnd = Math.random) { // cộng quà vào bản lưu, trả về các dòng để hiện
    const R = []; for (const q of L) {
      if (q.doi) { R.push(...doiBo(save, q.doi, L)); continue; }
      if (q.vang) { save.gold += q.vang; R.push({ hinh: 'coin', ten: q.vang.toLocaleString('vi-VN') + ' vàng', ta: 'Đã cộng vào kho' }); continue; }
      if (q.thiet) { save.thiet = (save.thiet | 0) + q.thiet; R.push({ hinh: 'thiet', ten: q.thiet + ' Huyền Thiết', ta: 'Để nâng báu vật lên +6 trở đi' }); continue; }
      if (q.dh) { save.dh = q.dh; R.push({ hinh: 'k', ten: q.dh, ta: 'Danh hiệu, hiện cạnh tên bạn khi chơi nhóm' }); continue; }
      let ma = q.ma; if (q.bv) { const T = TB.thieu(save.kho), A = T.length ? T : TB.CHUNG; ma = A[Math.floor(rnd() * A.length)]; }
      const m = TB.MON[ma], co = Object.hasOwn(save.kho, ma), cu = co ? save.kho[ma] : -1, lv = q.lv | 0; let ta;
      if (lv > cu) { save.kho[ma] = lv; ta = co ? 'Lên bậc +' + lv : 'Mới, cất trong kho'; } else { const r = TB.nhat(save.kho, ma); if (r.vang) save.gold += r.vang; if (r.thiet) save.thiet = (save.thiet | 0) + r.thiet; ta = r.thiet ? 'Trùng món đã +5, đổi ' + r.thiet + ' Huyền Thiết' : r.vang ? 'Món này đã +5, đổi ' + r.vang + ' vàng' : 'Rèn thêm một bậc'; }
      if (q.khac) save.khac[ma] = q.khac; if (!save.mac[m.o]) { save.mac[m.o] = ma; ta = 'Mới, đã mặc'; }
      R.push({ hinh: ma, bac: m.bac, ten: (q.khac ? '“' + q.khac + '”' : m.ten) + (save.kho[ma] ? ' +' + save.kho[ma] : ''), ta: (q.khac ? m.ten + '. ' : '') + ta });
    } return R;
  }
  const locLuu = r => { const khac = {}; if (r.khac && typeof r.khac === 'object') for (const k in TB.MON) if (Object.hasOwn(r.khac, k)) { const t = loc(r.khac[k], 24); if (t) khac[k] = t; } return { khac, dh: typeof r.dh === 'string' ? loc(r.dh, 24) : '', ma: Array.isArray(r.ma) ? [...new Set(r.ma.filter(x => typeof x === 'string' && /^[A-Z0-9]{4,20}$/.test(x)))].slice(-200) : [] }; };
  // Đăng ký với máy chủ: mỗi tài khoản một lượt mỗi mã. Đã đăng ký mà bản lưu chưa có quà (mất mạng giữa chừng, hoặc dùng bản lưu cũ) thì cho nhận lại. Trả về { loi } hoặc { L }
  async function xin(TK, code, daCo, chan = () => '') { // chan(L): câu báo khi bản lưu chưa đủ điều kiện nhận, hỏi trước khi trừ lượt
    if (code.length < 4) return { loi: 'Mã có ít nhất 4 chữ hoặc số.' }; if (daCo(code)) return { loi: 'Bạn đã nhận mã này rồi.' };
    const F = await TK.tai(), D = F.D, u = F.auth.currentUser && F.auth.currentUser.uid; if (!u) return { loi: 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.' };
    const M = D.doc(F.db, 'ma', code), N = D.doc(F.db, 'ma', code, 'nguoi', u), s = await D.getDoc(M); if (!s.exists()) return { loi: 'Không có mã này. Kiểm tra lại từng chữ.' };
    const d = s.data(), L = doc(d.qua); if (!L) return { loi: 'Mã này cài chưa đúng nên chưa nhận được. Báo cho người tặng, bạn chưa mất lượt.' }; const cb = chan(L); if (cb) return { loi: cb }; if ((await D.getDoc(N)).exists()) return { L };
    if (d.han && d.han.toMillis && d.han.toMillis() <= Date.now()) return { loi: 'Mã này đã hết hạn.' }; if (d.toida !== undefined && (d.da || 0) >= d.toida) return { loi: 'Mã này đã có đủ người nhận.' };
    const b = D.writeBatch(F.db); b.update(M, { da: D.increment(1) }); b.set(N, { luc: D.serverTimestamp() });
    try { await b.commit(); } catch (e) { if (e.code !== 'permission-denied') throw e; return { loi: 'Máy chủ chưa cho nhận mã này: có thể vừa hết lượt hoặc hết hạn.' }; } return { L };
  }
  root.MaQua = { thieuDoi, giuDoi, capDau, doc, trao, sach, locLuu, xin, loc };
})(typeof window !== 'undefined' ? window : globalThis);
