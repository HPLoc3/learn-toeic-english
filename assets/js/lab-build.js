(function () {
  "use strict";

  const slots = ["s", "v", "o"];
  const labels = ["Chủ ngữ", "Động từ", "Tân ngữ"];
  const emptyFrame = "Ghép một câu để tranh hiện ra";

  function partsOf(scene) {
    return slots.map(slot => scene[slot][0].en);
  }

  function optionsFor(scenes, rolls) {
    const answers = scenes.map(partsOf);
    return slots.map((_, slot) => {
      const options = [...new Set(answers.map(parts => parts[slot]))];
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(rolls[slot][i - 1] * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      return options;
    });
  }

  function assess(scenes, chosen) {
    if (!slots.every((_, i) => chosen[i])) return null;
    let nearest = null;
    for (const scene of scenes) {
      const changes = partsOf(scene).flatMap((part, i) => part === chosen[i] ? [] : [i]);
      if (!changes.length) return { scene, changes };
      if (!nearest || changes.length < nearest.changes.length) nearest = { scene, changes };
    }
    return nearest && { scene: null, changes: nearest.changes };
  }

  function hintFor(changes) {
    const names = changes.map(i => labels[i].toLowerCase()).join(" và ");
    return `Thử đổi ô ${names}, rồi đọc lại xem các cụm từ có hợp với nhau không nhé.`;
  }

  window.BSLabPure = window.BSLabPure || {};
  window.BSLabPure.build = { partsOf, optionsFor, assess, hintFor };
  window.BSLab = window.BSLab || {};
  window.BSLab.build = function (host, data, unitId) {
    const BS = window.BS;
    const el = BS.el;
    const scenes = data.scenes;
    const rolls = slots.map(() => Array.from({ length: scenes.length - 1 }, () => Math.random()));
    const options = optionsFor(scenes, rolls);
    const unlocked = new Set();
    let chosen = [null, null, null];
    let clearFrame = () => {};

    const frame = el("div", { class: "lab-build-frame" });
    const face = BS.mascot ? el("span", { class: "lab-build-cam", "aria-hidden": "true" }) : null;
    const result = el("div", { role: "status" });
    const feedback = el("div", { class: "lab-build-feedback" }, [face, result]);
    const progress = el("p", { class: "lab-build-progress", role: "status" });
    const listen = el("button", { type: "button", class: "lab-build-button", text: "Nghe câu", onclick: () => {
      if (!BS.speak(sentence())) BS.announce("Thiết bị này chưa phát được giọng đọc.");
    } });
    const clear = el("button", { type: "button", class: "lab-build-button", text: "Xóa", onclick: clearChoice });
    const restart = el("button", { type: "button", class: "lab-build-button", text: "Làm lại", onclick: () => {
      unlocked.clear();
      thumbs.forEach((button, i) => { button.textContent = String(i + 1); });
      clearChoice();
    } });

    const choices = options.map((group, i) => group.map(text => el("button", {
      type: "button", class: "lab-build-button", text, lang: "en", "aria-pressed": "false",
      onclick: () => { chosen[i] = chosen[i] === text ? null : text; update(); }
    })));
    const groups = choices.map((buttons, i) => el("fieldset", { class: "lab-build-group" }, [
      el("legend", { text: labels[i] }), el("div", { class: "lab-build-buttons" }, buttons)
    ]));
    const thumbs = scenes.map((scene, i) => el("button", {
      type: "button", class: "lab-build-thumb", text: String(i + 1),
      onclick: () => { chosen = partsOf(scene); update(); }
    }));
    const root = el("section", { class: "lab-build-game", "aria-label": "Ghép câu, tranh đổi" }, [
      frame, feedback, progress,
      el("div", { class: "lab-build-gallery", role: "group", "aria-label": "Bộ sưu tập tranh" }, thumbs),
      ...groups, el("div", { class: "lab-build-buttons" }, [listen, clear, restart])
    ]);
    host.appendChild(root);
    const cam = face && BS.mascot.mount(face, { variant: "mini", mood: "worried", silent: true });

    function sentence() {
      return chosen.join(" ") + ".";
    }

    function clearChoice() {
      choices[0][0].focus();
      chosen = [null, null, null];
      update();
    }

    function showFrame(scene, wrong) {
      clearFrame();
      clearFrame = () => {};
      frame.textContent = "";
      if (!scene) {
        frame.appendChild(el("span", {
          class: wrong ? "lab-build-question" : "lab-build-placeholder",
          text: wrong ? "?" : emptyFrame, "aria-hidden": wrong ? "true" : null
        }));
        return;
      }

      const img = el("img", { class: "lab-build-image", alt: scene.alt_vi });
      let unpreview;
      img.onload = () => {
        img.onload = null;
        if (window.BSSceneFX) unpreview = window.BSSceneFX.preview(frame, scene.key);
      };
      img.onerror = () => {
        img.remove();
        frame.appendChild(el("p", { role: "status", text: "Chưa tải được tranh." }));
      };
      clearFrame = () => {
        img.onload = img.onerror = null;
        if (unpreview) unpreview();
      };
      frame.appendChild(img);
      img.src = scene.img;
    }

    function update() {
      const attempt = assess(scenes, chosen);
      const scene = attempt && attempt.scene;
      const wrong = !!attempt && !scene;
      const hasChoice = chosen.some(Boolean);
      if (scene && !unlocked.has(scene.key)) {
        unlocked.add(scene.key);
        const thumb = thumbs[scenes.indexOf(scene)];
        thumb.textContent = "";
        thumb.appendChild(el("img", { src: scene.img, alt: "" }));
      }

      showFrame(scene, wrong);
      if (scene) BS.speak(sentence());
      else BS.stopSpeak();

      choices.forEach((group, i) => group.forEach(button => {
        button.setAttribute("aria-pressed", String(chosen[i] === button.textContent));
      }));
      thumbs.forEach((button, i) => {
        const open = unlocked.has(scenes[i].key);
        button.disabled = !open;
        button.setAttribute("aria-label", open ? `Xem lại tranh ${i + 1}` : `Tranh ${i + 1} chưa mở`);
        button.setAttribute("aria-pressed", String(scenes[i] === scene));
      });

      listen.disabled = !attempt;
      clear.disabled = !hasChoice;
      restart.hidden = unlocked.size !== scenes.length;
      const count = `Đã mở khóa ${unlocked.size}/${scenes.length} tranh`;
      if (progress.textContent !== count) progress.textContent = count;

      result.textContent = "";
      if (hasChoice) result.appendChild(el("p", {
        class: "lab-build-sentence", lang: "en",
        text: attempt ? sentence() : chosen.map(part => part || "…").join(" ")
      }));
      feedback.dataset.state = wrong ? "wrong" : scene ? "correct" : hasChoice ? "partial" : "";
      if (wrong) {
        result.appendChild(el("p", {}, [el("strong", { text: "Cam" }), " · Mình không thấy cảnh này"]));
        result.appendChild(el("p", { text: hintFor(attempt.changes) }));
      }
      if (scene) result.appendChild(el("p", { text: scene.vi }));
      if (!restart.hidden) result.appendChild(el("p", { text: "Chúc mừng! Bạn đã mở khóa tất cả các bức tranh." }));
    }

    update();
    return function () {
      clearFrame();
      if (cam) cam.destroy();
      BS.stopSpeak();
      root.remove();
    };
  };
})();
