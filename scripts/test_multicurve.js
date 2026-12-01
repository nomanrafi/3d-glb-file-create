// v6.1 tests: Random curve -> different curve per word inside ONE text layer (curveMultiHead / wordMaps).
// Run: node scripts/test_multicurve.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "../after-effects/KineticText_invideoStyle.jsx"), "utf8");
const block = src.split("@@EXPR-BEGIN")[1].split("// @@EXPR-END")[0].replace(/^[^\n]*\n/, "");
const L = new Function(block + "\nreturn {curvePoints,curveSelExpr,curveMax,wordMaps,classicPts};")();
function run(expr, env) {
  const clamp = (v, a, b) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));
  const linear = (t, a, b, c, d) => { const p = clamp((t - a) / (b - a), 0, 1); return c + (d - c) * p; };
  const { time, textIndex = 1, value = 0 } = env; return eval(expr);
}
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const D = { ax: 0, dir: -1 };
const mp = L.wordMaps(["Hi", "you"]);
ok(JSON.stringify(mp.W) === "[0,0,1,1,1]" && JSON.stringify(mp.FW) === "[0,2]", "wordMaps " + JSON.stringify(mp));
const A = L.curvePoints(1, D, 1, 500, 1), B = L.curvePoints(2, D, 1, 500, 1);
for (const pc of [0, 1]) for (const wsh of [0, 1]) {
  const c = { P: A.P, L: A.L, PS: [A, B], W: mp.W, FW: mp.FW, TW: [1, 2], t0: 1, d: 0.5, stag: 0.05, pc, travel: 1,
    shake: 1, mode: 0, dist: 10, cyc: 2, len: 0.6, sh: 5, freq: 3, dec: 4, rk: 0.5, wsh: pc ? wsh : 0 };
  const M = L.curveMax(c), ex = L.curveSelExpr(c, 1, M);
  const y1 = run(ex, { time: 1.1, textIndex: 1 }), y3 = run(ex, { time: 1.1, textIndex: 3 }), y3b = run(ex, { time: 2.1, textIndex: 3 });
  ok(isFinite(y1) && isFinite(y3b), "finite pc" + pc);
  ok(Math.abs(run(ex, { time: 9, textIndex: 1 })) < 1e-6 && Math.abs(run(ex, { time: 9, textIndex: 5 })) < 1e-6, "settled at 0 pc" + pc);
  ok(Math.abs(y3b - y1) > 0.5, "word 2 uses a different curve pc" + pc + " " + y1 + " " + y3b);
  if (!pc) ok(run(ex, { time: 1.1, textIndex: 4 }) === y3, "whole-word: chars of a word move together");
}
console.log("ALL " + n + " MULTI-CURVE TESTS PASSED");
