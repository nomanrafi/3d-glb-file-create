// v6.2: mock test for addCCParticles() (CC Particle World dust). Run: node scripts/test_ccdust.js
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/../after-effects/KineticText_invideoStyle.jsx', 'utf8');
const st = src.indexOf('function addCCParticles'), en = src.indexOf('/* v4: Digital glitch-out exit');
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
function Prop(n) { this.n = n; this.v = null; this.keys = []; this.kids = {}; }
Prop.prototype.setValue = function (v) { this.v = v; };
Prop.prototype.setValueAtTime = function (t, v) { this.keys.push([t, v]); };
Object.defineProperty(Prop.prototype, 'numKeys', { get() { return this.keys.length; } });
Prop.prototype.setInterpolationTypeAtKey = function () {};
Prop.prototype.property = function (n) { return this.kids[n] || (this.kids[n] = new Prop(n)); };
function mk(can) {
  const removed = { v: false }, fx = new Prop('fx');
  const sl = { removed, fx, property(n) { if (n === 'ADBE Effect Parade') return { canAddProperty: () => can, addProperty: () => fx }; return new Prop(n); },
    remove() { removed.v = true; }, moveBefore() {} };
  const comp = { width: 1920, height: 1080, pixelAspect: 1, layers: { addSolid: () => sl } };
  return { sl, comp };
}
const KeyframeInterpolationType = { HOLD: 1 };
const f = new Function('KeyframeInterpolationType', src.slice(st, en) + '; return addCCParticles;')(KeyframeInterpolationType);
const l = { inPoint: 0, sourceRectAtTime: () => ({ left: -200, top: -60, width: 400, height: 80 }) };
const S = { dustLife: 30, dustCount: 150, dustInt: 200, windAmt: 40, dustTurb: 40, dustSizeMin: 1, dustSizeMax: 4, red: [1, 0, 0], ashColor: [0.5, 0.5, 0.5] };
const a = mk(true), r = f(a.comp, l, { text: 'Hi', style: 'red' }, S, 2, 1.2, 1 / 30, [1, -0.5], { spread: 0.6, cd: 0.5 });
ok(r === a.sl, 'returns solid when CC Particle World exists');
const br = a.sl.fx.kids['Birth Rate']; ok(br && br.keys.length === 4 && br.keys[1][1] === 6, 'birth rate keyed on/off, intensity 200% -> 6');
ok(a.sl.fx.kids['Particle'].kids['Birth Color'].v[0] === 1, 'birth colour = letter red');
ok(Math.abs(a.sl.fx.kids['Producer'].kids['Radius X'].v - 200 / 1920) < 1e-9, 'producer radius from text width');
ok(a.sl.parent === l, 'parented to text layer');
const S2 = Object.assign({}, S, { dustCCSize: 250 }), c2 = mk(true); c2.sl.fx.kids = {}; f(c2.comp, l, { text: 'Hi', style: 'red' }, S2, 2, 1.2, 1 / 30, [1, -0.5], { spread: 0.6, cd: 0.5 });
const bs = c2.sl.fx.kids['Particle'].kids['Birth Size'];
ok(/KT Dust Size %/.test(bs.expression || '') && /KT Dust Size %/.test(c2.sl.fx.kids['Particle'].kids['Death Size'].expression || ''), 'v6.4: Birth/Death Size driven by KT Dust Size % slider');
ok(c2.sl.fx.kids['1'] && c2.sl.fx.kids['1'].v === 250, 'v6.4: slider value = CC dust size % (250)');
const b = mk(false), r2 = f(b.comp, l, { text: 'Hi', style: 'red' }, S, 2, 1.2, 1 / 30, [1, -0.5], { spread: 0.6, cd: 0.5 });
ok(r2 === null && b.sl.removed.v, 'missing effect -> null + temp solid removed (caller falls back to grains)');
console.log(fail ? fail + ' FAILED' : 'ALL CC DUST TESTS PASSED'); process.exit(fail ? 1 : 0);
