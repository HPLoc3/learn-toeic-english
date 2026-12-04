/* Cam trả lời bằng AI trong bảng gợi ý. Chỉ hiện khi máy chủ báo đã bật.
   Không sửa các bộ máy bài tập: theo dõi ô kết quả .fb, có nội dung thì đặt nút ngay sau, bị xóa thì gỡ nút. */
(function () {
  "use strict";
  var API = "api/chat", MAX = { question: 9000, result: 6000, picked: 300, user: 500, assistant: 1500, history: 6 };
  var QUICK_EXERCISE = ["Vì sao đáp án này đúng?", "Vì sao lựa chọn khác sai?", "Cho mình hai ví dụ trong hội thoại."];
  var QUICK_GENERAL = ["Chào khách ở quán cà phê thế nào?", "Đóng vai Nam để mình tập làm quen nhé.", "Sửa giúp mình một câu giới thiệu tên."];
  var NOTE = "Khi bạn hỏi, câu hỏi và vài lượt trò chuyện gần nhất được gửi đến AI của Cloudflare. Nếu hỏi về bài tập, nội dung câu đã chấm, câu trả lời của bạn và lời giải cũng được gửi. Cam không gửi tiến độ hay gợi ý học. Trang không lưu nội dung hỏi đáp. Để giới hạn lượt, trang lưu số lượt hỏi mỗi ngày kèm mã băm địa chỉ IP và xóa số liệu cũ khi có lượt hỏi vào ngày sau. Đừng nhập thông tin cá nhân.";

  function clip(s, n) { s = String(s || "").replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim(); return s.length > n ? s.slice(0, n) : s; }
  function lines(root) {
    var out = [];
    (function walk(n) {
      if (n.nodeType === 3) { out.push(n.nodeValue); return; }
      if (n.nodeType !== 1 || n.hidden) return;
      var cl = n.classList;
      if (n !== root && cl && (cl.contains("fb") || cl.contains("cb-ask") || cl.contains("listen-btns"))) return;
      Array.prototype.forEach.call(n.childNodes, walk);
      out.push(/^(P|DIV|LI|H[1-6]|UL|OL|SECTION|TABLE|TR|BUTTON)$/.test(n.nodeName) ? "\n" : " ");
    })(root);
    return out.join("");
  }
  /* ngữ cảnh lấy từ khối chứa ô kết quả: đề, lựa chọn, lời giải đang hiển thị */
  function contextOf(fb) {
    var box = fb.parentNode, picked = [];
    Array.prototype.forEach.call(box.querySelectorAll('button[aria-pressed="true"]'), function (b) { picked.push(b.textContent); });
    Array.prototype.forEach.call(box.querySelectorAll("input"), function (i) {
      if (i.type === "radio" || i.type === "checkbox") { if (i.checked) picked.push(i.value); } else if (i.value) picked.push(i.value);
    });
    /* bài đọc: đoạn văn (.rd-doc) nằm ngoài khối câu hỏi nên phải lấy thêm */
    var set = fb.closest ? fb.closest(".rd-set") : null, doc = set ? set.querySelector(".rd-doc") : null;
    var head = doc && !box.contains(doc) ? "Đoạn văn:\n" + lines(doc) + "\nCâu hỏi:\n" : "";
    return { question: clip(head + lines(box), MAX.question) || "(không có nội dung)", result: clip(lines(fb), MAX.result), picked: clip(picked.join("; "), MAX.picked) };
  }

  /* gửi tối đa 7 tin: các cặp đã trả lời gần nhất + câu hỏi mới */
  function payload(ctx, history, question) {
    var msgs = history.slice(-MAX.history).map(function (m) { return { role: m.role, content: clip(m.content, MAX[m.role]) }; });
    msgs.push({ role: "user", content: clip(question, MAX.user) });
    return ctx ? { context: ctx, messages: msgs } : { mode: "general", messages: msgs };
  }
  function errorText(status, code) {
    if (status === 429 && code === "total") return "Hôm nay Cam đã hết lượt chung của cả trang. Lượt mới có sau 7 giờ sáng (giờ Việt Nam).";
    if (status === 429) return "Bạn đã dùng hết lượt hỏi hôm nay. Lượt mới có sau 7 giờ sáng (giờ Việt Nam).";
    if (status === 503) return "Tính năng hỏi Cam đang tắt.";
    if (status === 400 || status === 413) return "Cam không đọc được yêu cầu này. Bạn thử tải lại trang nhé.";
    if (status === 502) return "AI chưa trả lời được. Có thể hôm nay đã hết lượt chung, bạn thử lại sau nhé.";
    return "Không gửi được. Bạn kiểm tra mạng rồi thử lại.";
  }
  function post(body) {
    return fetch(API, { method: "POST", cache: "no-store", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }

  window.BSChat = { contextOf: contextOf, payload: payload, errorText: errorText };
  var BS = window.BS;
  if (!BS || typeof document === "undefined") return;
  var el = BS.el, statusRequest;

  function checkEnabled() {
    if (!statusRequest) {
      statusRequest = post({ status: true }).then(function (r) {
        if (r.status === 200 && r.body && typeof r.body.enabled === "boolean") return r.body.enabled;
        statusRequest = null;
        return false;
      }).catch(function () { statusRequest = null; return false; });
    }
    return statusRequest;
  }

  function graded(fb) { return fb.isConnected && !!fb.textContent.trim(); }

  function mount(panel, scroll, close, closeButton, showGuide) {
    var ui = {}, session = null, enabled = false;
    var root = document.getElementById("unit-main");

    function available() { return enabled && navigator.onLine !== false; }

    function line(role, message) {
      var p = el("p", { class: "cb-msg cb-" + role, text: message });
      if (role !== "error") {
        p.prepend(el("span", { class: "cb-sr", text: role === "user" ? "Bạn: " : "Cam: " }));
      }
      ui.log.appendChild(p);
      return p;
    }

    function busy(value) {
      if (value && (document.activeElement === ui.send || ui.quick.contains(document.activeElement))) ui.input.focus();
      ui.send.disabled = value;
      ui.input.readOnly = value;
    }

    function ask(question) {
      var s = session, q = clip(question, MAX.user);
      if (!q || !s || s.busy || !available() || !panel.open) return;
      s.busy = true;
      busy(true);
      showGuide(false);
      ui.quick.hidden = true;
      var mine = line("user", q), wait = line("assistant", "Đang trả lời…");
      var draft = ui.input.value;
      ui.input.value = "";
      scroll.scrollTop = scroll.scrollHeight;
      post(payload(s.context, s.history, q)).catch(function () { return { status: 0, body: {} }; }).then(function (r) {
        if (session !== s || !panel.open) return;
        if (s.fb && !graded(s.fb)) { close(); return; }
        var atEnd = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 24;
        s.busy = false;
        busy(false);
        wait.remove();
        var reply;
        if (r.status === 200 && r.body && typeof r.body.reply === "string") {
          s.history = s.history.concat({ role: "user", content: q }, { role: "assistant", content: r.body.reply }).slice(-MAX.history);
          reply = line("assistant", r.body.reply);
          ui.left.textContent = typeof r.body.remaining === "number" ? "Còn " + r.body.remaining + " lượt hỏi hôm nay." : "";
        } else {
          mine.remove();
          ui.input.value = draft || q;
          reply = line("error", errorText(r.status, r.body && r.body.error));
          if (r.status === 503) {
            s.disabled = true;
            ui.back.hidden = true;
            ui.left.textContent = "";
            busy(true);
            setEnabled(false);
          } else {
            ui.quick.hidden = s.history.length > 0;
          }
        }
        // Giữ đầu câu trả lời trong tầm nhìn nếu câu dài hơn vùng cuộn.
        if (atEnd && !ui.area.hidden) scroll.scrollTop = reply.offsetTop;
      });
    }

    function reset(fb) {
      session = { fb: fb, context: fb ? contextOf(fb) : null, history: [], busy: false };
      if (!ui.area) return;
      ui.mode.textContent = fb ? "Cam đang trả lời về câu bài tập vừa chấm." : "Hỏi Cam về tiếng Anh giao tiếp hoặc cách dùng trang.";
      ui.back.hidden = !fb;
      ui.log.textContent = "";
      ui.left.textContent = "";
      ui.input.value = "";
      ui.input.placeholder = fb ? "Hỏi về câu này…" : "Nhập câu hỏi…";
      ui.quick.textContent = "";
      ui.quick.hidden = false;
      (fb ? QUICK_EXERCISE : QUICK_GENERAL).forEach(function (q) {
        ui.quick.appendChild(el("button", { type: "button", class: "btn cb-chip", text: q, onclick: function () { ask(q); } }));
      });
      ui.privacy.open = false;
      busy(false);
    }

    function build() {
      ui.mode = el("h3", { id: "cam-chat-mode" });
      ui.back = el("button", { type: "button", class: "btn", text: "Về hỏi chung", onclick: function () {
        ui.input.focus();
        reset();
        scroll.scrollTop = 0;
      } });
      ui.privacy = el("details", { class: "cb-privacy" }, [
        el("summary", { text: "Dữ liệu gửi khi hỏi Cam" }), el("p", { text: NOTE })
      ]);
      ui.quick = el("div", { class: "cb-quick" });
      ui.log = el("div", { class: "cb-log", role: "log", "aria-label": "Trò chuyện với Cam", "aria-live": "polite" });
      ui.left = el("p", { class: "cb-left", role: "status" });
      ui.area = el("section", { class: "cb-area", "aria-labelledby": "cam-chat-mode", hidden: true }, [
        ui.mode, ui.back, ui.privacy, ui.quick, ui.log, ui.left
      ]);
      scroll.appendChild(ui.area);
      ui.input = el("textarea", { class: "inp cb-input", id: "cam-question", rows: "1", maxlength: String(MAX.user),
        "aria-describedby": "cam-ai-note" });
      ui.send = el("button", { type: "submit", class: "btn btn-primary", text: "Gửi" });
      ui.form = el("form", { class: "cb-form", hidden: true }, [
        el("label", { for: "cam-question", text: "Hỏi Cam" }),
        el("span", { id: "cam-ai-note", class: "muted", text: "Câu trả lời do AI tạo và có thể sai." }),
        ui.input, ui.send
      ]);
      ui.form.addEventListener("submit", function (e) { e.preventDefault(); ask(ui.input.value); });
      ui.input.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(ui.input.value); }
      });
      panel.appendChild(ui.form);
    }

    function syncButtons() {
      if (session && session.fb && !graded(session.fb)) close();
      root.querySelectorAll(".fb").forEach(function (fb) {
        var btn = fb.cbBtn;
        if (graded(fb)) {
          if ((!btn || !btn.isConnected) && available()) {
            btn = el("button", { type: "button", class: "btn cb-ask", "aria-haspopup": "dialog", "aria-controls": "cam-panel",
              onclick: function () { BS.coach.open(btn, fb); } }, [BS.icon("chat"), " Hỏi Cam"]);
            fb.cbBtn = btn;
            fb.parentNode.insertBefore(btn, fb.nextSibling);
          }
          if (btn) btn.hidden = !available();
        } else if (btn) {
          btn.remove();
          fb.cbBtn = null;
        }
      });
    }

    function syncVisibility() {
      if (ui.area) {
        var hide = !available() && !(session && session.disabled);
        if (hide && (ui.area.contains(document.activeElement) || ui.form.contains(document.activeElement))) closeButton.focus();
        ui.area.hidden = ui.form.hidden = hide;
        if (hide) showGuide(true);
      }
      if (root) syncButtons();
    }

    function setEnabled(value) {
      if (value && !ui.area) {
        build();
        if (session) reset(session.fb);
        if (root) {
          new MutationObserver(syncButtons).observe(root, { childList: true, subtree: true, characterData: true });
          document.addEventListener("bs:tab", function () { if (session && session.fb) close(); });
        }
      }
      enabled = value;
      syncVisibility();
    }

    function probe() {
      if (!statusRequest && navigator.onLine !== false) checkEnabled().then(setEnabled);
    }

    window.addEventListener("offline", syncVisibility);
    window.addEventListener("online", function () {
      syncVisibility();
      if (root || panel.open) probe();
    });
    if (root) probe();
    return {
      open: function (fb) { reset(fb); syncVisibility(); probe(); },
      clear: function () { session = null; }
    };
  }

  BS.chat = { mount: mount };
})();
