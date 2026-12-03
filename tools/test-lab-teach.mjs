import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

const window = {};
const context = createContext({ window, AbortController });
for (const path of ["assets/js/lab-teach.js", "data/l01-lab.js", "assets/js/chat.js"]) {
  runInContext(readFileSync(new URL("../" + path, import.meta.url), "utf8"), context, { filename: path });
}
const { teach } = window.BSLab;
const { shuffle, sceneAlt, englishParts, buildQuestion } = window.BSLabPure.teach;
const data = window.BS_LABS.l01;
const chat = window.BSChat;

assert.deepEqual(Array.from(shuffle([1, 2, 3], () => 0)), [2, 3, 1]);
const unchanged = Object.freeze([1, 2, 3]);
const shuffled = shuffle(unchanged, () => 0.9);
assert.notEqual(shuffled, unchanged);
assert.deepEqual(Array.from(shuffled), [1, 2, 3]);
assert.equal(sceneAlt(data.scenes, "missing.webp"), "");

const mixed = 'Vậy "She is typing" cũng đúng à?';
const parts = englishParts(mixed);
assert.equal(parts.map(part => part.text).join(""), mixed);
assert.equal(parts.find(part => part.lang === "en").text, "She is typing");
assert.equal(englishParts("Thiếu is: She is looking at a document.").filter(part => part.lang === "en").length, 2);
assert.equal(englishParts("Đồ vật có trong tranh.").length, 1);

assert.equal(buildQuestion("Tình huống", "   "), null);
assert.equal(buildQuestion("Tình huống", "a".repeat(301)), null);
const explanation = "á".repeat(298) + "🦊";
assert.equal(explanation.length, 300);
const question = buildQuestion("Tình huống ".repeat(100), explanation);
assert.ok(question.length <= 500 && question.endsWith(explanation));
assert.ok(chat.payload(null, [], question).messages[0].content.endsWith(explanation));

// Drive the game's normal entry point with a minimal DOM and a controlled chat server.
const listeners = new Map();
const requests = [];
const root = { isConnected: true };
let focus;

class Element {
  constructor(tag, attrs = {}, children = []) {
    this.tag = tag;
    this.attrs = { ...attrs };
    this.hidden = attrs.hidden ?? false;
    this.children = [];
    this.dataset = {};
    this.classList = { add: name => { this.attrs.class = ((this.attrs.class ?? "") + " " + name).trim(); } };
    this.textContent = attrs.text ?? "";
    this.append(...children);
  }
  get isConnected() { return this.parent?.isConnected ?? false; }
  get textContent() { return this.text + this.children.map(child => child.textContent).join(""); }
  set textContent(value) {
    this.text = value;
    for (const child of this.children) child.parent = null;
    this.children = [];
  }
  appendChild(child) {
    if (typeof child === "string") child = new Element("#text", { text: child });
    child.parent = this;
    this.children.push(child);
  }
  append(...children) { children.forEach(child => this.appendChild(child)); }
  setAttribute(name, value) { this.attrs[name] = value; }
  removeAttribute(name) { delete this.attrs[name]; }
  focus() { focus = this; }
  click() { this.attrs.onclick(); }
  remove() {
    this.parent.children = this.parent.children.filter(child => child !== this);
    this.parent = null;
  }
}

const host = new Element("div");
host.parent = root;
let mascotMounts = 0, mascotDestroys = 0;
window.BS = {
  el: (...args) => new Element(...args),
  stopSpeak() {},
  speak: () => true,
  mascot: { mount() {
    mascotMounts++;
    return { set() {}, destroy() { mascotDestroys++; } };
  } }
};
window.navigator = { onLine: true };
window.addEventListener = (name, listener) => listeners.set(name, listener);
window.removeEventListener = name => listeners.delete(name);
window.fetch = (url, options) => new Promise(resolve => {
  assert.equal(url, "api/chat");
  assert.equal(options.method, "POST");
  requests.push({
    body: JSON.parse(options.body),
    signal: options.signal,
    resolve: (status, body) => resolve({ status, json: async () => body })
  });
});
const flush = () => new Promise(resolve => setImmediate(resolve));

function find(match, node = host, visible = true) {
  if (!node || (visible && node.hidden)) return undefined;
  if (match(node)) return node;
  for (const child of node.children) {
    const matchInChild = find(match, child, visible);
    if (matchInChild) return matchInChild;
  }
}
const button = label => find(node => node.tag === "button" && node.textContent === label);
const textarea = () => find(node => node.tag === "textarea");
const shows = (tag, text) => find(node => node.tag === tag && node.textContent === text);

// Simulate the deferred script having yet to register BSChat when the game mounts.
delete window.BSChat;
const cleanup = teach(host, data, "l01");
assert.equal(focus.textContent, data.teach[0].title_vi);
assert.deepEqual(requests[0].body, { status: true });
requests[0].resolve(200, { enabled: true });
await flush();
assert.equal(textarea(), undefined);
window.BSChat = chat;

for (const [index, item] of data.teach.entries()) {
  assert.ok(shows("p", `Bài ${index + 1}/5`));
  const image = find(node => node.tag === "img");
  assert.equal(image.attrs.src, item.img);
  assert.equal(image.attrs.alt, data.scenes.find(scene => scene.img === item.img).alt_vi);
  const right = item.reasons.find(reason => reason.ok);
  if (index === 0) {
    const wrong = item.reasons.find(reason => !reason.ok);
    button(wrong.t).click();
    assert.equal(shows("p", "Cam: " + wrong.fb_vi).attrs.role, "status");
    assert.equal(textarea(), undefined);
  }
  button(right.t).click();
  assert.equal(shows("p", "Cam: " + right.fb_vi).attrs.role, "status");

  if (index === 0) {
    assert.equal(textarea().attrs.maxlength, 300);
    assert.equal(requests.length, 1);
    const send = button("Nhờ Cam AI nhận xét");
    textarea().value = "  ";
    send.click();
    assert.equal(requests.length, 1);
    textarea().value = explanation;
    send.click();
    send.click();
    assert.equal(requests.length, 2);
    const message = requests[1].body.messages[0].content;
    assert.ok(message.length <= 500 && message.endsWith(explanation) && message.includes(item.claim_vi));
    requests[1].resolve(429, { error: "total" });
    await flush();
    assert.ok(shows("p", chat.errorText(429, "total")));
    send.click();
    requests[2].resolve(200, { reply: "<b>Nhận xét</b>" });
    await flush();
    assert.equal(shows("p", "<b>Nhận xét</b>").children.length, 0);

    window.navigator.onLine = false;
    listeners.get("offline")();
    assert.equal(textarea(), undefined);
    window.navigator.onLine = true;
    listeners.get("online")();
    assert.deepEqual(requests[3].body, { status: true });
    requests[3].resolve(200, { enabled: false });
    await flush();
    assert.equal(textarea(), undefined);
  }

  for (const [checkIndex, check] of item.checks.entries()) {
    assert.equal(shows("p", check.cam).attrs.lang, "en");
    const accurate = !(index === 0 && checkIndex === 0);
    button(check.right === accurate ? "Đúng rồi" : "Chưa đúng").click();
    assert.equal(shows("p", (accurate ? "Bạn chấm đúng. " : "Bạn chấm chưa đúng. ") + check.why_vi).attrs.role, "status");
    button("Đúng rồi").click(); // Grading twice leaves the score unchanged.
    const lastCheck = checkIndex === item.checks.length - 1;
    button(lastCheck ? (index === 4 ? "Xem tổng kết" : "Bài tiếp theo") : "Câu tiếp theo").click();
  }
}

assert.ok(shows("p", "Giảng đúng ngay lần đầu: 4/5 bài."));
assert.ok(shows("p", "Chấm đúng: 9/10 câu."));
button("Học lại").click();
assert.ok(shows("p", "Bài 1/5"));
assert.equal(textarea(), undefined);

listeners.get("online")();
requests[4].resolve(200, { enabled: true });
await flush();
button(data.teach[0].reasons.find(reason => reason.ok).t).click();
textarea().value = explanation;
const send = button("Nhờ Cam AI nhận xét");
send.click();
const status = shows("p", "Cam AI đang đọc lời giảng của bạn…");
cleanup();
assert.equal(requests[5].signal.aborted, true);
requests[5].resolve(200, { reply: "Phản hồi đến muộn" });
await flush();
assert.equal(status.textContent, "Cam AI đang đọc lời giảng của bạn…");
assert.equal(host.children.length, 0);
assert.equal(listeners.size, 0);
assert.equal(mascotMounts, mascotDestroys);

const cleanupPending = teach(host, data, "l01");
assert.deepEqual(requests[6].body, { status: true });
cleanupPending();
assert.equal(requests[6].signal.aborted, true);
requests[6].resolve(200, { enabled: true });
await flush();
assert.equal(host.children.length, 0);
assert.equal(listeners.size, 0);

console.log("Dạy lại Cam: kiểm thử đạt.");
