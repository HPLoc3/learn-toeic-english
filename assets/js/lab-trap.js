(function () {
  "use strict";

  const parts = ["s", "v", "o"];
  const partNames = ["Chủ ngữ", "Động từ", "Tân ngữ"];
  const letters = ["A", "B", "C", "D"];
  const correct = "000";
  const prefix = "#bay=";

  function validateTrap(scene, code, used) {
    if (typeof code !== "string" || code.length !== 3 || !/^[0-9]{3}$/.test(code) ||
        parts.some((part, i) => Number(code[i]) >= scene[part].length)) return "incomplete";
    if (code === correct) return "correct";
    return used.includes(code) ? "duplicate" : "ok";
  }

  function encodeHash(scene, traps, position) {
    if (!scene || typeof scene.key !== "string" || /[^a-z0-9-]/.test(scene.key) || !scene.key ||
        !Array.isArray(traps) || traps.length !== 3 || new Set(traps).size !== 3 ||
        Array.from(traps).some(code => validateTrap(scene, code, []) !== "ok") ||
        !Number.isInteger(position) || position < 0 || position > 3) return null;
    return prefix + [scene.key, ...traps, position].join(".");
  }

  function decodeHash(hash, data) {
    if (typeof hash !== "string") return null;
    const match = /^#bay=([a-z0-9-]+)\.([0-9]{3})\.([0-9]{3})\.([0-9]{3})\.([0-3])$/.exec(hash);
    if (!match || match[0] !== hash) return null;
    const scene = data.scenes.find(item => item.key === match[1]);
    const traps = match.slice(2, 5);
    const position = Number(match[5]);
    return scene && encodeHash(scene, traps, position) ? { scene, traps, position } : null;
  }

  function choices({ traps, position }) {
    const codes = traps.slice();
    codes.splice(position, 0, correct);
    return codes;
  }

  function sentence(scene, code) {
    return parts.map((part, i) => scene[part][code[i]].en).join(" ") + ".";
  }

  function trapInfo(scene, code) {
    const wrong = parts.filter((part, i) => code[i] !== "0");
    const kinds = [...new Set(parts.map((part, i) => scene[part][code[i]].kind).filter(Boolean))];
    return { wrong, kinds, stars: wrong.length ? 4 - wrong.length : 0 };
  }

  function shuffledIndices(length, random) {
    const order = Array.from({ length }, (_, index) => index);
    for (let i = length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  function run(host, data, unitId) {
    const BS = window.BS;
    const el = BS.el;
    const screen = el("div", { class: "lab-trap-screen" });
    const status = el("p", { class: "lab-trap-status", role: "status" });
    const root = el("section", { class: "lab-trap-game", "aria-label": "Ra bẫy" }, [screen, status]);
    let events;
    let activeHash = "";
    host.appendChild(root);

    function button(text, action, options = {}) {
      const { primary, ...attrs } = options;
      const node = el("button", { type: "button", text, ...attrs,
        class: "lab-trap-button" + (primary ? " lab-trap-primary" : "") });
      node.addEventListener("click", action, { signal: events.signal });
      return node;
    }

    function feedback(text, tone = "info") {
      status.dataset.tone = tone;
      status.textContent = text;
    }

    function startScreen(title, focus = true) {
      feedback("");
      if (events) events.abort();
      events = new AbortController();
      screen.textContent = "";
      const heading = el("h3", { text: title, tabindex: "-1" });
      screen.appendChild(heading);
      if (focus) heading.focus();
    }

    function addActions(...buttons) {
      screen.appendChild(el("div", { class: "lab-trap-actions" }, buttons));
    }

    function image(scene, alt, thumbnail) {
      return el("img", { class: thumbnail ? "lab-trap-thumbnail" : "lab-trap-image",
        src: scene.img, alt });
    }

    function pickScene(focus) {
      startScreen("1. Chọn tranh", focus);
      screen.appendChild(el("p", { text: "Chọn một tranh để soạn câu nghe mô tả hình cho bạn bè." }));
      const grid = el("div", { class: "lab-trap-scenes" });
      data.scenes.forEach((scene, i) => {
        const pick = button("", () => buildCorrect(scene), { "aria-label": "Tranh " + (i + 1) + ". " + scene.alt_vi });
        pick.classList.add("lab-trap-scene");
        pick.appendChild(image(scene, "", true));
        pick.appendChild(el("span", { text: "Tranh " + (i + 1) }));
        grid.appendChild(pick);
      });
      screen.appendChild(grid);
    }

    function editor(scene) {
      const picked = [null, null, null];
      const preview = el("p", { class: "lab-trap-preview", text: "Câu ghép sẽ hiện ở đây." });
      const groups = parts.map((part, i) => {
        const field = el("fieldset", { class: "lab-trap-field" }, [el("legend", { text: partNames[i] })]);
        const options = el("div", { class: "lab-trap-actions" });
        const buttons = shuffledIndices(scene[part].length, Math.random).map(index => {
          const item = button(scene[part][index].en, () => {
            picked[i] = index;
            buttons.forEach(b => b.setAttribute("aria-pressed", String(b === item)));
            field.removeAttribute("data-mismatch");
            feedback("");
            preview.lang = "en";
            preview.textContent = parts.map((key, j) => picked[j] === null ? "…" : scene[key][picked[j]].en).join(" ") +
              (picked.includes(null) ? "" : ".");
          }, { lang: "en", "aria-pressed": "false" });
          options.appendChild(item);
          return item;
        });
        field.appendChild(options);
        screen.appendChild(field);
        return field;
      });
      screen.appendChild(preview);
      return {
        code: () => picked.includes(null) ? null : picked.join(""),
        mark: test => groups.filter((group, i) => {
          const mismatch = test(picked[i]);
          group.toggleAttribute("data-mismatch", mismatch);
          return mismatch;
        }).map(group => group.firstChild.textContent.toLowerCase())
      };
    }

    function buildCorrect(scene) {
      startScreen("2. Ghép câu đúng");
      screen.appendChild(image(scene, scene.alt_vi));
      screen.appendChild(el("p", { text: "Chọn một phần trong mỗi nhóm để câu mô tả đúng bức tranh." }));
      const edit = editor(scene);
      addActions(button("Kiểm tra câu đúng", () => {
        const missing = edit.code() === null;
        const fields = edit.mark(value => missing ? value === null : value !== 0);
        if (fields.length) {
          feedback((missing ? "Bạn còn thiếu " : "Các phần chưa khớp với tranh gồm ") + fields.join(", ") + ".", "error");
        } else {
          buildTraps(scene, []);
          feedback("Câu đúng đã khớp với tranh.", "success");
        }
      }, { primary: true }), button("Đổi tranh", () => pickScene(true)));
    }

    function describeTrap(scene, code, showStars) {
      const info = trapInfo(scene, code);
      const tags = info.kinds.map(kind => data.kinds[kind]);
      const children = [el("span", { class: "lab-trap-tag", text: tags.join(" · ") })];
      if (showStars) {
        children.push(el("span", { class: "lab-trap-stars" }, [
          el("span", { "aria-hidden": "true", text: "★".repeat(info.stars) + "☆".repeat(3 - info.stars) }),
          " " + info.stars + " sao" + (info.stars === 3 ? " · Tinh vi" : "")
        ]));
      }
      return el("div", { class: "lab-trap-meta" }, children);
    }

    function buildTraps(scene, traps) {
      startScreen("3. Ghép ba câu bẫy");
      screen.appendChild(image(scene, scene.alt_vi));
      screen.appendChild(el("p", {}, ["Câu đúng · ", el("strong", { lang: "en", text: sentence(scene, correct) })]));
      if (traps.length) {
        screen.appendChild(el("ol", { class: "lab-trap-list", "aria-label": "Câu bẫy đã thêm" }, traps.map(code =>
          el("li", {}, [el("strong", { lang: "en", text: sentence(scene, code) }), describeTrap(scene, code, true)]))));
      }
      if (traps.length === 3) {
        addActions(button("Tạo link thách bạn", () => shareChallenge(scene, traps), { primary: true }),
          button("Sửa câu bẫy cuối", () => buildTraps(scene, traps.slice(0, -1))));
        return;
      }
      screen.appendChild(el("h4", { text: "Ghép câu bẫy " + (traps.length + 1) + " / 3" }));
      screen.appendChild(el("p", { text: "Mỗi câu phải khác câu đúng ít nhất một phần. Càng ít phần sai, bẫy càng nhiều sao." }));
      const edit = editor(scene);
      addActions(button("Thêm câu bẫy", () => {
        const code = edit.code();
        const result = validateTrap(scene, code, traps);
        if (result === "incomplete") {
          feedback("Bạn còn thiếu " + edit.mark(value => value === null).join(", ") + ".", "error");
        } else if (result === "correct") {
          feedback("Đây là câu đúng. Hãy đổi ít nhất một phần để tạo bẫy.", "error");
        } else if (result === "duplicate") {
          feedback("Câu này trùng với câu bẫy số " + (traps.indexOf(code) + 1) + ". Hãy ghép câu khác nhé.", "error");
        } else {
          const info = trapInfo(scene, code);
          buildTraps(scene, [...traps, code]);
          feedback("Đã thêm câu bẫy " + (traps.length + 1) + " với " + info.stars + " sao.", "success");
        }
      }, { primary: true }), button("Đổi tranh", () => pickScene(true)));
    }

    function copyable(label, value, buttonText, copied) {
      const nav = window.navigator;
      const input = el("input", { class: "lab-trap-input", type: "text", readonly: true, value, "aria-label": label });
      const current = events.signal;
      function selectText() {
        if (current.aborted) return;
        input.focus();
        input.select();
        feedback("Đã chọn sẵn văn bản. Bạn dùng chức năng sao chép của máy nhé.");
      }
      const copy = button(buttonText, async () => {
        try {
          if (!nav.clipboard || typeof nav.clipboard.writeText !== "function") return selectText();
          await nav.clipboard.writeText(value);
          if (!current.aborted) feedback(copied, "success");
        } catch (error) {
          selectText();
        }
      }, { primary: true });
      screen.appendChild(el("label", { class: "lab-trap-label" }, [label, input]));
      return copy;
    }

    function shareChallenge(scene, traps) {
      const hash = encodeHash(scene, traps, Math.floor(Math.random() * 4));
      const nav = window.navigator;
      const { origin, pathname } = window.location;
      const url = origin + pathname + "?u=" + unitId + "&tab=lab" + hash;
      startScreen("4. Thách bạn");
      screen.appendChild(el("p", { text: "Gửi link này để bạn bè nghe bốn câu và chọn câu khớp với tranh." }));
      const copy = copyable("Link thách bạn", url, "Sao chép link", "Đã sao chép link thách bạn.");
      const current = events.signal;
      const share = typeof nav.share === "function" ? button("Chia sẻ", async () => {
        try {
          await nav.share({ title: "Thử thách Ra bẫy", url });
        } catch (error) {
          if (!current.aborted && error.name !== "AbortError") feedback("Bạn có thể sao chép link để gửi cho bạn bè.");
        }
      }) : null;
      addActions(copy, share, button("Tự chơi thử", () => {
        window.history.pushState(null, "", hash);
        syncHash(true);
      }));
      feedback("Link thách bạn đã sẵn sàng.", "success");
    }

    function renderResult(challenge, codes, selected) {
      BS.stopSpeak();
      const { scene, position } = challenge;
      const won = selected === position;
      startScreen(won ? "Bạn chọn đúng!" : "Bạn đã mắc bẫy!");
      screen.appendChild(image(scene, scene.alt_vi));
      const rows = codes.map((code, i) => {
        const isRight = i === position;
        const label = letters[i] + (isRight ? " · Đáp án đúng" : " · Câu bẫy") + (i === selected ? " · Bạn chọn" : "");
        return el("li", { "data-result": isRight ? "correct" : "trap" }, [
          el("strong", { text: label }),
          el("div", { lang: "en", text: sentence(scene, code) }),
          isRight ? null : describeTrap(scene, code, false)
        ]);
      });
      screen.appendChild(el("ol", { class: "lab-trap-list lab-trap-results", "aria-label": "Bốn đáp án" }, rows));
      const message = won ? "Mình né được hết bẫy của bạn rồi!" : "Mình bị bẫy của bạn lừa rồi!";
      const copy = copyable("Kết quả để gửi cho bạn", message, "Sao chép kết quả", "Đã sao chép kết quả.");
      addActions(copy, button("Mình cũng ra bẫy", () => {
        const { pathname, search } = window.location;
        window.history.replaceState(window.history.state, "", pathname + search);
        syncHash(true);
      }));
      feedback(won ? "Bạn chọn đúng!" : "Bạn chọn câu bẫy. Đáp án đúng là " + letters[position] + ".", won ? "success" : "error");
    }

    function solve(challenge, focus) {
      const codes = choices(challenge);
      const lines = codes.map(code => sentence(challenge.scene, code));
      startScreen("Thử thách Ra bẫy", focus);
      screen.appendChild(image(challenge.scene, "Tranh dùng để chọn câu mô tả phù hợp."));
      screen.appendChild(el("p", { text: "Nghe bốn câu rồi chọn câu mô tả đúng bức tranh." }));
      const current = events.signal;
      const listen = button("Nghe 4 câu A–D", () => {
        const unavailable = () => feedback("Chưa phát được giọng đọc. Bạn có thể chọn Hiện chữ.");
        const playback = BS.speakSeq(lines.map((line, i) => ({ text: letters[i] + ". " + line, pause: 900 })), {
          onstop: result => { if (!current.aborted && !result.started) unavailable(); }
        });
        if (!playback) unavailable();
        else feedback("");
      }, { primary: true });
      const answers = lines.map((line, i) => {
        const text = el("span", { lang: "en", hidden: true, text: " " + line });
        const pick = button("", () => renderResult(challenge, codes, i));
        pick.appendChild(el("strong", { text: letters[i] }));
        pick.appendChild(text);
        return { pick, text };
      });
      const transcript = button("Hiện chữ", () => {
        const show = transcript.getAttribute("aria-pressed") === "false";
        transcript.setAttribute("aria-pressed", String(show));
        answers.forEach(answer => { answer.text.hidden = !show; });
      }, { "aria-pressed": "false" });
      addActions(listen, transcript);
      screen.appendChild(el("div", { class: "lab-trap-answers", role: "group", "aria-label": "Chọn một đáp án" }, answers.map(answer => answer.pick)));
    }

    function syncHash(focus) {
      const hash = window.location.hash;
      const previous = activeHash;
      activeHash = hash.startsWith(prefix) ? hash : "";
      if (events && activeHash === previous) return;
      BS.stopSpeak();
      const challenge = activeHash && decodeHash(activeHash, data);
      if (challenge) solve(challenge, focus);
      else {
        pickScene(focus);
        if (activeHash) feedback("Link thách bạn không hợp lệ. Bạn có thể chọn tranh để tự ra bẫy nhé.", "error");
      }
    }

    function onHashChange() { syncHash(true); }

    syncHash(false);
    window.addEventListener("hashchange", onHashChange);
    return function cleanup() {
      window.removeEventListener("hashchange", onHashChange);
      events.abort();
      BS.stopSpeak();
      root.remove();
    };
  }

  window.BSLab = window.BSLab || {};
  window.BSLab.trap = run;
  window.BSLabPure = window.BSLabPure || {};
  window.BSLabPure.trap = { validateTrap, encodeHash, decodeHash, choices, sentence, trapInfo, shuffledIndices };
})();
