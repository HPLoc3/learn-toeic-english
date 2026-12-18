/* sync.js - đăng nhập Google (không bắt buộc) và đồng bộ tiến độ giữa các máy.
 * Chỉ gọi /api/ cùng nguồn. Chưa đăng nhập thì không gửi tiến độ đi đâu; trên máy chưa từng đăng nhập, trang bài học không gọi /api/.
 * Cần backup.js (BSBackup: parse kiểm từng trường, merge, buildFile) nạp trước.
 * Quy tắc: chỉ một bên đổi thì lấy bên đó (nút "Làm lại" không bị dữ liệu cũ làm sống lại); cả hai đổi mới gộp;
 * dữ liệu trống không bao giờ ghi đè dữ liệu đã có; đổi tài khoản trên cùng máy thì hỏi trước.
 * Cài đặt giao diện (prefs) giữ riêng theo từng máy. Phần logic nằm ở window.BSSync để kiểm bằng node. */
(function () {
  "use strict";
  var META_SUFFIX = ".sync", DELAY = 8000, MAX_WAIT = 60000, RESUME_GAP = 60000, MAX_BYTES = 1048576;

  function isObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
  function stable(x) {
    if (Array.isArray(x)) return "[" + x.map(stable).join(",") + "]";
    if (isObj(x)) return "{" + Object.keys(x).sort().map(function (k) { return JSON.stringify(k) + ":" + stable(x[k]); }).join(",") + "}";
    return JSON.stringify(x);
  }

  /* dạng chuẩn để so sánh: bỏ prefs, bỏ mục rỗng mà trang tự tạo ra khi chỉ mở bài */
  function canon(data) {
    var xp = isObj(data && data.xp) ? data.xp : {}, units = {};
    var src = isObj(data && data.units) ? data.units : {};
    Object.keys(src).forEach(function (id) {
      var u = src[id], out = {};
      if (!isObj(u)) return;
      ["known", "res", "scores", "ans", "last", "srs"].forEach(function (k) { if (isObj(u[k]) && Object.keys(u[k]).length) out[k] = u[k]; });
      if (isObj(u.game) && (u.game.best || u.game.bestCombo || u.game.plays)) out.game = u.game;
      if (Object.keys(out).length) units[id] = out;
    });
    var s = isObj(xp.streak) ? xp.streak : {};
    return stable({ total: Number(xp.total) || 0, days: xp.days || {}, once: xp.once || {},
      streak: { n: Number(s.n) || 0, best: Number(s.best) || 0, last: s.last || "" }, units: units });
  }
  var EMPTY = canon({});
  function hashOf(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return text.length + "-" + (h >>> 0).toString(16);
  }

  /* Trả "none" | "push" | "pull" | "merge". local/remote là chuỗi canon; remote null khi máy chủ chưa có gì. */
  function decide(local, remote, rev, meta, uid, choice) {
    var localEmpty = local === EMPTY, remoteEmpty = remote === null || remote === EMPTY;
    if (choice === "cloud" && (!remoteEmpty || (meta && meta.uid !== uid))) return "pull";
    if (localEmpty && remoteEmpty) return "none";
    if (remoteEmpty) {
      /* máy chủ trống: chỉ đẩy khi máy này có dữ liệu */
      return "push";
    }
    if (localEmpty) return "pull";
    if (local === remote) return "none";
    if (choice === "merge" || !meta || meta.uid !== uid) return "merge";
    var localChanged = hashOf(local) !== meta.hash, remoteChanged = rev !== meta.rev;
    if (localChanged && remoteChanged) return "merge";
    if (localChanged) return "push";
    if (remoteChanged) return "pull";
    return "none";
  }

  /* deps: { fetch, BS: {exportState, importState, KEY, dayKey}, BK: BSBackup, storage } */
  function createEngine(deps) {
    var BS = deps.BS, BK = deps.BK, storage = deps.storage, metaKey = BS.KEY + META_SUFFIX;
    function readMeta() {
      try { var m = JSON.parse(storage.getItem(metaKey)); return isObj(m) && typeof m.uid === "string" ? m : null; }
      catch (e) { return null; }
    }
    function writeMeta(m) { try { storage.setItem(metaKey, JSON.stringify(m)); } catch (e) { /* bỏ qua: lần sau sẽ gộp */ } }
    function clearMeta() { try { storage.removeItem(metaKey); } catch (e) { /* bỏ qua */ } }

    function call(method, path, body, uid) {
      var init = { method: method, credentials: "same-origin", cache: "no-store", headers: {} };
      if (body !== undefined) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(body); }
      if (uid) init.headers["X-TB-Account"] = uid;
      return deps.fetch(path, init).then(function (res) {
        return res.json().then(function (j) { return { status: res.status, body: j }; }, function () { return { status: res.status, body: null }; });
      });
    }

    function pack(state) {
      var file = JSON.parse(BK.buildFile(state));
      delete file.data.prefs;
      return JSON.stringify(file);
    }
    function tooBig(text) { return new deps.TextEncoder().encode(text).length > MAX_BYTES; }
    function clean(state) {
      var r = BK.parse(pack(state));
      return r.ok ? r.data : null;
    }

    function attempt(uid, choice, tries, applied) {
      return call("POST", "/api/progress/read", {}, uid).then(function (g) {
        if (g.status === 401) return { status: "signed-out", applied: applied };
        if (g.status !== 200 || !g.body || typeof g.body.rev !== "number") return { status: "error", applied: applied };
        var remote = null;
        if (g.body.data !== null) {
          var p = BK.parse(g.body.data);
          if (!p.ok) return { status: "error-remote", applied: applied }; /* không ghi đè thứ mình không đọc được */
          remote = p.data;
        }
        /* từ đây tới lúc áp dụng không có await: người học không thể ghi chen vào giữa */
        var current = BS.exportState();
        if (tooBig(pack(current))) return { status: "too-large", applied: applied };
        var local = clean(current);
        if (!local) return { status: "error-local", applied: applied };
        var meta = readMeta(), L = canon(local), R = remote ? canon(remote) : null;
        if (!choice && meta && meta.uid !== uid && L !== EMPTY) return { status: "ask-account", applied: applied };
        /* bản đọc cũ hơn mốc đã lưu (tab khác vừa ghi xong): đọc lại, không kéo lùi */
        if (meta && meta.uid === uid && g.body.rev < meta.rev) {
          if (tries > 1) return attempt(uid, choice, tries - 1, applied);
          meta = null; /* máy chủ thật sự đã lùi (khôi phục CSDL): bỏ mốc cũ và gộp, không kẹt mãi */
        }
        var action = decide(L, R, g.body.rev, meta, uid, choice);
        var next = local;
        if (action === "pull") next = remote || { v: 1, units: {} };
        if (action === "merge") next = clean(BK.merge(local, remote));
        if (!next) return { status: "error-local", applied: applied };
        var N = canon(next);
        if (N !== L) {
          var apply = JSON.parse(JSON.stringify(next));
          apply.prefs = current.prefs;
          /* trang đang mở giữ tham chiếu BS.unit(id): bài không có trong bản mới phải còn vỏ rỗng,
             nếu không đối tượng bị tách khỏi state và các câu trả lời sau đó mất lặng lẽ */
          Object.keys(current.units || {}).forEach(function (id) { if (!apply.units[id]) apply.units[id] = {}; });
          /* chỉ cất bản cũ khi liên kết tài khoản lần đầu hoặc người học tự chọn; kéo định kỳ không chiếm ô khôi phục */
          var linking = !applied && (!!choice || !meta || meta.uid !== uid);
          var done = linking ? BK.safeApply(storage, BS.KEY + ".bak", current, function () { return BS.importState(apply); }) : BS.importState(apply) === true;
          if (!done) return { status: "error-save", applied: applied };
          applied = true;
        }
        var mustPush = action === "push" || (action === "merge" && N !== R);
        if (!mustPush) {
          /* "none" với hai bên khác nhau chỉ xảy ra khi không bên nào đổi: giữ nguyên mốc cũ */
          if (action !== "none" || L === R || R === null) writeMeta({ uid: uid, rev: g.body.rev, hash: hashOf(N) });
          return { status: "ok", applied: applied };
        }
        var payload = pack(next);
        if (tooBig(payload)) return { status: "too-large", applied: applied };
        return call("PUT", "/api/progress", { baseRev: g.body.rev, data: payload }, uid).then(function (w) {
          if (w.status === 200 && w.body) { writeMeta({ uid: uid, rev: w.body.rev, hash: hashOf(N) }); return { status: "ok", applied: applied }; }
          if (w.status === 409 && tries > 1) return attempt(uid, choice, tries - 1, applied);
          if (w.status === 401) return { status: "signed-out", applied: applied };
          return { status: "error", applied: applied };
        });
      });
    }

    var chain = Promise.resolve();
    /* các lần đồng bộ chạy nối tiếp nhau, không chồng lên nhau */
    function sync(uid, choice) {
      var run = chain.then(function () { return attempt(uid, choice || null, 3, false); })
        .catch(function () { return { status: "offline", applied: false }; });
      chain = run;
      return run;
    }

    return {
      sync: sync, readMeta: readMeta, clearMeta: clearMeta,
      me: function () {
        return call("POST", "/api/me", {}).then(function (r) { return r.status === 200 && r.body ? r.body : null; }, function () { return null; });
      },
      logout: function (uid) { return call("POST", "/api/auth/logout", {}, uid).then(function (r) { return r.status === 200; }, function () { return false; }); },
      deleteAccount: function (uid) {
        return call("DELETE", "/api/account", {}, uid).then(function (r) {
          if (r.status !== 200) return false;
          var m = readMeta();
          if (m) writeMeta({ uid: m.uid, rev: 0, hash: "" }); /* giữ chủ cũ: tài khoản đăng nhập sau được hỏi trước khi gộp */
          return true;
        }, function () { return false; });
      },
      /* xóa tiến độ trên máy này (dùng sau khi đã đồng bộ xong và đăng xuất) */
      wipeDevice: function () {
        var prefs = BS.exportState().prefs;
        if (BS.importState({ v: 1, prefs: prefs, units: {} }) !== true) return false;
        try { storage.removeItem(BS.KEY + ".bak"); } catch (e) { return false; }
        clearMeta();
        return true;
      }
    };
  }

  window.BSSync = { canon: canon, hashOf: hashOf, decide: decide, createEngine: createEngine, EMPTY: EMPTY };

  /* ---------- giao diện ---------- */
  if (typeof document === "undefined") return;

  var MSG = {
    ok: "Đã đồng bộ.",
    offline: "Chưa kết nối được máy chủ. Tiến độ vẫn được lưu trên máy này và sẽ đồng bộ sau.",
    error: "Chưa đồng bộ được. Tiến độ vẫn được lưu trên máy này.",
    "error-remote": "Không đọc được bản trên máy chủ nên chưa đồng bộ. Hãy tải lại trang để cập nhật phiên bản mới.",
    "error-local": "Tiến độ trên máy này có mục không hợp lệ nên chưa đồng bộ.",
    "error-save": "Không lưu được vào trình duyệt này nên chưa đồng bộ.",
    "too-large": "Tiến độ đã vượt giới hạn 1 MB nên không đồng bộ được. Tiến độ vẫn được lưu trên máy này.",
    "signed-out": "Phiên đăng nhập đã hết. Hãy đăng nhập lại để đồng bộ.",
    "ask-account": "Tiến độ trên máy này thuộc một tài khoản khác. Hãy mở trang chủ, mục Đăng nhập & đồng bộ, để chọn cách xử lý."
  };

  function init() {
    var BS = window.BS, BK = window.BSBackup;
    if (!BS || !BK || !window.fetch) return;
    var engine = createEngine({ fetch: function (u, i) { return window.fetch(u, i); }, TextEncoder: window.TextEncoder, BS: BS, BK: BK, storage: window.localStorage });
    var root = document.getElementById("account-root"), accountLink = document.getElementById("account-link");
    var signinParam = null;
    try {
      var url = new URL(window.location.href);
      signinParam = url.searchParams.get("signin");
      if (signinParam) { url.searchParams.delete("signin"); window.history.replaceState(null, "", url.pathname + url.search + url.hash); }
    } catch (e) { /* bỏ qua */ }
    /* ngoài trang chủ, người chưa từng đăng nhập không gửi request nào */
    if (!root && !engine.readMeta()) return;

    var el = BS.el, uid = null, lastRun = 0, timer = null, firstPending = 0, touched = false, statusText = "", view = null;
    ["pointerdown", "keydown"].forEach(function (t) { document.addEventListener(t, function () { touched = true; }, { capture: true, passive: true }); });

    function setStatus(text) { statusText = text; if (view) view.status.textContent = text; }

    function run(choice) {
      if (!uid) return Promise.resolve({ status: "signed-out", applied: false });
      if (timer) { clearTimeout(timer); timer = null; }
      firstPending = 0;
      lastRun = Date.now();
      return engine.sync(uid, choice).then(function (r) {
        setStatus(MSG[r.status] || MSG.error);
        if (r.status === "signed-out") { uid = null; render({ configured: true, user: null }); }
        if (r.status === "ask-account") askAccount();
        /* tiến độ vừa tải về: vẽ lại trang, trừ khi người học đang thao tác */
        if (r.applied) {
          if (!touched) window.location.reload();
          else setStatus("Đã tải tiến độ mới. Tải lại trang để xem đầy đủ.");
        }
        return r;
      });
    }

    function schedule() {
      if (!uid) return;
      var now = Date.now();
      if (!firstPending) firstPending = now;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { timer = null; run(); }, Math.max(0, Math.min(DELAY, firstPending + MAX_WAIT - now)));
    }

    function button(text, onClick, main) {
      return el("button", { type: "button", class: "btn bk-btn" + (main ? " bk-go" : ""), text: text, onclick: onClick });
    }
    /* xác nhận hai bước cho thao tác xóa */
    function confirmBox(box, question, yesText, action) {
      box.textContent = "";
      var no = button("Giữ nguyên", function () { box.textContent = ""; });
      box.appendChild(el("p", { class: "bk-note bk-sure", text: question }));
      box.appendChild(el("div", { class: "bk-row" }, [button(yesText, function () { box.textContent = ""; action(); }, true), no]));
      no.focus();
    }
    function askAccount() {
      if (!view) return;
      view.fold.open = true;
      view.extra.textContent = "";
      view.extra.appendChild(el("p", { class: "bk-note bk-sure", text: "Máy này đang giữ tiến độ của một tài khoản khác. Nếu chọn dùng tiến độ của tài khoản này, tiến độ trên máy sẽ bị thay. Nếu tài khoản này chưa có tiến độ, bạn sẽ bắt đầu từ đầu. Tiến độ cũ trên máy có thể lấy lại ở mục Sao lưu & khôi phục." }));
      view.extra.appendChild(el("div", { class: "bk-row" }, [
        button("Dùng tiến độ của tài khoản này", function () { view.extra.textContent = ""; run("cloud"); }, true),
        button("Gộp tiến độ trên máy vào tài khoản này", function () { view.extra.textContent = ""; run("merge"); })
      ]));
    }

    function signOut() {
      engine.logout(uid).then(function (ok) {
        if (!ok) { setStatus("Chưa đăng xuất được. Hãy thử lại khi có mạng."); return; }
        uid = null; statusText = "Đã đăng xuất. Tiến độ vẫn còn trên máy này."; render({ configured: true, user: null });
      });
    }

    function render(me) {
      if (!root) return;
      root.textContent = ""; view = null;
      if (accountLink) {
        accountLink.hidden = !me || !me.configured;
        accountLink.textContent = me && me.user ? "Đồng bộ tiến độ" : "Đăng nhập & đồng bộ";
      }
      if (!me || !me.configured) return; /* chưa cấu hình máy chủ: không hiện gì */
      var status = el("p", { class: "bk-mine", role: "status", text: statusText });
      var extra = el("div", { class: "bk-panel" });
      var privacy = el("p", { class: "bk-note" }, [el("a", { href: "privacy.html", text: "Quyền riêng tư: trang lưu những gì" })]);
      var parts;
      if (!me.user) {
        parts = [
          el("p", { class: "bk-note", text: "Không bắt buộc. Đăng nhập để tiến độ tự đồng bộ giữa điện thoại và máy tính. Trang chỉ lưu mã tài khoản Google và tiến độ học, không nhận email hay tên của bạn." }),
          el("div", { class: "bk-row" }, [el("a", { class: "btn bk-btn bk-go", href: "api/auth/login", text: "Đăng nhập bằng Google" })]),
          status, privacy
        ];
      } else {
        parts = [
          el("p", { class: "bk-note", text: "Bạn đã đăng nhập bằng Google. Tiến độ được đồng bộ tự động." }),
          status,
          el("div", { class: "bk-row" }, [
            button("Đồng bộ ngay", function () { setStatus("Đang đồng bộ..."); run(); }, true),
            button("Đăng xuất", function () {
              setStatus("Đang đồng bộ trước khi đăng xuất...");
              run().then(function (r) {
                if (r.status === "ok") { signOut(); return; }
                if (!view) return;
                confirmBox(view.extra, "Chưa đồng bộ được, nên phần mới học chỉ còn trên máy này. Vẫn đăng xuất?", "Vẫn đăng xuất", signOut);
              });
            })
          ]),
          el("div", { class: "bk-row" }, [
            button("Đăng xuất và xóa tiến độ trên máy này", function () {
              confirmBox(extra, "Dùng khi đây là máy dùng chung. Tiến độ được đồng bộ lên tài khoản trước, rồi mới xóa khỏi máy.", "Đăng xuất và xóa", function () {
                run().then(function (r) {
                  if (r.status !== "ok") { setStatus("Chưa đồng bộ được nên chưa xóa gì. " + (MSG[r.status] || "")); return; }
                  engine.logout(uid).then(function (ok) {
                    if (!ok) { setStatus("Chưa đăng xuất được nên chưa xóa gì."); return; }
                    uid = null;
                    var wiped = engine.wipeDevice();
                    statusText = wiped ? "Đã đăng xuất và xóa tiến độ trên máy này." : "Đã đăng xuất. Trình duyệt chưa xóa được hết tiến độ trên máy này.";
                    render({ configured: true, user: null });
                  });
                });
              });
            }),
            button("Xóa tài khoản và dữ liệu trên máy chủ", function () {
              confirmBox(extra, "Tiến độ trên máy chủ sẽ bị xóa vĩnh viễn, không lấy lại được. Tiến độ trên máy này được giữ nguyên.", "Xóa vĩnh viễn", function () {
                engine.deleteAccount(uid).then(function (ok) {
                  if (!ok) { setStatus("Chưa xóa được. Hãy thử lại khi có mạng."); return; }
                  uid = null; statusText = "Đã xóa tài khoản và dữ liệu trên máy chủ."; render({ configured: true, user: null });
                });
              });
            })
          ]),
          extra, privacy
        ];
      }
      var fold = el("details", { class: "fold bk" }, [el("summary", { text: me.user ? "Đồng bộ tiến độ (đã đăng nhập)" : "Đăng nhập để đồng bộ tiến độ" }), el("div", { class: "bk-body" }, parts)]);
      if (signinParam) fold.open = true;
      root.appendChild(fold);
      view = { status: status, extra: extra, fold: fold };
    }

    if (accountLink) accountLink.addEventListener("click", function () {
      if (view) view.fold.open = true;
    });
    engine.me().then(function (me) {
      if (me && me.user) uid = me.user.id;
      if (signinParam === "error") statusText = "Đăng nhập không thành công. Hãy thử lại.";
      render(me);
      if (uid) run();
    });

    document.addEventListener("bs:save", schedule);
    document.addEventListener("bs:import", schedule);
    window.addEventListener("online", function () { if (uid) run(); });
    document.addEventListener("visibilitychange", function () {
      if (!uid) return;
      if (document.visibilityState === "hidden") { if (timer) run(); }
      else if (Date.now() - lastRun > RESUME_GAP) { touched = true; run(); } /* quay lại tab: không tự tải lại trang */
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
