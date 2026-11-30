/*  =====================================================================
    Kinetic Text — "invideo Agentic Extend" style
    After Effects ScriptUI Panel  (AE CC 2018+ recommended)

    INSTALL (dockable panel):
      Copy this file to:
        Win: C:\Program Files\Adobe\Adobe After Effects <ver>\Support Files\Scripts\ScriptUI Panels\
        Mac: /Applications/Adobe After Effects <ver>/Scripts/ScriptUI Panels/
      Restart AE  ->  Window > KineticText_invideoStyle.jsx
      (Or just File > Scripts > Run Script File... )

    TEXT SYNTAX (one line = one text layer, blank line = new scene/block):
      plain line      -> small white text, word-by-word pop
      *word*          -> big heavy RED text, letter-by-letter, curved + jitter
      !word!          -> big heavy WHITE text, letter-by-letter, curved
      _word_          -> big RED OUTLINE text
    ===================================================================== */

(function KineticTextPanel(thisObj) {

    var SCRIPT = "Kinetic Text (invideo style)";
    var KEY = "KineticTextInvideo_v1";
    var SAMPLE = "Have you\r*ever*\rfilmed\r*something*\rbut...\r\rthis\r*shot*\rwas\r!perfect,!\r\rYou get the\r*same*\r!face,!\r!voice!\rand the same\r*motion.*";

    /* ---------------- helpers ---------------- */
    function gs(k, d) {
        try { if (app.settings.haveSetting(KEY, k)) { return app.settings.getSetting(KEY, k); } } catch (e) {}
        return d;
    }
    function ss(k, v) { try { app.settings.saveSetting(KEY, k, String(v)); } catch (e) {} }
    function trim(s) { return String(s).replace(/^\s+|\s+$/g, ""); }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
    function hexToRGB(h) {
        h = trim(h).replace("#", "");
        if (h.length === 3) { h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2); }
        var n = parseInt(h, 16);
        if (isNaN(n)) { return [0.8, 0, 0]; }
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    function charCount(w) { return String(w).replace(/\s/g, "").length; }

    /* ---------------- parse pasted text ---------------- */
    function parseText(txt) {
        var raw = String(txt).split(/\r\n|\r|\n/), blocks = [], cur = [], i, s, st, m;
        for (i = 0; i < raw.length; i++) {
            s = trim(raw[i]);
            if (s === "") { if (cur.length) { blocks.push(cur); cur = []; } continue; }
            st = "white";
            if ((m = s.match(/^\*(.+)\*$/))) { st = "red"; s = m[1]; }
            else if ((m = s.match(/^!(.+)!$/))) { st = "big"; s = m[1]; }
            else if ((m = s.match(/^_(.+)_$/))) { st = "outline"; s = m[1]; }
            s = trim(s);
            if (!s) { continue; }
            cur.push({ text: s, style: st, words: s.split(/\s+/), times: [] });
        }
        if (cur.length) { blocks.push(cur); }
        return blocks;
    }

    function getMarkerTimes(comp) {
        var t = [], mp = null, i;
        try { if (comp.selectedLayers.length > 0) { mp = comp.selectedLayers[0].property("ADBE Marker"); } } catch (e) {}
        if (!mp || mp.numKeys === 0) { try { mp = comp.markerProperty; } catch (e2) { mp = null; } }
        if (mp) { for (i = 1; i <= mp.numKeys; i++) { t.push(mp.keyTime(i)); } }
        return t;
    }

    /* ---------------- property helpers (re-fetch to avoid invalid refs) ---------------- */
    function animators(l) { return l.property("ADBE Text Properties").property("ADBE Text Animators"); }
    function addAnimator(l, name) {
        animators(l).addProperty("ADBE Text Animator");
        var idx = animators(l).numProperties;
        animators(l).property(idx).name = name;
        return idx;
    }
    function A(l, idx) { return animators(l).property(idx); }
    function addAnimProp(l, idx, match, val) {
        try {
            A(l, idx).property("ADBE Text Animator Properties").addProperty(match);
            A(l, idx).property("ADBE Text Animator Properties").property(match).setValue(val);
        } catch (e) {}
    }
    function addSelector(l, idx, match) {
        A(l, idx).property("ADBE Text Selectors").addProperty(match);
        return A(l, idx).property("ADBE Text Selectors").numProperties;
    }
    function SEL(l, idx, sIdx) { return A(l, idx).property("ADBE Text Selectors").property(sIdx); }
    function setAdv(l, idx, sIdx, match, val) {
        try { SEL(l, idx, sIdx).property("ADBE Text Range Advanced").property(match).setValue(val); } catch (e) {}
    }

    /* ---------------- text layer creation ---------------- */
    function makeTextLayer(comp, line, S) {
        var H = comp.height, l = comp.layers.addText(line.text);
        var tp = l.property("ADBE Text Properties").property("ADBE Text Document");
        var td = tp.value, size;
        try { td.resetCharStyle(); td.resetParagraphStyle(); } catch (e) {}
        if (line.style === "white") {
            size = H * S.smallPct / 100;
            td.font = S.fontWhite; td.tracking = -15;
            td.applyFill = true; td.fillColor = [1, 1, 1]; td.applyStroke = false;
        } else if (line.style === "red") {
            size = H * S.redPct / 100;
            td.font = S.fontHeavy; td.tracking = -45;
            td.applyFill = true; td.fillColor = S.red; td.applyStroke = false;
        } else if (line.style === "big") {
            size = H * S.bigPct / 100;
            td.font = S.fontHeavy; td.tracking = -40;
            td.applyFill = true; td.fillColor = [1, 1, 1]; td.applyStroke = false;
        } else { // outline
            size = H * S.redPct / 100;
            td.font = S.fontHeavy; td.tracking = -40;
            td.applyFill = false; td.applyStroke = true;
            td.strokeColor = S.red; td.strokeWidth = Math.max(2, size * 0.035);
        }
        td.fontSize = Math.round(size);
        try { td.justification = ParagraphJustification.CENTER_JUSTIFY; } catch (e2) {}
        tp.setValue(td);
        l.name = "KT " + (line.style === "white" ? "" : "[" + line.style + "] ") + line.text;
        line.size = size;
        return l;
    }

    /* Reveal: word-pop (white) or typewriter letter-pop (emphasis) */
    function addReveal(l, line, S, fd) {
        var isWhite = line.style === "white";
        var ai = addAnimator(l, "Reveal");
        addAnimProp(l, ai, "ADBE Text Opacity", 0);
        if (isWhite) {
            addAnimProp(l, ai, "ADBE Text Scale 3D", [70, 70, 100]);
            addAnimProp(l, ai, "ADBE Text Position 3D", [0, line.size * 0.35, 0]);
            addAnimProp(l, ai, "ADBE Text Blur", [6, 6]);
        } else {
            addAnimProp(l, ai, "ADBE Text Scale 3D", [45, 45, 100]);
            addAnimProp(l, ai, "ADBE Text Position 3D", [0, line.size * 0.18, 0]);
            addAnimProp(l, ai, "ADBE Text Rotation", rnd(-12, 12));
        }
        var si = addSelector(l, ai, "ADBE Text Selector");
        setAdv(l, ai, si, "ADBE Text Range Type2", isWhite ? 3 : 2); // 3 = Words, 2 = Characters excl. spaces
        setAdv(l, ai, si, "ADBE Text Range Shape", 1);                // Square

        // build keyframes
        var units = [], total = 0, i;
        for (i = 0; i < line.words.length; i++) {
            var u = isWhite ? 1 : Math.max(1, charCount(line.words[i]));
            units.push(u); total += u;
        }
        var startP = SEL(l, ai, si).property("ADBE Text Percent Start");
        var cum = 0, keyIdx = [];
        for (i = 0; i < line.words.length; i++) {
            var t0 = line.times[i];
            var dur = isWhite ? S.popFrames * fd : units[i] * S.charFrames * fd;
            var t1 = t0 + Math.max(fd, dur);
            if (i + 1 < line.words.length && t1 > line.times[i + 1] - fd * 0.5) {
                t1 = Math.max(t0 + fd * 0.5, line.times[i + 1] - fd * 0.5);
            }
            startP.setValueAtTime(t0, cum / total * 100);
            cum += units[i];
            startP.setValueAtTime(t1, cum / total * 100);
        }
        // easing
        try {
            for (i = 1; i <= startP.numKeys; i++) {
                if (isWhite) {
                    startP.setTemporalEaseAtKey(i, [new KeyframeEase(0, 70)], [new KeyframeEase(0, 70)]);
                } else {
                    startP.setInterpolationTypeAtKey(i, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
                }
            }
        } catch (e) {}
    }

    /* Curved baseline: per-character rotation (linear) + lift (parabola) */
    function addArc(l, line, S) {
        var n = charCount(line.text);
        if (n < 3) { return; }
        var sign = (Math.random() < 0.72) ? 1 : -1;   // mostly arches, sometimes smiles
        var k = Math.min(1, n / 8) * S.arcAmt / 100;
        var rot = sign * rnd(10, 16) * k;
        var lift = sign * line.size * rnd(0.18, 0.28) * k;
        var expRot = "n=textTotal; k=(n>1)?((textIndex-1)/(n-1))*2-1:0; k*100;";
        var expLift = "n=textTotal; k=(n>1)?((textIndex-1)/(n-1))*2-1:0; (1-k*k)*100;";

        var a1 = addAnimator(l, "Arc Rotate");
        addAnimProp(l, a1, "ADBE Text Rotation", rot);
        var s1 = addSelector(l, a1, "ADBE Text Expressible Selector");
        try { SEL(l, a1, s1).property("ADBE Text Range Type2").setValue(2); } catch (e) {}
        try { SEL(l, a1, s1).property("ADBE Text Expressible Amount").expression = expRot; } catch (e1) {}

        var a2 = addAnimator(l, "Arc Lift");
        addAnimProp(l, a2, "ADBE Text Position 3D", [0, -lift, 0]);
        var s2 = addSelector(l, a2, "ADBE Text Expressible Selector");
        try { SEL(l, a2, s2).property("ADBE Text Range Type2").setValue(2); } catch (e2) {}
        try { SEL(l, a2, s2).property("ADBE Text Expressible Amount").expression = expLift; } catch (e3) {}
    }

    /* Static random per-letter offset/rotation (the "bouncy" letter look) */
    function addJitter(l, line, S) {
        var ai = addAnimator(l, "Jitter");
        addAnimProp(l, ai, "ADBE Text Position 3D", [0, line.size * 0.09 * S.jitAmt / 100, 0]);
        addAnimProp(l, ai, "ADBE Text Rotation", 7 * S.jitAmt / 100);
        var si = addSelector(l, ai, "ADBE Text Wiggly Selector");
        var sel = function () { return SEL(l, ai, si); };
        try { sel().property("ADBE Text Range Type2").setValue(2); } catch (e) {}
        try { sel().property("ADBE Text Temporal Freq").setValue(0); } catch (e1) {}      // wiggles/sec = 0 -> frozen
        try { sel().property("ADBE Text Character Correlation").setValue(0); } catch (e2) {}
        try { sel().property("ADBE Text Wiggly Random Seed").setValue(Math.floor(rnd(1, 9999))); } catch (e3) {}
    }

    /* Optional exit: letters vanish left -> right at block end */
    function addExit(l, line, S, tEnd, fd) {
        var ai = addAnimator(l, "Exit");
        addAnimProp(l, ai, "ADBE Text Opacity", 0);
        addAnimProp(l, ai, "ADBE Text Scale 3D", [60, 60, 100]);
        addAnimProp(l, ai, "ADBE Text Blur", [10, 10]);
        var si = addSelector(l, ai, "ADBE Text Selector");
        setAdv(l, ai, si, "ADBE Text Range Type2", 2);
        setAdv(l, ai, si, "ADBE Text Range Shape", 1);
        var endP = SEL(l, ai, si).property("ADBE Text Percent End");
        endP.setValueAtTime(tEnd - S.exitFrames * fd, 0);
        endP.setValueAtTime(tEnd, 100);
    }

    /* Pixel / mosaic glitch on entrance (like "EXTEND", "1000") */
    function addGlitch(l, t, fd) {
        try {
            var fxp = l.property("ADBE Effect Parade");
            fxp.addProperty("ADBE Mosaic");
            var fx = l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties);
            fx.name = "KT Pixel Glitch";
            fx.property(1).setValuesAtTimes([t, t + 2 * fd, t + 4 * fd], [5, 12, 30]);
            fx.property(2).setValuesAtTimes([t, t + 2 * fd, t + 4 * fd], [3, 6, 14]);
            try { fx.property(3).setValue(1); } catch (e0) {}
            var op = l.property("ADBE Effect Parade").property(fx.propertyIndex)
                      .property("ADBE Effect Built In Params").property("ADBE Effect Mask Opacity");
            op.setValueAtTime(t, 100);
            op.setValueAtTime(t + 5 * fd, 100);
            op.setValueAtTime(t + 6 * fd, 0);
            for (var i = 1; i <= op.numKeys; i++) {
                op.setInterpolationTypeAtKey(i, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD);
            }
        } catch (e) {}
    }

    function addShadow(l) {
        try {
            l.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
            var fx = l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties);
            fx.property("ADBE Drop Shadow-0002").setValue(35 * 2.55); // opacity (0-255 scale)
            fx.property("ADBE Drop Shadow-0004").setValue(3);         // distance
            fx.property("ADBE Drop Shadow-0005").setValue(18);        // softness
        } catch (e) {}
    }

    /* ---------------- build one scene/block ---------------- */
    function buildBlock(comp, block, bi, S) {
        var fd = comp.frameDuration, W = comp.width, H = comp.height, i;
        var tIn = block.start, tOut = block.end;
        if (tOut > comp.duration) { comp.duration = tOut; }

        var nul = comp.layers.addNull();
        nul.name = "KT Block " + (bi + 1);
        nul.inPoint = tIn; nul.outPoint = tOut;
        nul.property("ADBE Transform Group").property("ADBE Position").setValue([W / 2, H / 2]);
        if (S.drift) {
            var dx = rnd(-1, 1) * W * 0.02, dy = rnd(-1, 1) * H * 0.015;
            nul.property("ADBE Transform Group").property("ADBE Scale").expression =
                "s=linear(time,inPoint,outPoint,100," + (100 + S.driftAmt) + "); [s,s];";
            nul.property("ADBE Transform Group").property("ADBE Position").expression =
                "value+[linear(time,inPoint,outPoint,0," + dx.toFixed(2) + "),linear(time,inPoint,outPoint,0," + dy.toFixed(2) + ")];";
        }

        var layers = [];
        for (i = 0; i < block.length; i++) {
            var line = block[i];
            var l = makeTextLayer(comp, line, S);
            l.inPoint = tIn; l.outPoint = tOut;
            addReveal(l, line, S, fd);
            var emph = line.style !== "white";
            if (emph && S.arc) { addArc(l, line, S); }
            if (emph && S.jitter) { addJitter(l, line, S); }
            if (S.exit) { addExit(l, line, S, tOut, fd); }
            if (S.shadow) { addShadow(l); }
            if (emph && S.glitch && line.style === "red" && Math.random() < 0.4) { addGlitch(l, line.times[0], fd); }
            if (S.mblur) { l.motionBlur = true; }
            l.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(emph ? rnd(-7, 7) : rnd(-2, 2));
            layers.push(l);
        }

        // ---- layout (measure when fully revealed) ----
        var tm = Math.max(tIn, tOut - fd * (S.exit ? S.exitFrames + 1 : 1));
        var rects = [], totalH = 0, ov;
        for (i = 0; i < layers.length; i++) {
            var r = layers[i].sourceRectAtTime(tm, false);
            rects.push(r);
            layers[i].property("ADBE Transform Group").property("ADBE Anchor Point")
                .setValue([r.left + r.width / 2, r.top + r.height / 2]);
        }
        var overlaps = [0];
        totalH = rects[0].height;
        for (i = 1; i < rects.length; i++) {
            var bothBig = block[i].style !== "white" || block[i - 1].style !== "white";
            ov = Math.min(rects[i].height, rects[i - 1].height) * (bothBig ? S.overlap / 100 : 0.05);
            overlaps.push(ov);
            totalH += rects[i].height - ov;
        }
        var vpos = S.vpos;
        if (vpos === 3) { vpos = Math.floor(Math.random() * 3); }
        var cy = H * [0.5, 0.36, 0.64][vpos];
        var y = cy - totalH / 2;
        for (i = 0; i < layers.length; i++) {
            y -= overlaps[i];
            var h = rects[i].height, w = rects[i].width;
            var x = W / 2 + rnd(-1, 1) * W * S.spread / 100 * (block[i].style === "white" ? 1 : 0.5);
            var m = W * 0.04;
            if (w > W - 2 * m) { x = W / 2; }
            else {
                if (x - w / 2 < m) { x = m + w / 2; }
                if (x + w / 2 > W - m) { x = W - m - w / 2; }
            }
            layers[i].property("ADBE Transform Group").property("ADBE Position").setValue([x, y + h / 2]);
            y += h;
            layers[i].parent = nul;
        }
        nul.moveToBeginning();
    }

    /* ---------------- main ---------------- */
    function run(S, txt) {
        var comp = app.project.activeItem;
        if (!(comp && comp instanceof CompItem)) { alert("Please open/select a composition first."); return; }
        var blocks = parseText(txt);
        if (!blocks.length) { alert("Text box is empty."); return; }
        var fd = comp.frameDuration;
        var mk = S.markers ? getMarkerTimes(comp) : [];
        var wi = 0, nextFree = comp.time, b, li, w, last = comp.time;

        for (b = 0; b < blocks.length; b++) {
            blocks[b].start = null;
            for (li = 0; li < blocks[b].length; li++) {
                var line = blocks[b][li];
                line.times = [];
                for (w = 0; w < line.words.length; w++) {
                    var wt = (wi < mk.length) ? mk[wi] : nextFree;
                    if (blocks[b].start === null) { blocks[b].start = wt; }
                    line.times.push(wt);
                    last = wt;
                    nextFree = wt + S.wordFrames * fd;
                    wi++;
                }
            }
            blocks[b].lastWord = last;
            nextFree = last + S.holdFrames * fd;
        }
        for (b = 0; b < blocks.length; b++) {
            var e = (b + 1 < blocks.length) ? blocks[b + 1].start : blocks[b].lastWord + S.holdFrames * fd;
            if (e <= blocks[b].lastWord) { e = blocks[b].lastWord + S.holdFrames * fd; }
            blocks[b].end = e;
        }
        if (S.mblur) { comp.motionBlur = true; }
        for (b = 0; b < blocks.length; b++) { buildBlock(comp, blocks[b], b, S); }
    }

    function fontFromSelected() {
        var comp = app.project.activeItem;
        if (comp && comp instanceof CompItem && comp.selectedLayers.length) {
            var l = comp.selectedLayers[0];
            if (l instanceof TextLayer) {
                return l.property("ADBE Text Properties").property("ADBE Text Document").value.font;
            }
        }
        alert("Select a text layer that already uses the font you want.");
        return null;
    }

    /* ---------------- UI ---------------- */
    function buildUI(thisObj) {
        var p = (thisObj instanceof Panel) ? thisObj : new Window("palette", SCRIPT, undefined, { resizeable: true });
        p.orientation = "column"; p.alignChildren = ["fill", "top"]; p.spacing = 5; p.margins = 8;

        // ---- scrollable area: [ viewport | scrollbar ] ; CREATE button stays pinned at the bottom ----
        var body = p.add("group"); body.orientation = "row"; body.alignment = ["fill", "fill"];
        body.alignChildren = ["fill", "fill"]; body.spacing = 2; body.margins = 0;
        var view = body.add("group"); view.alignment = ["fill", "fill"]; view.margins = 0;
        view.orientation = "stack"; view.alignChildren = ["left", "top"];
        view.preferredSize = [350, 420]; view.minimumSize = [200, 80];
        var c = view.add("group"); c.orientation = "column"; c.alignChildren = ["fill", "top"];
        c.alignment = ["left", "top"]; c.spacing = 5; c.margins = [0, 0, 4, 0];
        var sb = body.add("scrollbar", undefined, 0, 0, 100); sb.alignment = ["right", "fill"];
        sb.preferredSize.width = 16; sb.stepdelta = 30;

        c.add("statictext", undefined, "Paste text  (1 line = 1 layer, blank line = new scene)");
        var et = c.add("edittext", undefined, gs("text", SAMPLE), { multiline: true, scrolling: true, wantReturn: true });
        et.preferredSize = [330, 150];
        var hint = c.add("statictext", undefined, "*red*   !BIG white!   _outline_   plain = small white", { multiline: true });
        hint.preferredSize.height = 18;

        function row(parent, label, def, w) {
            var g = parent.add("group"); g.alignChildren = ["left", "center"];
            var s = g.add("statictext", undefined, label); s.preferredSize.width = 110;
            var e = g.add("edittext", undefined, def); e.preferredSize.width = w || 60;
            return e;
        }

        var tp = c.add("panel", undefined, "Timing (frames)"); tp.alignChildren = ["fill", "top"];
        var eWord = row(tp, "Frames / word", gs("word", "6"));
        var eChar = row(tp, "Frames / letter", gs("char", "1"));
        var ePop = row(tp, "Word pop length", gs("pop", "3"));
        var eHold = row(tp, "Hold after scene", gs("hold", "14"));
        var cMark = tc.add("checkbox", undefined, "Sync words to markers (selected layer / comp)");
        cMark.value = gs("mark", "false") === "true";

        var lp = c.add("panel", undefined, "Look"); lp.alignChildren = ["fill", "top"];
        var eSmall = row(lp, "Small size % of H", gs("small", "6"));
        var eRed = row(lp, "Red size % of H", gs("redp", "15"));
        var eBig = row(lp, "Big white % of H", gs("big", "12"));
        var eColor = row(lp, "Red color", gs("color", "#CC0000"), 80);
        var gF1 = lc.add("group");
        gF1.add("statictext", undefined, "Light font").preferredSize.width = 70;
        var eFW = gF1.add("edittext", undefined, gs("fw", "Arial-BoldMT")); eFW.preferredSize.width = 160;
        var bFW = gF1.add("button", undefined, "Get"); bFW.preferredSize.width = 40;
        var gF2 = lc.add("group");
        gF2.add("statictext", undefined, "Heavy font").preferredSize.width = 70;
        var eFH = gF2.add("edittext", undefined, gs("fh", "Arial-Black")); eFH.preferredSize.width = 160;
        var bFH = gF2.add("button", undefined, "Get"); bFH.preferredSize.width = 40;
        var gV = lc.add("group");
        gV.add("statictext", undefined, "Block position").preferredSize.width = 110;
        var dV = gV.add("dropdownlist", undefined, ["Center", "Upper", "Lower", "Random"]);
        dV.selection = parseInt(gs("vpos", "0"), 10) || 0;
        var eSpread = row(lp, "Side spread %", gs("spread", "8"));
        var eOverlap = row(lp, "Big overlap %", gs("overlap", "18"));
        var eArc = row(lp, "Curve amount %", gs("arcAmt", "100"));
        var eJit = row(lp, "Jitter amount %", gs("jitAmt", "100"));

        var op = c.add("panel", undefined, "Options"); op.alignChildren = ["left", "top"]; op.orientation = "column";
        function cb(label, k, def) { var c = oc.add("checkbox", undefined, label); c.value = gs(k, def) === "true"; return c; }
        var cArc = cb("Curved baseline on big words", "arc", "true");
        var cJit = cb("Random letter jitter", "jit", "true");
        var cGl = cb("Pixel glitch on some red words", "glitch", "true");
        var cDrift = cb("Slow push / drift (per scene)", "drift", "true");
        var cMB = cb("Motion blur", "mb", "true");
        var cSh = cb("Soft drop shadow", "sh", "true");
        var cEx = cb("Exit animation (else hard cut)", "exit", "false");

        var gb = p.add("group"); gb.alignment = ["fill", "bottom"];
        var bGo = gb.add("button", undefined, "CREATE ANIMATION"); bGo.alignment = ["fill", "center"];
        var bSample = gb.add("button", undefined, "Sample"); bSample.preferredSize.width = 60;

        bFW.onClick = function () { var f = fontFromSelected(); if (f) { eFW.text = f; } };
        bFH.onClick = function () { var f = fontFromSelected(); if (f) { eFH.text = f; } };
        bSample.onClick = function () { et.text = SAMPLE; };

        bGo.onClick = function () {
            var S = {
                wordFrames: num(eWord.text, 6), charFrames: num(eChar.text, 1), popFrames: num(ePop.text, 3),
                holdFrames: num(eHold.text, 14), markers: cMark.value,
                smallPct: num(eSmall.text, 6), redPct: num(eRed.text, 15), bigPct: num(eBig.text, 12),
                red: hexToRGB(eColor.text), fontWhite: trim(eFW.text), fontHeavy: trim(eFH.text),
                vpos: dV.selection ? dV.selection.index : 0, spread: num(eSpread.text, 8),
                overlap: num(eOverlap.text, 18), arcAmt: num(eArc.text, 100), jitAmt: num(eJit.text, 100),
                arc: cArc.value, jitter: cJit.value, glitch: cGl.value, drift: cDrift.value, driftAmt: 4,
                mblur: cMB.value, shadow: cSh.value, exit: cEx.value, exitFrames: 4
            };
            ss("text", et.text); ss("word", eWord.text); ss("char", eChar.text); ss("pop", ePop.text);
            ss("hold", eHold.text); ss("mark", cMark.value); ss("small", eSmall.text); ss("redp", eRed.text);
            ss("big", eBig.text); ss("color", eColor.text); ss("fw", eFW.text); ss("fh", eFH.text);
            ss("vpos", S.vpos); ss("spread", eSpread.text); ss("overlap", eOverlap.text); ss("arcAmt", eArc.text);
            ss("jitAmt", eJit.text); ss("arc", cArc.value); ss("jit", cJit.value); ss("glitch", cGl.value);
            ss("drift", cDrift.value); ss("mb", cMB.value); ss("sh", cSh.value); ss("exit", cEx.value);

            app.beginUndoGroup(SCRIPT);
            try { run(S, et.text); }
            catch (err) { alert("Error: " + err.toString() + (err.line ? " (line " + err.line + ")" : "")); }
            app.endUndoGroup();
        };

        var contentH = 0;
        function scrollTo(v) {
            var mx = Math.max(0, contentH - view.size.height);
            v = Math.max(0, Math.min(mx, Math.round(v)));
            c.location = [0, -v];
            return v;
        }
        function measure() {
            var h = (c.preferredSize && c.preferredSize.height > 0) ? c.preferredSize.height : 0;
            for (var i = 0; i < c.children.length; i++) {
                var bb = c.children[i].bounds;
                if (bb && bb[3] + 8 > h) { h = bb[3] + 8; }
            }
            return h;
        }
        function updateScroll() {
            try {
                var vw = view.size.width, vh = view.size.height;
                c.layout.layout(true);
                contentH = measure();
                c.size = [vw, contentH];
                c.layout.layout(true);
                contentH = Math.max(contentH, measure());
                var mx = Math.max(0, contentH - vh);
                sb.maxvalue = mx > 0 ? mx : 1;
                sb.jumpdelta = Math.max(20, vh - 40);
                sb.enabled = mx > 0;
                if (sb.value > mx) { sb.value = mx; }
                sb.value = scrollTo(sb.value);
            } catch (e) {}
        }
        sb.onChanging = sb.onChange = function () { scrollTo(this.value); };

        p.onResizing = p.onResize = function () { this.layout.resize(); updateScroll(); };
        p.layout.layout(true);
        c.layout.layout(true);
        updateScroll();
        if (p instanceof Window) { p.center(); p.show(); updateScroll(); }
        return p;
    }

    buildUI(thisObj);
})(this);
