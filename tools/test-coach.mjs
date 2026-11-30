import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

function run(ctx, name) {
  vm.runInNewContext(readFileSync(new URL("../assets/js/" + name + ".js", import.meta.url), "utf8"), ctx);
}

const window = { BS: {} };
run({ window }, "coach");
run({ window }, "backup");
const catalog = [1, 2, 3, 4].map((no) => ({
  id: "l0" + no, no, title_vi: "Chủ đề " + no, available: no < 4,
}));
const home = { page: "home" };
const review = { page: "review" };
const partial = { done: 5, total: 12 };
const complete = { done: 12, total: 12 };
const allLoaded = { l01: partial, l02: partial, l03: partial, l04: partial };
const graded = (...values) => Object.fromEntries(values.map((v, i) => ["q" + i, v]));
const tips = (units = {}, progress = allLoaded, due = 0, view = home) =>
  Array.from(window.BS.coach.suggest(catalog, units, progress, due, view));
const kinds = (items) => items.map((s) => s.kind);

test("due, weak spot and latest unfinished unit appear in priority order", () => {
  const result = tips({
    l01: { res: graded(0, 0, 0, 0, 1), last: { visit: 10 } },
    l02: { known: { v: 1 }, last: { visit: 20, tab: "vocab" } },
  }, allLoaded, 9);
  assert.deepEqual(kinds(result), ["due", "weak", "resume"]);
  assert.match(result[0].reason, /\b9 thẻ/);
  assert.equal(result[0].href, "review.html");
  assert.match(result[1].reason, /Unit 1.*sai 4\/5/);
  assert.equal(result[1].href, "unit.html?u=l01&tab=quiz");
  assert.equal(result[2].href, "unit.html?u=l02");
});

test("weak spot requires 5 graded, 3 wrong and at least 40% wrong", () => {
  for (const res of [
    graded(0, 0, 0, 1, "0", false, null),
    graded(0, 0, 1, 1, 1),
    graded(0, 0, 0, 1, 1, 1, 1, 1),
  ]) assert.ok(!kinds(tips({ l01: { res } })).includes("weak"));
  const result = tips({
    l01: { res: graded(0, 0, 0, 1, 1, 1, 1) },
    l02: { res: graded(0, 0, 0, 0, 1, 1, 1, 1, 1, 1) },
  });
  assert.match(result[0].reason, /Unit 1.*sai 3\/7/);
  assert.match(tips({ l02: { res: graded(0, 0, 0, 0, 1, 1, 1, 1, 1, 1) } })[0].reason, /sai 4\/10/);
});

test("old data resumes the furthest started unfinished unit in catalog order", () => {
  const units = { l01: { known: { a: 1 } }, l02: { last: { tab: "vocab" } }, l03: { res: { q: 1 } } };
  const progress = { ...allLoaded, l03: complete };
  assert.equal(tips(units, progress)[0].href, "unit.html?u=l02");
  units.l01.last = { visit: 20 };
  units.l03.last = { visit: 30 };
  assert.equal(tips(units, progress)[0].href, "unit.html?u=l01");
});

test("unavailable and failed units cannot be suggested or affect completion", () => {
  const unavailable = { l04: { last: { visit: 999 }, res: graded(0, 0, 0, 0, 0) } };
  const result = tips(unavailable);
  assert.deepEqual(kinds(result), ["start"]);
  assert.match(result[0].reason, /Mở bài đầu tiên, học từ vựng rồi làm bài tập/);
  assert.equal(result[0].href, "unit.html?u=l01&tab=lesson");
  const units = { ...unavailable, l01: { last: { visit: 10 }, res: graded(0, 0, 0, 0, 0) } };
  assert.equal(tips(units, { l02: partial, l03: partial })[0].href, "unit.html?u=l02");
  assert.deepEqual(tips(unavailable, { l02: partial, l03: partial }), []);
  assert.ok(!kinds(tips(units, { l01: complete, l02: complete })).includes("done"));
});

test("after completed units, choose the first unstarted one or offer review", () => {
  const units = { l01: { known: { w: 1 } }, l02: { known: { w: 1 } }, l03: { known: { w: 1 } } };
  const progress = { l01: complete, l02: complete, l03: complete };
  assert.equal(tips({ l01: units.l01 }, { ...progress, l02: partial, l03: partial })[0].href, "unit.html?u=l02");
  assert.deepEqual(kinds(tips(units, progress)), ["done"]);
  assert.equal(tips(units, progress)[0].href, "review.html");
  assert.match(tips(units, progress, 2)[0].reason, /hoàn thành.*2 thẻ/);
  assert.equal(tips(units, progress, 2, review)[0].href, "index.html");
  assert.equal(tips(units, { ...progress, l03: { done: 200, total: 201, pct: 100 } })[0].kind, "resume");
});

test("the current review and quiz views never link back to themselves", () => {
  const units = { l01: { last: { visit: 2 }, res: graded(0, 0, 0, 1, 1) } };
  assert.equal(tips(units, allLoaded, 4, review)[0].kind, "weak");
  assert.deepEqual(kinds(tips(units, allLoaded, 0, { page: "unit", unit: "l01", tab: "quiz" })), ["next"]);
  assert.equal(tips(units, allLoaded, 0, { page: "unit", unit: "l01", tab: "vocab" })[0].href, "unit.html?u=l01&tab=quiz");
});

test("format 1 backups round-trip the optional visit and preserve local tab/card during merge", () => {
  const backup = window.BSBackup;
  const now = new Date();
  const old = { v: 1, units: { l01: { last: { tab: "vocab", card: "w1" } } } };
  const current = { v: 1, units: { l01: { last: { tab: "quiz", visit: now.getTime() } } } };
  const parse = (s) => backup.parse(backup.buildFile(s, now), "2026-11-30");
  const a = parse(old), b = parse(current);
  assert.ok(a.ok && b.ok);
  assert.equal(a.data.units.l01.last.visit, undefined);
  assert.equal(b.data.units.l01.last.visit, now.getTime());
  const last = backup.merge(a.data, b.data).units.l01.last;
  assert.equal(last.tab, "vocab");
  assert.equal(last.card, "w1");
  assert.equal(last.visit, now.getTime());
});

test("future visits are dropped on import, merge, and when choosing a unit to resume", () => {
  const backup = window.BSBackup;
  const now = Date.now(), near = now + 60_000, future = now + 86_400_000;
  const good = { v: 1, units: { l01: { last: { visit: near } } } };
  const bad = { v: 1, units: { l01: { last: { tab: "quiz", visit: future } } } };
  const parsed = backup.parse(backup.buildFile(bad), "2026-11-30");
  assert.ok(parsed.ok);
  assert.equal(parsed.data.units.l01.last.visit, undefined);
  assert.equal(parsed.data.units.l01.last.tab, "quiz");
  assert.equal(backup.parse(backup.buildFile(good)).data.units.l01.last.visit, near);
  assert.equal(backup.merge(bad, good).units.l01.last.visit, near);
  assert.equal(backup.merge(good, bad).units.l01.last.visit, near);
  assert.equal(backup.merge(bad, bad).units.l01.last.visit, undefined);
  assert.equal(tips({ l01: good.units.l01, l02: bad.units.l01 })[0].href, "unit.html?u=l01");
});

test("hidden picture still lets Cam open, load, and refresh its suggestions", async () => {
  const events = new EventTarget();
  let enabled = false, loaded;
  const doc = {
    readyState: "complete",
    addEventListener: events.addEventListener.bind(events),
    dispatchEvent: events.dispatchEvent.bind(events),
    documentElement: { removeAttribute() {} },
    getElementById: (id) => ({ hud: {}, "mascot-home": hero }[id]),
  };
  function el(tag, attrs = {}, children = []) {
    const listeners = new EventTarget();
    return {
      tag, attrs, children, hidden: !!attrs.hidden,
      get textContent() { return this.text || ""; },
      set textContent(value) { this.text = value; this.children.length = 0; },
      text: attrs.text,
      appendChild(child) { this.children.push(child); },
      setAttribute(key, value) { this.attrs[key] = value; },
      showModal() { this.open = true; },
      close() { this.open = false; listeners.dispatchEvent(new Event("close")); },
      focus() { doc.activeElement = this; },
      contains(child) { return this.children.includes(child); },
      click: attrs.onclick,
      addEventListener: listeners.addEventListener.bind(listeners),
    };
  }
  const text = el("p"), action = el("a");
  const hero = el("div");
  hero.querySelector = (s) => s === ".coach-hero-text" ? text : action;
  doc.body = el("body");
  const BS = {
    el, state: { units: {} }, dayKey: () => "2026-11-30",
    stopSpeak() { stopped++; },
    availableUnits: () => catalog.slice(0, 1),
    loadUnits(ids, cb) { assert.deepEqual(Array.from(ids), ["l01"]); loaded = cb; },
    unitProgress: () => partial,
    srs: { due: () => [], deckIdsOf: () => [] },
    stats: () => ({ streak: 0 }),
    mascot: {
      enabled: () => enabled,
      setEnabled(value) { enabled = value; events.dispatchEvent(new Event("bs:pref")); },
      mount: () => ({}),
    },
  };
  let stopped = 0, opened = 0;
  events.addEventListener("bs:cam-open", () => opened++);
  run({ window: { BS }, document: doc, Event }, "coach");
  assert.equal(hero.hidden, true);
  assert.equal(loaded, undefined);
  const hud = el("button");
  BS.coach.open(hud);
  const [panel] = doc.body.children;
  assert.equal(panel.open, true);
  assert.equal(opened, 1);
  assert.equal(stopped, 1);
  const [heading, body] = panel.children;
  const [content] = body.children;
  const [, status, list, retry, settings] = content.children;
  const [, guideToggle, close] = heading.children;
  assert.equal(doc.activeElement, close);
  assert.equal(content.hidden, false);
  guideToggle.click();
  assert.equal(content.hidden, true);
  assert.equal(guideToggle.attrs["aria-expanded"], "false");
  guideToggle.click();
  assert.equal(content.hidden, false);
  assert.match(status.textContent, /đang tải/);
  loaded({ l01: null });
  assert.match(status.textContent, /chưa tải được/);
  assert.equal(retry.hidden, false);
  retry.click();
  loaded({ l01: {} });
  assert.equal(list.children[0].children[1].attrs.href, "unit.html?u=l01&tab=lesson");
  assert.equal(hero.hidden, true);
  // Save progress while the panel is open, without relying on an XP event.
  BS.state.units.l01 = { res: graded(0, 0, 0, 1, 1) };
  events.dispatchEvent(new Event("bs:progress"));
  await Promise.resolve();
  assert.match(list.children[0].children[1].attrs.href, /tab=quiz$/);
  settings.children[0].click();
  assert.equal(hero.hidden, false);
  assert.equal(action.attrs.href, "unit.html?u=l01&tab=quiz");
  close.click();
  assert.equal(doc.activeElement, hud);
  BS.coach.open(hud, {});
  assert.equal(opened, 2);
  assert.equal(stopped, 2);
});

test("Cam only checks chat status on first open outside unit pages and the guide works when disabled", async () => {
  const window = new EventTarget(), requests = [];
  const document = {
    getElementById(id) { return id === "review-app" ? {} : null; },
  };
  window.BS = {};
  run({
    window, document, navigator: { onLine: true },
    fetch: async (url, options) => {
      requests.push([url, JSON.parse(options.body)]);
      return { status: 200, json: async () => ({ enabled: false }) };
    },
  }, "chat");
  const unexpected = () => assert.fail("disabled chat should never mount conversation controls");
  const chat = window.BS.chat.mount({ appendChild: unexpected }, { appendChild: unexpected }, unexpected, {}, unexpected);
  assert.deepEqual(requests, []);
  chat.open();
  chat.clear();
  chat.open();
  await new Promise(setImmediate);
  assert.deepEqual(requests, [["api/chat", { status: true }]]);
});

test("a failed status probe can retry on online, and a valid answer is cached", async () => {
  const window = new EventTarget();
  let probes = 0;
  window.BS = {};
  run({
    window, document: { getElementById: () => null }, navigator: { onLine: true },
    fetch: async () => {
      if (++probes === 1) throw new Error("offline");
      return { status: 200, json: async () => ({ enabled: false }) };
    },
  }, "chat");
  const chat = window.BS.chat.mount({ open: true });
  chat.open();
  await new Promise(setImmediate);
  window.dispatchEvent(new Event("online"));
  await new Promise(setImmediate);
  assert.equal(probes, 2);
  chat.open();
  window.dispatchEvent(new Event("online"));
  assert.equal(probes, 2);
});

test("failed questions restore chips before the first reply and show a disabled notice with the draft", async () => {
  const window = new EventTarget(), nodes = {};
  const document = { getElementById: () => null };
  function el(tag, attrs = {}, children = []) {
    const node = {
      children, hidden: !!attrs.hidden, value: "", attrs, textContent: attrs.text,
      contains: () => false, focus() {}, prepend() {},
      appendChild(child) { children.push(child); child.remove = () => children.splice(children.indexOf(child), 1); },
      addEventListener(name, cb) { this[name] = cb; },
    };
    if (attrs.class) nodes[attrs.class] = node;
    if (tag === "form") nodes.form = node;
    return node;
  }
  window.BS = { el };
  let status = 502;
  run({
    window, document, navigator: { onLine: true },
    fetch: async (_url, options) => JSON.parse(options.body).status
      ? { status: 200, json: async () => ({ enabled: true }) }
      : { status, json: async () => ({ error: "disabled" }) },
  }, "chat");
  const chat = window.BS.chat.mount({ open: true, appendChild() {} }, el("div"), () => {}, el("button"), () => {});
  chat.open();
  await new Promise(setImmediate);
  const input = nodes["inp cb-input"];
  input.value = "  Câu hỏi của mình  ";
  const submit = () => nodes.form.submit({ preventDefault() {} });
  submit();
  await new Promise(setImmediate);
  assert.equal(nodes["cb-quick"].hidden, false);
  assert.equal(input.value, "  Câu hỏi của mình  ");
  status = 503;
  submit();
  await new Promise(setImmediate);
  assert.equal(nodes["cb-area"].hidden, false);
  assert.equal(nodes.form.hidden, false);
  assert.equal(input.value, "  Câu hỏi của mình  ");
  assert.match(nodes["cb-msg cb-error"].textContent, /đang tắt/);
  chat.clear();
  chat.open();
  assert.equal(nodes["cb-area"].hidden, true);
});

function activityPage() {
  const nodes = {}, window = new EventTarget(), document = new EventTarget();
  const el = (tag, attrs = {}, children = []) => ({
    attrs, children, textContent: attrs.text, hidden: !!attrs.hidden,
    style: { setProperty() {} }, classList: { toggle() {} },
    setAttribute(key, value) { attrs[key] = value; }, focus() {},
    appendChild(child) { children.push(child); child.parentNode = this; },
    removeChild(child) { children.splice(children.indexOf(child), 1); child.parentNode = null; },
    addEventListener(name, cb) { this[name] = cb; },
    getBoundingClientRect() { return { left: 0, right: 0 }; },
    closest: () => ({}), click: attrs.onclick,
  });
  document.readyState = "complete";
  document.documentElement = el("html");
  document.getElementById = (id) => nodes[id] ||= el("div");
  const BS = window.BS = { el, icon() {}, stopSpeak() {}, onVoices() {}, pref: () => 0 };
  return { BS, window, document, el };
}

test("Cam pauses the game clock until the learner presses Continue", () => {
  const page = activityPage(), { BS, window, document, el } = page;
  let tick, now = 0;
  Object.assign(BS, { unit: () => ({ game: {} }), hasVoice: () => false, isWide: () => false });
  window.BS_GAMES = { l01: { rounds: [{ img: "cup.png", ref: { tip: "t1", i: 0 } }] } };
  run({
    ...page, Date: { now: () => now },
    setInterval(fn) { tick = fn; return 1; }, clearInterval() { tick = null; },
  }, "game");
  const root = el("section");
  BS.render.game({ id: "l01", focus: { tips: [{ id: "t1", examples: [{ en: "A cup." }] }] } }, root);
  const wrap = root.children[0];
  wrap.children[0].children.at(-1).click();
  const round = wrap.children.at(-1);
  const bar = round.children[1].children[0];
  const pause = round.children.find((el) => el.attrs.class === "game-pause");
  now = 3000;
  tick();
  assert.equal(bar.attrs["aria-valuenow"], "7");
  document.dispatchEvent(new Event("bs:cam-open"));
  assert.equal(tick, null);
  assert.equal(pause.hidden, false);
  now += 30_000;
  assert.equal(bar.attrs["aria-valuenow"], "7");
  pause.children[1].click();
  now += 1000;
  tick();
  assert.equal(bar.attrs["aria-valuenow"], "6");
});

test("review ignores shortcuts when Cam is open and the event target is body", () => {
  const page = activityPage(), { BS, document } = page;
  let camOpen = true;
  BS.coach = { isOpen: () => camOpen };
  BS.srs = { due: () => [{ id: "w1" }] };
  BS.availableUnits = () => [{ id: "l01" }];
  BS.loadUnits = (_ids, cb) => cb({ l01: { vocab: [{ id: "w1", en: "Cup", vi: "Cốc" }] } });
  run(page, "review");
  const card = document.getElementById("review-app").children[0].children[2].children[0];
  function press() {
    const key = new Event("keydown", { cancelable: true });
    Object.defineProperties(key, { key: { value: "Enter" }, target: { value: { closest: () => null } } });
    document.dispatchEvent(key);
    return key.defaultPrevented;
  }
  assert.equal(press(), false);
  assert.doesNotMatch(card.className, /is-back/);
  camOpen = false;
  assert.equal(press(), true);
  assert.match(card.className, /is-back/);
});

test("a lesson deep link consumes only tab, and Cam pauses the animation", () => {
  const page = activityPage(), { BS, window, document } = page;
  const state = { keep: true }, last = { tab: "vocab" };
  let paused = 0;
  window.location = new URL("https://site.test/unit.html?u=l01&note=a%20b&tab=anim&edit=1#lesson");
  window.history = { state, replaceState(data, _unused, url) {
    assert.equal(data, state);
    window.location = new URL(url);
  } };
  window.BSAnim = { mount: () => ({ pause() { paused++; } }) };
  Object.assign(BS, {
    loadUnit: (_id, cb) => cb({}), countUnverified: () => 0, unit: () => ({ last }),
    catalogUnit: () => ({ anim: true }), save() {}, loadAnim: (_id, cb) => cb({}),
  });
  run({ ...page, URL, URLSearchParams, setTimeout: () => 0, clearTimeout() {} }, "lesson");
  assert.equal(last.tab, "anim");
  assert.equal(window.location.href, "https://site.test/unit.html?u=l01&note=a%20b&edit=1#lesson");
  assert.equal(paused, 0);
  document.dispatchEvent(new Event("bs:cam-open"));
  assert.equal(paused, 1);
});
