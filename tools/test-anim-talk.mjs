import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const source = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const engine = source("assets/js/anim-talk.js");

class Node extends EventTarget {
  constructor(attrs = {}, children = []) {
    super();
    this.attrs = new Map();
    this.children = [];
    this.offsetHeight = 105;
    this.clientHeight = 150;
    this.scrollTop = 0;
    for (const [key, value] of Object.entries(attrs)) {
      if (key.startsWith("on")) this.addEventListener(key.slice(2), value);
      else if (key === "text") this.textContent = value;
      else if (key === "checked" || key === "hidden") this[key] = !!value;
      else if (value !== null) this.setAttribute(key, value);
    }
    for (const child of children) this.appendChild(child);
  }
  setAttribute(name, value) { this.attrs.set(name, String(value)); }
  getAttribute(name) { return this.attrs.get(name); }
  removeAttribute(name) { this.attrs.delete(name); }
  appendChild(node) { this.children.push(node); node.parent = this; return node; }
  replaceChildren(...children) {
    this.children = [];
    for (const child of children) this.appendChild(child);
  }
  get offsetTop() {
    return this.parent.children.indexOf(this) * (this.offsetHeight + 5) + 6;
  }
  remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); }
  get value() { return this.selectedValue ?? this.children[0]?.getAttribute("value"); }
  set value(value) { this.selectedValue = value; }
  click() { this.dispatchEvent(new Event("click")); }
  focus(options) { this.focusOptions = options; }
  find(predicate) {
    if (predicate(this)) return this;
    for (const child of this.children) {
      const found = child.find(predicate);
      if (found) return found;
    }
  }
}

function setup({ hasVoice = true, voiceStarts = true, unit = "c01", reduced = true, ambient = false, lines } = {}) {
  const timers = new Map();
  const calls = [];
  let now = 0, serial = 0, stops = 0;
  const document = new EventTarget();
  document.createElementNS = () => new Node();
  const preference = new EventTarget();
  preference.matches = reduced;
  const host = new Node();
  const sandbox = {
    window: { matchMedia: () => preference, BS: {
      el: (_tag, attrs, children) => new Node(attrs, children?.filter(Boolean)),
      icon: () => new Node(),
      hasVoice: () => hasVoice,
      speakSeq(parts, options) {
        const call = { parts, options, cancelled: false };
        calls.push(call);
        if (voiceStarts) options.onstart();
        return { cancel: () => { call.cancelled = true; } };
      },
      stopSpeak() { stops++; }
    } },
    document,
    performance: { now: () => now },
    setTimeout(callback, ms) { timers.set(++serial, { callback, at: now + ms }); return serial; },
    clearTimeout(id) { timers.delete(id); }
  };
  const advance = (ms) => {
    const until = now + ms;
    while (timers.size) {
      const [id, task] = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      if (task.at > until) break;
      now = task.at;
      timers.delete(id);
      task.callback();
    }
    now = until;
  };
  vm.createContext(sandbox);
  vm.runInContext("Math.random = () => 0;", sandbox);
  vm.runInContext(engine.replace("const AMBIENT = new Set(BACKGROUNDS);", "const AMBIENT = new Set(" + (ambient ? '["cafe"]' : "[]") + ");"),
    sandbox, { filename: "anim-talk.js" });
  const filename = "data/" + unit + "-anim.js";
  vm.runInContext(source(filename), sandbox, { filename });
  const { BSTalk, BS_ANIMS } = sandbox.window;
  const def = lines ? { ...BS_ANIMS[unit], lines } : BS_ANIMS[unit];
  const api = BSTalk.mount(host, def);
  const find = (text) => host.find((node) => node.textContent === text);
  const attr = (name, value) => host.find((node) => node.getAttribute(name) === value);
  return {
    def, BSTalk, api, host, document, preference, calls, timers, advance, find, attr,
    stops: () => stops,
    finish: () => calls.at(-1).options.onend(),
    status: () => attr("role", "status").textContent,
    mode(value) {
      const mode = attr("class", "talk-mode");
      mode.value = value;
      mode.dispatchEvent(new Event("change"));
    }
  };
}

test("dữ liệu và ảnh của 18 bài hợp lệ, lời thoại riêng với bài tập", () => {
  const stages = [
    ["cafe", "nam", "mai"], ["terrace", "nam", "hanh", "mai"], ["cafe,kitchen", "nam", "mai"],
    ["corner", "hanh", "mai", "nam"], ["livingroom", "mai", "hanh", "nam"],
    ["lobby", "nam", "mai"], ["office", "nam", "mai"], ["breakroom", "nam", "mai"], ["street", "mai", "nam"],
    ["street,livingroom", "nam", "mai"], ["street", "nam", "mai"], ["cafe", "mai", "hanh", "nam"],
    ["cafe", "mai", "hanh", "nam"], ["shop", "hanh", "mai"], ["park", "mai", "nam"],
    ["cafe", "mai", "nam"], ["terrace", "mai", "nam"], ["office", "mai", "nam"]
  ];
  const stage2FxCounts = [5, 5, 4, 5, 4, 5, 4, 4, 4];
  const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const [index, [backgrounds, ...cast]] of stages.entries()) {
    const unit = "c" + String(index + 1).padStart(2, "0");
    const { BSTalk, def, api } = setup({ unit });
    assert.ok(api);
    assert.equal(def.id, unit);
    assert.equal(def.stage.backgrounds.join(), backgrounds);
    assert.deepEqual(Array.from(def.cast, (actor) => actor.sprite), cast);
    assert.deepEqual(Array.from(def.cast, (actor) => actor.side), cast.length === 3 ? ["left", "center", "right"] : ["left", "right"]);
    assert.ok(def.lines.length >= 8 && def.lines.length <= (unit === "c01" ? 10 : 12));
    const fxCount = def.lines.filter((line) => line.fx).length;
    if (index < 9) assert.ok([2, 3, 4].includes(fxCount), unit);
    else assert.equal(fxCount, stage2FxCounts[index - 9], unit);
    for (const p of BSTalk.assetPaths(def)) assert.ok(existsSync(new URL("../" + p, import.meta.url)), p);
    const data = { window: {} };
    vm.runInNewContext(source("data/" + unit + ".js"), data);
    const used = new Set(data.window.BS_UNITS[unit].exercises.flatMap((e) => {
      if (e.type === "conv") return e.sets.flatMap((s) => s.lines.map((line) => normalize(line.en)));
      if (e.type === "qr") return e.items.flatMap((item) => [item.q, ...item.options].map((line) => normalize(line.en)));
      if (e.type === "fill") return e.items.flatMap((item) => item.answers.map((answer) => normalize(item.before + answer + item.after)));
      return [];
    }));
    for (const line of def.lines) assert.ok(!used.has(normalize(line.en)), unit + ": " + line.en);
  }
});

test("18 bài chọn đúng bộ, ảnh đứng và đi bộ cùng bộ, các mảnh mặt dùng chung", () => {
  const namCasual = ["c05", "c06", "c08", "c09", "c10", "c11", "c15", "c16", "c18"];
  const maiCasual = ["c01", "c02", "c03", "c04", "c05", "c06", "c09", "c11", "c12", "c13", "c14", "c16", "c17"];
  const src = (node) => node.getAttribute("src");
  for (let i = 1; i <= 18; i++) {
    const unit = "c" + String(i).padStart(2, "0");
    const e = setup({ unit, reduced: false });
    const paths = e.BSTalk.assetPaths(e.def);
    const expected = {};
    if (namCasual.includes(unit)) expected.nam = "casual";
    if (unit === "c13") expected.nam = "smart";
    if (maiCasual.includes(unit)) expected.mai = "casual";
    if (unit === "c10") expected.mai = "home";
    if (unit === "c13" || unit === "c14") expected.hanh = "dressy";
    for (const { id, sprite, outfit } of e.def.cast) {
      assert.equal(outfit, expected[sprite], unit + " " + id);
      const figure = e.attr("data-actor", id);
      const base = "assets/img/talk/" + sprite + "-v2";
      const body = base + (outfit ? "-" + outfit : "");
      const rig = figure.find((node) => node.getAttribute("class") === "talk-rig");
      const walk = rig.find((node) => node.getAttribute("class") === "talk-walk");
      assert.equal(src(rig.children[0]), body + ".webp");
      assert.equal(!!walk, sprite !== "hanh");
      if (walk) assert.equal(src(walk.children[0]), body + "-walk.webp");
      const images = [body + ".webp", ...(walk ? [body + "-walk.webp"] : [])];
      for (const patch of ["m0", "m1", "m2", "blink", "happy", "ask", "wow", "thanks"]) {
        const path = base + "-" + patch + ".webp";
        assert.equal(src(rig.find((node) => node.getAttribute("data-patch") === patch)), path);
        images.push(path);
      }
      assert.deepEqual(Array.from(paths).filter((p) => p.startsWith(base)).sort(), images.sort());
    }
    e.api.destroy();
  }
});

test("c11 giữ trang phục khi hiện ảnh quán rồi chuyển cảnh từ phố vào quán", () => {
  const e = setup({ unit: "c11", reduced: false });
  assert.ok(e.def.lines.some((line) => line.pic === "cafe"));
  assert.ok(e.def.lines.some((line) => line.bg === "cafe"));
  for (const [index, line] of e.def.lines.entries()) {
    if (index) e.find("Câu tiếp").click();
    if (!line.pic && !line.bg) continue;
    for (const { id, sprite } of e.def.cast) {
      const actor = e.attr("data-actor", id);
      const path = "assets/img/talk/" + sprite + "-v2-casual";
      assert.equal(actor.find((node) => node.getAttribute("class") === "talk-sprite").getAttribute("src"), path + ".webp");
      assert.equal(actor.find((node) => node.getAttribute("class") === "talk-walk").children[0].getAttribute("src"), path + "-walk.webp");
    }
  }
  e.api.destroy();
});

test("WebP trang phục giữ khung đứng, bốn khung bước và kênh alpha", () => {
  for (const [name, width, height] of [
    ["nam-v2-casual", 213, 722], ["nam-v2-smart", 213, 722],
    ["mai-v2-casual", 209, 650], ["mai-v2-home", 209, 650],
    ["hanh-v2-dressy", 216, 635]
  ]) {
    for (const suffix of name === "hanh-v2-dressy" ? [""] : ["", "-walk"]) {
      const path = "../assets/img/talk/" + name + suffix + ".webp";
      const b = readFileSync(new URL(path, import.meta.url));
      // WebP lossless (VP8L), 14 bit mỗi chiều và 1 bit alpha.
      assert.equal(b.toString("ascii", 8, 16), "WEBPVP8L", path);
      assert.equal(b[20], 0x2f, path);
      const bits = b.readUInt32LE(21);
      assert.equal((bits & 0x3fff) + 1, suffix ? 4 * 382 : width, path);
      assert.equal(((bits >>> 14) & 0x3fff) + 1, height, path);
      assert.ok(bits & (1 << 28), path);
    }
  }
});

test("từ chối vị trí, vai, câu hoặc ảnh sai", () => {
  const { BSTalk, def } = setup();
  for (const corrupt of [
    (d) => { d.cast[1].id = d.cast[0].id; },
    (d) => { d.cast[0].side = "center"; },
    (d) => { d.cast[0].side = d.cast[1].side; },
    (d) => { d.lines[0].who = "missing"; },
    (d) => { d.lines[0].vi = " "; },
    (d) => { d.lines[0].fx = "surprise"; },
    (d) => { d.cast[0].sprite = "../nam"; },
    (d) => { d.cast[0].outfit = "../casual"; },
    (d) => { d.cast[0].outfit = "constructor"; },
    (d) => { d.cast[0].outfit = ""; },
    (d) => { d.cast[0].outfit = null; },
    (d) => { d.cast[0].outfit = ["casual"]; },
    (d) => { d.cast[0].outfit = "home"; },
    (d) => { d.cast[1].outfit = "smart"; },
    (d) => { d.cast[1].outfit = "dressy"; },
    (d) => { d.stage.backgrounds[0] = "https://example.com/a.svg"; },
    (d) => { d.stage.alt_vi = ""; },
    (d) => { d.stage.backgrounds.push("office", "lobby"); }
  ]) {
    const invalid = structuredClone(def);
    corrupt(invalid);
    assert.ok(BSTalk.validate(invalid).length > 0);
    assert.equal(BSTalk.mount(new Node(), invalid), null);
  }
});

test("hai nửa cuộc gọi có ảnh riêng và đổi chỉ báo theo lượt nói", () => {
  const e = setup({ unit: "c03" });
  const stage = e.attr("class", "talk-stage");
  assert.equal(stage.getAttribute("data-layout"), "split");
  const [left, right, call] = stage.children;
  for (const [panel, background, actor] of [[left, "cafe", "nam"], [right, "kitchen", "mai"]]) {
    assert.equal(panel.children[0].children[0].getAttribute("src"), "assets/img/talk/bg-" + background + ".webp");
    const figure = panel.find((node) => node.getAttribute("data-actor") === actor);
    const rig = figure.find((node) => node.getAttribute("class") === "talk-rig");
    assert.equal(rig.children[0].getAttribute("src"), "assets/img/talk/" + (actor === "nam" ? "nam-v2" : "mai-v2-casual") + ".webp");
    assert.equal(rig.find((node) => node.getAttribute("data-patch") === "blink").getAttribute("src"),
      "assets/img/talk/" + actor + "-v2-blink.webp");
  }
  assert.equal(call.getAttribute("data-connected"), "false");
  e.find("Phát").click();
  assert.equal(call.getAttribute("data-connected"), "true");
  assert.equal(e.attr("data-actor", "mai").getAttribute("data-state"), "speaking");
  assert.equal(e.attr("data-actor", "nam").getAttribute("data-state"), "listening");
  e.finish();
  e.advance(400);
  assert.equal(left.getAttribute("data-shot"), "center");
  assert.equal(right.getAttribute("data-shot"), "wide");
  assert.equal(e.attr("data-actor", "nam").getAttribute("data-state"), "speaking");
  e.api.pause();
  assert.equal(e.attr("data-actor", "nam").getAttribute("data-state"), "idle");
  assert.equal(call.getAttribute("data-connected"), "false");
});

test("biểu cảm theo câu đang chọn khi tạm dừng, giảm chuyển động và nghe lại từ đầu", () => {
  const steps = [
    ["nam", "wave", "happy"], ["mai", "happy", "happy"], ["hanh", "question", "ask"],
    ["hanh", "idea", "wow"], ["hanh"], ["mai", "thanks", "thanks"]
  ];
  const lines = steps.map(([who, fx]) => ({ who, fx, en: "Hello!", vi: "Xin chào!" }));
  const e = setup({ unit: "c02", lines });
  const rigs = new Map(e.def.cast.map(({ id }) => [id,
    e.attr("data-actor", id).find((node) => node.getAttribute("class") === "talk-rig")]));
  const check = (i) => {
    const [speaker, , face] = steps[i];
    for (const [id, rig] of rigs) {
      assert.equal(rig.getAttribute("data-face"), id === speaker ? face : undefined);
    }
  };
  const assets = e.BSTalk.assetPaths(e.def);
  for (const [id, rig] of rigs) {
    const mouth = rig.children.findIndex((node) => node.getAttribute("data-patch") === "m0");
    for (const face of ["happy", "ask", "wow", "thanks"]) {
      const path = "assets/img/talk/" + id + "-v2-" + face + ".webp";
      const patch = rig.children.findIndex((node) => node.getAttribute("src") === path && node.getAttribute("data-patch") === face);
      assert.ok(assets.includes(path), path);
      assert.ok(patch > 0 && patch < mouth, path);
    }
  }
  check(0);
  for (let i = 1; i < steps.length; i++) {
    e.find("Câu tiếp").click();
    check(i);
  }
  e.find("Câu trước").click();
  check(4);
  e.find("Câu tiếp").click();
  check(5);
  assert.equal(e.calls.length, 0);
  e.find("Nghe lại từ đầu").click();
  check(0);
});

test("biểu cảm giữ sau cử chỉ và lời thoại, chặn chớp mắt nhưng giữ khẩu hình", () => {
  const e = setup({ reduced: false });
  const nam = e.attr("data-actor", "nam");
  const namRig = nam.find((node) => node.getAttribute("class") === "talk-rig");
  const maiRig = e.attr("data-actor", "mai").find((node) => node.getAttribute("class") === "talk-rig");
  e.find("Câu tiếp").click();
  e.advance(2300);
  assert.equal(namRig.getAttribute("data-blink"), "");
  e.find("Câu trước").click();
  assert.equal(namRig.getAttribute("data-face"), "happy");
  assert.equal(namRig.getAttribute("data-blink"), undefined);
  e.advance(2415);
  assert.equal(namRig.getAttribute("data-blink"), undefined);
  assert.equal(maiRig.getAttribute("data-blink"), "");

  e.find("Phát").click();
  assert.equal(nam.getAttribute("data-fx"), "wave");
  assert.equal(namRig.getAttribute("data-mouth"), "m0");
  e.advance(40);
  assert.equal(namRig.getAttribute("data-mouth"), "m1");
  assert.equal(namRig.getAttribute("data-face"), "happy");
  e.advance(1400);
  assert.equal(namRig.getAttribute("data-face"), "happy");
  e.finish();
  assert.equal(nam.getAttribute("data-fx"), undefined);
  assert.equal(namRig.getAttribute("data-mouth"), undefined);
  assert.equal(namRig.getAttribute("data-face"), "happy");
  e.advance(400);
  assert.equal(namRig.getAttribute("data-face"), undefined);
  assert.equal(maiRig.getAttribute("data-face"), undefined);
});

test("phát theo thứ tự, chuyển sau khi đọc, cuộn chat, tua và nghe lại", () => {
  const e = setup();
  assert.equal(e.calls.length, 0);
  assert.equal(e.timers.size, 0);
  assert.equal(e.status(), "Câu 1/9 · Nam");
  e.find("Phát").click();
  assert.equal(e.calls[0].parts[0].who, "nam");
  assert.equal(e.calls[0].options.cast[0].gender, "m");
  assert.equal(e.calls[0].options.cast[1].gender, "f");
  e.finish();
  e.advance(399);
  assert.equal(e.calls.length, 1);
  e.advance(1);
  assert.equal(e.calls[1].parts[0].who, "mai");
  const chat = e.attr("class", "talk-chat");
  assert.ok(chat.scrollTop > 0);
  assert.equal(chat.children[1].getAttribute("aria-current"), "true");
  assert.equal(chat.children[2].hidden, true);
  e.find("Câu trước").click();
  assert.equal(e.calls.at(-1).parts[0].who, "nam");
  e.find("Câu tiếp").click();
  assert.equal(e.calls.at(-1).parts[0].who, "mai");
  e.attr("aria-label", "Nghe lại câu 1 của Nam").click();
  assert.equal(e.calls.at(-1).parts[0].who, "nam");
  e.finish();
  e.advance(500);
  assert.equal(e.status(), "Câu 2/9 · Mai");
  assert.ok(e.find("Phát"));
  e.find("Nghe lại từ đầu").click();
  for (const line of e.def.lines) {
    assert.equal(e.calls.at(-1).parts[0].text, line.en);
    e.finish();
    e.advance(400);
  }
  assert.match(e.status(), /Hết hội thoại/);
  assert.equal(e.timers.size, 0);
  e.find("Phát").click();
  assert.equal(e.calls.at(-1).parts[0].text, e.def.lines[0].en);
});

test("mất giọng hoặc mất callback vẫn chuyển câu, và dừng giọng còn treo", () => {
  const silent = setup({ hasVoice: false });
  silent.find("Phát").click();
  silent.advance(5000);
  assert.match(silent.status(), /Câu 2\/9/);
  assert.equal(silent.calls.length, 0);

  const stuck = setup();
  stuck.find("Phát").click();
  stuck.advance(5000);
  assert.match(stuck.status(), /Câu 2\/9/);
  assert.equal(stuck.calls[0].cancelled, true);
  assert.equal(stuck.stops(), 1);
  stuck.calls[0].options.onend();
  assert.match(stuck.status(), /Câu 2\/9/);
});

test("giọng báo lỗi trước khi đọc thì chạy khẩu hình theo thời gian ước tính", () => {
  const e = setup({ voiceStarts: false, reduced: false });
  const rig = e.attr("class", "talk-rig");
  e.find("Phát").click();
  assert.equal(rig.getAttribute("data-mouth"), undefined);
  e.calls[0].options.onstop({ completed: true, started: false });
  e.finish();
  e.advance(40);
  assert.equal(rig.getAttribute("data-mouth"), "m1");
  e.advance(3000);
  assert.match(e.status(), /Câu 2\/9/);
});

test("ba vai từ dữ liệu, đợi người học, nghe mẫu và tiếp tục bằng nút", () => {
  const e = setup({ unit: "c02" });
  assert.equal(e.BSTalk.validate(e.def).length, 0);
  assert.ok(e.find("Nghe tất cả"));
  assert.ok(e.find("Đóng vai Mrs. Hạnh"));
  e.mode("hanh");
  e.find("Phát").click();
  for (let i = 0; i < 2; i++) { e.finish(); e.advance(400); }
  assert.match(e.status(), /Đến lượt bạn \(Mrs\. Hạnh\)/);
  e.advance(50000);
  assert.equal(e.calls.length, 2);
  assert.equal(e.attr("class", "talk-chat").children[2].getAttribute("aria-current"), "true");
  assert.equal(e.attr("data-actor", "hanh").getAttribute("data-state"), "waiting");
  e.find("Nghe mẫu").click();
  assert.equal(e.calls.at(-1).parts[0].who, "hanh");
  assert.match(e.status(), /Đến lượt bạn/);
  e.find("Mình nói xong").click();
  assert.equal(e.calls.at(-1).parts[0].text, e.def.lines[3].en);
  assert.equal(e.calls[2].cancelled, true);
  e.mode("nam");
  e.find("Câu trước").click();
  e.find("Câu trước").click();
  e.find("Câu trước").click();
  e.find("Phát").click();
  assert.match(e.status(), /Đến lượt bạn \(Nam\)/);
  assert.equal(e.calls.length, 4);
});

test("ẩn tiếng Anh, hé từng bong bóng, bật tắt bản dịch và đọc chậm", () => {
  const e = setup();
  const toggle = (label, value) => {
    const input = e.find(label).parent.children[0];
    input.checked = value;
    input.dispatchEvent(new Event("change"));
  };
  const line = e.def.lines[0];
  toggle("Hiện tiếng Việt", false);
  assert.equal(e.find(line.vi).hidden, true);
  toggle("Ẩn tiếng Anh", true);
  assert.equal(e.find(line.en).hidden, true);
  const reveal = e.attr("aria-label", "Hiện tiếng Anh câu 1");
  reveal.click();
  assert.equal(reveal.textContent, line.en);
  assert.equal(reveal.getAttribute("aria-expanded"), "true");
  toggle("Đọc chậm", true);
  e.find("Phát").click();
  assert.equal(e.calls.at(-1).options.rate, 0.7);
  toggle("Đọc chậm", false);
  assert.equal(e.calls[0].cancelled, true);
  assert.equal(e.calls.at(-1).options.rate, 0.9);
});

test("pause, ẩn trang và destroy hủy tiếng, timer và callback cũ", () => {
  const e = setup();
  e.find("Phát").click();
  e.api.pause();
  assert.equal(e.calls[0].cancelled, true);
  assert.equal(e.timers.size, 0);
  e.calls[0].options.onend();
  e.advance(60000);
  assert.match(e.status(), /Câu 1\/9/);
  e.find("Phát").click();
  assert.equal(e.calls[1].parts[0].text, e.calls[0].parts[0].text);
  e.finish();
  assert.equal(e.timers.size, 1);
  e.document.hidden = true;
  e.document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(e.timers.size, 0);
  e.document.hidden = false;
  e.find("Phát").click();
  e.api.destroy();
  e.api.destroy();
  assert.equal(e.calls[2].cancelled, true);
  assert.equal(e.timers.size, 0);
  assert.equal(e.host.children.length, 0);
  e.calls[2].options.onend();
  assert.equal(e.timers.size, 0);
});

test("khẩu hình theo nguyên âm, ngắt dấu câu và giãn theo tốc độ", () => {
  const e = setup();
  const normal = e.BSTalk.speechTrack("Map, meet!", 1);
  const slow = e.BSTalk.speechTrack("Map, meet!", 0.7);
  assert.deepEqual(Array.from(normal.words, (word) => word.offset), [0, 5]);
  assert.deepEqual(Array.from(normal.frames.filter((frame) => frame.word === 0), (frame) => frame.mouth),
    ["m0", "m2", "base", "m0"]);
  assert.ok(normal.frames.some((frame) => frame.word === 1 && frame.mouth === "m1"));
  assert.equal(normal.words[1].at - normal.frames.find((frame) => frame.at > 100 && frame.mouth === "m0").at, 120);
  assert.ok(slow.duration > normal.duration * 1.4);
});

test("khẩu hình và từ sáng dừng khi hết tiếng, đổi câu hoặc ẩn trang", () => {
  const e = setup({ reduced: false });
  const play = e.attr("aria-label", "Phát hội thoại");
  const stage = e.attr("class", "talk-stage");
  const words = () => e.attr("class", "talk-caption-en").children.filter((node) => node.getAttribute("data-lit") === "").length;
  const rig = e.attr("data-actor", "nam").find((node) => node.getAttribute("class") === "talk-rig");
  assert.equal(e.timers.size, 2);
  play.click();
  assert.equal(play.hidden, true);
  assert.equal(stage.getAttribute("data-enter"), "");
  assert.equal(rig.getAttribute("data-mouth"), "m0");
  assert.equal(words(), 1);
  e.advance(40);
  assert.equal(rig.getAttribute("data-mouth"), "m1");
  const first = e.calls[0].options;
  first.onboundary({ name: "word", charIndex: 12 });
  assert.equal(words(), 3);
  first.onend();
  assert.equal(rig.getAttribute("data-mouth"), undefined);
  assert.equal(words(), 5);
  e.advance(400);
  e.find("Câu trước").click();
  assert.equal(rig.getAttribute("data-mouth"), "m0");
  e.api.pause();
  assert.equal(rig.getAttribute("data-mouth"), undefined);
  assert.equal(stage.getAttribute("data-running"), "false");
  assert.equal(e.timers.size, 2);
  e.advance(6000);
  e.document.hidden = true;
  e.document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(rig.getAttribute("data-blink"), undefined);
  assert.equal(e.timers.size, 0);
  e.document.hidden = false;
  e.document.dispatchEvent(new Event("visibilitychange"));
  e.find("Phát").click();
  e.api.destroy();
  e.preference.dispatchEvent(new Event("change"));
  e.document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(e.timers.size, 0);
});

test("vai người học và ẩn tiếng Anh không đưa tiếng Anh vào phụ đề, kể cả khi nghe mẫu", () => {
  const e = setup({ reduced: false, hasVoice: false });
  const caption = e.attr("class", "talk-caption-en");
  const rig = e.attr("class", "talk-rig");
  e.mode("nam");
  e.find("Phát").click();
  assert.equal(e.attr("class", "talk-caption-name").textContent, "Đến lượt bạn · Nam");
  assert.equal(caption.children.length, 0);
  e.find("Nghe mẫu").click();
  e.advance(40);
  assert.equal(rig.getAttribute("data-mouth"), "m1");
  assert.equal(caption.children.length, 0);
  e.preference.matches = true;
  e.preference.dispatchEvent(new Event("change"));
  assert.equal(rig.getAttribute("data-mouth"), undefined);
  assert.equal(e.timers.size, 1);
  e.advance(3000);
  assert.equal(e.timers.size, 0);
  e.mode("");
  const hidden = e.find("Ẩn tiếng Anh").parent.children[0];
  hidden.checked = true;
  hidden.dispatchEvent(new Event("change"));
  assert.equal(caption.children.length, 0);
  e.attr("aria-label", "Hiện tiếng Anh câu 1").click();
  assert.equal(caption.children.length, 0);
});

test("lớp không khí dùng chung khung nền và ngừng khi tạm dừng", () => {
  const e = setup({ reduced: false, ambient: true });
  const path = "assets/img/talk/fx-air.svg";
  const overlay = e.attr("class", "talk-backdrop talk-ambient");
  assert.ok(e.BSTalk.assetPaths(e.def).includes(path));
  assert.equal(overlay.hidden, true);
  e.find("Phát").click();
  assert.equal(overlay.getAttribute("src"), path);
  assert.equal(overlay.parent.children[0].getAttribute("class"), "talk-backdrop");
  e.api.pause();
  assert.equal(overlay.hidden, true);
  assert.equal(overlay.getAttribute("src"), undefined);
});

test("vai thứ ba rời cảnh, quay lại đúng lượt và không bị nhìn tới khi vắng", () => {
  const e = setup({ unit: "c02" });
  const nam = e.attr("data-actor", "nam"), hanh = e.attr("data-actor", "hanh");
  const next = e.find("Câu tiếp");
  assert.ok(!nam.getAttribute("data-away"));
  for (let i = 0; i < 5; i++) next.click();
  assert.equal(nam.getAttribute("data-away"), "true");
  assert.equal(hanh.getAttribute("data-lean"), "right");
  for (let i = 0; i < 4; i++) next.click();
  assert.equal(nam.getAttribute("data-away"), "back");
  const bad = JSON.parse(JSON.stringify(e.def));
  bad.lines[0].away = [bad.lines[0].who];
  assert.ok(e.BSTalk.validate(bad).length);
  bad.lines[0].away = ["nobody"];
  assert.ok(e.BSTalk.validate(bad).length);
});
