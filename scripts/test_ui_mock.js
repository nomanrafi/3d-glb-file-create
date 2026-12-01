// Mock-ScriptUI smoke test: builds the panel in Node, then exercises edit -> undo -> redo -> reset.
// Run: node scripts/test_ui_mock.js   (no After Effects needed)
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(__dirname + '/../after-effects/KineticText_invideoStyle.jsx', 'utf8');
const store = {}; const cmds = []; let fail = 0;
function ok(c, m) { if (c) console.log('PASS ' + m); else { fail++; console.log('FAIL ' + m); } }
const all = [];
function Ctl(type, a, b, c) { this.props = c || {};
  this.type = type; this.children = []; this.preferredSize = {}; this.minimumSize = {}; this.graphics = { font: {}, newPen() {}, newBrush() {}, foregroundColor: null, PenType: {}, BrushType: {} }; this.layout = { layout() {}, resize() {} };
  this.text = (type === 'edittext' || type === 'statictext' || type === 'button' || type === 'checkbox' || type === 'tab') ? (b === undefined ? '' : String(b)) : '';
  this.value = false; this.enabled = true; this.listeners = {};
  if (type === 'dropdownlist') { this.items = (b || []).map((t, i) => ({ text: t, index: i })); this._sel = this.items[0] || null; }
  all.push(this);
}
Ctl.prototype.add = function (type, a, b, c) { const k = new Ctl(type, a, b, c); k.parent = this; this.children.push(k); return k; };
Ctl.prototype.addEventListener = function (n, f) { this.listeners[n] = f; };
Object.defineProperty(Ctl.prototype, 'selection', {
  get() { return this.type === 'dropdownlist' ? this._sel : this._tsel; },
  set(v) { if (this.type === 'dropdownlist') this._sel = (typeof v === 'number') ? this.items[v] : v; else this._tsel = v; }
});
function Window(t, n) { Ctl.call(this, 'window'); } Window.prototype = Object.create(Ctl.prototype);
Window.prototype.center = function () {}; Window.prototype.show = function () {};
function Panel() {} function CompItem() {}
const app = {
  settings: { haveSetting: (s, k) => (s + '|' + k) in store, getSetting: (s, k) => store[s + '|' + k], saveSetting: (s, k, v) => { store[s + '|' + k] = v; } },
  executeCommand: id => cmds.push(id), beginUndoGroup() {}, endUndoGroup() {}, project: { activeItem: null },
  findMenuCommandId: () => 0
};
const ctx = { app, Window, Panel, CompItem, alert: m => console.log('ALERT', m), confirm: () => true, $: { writeln() {} } };
ctx.this = ctx; vm.createContext(ctx);
try { vm.runInContext(src, ctx, { filename: 'k.jsx' }); ok(true, 'panel builds without error'); }
catch (e) { ok(false, 'panel build threw: ' + e.stack); process.exit(1); }
const btn = l => all.find(c => c.type === 'button' && c.text.indexOf(l) === 0);
const lbl = l => { const s = all.find(c => c.type === 'statictext' && c.text === l); let n = s && s.parent.children[s.parent.children.indexOf(s) + 1]; if (n && n.isNumBox) n = n.children.find(c => c.type === 'edittext'); return n; };
const bUndo = btn('Undo'), bRedo = btn('Redo'), bReset = btn('Reset'), bGo = all.find(c => c.type === 'button' && /CREATE/i.test(c.text));
ok(bUndo && bRedo && bReset, 'Undo / Redo / Reset buttons exist');
const tabNames = all.filter(c => c.type === 'tab').map(c => c.text); console.log('tabs:', tabNames.join(', '));
ok(tabNames.includes('Shake'), 'Shake tab exists');
const shO = lbl('Shadow opacity %'); ok(shO && shO.text === '35', 'shadow opacity default 35');
shO.text = '70'; shO.onChange(); ok(store['KineticText_invideoStyle|shO'] === '70' || Object.values(store).includes('70'), 'edit saved to settings');
bUndo.onClick(); ok(shO.text === '35', 'undo restores 35');
bRedo.onClick(); ok(shO.text === '70', 'redo re-applies 70');
const shM = all.find(c => c.type === 'dropdownlist' && c.items[0] && c.items[0].text === 'Smooth along curve');
shM.selection = 1; shM.onChange();
bReset.onClick(); ok(shO.text === '35' && shM.selection.index === 0, 'reset restores defaults');
bUndo.onClick(); ok(shO.text === '70' && shM.selection.index === 1, 'undo after reset restores user settings');
// keyboard Ctrl+Z
const p = all[0]; const kd = p.listeners.keydown; ok(!!kd, 'keydown handler installed');
kd({ ctrlKey: true, keyName: 'Z', preventDefault() {} }); ok(shM.selection.index === 0, 'Ctrl+Z undoes dropdown change');
// v6: panel Undo is PANEL-ONLY -> never calls AE Edit>Undo (16), even with empty history
for (let i = 0; i < 10; i++) bUndo.onClick(); ok(!cmds.includes(16), 'v6: empty history does NOT forward to AE Undo');
ok(tabNames.includes('Curve'), 'v6: Curve tab exists');
const et = all.find(c => c.type === 'edittext' && c.preferredSize && c.preferredSize[1] === 130);
// tag helper
const addB = all.filter(c => c.type === 'button' && c.text === 'Add to box'); ok(addB.length === 5, 'v6: 5 tag helper rows');
const tIn = addB[0].parent.children.find(c => c.type === 'edittext'); et.text = 'Hello'; tIn.text = 'Sample'; addB[0].onClick();
ok(/\*Sample\*/.test(et.text), 'v6: Add to box inserts *Sample* -> ' + JSON.stringify(et.text));
// random script box
const rB = btn('Randomize + replace'); const rIn = rB.parent.parent.children.find(c => c.type === 'edittext');
rIn.text = 'This is a whole video script. It has two sentences!'; rB.onClick();
const words = et.text.replace(/[*!_#]/g, ' ').split(/\s+/).filter(Boolean);
ok(words.length === 10, 'v6: randomize keeps all 10 words -> ' + JSON.stringify(et.text));
// spinner
const fw = lbl('Frames / word'); const up = fw.parent.children.find(c => c.type === 'group').children[0];
up.onClick(); ok(fw.text === '7', 'v6: spinner up 6 -> 7');
fw.listeners.keydown({ keyName: 'Down', shiftKey: true, preventDefault() {} }); ok(fw.text === '-3', 'v6: Shift+Down = -10');
fw.listeners.mousewheel && fw.listeners.mousewheel({ wheelDelta: 120 }); ok(fw.text === '-2', 'v6: mouse wheel up = +1');
// v6.4: arrows INSIDE the bordered number box + drag scrub
ok(fw.parent.isNumBox && fw.props && fw.props.borderless, 'v6.4: field is borderless and sits inside the bordered box');
ok(fw.parent.children.some(c => c.type === 'group' && c.children.length === 2), 'v6.4: up/down arrows are inside the same box');
const au = fw.parent.children.find(c => c.type === 'group').children[0]; fw.text = '0';
au.listeners.mousedown({ screenY: 100 }); ok(fw.text === '1', 'v6.4: press arrow = +1');
au.listeners.mousemove({ screenY: 80 }); ok(fw.text === '6', 'v6.4: drag up 20px on arrow = +5');
au.listeners.mouseup({}); au.listeners.mousemove({ screenY: 0 }); ok(fw.text === '6', 'v6.4: no change after mouseup');
const fwL = all.find(c => c.type === 'statictext' && c.text === 'Frames / word');
fwL.listeners.mousedown({ screenX: 10 }); fwL.listeners.mousemove({ screenX: 50 }); fwL.listeners.mouseup({}); ok(fw.text === '16', 'v6.4: drag label right 40px = +10');
const dsc = lbl('CC dust size %'); ok(dsc && dsc.text === '100', 'v6.4: CC dust size % control (default 100)');
// colour swatch
ctx.$.colorPicker = () => 0x00FF00; const sw = all.find(c => c.type === 'button' && c.helpTip === 'Click to pick a colour');
ok(!!sw, 'v6: colour swatch exists'); const hx = sw.parent.children.find(c => c.type === 'edittext'); sw.onClick();
ok(hx.text === '#00FF00', 'v6: colour picker writes hex ' + hx.text);
// v6.2: keep line breaks in random script box
const kc = all.find(c => c.type === 'checkbox' && /Keep my line breaks/.test(c.text)); ok(!!kc, 'v6.2: keep-line-breaks checkbox exists');
kc.value = true; rIn.text = 'Line one here\nsecond line\n\nnew scene now'; rB.onClick();
const L2 = et.text.split('\n'); ok(L2.length === 4 && L2[2] === '' && L2[0].replace(/[*!_#]/g, '').trim() === 'Line one here', 'v6.2: line breaks kept -> ' + JSON.stringify(et.text));
kc.value = false;
// v6.2: visual curve gallery tiles
const tiles = all.filter(c => c.type === 'group' && c.kIdx !== undefined && c.listeners.mousedown);
const dCv = lbl('Curve shape'); ok(tiles.length === dCv.items.length, 'v6.2: one gallery tile per curve shape + Random (' + tiles.length + ')');
tiles[3].listeners.mousedown({ target: tiles[3] }); ok(dCv.selection.index === 3, 'v6.2: click tile 3 selects shape 3');
tiles[tiles.length - 1].listeners.mousedown({ target: tiles[tiles.length - 1] }); ok(dCv.selection.index === tiles.length - 1, 'v6.2: click last tile selects Random');
tiles.forEach(t => { try { t.size = [46, 32]; t.graphics.rectPath = () => {}; t.graphics.newPath = () => {}; t.graphics.fillPath = () => {}; t.graphics.strokePath = () => {}; t.graphics.moveTo = () => {}; t.graphics.lineTo = () => {}; t.onDraw.call(t); } catch (e) { ok(false, 'tile draw threw ' + e); } });
ok(true, 'v6.2: all gallery tiles draw without error');
// v6.2: particle engine dropdown
const eng = lbl('Particle engine'); ok(eng && eng.items.length === 3, 'v6.2: Particle engine dropdown (3 options)');
// CREATE with no comp should not crash
if (bGo) { try { bGo.onClick(); ok(true, 'CREATE without comp handled'); } catch (e) { ok(false, 'CREATE threw ' + e); } }
console.log(fail ? fail + ' FAILED' : 'ALL UI MOCK TESTS PASSED'); process.exit(fail ? 1 : 0);
