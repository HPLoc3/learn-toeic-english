/* roleplay.js - tab Nhap vai: nguoi hoc dong mot nhan vat trong hoi thoai cua bai (data/<id>-anim.js, lines[]).
 * Cau cua ban dien: doc nghia tieng Viet roi go cau tieng Anh (so tung tu bang BSWrite). Cau cua nguoi kia: tu doc to.
 * Luu: st.ans["rp:" + vaiTro + ":" + stt] = diem tot nhat ("0".."100", chuoi); +5 XP mot lan/cau khi dat tu 85 tro len
 * va chua xem dap an/goi y; +10 XP mot lan khi dat du moi cau cua vai. Cau da go khong duoc luu.
 * Phan thuan (chon vai, xep luot) nam o window.BSRole de kiem bang node. */
(function () {
  "use strict";
  var NAMES = { nam: "Nam", mai: "Mai", hanh: "Bà Hạnh" };

  function okLine(l) { return !!(l && typeof l.who === "string" && typeof l.en === "string" && l.en && typeof l.vi === "string" && l.vi); }

  /* vai co the dong: nguoi noi it nhat 1 cau, va hoi thoai co tu 2 nguoi noi tro len. [{id, name, count, accent}] */
  function roles(def) {
    var lines = ((def && def.lines) || []).filter(okLine), seen = {}, order = [];
    lines.forEach(function (l) { if (!seen[l.who]) { seen[l.who] = 0; order.push(l.who); } seen[l.who]++; });
    if (order.length < 2) return [];
    var cast = (def && def.cast) || [];
    return order.map(function (id) {
      var c = cast.filter(function (x) { return x && x.id === id; })[0] || {};
      return { id: id, name: c.name || NAMES[id] || id, count: seen[id], accent: c.accent || "us" };
    });
  }

  /* luot choi: moi cau gom {n: so thu tu goc, mine: cua ban?, who, en, vi} */
  function turns(def, role) {
    return ((def && def.lines) || []).map(function (l, n) { return { l: l, n: n }; })
      .filter(function (x) { return okLine(x.l); })
      .map(function (x) { return { n: x.n, mine: x.l.who === role, who: x.l.who, en: x.l.en, vi: x.l.vi }; });
  }

  window.BSRole = { roles: roles, turns: turns, PASS: 85 };

  var BS = window.BS;
  if (!BS || !BS.render) return;
  var el = BS.el;

  BS.render.role = function (u, root) {
    var st = BS.unit(u.id);
    root.appendChild(el("h2", { text: "Nhập vai" }));
    root.appendChild(el("p", { text: "Chọn một nhân vật trong hội thoại của bài. Người kia sẽ tự nói, đến lượt bạn thì đọc nghĩa tiếng Việt rồi gõ câu tiếng Anh." }));
    root.appendChild(el("p", { class: "muted", text: "Câu bạn gõ chỉ nằm trong trang này, không được lưu hay gửi đi. Chỉ điểm tốt nhất của mỗi câu được lưu." }));
    var live = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
    var stage = el("div", { class: "rp-stage" });
    root.appendChild(live);
    root.appendChild(stage);
    stage.appendChild(el("p", { class: "muted", role: "status", text: "Đang tải hội thoại..." }));

    if (typeof BS.loadAnim !== "function") { stage.textContent = ""; stage.appendChild(el("p", { class: "card", role: "alert", text: "Chưa tải được hội thoại của bài này." })); return; }
    BS.loadAnim(u.id, function (def) {
      stage.textContent = "";
      var rs = roles(def);
      if (!rs.length) { stage.appendChild(el("p", { class: "card", role: "status", text: "Bài này chưa có hội thoại để nhập vai." })); return; }
      pick(rs, def);
    });

    function pick(rs, def) {
      stage.textContent = "";
      stage.appendChild(el("h3", { text: "Bạn muốn đóng vai ai?" }));
      var row = el("div", { class: "row rp-roles" });
      rs.forEach(function (r) {
        var done = turns(def, r.id).filter(function (t) { return t.mine; }).filter(function (t) { return Number(st.ans["rp:" + r.id + ":" + t.n]) >= 85; }).length;
        row.appendChild(el("button", { type: "button", class: "btn btn-primary rp-role", onclick: function () { play(def, r, rs); } },
          [r.name, el("small", { class: "rp-sub", text: " · " + r.count + " câu" + (done ? " · đã đạt " + done : "") })]));
      });
      stage.appendChild(row);
    }

    function play(def, role, rs) {
      var list = turns(def, role.id), i = 0, scores = [];
      var accents = {};
      (def.cast || []).forEach(function (c) { if (c && c.id) accents[c.id] = c.accent || "us"; });
      stage.textContent = "";
      stage.appendChild(el("div", { class: "row rp-head" }, [
        el("strong", { text: "Bạn là " + role.name }),
        el("button", { type: "button", class: "btn", text: "Đổi vai", onclick: function () { BS.stopSpeak(); pick(rs, def); } })
      ]));
      var log = el("ol", { class: "rp-log card", "aria-label": "Hội thoại" });
      var cur = el("div", { class: "rp-cur" });
      stage.appendChild(log);
      stage.appendChild(cur);
      step();

      function nameOf(id) { return NAMES[id] || (rs.filter(function (r) { return r.id === id; })[0] || {}).name || id; }
      function addLog(t, text, mark) {
        var li = el("li", { class: "rp-line" + (t.mine ? " rp-me" : "") }, [
          el("span", { class: "rp-who", text: nameOf(t.who) + (t.mine ? " (bạn)" : "") }),
          el("span", { class: "en", lang: "en", text: text }),
          mark ? el("span", { class: "muted rp-mark", text: mark }) : null
        ]);
        log.appendChild(li);
        if (li.scrollIntoView) { try { li.scrollIntoView({ block: "nearest" }); } catch (e) { /* bo qua */ } }
      }
      function step() {
        cur.textContent = "";
        if (i >= list.length) { finish(); return; }
        var t = list[i];
        if (t.mine) mine(t); else other(t);
      }
      function next() { i++; step(); }

      function other(t) {
        addLog(t, t.en, t.vi);
        BS.speak(t.en, { rate: 0.9, accent: accents[t.who] || "us" });
        live.textContent = nameOf(t.who) + " nói: " + t.en;
        cur.appendChild(el("div", { class: "row" }, [
          el("button", { type: "button", class: "btn btn-primary", text: "Tiếp tục", onclick: next }),
          el("button", { type: "button", class: "btn btn-speak", "aria-label": "Nghe lại: " + t.en, onclick: function () { BS.speak(t.en, { rate: 0.9, accent: accents[t.who] || "us" }); } }, [BS.icon("say"), " Nghe lại"])
        ]));
        var b = cur.querySelector ? cur.querySelector("button") : null;
        if (b && b.focus) b.focus();
      }

      function mine(t) {
        var key = "rp:" + role.id + ":" + t.n, peeked = false, hintLevel = 0, passed = false;
        var prev = st.ans[key], best = typeof prev === "string" && /^\d{1,3}$/.test(prev) ? Number(prev) : null;
        var inputId = "rp-in-" + t.n;
        var input = el("input", { type: "text", id: inputId, class: "wr-input", lang: "en", autocapitalize: "none", autocomplete: "off", autocorrect: "off", spellcheck: "false", placeholder: "Gõ câu tiếng Anh..." });
        var hintBox = el("p", { class: "muted wr-hint", lang: "en", hidden: true });
        var result = el("div", { class: "sp-result", "aria-live": "polite" });
        var nextB = el("button", { type: "button", class: "btn btn-primary", text: "Tiếp tục", hidden: true, onclick: function () { addLog(t, t.en, passed ? scoreText() : "Đã xem đáp án"); next(); } });
        var lastPct = 0;
        function scoreText() { return lastPct + "%"; }
        function reveal() {
          result.appendChild(el("p", { class: "en", lang: "en" }, [el("strong", { text: "Câu mẫu: " }), t.en]));
          result.appendChild(el("button", { type: "button", class: "btn btn-speak", "aria-label": "Nghe câu mẫu: " + t.en, onclick: function () { BS.speak(t.en, { rate: 0.9, accent: accents[t.who] || "us" }); } }, [BS.icon("say"), " Nghe mẫu"]));
          nextB.hidden = false;
        }
        function doCheck() {
          var typed = input.value.trim();
          result.textContent = "";
          if (!typed) { result.appendChild(el("p", { class: "muted", text: "Bạn chưa gõ gì. Thử gõ câu tiếng Anh nhé." })); input.focus(); return; }
          var r = window.BSWrite.check(typed, t.en), ok = r.pct >= window.BSRole.PASS;
          lastPct = r.pct;
          result.appendChild(el("p", { class: "sp-score " + (ok ? "sp-ok" : "sp-low") }, [(r.exact ? "Chính xác! " : ok ? "Gần đúng! " : "Thử lại nhé. ") + r.pct + "%"]));
          if (!r.exact) {
            result.appendChild(el("p", { class: "en sp-marks", lang: "en" }, r.marks.map(function (m, k) {
              return el("span", { class: m.skip || m.ok ? "sp-w" : "sp-w sp-miss" }, [m.w + (k < r.marks.length - 1 ? " " : "")]);
            })));
            if (r.extra.length) result.appendChild(el("p", { class: "muted" }, ["Từ thừa hoặc sai: ", el("span", { lang: "en", text: r.extra.join(", ") })]));
          }
          live.textContent = "Kết quả " + r.pct + " phần trăm.";
          if (best === null || r.pct > best) { best = r.pct; st.ans[key] = String(r.pct); BS.save(); }
          if (ok) {
            passed = true;
            if (!peeked) { scores.push(r.pct); BS.addXP(5, { once: u.id + ":rp:" + role.id + ":" + t.n }); }
            reveal();
          }
        }
        input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doCheck(); } });
        cur.appendChild(el("label", { class: "wr-vi", for: inputId }, ["Lượt của bạn: " + t.vi]));
        cur.appendChild(input);
        cur.appendChild(el("div", { class: "row sp-btns" }, [
          el("button", { type: "button", class: "btn btn-primary", text: "Kiểm tra", onclick: doCheck }),
          el("button", { type: "button", class: "btn", text: "Gợi ý", onclick: function () {
            peeked = true; hintLevel = Math.min(hintLevel + 1, 2);
            hintBox.hidden = false; hintBox.textContent = "Gợi ý: " + window.BSWrite.hint(t.en, hintLevel); live.textContent = hintBox.textContent;
          } }),
          el("button", { type: "button", class: "btn", text: "Xem đáp án", onclick: function () { peeked = true; result.textContent = ""; reveal(); } })
        ]));
        cur.appendChild(hintBox);
        cur.appendChild(result);
        cur.appendChild(nextB);
        if (input.focus) input.focus();
      }

      function finish() {
        var mineN = list.filter(function (t) { return t.mine; }).length;
        var good = list.filter(function (t) { return t.mine && Number(st.ans["rp:" + role.id + ":" + t.n]) >= 85; }).length;
        if (good === mineN) BS.addXP(10, { once: u.id + ":rp:done:" + role.id });
        var other = rs.filter(function (r) { return r.id !== role.id; })[0];
        cur.appendChild(el("div", { class: "card rp-end" }, [
          el("h3", { text: "Xong hội thoại!" }),
          el("p", { text: "Bạn đã đạt " + good + "/" + mineN + " câu của " + role.name + " (từ 85% trở lên)." }),
          el("div", { class: "row" }, [
            el("button", { type: "button", class: "btn btn-primary", text: "Chơi lại vai " + role.name, onclick: function () { play(def, role, rs); } }),
            other ? el("button", { type: "button", class: "btn", text: "Đổi sang " + other.name, onclick: function () { play(def, other, rs); } }) : null
          ])
        ]));
        live.textContent = "Xong hội thoại.";
      }
    }
  };
})();
