// Kiểm chấm điểm và hiển thị tab Luyện nói bằng node:vm, không cần trình duyệt hay micro.
// Chạy: node tools/test-speak.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../assets/js/speak.js", import.meta.url), "utf8");
const window = {};
vm.runInNewContext(src, { window }, { filename: "speak.js" });
const { words, score, best, PASS } = window.BSSpeak;
const target = "I like tea.";

let total = 0, failed = 0;
function t(name, fn) {
  total++;
  try { fn(); }
  catch (e) { failed++; console.error(`FAIL: ${name}\n  ${e.message}`); }
}

t("đọc đúng được 100 điểm", () => {
  const r = score(target, target);
  assert.equal(r.pct, 100);
  assert.ok(r.marks.every((m) => m.ok));
});
t("thiếu một từ: 67 điểm và đánh dấu từ bị thiếu", () => {
  const r = score("I tea", target);
  assert.equal(r.pct, 67);
  assert.deepEqual(Array.from(r.marks, (m) => m.ok), [true, false, true]);
});
t("thừa một từ: vẫn đủ điểm, từ thừa được đánh dấu trong heard", () => {
  const r = score("I really like tea", target);
  assert.equal(r.pct, 100);
  assert.deepEqual(Array.from(r.heard, ({ w, ok }) => [w, ok]), [
    ["i", true], ["really", false], ["like", true], ["tea", true],
  ]);
});
t("sai thứ tự: chỉ tính các từ khớp theo thứ tự", () => {
  const r = score("tea like I", target);
  assert.equal(r.pct, 33);
  assert.equal(r.marks.filter((m) => m.ok).length, 1);
});
t("hoa thường và dấu câu không ảnh hưởng điểm", () => {
  assert.deepEqual(Array.from(words("  I, LIKE\tTea!?  ")), ["i", "like", "tea"]);
  assert.equal(score("i LIKE tea!", "I, like TEA.").pct, 100);
});
t("dấu nháy cong trong từ được đổi thành dấu nháy thẳng", () => {
  assert.deepEqual(Array.from(words("‘I’m ready!’")), ["i'm", "ready"]);
  assert.equal(score("I'm ready", "I’m ready!").pct, 100);
});
t("câu mẫu rỗng: 0 điểm, không có dấu chấm từ", () => {
  const r = score("I like tea", "");
  assert.equal(r.pct, 0);
  assert.equal(r.marks.length, 0);
  assert.equal(r.heard.length, 0);
});
t("heard rỗng: 0 điểm, mọi từ mẫu đều chưa khớp", () => {
  const r = score("", target);
  assert.equal(r.pct, 0);
  assert.equal(r.heard.length, 0);
  assert.deepEqual(Array.from(r.marks, (m) => m.ok), [false, false, false]);
});
t("marks giữ nguyên chữ và dấu câu, mỗi từ mẫu có một mục", () => {
  const sample = "  Hello,\tMs. MAI!  ";
  const r = score("hello mai", sample);
  assert.equal(r.marks.length, words(sample).length);
  assert.deepEqual(Array.from(r.marks, ({ w, ok }) => [w, ok]), [
    ["Hello,", true], ["Ms.", false], ["MAI!", true],
  ]);
});
t("best chọn phương án có điểm cao nhất", () => {
  const r = best(["I tea", "I LIKE tea!", "tea"], target);
  assert.equal(r.pct, 100);
  assert.equal(r.text, "I LIKE tea!");
  assert.deepEqual(r.marks, score(r.text, target).marks);
});
t("PASS là 70", () => assert.equal(PASS, 70));

t("tab vẫn hiện câu mẫu khi thiếu SpeechRecognition và MediaRecorder", () => {
  function el(tag, attrs = {}, children = []) {
    return {
      tag, attrs, children: children.filter((child) => child != null), hidden: !!attrs.hidden,
      appendChild(child) { this.children.push(child); return child; },
      addEventListener() {},
    };
  }
  const BS = { el, render: {}, unit: () => ({ ans: {} }), icon: () => el("svg") };
  const window = { BS, addEventListener() {} };
  const document = { addEventListener() {} };
  vm.runInNewContext(src, { window, document, navigator: {} }, { filename: "speak.js" });

  const root = el("section");
  const u = { id: "c01", sentences: [{ id: "s1", en: target }] };
  assert.doesNotThrow(() => BS.render.speak(u, root));
  assert.ok(root.children.some((n) => n.tag === "h2" && n.attrs.text === "Luyện nói"));
  assert.ok(root.children.some((n) => n.attrs.class === "notice"));
  const list = root.children.find((n) => n.tag === "ul");
  const card = list.children.find((n) => n.attrs.class === "ex sp-card");
  assert.equal(card.children[0].attrs.text, target);
  const buttons = card.children.find((n) => n.attrs.class === "row sp-btns").children;
  assert.equal(buttons.find((n) => n.attrs.class === "btn btn-speak").hidden, false);
  assert.equal(buttons.find((n) => n.attrs.class.includes("sp-rec")).hidden, true);
});

console.log(`test-speak: ${total - failed}/${total} ca đạt`);
process.exitCode = failed ? 1 : 0;
