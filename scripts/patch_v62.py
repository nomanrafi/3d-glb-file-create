# Session #19: applies TASK 6 (v6.2) fixes to after-effects/KineticText_invideoStyle.jsx. Idempotent-ish: run once.
p = 'after-effects/KineticText_invideoStyle.jsx'
s = open(p, encoding='utf-8').read()
def rep(old, new):
    global s
    assert s.count(old) == 1, ('anchor not unique/missing', old[:60])
    s = s.replace(old, new)

# ---- T6.2 randomizeScript(src, keepLines) ----
rep("""    function randomizeScript(src) {
        var w = String(src).split(/\\s+/), out = [], sc = [], lim = 2 + Math.floor(Math.random() * 2), i;
        var TY = ["plain", "plain", "red", "red", "big", "outline", "fly"], last = "";""",
"""    function randomizeScript(src, keepLines) {
        var TY = ["plain", "plain", "red", "red", "big", "outline", "fly"], last = "";
        if (keepLines) {
            /* v6.2: KEEP the user's own line breaks: every source line stays one line (words keep their order,
               each word gets random marks), blank lines stay scene breaks. */
            var L = String(src).split(/\\r\\n|\\r|\\n/), res = [], li, wi;
            for (li = 0; li < L.length; li++) {
                var ws = trim(L[li]).split(/\\s+/), lineOut = [];
                for (wi = 0; wi < ws.length; wi++) {
                    if (!ws[wi]) { continue; }
                    var ty2; do { ty2 = TY[Math.floor(Math.random() * TY.length)]; } while (ty2 === last && ty2 !== "plain" && Math.random() < 0.7);
                    var t2 = markText(ty2, ws[wi].replace(/[\\[\\]]/g, ""));
                    if (t2) { lineOut.push(t2); last = ty2; }
                }
                if (lineOut.length) { res.push(lineOut.join(" ")); }
                else if (res.length && res[res.length - 1] !== "") { res.push(""); }
            }
            while (res.length && res[res.length - 1] === "") { res.pop(); }
            return res.join("\\n");
        }
        var w = String(src).split(/\\s+/), out = [], sc = [], lim = 2 + Math.floor(Math.random() * 2), i;""")
rep("""        var bRndAdd = gRb.add("button", undefined, "Randomize + add to main box");""",
"""        var cRndK = reg(pRnd.add("checkbox", undefined, "Keep my line breaks (each line stays a line)"), "rndKeep", "false", "c");   // v6.2
        var bRndAdd = gRb.add("button", undefined, "Randomize + add to main box");""")
rep("""randomizeScript(eRnd.text); if (r) { insertAtCursor(""", """randomizeScript(eRnd.text, cRndK.value); if (r) { insertAtCursor(""")
rep("""randomizeScript(eRnd.text); if (r) { et.text = r;""", """randomizeScript(eRnd.text, cRndK.value); if (r) { et.text = r;""")

# ---- T6.1 CC Particle World engine ----
rep("""    /* v4: Digital glitch-out exit:""",
"""    /* v6.2: Thanos dust with CC Particle World (built into AE). A comp-size solid parented to the text layer
       (like the grain layer) emits from the text bounds while the letters crumble; birth colour = letter colour,
       death colour = ash colour; wind = gravity vector. Returns null if the effect is missing -> caller falls back.
       NOTE: CC units are approximate (1.0 ~ layer width); tuned by reasoning, NOT verified inside AE yet. */
    function addCCParticles(comp, l, line, S, t0, od, fd, wind, di) {
        var sl = null;
        try {
            var r = l.sourceRectAtTime(Math.max(l.inPoint, t0 - fd), false);
            if (r.width <= 0) { return null; }
            var life = Math.max(4 * fd, S.dustLife * fd), W = comp.width;
            sl = comp.layers.addSolid([0, 0, 0], "KT CC Dust " + line.text, W, comp.height, comp.pixelAspect, 1);
            var ep = sl.property("ADBE Effect Parade");
            if (!ep.canAddProperty("CC Particle World")) { sl.remove(); return null; }
            var fx = ep.addProperty("CC Particle World"); fx.name = "KT CC Dust";
            sl.inPoint = Math.max(l.inPoint, t0 - fd);
            sl.outPoint = t0 + od + life + 2 * fd;
            var P = function (n) { try { return fx.property(n); } catch (e) { return null; } };
            var set = function (n, v) { try { var q = P(n); if (q) { q.setValue(v); } } catch (e) {} };
            var grp = function (g, n, v) { try { fx.property(g).property(n).setValue(v); } catch (e) {} };
            // birth rate: on only while the letters crumble (intensity % scales it)
            var br = Math.max(0.2, (S.dustCount / 150) * 3 * (S.dustInt || 100) / 100), b = P("Birth Rate");
            try {
                b.setValueAtTime(t0 - fd / 2, 0); b.setValueAtTime(t0, br);
                b.setValueAtTime(t0 + di.spread + di.cd * 0.8, br); b.setValueAtTime(t0 + di.spread + di.cd * 0.8 + fd, 0);
                for (var k = 1; k <= b.numKeys; k++) { b.setInterpolationTypeAtKey(k, KeyframeInterpolationType.HOLD); }
            } catch (eB) {}
            set("Longevity (sec)", life);
            grp("Producer", "Position X", 0); grp("Producer", "Position Y", 0); grp("Producer", "Position Z", 0);
            grp("Producer", "Radius X", Math.max(0.01, r.width / 2 / W)); grp("Producer", "Radius Y", Math.max(0.01, r.height / 2.5 / W));
            grp("Producer", "Radius Z", 0.02);
            var wa = S.windAmt / 40;
            grp("Physics", "Velocity", 0.25 * wa); grp("Physics", "Inherit Velocity %", 0);
            grp("Physics", "Gravity", 0.12 * wa); grp("Physics", "Resistance", 1.5);
            grp("Physics", "Extra", Math.min(1, S.dustTurb / 80));
            try { fx.property("Physics").property("Gravity Vector").property("Gravity X").setValue(wind[0]); } catch (eG) {}
            try { fx.property("Physics").property("Gravity Vector").property("Gravity Y").setValue(wind[1] - 0.3); } catch (eG2) {}
            var avg = ((S.dustSizeMin || 1) + (S.dustSizeMax || 4)) / 2, rel = (S.dustSizeMax || 4) / Math.max(0.3, S.dustSizeMin || 1);
            // TODO(agent): Particle Type index 8 assumed "Faded Sphere" in the CC menu - verify in AE.
            grp("Particle", "Particle Type", 8);
            grp("Particle", "Birth Size", Math.max(0.002, avg / W * 2.5)); grp("Particle", "Death Size", Math.max(0.001, avg / W * 1.2));
            grp("Particle", "Size Variation", Math.min(100, 20 * rel)); grp("Particle", "Max Opacity", 85);
            var col = line.style === "big" ? [1, 1, 1] : S.red;
            grp("Particle", "Birth Color", col); grp("Particle", "Death Color", S.ashColor);
            sl.parent = l;
            sl.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([W / 2, comp.height / 2]);
            sl.property("ADBE Transform Group").property("ADBE Position").setValue([r.left + r.width / 2, r.top + r.height / 2]);
            sl.moveBefore(l);
            return sl;
        } catch (e) { try { if (sl) { sl.remove(); } } catch (e2) {} return null; }
    }

    /* v4: Digital glitch-out exit:""")
rep("""                var ash = addAshParticles(comp, layers[i], block[i], S, info[i].xs, od, fd, info[i].wind, info[i].dInfo);
                if (ash) { extra.push(ash); }""",
"""                // v6.2 engine: 0 shape grains, 1 CC Particle World (falls back to grains if missing), 2 both
                var eng = S.dustEngine || 0, ccl = null, ash = null;
                if (eng >= 1) { ccl = addCCParticles(comp, layers[i], block[i], S, info[i].xs, od, fd, info[i].wind, info[i].dInfo); if (ccl) { extra.push(ccl); } }
                if (eng === 0 || eng === 2 || !ccl) { ash = addAshParticles(comp, layers[i], block[i], S, info[i].xs, od, fd, info[i].wind, info[i].dInfo); }
                if (ash) { extra.push(ash); }""")
rep("""        var eAshN = row(tX, "Flakes per line", "ashN", "150");""",
"""        // v6.2: particle engine (indices must match buildBlock(): 0 grains, 1 CC Particle World, 2 both)
        var dDEng = dd(tX, "Particle engine", ["Shape grains (always works)", "CC Particle World (fallback grains)",
                                               "Both (CC + grains)"], "dustEng", "0");
        var eAshN = row(tX, "Flakes per line", "ashN", "150");""")
rep("""                dustInt: Math.max(10, Math.min(1000, num(eDsI.text, 100)))""",
"""                dustInt: Math.max(10, Math.min(1000, num(eDsI.text, 100))),
                dustEngine: dDEng.selection ? dDEng.selection.index : 0""")

# ---- T6.3 visual curve gallery ----
rep("""        function drawCurvePreview(gp) {
            try {
                var g = gp.graphics, W = gp.size[0], H = gp.size[1];
                g.newPath(); g.rectPath(0, 0, W, H); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [0.13, 0.13, 0.13, 1]));
                var idx = dCv.selection ? dCv.selection.index : 0, list = idx >= CURVES.length ? [1, 3, 5, 9, 12] : [idx];
                var fl = (dFl.selection && dFl.selection.index === 1) ? -1 : 1, bend = num(eCB.text, 100) / 100, li, i;""",
"""        function drawCurvePreview(gp, forceIdx, hi) {
            try {
                var g = gp.graphics, W = gp.size[0], H = gp.size[1], small = forceIdx !== undefined;
                g.newPath(); g.rectPath(0, 0, W, H); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, hi ? [0.3, 0.1, 0.1, 1] : [0.13, 0.13, 0.13, 1]));
                if (hi) { g.newPath(); g.rectPath(1, 1, W - 2, H - 2); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, [1, 0.85, 0.2, 1], 2)); }
                var idx = small ? forceIdx : (dCv.selection ? dCv.selection.index : 0), list = idx >= CURVES.length ? [1, 3, 5, 9, 12] : [idx];
                var fl = (dFl.selection && dFl.selection.index === 1) ? -1 : 1, bend = num(eCB.text, 100) / 100, li, i;
                var padX = small ? 6 : 20, padY = small ? 6 : 10, ah = small ? 5 : 9;""")
rep("""                    var sc = Math.min((W - 40) / Math.max(1, x1 - x0), (H - 20) / Math.max(1, y1 - y0));
                    var ox = 20 - x0 * sc, oy = H / 2 - (y0 + y1) / 2 * sc;
                    var pen = g.newPen(g.PenType.SOLID_COLOR, list.length > 1 ? [0.55 + 0.1 * li, 0.3, 0.3, 1] : [0.9, 0.12, 0.12, 1], 2);""",
"""                    var sc = Math.min((W - 2 * padX) / Math.max(1, x1 - x0), (H - 2 * padY) / Math.max(1, y1 - y0));
                    var ox = padX - x0 * sc, oy = H / 2 - (y0 + y1) / 2 * sc;
                    var pen = g.newPen(g.PenType.SOLID_COLOR, list.length > 1 ? [0.55 + 0.1 * li, 0.3, 0.3, 1] : [0.9, 0.12, 0.12, 1], small ? 1.5 : 2);""")
rep("""                    g.newPath(); g.moveTo(ex - 9 * Math.cos(ang - 0.45), ey - 9 * Math.sin(ang - 0.45)); g.lineTo(ex, ey);
                    g.lineTo(ex - 9 * Math.cos(ang + 0.45), ey - 9 * Math.sin(ang + 0.45)); g.strokePath(pen);""",
"""                    g.newPath(); g.moveTo(ex - ah * Math.cos(ang - 0.45), ey - ah * Math.sin(ang - 0.45)); g.lineTo(ex, ey);
                    g.lineTo(ex - ah * Math.cos(ang + 0.45), ey - ah * Math.sin(ang + 0.45)); g.strokePath(pen);""")
rep("""        pv.onDraw = function () { drawCurvePreview(this); };
        REDRAW.push(pv);""",
"""        pv.onDraw = function () { drawCurvePreview(this); };
        REDRAW.push(pv);
        /* v6.2 VISUAL CURVE GALLERY: one small drawn tile per shape (+ Random); click a tile = pick that shape.
           (ScriptUI dropdown items cannot hold drawings, so the gallery sits under the big preview.) */
        var GAL = [];
        (function () {
            var pg = tC.add("panel", undefined, "Click a shape"); pg.alignChildren = ["left", "top"]; pg.spacing = 2; pg.margins = [4, 10, 4, 4];
            var n = CURVES.length + 1, perRow = 6, rowG = null, k;
            for (k = 0; k < n; k++) {
                if (k % perRow === 0) { rowG = pg.add("group"); rowG.spacing = 2; rowG.margins = 0; }
                var tile = rowG.add("group"); tile.preferredSize = [46, 32]; tile.kIdx = k;
                tile.helpTip = k < CURVES.length ? (k + "  " + CURVES[k].n) : "Random (different per word)";
                tile.onDraw = function () { drawCurvePreview(this, this.kIdx, dCv.selection && dCv.selection.index === this.kIdx); };
                tile.addEventListener("mousedown", function (ev) { pickTile(ev && ev.target && ev.target.kIdx !== undefined ? ev.target.kIdx : this.kIdx); });
                (function (t) { t.pick = function () { pickTile(t.kIdx); }; })(tile);
                GAL.push(tile); REDRAW.push(tile);
            }
        })();
        function pickTile(i) {
            try { dCv.selection = i; if (dCv.onChange) { dCv.onChange(); } redrawAll(); } catch (x) {}
        }""")
open(p, 'w', encoding='utf-8').write(s)
print('patched OK')
