import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";

const context = createContext({ window: {} });
for (const path of ["../data/l01-lab.js", "../assets/js/lab-trap.js"]) {
  runInContext(readFileSync(new URL(path, import.meta.url), "utf8"), context, { filename: path });
}

const { window } = context;
const data = window.BS_LABS.l01;
const { validateTrap, encodeHash, decodeHash, choices, sentence, trapInfo, shuffledIndices } = window.BSLabPure.trap;
assert.equal(typeof window.BSLab.trap, "function");
assert.equal(data.scenes.length, 6);

const traps = ["100", "011", "133"];
for (const scene of data.scenes) {
  const fields = ["s", "v", "o"];
  for (const [s, subject] of scene.s.entries()) {
    for (const [v, verb] of scene.v.entries()) {
      for (const [o, object] of scene.o.entries()) {
        const indices = [s, v, o];
        const code = indices.join("");
        const wrong = fields.filter((_, i) => indices[i] !== 0);
        const kinds = new Set([subject.kind, verb.kind, object.kind].filter(Boolean));
        const info = trapInfo(scene, code);
        assert.equal(validateTrap(scene, code, []), wrong.length ? "ok" : "correct");
        assert.equal(sentence(scene, code), `${subject.en} ${verb.en} ${object.en}.`);
        assert.deepEqual([...info.wrong], wrong);
        assert.deepEqual([...info.kinds], [...kinds]);
        assert.ok(info.kinds.every(kind => typeof data.kinds[kind] === "string"));
        assert.equal(info.stars, wrong.length ? 4 - wrong.length : 0);
      }
    }
  }
  for (const position of [0, 1, 2, 3]) {
    const hash = encodeHash(scene, traps, position);
    assert.equal(hash, `#bay=${scene.key}.100.011.133.${position}`);
    const challenge = decodeHash(hash, data);
    assert.equal(challenge.scene, scene);
    assert.equal(challenge.position, position);
    assert.deepEqual([...challenge.traps], traps);
    const codes = [...choices(challenge)];
    assert.equal(codes.length, 4);
    assert.equal(codes[position], "000");
    assert.deepEqual(codes.filter(code => code !== "000"), traps);
    assert.deepEqual([...challenge.traps], traps);
  }
}

const scene = data.scenes[0];
assert.equal(validateTrap(scene, "100", traps), "duplicate");
assert.equal(validateTrap(scene, null, traps), "incomplete");
for (const bad of ["-10", "0 1", "001\n", "００１", "300", "040", "004"]) {
  assert.equal(validateTrap(scene, bad, []), "incomplete", bad);
}

for (const bad of [
  null, "", "bay=nam-pour.100.011.133.0", "#bay=unknown.100.011.133.0",
  "#bay=NAM-pour.100.011.133.0", "#bay=nam%2Dpour.100.011.133.0",
  "#bay=nam-pour.100.011.133.4", "#bay=nam-pour.100.011.133.00",
  "#bay=nam-pour.100.011.133.-1", "#bay=nam-pour.100.011.133",
  "#bay=nam-pour.100.011.133.0.3", "#bay=nam-pour.100.011.133.0\n",
  "#bay=nam-pour.100.011.133.0&text=hello", "#bay=nam-pour.000.011.133.0",
  "#bay=nam-pour.100.011.100.0", "#bay=nam-pour.300.011.133.0",
  "#bay=nam-pour.100.140.133.0", "#bay=nam-pour.100.011.134.0"
]) {
  assert.equal(decodeHash(bad, data), null, String(bad));
}

assert.equal(encodeHash(scene, ["100", "011", "000"], 0), null);
assert.equal(encodeHash(scene, ["100", "100", "011"], 0), null);
assert.equal(encodeHash(scene, ["100", "011"], 0), null);
assert.equal(encodeHash(scene, ["100", , "011"], 0), null);
assert.equal(encodeHash(scene, ["100", "011", "133"], "0"), null);
assert.equal(encodeHash({ ...scene, key: "nam-pour.123" }, traps, 0), null);

for (const length of [3, 4]) {
  const order = [...shuffledIndices(length, () => 0)];
  assert.deepEqual(order, [...Array.from({ length: length - 1 }, (_, i) => i + 1), 0]);
  assert.deepEqual([...shuffledIndices(length, () => 0.999)], Array.from({ length }, (_, i) => i));
}

console.log("Ra bẫy: kiểm tra thành công cách ghép, chấm sao, xáo trộn và đọc link cho cả 6 tranh.");
