/* Gợi ý học dựa trên dữ liệu và tiến độ có sẵn trên thiết bị. */
(function () {
  "use strict";
  var BS = window.BS;
  var el = BS.el;

  function unitUrl(u, tab) {
    return "unit.html?u=" + encodeURIComponent(u.id) + (tab ? "&tab=" + tab : "");
  }

  function unitName(u) { return "Unit " + u.no + " – " + u.title_vi; }

  function visitOf(st) {
    var visit = st.last && st.last.visit;
    return Number.isSafeInteger(visit) && visit > 0 && visit <= Date.now() + 5 * 60 * 1000 ? visit : 0;
  }

  function hasHistory(st) {
    return visitOf(st) > 0 || !!(st.last && (st.last.tab || st.last.card)) ||
      ["known", "res", "ans", "srs", "scores"].some(function (k) { return Object.keys(st[k] || {}).length > 0; }) ||
      !!(st.game && st.game.plays > 0);
  }

  /* Hàm thuần. progress chỉ chứa các bài đã tải; due là số thẻ từ BS.srs. */
  function suggest(catalog, units, progress, due, view) {
    var available = catalog.filter(function (u) { return u.available === true; });
    var loaded = available.filter(function (u) { return Object.hasOwn(progress, u.id); });
    var out = [];
    function add(kind, reason, label, href) { out.push({ kind: kind, reason: reason, label: label, href: href }); }
    function stateOf(u) { return Object.hasOwn(units, u.id) ? units[u.id] : {}; }
    function done(u) { var p = progress[u.id]; return p.total > 0 && p.done === p.total; }

    if (due > 0 && view.page !== "review") {
      add("due", "Bạn có " + due + " thẻ từ vựng đến hạn ôn hôm nay.", "Ôn ngay", "review.html");
    }

    var weak = loaded.filter(function (u) { return u.id !== view.unit || view.tab !== "quiz"; }).map(function (u) {
      var wrong = 0, total = 0;
      Object.values(stateOf(u).res || {}).forEach(function (result) {
        if (result === 0) { wrong++; total++; }
        if (result === 1) total++;
      });
      return { unit: u, wrong: wrong, total: total, rate: wrong / total };
    }).filter(function (w) {
      return w.total >= 5 && w.wrong >= 3 && w.rate >= 0.4;
    }).sort(function (a, b) { return b.rate - a.rate || b.wrong - a.wrong; })[0];
    if (weak) {
      add("weak", unitName(weak.unit) + ": bạn làm sai " + weak.wrong + "/" + weak.total + " câu đã chấm.", "Luyện lại", unitUrl(weak.unit, "quiz"));
    }

    var recent = loaded.filter(function (u) {
      return u.id !== view.unit && !done(u) && hasHistory(stateOf(u));
    }).reverse().sort(function (a, b) { return visitOf(stateOf(b)) - visitOf(stateOf(a)); })[0];
    if (recent) {
      add("resume", unitName(recent) + " còn phần chưa hoàn thành.", "Học tiếp", unitUrl(recent));
    }

    if (available.length && !available.some(function (u) { return hasHistory(stateOf(u)); })) {
      var first = available[0];
      if (Object.hasOwn(progress, first.id) && first.id !== view.unit) {
        add("start", "Mở bài đầu tiên, học từ vựng rồi làm bài tập nhé.", "Bắt đầu Unit " + first.no, unitUrl(first, "lesson"));
      }
    } else if (!recent) {
      var next = loaded.find(function (u) { return u.id !== view.unit && !hasHistory(stateOf(u)); });
      if (next) add("next", "Bài tiếp theo bạn chưa học là " + unitName(next) + ".", "Mở bài học", unitUrl(next));
    }

    if (available.length && loaded.length === available.length && loaded.every(done)) {
      var reviewing = view.page === "review";
      var completed = "Bạn đã hoàn thành tất cả bài đang mở.";
      if (out[0] && out[0].kind === "due") out[0].reason = completed + " " + out[0].reason;
      else {
        add("done", completed, reviewing ? "Về mục lục" : "Ôn từ vựng",
          reviewing ? "index.html" : "review.html");
      }
    }
    return out.slice(0, 3);
  }

  var DOC = typeof document === "undefined" ? null : document;
  var view = { page: "", unit: null, tab: null };
  var dialog, closeButton, pictureButton, status, list, retry, opener, chat, body, guide, guideToggle;
  var hero, heroText, heroAction, fox;
  var catalog = [], loaded = null, loading = false, refreshQueued = false, panelKey = "";

  function setUnit(id, tab) { view.unit = id; view.tab = tab; queueRefresh(); }

  function load() {
    if (loading) return;
    catalog = BS.availableUnits();
    loading = true;
    refresh();
    BS.loadUnits(catalog.map(function (u) { return u.id; }), function (map) {
      loaded = map;
      loading = false;
      refresh();
    });
  }

  function action(s) { return el("a", { class: "btn coach-action", href: s.href, text: s.label }); }

  function panelContent(suggestions, failed) {
    var message = "";
    if (loading) message = "Cam đang tải dữ liệu bài học…";
    else if (failed) message = "Cam chưa tải được một số bài. Bạn có thể thử lại.";
    else if (!suggestions.length) message = view.page === "unit" ?
      "Bạn có thể tiếp tục phần đang mở." : "Cam chưa có gợi ý mới lúc này.";

    var key = JSON.stringify([suggestions, message, failed, loading]);
    if (key === panelKey) return;
    panelKey = key;
    if (dialog.open && (list.contains(DOC.activeElement) || (retry === DOC.activeElement && (!failed || loading)))) closeButton.focus();
    status.textContent = message;
    retry.hidden = !failed || loading;
    list.textContent = "";
    suggestions.forEach(function (s) {
      list.appendChild(el("li", {}, [el("p", { text: s.reason }), action(s)]));
    });
  }

  function refresh() {
    if (!dialog || (!dialog.open && (!hero || hero.hidden))) return;
    var progress = Object.create(null), due = 0, failed = false;
    var day = BS.dayKey();
    if (loaded && !loading) catalog.forEach(function (u) {
      if (!loaded[u.id]) { failed = true; return; }
      progress[u.id] = BS.state.units[u.id] ? BS.unitProgress(u.id) : { done: 0, total: 0 };
      if (view.page !== "review") due += BS.srs.due(u.id, BS.srs.deckIdsOf(u.id), day).length;
    });
    var suggestions = loaded && !loading ? suggest(catalog, BS.state.units, progress, due, view) : [];
    if (dialog.open) panelContent(suggestions, failed);
    if (hero && !hero.hidden) {
      var top = suggestions[0], st = BS.stats(), risk = st.streak >= 2 && !st.studiedToday;
      var prefix = risk ? "Bạn có chuỗi " + st.streak + " ngày. Học một chút để giữ chuỗi nhé. " : "";
      heroText.textContent = prefix + (top ? top.reason : loading ? "Cam đang tải gợi ý…" :
        failed ? "Cam chưa tải được gợi ý. Mở bảng Cam để thử lại." : "Mở bảng Cam để xem gợi ý học nhé.");
      heroAction.hidden = !top;
      if (top) {
        heroAction.setAttribute("href", top.href);
        heroAction.textContent = top.label;
      }
    }
  }

  function queueRefresh() {
    if (!DOC || refreshQueued) return;
    refreshQueued = true;
    Promise.resolve().then(function () {
      refreshQueued = false;
      refresh();
    });
  }

  function showGuide(show) {
    if (!show && guide.contains(DOC.activeElement)) guideToggle.focus();
    guide.hidden = !show;
    guideToggle.setAttribute("aria-expanded", String(show));
  }

  function open(button, feedback) {
    if (!dialog || dialog.open) return;
    opener = button;
    showGuide(!feedback);
    if (chat) chat.open(feedback);
    body.scrollTop = 0;
    dialog.showModal();
    BS.stopSpeak();
    DOC.dispatchEvent(new Event("bs:cam-open"));
    closeButton.focus();
    if (loaded === null) load();
    refresh();
  }

  function close() {
    if (chat) chat.clear();
    dialog.close();
  }

  function fitViewport() {
    var viewport = window.visualViewport;
    if (!viewport) return;
    function fit() {
      if (!dialog.open) return;
      dialog.style.setProperty("--cam-visible-height", viewport.height + "px");
      dialog.style.setProperty("--cam-visible-top", viewport.offsetTop + "px");
    }
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    dialog.addEventListener("focusin", fit);
  }

  function syncPicture() {
    var enabled = BS.mascot.enabled();
    pictureButton.textContent = enabled ? "Ẩn hình Cam" : "Hiện hình Cam";
    if (!hero) return;
    hero.hidden = !enabled;
    if (enabled && !fox) fox = BS.mascot.mount(hero.querySelector(".coach-fox"), { variant: "hero", mood: "wave", silent: true });
    if (enabled && loaded === null) load();
    else refresh();
  }

  function handleKeys(e) {
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      var controls = Array.from(dialog.querySelectorAll("button:enabled, a[href], textarea:enabled, summary"))
        .filter(function (node) { return node.getClientRects().length; });
      var first = controls[0], last = controls[controls.length - 1], active = DOC.activeElement;
      if (e.shiftKey ? active === first : active === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
  }

  function init() {
    if (!DOC.getElementById("hud")) return;
    view.page = DOC.getElementById("review-app") ? "review" : DOC.getElementById("unit-main") ? "unit" : "home";
    closeButton = el("button", { type: "button", class: "btn", autofocus: true, text: "Đóng", onclick: close });
    pictureButton = el("button", { type: "button", class: "btn",
      onclick: function () { BS.mascot.setEnabled(!BS.mascot.enabled()); } });
    status = el("p", { class: "coach-status", role: "status" });
    list = el("ul", { class: "coach-list" });
    retry = el("button", { type: "button", class: "btn", hidden: true, text: "Thử lại", onclick: load });
    guideToggle = el("button", { type: "button", class: "btn", text: "Gợi ý học", "aria-controls": "cam-guide",
      "aria-expanded": "true", onclick: function () { showGuide(guide.hidden); body.scrollTop = 0; } });
    guide = el("section", { id: "cam-guide", class: "coach-guide", "aria-label": "Gợi ý học" }, [
      el("p", { class: "muted coach-local", text: "Gợi ý dựa trên tiến độ trên thiết bị." }), status, list, retry,
      el("div", { class: "coach-settings" }, [pictureButton])
    ]);
    body = el("div", { class: "coach-body" }, [guide]);
    dialog = el("dialog", { id: "cam-panel", class: "coach-panel", "aria-labelledby": "cam-title" }, [
      el("header", { class: "coach-heading" }, [el("h2", { id: "cam-title", text: "Cam" }), guideToggle, closeButton]),
      body
    ]);
    dialog.addEventListener("keydown", handleKeys);
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    dialog.addEventListener("close", function () {
      if (dialog.open) return;
      if (chat) chat.clear();
      if (opener && opener.isConnected !== false && !opener.hidden) opener.focus();
      else {
        var hudButton = DOC.querySelector('.hud [aria-controls="cam-panel"], #hud [aria-controls="cam-panel"]');
        if (hudButton) hudButton.focus();
      }
      opener = null;
    });
    DOC.body.appendChild(dialog);
    fitViewport();
    if (BS.chat) chat = BS.chat.mount(dialog, body, close, closeButton, showGuide);

    hero = DOC.getElementById("mascot-home");
    if (hero) {
      heroText = hero.querySelector(".coach-hero-text");
      heroAction = hero.querySelector(".coach-hero-action");
    }
    syncPicture();
    if (hero) DOC.documentElement.removeAttribute("data-cam-hidden");
    DOC.addEventListener("bs:pref", syncPicture);
    ["bs:progress", "bs:xp", "bs:import", "visibilitychange"].forEach(function (name) { DOC.addEventListener(name, queueRefresh); });
    DOC.addEventListener("bs:units", function (e) {
      if (loaded && e.detail.ok && Object.hasOwn(loaded, e.detail.id)) {
        loaded[e.detail.id] = window.BS_UNITS[e.detail.id];
        queueRefresh();
      }
    });
  }

  BS.coach = { suggest: suggest, open: open, setUnit: setUnit, isOpen: function () { return !!(dialog && dialog.open); } };
  if (DOC && DOC.readyState === "loading") DOC.addEventListener("DOMContentLoaded", init);
  else if (DOC) init();
})();
