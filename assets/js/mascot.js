/* mascot.js - linh vat "Cam" (meo con deo tai nghe, SVG tu ve). Khong rAF/am thanh/mang/XP. Chi dung prefs.mascot qua BS.pref/setPref. */
(function () {
  "use strict";
  var BS = window.BS;
  if (!BS) return;
  var MOODS = ["idle", "wave", "cheer", "proud", "worried"];
  var DOC = typeof document !== "undefined" ? document : null;

  function mood(m) { return MOODS.indexOf(m) >= 0 ? m : "idle"; }

  /* hinh (ham thuan): o.mini cat ve dau; o.bare bo data-mood (host giu) */
  function svg(m, o) {
    o = o || {};
    var F = ' class="mf"', C = ' class="mc"', D = ' class="md"';
    return '<svg class="mascot' + (o.mini ? " mascot-mini" : "") + '" viewBox="' + (o.mini ? "27 10 66 62" : "0 0 120 120") +
      '" aria-hidden="true" focusable="false"' + (o.bare ? "" : ' data-mood="' + mood(m) + '"') + ">" +
      '<g class="m-steps"><rect x="16" y="106" width="88" height="10" rx="3"/><rect x="28" y="98" width="64" height="9" rx="3"/><rect x="40" y="90" width="40" height="9" rx="3"/></g>' +
      '<g class="m-all"><g class="m-tail"><path class="mq" d="M72 86C93 91 101 76 91 65"/><path class="mu" d="M93.5 69C93 67 92 66 91 65"/></g>' +
      "<ellipse" + F + ' cx="60" cy="77" rx="17" ry="14"/><ellipse' + C + ' cx="60" cy="80" rx="10" ry="10"/>' +
      "<ellipse" + C + ' cx="51.5" cy="89.5" rx="6.5" ry="3.8"/><ellipse' + C + ' cx="68.5" cy="89.5" rx="6.5" ry="3.8"/>' +
      '<g class="m-head"><path class="m-band" d="M33 44C31 12 89 12 87 44"/>' +
      '<g class="m-earL"><polygon class="mo" points="36,37 37,15 55,27"/><polygon class="mi" points="40,31 40.5,21 49,27"/></g>' +
      '<g class="m-earR"><polygon class="mo" points="84,37 83,15 65,27"/><polygon class="mi" points="80,31 79.5,21 71,27"/></g>' +
      "<ellipse" + F + ' cx="60" cy="45" rx="27" ry="22"/>' +
      '<path class="ms" d="M60 24.5v7M53 25.5l1.3 5M67 25.5l-1.3 5"/>' +
      "<ellipse" + C + ' cx="60" cy="56" rx="15" ry="9.5"/>' +
      '<ellipse class="mb" cx="42" cy="53.5" rx="5" ry="3"/><ellipse class="mb" cx="78" cy="53.5" rx="5" ry="3"/>' +
      '<path class="mw" d="M37 50l-9-2M37 56l-9 1.5M83 50l9-2M83 56l9 1.5"/>' +
      '<polygon class="mn" points="57.4,50.5 62.6,50.5 60,53.4"/>' +
      '<g class="m-eyes"><circle' + D + ' cx="49" cy="44.5" r="5"/><circle' + D + ' cx="71" cy="44.5" r="5"/>' +
      '<circle class="mt" cx="50.8" cy="42.6" r="1.8"/><circle class="mt" cx="72.8" cy="42.6" r="1.8"/>' +
      '<circle class="mt" cx="47.3" cy="46.7" r="0.8"/><circle class="mt" cx="69.3" cy="46.7" r="0.8"/></g>' +
      '<path class="ml m-happy" d="M44.5 46Q49 40 53.5 46M66.5 46Q71 40 75.5 46"/><path class="ml m-brows" d="M45 35.5L53 38M75 35.5L67 38"/>' +
      '<path class="ml m-smile" d="M54 56Q57 59.8 60 55.5Q63 59.8 66 56"/><path class="ml m-flat" d="M55 59.5Q60 55.5 65 59.5"/>' +
      '<path class="md m-open" d="M55 56Q60 66 65 56Z"/>' +
      '<rect class="m-scarf" x="28.5" y="36" width="9" height="18" rx="4.5"/><rect class="m-scarf" x="82.5" y="36" width="9" height="18" rx="4.5"/></g>' +
      '<rect class="m-scarf" x="47" y="65" width="26" height="4.5" rx="2.2"/><circle class="mg" cx="60" cy="71.5" r="3.6"/><path class="ml" d="M60 71.5v3"/>' +
      '<rect class="mf m-armL" x="42" y="70" width="9" height="17" rx="4.5"/><rect class="mf m-armR" x="69" y="70" width="9" height="17" rx="4.5"/>' +
      '<g class="m-love"><path class="mn" d="M27 20c-3-6-12-2-8 4l8 7 8-7c4-6-5-10-8-4z"/><path class="mn" d="M96 14c-2-4-8-1-5 3l5 5 5-5c3-4-3-7-5-3z"/></g></g></svg>';
  }

  /* cau thoai (ham thuan, tat dinh khi tiem rnd) */
  function pick(a, rnd) {
    var r = typeof rnd === "function" ? Number(rnd()) : Math.random();
    if (!isFinite(r) || r < 0) r = 0;
    if (r >= 1) r = 0.999999;
    return a[Math.floor(r * a.length)];
  }
  var GREET = [
    "Chào bạn! Cần gợi ý học gì hôm nay thì bấm vào Cam nhé.",
    "Xin chào! Mỗi bước nhỏ đều đáng giá đấy.",
    "Chào mừng quay lại! Sẵn sàng cho vài phút học chưa?",
    "Mình là Cam. Mình có thể gợi ý bài để bạn học tiếp.",
    "Rất vui được gặp lại bạn!"
  ];
  var GREET_DONE = ["Hôm nay bạn đã học rồi, tuyệt! Học thêm hay nghỉ đều ổn.", "Hôm nay bạn đã có một bước rồi. Giỏi lắm!"];
  var GREET_NEW = ["Chào bạn mới! Mình là Cam. Bấm vào mình khi chưa biết nên học gì nhé."];
  var RISK = [
    function (n) { return "Chuỗi " + n + " ngày vẫn đang chờ bạn. Vài phút là đủ nhé."; },
    function (n) { return "Mình nhớ chuỗi " + n + " ngày của bạn. Một thẻ nhỏ cũng được!"; },
    function (n) { return "Chưa học hôm nay cũng không sao. Một bước nhỏ giữ chuỗi " + n + " ngày."; },
    function (n) { return "Chuỗi " + n + " ngày đang đợi. Bạn có thể ôn một thẻ khi sẵn sàng."; }
  ];
  var GOAL = ["Đạt mục tiêu hôm nay rồi! Bạn giỏi quá!", "Đủ XP hôm nay rồi. Nghỉ ngơi cũng là một bước đấy!", "Mục tiêu xong! Mình tự hào về bạn."];
  var DONE = [
    "Ôn xong rồi, bạn làm tốt lắm!",
    "Phiên ôn kết thúc. Mỗi lần ôn là một bậc vững hơn.",
    "Giỏi lắm! Các thẻ này sẽ quay lại đúng lúc."
  ];
  /* streak-risk chi khi chuoi >= 2 va hom nay chua hoc; nguoc lai tra loi chao (khong nhac chuoi) */
  function pickLine(kind, st, rnd) {
    st = st && typeof st === "object" ? st : {};
    if (kind === "streak-risk" && Number(st.streak) >= 2 && !st.studiedToday) return pick(RISK, rnd)(Math.floor(Number(st.streak)));
    if (kind === "goal") return pick(GOAL, rnd);
    if (kind === "review-done") return pick(DONE, rnd);
    var pool = GREET;
    if (st.studiedToday) pool = pool.concat(GREET_DONE);
    else if (!(Number(st.total) > 0)) pool = pool.concat(GREET_NEW);
    return pick(pool, rnd);
  }

  function enabled() { return BS.pref("mascot") !== 0; }
  function setEnabled(b) { BS.setPref("mascot", b ? 1 : 0); }

  var insts = [], face = null, faceTimer = null, wasOn = null;
  /* bo host da bi go khoi DOM (vd review.js clear()) de khong ro ri / ve vao nut da tach */
  function live() { insts = insts.filter(function (x) { return x.host.isConnected !== false; }); return insts; }

  /* cu dong: vai giay mot dong tac ngan, khong chay lien tuc; bo qua khi giam chuyen dong hoac an trang */
  var ACTS = ["wag", "tilt", "ears", "lick", "stretch", "wink"], actTimer = null;
  function calm() { return !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function act(host, name, ms) {
    if (calm() || !enabled()) return;
    if (host.mTimer) clearTimeout(host.mTimer);
    host.removeAttribute("data-act");
    void host.offsetWidth; /* de dong tac cu chay lai tu dau */
    host.setAttribute("data-act", name);
    host.mTimer = setTimeout(function () { host.removeAttribute("data-act"); }, ms || 2400);
  }
  function idle() {
    if (actTimer || calm()) return;
    actTimer = setTimeout(function () {
      actTimer = null;
      var all = live().map(function (x) { return x.host; });
      if (face) all.push(face);
      if (!all.length) return;
      if (!DOC.hidden) all.forEach(function (h) { act(h, pick(ACTS)); });
      idle();
    }, 3000 + Math.random() * 3000);
  }
  function look(e) {
    if (calm()) return;
    live().forEach(function (it) {
      var eyes = it.host.querySelector && it.host.querySelector(".m-eyes");
      if (!eyes || !eyes.getBoundingClientRect) return;
      var r = eyes.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      var d = Math.sqrt(x * x + y * y) || 1, k = Math.min(1, d / 120) * 1.8;
      eyes.style.transform = "translate(" + (x / d * k).toFixed(2) + "px," + (y / d * k).toFixed(2) + "px)";
    });
  }

  function draw(it) {
    var h = it.host;
    if (!enabled()) { h.innerHTML = ""; h.hidden = true; return; }
    h.hidden = false;
    h.innerHTML = svg(it.mood, { mini: it.variant === "mini", bare: true });
    if (it.text && it.variant !== "mini") h.appendChild(BS.el("p", { class: "mascot-say", text: it.text }));
    h.setAttribute("data-mood", it.mood);
  }

  function mount(host, o) {
    var noop = { set: function () {}, say: function () {}, destroy: function () {} };
    if (!host) return noop;
    o = o || {};
    live(); insts = insts.filter(function (x) { return x.host !== host; });
    var it = { host: host, variant: o.variant === "mini" || o.variant === "inline" ? o.variant : "hero",
      mood: mood(o.mood), silent: o.silent, text: "", timer: null, dead: false };
    try { host.classList.add("mascot-host", "mascot-" + it.variant); } catch (e) { /* bo qua */ }
    insts.push(it);
    draw(it);
    if (!host.mPet && host.addEventListener) {
      host.mPet = true;
      host.addEventListener("click", function () { act(host, "love", 1600); });
    }
    act(host, "hop", 1100);
    idle();
    return {
      set: function (m) {
        if (it.dead) return;
        it.mood = mood(m);
        if (enabled()) host.setAttribute("data-mood", it.mood);
      },
      say: function (t) {
        if (it.dead) return;
        it.text = String(t === null || t === undefined ? "" : t);
        draw(it);
      },
      destroy: function () {
        it.dead = true;
        if (it.timer) clearTimeout(it.timer);
        insts = insts.filter(function (x) { return x !== it; });
        host.innerHTML = "";
      }
    };
  }

  function faceMood(m, ms) {
    if (faceTimer) { clearTimeout(faceTimer); faceTimer = null; }
    if (!face) return;
    face.setAttribute("data-mood", m);
    if (ms) faceTimer = setTimeout(function () { faceTimer = null; face.setAttribute("data-mood", "idle"); }, ms);
  }

  function react(kind) {
    if (!enabled()) return;
    if (kind === "goal") {
      faceMood("cheer", 2500);
      live().forEach(function (it) {
        if (it.variant !== "hero" || it.dead) return;
        it.mood = "cheer";
        if (!it.silent) it.text = pickLine("goal", BS.stats());
        draw(it);
        if (it.timer) clearTimeout(it.timer);
        it.timer = setTimeout(function () { it.timer = null; it.mood = "idle"; if (enabled()) it.host.setAttribute("data-mood", "idle"); }, 2500);
      });
    } else if (kind === "review-done") faceMood("proud", 2500);
  }

  function hudButton() {
    var hud = DOC && DOC.getElementById("hud");
    if (!hud || (hud.querySelector && hud.querySelector(".hud-mascot"))) return;
    face = BS.el("span", { class: "hud-mascot-face", "aria-hidden": "true" });
    var b = BS.el("button", { type: "button", class: "btn hud-btn hud-mascot", "aria-haspopup": "dialog",
      "aria-controls": "cam-panel", "aria-label": "Gợi ý học với Cam" },
      [face, BS.el("span", { class: "hud-mascot-tx", text: " Cam" })]);
    function sync() { face.hidden = !enabled(); if (!enabled()) faceMood("idle"); }
    b.addEventListener("click", function () { if (BS.coach) BS.coach.open(b); });
    face.innerHTML = svg("idle", { mini: true, bare: true });
    face.setAttribute("data-mood", "idle");
    sync();
    hud.appendChild(b);
    idle();
    document.addEventListener("bs:pref", sync);
  }

  BS.mascot = { svg: svg, pickLine: pickLine, mount: mount, react: react, enabled: enabled, setEnabled: setEnabled };

  if (DOC) {
    wasOn = enabled();
    document.addEventListener("bs:pref", function () {
      var on = enabled();
      if (on === wasOn) return;
      wasOn = on;
      live().forEach(draw);
    });
    document.addEventListener("pointermove", look, { passive: true });
    document.addEventListener("pointerdown", look, { passive: true });
    document.addEventListener("bs:xp", function (e) { if (e && e.detail && e.detail.hit) react("goal"); });
    if (DOC.readyState === "loading") DOC.addEventListener("DOMContentLoaded", hudButton);
    else hudButton();
  }
})();
