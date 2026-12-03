/* lab.js - tab "Thu moi": chon 1 trong 3 tro. Moi tro (lab-<ten>.js) dang ky BSLab.<ten>(host, data, unitId)
 * va co the tra ve ham don dep. Du lieu: window.BS_LABS[unitId]. */
(function () {
  "use strict";
  var BS = window.BS;
  if (!BS || !BS.el) return;
  var el = BS.el;
  window.BSLab = window.BSLab || {};
  BS.render = BS.render || {};

  var GAMES = [
    { id: "trap", title: "Ra bẫy", desc: "Tự đặt 3 câu bẫy cho một bức tranh rồi thách bạn bè." },
    { id: "teach", title: "Dạy lại Cam", desc: "Cam đang hiểu sai. Bạn giảng lại cho Cam hiểu." },
    { id: "build", title: "Ghép câu, tranh đổi", desc: "Ghép đúng câu thì tranh hiện ra và chuyển động." }
  ];

  BS.render.lab = function (u, root) {
    var data = (window.BS_LABS || {})[u.id];
    root.appendChild(el("h2", { text: "Thử mới" }));
    if (!data) { root.appendChild(el("p", { class: "card", role: "status", text: "Unit này chưa có phần thử mới." })); return; }
    var menu = el("div", { class: "lab-menu" });
    var stage = el("div", { class: "lab-stage" });
    var buttons = {}, cleanup = null, current = null;

    function open(id) {
      if (cleanup) { try { cleanup(); } catch (e) { /* bo qua */ } cleanup = null; }
      BS.stopSpeak();
      current = id;
      GAMES.forEach(function (g) { buttons[g.id].setAttribute("aria-pressed", g.id === id ? "true" : "false"); });
      stage.textContent = "";
      var run = window.BSLab[id];
      if (typeof run !== "function") { stage.appendChild(el("p", { class: "card", role: "alert", text: "Không tải được trò này. Bạn tải lại trang nhé." })); return; }
      try { var r = run(stage, data, u.id); cleanup = typeof r === "function" ? r : null; }
      catch (e) { stage.textContent = ""; stage.appendChild(el("p", { class: "card", role: "alert", text: "Không hiển thị được trò này." })); }
    }

    GAMES.forEach(function (g) {
      var b = el("button", { type: "button", class: "lab-pick", "aria-pressed": "false", onclick: function () { if (current !== g.id) open(g.id); } },
        [el("strong", { text: g.title }), el("span", { text: g.desc })]);
      buttons[g.id] = b;
      menu.appendChild(b);
    });
    root.appendChild(menu);
    root.appendChild(stage);

    /* mo thang tro Ra bay khi vao bang link thach do */
    var onHash = function () { if (/^#bay=/.test(window.location.hash)) open("trap"); };
    window.addEventListener("hashchange", onHash);
    onHash();
    if (!current) stage.appendChild(el("p", { class: "muted", text: "Chọn một trò ở trên để bắt đầu." }));
  };
})();
