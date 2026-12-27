// Mã nhận quà. Bạn tạo mã trên trang Firebase: ma/{MÃ} = { qua: câu viết tay, toida?: số lượt, han?: ngày hết hạn }; trò chơi tự thêm da (số lượt đã nhận) và ma/{MÃ}/nguoi/{uid}.
// Câu quà, mỗi món cách nhau dấu ";":  5000 vàng; 20 huyền thiết; Thanh Công Bảo Kiếm +3; Lục Cẩm Chiến Bào khắc Áo của Nam; danh hiệu Chiến Thần; báu vật ngẫu nhiên; bộ Giang Đông Mãnh Hổ (đủ bốn món bộ riêng của một tướng, rèn sẵn +5)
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
      else { const [mon, ...kh] = s.split(/\s+khắc\s+/i), q = /^(.*?)(?:\s*\+\s*(10|\d))?$/.exec(mon.trim()), ma = TB.la(q[1]) ? q[1] : TEN[khongDau(q[1])], khac = loc(kh.join(' khắc '), 24); if (!ma || (kh.length && !khac) || +(q[2] || 0) > TB.tran(TB.MON[ma])) return null; L.push({ ma, lv: +(q[2] || 0), khac }); }
    } return L.length ? L : null;
  }
  function trao(save, L, rnd = Math.random) { // cộng quà vào bản lưu, trả về các dòng để hiện
    const R = []; for (const q of L) {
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
  async function xin(TK, code, daCo) {
    if (code.length < 4) return { loi: 'Mã có ít nhất 4 chữ hoặc số.' }; if (daCo(code)) return { loi: 'Bạn đã nhận mã này rồi.' };
    const F = await TK.tai(), D = F.D, u = F.auth.currentUser && F.auth.currentUser.uid; if (!u) return { loi: 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.' };
    const M = D.doc(F.db, 'ma', code), N = D.doc(F.db, 'ma', code, 'nguoi', u), s = await D.getDoc(M); if (!s.exists()) return { loi: 'Không có mã này. Kiểm tra lại từng chữ.' };
    const d = s.data(), L = doc(d.qua); if (!L) return { loi: 'Mã này cài chưa đúng nên chưa nhận được. Báo cho người tặng, bạn chưa mất lượt.' }; if ((await D.getDoc(N)).exists()) return { L };
    if (d.han && d.han.toMillis && d.han.toMillis() <= Date.now()) return { loi: 'Mã này đã hết hạn.' }; if (d.toida !== undefined && (d.da || 0) >= d.toida) return { loi: 'Mã này đã có đủ người nhận.' };
    const b = D.writeBatch(F.db); b.update(M, { da: D.increment(1) }); b.set(N, { luc: D.serverTimestamp() });
    try { await b.commit(); } catch (e) { if (e.code !== 'permission-denied') throw e; return { loi: 'Máy chủ chưa cho nhận mã này: có thể vừa hết lượt hoặc hết hạn.' }; } return { L };
  }
  root.MaQua = { doc, trao, sach, locLuu, xin, loc };
})(typeof window !== 'undefined' ? window : globalThis);
