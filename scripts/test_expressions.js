// Unit tests for the AE expression-string builders in after-effects/KineticText_invideoStyle.jsx.
// Extracts the code between @@EXPR-BEGIN / @@EXPR-END, builds expressions, then evaluates them
// in a tiny simulated AE expression environment. Run: node scripts/test_expressions.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "../after-effects/KineticText_invideoStyle.jsx"), "utf8");
const block = src.split("@@EXPR-BEGIN")[1].split("// @@EXPR-END")[0].replace(/^[^\n]*\n/, "");
const L = new Function(block + "\nreturn {arrStr,flashPattern,revealCharExpr,ghostExpr,pixelExpr,flashSelectorExpr,glowExpr,posExpr,rotExpr,scaleExpr,dirVec,staggerExpr,glitchOutExpr,scrambleExpr,rgbAnchorExpr,rgbOpacityExpr,shineExpr,neonExpr,ashPosExpr,ashOpacityExpr,ashScaleExpr,ashRotExpr,pathCore,posPathExpr,rotPathExpr,scalePathExpr,swirlExpr,erodeBorderExpr,ashFillExpr,shineGlowExpr,neonGlowExpr,layerErodeExpr};")();

function run(expr, env) {
  const clamp = (v, a, b) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));
  const linear = (t, a, b, c, d) => { const p = clamp((t - a) / (b - a), 0, 1); return c + (d - c) * p; };
  let seed = 1; const seedRandom = (s) => { seed = s; };
  const random = () => { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); };
  const { time, textIndex = 1, textTotal = 1, value = 0 } = env;
  return eval(expr);
}
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const fd = 1 / 30;

// flash pattern: white 2f, red 2f, white 1f
const P = L.flashPattern(5); ok(JSON.stringify(P) === "[100,100,0,0,85]", "pattern " + P);
ok(L.flashPattern(9).length === 9 && L.flashPattern(1).length === 2, "pattern length");

// flash selector per character
const T = [1.0, 1.1, 1.2];
const fs1 = L.flashSelectorExpr(T, fd, P, 100);
ok(run(fs1, { time: 0.9, textIndex: 1 }) === 0, "no flash before char appears");
ok(run(fs1, { time: 1.0 + 0.5 * fd, textIndex: 1 }) === 100, "char1 white at frame 0");
ok(run(fs1, { time: 1.0 + 2.5 * fd, textIndex: 1 }) === 0, "char1 red at frame 2");
ok(run(fs1, { time: 1.0 + 4.5 * fd, textIndex: 1 }) > 50, "char1 white again at frame 4");
ok(run(fs1, { time: 1.0 + 0.5 * fd, textIndex: 2 }) === 0, "char2 not yet flashing");
ok(run(fs1, { time: 2, textIndex: 3 }) === 0, "flash ends");

// glow + ghost follow strongest flash
ok(Math.abs(run(L.glowExpr(T, fd, P, 2), { time: 1.0 + 0.5 * fd }) - 2) < 1e-9, "glow peak");
ok(run(L.ghostExpr(T, fd, P, 60), { time: 1.0 + 0.5 * fd }) === 60, "ghost peak");
ok(run(L.ghostExpr(T, fd, P, 60), { time: 3 }) === 0, "ghost off");

// reveal
const rv = L.revealCharExpr(T, 0.2);
ok(run(rv, { time: 0.5, textIndex: 1 }) === 100, "hidden before");
ok(run(rv, { time: 1.2, textIndex: 1 }) === 0, "landed after");
const mid = run(rv, { time: 1.1, textIndex: 1 }); ok(mid > 0 && mid < 50, "eased mid " + mid);

// pixels deterministic and bounded
const px = L.pixelExpr(1, fd, 6, 123, 0.55);
const a = run(px, { time: 1.05 }), b = run(px, { time: 1.05 });
ok(a === b && (a === 0 || a === 100), "pixel stable"); ok(run(px, { time: 0.5 }) === 0 && run(px, { time: 3 }) === 0, "pixel window");

// motion: curved swing-in then FRONT-BACK shake only (no up-down after arrival)
const o = { t0: 1, d: 0.5, A: 60, dir: 1, R: 400, arc: 1, dec: 6, freq: 3, sh: 30, wob: 2, s0: 70, dep: 8 };
const base = [960, 540];
const pStart = run(L.posExpr(o), { time: 1, value: base });
ok(Math.abs(pStart[0] - base[0]) > 100 && Math.abs(pStart[1] - base[1]) > 50, "starts off along a curve " + pStart);
const pMid = run(L.posExpr(o), { time: 1.2, value: base });
ok(pMid[1] - base[1] > 0 && pMid[1] < pStart[1], "curved path (y moves non-linearly)");
let maxDy = 0, maxDx = 0;
for (let t = 1.5; t < 3; t += 0.01) { const p = run(L.posExpr(o), { time: t, value: base }); maxDy = Math.max(maxDy, Math.abs(p[1] - base[1])); maxDx = Math.max(maxDx, Math.abs(p[0] - base[0])); }
ok(maxDy < 1e-9, "no up-down shake after arrival, dy=" + maxDy);
ok(maxDx > 5 && maxDx <= 30, "front-back shake present, dx=" + maxDx);
ok(Math.abs(run(L.posExpr(o), { time: 5, value: base })[0] - base[0]) < 0.1, "shake decays");
const sc = run(L.scaleExpr(o), { time: 1, value: [100, 100] }); ok(Math.abs(sc[0] - 70) < 1e-6, "scale starts at s0");
let maxS = 0; for (let t = 1.5; t < 3; t += 0.01) maxS = Math.max(maxS, Math.abs(run(L.scaleExpr(o), { time: t, value: [100, 100] })[0] - 100));
ok(maxS > 2 && maxS <= 8.01, "depth punch in scale " + maxS);
ok(Math.abs(run(L.rotExpr(o), { time: 1, value: 0 }) - 60) < 1e-6, "rotation follows arc");
const oL = Object.assign({}, o, { dir: -1 });
ok(run(L.posExpr(oL), { time: 1, value: base })[0] < base[0], "dir=-1 comes from the other side");

// ================= v4 =================
// vertical entry (ax=1): curve comes from top/bottom, shake only along Y (arrival axis), never X
const oT = Object.assign({}, o, { ax: 1, dir: -1 });
const tStart = run(L.posExpr(oT), { time: 1, value: base });
ok(tStart[1] < base[1] - 100, "ax=1 dir=-1 starts above " + tStart);
let vdx = 0, vdy = 0;
for (let t = 1.5; t < 3; t += 0.01) { const p = run(L.posExpr(oT), { time: t, value: base }); vdx = Math.max(vdx, Math.abs(p[0] - base[0])); vdy = Math.max(vdy, Math.abs(p[1] - base[1])); }
ok(vdx < 1e-9 && vdy > 5, "vertical entry: shake along Y only dx=" + vdx + " dy=" + vdy);
ok(JSON.stringify(L.dirVec(0, -1)) === "[-1,0]" && JSON.stringify(L.dirVec(1, 1)) === "[0,1]", "dirVec");

// Thanos dust stagger: 0 before, 100 after; order 0 = left char goes first
const st = L.staggerExpr(2, 0.5, 0.4, 0, 77, 2);
ok(run(st, { time: 1.9, textIndex: 1, textTotal: 5 }) === 0, "dust not started");
ok(run(st, { time: 3.5, textIndex: 5, textTotal: 5 }) === 100, "dust done");
ok(run(st, { time: 2.3, textIndex: 1, textTotal: 5 }) > run(st, { time: 2.3, textIndex: 5, textTotal: 5 }), "left->right order");
const sr = L.staggerExpr(2, 0.5, 0.4, 2, 77, 2); const rv5 = [1,2,3,4,5].map(i => run(sr, { time: 3.5, textIndex: i, textTotal: 5 }));
ok(rv5.every(x => x === 100), "random order all gone at end");

// glitch-out
const go = L.glitchOutExpr(2, 0.3, fd, 4, 9);
ok(run(go, { time: 1.9, textIndex: 2 }) === 0 && run(go, { time: 3, textIndex: 2 }) === 100, "glitch-out window");

// scramble: real text before/after, random glyph while appearing, spaces kept
const scr = L.scrambleExpr([1, 1.1, 1.2], 0.1, fd, 5);
ok(run(scr, { time: 0.5, value: "ab c" }) === "ab c", "scramble before = real");
ok(run(scr, { time: 2, value: "ab c" }) === "ab c", "scramble after = real");
const mid2 = run(scr, { time: 1.02, value: "ab c" }); ok(mid2 !== "ab c" && mid2.charAt(2) === " " && mid2.length === 4, "scrambling " + mid2);

// RGB split
ok(run(L.rgbOpacityExpr([1], 0.4, fd, 3, 0), { time: 1.05 }) === 100, "rgb burst on");
ok(run(L.rgbOpacityExpr([1], 0.4, fd, 3, 0), { time: 3 }) === 0, "rgb off later (idle 0)");
const ra = run(L.rgbAnchorExpr([1], 0.4, fd, 3, 0, 20, 1), { time: 1.0, value: [0, 0] }); ok(ra[0] > 10, "rgb anchor shift " + ra);

// shine peak travels first -> last
const sh = L.shineExpr(1, 0.6, 0.18, 0);
ok(run(sh, { time: 0.5, textIndex: 1, textTotal: 5 }) === 0, "no shine before");
ok(run(sh, { time: 1.15, textIndex: 1, textTotal: 5 }) > run(sh, { time: 1.15, textIndex: 5, textTotal: 5 }), "shine starts at first letter");

// neon: stays in 0..value
let nOk = true; for (let t = 0; t < 3; t += fd) { const v = run(L.neonExpr(1, 8, fd, 4, 0.03), { time: t, value: 100 }); if (!(v >= 0 && v <= 100)) nOk = false; }
ok(nOk, "neon bounded");

// ash flakes: born at (x,y), move with wind, fade out after life
const ap0 = run(L.ashPosExpr(2, 10, 20, 300, -100, 0, 1, 7), { time: 1 }); ok(ap0[0] === 10 && ap0[1] === 20, "ash at birth point");
const ap1 = run(L.ashPosExpr(2, 10, 20, 300, -100, 0, 1, 7), { time: 3 }); ok(ap1[0] > 100 && ap1[1] < 0, "ash blown by wind " + ap1);
ok(run(L.ashOpacityExpr(2, 1, fd), { time: 1.9 }) === 0 && run(L.ashOpacityExpr(2, 1, fd), { time: 4 }) === 0, "ash fades");
ok(run(L.ashOpacityExpr(2, 1, fd), { time: 2.2 }) > 50, "ash visible");
ok(run(L.ashScaleExpr(2, 1), { time: 3 })[0] < 40, "ash shrinks");

// ================= v5 =================
// path-follow smooth shake: stays ON the arrival circle, back first, smooth (no kink), ends still
const po = { t0: 1, d: 0.3, A: 40, dir: -1, R: 500, arc: 1, amp: 3, cyc: 2, L: 1, s0: 70, ax: 0 };
const cx = base[0], cy0 = base[1] + po.R;   // pivot of the arc (arc=1: centre below by R)
let onCircle = true, firstBack = null, prevV = null, maxJerk = 0, lobes = 0, prevSign = 0;
for (let t = 1.3; t <= 2.3; t += 0.005) {
  const q = run(L.posPathExpr(po), { time: t, value: base });
  const rr = Math.hypot(q[0] - cx, q[1] - cy0); if (Math.abs(rr - po.R) > 1e-6) onCircle = false;
  const dx = q[0] - base[0];
  if (firstBack === null && Math.abs(dx) > 0.5) firstBack = dx;
  const sg = Math.sign(dx); if (sg !== 0 && sg !== prevSign) { lobes++; prevSign = sg; }
}
ok(onCircle, "path shake stays on the same curve");
ok(firstBack < 0, "first move is BACK toward entry side (dir=-1 -> left) " + firstBack);
ok(lobes >= 4, "back-forth-back-forth (>=4 lobes) " + lobes);
const e0 = run(L.posPathExpr(po), { time: 1.3001, value: base }), e1 = run(L.posPathExpr(po), { time: 1.3101, value: base });
ok(Math.abs(e1[0] - e0[0]) < 0.6, "smooth start (no velocity kink) " + (e1[0] - e0[0]));
const end = run(L.posPathExpr(po), { time: 2.35, value: base }); ok(Math.abs(end[0] - base[0]) < 1e-9 && Math.abs(end[1] - base[1]) < 1e-9, "ends exactly still");
const sp = run(L.scalePathExpr(po), { time: 1.6, value: [100, 100] }); ok(Math.abs(sp[0] - 100) < 1e-9, "no depth bounce in path mode");
ok(Math.abs(run(L.rotPathExpr(po), { time: 1, value: 0 }) + 40) < 1e-6, "rotation follows tangent");
// swirl: exactly 0 before the snap (v4 bug: letters floated from frame 1), signed afterwards
const sw = L.swirlExpr(2, 0.5, 0.4, 2, 77, 1.5);
let pre = 0; for (let i = 1; i <= 6; i++) pre += Math.abs(run(sw, { time: 1.5, textIndex: i, textTotal: 6 }));
ok(pre === 0, "no swirl before snap");
const post = [1,2,3,4,5,6].map(i => run(sw, { time: 3.5, textIndex: i, textTotal: 6 }));
ok(post.some(x => x < 0) && post.some(x => x > 0) && post.every(x => Math.abs(x) <= 100), "swirl signed + bounded " + post);
ok(run(L.erodeBorderExpr(2, 1, 40), { time: 1.5 }) === 0 && Math.abs(run(L.erodeBorderExpr(2, 1, 40), { time: 3 }) - 40) < 1e-9, "erode border ramp");
// v5.1: whole-layer erosion stays 0 until the last letter snaps (no wobble on still letters)
const le = L.layerErodeExpr(2.5, 3, 60);
ok(run(le, { time: 2 }) === 0 && run(le, { time: 2.5 }) === 0, "layer erode 0 before last snap");
ok(Math.abs(run(le, { time: 3 }) - 60) < 1e-9 && run(le, { time: 2.75 }) > 0, "layer erode ramps to full");
const af = L.ashFillExpr(2, 1, [0.8, 0, 0], [0.5, 0.5, 0.5]);
ok(JSON.stringify(run(af, { time: 1 })) === "[0.8,0,0,1]" && Math.abs(run(af, { time: 3 })[1] - 0.5) < 1e-9, "ash fill colour cools");
ok(run(L.shineGlowExpr(1, 0.5, 0, 3), { time: 0.5 }) === 0 && run(L.shineGlowExpr(1, 0.5, 0, 3), { time: 1.25 }) > 2.9, "shine glow follows sweep");
ok(run(L.neonGlowExpr(2), { time: 0.3 }) > 1.4, "neon hum");
console.log("ALL " + n + " EXPRESSION TESTS PASSED");
