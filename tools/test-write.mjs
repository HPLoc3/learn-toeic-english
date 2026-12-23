// Kiểm chấm điểm và hiển thị tab Luyện viết bằng node:vm.
// Chạy: node tools/test-write.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const speakSrc = readFileSync(new URL("../assets/js/speak.js", import.meta.url), "utf8");
const writeSrc = readFileSync(new URL("../assets/js/write.js", import.meta.url), "utf8");
const window = {};
vm.runInNewContext(speakSrc, { window }, { filename: "speak.js" });
vm.runInNewContext(writeSrc, { window }, { filename: "write.js" });
const { check, hint, PASS } = window.BSWrite;
const target = "I like tea.";
let total = 0, failed = 0;
function t(name, fn) { total++; try { fn(); } catch (e) { failed++; console.error(`FAIL: ${name}\n  ${e.message}`); } }

t("gõ đúng: 100 và chính xác, bỏ qua hoa thường và dấu câu", () => {
  const r = check("i LIKE tea", target);
  assert.equal(r.pct, 100); assert.equal(r.exact, true); assert.equal(r.extra.length, 0);
});
t("thiếu một từ: 67, từ thiếu bị đánh dấu", () => {
  const r = check("I tea", target);
  assert.equal(r.pct, 67); assert.equal(r.exact, false);
  assert.deepEqual(Array.from(r.marks, (m) => m.ok), [true, false, true]);
});
t("thừa một từ bị trừ điểm và liệt kê", () => {
  const r = check("I really like tea", target);
  assert.equal(r.pct, 75); assert.equal(r.exact, false);
  assert.deepEqual(Array.from(r.extra), ["really"]);
});
t("ô trống: 0 điểm", () => assert.equal(check("", target).pct, 0));
t("gợi ý mức 1 và 2", () => {
  assert.equal(hint(target, 1), "I l___ t__.");
  assert.equal(hint("Good morning", 2), "Good m______");
});
t("PASS là 85", () => assert.equal(PASS, 85));

t("tab hiện thẻ cho câu có nghĩa tiếng Việt, bỏ câu không có", () => {
  function el(tag, attrs = {}, children = []) {
    return { tag, attrs, children: children.filter((c) => c != null), appendChild(c) { this.children.push(c); return c; }, addEventListener() {} };
  }
  const BS = { el, render: {}, unit: () => ({ ans: {} }), icon: () => el("svg") };
  const w = { BSSpeak: window.BSSpeak, BS };
  vm.runInNewContext(writeSrc, { window: w }, { filename: "write.js" });
  const root = el("section");
  assert.doesNotThrow(() => BS.render.write({ id: "c01", sentences: [{ id: "s1", en: target, vi: "Tôi thích trà." }, { id: "s2", en: "No vi." }] }, root));
  const list = root.children.find((n) => n.tag === "ul");
  assert.equal(list.children.filter((n) => n.attrs.class === "ex wr-card").length, 1);
});

console.log(`test-write: ${total - failed}/${total} ca đạt`);
process.exitCode = failed ? 1 : 0;
