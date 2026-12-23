/* write.js - tab Luyen viet: doc nghia tieng Viet, tu go cau tieng Anh, so voi cau mau theo tung tu.
 * Khong ghi gi ngoai tien do: st.ans["wr:" + id] = diem tot nhat ("0".."100", chuoi); +5 XP mot lan/cau khi dat tu 85 tro len
 * va chua xem dap an truoc khi kiem. Cau da go khong duoc luu.
 * Phan thuan (cham diem) nam o window.BSWrite de kiem bang node; dung chung ham so khop tu cua window.BSSpeak (speak.js tai truoc). */
(function () {
  "use strict";
  var PASS = 85;

  /* check(typed, target) -> {pct, marks:[{w,ok,skip}] theo cau mau, extra:[tu thua], exact}
   * Diem = so tu khop dung thu tu / max(so tu mau, so tu da go): go thua tu cung bi tru diem. */
  function check(typed, target) {
    var S = window.BSSpeak;
    var r = S.score(typed, target), a = S.words(typed), b = S.words(target);
    var hit = r.marks.filter(function (m) { return !m.skip && m.ok; }).length;
    var den = Math.max(a.length, b.length);
    var extra = r.heard.filter(function (h) { return !h.ok; }).map(function (h) { return h.w; });
    return { pct: den ? Math.round(100 * hit / den) : 0, marks: r.marks, extra: extra, exact: a.length === b.length && hit === b.length };
  }

  /* goi y: chu cai dau cua tung tu, vd "I like tea." -> "I l___ t__." */
  function hint(target, level) {
    return String(target).split(/\s+/).filter(function (w) { return w; }).map(function (w, i) {
      if (level >= 2 && i === 0) return w;
      return w.replace(/[A-Za-z0-9]+/, function (m) { return m.charAt(0) + new Array(m.length).join("_"); });
    }).join(" ");
  }

  window.BSWrite = { check: check, hint: hint, PASS: PASS };

  var BS = window.BS;
  if (!BS || !BS.render) return;
  var el = BS.el;

  function collect(u) {
    var out = [];
    (u.sentences || []).forEach(function (s, i) { if (s && s.en && s.vi) out.push({ id: "s:" + (s.id || i), en: s.en, vi: s.vi, group: "Câu mẫu" }); });
    (u.phrases || []).forEach(function (p, i) { if (p && p.en && p.vi) out.push({ id: "p:" + (p.id || i), en: p.en, vi: p.vi, group: "Cụm từ thường gặp" }); });
    return out;
  }

  BS.render.write = function (u, root) {
    var st = BS.unit(u.id);
    var items = collect(u);
    root.appendChild(el("h2", { text: "Luyện viết" }));
    root.appendChild(el("p", { text: "Đọc nghĩa tiếng Việt rồi gõ câu tiếng Anh. Bấm Kiểm tra để so với câu mẫu từng từ. Không cần nhớ hoa thường hay dấu câu." }));
    root.appendChild(el("p", { class: "muted", text: "Câu bạn gõ chỉ nằm trong trang này, không được lưu hay gửi đi. Chỉ điểm tốt nhất của mỗi câu được lưu." }));
    if (!items.length) { root.appendChild(el("p", { text: "Chưa có câu để luyện viết." })); return; }

    var live = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
    root.appendChild(live);
    var group = null;
    var list = el("ul", { class: "list card wr-list" });
    items.forEach(function (it, n) {
      if (it.group !== group) { group = it.group; list.appendChild(el("li", { class: "sp-group" }, [el("h3", { text: group })])); }
      list.appendChild(card(it, n));
    });
    root.appendChild(list);

    function card(it, n) {
      var key = "wr:" + it.id;
      var prev = st.ans[key];
      var best0 = typeof prev === "string" && /^\d{1,3}$/.test(prev) ? Number(prev) : null;
      var inputId = "wr-in-" + n;
      var peeked = false, hintLevel = 0;
      var input = el("input", { type: "text", id: inputId, class: "wr-input", lang: "en", autocapitalize: "none", autocomplete: "off", autocorrect: "off", spellcheck: "false", placeholder: "Gõ câu tiếng Anh..." });
      var label = el("label", { class: "wr-vi", for: inputId }, [it.vi]);
      var bestTag = el("span", { class: "sp-best", text: best0 === null ? "" : "Tốt nhất: " + best0 + "%" });
      var hintBox = el("p", { class: "muted wr-hint", lang: "en", hidden: true });
      var result = el("div", { class: "sp-result", "aria-live": "polite" });

      function showAnswer() {
        result.appendChild(el("p", { class: "en", lang: "en" }, [el("strong", { text: "Câu mẫu: " }), it.en]));
        result.appendChild(el("button", { type: "button", class: "btn btn-speak", "aria-label": "Nghe câu mẫu: " + it.en, onclick: function () { BS.speak(it.en, 0.9); } }, [BS.icon("say"), " Nghe mẫu"]));
      }
      function doCheck() {
        var typed = input.value.trim();
        result.textContent = "";
        if (!typed) { result.appendChild(el("p", { class: "muted", text: "Bạn chưa gõ gì. Thử gõ câu tiếng Anh nhé." })); input.focus(); return; }
        var r = check(typed, it.en), ok = r.pct >= PASS;
        result.appendChild(el("p", { class: "sp-score " + (ok ? "sp-ok" : "sp-low") }, [(r.exact ? "Chính xác! " : ok ? "Gần đúng! " : "Thử lại nhé. ") + r.pct + "%"]));
        if (!r.exact) {
          result.appendChild(el("p", { class: "en sp-marks", lang: "en" }, r.marks.map(function (m, i) {
            return el("span", { class: m.skip || m.ok ? "sp-w" : "sp-w sp-miss" }, [m.w + (i < r.marks.length - 1 ? " " : "")]);
          })));
          if (r.extra.length) result.appendChild(el("p", { class: "muted" }, ["Từ thừa hoặc sai: ", el("span", { lang: "en", text: r.extra.join(", ") })]));
          result.appendChild(el("p", { class: "muted", text: "Từ gạch chân là từ còn thiếu hoặc sai so với câu mẫu." }));
        }
        live.textContent = "Kết quả " + r.pct + " phần trăm.";
        if (ok) showAnswer();
        if (best0 === null || r.pct > best0) { best0 = r.pct; st.ans[key] = String(r.pct); bestTag.textContent = "Tốt nhất: " + r.pct + "%"; BS.save(); }
        if (ok && !peeked) BS.addXP(5, { once: u.id + ":wr:" + it.id.replace(/[^A-Za-z0-9_.-]/g, "_").slice(0, 40) });
      }
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doCheck(); } });
      var checkB = el("button", { type: "button", class: "btn btn-primary", text: "Kiểm tra", onclick: doCheck });
      var hintB = el("button", { type: "button", class: "btn", text: "Gợi ý", onclick: function () {
        peeked = true; hintLevel = Math.min(hintLevel + 1, 2);
        hintBox.hidden = false; hintBox.textContent = "Gợi ý: " + hint(it.en, hintLevel);
        live.textContent = hintBox.textContent;
      } });
      var showB = el("button", { type: "button", class: "btn", text: "Xem đáp án", onclick: function () { peeked = true; result.textContent = ""; showAnswer(); } });
      return el("li", { class: "ex wr-card" }, [label, input, el("div", { class: "row sp-btns" }, [checkB, hintB, showB]), hintBox, bestTag, result]);
    }
  };
})();
