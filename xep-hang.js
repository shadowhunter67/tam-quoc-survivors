// Bảng xếp hạng trận 5. Ai cũng xem được; muốn có tên thì đăng nhập Google và tự chọn tên hiện ra.
// Mỗi người một dòng ở bxh/{bảng}/nguoi/{uid}, bảng = kiểu-kỳ: kiểu don, nhom (donqn là bảng cũ của người dùng quân nhu, đã gộp vào don từ 27/12/2026, cờ qn vẫn ghi ở từng dòng); kỳ moi (mọi lúc) hoặc t{tuần}. Luật ở firestore.rules.
(function () {
  'use strict';
  const KHOA = 'tst-xh', TOP = 30, KIEU = { don: 'Đơn', nhom: 'Nhóm' };
  const tuan = (ms = Date.now()) => Math.floor((ms - 320400000) / 604800000); // tuần đổi lúc 0 giờ thứ Hai, giờ Việt Nam; trùng công thức trong firestore.rules
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), so = x => Math.max(0, Math.floor(+x) || 0);
  const locTen = v => [...String(v).replace(/[\p{C}<>\\"]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 16).join('').trim();

  // H = { mangCo(): hàm uid -> cờ của phe thắng tuần trước (hai-phe.js), TK, overlay(html), dong(d): ô tướng, fmt(giây), ten(mã tướng), docTen(), ghiTen(tên) }
  window.XepHang = H => {
    const TK = H.TK, $ = i => document.getElementById(i), nhoXH = () => { try { return JSON.parse(localStorage.getItem(KHOA)) || {}; } catch (e) { return {}; } }, ghiXH = o => { try { localStorage.setItem(KHOA, JSON.stringify(o)); } catch (e) { /* trình duyệt chặn lưu */ } };
    // nhớ bảng đã tải 10 phút, kể cả khi tải lại trang, để đỡ tốn lượt đọc miễn phí. Chính mình vừa ghi thành tích hay đổi tên thì tải lại ngay
    const NHO = 'tst-xh-nho', HAN = 600000, cache = (() => { try { return JSON.parse(localStorage.getItem(NHO)) || {}; } catch (e) { return {}; } })(), con = c => !!c && Date.now() >= c.luc && Date.now() - c.luc < HAN;
    const cat = () => { for (const k in cache) if (!con(cache[k])) delete cache[k]; try { localStorage.setItem(NHO, JSON.stringify(cache)); } catch (e) { /* trình duyệt chặn lưu: chỉ nhớ tới khi đóng trang */ } }, bo = b => { delete cache[b]; cat(); };
    let kieu = 'don', ky = 'tuan', ve = null, dangGui = null, lanGui = -1e9, loiGui = '', suaTen = false, lan = 0;
    const bang = (k, y) => k + '-' + (y === 'moi' ? 'moi' : 't' + tuan()), coTen = () => !!nhoXH().bat && TK.co;
    const cho = () => nhoXH().cho || {};
    function nop(kq) { // hết một trận 5: giữ thành tích tốt nhất chưa gửi của từng bảng, gửi được thì gửi luôn
      if (!(kq.t >= 60)) return null; const o = nhoXH(); o.cho = o.cho || {}; const k = kq.nhom ? 'nhom' : 'don';
      for (const y of ['moi', 'tuan']) { const b = bang(k, y); if (!(o.cho[b] && o.cho[b].t >= kq.t)) o.cho[b] = { t: so(kq.t), trum: so(kq.trum), tuong: kq.tuong, cap: so(kq.cap), n: Math.max(1, so(kq.n)), qn: !!kq.qn, ...(kq.ct ? { ct: kq.ct.map(so) } : {}) }; }
      ghiXH(o); kieu = k; return coTen() ? gui(true) : null;
    }
    const chieu = (F, b, u) => F.D.doc(F.db, 'bxh', b, 'nguoi', u);
    function gui(gap, tenMoi) { // gửi mọi thành tích đang chờ; trả về số bảng vừa lên hạng tốt hơn
      if (dangGui) return dangGui.then(() => gui(gap, tenMoi)); if (!coTen() || (!gap && performance.now() - lanGui < 30000) || (!tenMoi && nhoXH().gop && !Object.keys(cho()).length)) return Promise.resolve(0);
      lanGui = performance.now(); loiGui = '';
      return dangGui = (async () => {
        let moi = 0; const F = await TK.tai(), u = F.auth.currentUser && F.auth.currentUser.uid; if (!u) return 0; const ten = locTen(H.docTen()) || 'Người chơi';
        if (!nhoXH().gop) { // một lần: đưa thành tích ở bảng Đơn + quân nhu cũ sang bảng Đơn
          const o = nhoXH(), them = (b, d) => { o.cho = o.cho || {}; if (!(o.cho[b] && o.cho[b].t >= d.t)) o.cho[b] = { t: so(d.t), trum: so(d.trum), tuong: d.tuong, cap: so(d.cap), n: Math.max(1, so(d.n)), qn: true, ...(Array.isArray(d.ct) ? { ct: d.ct.map(so) } : {}) }; };
          for (const y of ['moi', 'tuan']) { const s = await F.D.getDoc(chieu(F, bang('donqn', y), u)); if (s.exists()) them(bang('don', y), s.data()); }
          for (const b in o.cho || {}) if (b.startsWith('donqn-')) { them('don-' + b.slice(6), o.cho[b]); delete o.cho[b]; } o.gop = 1; ghiXH(o);
        }
        const L = new Set(Object.keys(cho())); if (tenMoi) for (const k in KIEU) for (const y of ['moi', 'tuan']) L.add(bang(k, y));
        for (const b of L) {
          const d = cho()[b]; if (!b.endsWith('-moi') && !b.endsWith('-t' + tuan())) { xong(b, d); continue; } // tuần đã qua
          const s = await F.D.getDoc(chieu(F, b, u)), cu = s.exists() ? s.data() : null, hon = d && (!cu || d.t > cu.t);
          if (hon || (cu && cu.ten !== ten)) { const x = hon ? d : cu; const gio = F.D.serverTimestamp(), dat = (luc, ct = x.ct) => F.D.setDoc(chieu(F, b, u), { ten, t: x.t, trum: x.trum, tuong: x.tuong, cap: x.cap, n: x.n, qn: x.qn, luc, ...(ct ? { ct } : {}) });
            if (hon) await dat(gio).catch(async e => { for (const n of [6, 5, 0]) { if (!x.ct || x.ct.length <= n || e.code !== 'permission-denied') continue; try { return await dat(gio, n ? x.ct.slice(0, n) : null); } catch (l) { e = l; } } throw e; }); /* luật cũ trên máy chủ chưa nhận đủ số thống kê thì bớt dần, ghi phần còn lại */ else await dat(cu.luc).catch(() => dat(gio)); /* chỉ đổi tên: giữ ngày lập thành tích, luật cũ trên máy chủ không cho thì đành ghi giờ mới */ bo(b); if (hon) moi++; }
          xong(b, d);
        }
        return moi;
      })().catch(e => { console.warn('Bảng xếp hạng', e); loiGui = 'Chưa ghi được lên bảng. Thành tích được giữ trên máy này, lần sau sẽ tự gửi lại.' + (e.code ? ' (' + e.code + ')' : ''); return -1; }).finally(() => { dangGui = null; });
    }
    function xong(b, d) { const o = nhoXH(); if (d && o.cho && o.cho[b] && o.cho[b].t === d.t) { delete o.cho[b]; ghiXH(o); } }
    async function lay(b) { // bảng xem trong 10 phút gần đây, cùng tài khoản, thì không tải lại
      const F = await TK.tai(), D = F.D, u = F.auth.currentUser && F.auth.currentUser.uid || '', c = cache[b]; if (con(c) && c.u === u) return c;
      const q = await D.getDocs(D.query(D.collection(F.db, 'bxh', b, 'nguoi'), D.orderBy('t', 'desc'), D.limit(TOP))), gon = d => Object.assign({}, d, { luc: d.luc && d.luc.toMillis ? d.luc.toMillis() : 0 }), r = q.docs.map(x => Object.assign(gon(x.data()), { toi: x.id === u, id: x.id }));
      let toi = null; if (u && r.length >= TOP && !r.some(x => x.toi)) { const s = await D.getDoc(chieu(F, b, u)); if (s.exists()) toi = gon(s.data()); }
      cache[b] = { luc: Date.now(), u, r, toi }; cat(); return cache[b];
    }
    const ngay = l => { const d = l ? new Date(l) : null, h = x => String(x).padStart(2, '0'); return d ? `${h(d.getHours())}:${h(d.getMinutes())}, ${h(d.getDate())}/${h(d.getMonth() + 1)}/${d.getFullYear()}` : ''; }; // lúc thành tích được ghi lên bảng
    const ctiet = d => Array.isArray(d.ct) && d.ct.length >= 5 ? Sim.TEN_TK.slice(0, d.n > 1 ? 7 : 6).map((t, i) => `<span><small>${t}</small><b>${i < d.ct.length ? Sim.soGon(so(d.ct[i])) : '-'}</b></span>`).join('') : '<small>Thành tích này chưa có thống kê, vì được ghi trước khi trò chơi biết đếm.</small>';
    const st = d => Array.isArray(d.ct) ? so(d.ct[0]) : -1, xep = r => r.slice().sort((a, b) => b.t - a.t || st(b) - st(a)); // trụ bằng giờ (cùng đội): ai gây nhiều sát thương hơn đứng trên
    let coThang = () => ''; const hang = (d, i) => `<li class="${d.toi ? 'toi' : ''}" role="button" tabindex="0" aria-expanded="false"><i class="h${i}">${i || ''}</i>${H.mat(d.tuong)}<span><b>${esc(locTen(d.ten) || 'Người chơi')}${coThang(d.id)}</b><small>${esc(H.ten(d.tuong))} · Cấp ${so(d.cap)}${d.n > 1 ? ' · ' + so(d.n) + ' người' : d.qn ? ' · có quân nhu' : ''}</small>${ngay(d.luc) ? `<small class="luc">Lúc ${ngay(d.luc)}</small>` : ''}</span><span class="kq"><b>${H.fmt(so(d.t))}</b><small>${so(d.trum)} trùm</small></span><div class="xct${d.n > 1 ? ' x7' : ''}" hidden>${ctiet(d)}</div></li>`;
    function mo(quay) { if (quay) ve = quay; suaTen = false; veBang(); }
    function veBang() {
      const L = ++lan, b = bang(kieu, ky), co = coTen(), nut = (a, k, v, t) => `<button class="opt" data-${a}="${k}" aria-pressed="${k === v}"><b>${t}</b></button>`;
      H.overlay(`<h2>Bảng xếp hạng trận 5</h2><div class="opts xh2">${nut('y', 'tuan', ky, 'Tuần này')}${nut('y', 'moi', ky, 'Mọi lúc')}</div><div class="opts xh3">${Object.entries(KIEU).map(([k, t]) => nut('k', k, kieu, t)).join('')}</div>
        <ol class="xh" id="xhL"><li class="tr">Đang tải...</li></ol><p class="got" id="xhT" role="status">${esc(loiGui)}</p>
        ${co && !suaTen ? `<p class="phu">Tên bạn dùng để lên bảng: <b>${esc(locTen(H.docTen()) || 'Người chơi')}</b> <button class="lk" id="xhS">Đổi tên</button></p>` : `<div class="xhf"><label>Tên hiện trên bảng <input id="xhN" maxlength="16" value="${esc(H.docTen())}" placeholder="Tối đa 16 chữ"></label><button class="go" id="xhG">${co ? 'Lưu tên' : 'Ghi tên lên bảng'}</button></div>${co ? '' : `<p class="phu">${TK.co ? '' : 'Bấm vào sẽ mở đăng nhập Google. '}Mọi người chỉ thấy tên bạn nhập, tướng, cấp và thành tích, không thấy email.</p>`}`}
        <p class="phu">Bấm vào một người để xem sát thương gây ra, sát thương chịu, quái hạ, nam châm, số lần nằm xuống và số lần cứu đồng đội. Xếp theo thời gian trụ được, bằng giờ thì ai gây nhiều sát thương hơn đứng trên. ${ky === 'tuan' ? 'Bảng tuần làm mới lúc 0 giờ thứ Hai.' : ''} Thành tích của người khác cập nhật 10 phút một lần.</p><div class="row"><button class="alt" id="xhV">Quay lại</button></div>`);
      const box = $('box'); box.querySelectorAll('[data-y]').forEach(x => x.onclick = () => { ky = x.dataset.y; veBang(); }); box.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { kieu = x.dataset.k; veBang(); });
      $('xhV').onclick = () => { lan++; loiGui = ''; ve(); }; if ($('xhS')) $('xhS').onclick = () => { suaTen = true; veBang(); $('xhN').focus(); }; if ($('xhG')) $('xhG').onclick = ghiTen;
      const con = () => L === lan && $('xhL'), bat = e => { const l = e.target.closest('li[role]'); if (!l) return; const d = l.querySelector('.xct'); d.hidden = !d.hidden; l.setAttribute('aria-expanded', !d.hidden); if (!d.hidden) l.scrollIntoView({ block: 'nearest' }); };
      $('xhL').onclick = bat; $('xhL').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); bat(e); } };
      Promise.all([lay(b), H.mangCo ? H.mangCo() : coThang]).then(([{ r, toi }, f]) => { coThang = f; if (con()) { $('xhL').innerHTML = (xep(r).map((d, i) => hang(d, i + 1)).join('') || `<li class="tr">Chưa có ai. Trụ từ 1 phút trong trận 5 là lên được bảng.</li>`) + (toi ? `<li class="tr">Bạn đang ngoài ${TOP} người đầu:</li>` + hang(Object.assign({}, toi, { toi: true }), 0) : ''); if (co && !loiGui && !toi && !r.some(x => x.toi) && !cho()[b]) $('xhT').textContent = 'Bảng này chưa có thành tích của bạn. Đánh trận 5 từ 1 phút trở lên là tự ghi vào đây, các trận trước khi có bảng xếp hạng không tính.'; } }, e => { console.warn('Bảng xếp hạng', e); if (con()) $('xhL').innerHTML = '<li class="tr">Chưa tải được bảng. Kiểm tra mạng rồi mở lại.</li>'; });
      if (co && (!nhoXH().gop || Object.keys(cho()).length)) gui().then(n => { if (n > 0 && con()) veBang(); });
    }
    async function ghiTen() {
      const t = locTen($('xhN').value), bao = m => { if ($('xhT')) $('xhT').textContent = m; }, L = lan; if (!t) { bao('Hãy nhập tên trước.'); $('xhN').focus(); return; }
      H.ghiTen(t); $('xhG').disabled = true;
      if (!TK.co) { const l = await TK.vao(); if (!TK.co) { if (L === lan && $('xhG')) { $('xhG').disabled = false; bao(l || 'Chưa đăng nhập nên chưa ghi tên được.'); } return; } }
      const o = nhoXH(); o.bat = 1; ghiXH(o); bao('Đang ghi...'); await gui(true, true); for (const k in cache) delete cache[k]; cat(); if (L === lan) { suaTen = false; veBang(); }
    }
    return { mo, nop, gui: () => gui(), coTen, tuan, locTen, esc };
  };
})();
