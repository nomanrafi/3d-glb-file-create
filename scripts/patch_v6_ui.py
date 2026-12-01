# One-off patch (Session #15): v6 UI (Curve tab + preview), dust size/intensity, panel-only undo,
# colour swatches, number spinners, tag helper, inline marks, random script box.
import re, sys
P = "after-effects/KineticText_invideoStyle.jsx"
s = open(P, encoding="utf-8").read()
def rep(old, new, cnt=1):
    global s
    if s.count(old) < 1: sys.exit("NOT FOUND: " + old[:80])
    s = s.replace(old, new, cnt)

rep('var SCRIPT = "Kinetic Text (invideo style) v5.1";', 'var SCRIPT = "Kinetic Text (invideo style) v6";')

# ---- inline marks parser ----
rep('''    function parseText(txt) {''', '''    /* v6: split one line into segments so marks can sit ANYWHERE in a line ("I am *Sample* now" -> 3 layers). */
    function splitMarks(s) {
        var re = /\\*[^*]+\\*|![^!]+!|_[^_]+_|#[^#]+#/g, out = [], last = 0, m, t;
        while ((m = re.exec(s)) !== null) {
            t = trim(s.substring(last, m.index)); if (t) { out.push(t); }
            out.push(m[0]); last = m.index + m[0].length;
        }
        t = trim(s.substring(last)); if (t) { out.push(t); }
        return out.length ? out : [s];
    }
    function rgbHex(n) { return "#" + ("000000" + (n & 0xFFFFFF).toString(16).toUpperCase()).slice(-6); }
    function hexInt(h) { var c = hexToRGB(h); return (Math.round(c[0] * 255) << 16) | (Math.round(c[1] * 255) << 8) | Math.round(c[2] * 255); }
    /* v6: wrap a word/phrase with the marks of a text type (marks inside the text are removed first) */
    var MARKS = { red: ["*", "*"], big: ["!", "!"], outline: ["_", "_"], fly: ["#", "#"], plain: ["", ""] };
    function markText(type, t) {
        t = trim(String(t).replace(/[*!_#]/g, "")); if (!t) { return ""; }
        var m = MARKS[type] || MARKS.plain; return m[0] + t + m[1];
    }
    /* v6 RANDOM SCRIPT: every word gets a random text type; one word per line, 2-3 words per scene,
       a new scene starts after a sentence end (. ! ? or Bangla danda). */
    function randomizeScript(src) {
        var w = String(src).split(/\\s+/), out = [], sc = [], lim = 2 + Math.floor(Math.random() * 2), i;
        var TY = ["plain", "plain", "red", "red", "big", "outline", "fly"], last = "";
        for (i = 0; i < w.length; i++) {
            if (!w[i]) { continue; }
            var end = /[.!?\\u0964]["')\\]]*$/.test(w[i]), ty;
            do { ty = TY[Math.floor(Math.random() * TY.length)]; } while (ty === last && ty !== "plain" && Math.random() < 0.7);
            var t = markText(ty, w[i].replace(/[\\[\\]]/g, ""));
            if (t) { sc.push(t); last = ty; }
            if (sc.length && (end || sc.length >= lim)) { out.push(sc.join("\\n")); sc = []; lim = 2 + Math.floor(Math.random() * 2); }
        }
        if (sc.length) { out.push(sc.join("\\n")); }
        return out.join("\\n\\n");
    }
    function parseText(txt) {''')
rep('''            st = "white";
            if ((m = s.match(/^\\*(.+)\\*$/))) { st = "red"; s = m[1]; }
            else if ((m = s.match(/^!(.+)!$/))) { st = "big"; s = m[1]; }
            else if ((m = s.match(/^_(.+)_$/))) { st = "outline"; s = m[1]; }
            else if ((m = s.match(/^#(.+)#$/))) { st = "fly"; s = m[1]; }
            s = trim(s);
            if (!s) { continue; }
            cur.push({ text: s, style: st, words: s.split(/\\s+/), times: [], tagD: D, tagC: C });
        }''', '''            var segs = splitMarks(s), si;
            for (si = 0; si < segs.length; si++) {
                s = segs[si]; st = "white";
                if ((m = s.match(/^\\*(.+)\\*$/))) { st = "red"; s = m[1]; }
                else if ((m = s.match(/^!(.+)!$/))) { st = "big"; s = m[1]; }
                else if ((m = s.match(/^_(.+)_$/))) { st = "outline"; s = m[1]; }
                else if ((m = s.match(/^#(.+)#$/))) { st = "fly"; s = m[1]; }
                s = trim(s);
                if (!s) { continue; }
                cur.push({ text: s, style: st, words: s.split(/\\s+/), times: [], tagD: D, tagC: C });
            }
        }''')

# ---- dust: particle size + intensity ----
rep('''        var seed = Math.floor(rnd(1, 99999)), order = dustOrder(S, wind), z = line.size;''',
    '''        var seed = Math.floor(rnd(1, 99999)), order = dustOrder(S, wind), z = line.size;
        var K = Math.max(0.1, (S.dustInt || 100) / 100), EA = S.erodeAmt * K;   // v6: intensity scales the erosion''')
body_start = s.index("function addDust(")
body_end = s.index("function addAshParticles(")
body = s[body_start:body_end].replace("S.erodeAmt", "EA").replace("var K = Math.max(0.1, (S.dustInt || 100) / 100), EA = EA * K;", "")
body = body.replace("EA = EA * K", "EA = S.erodeAmt * K")
body = body.replace('addAnimProp(l, di, "ADBE Text Scale 3D", [70, 70, 100]);',
                    'var ks = Math.max(0, 70 / K); addAnimProp(l, di, "ADBE Text Scale 3D", [ks, ks, 100]);   // v6: more intensity = letters shrink to grains')
s = s[:body_start] + body + s[body_end:]
rep('''n = Math.round(S.dustCount), k;''', '''n = Math.min(1500, Math.round(S.dustCount * (S.dustInt || 100) / 100)), k;   // v6: intensity = more grains''')
rep('''                var w = Math.max(1.5, z * rnd(0.012, 0.045));   // v5: bigger grains''',
    '''                var w = Math.max(0.5, rnd(S.dustSizeMin || 1, Math.max(S.dustSizeMin || 1, S.dustSizeMax || 4)));   // v6: user particle size (px)''')

# ---- UI: row() with spinners + colour swatches ----
rep('''        function row(parent, label, k, def, w) {
            var g = parent.add("group"); g.alignChildren = ["left", "center"]; g.spacing = 4;
            var s = g.add("statictext", undefined, label); s.preferredSize.width = 120;
            var e = g.add("edittext", undefined, def); e.preferredSize.width = w || 60;
            return reg(e, k, def, "e");
        }''', '''        var REDRAW = [];   // v6: custom-drawn controls (colour swatches, curve preview) repainted after undo/reset
        function redrawAll() { for (var i = 0; i < REDRAW.length; i++) { try { REDRAW[i].hide(); REDRAW[i].show(); } catch (e) {} } }
        /* v6 NUMBER SPINNER: small up/down buttons flush right of the field + Up/Down keys (Shift = x10)
           + mouse wheel (only if the AE host fires a "mousewheel" event; harmless otherwise). */
        function spin(e, def) {
            var dec = String(def).indexOf(".") >= 0, st = dec ? (Math.abs(num(def, 1)) < 1 ? 0.05 : 0.1) : 1;
            var bg = e.parent.add("group"); bg.orientation = "column"; bg.spacing = 0; bg.margins = 0;
            var bu = bg.add("button", undefined, "\\u25B2"), bd = bg.add("button", undefined, "\\u25BC");
            bu.preferredSize = [18, 11]; bd.preferredSize = [18, 11]; bu.helpTip = bd.helpTip = "Up/Down keys or mouse wheel (Shift = x10)";
            function bump(k) {
                var v = num(e.text, num(def, 0)) + k * st;
                e.text = dec ? String(Math.round(v * 1000) / 1000) : String(Math.round(v));
                onEdit();
            }
            bu.onClick = function () { bump(1); }; bd.onClick = function () { bump(-1); };
            try {
                e.addEventListener("keydown", function (ev) {
                    var kn = String(ev.keyName || "");
                    if (kn === "Up" || kn === "Down") { bump((kn === "Up" ? 1 : -1) * (ev.shiftKey ? 10 : 1)); try { ev.preventDefault(); } catch (x) {} }
                });
                e.addEventListener("mousewheel", function (ev) {
                    var d = ev.wheelDelta || -(ev.detail || 0) || 0; if (d) { bump((d > 0 ? 1 : -1) * (ev.shiftKey ? 10 : 1)); }
                });
            } catch (x2) {}
            return e;
        }
        /* v6 COLOUR SWATCH: shows the current colour, click = AE colour picker ($.colorPicker); hex stays editable. */
        function swatch(e) {
            var b = e.parent.add("button", undefined, ""); b.preferredSize = [24, 20]; b.helpTip = "Click to pick a colour";
            b.onDraw = function () {
                try {
                    var g = this.graphics, c = hexToRGB(e.text), W = this.size[0], H = this.size[1];
                    g.newPath(); g.rectPath(0, 0, W, H); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [c[0], c[1], c[2], 1]));
                    g.newPath(); g.rectPath(0, 0, W, H); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, [0.6, 0.6, 0.6, 1], 1));
                } catch (x) {}
            };
            b.onClick = function () {
                var r = -1;
                try { r = $.colorPicker(hexInt(e.text)); } catch (x) {}
                if (r >= 0) { e.text = rgbHex(r); onEdit(); redrawAll(); }
            };
            var oc = e.onChange; e.onChange = function () { if (oc) { oc(); } redrawAll(); };
            REDRAW.push(b);
            return e;
        }
        function row(parent, label, k, def, w) {
            var g = parent.add("group"); g.alignChildren = ["left", "center"]; g.spacing = 4;
            var s = g.add("statictext", undefined, label); s.preferredSize.width = 120;
            var e = g.add("edittext", undefined, def); e.preferredSize.width = w || 60;
            reg(e, k, def, "e");
            return /^#/.test(String(def)) ? swatch(e) : spin(e, def);
        }''')

# ---- Text tab: tag helper + random script box ----
rep('''        et.alignment = ["fill", "fill"]; et.preferredSize = [280, 170]; et.minimumSize = [150, 60];
        tT.add("statictext", undefined, "*red*  !BIG white!  _outline_  #FLY letters#  plain = small");''',
'''        et.alignment = ["fill", "fill"]; et.preferredSize = [280, 130]; et.minimumSize = [150, 60];
        tT.add("statictext", undefined, "*red*  !BIG white!  _outline_  #FLY letters#  plain = small");
        /* v6 TAG HELPER: type a word, press "Add to box" -> inserted WITH its marks at the cursor of the main box
           (ScriptUI edittext.textselection = insert at caret); if the host gives no caret, it is added at the end. */
        function insertAtCursor(txt) {
            var before = et.text;
            try { et.active = true; et.textselection = txt; } catch (x) {}
            if (et.text === before) { et.text = before + ((before && !/\\s$/.test(before)) ? " " : "") + txt; }
            onEdit();
        }
        var pTag = tT.add("panel", undefined, "Add text with marks (inserted at the cursor)");
        pTag.alignChildren = ["fill", "top"]; pTag.spacing = 2; pTag.margins = [6, 12, 6, 6];
        function tagRow(lbl, type) {
            var g = pTag.add("group"); g.alignChildren = ["left", "center"]; g.spacing = 4;
            g.add("statictext", undefined, lbl).preferredSize.width = 78;
            var e = g.add("edittext", undefined, ""); e.preferredSize.width = 130; e.alignment = ["fill", "center"];
            var b = g.add("button", undefined, "Add to box"); b.preferredSize = [78, 22];
            b.onClick = function () { var t = markText(type, e.text); if (t) { insertAtCursor(" " + t + " "); e.text = ""; } };
            return e;
        }
        tagRow("*red*", "red"); tagRow("!BIG white!", "big"); tagRow("_outline_", "outline");
        tagRow("#FLY#", "fly"); tagRow("plain (small)", "plain");
        // v6 RANDOM SCRIPT BOX: paste the whole video script -> random text type for every word
        var pRnd = tT.add("panel", undefined, "Random: paste the whole script");
        pRnd.alignChildren = ["fill", "top"]; pRnd.spacing = 2; pRnd.margins = [6, 12, 6, 6];
        var eRnd = pRnd.add("edittext", undefined, "", { multiline: true, scrolling: true, wantReturn: true });
        eRnd.preferredSize = [280, 60];
        var gRb = pRnd.add("group"); gRb.spacing = 4;
        var bRndAdd = gRb.add("button", undefined, "Randomize + add to main box");
        var bRndRep = gRb.add("button", undefined, "Randomize + replace");
        bRndAdd.onClick = function () { var r = randomizeScript(eRnd.text); if (r) { insertAtCursor((et.text ? "\\n\\n" : "") + r + "\\n"); } };
        bRndRep.onClick = function () { var r = randomizeScript(eRnd.text); if (r) { et.text = r; onEdit(); } };''')

# spinners on inline edittexts in Options / Flash
for v, d in [("eTk", "120"), ("eTkF", "6"), ("eFyF", "3"), ("eFyS", "300"), ("ePxF", "6")]:
    pat = re.compile(r"(var " + v + r" = reg\([^\n]*?\); " + v + r"\.preferredSize\.width = \d+;)")
    if not pat.search(s): sys.exit("inline not found " + v)
    s = pat.sub(lambda m: m.group(1) + ' spin(' + v + ', "' + d + '");', s, 1)

# ---- Curve tab (after Motion tab) ----
rep('''        // ---- TAB 7b : Shake''', '''        // ---- TAB 7a : Curve (v6 curve shape library + per-character travel) ----
        var tC = tab("Curve");
        // index CURVES.length = Random (shuffled bag: a different shape for every word / line)
        var dCv = dd(tC, "Curve shape", curveNames().concat(["R  Random (different per word)"]), "curveShape", "0");
        var pv = tC.add("group"); pv.preferredSize = [300, 90]; pv.alignment = ["fill", "top"];
        var stCv = tC.add("statictext", undefined, "Preview: comes from the LEFT (mirrored for other sides)");
        var dFl = dd(tC, "Curve flip", ["Normal", "Mirrored (upside down)", "Random"], "curveFlip", "0");
        var eCL = row(tC, "Travel length % of W", "curveLen", "45");
        var eCB = row(tC, "Curve bend %", "curveBend", "100");
        var dCT = dd(tC, "What travels", ["Whole word follows curve", "Each character follows curve"], "curveTarget", "0");
        var eCS = row(tC, "Char stagger (frames)", "curveStag", "1");
        tC.add("statictext", undefined, "(0 = use the letter reveal timing)");
        var eCK = row(tC, "Along-curve shake % size", "curveShake", "15");
        var eCR = row(tC, "Rotate along curve %", "curveRot", "100");
        var dST = dd(tC, "Shake target", ["Each character (same curve)", "Whole word"], "shakeTarget", "0");
        tC.add("statictext", undefined, "Per line: [C3] = shape 3, [CR] = random   e.g. [C5][L]*ever*");
        function drawCurvePreview(gp) {
            try {
                var g = gp.graphics, W = gp.size[0], H = gp.size[1];
                g.newPath(); g.rectPath(0, 0, W, H); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [0.13, 0.13, 0.13, 1]));
                var idx = dCv.selection ? dCv.selection.index : 0, list = idx >= CURVES.length ? [1, 3, 5, 9, 12] : [idx];
                var fl = (dFl.selection && dFl.selection.index === 1) ? -1 : 1, bend = num(eCB.text, 100) / 100, li, i;
                for (li = 0; li < list.length; li++) {
                    var ci = list[li], P = (ci === 0 ? classicPts({ A: 40, dir: -1, R: 100, arc: fl, ax: 0 }, 33)
                                                    : curvePoints(ci, { ax: 0, dir: -1 }, fl, 100, bend, 33)).P;
                    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
                    for (i = 0; i < P.length; i++) { x0 = Math.min(x0, P[i][0]); x1 = Math.max(x1, P[i][0]); y0 = Math.min(y0, P[i][1]); y1 = Math.max(y1, P[i][1]); }
                    var sc = Math.min((W - 40) / Math.max(1, x1 - x0), (H - 20) / Math.max(1, y1 - y0));
                    var ox = 20 - x0 * sc, oy = H / 2 - (y0 + y1) / 2 * sc;
                    var pen = g.newPen(g.PenType.SOLID_COLOR, list.length > 1 ? [0.55 + 0.1 * li, 0.3, 0.3, 1] : [0.9, 0.12, 0.12, 1], 2);
                    g.newPath(); g.moveTo(ox + P[0][0] * sc, oy + P[0][1] * sc);
                    for (i = 1; i < P.length; i++) { g.lineTo(ox + P[i][0] * sc, oy + P[i][1] * sc); }
                    g.strokePath(pen);
                    // arrow head at the landing point (direction of the last segment)
                    var a = P[P.length - 2], b = P[P.length - 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), ex = ox + b[0] * sc, ey = oy + b[1] * sc;
                    g.newPath(); g.moveTo(ex - 9 * Math.cos(ang - 0.45), ey - 9 * Math.sin(ang - 0.45)); g.lineTo(ex, ey);
                    g.lineTo(ex - 9 * Math.cos(ang + 0.45), ey - 9 * Math.sin(ang + 0.45)); g.strokePath(pen);
                }
            } catch (x) {}
        }
        pv.onDraw = function () { drawCurvePreview(this); };
        REDRAW.push(pv);
        (function () {
            var hook = function (c) { var oc = c.onChange; c.onChange = function () { if (oc) { oc(); } redrawAll(); updCv(); }; };
            hook(dCv); hook(dFl); hook(eCB);
        })();
        function updCv() {
            try {
                var i = dCv.selection ? dCv.selection.index : 0;
                stCv.text = i >= CURVES.length ? "Random: every word gets a different shape (no repeats)" : "Preview: comes from the LEFT (mirrored for other sides)";
            } catch (x) {}
        }

        // ---- TAB 7b : Shake''')

# ---- Outro: particle size + intensity ----
rep('''        var eAshN = row(tX, "Flakes per line", "ashN", "80");''', '''        var eAshN = row(tX, "Flakes per line", "ashN", "150");
        var eDsMin = row(tX, "Particle size min (px)", "dsMin", "1");
        var eDsMax = row(tX, "Particle size max (px)", "dsMax", "4");
        var eDsI = row(tX, "Dust intensity %", "dsInt", "100");''')

# ---- panel-only undo ----
s = s[:s.index("        /* ---- v5 UNDO / REDO ----")] + '''        /* ---- v6 UNDO / REDO = PANEL SETTINGS ONLY ----
           The user asked: Undo must NEVER remove the created animation layers. So the panel keeps its own history
           of setting snapshots and NEVER calls AE Edit > Undo (v5 forwarded to AE command 16 -> removed the build).
           To remove a build use AE's own Edit > Undo (click the comp first so AE has the keyboard focus). */
        var hist = [], redo = [], MAXH = 100;''' + s[s.index("        function snap() {"):] if False else s
old_hdr_start = s.index("        /* ---- v5 UNDO / REDO ----")
old_hdr_end = s.index("        var hist = [], redo = [], MAXH = 100;")
s = s[:old_hdr_start] + '''        /* ---- v6 UNDO / REDO = PANEL SETTINGS ONLY ----
           The user asked: Undo must NEVER remove the created animation layers. The panel keeps its own history of
           setting snapshots and NEVER calls AE Edit > Undo (v5 forwarded to AE command 16 -> removed the build).
           To remove a build use AE's own Edit > Undo (click the comp first so AE has the keyboard focus). */
''' + s[old_hdr_end:]
rep('''        function aeCmd(id) { try { app.executeCommand(id); } catch (e) {} }
        function doUndo() {
            onEdit();   // commit a field that was typed in but not yet confirmed
            if (!hist.length) { aeCmd(16); return; }
            var h = hist.pop();
            if (h.t === "ae") { aeCmd(16); redo.push(h); }
            else { redo.push({ t: "ui", s: cur }); cur = h.s; applySnap(cur); saveAll(); }
            updBtns();
        }
        function doRedo() {
            if (!redo.length) { aeCmd(2035); return; }
            var h = redo.pop();
            if (h.t === "ae") { aeCmd(2035); hist.push(h); }
            else { hist.push({ t: "ui", s: cur }); cur = h.s; applySnap(cur); saveAll(); }
            updBtns();
        }''', '''        function doUndo() {
            onEdit();   // commit a field that was typed in but not yet confirmed
            if (!hist.length) { return; }   // v6: nothing to undo in the panel -> do nothing (never AE undo)
            var h = hist.pop();
            redo.push({ t: "ui", s: cur }); cur = h.s; applySnap(cur); saveAll();
            updBtns();
        }
        function doRedo() {
            if (!redo.length) { return; }
            var h = redo.pop();
            hist.push({ t: "ui", s: cur }); cur = h.s; applySnap(cur); saveAll();
            updBtns();
        }''')
rep('''            finally { busy = false; }
        }''', '''            finally { busy = false; }
            redrawAll(); try { updCv(); } catch (x) {}
        }''')
rep('''bUndo.enabled = true; bRedo.enabled = redo.length > 0;''', '''bUndo.enabled = hist.length > 0; bRedo.enabled = redo.length > 0;''')
rep('''var bUndo = gb2.add("button", undefined, "Undo (Ctrl+Z)");
        var bRedo = gb2.add("button", undefined, "Redo (Ctrl+Y)");''', '''var bUndo = gb2.add("button", undefined, "Undo setting");
        var bRedo = gb2.add("button", undefined, "Redo setting");
        bUndo.helpTip = "Undo the last PANEL setting change only (Ctrl+Z in the panel). Never removes created layers.";''')
rep('''            if (built) { hist.push({ t: "ae" }); redo = []; updBtns(); }
''', '''            // v6: no history entry for a build -> panel Undo never touches the created layers
''')
rep('''busy = false; cur = snap(); updBtns();''', '''busy = false; cur = snap(); updBtns(); updCv();''')

# ---- S keys ----
rep('''shineAmt: num(eShnA.text, 100), shineWidth: Math.max(0.05, num(eShnW.text, 0.25)), neonAmt: num(eNeoA.text, 100)
            };''', '''shineAmt: num(eShnA.text, 100), shineWidth: Math.max(0.05, num(eShnW.text, 0.25)), neonAmt: num(eNeoA.text, 100),
                // v6
                curveShape: (dCv.selection && dCv.selection.index < CURVES.length) ? dCv.selection.index : -1,
                curveFlip: dFl.selection ? dFl.selection.index : 0, curveLen: Math.max(1, num(eCL.text, 45)),
                curveBend: num(eCB.text, 100), curveTarget: dCT.selection ? dCT.selection.index : 0,
                curveStag: Math.max(0, num(eCS.text, 1)), curveShake: Math.max(0, num(eCK.text, 15)),
                curveRot: num(eCR.text, 100), shakeTarget: dST.selection ? dST.selection.index : 0,
                curveBag: [], lastCurve: -1,
                dustSizeMin: Math.max(0.3, num(eDsMin.text, 1)), dustSizeMax: Math.max(0.3, num(eDsMax.text, 4)),
                dustInt: Math.max(10, Math.min(1000, num(eDsI.text, 100)))
            };''')
rep('''dustCount: Math.max(0, Math.min(400, num(eAshN.text, 80)))''', '''dustCount: Math.max(0, Math.min(600, num(eAshN.text, 150)))''')
open(P, "w", encoding="utf-8").write(s)
print("patched OK")
