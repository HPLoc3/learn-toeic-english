// Kiểm 18 bài đọc ngắn (data/cNN-read.js) và tab Đọc hiểu bằng node:vm.
// Chạy: node tools/test-reading.mjs
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

const rd = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const window = {};
vm.runInNewContext(rd("assets/js/reading.js"), { window }, { filename: "reading.js" });
const { validate } = window.BSReading;
let total = 0, failed = 0;
function t(name, fn) { total++; try { fn(); } catch (e) { failed++; console.error(`FAIL: ${name}\n  ${e.message}`); } }

const letters = [];
for (let i = 1; i <= 18; i++) {
  const id = "c" + String(i).padStart(2, "0"), f = `data/${id}-read.js`;
  t(`${id}: hợp lệ`, () => {
    assert.ok(existsSync(new URL("../" + f, import.meta.url)), "thiếu file");
    const w = {}; vm.runInNewContext(rd(f), { window: w });
    const r = w.BS_READS[id];
    assert.equal(r.id, id);
    assert.deepEqual(Array.from(validate(r)), []);
    r.questions.forEach((q) => letters.push(q.answer));
    const txt = JSON.stringify(r);
    assert.ok(!/@|https?:|[\u0000-\u0008]/.test(txt), "có email/URL/ký tự lạ");
  });
}
t("đáp án đúng chia đều A/B/C (mỗi chữ ít nhất 10 trong 54 câu)", () => {
  for (const l of ["A", "B", "C"]) assert.ok(letters.filter((x) => x === l).length >= 10, l + " quá ít: " + letters.join(""));
});
t("validate bắt bài hỏng", () => {
  assert.ok(validate({}).length > 0);
  assert.ok(validate(null).length > 0);
});

console.log(`test-reading: ${total - failed}/${total} ca đạt`);
process.exitCode = failed ? 1 : 0;
