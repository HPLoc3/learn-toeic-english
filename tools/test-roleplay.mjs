// Kiểm chọn vai, xếp lượt và tab Nhập vai bằng node:vm.
// Chạy: node tools/test-roleplay.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const rd = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const window = {};
vm.runInNewContext(rd("assets/js/speak.js"), { window }, { filename: "speak.js" });
vm.runInNewContext(rd("assets/js/write.js"), { window }, { filename: "write.js" });
vm.runInNewContext(rd("assets/js/roleplay.js"), { window }, { filename: "roleplay.js" });
const { roles, turns } = window.BSRole;
let total = 0, failed = 0;
function t(name, fn) { total++; try { fn(); } catch (e) { failed++; console.error(`FAIL: ${name}\n  ${e.message}`); } }

const def = {
  cast: [{ id: "nam", name: "Nam", accent: "us" }, { id: "mai", name: "Mai", accent: "gb" }],
  lines: [
    { who: "nam", en: "Hi!", vi: "Chào!" },
    { who: "mai", en: "Hello.", vi: "Xin chào." },
    { who: "nam", en: "Bad line", vi: "" },
    { who: "nam", en: "Bye!", vi: "Tạm biệt!" }
  ]
};
t("vai: đếm câu hợp lệ, giữ thứ tự, lấy accent", () => {
  const r = roles(def);
  assert.deepEqual(Array.from(r, (x) => [x.id, x.name, x.count, x.accent]), [["nam", "Nam", 2, "us"], ["mai", "Mai", 1, "gb"]]);
});
t("chỉ một người nói thì không có vai", () => assert.equal(roles({ lines: [{ who: "nam", en: "a", vi: "b" }] }).length, 0));
t("không có dữ liệu thì không vỡ", () => { assert.equal(roles(null).length, 0); assert.equal(turns(undefined, "nam").length, 0); });
t("lượt: bỏ câu thiếu nghĩa, giữ số thứ tự gốc, đánh dấu câu của bạn", () => {
  const x = turns(def, "mai");
  assert.deepEqual(Array.from(x, (y) => [y.n, y.mine]), [[0, false], [1, true], [3, false]]);
});
t("mọi bài có hoạt hình đều chọn được ít nhất 2 vai", () => {
  const dir = new URL("../data/", import.meta.url);
  for (const f of readdirSync(dir).filter((n) => /^c\d+-anim\.js$/.test(n))) {
    const w = { BS_ANIMS: {} };
    vm.runInNewContext(readFileSync(new URL(f, dir), "utf8"), { window: w });
    const d = Object.values(w.BS_ANIMS)[0];
    assert.ok(roles(d).length >= 2, f);
  }
});

console.log(`test-roleplay: ${total - failed}/${total} ca đạt`);
process.exitCode = failed ? 1 : 0;
