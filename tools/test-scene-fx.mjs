import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const source = read("assets/js/scene-fx.js");
const base = "https://example.test/assets/img/l01/scene/";
const hd = "https://example.test/assets/img-hd/l01/";
const pour = base + "nam-pour-800.webp";
const pourHD = hd + "nam-pour-1600.webp";
const pourSheet = "assets/img/l01/motion/nam-pour-sheet.webp";
const wipe = base + "nam-wipe-800.webp";
const wipeHD = hd + "nam-wipe-1600.webp";
const wipeSheet = "assets/img/l01/motion/nam-wipe-sheet.webp";
const look = base + "mai-look-800.webp";
const paperSheet = "assets/img/l01/motion/mai-look-paper-sheet.webp";
const eyesSheet = "assets/img/l01/motion/mai-look-eyes-sheet.webp";
const type = base + "mai-type-800.webp";
const typeSheet = "assets/img/l01/motion/mai-type-sheet.webp";

const wear = base + "hanh-wear-800.webp";
const wearSheet = "assets/img/l01/motion/hanh-wear-sheet.webp";

const point = base + "hanh-point-800.webp";
const pointSheet = "assets/img/l01/motion/hanh-point-sheet.webp";

const cafe = base + "duo-cafe-800.webp";
const cafeSheet = "assets/img/l01/motion/duo-cafe-sheet.webp";
const shake = "https://example.test/assets/img/l02/scene/duo-shake-800.webp";
const shakeSheet = "assets/img/l02/motion/duo-shake-sheet.webp";
const meeting = "https://example.test/assets/img/l02/scene/duo-meeting-800.webp";
const meetingSheet = "assets/img/l02/motion/duo-meeting-writing-sheet.webp";
const serve = "https://example.test/assets/img/l02/scene/nam-serve-800.webp";
const serveSheet = "assets/img/l02/motion/nam-serve-sheet.webp";
const line = "https://example.test/assets/img/l02/scene/trio-line-800.webp";
const linePhoneSheet = "assets/img/l02/motion/trio-line-phone-sheet.webp";
const lineEyesSheet = "assets/img/l02/motion/trio-line-eyes-sheet.webp";

const flowers = "https://example.test/assets/img/l02/scene/duo-flowers-800.webp";
const flowersSheet = "assets/img/l02/motion/duo-flowers-hand-sheet.webp";

const walk = "https://example.test/assets/img/l02/scene/duo-walk-800.webp";
const baristaEyes = "assets/img/l02/motion/duo-walk-barista-eyes-sheet.webp";
const girlEyes = "assets/img/l02/motion/duo-walk-girl-eyes-sheet.webp";
const lamp = "https://example.test/assets/img/l03/scene/obj-lamp-800.webp";
const lampSheet = "assets/img/l03/motion/obj-lamp-sheet.webp";

const mountains = "https://example.test/assets/img/l04/scene/scn-mountains-800.webp";
const lakeSheet = "assets/img/l04/motion/scn-mountains-water-sheet.webp";
const cloudSheet = "assets/img/l04/motion/scn-mountains-clouds-sheet.webp";

const harbor = "https://example.test/assets/img/l04/scene/scn-harbor-800.webp";
const harborSheet = "assets/img/l04/motion/scn-harbor-water-sheet.webp";
const collage = base + "obj-outro-800.webp";
const road = "https://example.test/assets/img/l04/scene/scn-road-800.webp";
const roadBushSheet = "assets/img/l04/motion/scn-road-bush-sheet.webp";
const roadGrassSheet = "assets/img/l04/motion/scn-road-grass-sheet.webp";

class Target {
  listeners = new Map();
  addEventListener(type, fn) { this.listeners.set(type, [...this.listeners.get(type) || [], fn]); }
  removeEventListener(type, fn) { this.listeners.set(type, this.listeners.get(type).filter(cb => cb !== fn)); }
  emit(type, target = this) { for (const fn of this.listeners.get(type) || []) fn({ target }); }
}

function setup(initial = pour, withEffects = true, configuredScene = "nam-pour") {
  const doc = new Target();
  const media = new Target();
  const img = Object.assign(new Target(), {
    src: initial, currentSrc: initial, complete: true, naturalWidth: 800,
    style: { transform: "none" }
  });
  const panel = { hidden: false };
  const toggle = { hidden: false, textContent: "Tạm dừng" };
  const label = { style: {} };
  const ring = { style: { left: "61%", top: "86%", width: "14%" }, querySelector: () => label };
  const stage = img.parentElement = {
    hidden: false, children: [img, ring],
    querySelector: () => ring,
    insertBefore(svg, before) { this.children.splice(this.children.indexOf(before), 0, svg); }
  };
  doc.createElementNS = (ns, tag) => {
    assert.equal(ns, "http://www.w3.org/2000/svg");
    assert.equal(tag, "svg");
    const sheets = new Map();
    return {
      style: {},
      attrs: new Map(),
      setAttribute(key, value) { this.attrs.set(key, value); },
      toggleAttribute(key, enabled) {
        if (enabled) this.attrs.set(key, "");
        else this.attrs.delete(key);
      },
      querySelector(selector) {
        assert.ok(this.innerHTML.includes(`<image id="${selector.slice(1)}"`));
        if (!sheets.has(selector)) {
          sheets.set(selector, Object.assign(new Target(), {
            attrs: new Map(),
            setAttribute(key, value) { this.attrs.set(key, value); }
          }));
        }
        return sheets.get(selector);
      },
      get sheets() { return [...sheets.values()]; },
      get sheet() { return this.sheets[0]; },
      remove() { stage.children = stage.children.filter(child => child !== this); }
    };
  };
  const mutations = [];
  let intersection, resize;
  const window = {
    matchMedia: () => media,
    getComputedStyle: () => ({ boxSizing: "border-box", borderLeftWidth: "3px" }),
    BS: { coach: { isOpen: () => !!doc.camOpen } }
  };
  runInNewContext(source, {
    window,
    MutationObserver: class {
      targets = new Map();
      constructor(fn) { this.fn = fn; mutations.push(this); }
      observe(target, opts) { this.targets.set(target, opts); }
      disconnect() { this.targets.clear(); }
    },
    ResizeObserver: class {
      targets = new Set();
      constructor(fn) { this.fn = fn; resize = this; }
      observe(target) { this.targets.add(target); }
      disconnect() { this.targets.clear(); }
    },
    IntersectionObserver: class {
      constructor(fn) { this.fn = fn; intersection = this; }
      observe(target) { this.target = target; }
      disconnect() { this.target = null; }
    }
  });
  const host = {
    ownerDocument: doc,
    querySelector(sel) { return sel === ".bss-img" ? img : toggle; },
    closest: () => panel
  };
  let destroyed = 0;
  const api = { destroy() { return ++destroyed; } };
  window.BSSceneFX.attach(host, api, {
    scenes: [{ img: withEffects ? configuredScene : "unconfigured" }],
    outro: { img: "obj-outro" }
  });

  return {
    api, doc, img, media, mutations, intersection, label, panel, resize, ring, stage, toggle,
    size(width, height, labelWidth = 88, labelHeight = 24) {
      resize.fn([
        { target: stage, contentRect: { width, height } },
        { target: label, borderBoxSize: [{ inlineSize: labelWidth, blockSize: labelHeight }] }
      ]);
    },
    svg: () => stage.children.find(child => child.attrs?.get("class") === "scene-fx"),
    mutate(target, attr) {
      for (const observer of mutations) {
        const opts = observer.targets.get(target);
        if (opts && (attr ? opts.attributeFilter?.includes(attr) : opts.childList)) observer.fn();
      }
    },
    visible(isIntersecting) {
      assert.equal(intersection.target, stage);
      intersection.fn([{ isIntersecting }]);
    }
  };
}

assert.match(read("unit.html"), /scene-fx\.js[\s\S]+lesson\.js/);
const sw = read("sw.js");
assert.match(sw, /"assets\/js\/scene-fx\.js"/);
const release = { window: {} };
runInNewContext(read("data/catalog.js"), release);
runInNewContext(source, release);
const releasedSheets = new Set();
for (const part of release.window.BS_CATALOG.parts) {
  for (const unit of part.units) {
    if (unit.available !== true || unit.anim !== true || unit.animKind !== "scenes") continue;
    runInNewContext(read("data/" + unit.id + "-anim.js"), release);
    const def = release.window.BS_ANIMS[unit.id];
    for (const sc of [...def.scenes, def.outro]) {
      for (const path of release.window.BSSceneFX.spriteFiles(sc.img)) releasedSheets.add(path);
    }
  }
}
for (const path of releasedSheets) assert.ok(sw.includes(`"${path}"`));
for (const path of [pourSheet, wipeSheet, cafeSheet]) {
  assert.ok(existsSync(new URL("../" + path, import.meta.url)));
  assert.equal(sw.includes(`"${path}"`), releasedSheets.has(path));
}
for (const path of [paperSheet, eyesSheet, shakeSheet, serveSheet, typeSheet, wearSheet, pointSheet, linePhoneSheet, lineEyesSheet, lampSheet, lakeSheet, cloudSheet, roadBushSheet, roadGrassSheet, baristaEyes, girlEyes, harborSheet]) {
  assert.ok(existsSync(new URL("../" + path, import.meta.url)));
  assert.ok(!read("sw.js").includes(`"${path}"`));
}
assert.match(read("assets/js/lesson.js"), /BSSceneFX\?\.attach\(host, api, def\)/);

const scene = setup();
const { img, stage, panel, doc, toggle, media } = scene;
const running = () => scene.svg()?.attrs.has("data-running");
const svg = scene.svg();
assert.equal(svg.attrs.get("viewBox"), "0 0 1600 900");
assert.equal(svg.attrs.get("aria-hidden"), "true");
assert.match(svg.innerHTML, /pointer-events:none/);
assert.match(svg.innerHTML, /clip-path="url\(#scene-fx-\d+-coffee\)"/);
assert.deepEqual(stage.children, [img, svg, scene.ring]);
assert.equal(running(), false, "wait for the stage to enter the viewport");
scene.visible(true);
assert.equal(running(), true);
img.style.transform = "translate(-4%,-2%) scale(1.07)";
scene.mutate(img, "style");
assert.equal(svg.style.transform, img.style.transform);

toggle.textContent = "Phát";
scene.mutate(toggle);
assert.equal(running(), false);
toggle.textContent = "Tạm dừng";
scene.mutate(toggle);
assert.equal(running(), true);
panel.hidden = true;
scene.mutate(panel, "hidden");
assert.equal(running(), false);
panel.hidden = false;
scene.mutate(panel, "hidden");
doc.hidden = true;
doc.emit("visibilitychange");
assert.equal(running(), false);
doc.hidden = false;
doc.emit("visibilitychange");
assert.equal(running(), true);
scene.visible(false);
assert.equal(running(), false);
scene.visible(true);
doc.camOpen = true;
doc.emit("bs:cam-open");
assert.equal(running(), false);
toggle.textContent = "Phát";
scene.mutate(toggle);
doc.camOpen = false;
doc.emit("close", { id: "cam-panel" });
assert.equal(running(), false, "closing Cam respects the player's paused state");

media.matches = true;
media.emit("change");
assert.equal(scene.svg(), undefined);
media.matches = false;
media.emit("change");
assert.equal(running(), false);
toggle.textContent = "Tạm dừng";
scene.mutate(toggle);
assert.equal(running(), true);

img.src = collage;
scene.mutate(img, "src");
assert.equal(scene.svg(), undefined, "remove the old overlay as soon as another scene is requested");
img.currentSrc = collage;
img.emit("load");
assert.equal(scene.svg(), undefined, "an outro collage has no overlay");
img.src = pour;
scene.mutate(img, "src");
assert.equal(scene.svg(), undefined, "wait for the current source to match");
img.currentSrc = pourHD;
img.complete = false;
scene.mutate(img, "srcset");
assert.equal(scene.svg(), undefined, "wait for HD to load");
img.complete = true;
img.naturalWidth = 1600;
img.emit("load");
assert.equal(running(), true);
img.emit("error");
assert.equal(scene.svg(), undefined);
img.currentSrc = pour;
img.naturalWidth = 800;
img.emit("load");
assert.equal(running(), true, "a successful 800px fallback restores effects");
stage.hidden = true;
scene.mutate(stage, "hidden");
assert.equal(scene.svg(), undefined);
stage.hidden = false;
scene.mutate(stage, "hidden");
assert.equal(running(), true);

assert.equal(scene.api.destroy(), 1);
assert.equal(scene.svg(), undefined);
assert.equal(scene.intersection.target, null);
assert.ok(scene.mutations.every(observer => !observer.targets.size));
assert.equal(scene.resize.targets.size, 0);
assert.ok([img, doc, media].every(target => [...target.listeners.values()].every(list => !list.length)));

const broken = setup(wipe);
broken.img.src = pour;
broken.img.currentSrc = pour;
broken.img.naturalWidth = 0;
broken.img.emit("error");
assert.equal(broken.svg(), undefined);
const other = setup(wipe, false);
assert.equal(other.svg(), undefined);
assert.deepEqual(other.mutations.map(observer => [...observer.targets.keys()]), [[other.ring]]);
assert.equal(other.intersection, undefined);

const reading = setup(wipe);
assert.match(reading.svg().innerHTML, /class="shine"/);
assert.match(reading.svg().innerHTML, /class="glow"/);
assert.equal(reading.svg().innerHTML.match(/class="shine"/g).length, 1);
reading.size(360, 202.5);
const offset = value => Number(value.match(/\+ (.+)px/)[1]);
assert.ok(offset(reading.label.style.top) < 0, "the low focus label goes above the ring");
reading.ring.style.top = "36%";
reading.mutate(reading.ring, "style");
assert.ok(offset(reading.label.style.top) > 0, "the label returns below a higher ring");
reading.ring.style.left = "98%";
reading.mutate(reading.ring, "style");
assert.ok(offset(reading.label.style.left) < -40, "the label stays within the right edge");
reading.media.matches = true;
reading.media.emit("change");
reading.size(720, 405);
assert.equal(reading.svg(), undefined);
assert.ok(offset(reading.label.style.left) < -35, "resizing with reduced motion still places the label");
other.size(360, 202.5);
assert.ok(offset(other.label.style.top) < 0, "an entirely unconfigured unit still has a visible label");
other.api.destroy();
assert.equal(other.resize.targets.size, 0);
assert.ok(other.mutations.every(observer => !observer.targets.size));

const motion = setup(wipeHD);
const motionOverlay = motion.svg();
const { sheet, innerHTML: markup } = motionOverlay;
assert.match(markup, /<svg class="sprite" x="736" y="580" width="608" height="304" overflow="hidden">/);
assert.match(markup, /<image[^>]*width="608" height="2736"/);
assert.match(markup, /visibility:hidden/);
assert.match(markup, /\[data-ready\] \{ visibility:visible;\s+animation:[\w-]+ 1\.5s step-end -0\.375s infinite/);
const stops = [...markup.matchAll(/([\d.]+)% \{ transform:translateY\((-?\d+)px\); \}/g)]
  .map(([, percent, y]) => ({ percent: +percent, y: +y }))
  .sort((a, b) => a.percent - b.percent);
const frames = stops.map(({ y }) => Math.abs(y) / 304);
assert.deepEqual(frames, [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0]);
assert.ok(stops[9].percent - stops[8].percent > stops[5].percent - stops[4].percent);
assert.ok(stops[4].percent < 25 && stops[5].percent > 25, "the delay starts in frame 4");
assert.equal(sheet.attrs.get("href"), wipeSheet);
assert.equal(sheet.attrs.has("data-ready"), false);
motion.visible(true);
sheet.emit("load");
assert.equal(sheet.attrs.has("data-ready"), true);
motion.toggle.textContent = "Phát";
motion.mutate(motion.toggle);
assert.equal(motionOverlay.attrs.has("data-running"), false);
assert.equal(sheet.attrs.has("data-ready"), true, "pausing leaves the loaded sprite in place");
motion.api.destroy();
assert.equal(sheet.listeners.get("load").length, 0);

const missing = setup(wipe);
const missingOverlay = missing.svg();
missingOverlay.sheet.emit("error");
missing.visible(true);
assert.equal(missing.svg(), missingOverlay, "a missing sprite preserves the other effects");
assert.equal(missingOverlay.sheet.attrs.has("data-ready"), false);
assert.equal(missingOverlay.attrs.has("data-running"), true);
missing.img.src = collage;
missing.mutate(missing.img, "src");
missingOverlay.sheet.emit("load");
assert.equal(missingOverlay.sheet.attrs.has("data-ready"), false, "a stale load cannot start a removed sprite");
missing.api.destroy();

const readingMotion = setup(look, true, "mai-look");
const readingOverlay = readingMotion.svg();
const { sheets: [paper, eyes], innerHTML: readingMarkup } = readingOverlay;
assert.deepEqual(readingOverlay.sheets.map(node => node.attrs.get("href")), [paperSheet, eyesSheet]);
assert.doesNotMatch(readingMarkup, /class="shine"/);
assert.equal(readingMarkup.match(/class="glow"/g).length, 1);
assert.match(readingMarkup, /<svg class="sprite" x="264" y="424" width="496" height="366" overflow="hidden">\s*<image[^>]*width="496" height="2562"/);
assert.match(readingMarkup, /<svg class="sprite" x="336" y="246" width="152" height="60" overflow="hidden">\s*<image[^>]*width="152" height="180"/);

const timelinesIn = markup => [...markup.matchAll(
  /animation:([\w-]+) ([\d.]+)s step-end 0s infinite;\s*}\s*@keyframes \1 \{ ([\s\S]*?) \}\s*<\/style>/g
)];
const timelines = timelinesIn(readingMarkup);
assert.equal(timelines.length, 2);
assert.notEqual(timelines[0][1], timelines[1][1], "each sheet has its own animation");
function stepsOf([, , seconds, keyframes], height) {
  return [...keyframes.matchAll(/([\d.]+)% \{ transform:translateY\((-?\d+)px\); \}/g)]
    .map(([, percent, y]) => [Math.round(percent * seconds * 10), Math.abs(y) / height]);
}

const pouring = setup(pourHD);
const pourOverlay = pouring.svg();
const { sheet: kettle, innerHTML: pourMarkup } = pourOverlay;
assert.equal(kettle.attrs.get("href"), pourSheet);
assert.match(pourMarkup, /<svg class="sprite" x="810" y="421" width="340" height="334" overflow="hidden">\s*<image[^>]*width="340" height="3006"/);
assert.doesNotMatch(pourMarkup, /class="(?:water|steam|glint|shine)"/);
const pourTimelines = timelinesIn(pourMarkup);
assert.equal(pourTimelines.length, 1);
const pourSteps = stepsOf(pourTimelines[0], 334);
assert.deepEqual(pourSteps.map(([, frame]) => frame), [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0
]);
assert.deepEqual([0, 1, 8, 9, 16, 17].map(index => pourSteps[index][0]), [
  0, 400, 1310, 1960, 2870, 4000
]);
pouring.visible(true);
assert.equal(kettle.attrs.has("data-ready"), false, "the kettle sprite is hidden until it loads");
kettle.emit("error");
assert.equal(kettle.attrs.has("data-ready"), false, "the still stays visible on sprite failure");
assert.equal(pouring.svg(), pourOverlay, "the cup and lamp effects survive a sprite failure");
kettle.emit("load");
assert.equal(kettle.attrs.has("data-ready"), true);
assert.equal(pourOverlay.attrs.has("data-running"), true);
pouring.toggle.textContent = "Phát";
pouring.mutate(pouring.toggle);
assert.equal(pourOverlay.attrs.has("data-running"), false);
assert.equal(kettle.attrs.has("data-ready"), true);
pouring.media.matches = true;
pouring.media.emit("change");
assert.equal(pouring.svg(), undefined);
assert.equal(kettle.listeners.get("load").length, 0);
pouring.api.destroy();

const paperSteps = stepsOf(timelines[0], 366);
assert.deepEqual(paperSteps.map(([, frame]) => frame), [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0]);
assert.deepEqual([0, 1, 6, 7, 12].map(index => paperSteps[index][0]), [0, 1000, 2100, 3400, 4500]);
const eyeSteps = stepsOf(timelines[1], 60);
assert.deepEqual(eyeSteps.map(([, frame]) => frame), [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0]);
assert.deepEqual([0, 1, 5, 9, 13, 16].map(index => eyeSteps[index][0]), [0, 3150, 7860, 8260, 11160, 11390]);
for (const index of [1, 5, 9, 13]) {
  assert.deepEqual(eyeSteps.slice(index, index + 4).map(([ms]) => ms - eyeSteps[index][0]), [0, 60, 170, 230]);
}

assert.equal(paper.attrs.has("data-ready"), false);
assert.equal(eyes.attrs.has("data-ready"), false);
readingMotion.visible(true);
paper.emit("error");
eyes.emit("load");
assert.equal(paper.attrs.has("data-ready"), false);
assert.equal(eyes.attrs.has("data-ready"), true);
assert.equal(readingMotion.svg(), readingOverlay);
assert.equal(readingOverlay.attrs.has("data-running"), true);
readingMotion.api.destroy();
assert.equal(readingMotion.svg(), undefined);
for (const node of [paper, eyes]) assert.equal(node.listeners.get("load").length, 0);
paper.emit("load");
assert.equal(paper.attrs.has("data-ready"), false, "a stale load cannot reveal either removed sheet");
readingMotion.intersection.fn([{ isIntersecting: true }]);
assert.equal(readingMotion.svg(), undefined, "a queued intersection cannot recreate a destroyed overlay");

const typing = setup(type, true, "mai-type");
const typingOverlay = typing.svg();
const { sheet: keyboard, innerHTML: typingMarkup } = typingOverlay;
assert.equal(typingOverlay.sheets.length, 1);
assert.equal(keyboard.attrs.get("href"), typeSheet);
assert.match(typingMarkup, /<svg class="sprite" x="349" y="654" width="519" height="195" overflow="hidden">\s*<image[^>]*width="519" height="1755"/);
assert.doesNotMatch(typingMarkup, /class="(?:key-taps|shine|glow|vapor)"/);
assert.equal(typingMarkup.match(/class="glint"/g).length, 1);
const typeTimelines = timelinesIn(typingMarkup);
assert.equal(typeTimelines.length, 1);
const typeSteps = stepsOf(typeTimelines[0], 195);
assert.deepEqual(typeSteps.map(([, frame]) => frame), [
  0, 1, 2, 3, 2, 1, 7, 5, 6, 5, 4, 0, 1, 2, 8, 7, 5, 6, 5, 4, 0, 0
]);
assert.deepEqual(typeSteps.slice(0, 2), [[0, 0], [520, 1]]);
const typeDuration = typeSteps.at(-1)[0];
assert.ok(typeDuration >= 3000 && typeDuration <= 5000);
assert.equal(typeDuration - typeSteps.at(-2)[0], 1085);

typing.visible(true);
assert.equal(keyboard.attrs.has("data-ready"), false);
keyboard.emit("error");
assert.equal(keyboard.attrs.has("data-ready"), false, "a failed typing sheet leaves the still visible");
assert.equal(typing.svg(), typingOverlay, "the stationary screen glint survives a sprite failure");
keyboard.emit("load");
assert.equal(keyboard.attrs.has("data-ready"), true);
assert.equal(typingOverlay.attrs.has("data-running"), true);
typing.toggle.textContent = "Phát";
typing.mutate(typing.toggle);
assert.equal(typingOverlay.attrs.has("data-running"), false);
assert.equal(keyboard.attrs.has("data-ready"), true);
typing.media.matches = true;
typing.media.emit("change");
assert.equal(typing.svg(), undefined);
assert.equal(keyboard.listeners.get("load").length, 0);
typing.api.destroy();

const blink = setup(wear, true, "hanh-wear");
const blinkOverlay = blink.svg();
const { sheet: lids, innerHTML: blinkMarkup } = blinkOverlay;
assert.equal(lids.attrs.get("href"), wearSheet);
assert.match(blinkMarkup, /<svg class="sprite" x="914" y="229" width="132" height="43" overflow="hidden">\s*<image[^>]*width="132" height="301"/);
assert.doesNotMatch(blinkMarkup, /class="(?:glint|shine)"/);
assert.equal(blinkMarkup.match(/class="glow"/g).length, 1);
const blinkTimelines = timelinesIn(blinkMarkup);
assert.equal(blinkTimelines.length, 1);
const blinkSteps = stepsOf(blinkTimelines[0], 43);
assert.deepEqual(blinkSteps.map(([, frame]) => frame), [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 0, 0]);
assert.deepEqual([0, 1, 6, 7, 12, 13].map(index => blinkSteps[index][0]), [
  0, 3310, 3500, 3595, 3840, 4200
]);

blink.visible(true);
assert.equal(lids.attrs.has("data-ready"), false);
lids.emit("error");
assert.equal(lids.attrs.has("data-ready"), false, "a missing blink sheet leaves the still visible");
assert.equal(blink.svg(), blinkOverlay, "the background glow survives a sprite failure");
lids.emit("load");
assert.equal(lids.attrs.has("data-ready"), true);
assert.equal(blinkOverlay.attrs.has("data-running"), true);
blink.toggle.textContent = "Phát";
blink.mutate(blink.toggle);
assert.equal(blinkOverlay.attrs.has("data-running"), false);
assert.equal(lids.attrs.has("data-ready"), true);
blink.media.matches = true;
blink.media.emit("change");
assert.equal(blink.svg(), undefined);
assert.equal(lids.listeners.get("load").length, 0);
blink.api.destroy();

const handshake = setup(shake, true, "duo-shake");
const handshakeOverlay = handshake.svg();
const { sheet: hands, innerHTML: handshakeMarkup } = handshakeOverlay;
assert.equal(hands.attrs.get("href"), shakeSheet);
assert.match(handshakeMarkup, /<svg class="sprite" x="492" y="549" width="510" height="209" overflow="hidden">\s*<image[^>]*width="510" height="1881"/);
assert.doesNotMatch(handshakeMarkup, /class="shine"/);
assert.equal(handshakeMarkup.match(/class="glow"/g).length, 2);
const shakeTimelines = timelinesIn(handshakeMarkup);
assert.equal(shakeTimelines.length, 1);
const shakeSteps = stepsOf(shakeTimelines[0], 209);
assert.deepEqual(shakeSteps[0], [0, 4]);
const turns = shakeSteps.slice(1, -1).filter(([, frame], index) => {
  const before = shakeSteps[index][1];
  const after = shakeSteps[index + 2][1];
  return (frame - before) * (after - frame) < 0;
});
assert.deepEqual(turns.map(([, frame]) => frame), [0, 8, 1, 7], "the second pump has a smaller range");
assert.equal(shakeSteps.at(-2)[1], 4);
assert.equal(shakeSteps.at(-1)[1], 4);
assert.equal(shakeSteps.at(-1)[0] - shakeSteps.at(-2)[0], 1250);

handshake.visible(true);
assert.equal(handshakeOverlay.attrs.has("data-running"), true);
hands.emit("error");
assert.equal(hands.attrs.has("data-ready"), false, "a missing handshake sheet leaves the still visible");
assert.equal(handshake.svg(), handshakeOverlay, "ambient effects survive a sprite failure");
hands.emit("load");
assert.equal(hands.attrs.has("data-ready"), true);
handshake.toggle.textContent = "Phát";
handshake.mutate(handshake.toggle);
assert.equal(handshakeOverlay.attrs.has("data-running"), false);
assert.equal(hands.attrs.has("data-ready"), true);
handshake.media.matches = true;
handshake.media.emit("change");
assert.equal(handshake.svg(), undefined);
assert.equal(hands.listeners.get("load").length, 0);
handshake.api.destroy();

const writing = setup(meeting, true, "duo-meeting");
const writingOverlay = writing.svg();
const { sheet: pen, innerHTML: writingMarkup } = writingOverlay;
assert.equal(writingOverlay.sheets.length, 1);
assert.equal(pen.attrs.get("href"), meetingSheet);
assert.match(writingMarkup, /<svg class="sprite" x="501" y="436" width="289" height="196" overflow="hidden">\s*<image[^>]*width="289" height="1764"/);
assert.match(writingMarkup, /visibility:hidden/);
assert.doesNotMatch(writingMarkup, /class="(?:shine|glint|vapor)"/);
assert.equal(writingMarkup.match(/class="glow"/g).length, 1);
const writingTimelines = timelinesIn(writingMarkup);
assert.equal(writingTimelines.length, 1);
const writingSteps = stepsOf(writingTimelines[0], 196);
assert.deepEqual(writingSteps.map(([, frame]) => frame), [
  0, 1, 2, 3, 2, 3, 4, 5, 4, 5, 6, 7, 5, 7, 6, 7, 8, 1, 0, 0
]);
assert.deepEqual([0, 1, 4, 8, 14, 18, 19].map(index => writingSteps[index][0]), [
  0, 570, 910, 1365, 2190, 2740, 3980
]);

writing.visible(true);
assert.equal(writingOverlay.attrs.has("data-running"), true);
assert.equal(pen.attrs.has("data-ready"), false);
pen.emit("error");
assert.equal(pen.attrs.has("data-ready"), false, "a failed writing sheet leaves the still visible");
assert.equal(writing.svg(), writingOverlay, "the lamp glow survives a sprite failure");
pen.emit("load");
assert.equal(pen.attrs.has("data-ready"), true);
writing.toggle.textContent = "Phát";
writing.mutate(writing.toggle);
assert.equal(writingOverlay.attrs.has("data-running"), false);
assert.equal(pen.attrs.has("data-ready"), true);
writing.media.matches = true;
writing.media.emit("change");
assert.equal(writing.svg(), undefined);
assert.equal(pen.listeners.get("load").length, 0);
writing.api.destroy();

const queue = setup(line, true, "trio-line");
const lineOverlay = queue.svg();
const { sheets: [phone, lineEyes], innerHTML: lineMarkup } = lineOverlay;
assert.deepEqual(lineOverlay.sheets.map(node => node.attrs.get("href")), [linePhoneSheet, lineEyesSheet]);
assert.match(lineMarkup, /<svg class="sprite" x="165" y="332" width="309" height="236" overflow="hidden">\s*<image[^>]*width="309" height="2124"/);
assert.match(lineMarkup, /<svg class="sprite" x="639" y="264" width="67" height="38" overflow="hidden">\s*<image[^>]*width="67" height="114"/);
assert.doesNotMatch(lineMarkup, /class="(?:glint|shine|vapor)"/);
assert.equal(lineMarkup.match(/class="glow"/g).length, 2);
const lineTimelines = timelinesIn(lineMarkup);
assert.equal(lineTimelines.length, 2);
assert.notEqual(lineTimelines[0][1], lineTimelines[1][1]);
const phoneSteps = stepsOf(lineTimelines[0], 236);
assert.deepEqual(phoneSteps.map(([, frame]) => frame), [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0
]);
assert.deepEqual([0, 1, 8, 9, 16, 17].map(index => phoneSteps[index][0]), [
  0, 550, 1185, 1685, 2320, 4200
]);
assert.deepEqual(stepsOf(lineTimelines[1], 38), [
  [0, 0], [2930, 1], [3015, 2], [3140, 1], [3240, 0], [4200, 0]
]);

queue.visible(true);
assert.equal(lineOverlay.attrs.has("data-running"), true);
assert.equal(phone.attrs.has("data-ready"), false);
assert.equal(lineEyes.attrs.has("data-ready"), false);
phone.emit("error");
lineEyes.emit("load");
assert.equal(phone.attrs.has("data-ready"), false, "a missing phone sheet leaves the still visible");
assert.equal(lineEyes.attrs.has("data-ready"), true, "the blink sheet loads independently");
assert.equal(queue.svg(), lineOverlay);
phone.emit("load");
assert.equal(phone.attrs.has("data-ready"), true);
queue.toggle.textContent = "Phát";
queue.mutate(queue.toggle);
assert.equal(lineOverlay.attrs.has("data-running"), false);
assert.equal(phone.attrs.has("data-ready"), true);
queue.media.matches = true;
queue.media.emit("change");
assert.equal(queue.svg(), undefined);
for (const node of [phone, lineEyes]) assert.equal(node.listeners.get("load").length, 0);
queue.api.destroy();

const handoff = setup(serve, true, "nam-serve");
const handoffOverlay = handoff.svg();
const { sheet: cup, innerHTML: handoffMarkup } = handoffOverlay;
assert.equal(cup.attrs.get("href"), serveSheet);
assert.match(handoffMarkup, /<svg class="sprite" x="438" y="453" width="640" height="335" overflow="hidden">\s*<image[^>]*width="640" height="3015"/);
assert.doesNotMatch(handoffMarkup, /class="(?:glint|shine)"/);
assert.equal(handoffMarkup.match(/class="glow"/g).length, 1);
const serveTimelines = timelinesIn(handoffMarkup);
assert.equal(serveTimelines.length, 1);
const serveSteps = stepsOf(serveTimelines[0], 335);
assert.deepEqual(serveSteps.map(([, frame]) => frame), [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0
]);
assert.deepEqual([0, 1, 8, 9, 16, 17].map(index => serveSteps[index][0]), [
  0, 300, 1245, 1905, 2850, 4000
]);

handoff.visible(true);
assert.equal(cup.attrs.has("data-ready"), false);
cup.emit("error");
assert.equal(cup.attrs.has("data-ready"), false, "a failed handoff sprite leaves the still visible");
assert.equal(handoff.svg(), handoffOverlay);
cup.emit("load");
assert.equal(cup.attrs.has("data-ready"), true);
assert.equal(handoffOverlay.attrs.has("data-running"), true);
handoff.toggle.textContent = "Phát";
handoff.mutate(handoff.toggle);
assert.equal(handoffOverlay.attrs.has("data-running"), false);
assert.equal(cup.attrs.has("data-ready"), true);
handoff.media.matches = true;
handoff.media.emit("change");
assert.equal(handoff.svg(), undefined);
assert.equal(cup.listeners.get("load").length, 0);
handoff.api.destroy();

const flowerShop = setup(flowers, true, "duo-flowers");
const flowersOverlay = flowerShop.svg();
const { sheet: flowerHand, innerHTML: flowersMarkup } = flowersOverlay;
assert.equal(flowerHand.attrs.get("href"), flowersSheet);
assert.match(flowersMarkup, /<svg class="sprite" x="383" y="489" width="379" height="310" overflow="hidden">\s*<image[^>]*width="379" height="2790"/);
assert.match(flowersMarkup, /visibility:hidden/);
assert.doesNotMatch(flowersMarkup, /class="(?:glint|shine|vapor)"/);
assert.equal(flowersMarkup.match(/class="glow"/g).length, 1);
const flowersTimelines = timelinesIn(flowersMarkup);
assert.equal(flowersTimelines.length, 1);
const flowersSteps = stepsOf(flowersTimelines[0], 310);
assert.deepEqual(flowersSteps.map(([, frame]) => frame), [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0
]);
assert.deepEqual([0, 1, 8, 9, 16, 17].map(index => flowersSteps[index][0]), [
  0, 700, 1645, 2165, 3110, 4000
]);

flowerShop.visible(true);
assert.equal(flowerHand.attrs.has("data-ready"), false);
flowerHand.emit("error");
assert.equal(flowerHand.attrs.has("data-ready"), false, "the still remains visible if the flower sprite fails");
assert.equal(flowerShop.svg(), flowersOverlay);
flowerHand.emit("load");
assert.equal(flowerHand.attrs.has("data-ready"), true);
assert.equal(flowersOverlay.attrs.has("data-running"), true);
flowerShop.toggle.textContent = "Phát";
flowerShop.mutate(flowerShop.toggle);
assert.equal(flowersOverlay.attrs.has("data-running"), false);
assert.equal(flowerHand.attrs.has("data-ready"), true);
flowerShop.media.matches = true;
flowerShop.media.emit("change");
assert.equal(flowerShop.svg(), undefined);
assert.equal(flowerHand.listeners.get("load").length, 0);
flowerShop.api.destroy();

const walking = setup(walk, true, "duo-walk");
const walkOverlay = walking.svg();
const { sheets: [baristaLids, girlLids], innerHTML: walkMarkup } = walkOverlay;
assert.equal(walkOverlay.sheets.length, 2);
assert.equal(baristaLids.attrs.get("href"), baristaEyes);
assert.equal(girlLids.attrs.get("href"), girlEyes);
assert.match(walkMarkup, /<svg class="sprite" x="650" y="192" width="87" height="50" overflow="hidden">\s*<image[^>]*width="87" height="150"/);
assert.match(walkMarkup, /<svg class="sprite" x="848" y="235" width="93" height="50" overflow="hidden">\s*<image[^>]*width="93" height="150"/);
assert.equal(walkMarkup.match(/class="glow"/g).length, 1);
assert.doesNotMatch(walkMarkup, /class="(?:glint|shine|vapor)"/);
const walkTimelines = timelinesIn(walkMarkup);
assert.equal(walkTimelines.length, 2);
assert.equal([...walkMarkup.matchAll(/:where\(#scene-fx-\d+-[01]-sheet\) \{ animation:/g)].length, 2,
  "both animation clocks start independently of their sheets' load events");
assert.deepEqual(walkTimelines.map(timeline => stepsOf(timeline, 50)), [
  [[0, 0], [1300, 1], [1355, 2], [1450, 1], [1515, 0], [4200, 0]],
  [[0, 0], [2750, 1], [2805, 2], [2900, 1], [2965, 0], [4200, 0]]
], "both blinks start and finish at rest and their active intervals never overlap");

walking.visible(true);
assert.equal(walkOverlay.attrs.has("data-running"), true);
assert.equal(baristaLids.attrs.has("data-ready"), false);
assert.equal(girlLids.attrs.has("data-ready"), false);
baristaLids.emit("load");
girlLids.emit("error");
assert.equal(baristaLids.attrs.has("data-ready"), true);
assert.equal(girlLids.attrs.has("data-ready"), false, "a failed sheet leaves that face still");
assert.equal(walking.svg(), walkOverlay);
girlLids.emit("load");
assert.equal(girlLids.attrs.has("data-ready"), true);
walking.toggle.textContent = "Phát";
walking.mutate(walking.toggle);
assert.equal(walkOverlay.attrs.has("data-running"), false);
assert.equal(baristaLids.attrs.has("data-ready"), true);
assert.equal(girlLids.attrs.has("data-ready"), true);
walking.media.matches = true;
walking.media.emit("change");
assert.equal(walking.svg(), undefined);
for (const lids of [baristaLids, girlLids]) {
  assert.equal(lids.listeners.get("load").length, 0);
  assert.equal(lids.listeners.get("error")?.length ?? 0, 0);
}
walking.api.destroy();

const pointing = setup(point, true, "hanh-point");
const pointOverlay = pointing.svg();
const { sheet: arm, innerHTML: pointMarkup } = pointOverlay;
assert.equal(arm.attrs.get("href"), pointSheet);
assert.match(pointMarkup, /<svg class="sprite" x="688" y="430" width="482" height="360" overflow="hidden">\s*<image[^>]*width="482" height="3240"/);
assert.match(pointMarkup, /visibility:hidden/);
assert.equal(pointMarkup.match(/class="glint"/g).length, 2);
assert.doesNotMatch(pointMarkup, /class="(?:glow|shine|vapor|key-taps)"/);
const pointTimelines = timelinesIn(pointMarkup);
assert.equal(pointTimelines.length, 1);
const pointSteps = stepsOf(pointTimelines[0], 360);
assert.deepEqual(pointSteps.map(([, frame]) => frame), [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0
]);
assert.deepEqual([0, 1, 8, 9, 16, 17].map(index => pointSteps[index][0]), [
  0, 740, 1650, 2140, 3050, 4000
]);

pointing.visible(true);
assert.equal(arm.attrs.has("data-ready"), false);
arm.emit("error");
assert.equal(arm.attrs.has("data-ready"), false, "a missing pointing sheet leaves the still visible");
assert.equal(pointing.svg(), pointOverlay, "flower glints survive a sprite failure");
arm.emit("load");
assert.equal(arm.attrs.has("data-ready"), true);
assert.equal(pointOverlay.attrs.has("data-running"), true);
pointing.toggle.textContent = "Phát";
pointing.mutate(pointing.toggle);
assert.equal(pointOverlay.attrs.has("data-running"), false);
assert.equal(arm.attrs.has("data-ready"), true);
pointing.media.matches = true;
pointing.media.emit("change");
assert.equal(pointing.svg(), undefined);
assert.equal(arm.listeners.get("load").length, 0);
pointing.api.destroy();

const cafeMotion = setup(cafe, true, "duo-cafe");
const cafeOverlay = cafeMotion.svg();
const { sheet: cafeCup, innerHTML: cafeMarkup } = cafeOverlay;
assert.equal(cafeCup.attrs.get("href"), cafeSheet);
assert.match(cafeMarkup, /<svg class="sprite" x="315" y="535" width="535" height="164" overflow="hidden">\s*<image[^>]*width="535" height="1476"/);
assert.doesNotMatch(cafeMarkup, /class="(?:vapor|glint|shine|key-taps)"/);
assert.equal(cafeMarkup.match(/class="glow"/g).length, 1);
const cafeTimelines = timelinesIn(cafeMarkup);
assert.equal(cafeTimelines.length, 1);
const cafeSteps = stepsOf(cafeTimelines[0], 164);
assert.deepEqual(cafeSteps.map(([, frame]) => frame), [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0
]);
assert.deepEqual([0, 1, 8, 9, 16, 17].map(index => cafeSteps[index][0]), [
  0, 400, 1345, 1945, 2890, 4000
]);

cafeMotion.visible(true);
assert.equal(cafeCup.attrs.has("data-ready"), false);
cafeCup.emit("error");
assert.equal(cafeCup.attrs.has("data-ready"), false, "a missing café sprite leaves the still visible");
assert.equal(cafeMotion.svg(), cafeOverlay);
cafeCup.emit("load");
assert.equal(cafeCup.attrs.has("data-ready"), true);
assert.equal(cafeOverlay.attrs.has("data-running"), true);
cafeMotion.toggle.textContent = "Phát";
cafeMotion.mutate(cafeMotion.toggle);
assert.equal(cafeOverlay.attrs.has("data-running"), false);
assert.equal(cafeCup.attrs.has("data-ready"), true);
cafeMotion.media.matches = true;
cafeMotion.media.emit("change");
assert.equal(cafeMotion.svg(), undefined);
assert.equal(cafeCup.listeners.get("load").length, 0);
cafeMotion.api.destroy();

const lampMotion = setup(lamp, true, "obj-lamp");
const lampOverlay = lampMotion.svg();
const { sheet: pendant, innerHTML: lampMarkup } = lampOverlay;
assert.equal(lampOverlay.sheets.length, 1);
assert.equal(pendant.attrs.get("href"), lampSheet);
assert.match(lampMarkup, /<svg class="sprite" x="675" y="0" width="250" height="298" overflow="hidden">\s*<image[^>]*width="250" height="2682"/);
assert.match(lampMarkup, /visibility:hidden/);
assert.doesNotMatch(lampMarkup, /class="(?:glow|glint|wave|water-ripple)"/);
const lampTimelines = timelinesIn(lampMarkup);
assert.equal(lampTimelines.length, 1);
const lampSteps = stepsOf(lampTimelines[0], 298);
assert.deepEqual(lampSteps.map(([, frame]) => frame), [
  4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 4
]);
assert.deepEqual([0, 4, 8, 12, 17].map(index => lampSteps[index][0]), [
  0, 848, 2400, 3348, 5000
]);
assert.equal(lampSteps[5][0] - lampSteps[4][0], lampSteps[13][0] - lampSteps[12][0]);
assert.equal(lampSteps[1][0], lampSteps.at(-1)[0] - lampSteps.at(-2)[0],
  "the vertical pose is evenly timed across the loop boundary");

lampMotion.visible(true);
assert.equal(pendant.attrs.has("data-ready"), false);
pendant.emit("error");
assert.equal(pendant.attrs.has("data-ready"), false, "a missing lamp sprite leaves the still visible");
pendant.emit("load");
assert.equal(pendant.attrs.has("data-ready"), true);
assert.equal(lampOverlay.attrs.has("data-running"), true);
lampMotion.toggle.textContent = "Phát";
lampMotion.mutate(lampMotion.toggle);
assert.equal(lampOverlay.attrs.has("data-running"), false);
assert.equal(pendant.attrs.has("data-ready"), true);
lampMotion.media.matches = true;
lampMotion.media.emit("change");
assert.equal(lampMotion.svg(), undefined);
assert.equal(pendant.listeners.get("load").length, 0);
lampMotion.api.destroy();

const boat = setup("https://example.test/assets/img/l04/scene/scn-boat-800.webp", true, "scn-boat");
const boatOverlay = boat.svg();
const { sheet: bob, innerHTML: boatMarkup } = boatOverlay;
assert.equal(boatOverlay.sheets.length, 1);
assert.equal(bob.attrs.get("href"), "assets/img/l04/motion/scn-boat-sheet.webp");
assert.match(boatMarkup, /<svg class="sprite" x="424" y="264" width="768" height="440" overflow="hidden">\s*<image[^>]*width="768" height="3960"/);
assert.match(boatMarkup, /visibility:hidden/);
assert.doesNotMatch(boatMarkup, /class="(?:water-ripple|wave|shine|glint)"/);
assert.equal(boatMarkup.match(/class="glow"/g).length, 1);
const boatTimelines = timelinesIn(boatMarkup);
assert.equal(boatTimelines.length, 1);
assert.deepEqual(stepsOf(boatTimelines[0], 440), [
  [0, 4], [270, 5], [520, 6], [800, 7], [1150, 8], [1800, 7], [2150, 6], [2430, 5],
  [2680, 4], [2940, 3], [3190, 2], [3470, 1], [3820, 0], [4470, 1], [4820, 2], [5100, 3],
  [5350, 4]
]);

boat.visible(true);
assert.equal(boatOverlay.attrs.has("data-running"), true);
assert.equal(bob.attrs.has("data-ready"), false);
bob.emit("error");
assert.equal(bob.attrs.has("data-ready"), false, "a missing boat sprite leaves the still visible");
assert.equal(boat.svg(), boatOverlay);
bob.emit("load");
assert.equal(bob.attrs.has("data-ready"), true);
boat.toggle.textContent = "Phát";
boat.mutate(boat.toggle);
assert.equal(boatOverlay.attrs.has("data-running"), false);
assert.equal(bob.attrs.has("data-ready"), true);
boat.media.matches = true;
boat.media.emit("change");
assert.equal(boat.svg(), undefined);
assert.equal(bob.listeners.get("load").length, 0);
assert.equal(bob.listeners.get("error")?.length ?? 0, 0);
boat.api.destroy();

const bridge = setup("https://example.test/assets/img/l04/scene/scn-bridge-800.webp", true, "scn-bridge");
const bridgeOverlay = bridge.svg();
const { sheet: water, innerHTML: bridgeMarkup } = bridgeOverlay;
assert.equal(water.attrs.get("href"), "assets/img/l04/motion/scn-bridge-water-sheet.webp");
assert.match(bridgeMarkup, /<svg class="sprite" x="212" y="496" width="1388" height="404" overflow="hidden">\s*<image[^>]*width="1388" height="3636"/);
assert.match(bridgeMarkup, /visibility:hidden/);
assert.doesNotMatch(bridgeMarkup, /class="(?:wave|water-ripple|shine|glint)"/);
assert.match(bridgeMarkup, /class="glow" cx="810" cy="210" rx="216" ry="42"/);
const bridgeSweep = bridgeMarkup.match(
  /animation:([\w-]+) ([\d.]+)s step-end -([\d.]+)s infinite;\s*}\s*@keyframes \1 \{ ([\s\S]*?) \}\s*<\/style>/
);
assert.ok(bridgeSweep, "the bridge uses the cosine sweep");
const [, bridgeKeyframes, bridgeSeconds, bridgeDelay, bridgeStops] = bridgeSweep;
assert.equal(Number(bridgeSeconds), 5.2);
const bridgeSteps = stepsOf([null, bridgeKeyframes, bridgeSeconds, bridgeStops], 404)
  .sort(([a], [b]) => a - b);
assert.deepEqual(bridgeSteps.map(([, frame]) => frame), [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0
]);
assert.equal(bridgeSteps.filter(([ms]) => ms <= Number(bridgeDelay) * 1000).at(-1)[1], 4,
  "the first visible water frame is the transparent still pose");

bridge.visible(true);
assert.equal(water.attrs.has("data-ready"), false);
water.emit("error");
assert.equal(water.attrs.has("data-ready"), false, "a failed water sprite leaves the still visible");
assert.equal(bridge.svg(), bridgeOverlay);
water.emit("load");
assert.equal(water.attrs.has("data-ready"), true);
assert.equal(bridgeOverlay.attrs.has("data-running"), true);
bridge.toggle.textContent = "Phát";
bridge.mutate(bridge.toggle);
assert.equal(bridgeOverlay.attrs.has("data-running"), false);
assert.equal(water.attrs.has("data-ready"), true);
bridge.media.matches = true;
bridge.media.emit("change");
assert.equal(bridge.svg(), undefined);
assert.equal(water.listeners.get("load").length, 0);
bridge.api.destroy();

const trees = setup("https://example.test/assets/img/l04/scene/scn-trees-800.webp", true, "scn-trees");
const treeOverlay = trees.svg();
const { sheets: canopies, innerHTML: treeMarkup } = treeOverlay;
assert.deepEqual(canopies.map(sheet => sheet.attrs.get("href")), [
  "assets/img/l04/motion/scn-trees-left-sheet.webp",
  "assets/img/l04/motion/scn-trees-right-sheet.webp"
]);
for (const x of [0, 816]) {
  assert.match(treeMarkup, new RegExp(
    `<svg class="sprite" x="${x}" y="0" width="784" height="476" overflow="hidden">\\s*<image[^>]*width="784" height="4284"`
  ));
}
assert.doesNotMatch(treeMarkup, /class="(?:glow|shine|glint|water-ripple|wave)"/);
const treeTimelines = timelinesIn(treeMarkup);
assert.equal(treeTimelines.length, 2);
for (const timeline of treeTimelines) {
  const steps = stepsOf(timeline, 476);
  assert.deepEqual(steps.map(([, frame]) => frame), [0, 1, 2, 3, 4, 3, 2, 1, 0, 5, 6, 7, 8, 7, 6, 5, 0]);
  assert.equal(steps.at(-1)[0], 4720);
}

trees.visible(true);
for (const canopy of canopies) assert.equal(canopy.attrs.has("data-ready"), false);
canopies[0].emit("error");
assert.equal(canopies[0].attrs.has("data-ready"), false, "a failed canopy sheet leaves that row still");
canopies[1].emit("load");
assert.equal(canopies[1].attrs.has("data-ready"), true);
assert.equal(treeOverlay.attrs.has("data-running"), true);
trees.toggle.textContent = "Phát";
trees.mutate(trees.toggle);
assert.equal(treeOverlay.attrs.has("data-running"), false);
trees.media.matches = true;
trees.media.emit("change");
assert.equal(trees.svg(), undefined);
for (const canopy of canopies) assert.equal(canopy.listeners.get("load").length, 0);
trees.api.destroy();

const mountainMotion = setup(mountains, true, "scn-mountains");
const mountainOverlay = mountainMotion.svg();
const { sheets: mountainSheets, innerHTML: mountainMarkup } = mountainOverlay;
assert.deepEqual(mountainSheets.map(sheet => sheet.attrs.get("href")), [lakeSheet, cloudSheet]);
assert.match(mountainMarkup, /<svg class="sprite" x="0" y="624" width="1520" height="276" overflow="hidden">\s*<image[^>]*width="1520" height="2484"/);
assert.match(mountainMarkup, /<svg class="sprite" x="554" y="204" width="626" height="87" overflow="hidden">\s*<image[^>]*width="626" height="783"/);
assert.doesNotMatch(mountainMarkup, /class="(?:wave|water-ripple|glint|shine|glow)"/);
const mountainTimelines = timelinesIn(mountainMarkup);
assert.equal(mountainTimelines.length, 2);
const mountainSteps = [[0, 0], [550, 1], [1100, 2], [1650, 3], [2200, 4],
  [2750, 5], [3300, 6], [3850, 7], [4400, 8], [4950, 0]];
assert.deepEqual(stepsOf(mountainTimelines[0], 276), mountainSteps);
assert.deepEqual(stepsOf(mountainTimelines[1], 87), mountainSteps);
for (const [path, width, height] of [[lakeSheet, 1520, 2484], [cloudSheet, 626, 783]]) {
  const webp = readFileSync(new URL("../" + path, import.meta.url));
  assert.equal(webp.toString("ascii", 8, 16), "WEBPVP8X");
  assert.equal(webp[20], 0x10, "sprite has alpha and no metadata");
  assert.equal(webp.readUIntLE(24, 3) + 1, width);
  assert.equal(webp.readUIntLE(27, 3) + 1, height);
}
mountainMotion.visible(true);
assert.equal(mountainOverlay.attrs.has("data-running"), true);
const [lake, clouds] = mountainSheets;
for (const sheet of mountainSheets) assert.equal(sheet.attrs.has("data-ready"), false);
clouds.emit("error");
lake.emit("load");
assert.equal(lake.attrs.has("data-ready"), true);
assert.equal(clouds.attrs.has("data-ready"), false, "a failed cloud sheet leaves the original sky visible");
assert.equal(mountainMotion.svg(), mountainOverlay, "a cloud sheet failure leaves the lake running");
mountainMotion.toggle.textContent = "Phát";
mountainMotion.mutate(mountainMotion.toggle);
assert.equal(mountainOverlay.attrs.has("data-running"), false);
mountainMotion.media.matches = true;
mountainMotion.media.emit("change");
assert.equal(mountainMotion.svg(), undefined);
assert.equal(clouds.listeners.get("load").length, 0);
mountainMotion.api.destroy();

const roadMotion = setup(road, true, "scn-road");
const roadOverlay = roadMotion.svg();
const { sheets: [roadBush, roadGrass], innerHTML: roadMarkup } = roadOverlay;
assert.deepEqual(roadOverlay.sheets.map(sheet => sheet.attrs.get("href")), [roadBushSheet, roadGrassSheet]);
assert.match(roadMarkup, /<svg class="sprite" x="0" y="388" width="560" height="448" overflow="hidden">\s*<image[^>]*width="560" height="4032"/);
assert.match(roadMarkup, /<svg class="sprite" x="1088" y="632" width="512" height="268" overflow="hidden">\s*<image[^>]*width="512" height="2412"/);
assert.doesNotMatch(roadMarkup, /class="(?:glow|glint|shine|wave|water-ripple)"/);
const roadTimelines = timelinesIn(roadMarkup);
assert.equal(roadTimelines.length, 2);
const roadSteps = stepsOf(roadTimelines[0], 448);
assert.deepEqual(stepsOf(roadTimelines[1], 268), roadSteps);
assert.deepEqual(roadSteps.map(([, frame]) => frame), [4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 4]);
assert.deepEqual(roadSteps.at(-1), [4840, 4]);

roadMotion.visible(true);
assert.equal(roadOverlay.attrs.has("data-running"), true);
assert.equal(roadBush.attrs.has("data-ready"), false);
assert.equal(roadGrass.attrs.has("data-ready"), false);
roadGrass.emit("error");
roadBush.emit("load");
assert.equal(roadBush.attrs.has("data-ready"), true);
assert.equal(roadGrass.attrs.has("data-ready"), false, "the missing grass sheet leaves its patch still");
assert.equal(roadMotion.svg(), roadOverlay, "the bush can play when the grass sheet is missing");
roadGrass.emit("load");
assert.equal(roadGrass.attrs.has("data-ready"), true);
const roadPauseLabel = roadMotion.toggle.textContent;
roadMotion.toggle.textContent = "Phát";
roadMotion.mutate(roadMotion.toggle);
assert.equal(roadOverlay.attrs.has("data-running"), false);
roadMotion.toggle.textContent = roadPauseLabel;
roadMotion.mutate(roadMotion.toggle);
assert.equal(roadOverlay.attrs.has("data-running"), true);
roadMotion.visible(false);
assert.equal(roadOverlay.attrs.has("data-running"), false);
roadMotion.visible(true);
assert.equal(roadOverlay.attrs.has("data-running"), true);
roadMotion.media.matches = true;
roadMotion.media.emit("change");
assert.equal(roadMotion.svg(), undefined);
for (const sheet of [roadBush, roadGrass]) assert.equal(sheet.listeners.get("load").length, 0);
roadMotion.api.destroy();

const harborMotion = setup(harbor, true, "scn-harbor");
const harborOverlay = harborMotion.svg();
const { sheet: harborWater, innerHTML: harborMarkup } = harborOverlay;
assert.equal(harborOverlay.sheets.length, 1);
assert.equal(harborWater.attrs.get("href"), harborSheet);
assert.match(harborMarkup, /<svg class="sprite" x="0" y="788" width="1600" height="112" overflow="hidden">\s*<image[^>]*width="1600" height="1008"/);
assert.doesNotMatch(harborMarkup, /class="(?:glint|glow|shine|wave|water-ripple)"/);
assert.match(harborMarkup, /\{ visibility:hidden; \}/);
assert.match(harborMarkup, /\[data-ready\] \{ visibility:visible;\s+animation:/);
const harborTimelines = timelinesIn(harborMarkup);
assert.equal(harborTimelines.length, 1);
const harborSteps = stepsOf(harborTimelines[0], 112).sort(([a], [b]) => a - b);
assert.deepEqual(harborSteps.map(([, frame]) => frame), [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1, 0, 0
]);
assert.deepEqual([harborSteps[0], harborSteps.at(-1)], [[0, 0], [5200, 0]]);

harborMotion.visible(true);
assert.equal(harborWater.attrs.has("data-ready"), false);
harborWater.emit("error");
assert.equal(harborWater.attrs.has("data-ready"), false, "a missing water sheet leaves the still visible");
assert.equal(harborMotion.svg(), harborOverlay);
harborWater.emit("load");
assert.equal(harborWater.attrs.has("data-ready"), true);
assert.equal(harborOverlay.attrs.has("data-running"), true);
harborMotion.toggle.textContent = "Phát";
harborMotion.mutate(harborMotion.toggle);
assert.equal(harborOverlay.attrs.has("data-running"), false);
harborMotion.media.matches = true;
harborMotion.media.emit("change");
assert.equal(harborMotion.svg(), undefined);
assert.equal(harborWater.listeners.get("load").length, 0);
harborMotion.api.destroy();

const data = { window: {} };
for (const unit of ["l01", "l02", "l03", "l04"]) {
  runInNewContext(read("data/" + unit + "-anim.js"), data);
  const { scenes, outro } = data.window.BS_ANIMS[unit];
  for (const name of [...scenes.map(scene => scene.img), ...(unit === "l01" ? [outro.img] : [])]) {
    const { svg: getOverlay } = setup("https://example.test/assets/img-hd/" + unit + "/" + name + "-1600.webp");
    const overlay = getOverlay();
    assert.ok(overlay, name + " has an overlay");
    if (name === "nam-pour") continue;
    const count = overlay.innerHTML.match(/class="(?:glint|glow|shine|water-ripple|key-taps|sprite)"|class="vapor"/g)?.length;
    if (name === "scn-harbor") {
      assert.equal(count, 1, "scn-harbor has only the water sprite");
      continue;
    }
    assert.ok(count >= 2 && count <= 4, name + " has two to four animated details");
  }
  if (unit !== "l01") {
    assert.equal(setup(base + outro.img + "-800.webp").svg(), undefined, unit + " collage stays static");
  }
}
console.log("scene-fx: scene, alignment, playback, visibility, failure and cleanup checks passed");
