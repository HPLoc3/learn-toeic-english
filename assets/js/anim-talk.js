/* Hội thoại ghép lớp. Dữ liệu chọn bối cảnh, vị trí các vai và thứ tự lượt nói. */
(function () {
  "use strict";

  const ID = /^[a-z][a-z0-9-]{0,31}$/;
  const ASSET_DIR = "assets/img/talk/";
  // Ảnh được trả từ bộ nhớ đệm trước: vẽ lại nhân vật thì PHẢI tăng số này (đổi tên file),
  // nếu không máy người học ghép ảnh cũ với toạ độ miệng, mắt mới.
  const ART = "-v2";
  const BACKGROUNDS = ["cafe", "terrace", "corner", "kitchen", "livingroom", "lobby", "office", "breakroom", "street",
    "market", "bedroom", "hallway", "backdoor", "gym", "meetingroom", "beach", "park", "shop"];
  const AMBIENT = new Set(BACKGROUNDS);
  const SPRITES = new Map([
    ["nam", [213, 722, [127, 117, 154, 138], [122, 80, 150, 104], [122, 62, 155, 103], "right", [382, -92]]],
    ["mai", [209, 650, [58, 95, 84, 114], [71, 56, 99, 86], [68, 38, 97, 86], "left", [382, -67]]],
    ["hanh", [216, 635, [142, 115, 167, 131], [136, 78, 153, 92], [129, 56, 158, 93], "right"]]
  ]);
  // Mọi bộ dùng chung mảnh mặt gốc. Chỉ sprite có thông số bước trong SPRITES mới cần dải đi bộ.
  const OUTFITS = new Map([
    ["nam", ["casual", "smart"]],
    ["mai", ["casual", "home"]],
    ["hanh", ["dressy"]]
  ]);
  const MOUTHS = ["m0", "m1", "m2"];
  const FACES = new Map([["wave", "happy"], ["happy", "happy"], ["question", "ask"], ["idea", "wow"], ["thanks", "thanks"]]);
  const FACE_PATCHES = [...new Set(FACES.values())];
  const EXPRESSIONS = new Map([
    ["wave", "M4 13l3 3V8a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-1c-2 0-4-1-6-3l-3-3a1.4 1.4 0 0 1 1-2z M2 9l2-3 M19 3l2 2"],
    ["question", "M8 8a4 4 0 1 1 6 3.5c-2 1-2 2-2 3.5 M12 19v.2"],
    ["happy", "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M7.5 10q1-2 2 0 M14.5 10q1-2 2 0 M8 14q4 5 8 0"],
    ["idea", "M9 16c0-3-3-3-3-7a6 6 0 1 1 12 0c0 4-3 4-3 7z M9 19h6 M10 22h4"],
    ["thanks", "M12 20 4 12a4.5 4.5 0 0 1 6-6l2 2 2-2a4.5 4.5 0 0 1 6 6z"]
  ]);
  const backgroundPath = (name) => ASSET_DIR + "bg-" + name + ".webp";
  const ambientPath = () => ASSET_DIR + "fx-air.svg";
  function spritePath({ sprite, outfit }, patch) {
    const variant = outfit && (!patch || patch === "walk") ? "-" + outfit : "";
    return ASSET_DIR + sprite + ART + variant + (patch ? "-" + patch : "") + ".webp";
  }
  // Mục thứ bảy của SPRITES: [rộng một khung, lệch trái] của dải đi bộ bốn khung.
  // line.away: vai đang rời khỏi cảnh trong lượt đó.
  const isAway = (line, id) => !!line?.away?.includes(id);
  const matches = (value, re) => typeof value === "string" && value === value.trim() && re.test(value);
  const filled = (value) => typeof value === "string" && !!value.trim();

  // line.bg: các vai thật sự sang chỗ khác, giữ tới lần đổi sau.
  // line.pic: nơi chỉ được nhắc tới, hiện thành ảnh nhỏ trong đúng lượt đó.
  const sceneBackgrounds = (def) => [...def.stage.backgrounds, ...def.lines.flatMap((line) => [line.bg, line.pic]).filter(Boolean)];

  function assetPaths(def) {
    return [...new Set([
      ...sceneBackgrounds(def).map(backgroundPath),
      ...sceneBackgrounds(def).filter((name) => AMBIENT.has(name)).map(() => ambientPath()),
      ...def.cast.flatMap((actor) => [spritePath(actor),
        ...[...MOUTHS, "blink", ...FACE_PATCHES, ...(SPRITES.get(actor.sprite)[6] ? ["walk"] : [])]
          .map((patch) => spritePath(actor, patch))])
    ])];
  }

  // Nhóm nguyên âm xấp xỉ âm tiết, giữ offset gốc để nhận mốc từ giọng đọc.
  function speechTrack(text, rate) {
    const words = [], frames = [];
    let duration = 0;
    function add(mouth, ms) {
      if (!frames.length || frames.at(-1).mouth !== mouth || frames.at(-1).word !== words.length - 1) {
        frames.push({ at: duration, mouth, word: words.length - 1 });
      }
      duration += Math.round(ms / rate);
    }
    for (const token of text.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*|[^\s]/gu)) {
      const raw = token[0];
      if (/^[\p{L}\p{N}]/u.test(raw)) {
        words.push({ offset: token.index, length: raw.length, at: duration });
        const letters = raw.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
        const groups = [...letters.matchAll(/[aeiouy]+/g)];
        if (groups.length > 1 && letters.endsWith("e") && groups.at(-1)[0] === "e") groups.pop();
        add("m0", /^[bmp]/.test(letters) ? 55 : 28);
        if (!groups.length) add("m1", 125);
        for (const group of groups) {
          add(/[ao]/.test(group[0]) ? "m2" : "m1", 105);
          add("base", 65);
        }
      } else if (/[,.!?;:…—]/.test(raw)) {
        add("m0", /[.!?…]/.test(raw) ? 190 : 120);
      }
    }
    return { words, frames, duration };
  }

  function validate(def) {
    if (!def || def.v !== 1 || def.kind !== "talk" || !matches(def.id, ID)) {
      return ['Cần v:1, kind:"talk" và id hợp lệ.'];
    }
    const errors = [];
    const stage = def.stage;
    const backgrounds = stage?.backgrounds;
    if (!Array.isArray(backgrounds) || ![1, 2].includes(backgrounds.length) ||
        Array.from(backgrounds).some((name) => !BACKGROUNDS.includes(name)) || !filled(stage.alt_vi)) {
      errors.push("stage cần một hoặc hai bối cảnh hợp lệ và alt_vi.");
    }
    const ids = new Set();
    const sides = new Set();
    const allowedSides = backgrounds?.length === 1 && def.cast?.length === 3
      ? ["left", "center", "right"] : ["left", "right"];
    if (!Array.isArray(def.cast) || def.cast.length < 2 || def.cast.length > allowedSides.length) {
      errors.push("cast cần hai hoặc ba vai cho sân khấu chung, đúng hai vai khi chia đôi.");
    }
    else for (const [i, actor] of def.cast.entries()) {
      if (!actor || !matches(actor.id, ID) || ids.has(actor.id)) {
        errors.push("cast[" + i + "] có id sai hoặc trùng.");
        continue;
      }
      ids.add(actor.id);
      if (!filled(actor.name) || !["m", "f"].includes(actor.gender) || !["us", "gb", "au"].includes(actor.accent) ||
          !allowedSides.includes(actor.side) || sides.has(actor.side) || !SPRITES.has(actor.sprite)) {
        errors.push("cast[" + i + "] cần tên, giới tính, giọng, ảnh và vị trí hợp lệ, không trùng vị trí.");
      }
      if (actor.outfit !== undefined && !OUTFITS.get(actor.sprite)?.includes(actor.outfit)) {
        errors.push("cast[" + i + "].outfit không hợp lệ cho nhân vật này.");
      }
      sides.add(actor.side);
    }
    const speakers = new Set();
    if (!Array.isArray(def.lines) || def.lines.length < 2) errors.push("lines cần ít nhất hai lượt.");
    else for (const [i, line] of def.lines.entries()) {
      if (!line || !ids.has(line.who) || !filled(line.en) || !filled(line.vi)) {
        errors.push("lines[" + i + "] cần người nói trong cast và câu en/vi.");
      } else speakers.add(line.who);
      if (line && line.fx !== undefined && !EXPRESSIONS.has(line.fx)) {
        errors.push("lines[" + i + "].fx không hợp lệ.");
      }
      if (line && line.away !== undefined && !(Array.isArray(line.away) && line.away.length === 1 &&
          def.cast?.length === 3 && backgrounds?.length === 1 && ids.has(line.away[0]) && line.away[0] !== line.who)) {
        errors.push("lines[" + i + "].away chỉ nhận một vai không nói, ở cảnh chung ba người.");
      }
    }
    if (Array.isArray(def.lines) && def.lines.some((line) => [line?.bg, line?.pic].some((name) => name !== undefined && !BACKGROUNDS.includes(name)))) {
      errors.push("lines[].bg hoặc .pic không phải bối cảnh hợp lệ.");
    }
    for (const id of ids) if (!speakers.has(id)) errors.push("Vai " + id + " chưa có lượt nói.");
    return errors;
  }

  function mount(host, def) {
    if (!host || validate(def).length) return null;
    const BS = window.BS, el = BS.el;
    const actors = new Map(def.cast.map((actor) => [actor.id, actor]));
    const lines = def.lines;
    let index = 0, state = "paused", preview = -1, voicing = false;
    let timer = 0, generation = 0, speech = null, destroyed = false;
    let motionTimer = 0, motion = null, opened = false;
    let captionKey = "", captionWords = [], litWords = 0, spokenWords = 0;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

    const button = (label, action, cls = "") => el("button", {
      type: "button", class: ("btn " + cls).trim(), text: label, onclick: action
    });
    const split = def.stage.backgrounds.length === 2;
    const figures = new Map();
    const ns = "http://www.w3.org/2000/svg";
    const panels = def.stage.backgrounds.map((background, i) => {
      const cast = split ? def.cast.filter((actor) => actor.side === (i === 0 ? "left" : "right")) : def.cast;
      const figuresInPanel = cast.map((actor) => {
        const [width, height, mouth, eyes, face, , walk] = SPRITES.get(actor.sprite);
        const sprite = el("img", { class: "talk-sprite", src: spritePath(actor), alt: "", width, height });
        function patch(name, [x0, y0, x1, y1]) {
          return el("img", {
            class: "talk-patch", "data-patch": name, src: spritePath(actor, name), alt: "",
            style: "left:" + 100 * x0 / width + "%;top:" + 100 * y0 / height + "%;width:" +
              100 * (x1 - x0) / width + "%;height:" + 100 * (y1 - y0) / height + "%"
          });
        }
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        const icon = document.createElementNS(ns, "path");
        svg.appendChild(icon);
        const rig = el("div", {
          class: "talk-rig", style: "aspect-ratio:" + width + "/" + height
        }, [sprite, ...FACE_PATCHES.map((name) => patch(name, face)),
          ...MOUTHS.map((name) => patch(name, mouth)), patch("blink", eyes)]);
        for (const image of rig.children) image.decode?.().catch(() => {});
        if (walk) {
          const [cell, left] = walk;
          const strip = el("img", { src: spritePath(actor, "walk"), alt: "", width: cell * 4, height });
          strip.decode?.().catch(() => {});
          rig.appendChild(el("div", {
            class: "talk-walk", style: "left:" + 100 * left / width + "%;width:" + 100 * cell / width + "%"
          }, [strip]));
        }
        const figure = el("div", {
          class: "talk-actor", "data-side": actor.side, "data-actor": actor.id,
          style: "--talk-height:" + (77 * height / 717) + "%;--talk-ratio:" + width + "/" + height
        }, [el("div", { class: "talk-entry" }, [
          el("div", { class: "talk-body" }, [
            el("div", { class: "talk-gesture" }, [rig, el("span", { class: "talk-fx" }, [svg])])
          ])
        ])]);
        if (walk) figure.setAttribute("data-walks", "");
        const label = el("span", { class: "talk-label", "data-side": actor.side, text: actor.name });
        figures.set(actor.id, { figure, rig, icon, label, blinkTimer: 0 });
        return figure;
      });
      // Mỗi bối cảnh phụ là một lớp ảnh chồng lên, hiện dần khi tới lượt.
      const mine = (line) => !split || actors.get(line.who).side === (i === 0 ? "left" : "right");
      const layers = new Map([...new Set(lines.filter((line) => line.bg && mine(line)).map((line) => line.bg))]
        .filter((name) => name !== background)
        .map((name) => [name, el("img", { class: "talk-backdrop talk-set", src: backgroundPath(name), alt: "", width: 1600, height: 900 })]));
      const sceneAt = (active) => lines.slice(0, active + 1).filter((line) => line.bg && mine(line)).at(-1)?.bg || background;
      const pics = new Map([...new Set(lines.filter((line) => line.pic && mine(line)).map((line) => line.pic))]
        .map((name) => [name, el("img", { class: "talk-pic", src: backgroundPath(name), alt: "", width: 1600, height: 900 })]));
      const ambient = AMBIENT.has(background)
        ? el("img", { class: "talk-backdrop talk-ambient", alt: "", width: 1600, height: 900, hidden: true }) : null;
      const scenery = el("div", { class: "talk-scenery" }, [
        el("img", { class: "talk-backdrop", src: backgroundPath(background), alt: "", width: 1600, height: 900 }),
        ...layers.values(),
        ambient
      ]);
      const panel = el("div", { class: "talk-panel" }, [
        scenery,
        el("div", { class: "talk-camera" }, [el("div", { class: "talk-drift" }, figuresInPanel)]),
        ...pics.values(),
        ...cast.map(({ id }) => figures.get(id).label)
      ]);
      return { panel, ambient, cast, layers, sceneAt, pics, mine };
    });
    const callText = split ? el("span", { text: "Cuộc gọi" }) : null;
    const call = split ? el("div", { class: "talk-call", "aria-hidden": "true" }, [
      el("span", { text: "☎" }), callText
    ]) : null;
    const stage = el("div", {
      class: "talk-stage", "data-layout": split ? "split" : def.cast.length === 3 ? "trio" : "duo",
      role: "img", "aria-label": def.stage.alt_vi
    }, [...panels.map(({ panel }) => panel), call]);
    const play = button("Phát", toggle, "btn-primary talk-play");
    const overlay = el("button", {
      type: "button", class: "talk-overlay", "aria-label": "Phát hội thoại",
      onclick: () => {
        toggle();
        play.focus({ preventScroll: true });
      }
    }, [el("span", { "aria-hidden": "true" })]);
    const captionName = el("strong", { class: "talk-caption-name" });
    const captionEnglish = el("span", { class: "talk-caption-en", lang: "en" });
    const captionVietnamese = el("small", { class: "talk-caption-vi", lang: "vi" });
    const captions = el("div", { class: "talk-captions" }, [captionName, captionEnglish, captionVietnamese]);
    const progressFill = el("span");
    const progress = el("div", {
      class: "talk-progress", role: "progressbar", "aria-label": "Tiến độ hội thoại",
      "aria-valuemin": 0, "aria-valuemax": lines.length
    }, [progressFill]);
    const screen = el("div", { class: "talk-screen" }, [stage, overlay]);
    const video = el("div", { class: "talk-video" }, [screen, captions, progress]);
    const chat = el("ol", { class: "talk-chat", tabindex: "0", "aria-label": "Lời thoại" });
    const mode = el("select", { class: "talk-mode", "aria-label": "Chế độ hội thoại", onchange: pause }, [
      el("option", { value: "", text: def.cast.length === 2 ? "Nghe cả hai" : "Nghe tất cả" }),
      ...def.cast.map((actor) => el("option", { value: actor.id, text: "Đóng vai " + actor.name }))
    ]);
    const prev = button("Câu trước", () => go(index - 1));
    const next = button("Câu tiếp", () => go(index + 1));
    const restart = button("Nghe lại từ đầu", () => {
      bubbles.forEach((b) => { b.revealed = false; });
      index = 0;
      start();
    });
    const status = el("div", { role: "status", class: "talk-status" });
    const done = button("Mình nói xong", () => {
      if (state !== "waiting") return;
      advance();
      // Khi nút biến mất, đưa bàn phím về điều khiển phát.
      (state === "waiting" ? done : play).focus({ preventScroll: true });
    }, "btn-primary");
    const model = button("Nghe mẫu", () => listen(index));
    const roleActions = el("div", { class: "talk-row", hidden: true }, [done, model]);
    const translation = toggleOption("Hiện tiếng Việt", true);
    const hiddenEnglish = toggleOption("Ẩn tiếng Anh", false);
    const slow = toggleOption("Đọc chậm", false);
    const bubbles = lines.map((line, i) => {
      const actor = actors.get(line.who);
      const english = el("span", { lang: "en", class: "talk-en", text: line.en });
      const vietnamese = el("span", { class: "talk-vi", text: line.vi });
      function revealEnglish() {
        b.revealed = !b.revealed;
        showText(b, i);
        follow();
      }
      const reveal = el("button", { type: "button", class: "talk-reveal", onclick: revealEnglish });
      const replay = button("", () => listen(i), "btn-speak talk-replay");
      replay.setAttribute("aria-label", "Nghe lại câu " + (i + 1) + " của " + actor.name);
      replay.appendChild(BS.icon("say"));
      const words = el("div", { class: "talk-words" }, [
        el("strong", { text: actor.name }), english, reveal, vietnamese
      ]);
      const row = el("li", { class: "talk-bubble", "data-side": actor.side, onclick: (event) => {
        if (hiddenEnglish.input.checked && !event.target.closest("button")) revealEnglish();
      } }, [words, replay]);
      const b = { row, english, vietnamese, reveal, replay, revealed: false };
      chat.appendChild(row);
      return b;
    });
    const root = el("div", { class: "talk" }, [
      video, el("div", { class: "talk-row" }, [play, prev, next]), status, roleActions, chat,
      el("div", { class: "talk-row" }, [mode, restart]),
      el("div", { class: "talk-row" }, [translation.label, hiddenEnglish.label, slow.label]),
      el("p", { class: "talk-credit", text: "Nhân vật và bối cảnh minh họa do Tiếng Anh Mỗi Ngày tạo bằng công cụ AI." })
    ]);
    host.appendChild(root);
    document.addEventListener("visibilitychange", onVisibility);
    preference.addEventListener("change", syncVisibility);
    syncVisibility();

    function toggleOption(text, checked) {
      const input = el("input", { type: "checkbox", checked, onchange: () => {
        if (input === hiddenEnglish.input) bubbles.forEach((b) => { b.revealed = false; });
        if (input === slow.input && state === "playing") start();
        else if (input === slow.input && preview !== -1) playPreview(preview);
        else {
          render();
          updateMotion();
        }
      } });
      return { input, label: el("label", { class: "talk-option" }, [input, el("span", { text })]) };
    }

    function onVisibility() {
      if (document.hidden) pause();
      syncVisibility();
    }

    function syncVisibility() {
      const idleMotion = !document.hidden && !preference.matches;
      root.setAttribute("data-motion", String(idleMotion));
      if (!idleMotion) stage.removeAttribute("data-enter");
      for (const actor of figures.values()) {
        clearTimeout(actor.blinkTimer);
        actor.rig.removeAttribute("data-blink");
        if (idleMotion) scheduleBlink(actor);
      }
      render();
      updateMotion();
    }

    function scheduleBlink(actor) {
      actor.blinkTimer = setTimeout(() => {
        if (actor.rig.getAttribute("data-face")) {
          scheduleBlink(actor);
          return;
        }
        actor.rig.setAttribute("data-blink", "");
        actor.blinkTimer = setTimeout(() => {
          actor.rig.removeAttribute("data-blink");
          scheduleBlink(actor);
        }, 115);
      }, 2300 + Math.random() * 3400);
    }

    function markWords(count) {
      while (litWords > count) captionWords[--litWords]?.removeAttribute("data-lit");
      while (litWords < count) captionWords[litWords++]?.setAttribute("data-lit", "");
    }

    function renderCaptions(active, waiting) {
      const line = lines[active], name = actors.get(line.who).name;
      const learner = line.who === mode.value;
      const showEnglish = !learner && !hiddenEnglish.input.checked;
      const key = active + ":" + showEnglish;
      if (key !== captionKey) {
        captionKey = key;
        const words = showEnglish ? speechTrack(line.en, 1).words : [];
        captionWords = words.map(({ offset }, i) => el("span", {
          class: "talk-caption-word", text: line.en.slice(i === 0 ? 0 : offset, words[i + 1]?.offset)
        }));
        captionEnglish.replaceChildren(...captionWords);
        litWords = 0;
      }
      captionName.textContent = waiting && learner ? "Đến lượt bạn · " + name : name;
      captionEnglish.hidden = !showEnglish;
      captionVietnamese.textContent = line.vi;
      captionVietnamese.hidden = !translation.input.checked;
      markWords(showEnglish ? spokenWords : 0);
      const count = opened || index > 0 ? index + 1 : 0;
      progress.setAttribute("aria-valuenow", count);
      progressFill.setAttribute("style", "transform:scaleX(" + count / lines.length + ")");
    }

    function showText(b, i) {
      const hidden = hiddenEnglish.input.checked;
      b.english.hidden = hidden;
      b.vietnamese.hidden = !translation.input.checked;
      b.reveal.hidden = !hidden;
      b.reveal.textContent = b.revealed ? lines[i].en : "Chạm để hiện tiếng Anh";
      b.reveal.setAttribute("lang", b.revealed ? "en" : "vi");
      b.reveal.setAttribute("aria-expanded", String(hidden && b.revealed));
      b.reveal.setAttribute("aria-label", b.revealed ? lines[i].en + " — Ẩn tiếng Anh" : "Hiện tiếng Anh câu " + (i + 1));
    }

    function follow() {
      const row = bubbles[preview === -1 ? index : preview].row;
      // offsetTop dùng khung chat làm mốc, không cuộn các phần tử cha.
      chat.scrollTop = Math.min(row.offsetTop, Math.max(0, row.offsetTop + row.offsetHeight + 6 - chat.clientHeight));
    }

    function render() {
      const active = preview === -1 ? index : preview;
      const waiting = state === "waiting";
      const talking = voicing;
      const running = !document.hidden && (state === "playing" || preview !== -1);
      const side = actors.get(lines[active].who).side;
      // Có người ra hoặc vào thì quay toàn cảnh để thấy họ bước đi.
      const moving = active > 0 && (String(lines[active].away || "") !== String(lines[active - 1].away || "") ||
        panels.some(({ sceneAt }) => sceneAt(active) !== sceneAt(active - 1)));
      const face = FACES.get(lines[active].fx);
      const wide = moving || active === 0 || (!face && (active === lines.length - 1 || active % 4 === 3));
      stage.setAttribute("data-running", String(running));
      for (const { panel, cast, ambient, layers, sceneAt, pics, mine } of panels) {
        // Có ảnh nhỏ thì các vai dạt ra hai bên và máy quay toàn cảnh.
        const pic = mine(lines[active]) ? lines[active].pic : undefined;
        for (const [name, image] of pics) image.setAttribute("data-on", String(name === pic));
        panel.setAttribute("data-pic", String(!!pic));
        const scene = sceneAt(active);
        for (const [name, image] of layers) image.setAttribute("data-on", String(name === scene));
        if (talking) {
          const focus = running && !wide && !pic && cast.some(({ id }) => id === lines[active].who);
          panel.setAttribute("data-shot", focus ? (split ? "center" : side) : "wide");
          panel.setAttribute("data-close", String(focus && !!face));
        } else if (!running || moving || pic) {
          panel.setAttribute("data-shot", "wide");
          panel.setAttribute("data-close", "false");
        }
        if (ambient) {
          const show = running && !preference.matches;
          ambient.hidden = !show;
          if (show && !ambient.getAttribute("src")) ambient.setAttribute("src", ambientPath());
          else if (!show) ambient.removeAttribute("src");
        }
      }
      const sides = ["left", "center", "right"];
      // Người nghe nhìn người nói; người nói nhìn người vừa trò chuyện với mình.
      const speaker = lines[active].who;
      const here = (id) => id !== speaker && !isAway(lines[active], id);
      const partner = (lines.slice(0, active).reverse().find(({ who }) => here(who)) ||
        lines.slice(active).find(({ who }) => here(who)))?.who || def.cast.find(({ id }) => here(id))?.id;
      for (const [id, { figure, rig, label }] of figures) {
        const current = id === speaker;
        if (current && face) {
          rig.removeAttribute("data-blink");
          rig.setAttribute("data-face", face);
        } else rig.removeAttribute("data-face");
        const pose = current && talking ? "speaking" : current && waiting ? "waiting" : talking ? "listening" : "idle";
        figure.setAttribute("data-state", pose);
        label.setAttribute("data-state", pose);
        const target = actors.get(id === speaker ? partner : speaker) || actors.get(id);
        const away = isAway(lines[active], id);
        // Lúc đi ra thì quay mặt về phía lối ra.
        const exit = actors.get(id).side === "right" ? "right" : "left";
        const look = away ? exit : sides.indexOf(target.side) > sides.indexOf(actors.get(id).side) ? "right" : "left";
        if (away) {
          figure.setAttribute("data-away", "true");
          label.setAttribute("data-away", "true");
        } else if (figure.getAttribute("data-away")) {
          // "back" chỉ giữ trong đúng lượt quay lại, để không bước tại chỗ ở lượt sau.
          if (figure.getAttribute("data-away") === "true" || isAway(lines[active - 1], id)) {
            figure.setAttribute("data-away", "back");
            label.setAttribute("data-away", "back");
          } else {
            figure.removeAttribute("data-away");
            label.removeAttribute("data-away");
          }
        }
        figure.setAttribute("data-lean", look);
        figure.setAttribute("data-flip", String(look !== SPRITES.get(actors.get(id).sprite)[5]));
      }
      overlay.hidden = opened || preview !== -1;
      renderCaptions(active, waiting);
      if (call) {
        const connected = state === "playing" || waiting || preview !== -1;
        call.setAttribute("data-connected", String(connected));
        callText.textContent = connected ? "Đang gọi" : "Cuộc gọi";
      }
      bubbles.forEach((b, i) => {
        b.row.hidden = i > index;
        b.row.setAttribute("aria-current", String(i === active));
        b.replay.setAttribute("aria-pressed", String(i === preview));
        showText(b, i);
      });
      roleActions.hidden = !waiting;
      model.setAttribute("aria-pressed", String(preview === index));
      play.textContent = state === "playing" || waiting || preview !== -1 ? "Tạm dừng" : "Phát";
      prev.setAttribute("aria-disabled", String(index === 0));
      next.setAttribute("aria-disabled", String(index === lines.length - 1));
      const count = "Câu " + (index + 1) + "/" + lines.length;
      const message = waiting ? count + " · Đến lượt bạn (" + actors.get(lines[index].who).name + ")" :
        state === "ended" ? count + " · Hết hội thoại" : count + " · " + actors.get(lines[index].who).name;
      if (status.textContent !== message) status.textContent = message;
      follow();
    }

    function stopAudio() {
      generation++;
      clearTimeout(timer);
      clearTimeout(motionTimer);
      timer = 0;
      voicing = false;
      spokenWords = 0;
      stage.removeAttribute("data-enter");
      if (motion) {
        motion.actor.rig.removeAttribute("data-mouth");
        motion.actor.figure.removeAttribute("data-fx");
        motion = null;
      }
      if (speech) {
        speech.cancel();
        speech = null;
        BS.stopSpeak();
      }
    }

    function updateMotion() {
      clearTimeout(motionTimer);
      if (!motion || document.hidden) return;
      const { track, actor, origin } = motion;
      const elapsed = performance.now() - origin;
      const nextWord = track.words.findIndex(({ at }) => at > elapsed);
      spokenWords = nextWord === -1 ? track.words.length : nextWord;
      markWords(captionEnglish.hidden ? 0 : spokenWords);
      let next = !captionEnglish.hidden && nextWord !== -1 ? track.words[nextWord].at : Infinity;
      if (preference.matches || elapsed >= track.duration) {
        actor.rig.removeAttribute("data-mouth");
      } else {
        const nextFrame = track.frames.findIndex(({ at }) => at > elapsed);
        const frame = nextFrame === -1 ? track.frames.at(-1) : track.frames[nextFrame - 1];
        if (frame) actor.rig.setAttribute("data-mouth", frame.mouth);
        next = Math.min(next, nextFrame === -1 ? track.duration : track.frames[nextFrame].at);
      }
      if (Number.isFinite(next)) motionTimer = setTimeout(updateMotion, Math.max(1, Math.ceil(next - elapsed)));
    }

    function read(i, finished) {
      const line = lines[i], token = generation;
      const rate = slow.input.checked ? 0.7 : 0.9;
      const track = speechTrack(line.en, rate);
      const actor = figures.get(line.who);
      const estimate = Math.max(1600, track.duration);
      let boundary = -1, voiceFailed = false;
      render();
      function begin() {
        if (token !== generation || motion) return;
        voicing = true;
        motion = { track, actor, origin: performance.now() };
        if (line.fx) {
          actor.icon.setAttribute("d", EXPRESSIONS.get(line.fx));
          actor.figure.setAttribute("data-fx", line.fx);
        }
        render();
        updateMotion();
      }
      function end() {
        if (token !== generation) return;
        stopAudio();
        spokenWords = track.words.length;
        finished();
      }
      function readSilently() {
        clearTimeout(timer);
        begin();
        timer = setTimeout(end, estimate);
      }
      if (BS.hasVoice()) {
        speech = BS.speakSeq([{ text: line.en, who: line.who }], {
          rate, cast: def.cast, onstart: begin, onboundary: (event) => {
            if (token !== generation || (event.name && event.name !== "word")) return;
            const word = track.words.findIndex(({ offset, length }) => event.charIndex < offset + length);
            if (word <= boundary) return;
            boundary = word;
            begin();
            motion.origin = performance.now() - track.words[word].at;
            updateMotion();
          }, onstop: ({ completed, started }) => {
            if (token !== generation) return;
            if (completed) voiceFailed = !started && !motion;
            else {
              speech = null;
              end();
            }
          }, onend: () => {
            if (token !== generation) return;
            speech = null;
            if (voiceFailed) readSilently();
            else end();
          }
        });
      }
      // Có trình duyệt không báo kết thúc. Giới hạn thời gian cả khi lượt chỉ hiện chữ.
      if (token === generation) {
        if (speech) timer = setTimeout(end, Math.max(estimate, Math.round(line.en.length * 65 / rate)) + 1800);
        else readSilently();
      }
    }

    function start() {
      if (destroyed) return;
      stopAudio();
      preview = -1;
      if (document.hidden) { state = "paused"; render(); return; }
      if (!opened) {
        opened = true;
        if (!preference.matches) stage.setAttribute("data-enter", "");
      }
      if (lines[index].who === mode.value) {
        state = "waiting";
        render();
        return;
      }
      state = "playing";
      const speak = () => read(index, () => {
        render();
        timer = setTimeout(advance, 400);
      });
      // Người vừa quay lại cần bước vào xong rồi mới nói.
      if (!preference.matches && isAway(lines[index - 1], lines[index].who)) {
        render();
        timer = setTimeout(speak, 1100);
      } else speak();
    }

    function advance() {
      if (index < lines.length - 1) {
        index++;
        start();
      } else {
        stopAudio();
        preview = -1;
        state = "ended";
        render();
      }
    }

    function go(i) {
      if (i < 0 || i >= lines.length) return;
      const running = state === "playing" || state === "waiting";
      index = i;
      if (running) start();
      else pause();
    }

    function toggle() {
      if (preview !== -1) { stopAudio(); preview = -1; render(); return; }
      if (state === "playing" || state === "waiting") { pause(); return; }
      if (state === "ended") { restart.click(); return; }
      start();
    }

    function playPreview(i) {
      if (document.hidden || destroyed) return;
      stopAudio();
      if (state === "playing") state = "paused";
      preview = i;
      read(i, () => {
        preview = -1;
        spokenWords = 0;
        render();
      });
    }

    function listen(i) {
      if (preview === i) { stopAudio(); preview = -1; render(); return; }
      playPreview(i);
    }

    function pause() {
      if (destroyed) return;
      stopAudio();
      preview = -1;
      if (state !== "ended") state = "paused";
      render();
    }

    function destroy() {
      if (destroyed) return;
      stopAudio();
      destroyed = true;
      for (const actor of figures.values()) clearTimeout(actor.blinkTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      preference.removeEventListener("change", syncVisibility);
      root.remove();
    }

    return { pause, destroy };
  }

  window.BSTalk = { validate, assetPaths, mount, speechTrack };
})();
