import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const context = runInNewContext(`
  const window = {};
  ${readFileSync(new URL("../data/l01-lab.js", import.meta.url), "utf8")}
  ${readFileSync(new URL("../assets/js/lab-build.js", import.meta.url), "utf8")}
  window;
`);

assert.equal(typeof context.BSLab.build, "function");
const { partsOf, optionsFor, assess, hintFor } = context.BSLabPure.build;
const { scenes } = context.BS_LABS.l01;
const snapshot = JSON.stringify(scenes);
const slots = ["s", "v", "o"];
const answers = Array.from(scenes, scene => slots.map(slot => scene[slot][0].en));
const rolls = slots.map(() => Array(scenes.length - 1).fill(0));
const options = optionsFor(scenes, rolls);

assert.equal(scenes.length, 6);
assert.deepEqual(Array.from(options, group => group.length), [2, 6, 6]);
slots.forEach((_, i) => {
  const unique = [...new Set(answers.map(parts => parts[i]))];
  assert.deepEqual(Array.from(options[i]), [...unique.slice(1), unique[0]]);
  assert.deepEqual(Array.from(optionsFor(scenes, rolls)[i]), Array.from(options[i]));
});

assert.equal(assess(scenes, [null, null, null]), null);
assert.equal(assess(scenes, [options[0][0], null, options[2][0]]), null);
scenes.forEach((scene, i) => assert.deepEqual(Array.from(partsOf(scene)), answers[i]));

let matches = 0;
let misses = 0;
for (const subject of options[0]) {
  for (const verb of options[1]) {
    for (const object of options[2]) {
      const chosen = [subject, verb, object];
      const evaluations = answers.map(parts => slots.map((_, i) => i).filter(i => parts[i] !== chosen[i]));
      const minChanges = Math.min(...evaluations.map(changes => changes.length));
      const nearest = evaluations.findIndex(changes => changes.length === minChanges);
      const result = assess(scenes, chosen);
      assert.deepEqual(Array.from(result.changes), evaluations[nearest], chosen.join(" "));
      if (minChanges === 0) {
        assert.equal(result.scene, scenes[nearest]);
        matches++;
      } else {
        assert.equal(result.scene, null);
        misses++;
      }
    }
  }
}

assert.equal(matches, 6);
assert.equal(misses, 66);
assert.match(hintFor([0]), /đổi ô chủ ngữ,/);
assert.match(hintFor([1, 2]), /đổi ô động từ và tân ngữ,/);
assert.equal(JSON.stringify(scenes), snapshot);
console.log("lab-build: 6 câu đúng, 66 câu sai và các trường hợp chọn chưa đủ đều đạt.");
