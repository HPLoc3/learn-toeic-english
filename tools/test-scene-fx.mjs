import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const source = read("assets/js/scene-fx.js");
const base = "https://example.test/assets/img/l01/scene/";
const hd = "https://example.test/assets/img-hd/l01/";
const pour = base + "nam-pour-800.webp";
const pourHD = hd + "nam-pour-1600.webp";
const wipe = base + "nam-wipe-800.webp";

class Target {
  listeners = new Map();
  addEventListener(type, fn) { this.listeners.set(type, [...this.listeners.get(type) || [], fn]); }
  removeEventListener(type, fn) { this.listeners.set(type, this.listeners.get(type).filter(cb => cb !== fn)); }
  emit(type, target = this) { for (const fn of this.listeners.get(type) || []) fn({ target }); }
}

function setup(initial = pour, withEffects = true) {
  const doc = new Target();
  const media = new Target();
  const img = Object.assign(new Target(), {
    src: initial, currentSrc: initial, complete: true, naturalWidth: 800,
    style: { transform: "none" }
  });
  const panel = { hidden: false };
  const toggle = { hidden: false, textContent: "Tạm dừng" };
  const ring = {};
  const stage = img.parentElement = {
    hidden: false, children: [img, ring],
    querySelector: () => ring,
    insertBefore(svg, before) { this.children.splice(this.children.indexOf(before), 0, svg); }
  };
  doc.createElementNS = (ns, tag) => {
    assert.equal(ns, "http://www.w3.org/2000/svg");
    assert.equal(tag, "svg");
    return {
      style: {},
      attrs: new Map(),
      setAttribute(key, value) { this.attrs.set(key, value); },
      toggleAttribute(key, enabled) {
        if (enabled) this.attrs.set(key, "");
        else this.attrs.delete(key);
      },
      remove() { stage.children = stage.children.filter(child => child !== this); }
    };
  };
  const mutations = [];
  let intersection;
  const window = { matchMedia: () => media, BS: { coach: { isOpen: () => !!doc.camOpen } } };
  runInNewContext(source, {
    window,
    MutationObserver: class {
      targets = new Map();
      constructor(fn) { this.fn = fn; mutations.push(this); }
      observe(target, opts) { this.targets.set(target, opts); }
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
    scenes: [{ img: withEffects ? "nam-pour" : "nam-wipe" }],
    outro: { img: "duo-cafe" }
  });

  return {
    api, doc, img, media, mutations, intersection, panel, ring, stage, toggle,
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
assert.match(read("sw.js"), /"assets\/js\/scene-fx\.js"/);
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

img.src = wipe;
scene.mutate(img, "src");
assert.equal(scene.svg(), undefined, "remove the old overlay as soon as another scene is requested");
img.currentSrc = wipe;
img.emit("load");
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
assert.ok([img, doc, media].every(target => [...target.listeners.values()].every(list => !list.length)));

const broken = setup(wipe);
broken.img.src = pour;
broken.img.currentSrc = pour;
broken.img.naturalWidth = 0;
broken.img.emit("error");
assert.equal(broken.svg(), undefined);
const other = setup(wipe, false);
assert.equal(other.svg(), undefined);
assert.equal(other.mutations.length, 0);
assert.equal(other.intersection, undefined);
console.log("scene-fx: scene, alignment, playback, visibility, failure and cleanup checks passed");
