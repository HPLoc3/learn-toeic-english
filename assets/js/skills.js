/* skills.js - the "Ky nang cua ban" tren trang chu: tien do theo Nghe / Noi / Doc / Viet (+ so cau Nhap vai), tong va tung bai.
 * Chi doc tien do da luu (st.ans, st.res), khong ghi gi. Phan thuan compute() nam o window.BSSkills de kiem bang node.
 *  Nghe: cau Nghe-chon (qr) va hoi thoai (conv) da tra loi (st.res)    Noi: cau co diem "sp:" tu 70
 *  Viet: cau co nghia tieng Viet co diem "wr:" tu 85                   Doc: cau hoi bai doc "rd:q1..q3" da tra loi (bai c01-c18)
 *  Nhap vai: so cau "rp:" tu 85 (khong co tong co dinh, chi dem) */
(function () {
  "use strict";
  var SPEAK_PASS = 70, WRITE_PASS = 85;

  function lines(u) {
    var out = [];
    (u.sentences || []).forEach(function (s, i) { if (s && s.en) out.push({ id: "s:" + (s.id || i), vi: !!s.vi }); });
    (u.phrases || []).forEach(function (p, i) { if (p && p.en) out.push({ id: "p:" + (p.id || i), vi: !!p.vi }); });
    return out;
  }
  function num(v) { return typeof v === "string" && /^\d{1,3}$/.test(v) ? Number(v) : -1; }

  /* u: du lieu bai; ans, res: st.ans, st.res. Tra ve {listen, speak, read, write: {done,total}, role: so cau} */
  function compute(u, ans, res) {
    ans = ans || {}; res = res || {};
    var r = { listen: { done: 0, total: 0 }, speak: { done: 0, total: 0 }, read: { done: 0, total: 0 }, write: { done: 0, total: 0 }, role: 0 };
    (u.exercises || []).forEach(function (ex) {
      var qs = [];
      if (ex.type === "qr") qs = ex.items || [];
      else if (ex.type === "conv") (ex.sets || []).forEach(function (se) { qs = qs.concat(se.questions || []); });
      qs.forEach(function (q) { r.listen.total++; if (q && res[q.id] !== undefined) r.listen.done++; });
    });
    lines(u).forEach(function (l) {
      r.speak.total++; if (num(ans["sp:" + l.id]) >= SPEAK_PASS) r.speak.done++;
      if (l.vi) { r.write.total++; if (num(ans["wr:" + l.id]) >= WRITE_PASS) r.write.done++; }
    });
    if (/^c\d\d$/.test(u.id || "")) {
      ["q1", "q2", "q3"].forEach(function (q) { r.read.total++; if (/^[ABC]$/.test(ans["rd:" + q])) r.read.done++; });
    }
    Object.keys(ans).forEach(function (k) { if (/^rp:/.test(k) && num(ans[k]) >= WRITE_PASS) r.role++; });
    return r;
  }

  var KINDS = [["listen", "Nghe"], ["speak", "Nói"], ["read", "Đọc"], ["write", "Viết"]];
  function pct(x) { return x.total ? Math.round(100 * x.done / x.total) : 0; }

  /* gop nhieu bai: units = [{id, r}] -> tong tung ky nang */
  function total(list) {
    var t = { listen: { done: 0, total: 0 }, speak: { done: 0, total: 0 }, read: { done: 0, total: 0 }, write: { done: 0, total: 0 }, role: 0 };
    list.forEach(function (x) { KINDS.forEach(function (k) { t[k[0]].done += x.r[k[0]].done; t[k[0]].total += x.r[k[0]].total; }); t.role += x.r.role; });
    return t;
  }

  window.BSSkills = { compute: compute, total: total, pct: pct, KINDS: KINDS };

  var BS = window.BS;
  if (!BS || !BS.el) return;
  var el = BS.el;

  /* root: <section id="skills-card">; cat: window.BS_CATALOG */
  BS.renderSkills = function (root, cat) {
    if (!root || !cat || !Array.isArray(cat.parts)) return;
    var list = [];
    cat.parts.forEach(function (p) {
      (p.units || []).forEach(function (un) {
        var u = window.BS_UNITS && window.BS_UNITS[un.id];
        if (un.available && u) { var st = BS.unit(un.id); list.push({ id: un.id, no: u.unitNo, title: u.title_vi, r: compute(u, st.ans, st.res) }); }
      });
    });
    root.textContent = "";
    if (!list.length) { root.hidden = true; return; }
    var t = total(list);
    root.hidden = false;
    root.appendChild(el("h2", { text: "Kỹ năng của bạn" }));
    var rows = el("ul", { class: "sk-rows" });
    KINDS.forEach(function (k) {
      var x = t[k[0]], p = pct(x);
      rows.appendChild(el("li", { class: "sk-row" }, [
        el("span", { class: "sk-name", text: k[1] }),
        BS.bar(p, "Tiến độ " + k[1]),
        el("span", { class: "sk-num", text: x.done + "/" + x.total })
      ]));
    });
    root.appendChild(rows);
    if (t.role) root.appendChild(el("p", { class: "muted", text: "Nhập vai: bạn đã đạt " + t.role + " câu." }));
    root.appendChild(el("p", { class: "muted sk-note", text: "Nghe: câu hỏi nghe đã làm. Nói: câu đọc từ 70%. Đọc: câu hỏi bài đọc đã trả lời. Viết: câu gõ từ 85%." }));
    var tb = el("tbody");
    list.forEach(function (x) {
      var cells = [el("th", { scope: "row", class: "sk-unit" }, [el("a", { href: "unit.html?u=" + encodeURIComponent(x.id), text: "Bài " + x.no })])];
      KINDS.forEach(function (k) { cells.push(el("td", { text: x.r[k[0]].total ? pct(x.r[k[0]]) + "%" : "-" })); });
      tb.appendChild(el("tr", {}, cells));
    });
    root.appendChild(el("details", { class: "fold" }, [
      el("summary", { text: "Xem từng bài" }),
      el("div", { class: "sk-scroll" }, [el("table", { class: "sk-table" }, [
        el("thead", {}, [el("tr", {}, [el("th", { text: "Bài" }), el("th", { text: "Nghe" }), el("th", { text: "Nói" }), el("th", { text: "Đọc" }), el("th", { text: "Viết" })])]),
        tb
      ])])
    ]));
  };
})();
