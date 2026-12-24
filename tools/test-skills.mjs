// Kiểm cách tính tiến độ theo kỹ năng (Nghe/Nói/Đọc/Viết) bằng node:vm.
// Chạy: node tools/test-skills.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const window = {};
vm.runInNewContext(readFileSync(new URL("../assets/js/skills.js", import.meta.url), "utf8"), { window }, { filename: "skills.js" });
const { compute, total, pct } = window.BSSkills;
let n = 0, failed = 0;
function t(name, fn) { n++; try { fn(); } catch (e) { failed++; console.error(`FAIL: ${name}\n  ${e.message}`); } }

const u = {
  id: "c01",
  sentences: [{ id: "s1", en: "A", vi: "a" }, { id: "s2", en: "B" }],
  phrases: [{ id: "p1", en: "C", vi: "c" }],
  exercises: [
    { type: "qr", items: [{ id: "qr1" }, { id: "qr2" }] },
    { type: "conv", sets: [{ questions: [{ id: "cv1" }, { id: "cv2" }, { id: "cv3" }] }] },
    { type: "fill", items: [{ id: "f1" }] }
  ]
};
t("bài chưa học: có tổng, chưa có phần làm", () => {
  const r = compute(u, {}, {});
  assert.deepEqual(JSON.parse(JSON.stringify(r)), { listen: { done: 0, total: 5 }, speak: { done: 0, total: 3 }, read: { done: 0, total: 3 }, write: { done: 0, total: 2 }, role: 0 });
});
t("Nghe đếm câu qr và conv đã trả lời, bỏ qua bài fill", () => {
  const r = compute(u, {}, { qr1: 1, cv2: 0, f1: 1 });
  assert.equal(r.listen.done, 2);
});
t("Nói tính từ 70, Viết tính từ 85, Viết chỉ tính câu có nghĩa tiếng Việt", () => {
  const r = compute(u, { "sp:s:s1": "70", "sp:s:s2": "69", "sp:p:p1": "100", "wr:s:s1": "84", "wr:p:p1": "85", "wr:s:s2": "100" }, {});
  assert.equal(r.speak.done, 2);
  assert.equal(r.write.done, 1);
});
t("Đọc đếm câu đã trả lời; bài không phải cNN không có Đọc", () => {
  assert.equal(compute(u, { "rd:q1": "A", "rd:q2": "C", "rd:q3": "D" }, {}).read.done, 2);
  assert.equal(compute({ ...u, id: "l01" }, {}, {}).read.total, 0);
});
t("Nhập vai đếm câu từ 85", () => assert.equal(compute(u, { "rp:nam:0": "90", "rp:mai:1": "80", "rp:mai:3": "85" }, {}).role, 2));
t("dữ liệu lạ không làm vỡ", () => {
  assert.doesNotThrow(() => compute({}, null, null));
  assert.doesNotThrow(() => compute({ id: "c01", sentences: [null, {}], exercises: [{ type: "qr" }, { type: "conv", sets: [{}] }] }, { "sp:s:s1": 5 }, {}));
});
t("tổng nhiều bài và phần trăm", () => {
  const a = compute(u, { "sp:s:s1": "100" }, {}), b = compute(u, { "sp:s:s1": "100", "sp:s:s2": "100" }, {});
  const s = total([{ r: a }, { r: b }]);
  assert.equal(s.speak.done, 3); assert.equal(s.speak.total, 6);
  assert.equal(pct(s.speak), 50); assert.equal(pct({ done: 0, total: 0 }), 0);
});

console.log(`test-skills: ${n - failed}/${n} ca đạt`);
process.exitCode = failed ? 1 : 0;
