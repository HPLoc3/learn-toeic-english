(function () {
  "use strict";

  const MAX_EXPLANATION = 300;
  const MAX_QUESTION = 500;

  function shuffle(items, random) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function sceneAlt(scenes, img) {
    const scene = scenes.find(function (item) { return item.img === img; });
    return scene ? scene.alt_vi : "";
  }

  function buildQuestion(situation, explanation) {
    if (!explanation.trim() || explanation.length > MAX_EXPLANATION) return null;
    const intro = "Nhận xét ngắn lời giảng tiếng Anh sau. Tình huống: ";
    const label = "\nLời giảng: ";
    const room = MAX_QUESTION - intro.length - label.length - explanation.length;
    const context = situation.length <= room ? situation : situation.slice(0, room - 1).trimEnd() + "…";
    return intro + context + label + explanation;
  }

  // The lesson data mixes Vietnamese prose with English examples and vocabulary.
  function englishParts(text) {
    const english = /"([^"]+)"|(?<![\p{L}\p{M}\p{N}])(She is (?:looking at a document|typing)|putting on|wearing|glasses|cup|V-ing|wipe|wipping|wiping|ing|typeing|typing|type|makeing|making|make|pointing|painting|does|she|he|be|is|e|p)(?![\p{L}\p{M}\p{N}])/giu;
    const parts = [];
    let end = 0;
    for (const match of text.matchAll(english)) {
      const quoted = match[1] !== undefined;
      const start = match.index + (quoted ? 1 : 0);
      if (start > end) parts.push({ text: text.slice(end, start) });
      parts.push({ text: quoted ? match[1] : match[0], lang: "en" });
      end = match.index + match[0].length - (quoted ? 1 : 0);
    }
    if (end < text.length) parts.push({ text: text.slice(end) });
    return parts;
  }

  async function post(body, signal) {
    const response = await window.fetch("api/chat", {
      method: "POST", cache: "no-store", credentials: "same-origin",
      headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: signal
    });
    const parsed = await response.json().catch(function () { return {}; });
    return { status: response.status, body: parsed || {} };
  }

  window.BSLab = window.BSLab || {};
  window.BSLabPure = window.BSLabPure || {};
  window.BSLabPure.teach = { shuffle: shuffle, sceneAlt: sceneAlt, buildQuestion: buildQuestion, englishParts: englishParts };

  window.BSLab.teach = function (host, data, unitId) {
    const BS = window.BS;
    const el = BS.el;
    const lessons = data.teach;
    const totalChecks = lessons.reduce(function (sum, item) { return sum + item.checks.length; }, 0);
    const app = el("section", { class: "lab-teach-game", "aria-label": "Dạy lại Cam" });
    host.appendChild(app);

    let lessonIndex = 0, firstTry = 0, correctChecks = 0;
    let stopped = false, mascot, availabilityRequest, replyRequest;
    let aiEnabled = false, syncAi = function () {};

    function mixed(node, text) {
      node.textContent = "";
      englishParts(text).forEach(function (part) {
        node.appendChild(el("span", { lang: part.lang, text: part.text }));
      });
    }

    function button(text, action, primary) {
      return el("button", {
        type: "button",
        class: "lab-teach-button btn" + (primary ? " btn-primary" : ""),
        text: text,
        onclick: action
      });
    }

    function status() {
      return el("p", { class: "lab-teach-status", role: "status", "aria-atomic": "true" });
    }

    function online() {
      return window.navigator.onLine !== false;
    }

    function active() {
      return !stopped && app.isConnected;
    }

    async function checkAvailability() {
      if (availabilityRequest) availabilityRequest.abort();
      aiEnabled = false;
      syncAi();
      if (!online() || typeof window.fetch !== "function") return;

      const request = new AbortController();
      availabilityRequest = request;
      try {
        const result = await post({ status: true }, request.signal);
        if (active() && online() && !request.signal.aborted) {
          aiEnabled = result.status === 200 && result.body.enabled === true;
          syncAi();
        }
      } catch {
        // A failed availability check leaves the offline lesson playable.
      } finally {
        if (availabilityRequest === request) availabilityRequest = null;
      }
    }

    function makeAi(situation) {
      const noteId = "lab-teach-ai-note-" + unitId;
      const input = el("textarea", { class: "lab-teach-input", maxlength: MAX_EXPLANATION, rows: 3 });
      const feedback = status();
      feedback.classList.add("lab-teach-ai-reply");
      const send = button("Nhờ Cam AI nhận xét", submit);
      send.setAttribute("aria-describedby", noteId);
      const controls = el("div", { class: "lab-teach-ai", hidden: true }, [
        el("label", { class: "lab-teach-label" }, ["Giảng lại bằng lời của bạn", input]),
        el("p", {
          id: noteId, class: "lab-teach-note",
          text: "Lời giảng sẽ được gửi tới AI của Cloudflare và tính 1 lượt hỏi trong ngày. Đừng nhập thông tin cá nhân. Nhận xét của AI có thể sai."
        }),
        send
      ]);
      syncAi = function () {
        controls.hidden = !aiEnabled || !online();
        feedback.hidden = !online();
      };
      syncAi();

      async function submit() {
        const chat = window.BSChat;
        if (!active() || !aiEnabled || !online() || replyRequest || !chat) return;
        const question = buildQuestion(situation, input.value);
        if (!question) {
          feedback.textContent = "Hãy nhập lời giảng từ 1 đến 300 ký tự.";
          input.focus();
          return;
        }

        const request = new AbortController();
        replyRequest = request;
        input.readOnly = true;
        send.setAttribute("aria-disabled", "true");
        feedback.textContent = "Cam AI đang đọc lời giảng của bạn…";
        let result;
        try {
          result = await post(chat.payload(null, [], question), request.signal);
        } catch {
          result = { status: 0, body: {} };
        }
        if (!active() || request.signal.aborted) return;

        replyRequest = null;
        input.readOnly = false;
        send.removeAttribute("aria-disabled");
        if (result.status === 200 && typeof result.body.reply === "string") {
          feedback.textContent = result.body.reply;
        } else {
          feedback.textContent = chat.errorText(result.status, result.body.error);
          if (result.status === 503) {
            aiEnabled = false;
            syncAi();
            feedback.tabIndex = -1;
            feedback.focus();
          }
        }
      }

      return el("div", {}, [controls, feedback]);
    }

    function clearLesson() {
      if (replyRequest) replyRequest.abort();
      replyRequest = null;
      syncAi = function () {};
      if (mascot) mascot.destroy();
      mascot = null;
      BS.stopSpeak();
    }

    function renderLesson() {
      clearLesson();
      app.textContent = "";
      const item = lessons[lessonIndex];
      if (!item) {
        const summaryId = "lab-teach-summary-" + unitId;
        const heading = el("h3", { class: "lab-teach-title", tabindex: "-1", "aria-describedby": summaryId, text: "Tổng kết" });
        const summary = el("div", { id: summaryId, role: "status" }, [
          el("p", { text: "Giảng đúng ngay lần đầu: " + firstTry + "/" + lessons.length + " bài." }),
          el("p", { text: "Chấm đúng: " + correctChecks + "/" + totalChecks + " câu." })
        ]);
        app.append(heading, summary, button("Học lại", function () {
          lessonIndex = firstTry = correctChecks = 0;
          renderLesson();
        }, true));
        heading.focus();
        return;
      }

      const progressId = "lab-teach-progress-" + unitId;
      const alt = sceneAlt(data.scenes, item.img);
      const title = el("h3", { class: "lab-teach-title", tabindex: "-1", "aria-describedby": progressId });
      mixed(title, item.title_vi);
      const portrait = el("span", { class: "lab-teach-portrait", "aria-hidden": "true" });
      const claim = el("p", { class: "lab-teach-claim" });
      mixed(claim, item.claim_vi);
      const reply = status();
      const checks = el("div", { class: "lab-teach-checks", hidden: true });
      const ai = el("div", {});
      const choices = el("div", { class: "lab-teach-choices" }, [
        el("h4", { class: "lab-teach-subtitle", text: "Bạn sẽ giảng thế nào?" })
      ]);
      let attempts = 0, checkIndex = 0;
      let understood = false;
      shuffle(item.reasons, Math.random).forEach(function (reason) {
        const choice = button("", function () {
          if (understood || stopped) return;
          attempts++;
          mixed(reply, "Cam: " + reason.fb_vi);
          reply.dataset.tone = reason.ok ? "ok" : "try";
          if (mascot) mascot.set(reason.ok ? "proud" : "worried");
          if (!reason.ok) return;

          understood = true;
          if (attempts === 1) firstTry++;
          choices.hidden = true;
          checks.hidden = false;
          ai.appendChild(makeAi(item.claim_vi + " Tranh: " + alt));
          renderCheck();
        });
        mixed(choice, reason.t);
        choices.appendChild(choice);
      });

      function renderCheck() {
        const check = item.checks[checkIndex];
        const instruction = {
          spell: "Cam viết đúng chính tả chưa?",
          be: "Cam nói đúng ngữ pháp chưa?"
        }[item.id] || "Câu của Cam có đúng với tranh không?";
        const heading = el("h4", {
          class: "lab-teach-subtitle", tabindex: "-1",
          text: "Cam làm thử · Câu " + (checkIndex + 1) + "/" + item.checks.length
        });
        const result = status();
        const audio = status();
        let graded = false;
        const yes = button("Đúng rồi", function () { grade(true); });
        const no = button("Chưa đúng", function () { grade(false); });
        const lastCheck = checkIndex === item.checks.length - 1;
        const next = button(lastCheck ? (lessonIndex === lessons.length - 1 ? "Xem tổng kết" : "Bài tiếp theo") : "Câu tiếp theo", function () {
          BS.stopSpeak();
          if (lastCheck) {
            lessonIndex++;
            renderLesson();
          } else {
            checkIndex++;
            renderCheck();
          }
        }, true);
        next.hidden = true;

        function grade(answer) {
          if (graded || stopped) return;
          graded = true;
          const correct = answer === check.right;
          if (correct) correctChecks++;
          mixed(result, (correct ? "Bạn chấm đúng. " : "Bạn chấm chưa đúng. ") + check.why_vi);
          result.dataset.tone = correct ? "ok" : "try";
          [yes, no].forEach(function (option) {
            option.setAttribute("aria-disabled", "true");
            option.tabIndex = -1;
          });
          next.hidden = false;
        }

        checks.textContent = "";
        checks.append(heading, el("p", { class: "lab-teach-instruction", text: instruction }),
          el("p", { class: "lab-teach-sentence", lang: "en", text: check.cam }),
          button("Nghe Cam nói", function () {
            audio.textContent = BS.speak(check.cam) ? "" : "Thiết bị chưa phát được giọng đọc tiếng Anh.";
          }), audio, el("div", { class: "lab-teach-actions" }, [yes, no]), result, next);
        heading.focus();
      }

      app.append(el("p", {
        id: progressId, class: "lab-teach-progress", text: "Bài " + (lessonIndex + 1) + "/" + lessons.length
      }), title, el("div", { class: "lab-teach-layout" }, [
        el("img", { class: "lab-teach-image", src: item.img, alt: alt }),
        el("div", { class: "lab-teach-content" }, [
          el("div", { class: "lab-teach-dialogue" }, [
            portrait, el("div", { class: "lab-teach-bubble" }, [el("strong", { text: "Cam" }), claim])
          ]),
          choices, reply, checks, ai
        ])
      ]));
      if (BS.mascot && BS.mascot.mount) mascot = BS.mascot.mount(portrait, { variant: "mini", mood: "worried" });
      title.focus();
    }

    window.addEventListener("online", checkAvailability);
    window.addEventListener("offline", checkAvailability);
    renderLesson();
    checkAvailability();

    return function cleanup() {
      stopped = true;
      window.removeEventListener("online", checkAvailability);
      window.removeEventListener("offline", checkAvailability);
      if (availabilityRequest) availabilityRequest.abort();
      clearLesson();
      app.remove();
    };
  };
})();
