/* reading.js - tab Doc hieu: bai doc ngan (data/<id>-read.js) + 3 cau hoi chon A-C, co giai thich tieng Viet.
 * Luu: st.ans["rd:" + qid] = "A"|"B"|"C" (lua chon gan nhat); +5 XP mot lan/cau khi chon dung o lan dau; +10 XP mot lan khi dung ca bai ngay lan dau.
 * Phan thuan (kiem du lieu bai doc) nam o window.BSReading de kiem bang node. */
(function () {
  "use strict";
  var LET = ["A", "B", "C"];

  function words(s) { return String(s || "").split(/\s+/).filter(function (w) { return w; }).length; }

  /* tra ve mang loi (rong = hop le) */
  function validate(r) {
    var errs = [];
    function bad(m) { errs.push(m); }
    if (!r || typeof r !== "object") return ["không phải object"];
    if (!r.title || !r.title.en || !r.title.vi) bad("thiếu title.en/vi");
    var ps = Array.isArray(r.paras) ? r.paras : [];
    if (ps.length < 2 || ps.length > 4) bad("paras phải có 2-4 đoạn");
    var n = 0;
    ps.forEach(function (p, i) { if (!p || !p.en || !p.vi) bad("paras[" + i + "] thiếu en/vi"); else n += words(p.en); });
    if (n < 50 || n > 90) bad("bài đọc " + n + " từ, cần 50-90");
    var qs = Array.isArray(r.questions) ? r.questions : [];
    if (qs.length !== 3) bad("cần đúng 3 câu hỏi");
    qs.forEach(function (q, i) {
      var w = "questions[" + i + "]";
      if (!q || q.id !== "q" + (i + 1)) bad(w + ": id phải là q" + (i + 1));
      if (!q || !q.q || !q.q.en || !q.q.vi) bad(w + ": thiếu q.en/vi");
      var os = q && Array.isArray(q.options) ? q.options : [];
      if (os.length !== 3 || os.some(function (o, k) { return !o || o.label !== LET[k] || !o.en; })) bad(w + ": cần 3 đáp án A, B, C có chữ");
      if (!q || LET.indexOf(q.answer) < 0) bad(w + ": answer phải là A, B hoặc C");
      if (!q || !q.explain_vi) bad(w + ": thiếu explain_vi");
    });
    return errs;
  }

  window.BSReading = { validate: validate, LET: LET };

  var BS = window.BS;
  if (!BS || !BS.render) return;
  var el = BS.el;

  function loadRead(id, cb) {
    if (window.BS_READS && window.BS_READS[id]) { setTimeout(function () { cb(window.BS_READS[id]); }, 0); return; }
    var s = document.createElement("script"), done = false;
    function end(ok) { if (done) return; done = true; cb(ok && window.BS_READS && window.BS_READS[id] ? window.BS_READS[id] : null); }
    s.src = "data/" + id + "-read.js";
    s.onload = function () { end(true); };
    s.onerror = function () { end(false); };
    document.head.appendChild(s);
    setTimeout(function () { end(false); }, 10000);
  }

  BS.render.reading = function (u, root) {
    var st = BS.unit(u.id);
    root.appendChild(el("h2", { text: "Đọc hiểu" }));
    var stage = el("div", { class: "rd2-stage" });
    root.appendChild(stage);
    stage.appendChild(el("p", { class: "muted", role: "status", text: "Đang tải bài đọc..." }));
    loadRead(u.id, function (r) {
      stage.textContent = "";
      if (!r || validate(r).length) { stage.appendChild(el("p", { class: "card", role: "status", text: "Bài đọc của bài này sắp ra mắt." })); return; }
      show(r);
    });

    function show(r) {
      var live = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
      stage.appendChild(live);
      stage.appendChild(el("p", { text: "Đọc bài ngắn rồi trả lời 3 câu hỏi. Bấm một đáp án để xem đúng hay sai và lời giải thích." }));
      var showVi = false;
      var card = el("article", { class: "card rd2-passage", "aria-labelledby": "rd2-title" });
      card.appendChild(el("h3", { id: "rd2-title", lang: "en", text: r.title.en }));
      var viEls = [];
      r.paras.forEach(function (p) {
        card.appendChild(el("p", { class: "en rd2-en", lang: "en" }, [p.en]));
        var v = el("p", { class: "muted rd2-vi", hidden: true, text: p.vi });
        viEls.push(v); card.appendChild(v);
      });
      var tog = el("button", { type: "button", class: "btn", "aria-pressed": "false", text: "Hiện nghĩa tiếng Việt", onclick: function () {
        showVi = !showVi; tog.setAttribute("aria-pressed", showVi ? "true" : "false");
        tog.textContent = showVi ? "Ẩn nghĩa tiếng Việt" : "Hiện nghĩa tiếng Việt";
        viEls.forEach(function (v) { v.hidden = !showVi; });
      } });
      var listen = el("button", { type: "button", class: "btn btn-speak", "aria-label": "Nghe cả bài đọc", onclick: function () {
        BS.speak(r.paras.map(function (p) { return p.en; }).join(" "), { rate: 0.85 });
      } }, [BS.icon("say"), " Nghe cả bài"]);
      card.appendChild(el("div", { class: "row" }, [listen, tog]));
      stage.appendChild(card);

      var qList = el("ol", { class: "rd2-qs" });
      var summary = el("div", { class: "card rd2-sum", "aria-live": "polite" });
      var firstTry = {};
      stage.appendChild(qList);
      stage.appendChild(summary);
      r.questions.forEach(function (q) { qList.appendChild(qCard(q)); });
      updateSum();

      function qCard(q) {
        var key = "rd:" + q.id;
        var li = el("li", { class: "ex rd2-q" });
        var fb = el("div", { class: "rd2-fb", "aria-live": "polite" });
        var btns = [];
        li.appendChild(el("p", { class: "en", lang: "en" }, [el("strong", { text: q.q.en })]));
        li.appendChild(el("p", { class: "muted", text: q.q.vi }));
        var box = el("div", { class: "rd2-opts" });
        q.options.forEach(function (o) {
          var b = el("button", { type: "button", class: "btn opt rd2-opt", lang: "en", onclick: function () { choose(o.label, true); } }, [el("strong", { text: o.label + ". " }), o.en]);
          btns.push({ b: b, l: o.label }); box.appendChild(b);
        });
        li.appendChild(box); li.appendChild(fb);
        function choose(l, fresh) {
          var right = l === q.answer;
          btns.forEach(function (x) {
            x.b.className = "btn opt rd2-opt" + (x.l === q.answer ? " rd2-right" : x.l === l ? " rd2-wrong" : "");
            x.b.setAttribute("aria-pressed", x.l === l ? "true" : "false");
          });
          fb.textContent = "";
          fb.appendChild(el("p", { class: right ? "sp-ok" : "sp-low", text: right ? "Đúng rồi!" : "Chưa đúng, đáp án là " + q.answer + "." }));
          fb.appendChild(el("p", { class: "muted", text: q.explain_vi }));
          if (fresh) {
            if (firstTry[q.id] === undefined) {
              firstTry[q.id] = right;
              if (right) BS.addXP(5, { once: u.id + ":rd:" + q.id });
            }
            st.ans[key] = l; BS.save();
            live.textContent = right ? "Đúng rồi." : "Chưa đúng.";
            updateSum();
          }
        }
        var prev = st.ans[key];
        if (LET.indexOf(prev) >= 0) { choose(prev, false); firstTry[q.id] = prev === q.answer; }
        return li;
      }
      function updateSum() {
        var done = r.questions.filter(function (q) { return LET.indexOf(st.ans["rd:" + q.id]) >= 0; }).length;
        var right = r.questions.filter(function (q) { return st.ans["rd:" + q.id] === q.answer; }).length;
        summary.textContent = "";
        if (!done) { summary.hidden = true; return; }
        summary.hidden = false;
        summary.appendChild(el("p", { text: "Đã trả lời " + done + "/" + r.questions.length + " câu, đúng " + right + "." }));
        if (done === r.questions.length) {
          if (right === r.questions.length && r.questions.every(function (q) { return firstTry[q.id] === true; })) BS.addXP(10, { once: u.id + ":rd:all" });
          summary.appendChild(el("button", { type: "button", class: "btn", text: "Làm lại", onclick: function () {
            r.questions.forEach(function (q) { delete st.ans["rd:" + q.id]; });
            BS.save(); stage.textContent = ""; show(r);
          } }));
        }
      }
    }
  };
})();
