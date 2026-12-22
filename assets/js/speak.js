/* speak.js - tab Luyen noi: nghe mau, ghi am doc theo, nghe lai, cham tung tu neu trinh duyet nhan dang duoc giong noi.
 * Giong cua nguoi hoc chi nam trong bo nho trang nay (blob), khong luu, khong gui di dau bang ma cua trang.
 * Cham diem dung SpeechRecognition cua trinh duyet (Chrome co the gui am thanh cho Google de nhan dang).
 * Luu ket qua: st.ans["sp:" + id] = diem tot nhat ("0".."100", chuoi); +5 XP mot lan/cau khi dat tu 70 tro len.
 * Phan thuan (cham diem) nam o window.BSSpeak de kiem bang node. */
(function () {
  "use strict";
  var PASS = 70, MAX_MS = 15000;

  function words(s) {
    return String(s === null || s === undefined ? "" : s).toLowerCase().replace(/[’‘]/g, "'")
      .split(/\s+/).map(function (w) { return w.replace(/[^a-z0-9']/g, "").replace(/^'+|'+$/g, ""); })
      .filter(function (w) { return w; });
  }

  /* LCS tung tu: tra ve {pct, marks:[{w, ok}] theo cau mau, heard:[{w, ok}] theo loi nghe duoc} */
  function score(heard, target) {
    var a = words(heard), b = words(target), i, j;
    var shownT = String(target || "").split(/\s+/).filter(function (w) { return w; });
    if (!b.length) return { pct: 0, marks: [], heard: [] };
    var L = [];
    for (i = 0; i <= a.length; i++) { L.push([]); for (j = 0; j <= b.length; j++) L[i].push(0); }
    for (i = a.length - 1; i >= 0; i--) for (j = b.length - 1; j >= 0; j--) {
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
    var okT = b.map(function () { return false; }), okH = a.map(function () { return false; });
    i = 0; j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { okT[j] = true; okH[i] = true; i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) i++;
      else j++;
    }
    var hit = okT.filter(function (x) { return x; }).length;
    /* cau mau hien theo chu goc (co dau cau); words() va split khop nhau vi cung tach theo khoang trang, tru tu rong */
    var marks = [], k = 0;
    shownT.forEach(function (w) {
      var core = words(w);
      if (!core.length) { marks.push({ w: w, ok: true, skip: true }); return; }
      marks.push({ w: w, ok: okT[k], skip: false });
      k++;
    });
    return { pct: Math.round(100 * hit / b.length), marks: marks, heard: a.map(function (w, n) { return { w: w, ok: okH[n] }; }) };
  }

  /* chon ket qua nhan dang tot nhat trong cac phuong an */
  function best(alts, target) {
    var top = null;
    (alts || []).forEach(function (t) {
      var s = score(t, target);
      if (!top || s.pct > top.pct) { top = s; top.text = String(t); }
    });
    return top || { pct: 0, marks: score("", target).marks, heard: [], text: "" };
  }

  window.BSSpeak = { words: words, score: score, best: best, PASS: PASS };

  var BS = window.BS;
  if (!BS || !BS.render) return;
  var el = BS.el;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var canRecord = !!(window.MediaRecorder && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function");

  function collect(u) {
    var out = [];
    (u.sentences || []).forEach(function (s) { if (s && s.en) out.push({ id: "s:" + (s.id || out.length), en: s.en, vi: BS.viLine ? BS.viLine(s) : s.vi, group: u.sentences_title_vi || "Câu mẫu" }); });
    (u.phrases || []).forEach(function (p) { if (p && p.en) out.push({ id: "p:" + (p.id || out.length), en: p.en, vi: BS.viLine ? BS.viLine(p) : p.vi, group: "Cụm từ thường gặp" }); });
    return out;
  }

  BS.render.speak = function (u, root) {
    var st = BS.unit(u.id);
    var items = collect(u);
    root.appendChild(el("h2", { text: "Luyện nói" }));
    root.appendChild(el("p", { text: "Nghe câu mẫu, bấm Ghi âm rồi đọc theo, sau đó nghe lại giọng mình để so với giọng mẫu." }));
    var supportNote = !canRecord
      ? "Trình duyệt này chưa ghi âm được, bạn vẫn nghe mẫu và tự đọc theo được."
      : SR ? "" : "Trình duyệt này chưa chấm điểm tự động được. Bạn ghi âm và nghe lại để tự so với giọng mẫu.";
    if (supportNote) root.appendChild(el("p", { class: "notice", role: "status", text: supportNote }));
    root.appendChild(el("p", { class: "muted sp-privacy", text: "Giọng của bạn chỉ nằm trong trang này và mất khi bạn đóng hoặc tải lại. Khi chấm điểm, Chrome có thể gửi âm thanh đến Google để nhận dạng giọng nói." }));
    if (!items.length) { root.appendChild(el("p", { text: "Chưa có câu để luyện nói." })); return; }

    var live = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
    root.appendChild(live);
    var active = null; /* {stop(): void} cua cau dang ghi */
    var urls = [];
    var startSeq = 0;
    function stopActive() { startSeq++; if (active) { var a = active; active = null; a.stop(); } }
    document.addEventListener("bs:tab", function (e) { if (!e.detail || e.detail.tab !== "speak") stopActive(); });
    window.addEventListener("pagehide", stopActive);

    var group = null;
    var list = el("ul", { class: "list card sp-list" });
    items.forEach(function (it) {
      if (it.group !== group) { group = it.group; list.appendChild(el("li", { class: "sp-group", "aria-hidden": "false" }, [el("h3", { text: group })])); }
      list.appendChild(card(it));
    });
    root.appendChild(list);

    function card(it) {
      var key = "sp:" + it.id;
      var prev = st.ans[key];
      var enP = el("p", { class: "en sp-en", lang: "en", text: it.en });
      var resultBox = el("div", { class: "sp-result", "aria-live": "polite" });
      var best0 = typeof prev === "string" && /^\d{1,3}$/.test(prev) ? Number(prev) : null;
      var bestTag = el("span", { class: "sp-best", text: best0 === null ? "" : "Tốt nhất: " + best0 + "%" });
      var modelB = el("button", { type: "button", class: "btn btn-speak", "aria-label": "Nghe mẫu: " + it.en, onclick: function () { stopActive(); BS.speak(it.en, 0.9); } }, [BS.icon("say"), " Nghe mẫu"]);
      var slowB = el("button", { type: "button", class: "btn", "aria-label": "Nghe mẫu chậm: " + it.en, text: "Chậm", onclick: function () { stopActive(); BS.speak(it.en, 0.7); } });
      var recB = el("button", { type: "button", class: "btn btn-primary sp-rec", "aria-pressed": "false" }, [BS.icon("speak"), " Ghi âm"]);
      var playB = el("button", { type: "button", class: "btn", hidden: true, text: "Nghe lại giọng mình" });
      var audio = null, url = null;
      if (!canRecord) recB.hidden = true;

      function setRec(on) {
        recB.setAttribute("aria-pressed", on ? "true" : "false");
        recB.textContent = "";
        recB.appendChild(BS.icon(on ? "stop" : "speak") || document.createTextNode(""));
        recB.appendChild(document.createTextNode(on ? " Dừng" : " Ghi âm"));
        recB.classList.toggle("sp-on", on);
      }
      function showScore(r) {
        resultBox.textContent = "";
        var ok = r.pct >= PASS;
        resultBox.appendChild(el("p", { class: "sp-score " + (ok ? "sp-ok" : "sp-low") }, [(ok ? "Tốt! " : "Thử lại nhé. ") + r.pct + "%"]));
        resultBox.appendChild(el("p", { class: "en sp-marks", lang: "en" }, r.marks.map(function (m, n) {
          return el("span", { class: m.skip || m.ok ? "sp-w" : "sp-w sp-miss" }, [m.w + (n < r.marks.length - 1 ? " " : "")]);
        })));
        if (r.text) resultBox.appendChild(el("p", { class: "muted" }, ["Máy nghe được: ", el("span", { lang: "en", text: r.text })]));
        if (!ok) resultBox.appendChild(el("p", { class: "muted", text: "Từ gạch chân chưa nghe rõ. Bấm Nghe mẫu rồi đọc lại chậm hơn." }));
        live.textContent = "Kết quả " + r.pct + " phần trăm.";
        if (best0 === null || r.pct > best0) {
          best0 = r.pct;
          st.ans[key] = String(r.pct);
          bestTag.textContent = "Tốt nhất: " + r.pct + "%";
          BS.save();
        }
        if (ok) BS.addXP(5, { once: u.id + ":sp:" + it.id.replace(/[^A-Za-z0-9_.-]/g, "_").slice(0, 40) });
      }

      function start() {
        stopActive();
        if (BS.stopSpeak) BS.stopSpeak();
        resultBox.textContent = "";
        var ticket = ++startSeq;
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
          if (ticket !== startSeq) { stream.getTracks().forEach(function (t) { t.stop(); }); return; } /* da roi tab hoac bam cau khac */
          var rec, chunks = [], recog = null, heard = null, done = false, timer = null, stopped = false;
          try { rec = new MediaRecorder(stream); } catch (e) { stream.getTracks().forEach(function (t) { t.stop(); }); resultBox.textContent = "Không ghi âm được trên trình duyệt này."; return; }
          function finish() {
            if (done) return;
            done = true;
            clearTimeout(timer);
            try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* bo qua */ }
            setRec(false);
            if (active && active.rec === rec) active = null;
            if (chunks.length) {
              if (url) { URL.revokeObjectURL(url); urls = urls.filter(function (x) { return x !== url; }); }
              url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
              urls.push(url);
              audio = new Audio(url);
              playB.hidden = false;
            }
            if (SR) {
              if (heard) showScore(best(heard, it.en));
              else resultBox.appendChild(el("p", { class: "muted", text: "Máy chưa nghe được gì. Bạn thử đọc to và rõ hơn, gần micro hơn." }));
            } else if (chunks.length) resultBox.appendChild(el("p", { class: "muted", text: "Đã ghi xong. Bấm Nghe lại rồi so với giọng mẫu." }));
          }
          function stop() {
            if (stopped) return;
            stopped = true;
            try { if (recog) recog.stop(); } catch (e) { /* bo qua */ }
            try { if (rec.state !== "inactive") rec.stop(); else finish(); } catch (e) { finish(); }
          }
          rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
          rec.onstop = function () { setTimeout(finish, SR ? 400 : 0); }; /* cho SR tra ket qua cuoi */
          if (SR) {
            try {
              recog = new SR();
              recog.lang = "en-US"; recog.interimResults = false; recog.maxAlternatives = 3; recog.continuous = false;
              recog.onresult = function (e) {
                var alts = [];
                for (var i = 0; i < e.results.length; i++) for (var j = 0; j < e.results[i].length; j++) alts.push(e.results[i][j].transcript);
                var res = e.results[0], first = [];
                /* gom cac phan cua mot lan noi thanh mot cau, va them tung phuong an cua phan dau */
                var whole = []; for (var k = 0; k < e.results.length; k++) whole.push(e.results[k][0].transcript);
                first.push(whole.join(" ")); for (var m = 0; m < res.length; m++) first.push(res[m].transcript);
                heard = first;
                stop();
              };
              recog.onerror = function (e) {
                if (e && (e.error === "not-allowed" || e.error === "service-not-allowed")) resultBox.appendChild(el("p", { class: "muted", text: "Trình duyệt chưa cho dùng nhận dạng giọng nói. Bạn vẫn ghi âm và nghe lại được." }));
              };
              recog.onend = function () { stop(); };
              recog.start();
            } catch (e) { recog = null; }
          }
          try { rec.start(); } catch (e) {
            try { if (recog) recog.abort(); } catch (e2) { /* bo qua */ }
            stream.getTracks().forEach(function (t) { t.stop(); });
            resultBox.textContent = "Không ghi âm được trên trình duyệt này.";
            return;
          }
          setRec(true);
          live.textContent = "Đang ghi âm. Đọc câu này.";
          active = { rec: rec, stop: stop };
          timer = setTimeout(stop, MAX_MS);
        }).catch(function (err) {
          var denied = err && (err.name === "NotAllowedError" || err.name === "SecurityError");
          resultBox.textContent = denied ? "Bạn chưa cho phép dùng micro. Hãy bật quyền micro cho trang này trong phần cài đặt trình duyệt rồi thử lại." : "Không mở được micro. Kiểm tra micro đã cắm và không bị ứng dụng khác dùng.";
        });
      }
      recB.addEventListener("click", function () {
        if (active && recB.getAttribute("aria-pressed") === "true") { stopActive(); return; }
        start();
      });
      playB.addEventListener("click", function () { if (audio) { stopActive(); try { audio.currentTime = 0; audio.play(); } catch (e) { /* bo qua */ } } });
      return el("li", { class: "ex sp-card" }, [enP, it.vi ? el("p", { class: "vi-line" }, [it.vi]) : null,
        el("div", { class: "row sp-btns" }, [modelB, slowB, recB, playB]), bestTag, resultBox]);
    }

    window.addEventListener("pagehide", function () { urls.forEach(function (x) { URL.revokeObjectURL(x); }); urls = []; });
  };
})();
