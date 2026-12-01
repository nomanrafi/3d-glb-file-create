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
      #word#          -> big RED, letters FLY IN one by one (spaced), then the word tightens (like "EXTEND")

    v2 (advanced motion, closer to the reference video):
      * WHITE ELECTRIC FLASH : every red / outline letter flickers white (like a
                               lightning / spark glimpse) at the moment it appears,
                               plus an optional short glow burst.
      * CURVED SWING-IN      : big words travel in along a curved arc from one side
                               (rotating around an invisible pivot), easing into place.
      * FRONT-BACK SETTLE    : on arrival, the word shakes forward/back along the
                               direction it came from + a depth (toward/away from
                               camera) punch. NO up-down shake. Damped, so it settles.
      All of it is expression-driven and tunable in the "Flash" and "Motion" tabs.

    v3 (matched frame-by-frame to assets/reference/reference_video.mp4):
      * Flash pattern = white(2f) -> red(2f) -> white(1f) -> red, with a white motion-blur STREAK.
      * White OUTLINE GHOST echo trailing behind the word while it flashes.
      * Small red / white PIXEL SQUARES glitching around red words on intro.
      * Settle shake also wobbles rotation a few degrees (still NO up-down).
      * Small white words type on letter by letter, letters start overlapped and the tracking opens.
      * #word# per-letter fly-in, slow camera drift incl. rotation, optional white flash
        transition between scenes, optional "put text under selected layer" (roto subject in front).

    v4 (Session #5 — "ultra creative" update):
      * THANOS-SNAP DUST OUTRO : at the end of every scene the letters turn to ash, crumble
                                 (Turbulent Displace + Scatter erosion) and blow away in the
                                 wind as hundreds of tiny ash flakes (shape-layer particles).
                                 Wind direction, order (random like the movie), length, strength.
      * ENTRY DIRECTION        : choose where words come from: Left / Right / Top / Bottom /
                                 alternate / cycle / random. Per line override with a tag at the
                                 start of the line:  [L] [R] [T] [B]   e.g.  [T]*ever*
                                 The curve, the front-back settle shake, the ghost echo and the
                                 per-letter slide all follow the chosen side.
      * EXIT STYLE chooser     : None / Fade+shrink / Thanos dust / Digital glitch-out / Fly-out.
      * DIGITAL FX (FX tab)    : decode/scramble "hacker" letters, RGB split (chromatic aberration)
                                 burst on arrival + random idle glitches, shine wave sweeping over
                                 big words, neon-tube flicker on _outline_ words.
    ===================================================================== */

(function KineticTextPanel(thisObj) {

    var SCRIPT = "Kinetic Text (invideo style) v6.3";
    var KEY = "KineticTextInvideo_v1";   // kept so saved settings survive the v3 update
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

    // @@EXPR-BEGIN  (pure functions that build expression strings; unit-tested by scripts/test_expressions.js)
    function arrStr(a, dp) {
        var o = [], i;
        for (i = 0; i < a.length; i++) { o.push(Number(a[i]).toFixed(dp === undefined ? 4 : dp)); }
        return "[" + o.join(",") + "]";
    }
    /* Flicker pattern (percent white per frame), measured on the reference video:
       white(2f) -> red(2f) -> white(1f) -> red, then (if longer) faint decaying sparks. */
    function flashPattern(n) {
        var base = [100, 100, 0, 0, 85], P = [], k;
        n = Math.max(2, Math.round(n));
        for (k = 0; k < n; k++) {
            if (k < base.length) { P.push(base[k]); }
            else { P.push(k % 2 === 0 ? Math.round(40 * (1 - (k - 5) / Math.max(1, n - 5))) : 0); }
        }
        return P;
    }
    /* Per-character reveal amount (100 = hidden/offset, 0 = landed) with cubic ease-out over dur seconds. */
    function revealCharExpr(T, dur) {
        return "var T=" + arrStr(T) + ";var i=textIndex-1;var a=100;" +
            "if(i>=0&&i<T.length){var p=clamp((time-T[i])/" + Math.max(0.0001, dur).toFixed(6) + ",0,1);" +
            "p=1-Math.pow(1-p,3);a=100*(1-p);}a;";
    }
    /* Ghost echo opacity: follows the strongest flash on the layer. */
    function ghostExpr(T, fd, P, amt) {
        return "var T=" + arrStr(T) + ";var P=" + arrStr(P, 0) + ";var m=0;" +
            "for(var i=0;i<T.length;i++){var k=Math.floor((time-T[i])/" + fd.toFixed(6) + "+0.001);" +
            "if(k>=0&&k<P.length&&P[k]>m){m=P[k];}}" +
            "clamp(m*" + (amt / 100).toFixed(3) + ",0,100);";
    }
    /* Pixel square flicker: random on/off for N frames after t0 (stable per frame via seedRandom). */
    function pixelExpr(t0, fd, N, seed, chance) {
        return "var f=Math.floor((time-" + t0.toFixed(4) + ")/" + fd.toFixed(6) + "+0.001);" +
            "seedRandom(" + seed + "+f*17,true);var r=random();" +
            "(f>=0&&f<" + N + "&&r<" + chance.toFixed(3) + ")?100:0;";
    }
    /* Expression Selector amount: white flash for each character at its own appear time T[i]. */
    function flashSelectorExpr(T, fd, P, amt) {
        return "var T=" + arrStr(T) + ";var P=" + arrStr(P, 0) + ";var i=textIndex-1;var f=0;" +
            "if(i>=0&&i<T.length){var k=Math.floor((time-T[i])/" + fd.toFixed(6) + "+0.001);" +
            "if(k>=0&&k<P.length){f=P[k];if(k>1){f=f*(0.7+0.3*(((i*37)%7)/6));}}}" +
            "f*" + (amt / 100).toFixed(3) + ";";
    }
    /* Glow intensity: strongest flash of any character on this layer right now. */
    function glowExpr(T, fd, P, intensity) {
        return "var T=" + arrStr(T) + ";var P=" + arrStr(P, 0) + ";var m=0;" +
            "for(var i=0;i<T.length;i++){var k=Math.floor((time-T[i])/" + fd.toFixed(6) + "+0.001);" +
            "if(k>=0&&k<P.length&&P[k]>m){m=P[k];}}" +
            "m/100*" + intensity.toFixed(3) + ";";
    }
    /* Shared motion core. o = {t0,d,A,dir,R,arc,dec,freq}
       p   : 0..1 eased swing progress (cubic ease-out)
       a   : current swing angle in degrees (dir*A -> 0)
       s   : damped oscillation after arrival (starts at 0, first swing = forward) */
    function motionCore(o) {
        return "var t0=" + o.t0.toFixed(4) + ",d=" + Math.max(0.0001, o.d).toFixed(4) + ",A=" + o.A.toFixed(3) +
            ",dir=" + o.dir + ",R=" + o.R.toFixed(2) + ",arc=" + o.arc + ";" +
            "var p=clamp((time-t0)/d,0,1);p=1-Math.pow(1-p,3);" +
            "var a=dir*A*(1-p);var r=a*Math.PI/180;" +
            "var tt=time-t0-d;var s=0;if(tt>0){s=Math.exp(-" + o.dec.toFixed(3) + "*tt)*Math.sin(2*Math.PI*" + o.freq.toFixed(3) + "*tt);}";
    }
    /* Position: arc around pivot + forward/back recoil along the arrival direction (x only, no up-down). */
    /* v4: o.ax = 0 horizontal (from left/right), 1 vertical (from top/bottom). The recoil shake is always
       along the arrival axis ("samne pichone"), the curve bulge is on the other axis. */
    function posExpr(o) {
        var X = o.ax ? 1 : 0, Y = o.ax ? 0 : 1;
        return motionCore(o) +
            "var v=[];for(var j=0;j<value.length;j++){v.push(value[j]);}" +
            "v[" + X + "]+=R*Math.sin(r)-dir*" + o.sh.toFixed(2) + "*s;" +
            "v[" + Y + "]+=arc*R*(1-Math.cos(r));v;";
    }
    /* Rotation follows the arc tangent while swinging. */
    function rotExpr(o) { return motionCore(o) + "value+arc*a+dir*" + (o.wob || 0).toFixed(3) + "*s;"; }
    /* Scale: grows from start scale during swing, then depth punch (toward / away from camera). */
    function scaleExpr(o) {
        return motionCore(o) +
            "var k=linear(p,0,1," + (o.s0 / 100).toFixed(3) + ",1)*(1+" + (o.dep / 100).toFixed(3) + "*s);" +
            "var v=[];for(var j=0;j<value.length;j++){v.push(j<2?value[j]*k:value[j]);}v;";
    }

    /* ================= v4 builders ================= */
    function f4(x) { return Number(x).toFixed(4); }
    /* Unit vector pointing from the final position toward the side the text comes FROM.
       ax 0 = horizontal, 1 = vertical; dir -1 = left / top, +1 = right / bottom. */
    function dirVec(ax, dir) { return ax ? [0, dir] : [dir, 0]; }
    /* Staggered per-character progress 0..100 (Expressible Selector amount) used by dust / ash tint / fly-out.
       order: 0 = left->right, 1 = right->left, 2 = random (Thanos), 3 = center -> out.
       Char starts at t0 + f*spread (f in 0..1), takes cd seconds, eased with power pw (ease-in = slow start, then blows away). */
    function staggerExpr(t0, spread, cd, order, seed, pw) {
        return "var i=textIndex-1,n=Math.max(1,textTotal);var x=(n>1)?i/(n-1):0;" +
            "seedRandom(" + seed + "+i*13,true);var rr=random();var o=" + order + ";" +
            "var f=(o==1)?1-x:((o==2)?rr:((o==3)?Math.abs(x-0.5)*2:x));" +
            "if(o!=2){f=clamp(f*0.8+rr*0.2,0,1);}" +
            "var p=clamp((time-(" + f4(t0) + "+f*" + f4(spread) + "))/" + f4(Math.max(0.0001, cd)) + ",0,1);" +
            "100*Math.pow(p," + (pw || 2) + ");";
    }
    /* Digital glitch-out: every char starts at a random time in [t0, t0+spread], blinks randomly for
       `flick` frames, then stays hidden (100). */
    function glitchOutExpr(t0, spread, fd, flick, seed) {
        return "var i=textIndex-1;seedRandom(" + seed + "+i*7,true);var st=" + f4(t0) + "+random()*" + f4(spread) + ";" +
            "var f=Math.floor((time-st)/" + fd.toFixed(6) + "+0.001);var a=0;" +
            "if(f>=" + flick + "){a=100;}else if(f>=0){seedRandom(" + seed + "+i*7+f*31+101,true);a=(random()<0.5)?100:0;}a;";
    }
    /* Decode / scramble (Source Text): while char c is appearing (T[c] .. T[c]+dur) it shows a random glyph
       that changes every frame, then resolves to the real letter. Spaces are kept. */
    var SCRAMBLE_CHARS = "#%&$@*+=<>?/01XZ";
    function scrambleExpr(T, dur, fd, seed) {
        return "var T=" + arrStr(T) + ";var s=''+value;var o='';var c=0;var C='" + SCRAMBLE_CHARS + "';" +
            "var f=Math.floor(time/" + fd.toFixed(6) + "+0.001);" +
            "for(var j=0;j<s.length;j++){var ch=s.charAt(j);if(ch==' '){o+=ch;continue;}" +
            "var t=(c<T.length)?T[c]:-1;" +
            "if(t>=0&&time>=t&&time<t+" + f4(dur) + "){seedRandom(" + seed + "+c*31+f*7,true);" +
            "o+=C.charAt(Math.floor(random()*C.length));}else{o+=ch;}c++;}o;";
    }
    /* RGB split envelope e (0..1): decaying burst after each time in B + random 3-frame idle bursts. */
    function rgbCore(B, dur, fd, seed, idle) {
        return "var B=" + arrStr(B) + ";var e=0;for(var q=0;q<B.length;q++){var t=time-B[q];" +
            "if(t>=0&&t<" + f4(dur) + "){e=Math.max(e,Math.exp(-3*t/" + f4(dur) + "));}}" +
            "var fr=Math.floor(time/" + fd.toFixed(6) + "+0.001);seedRandom(" + seed + "+Math.floor(fr/3)*11,true);" +
            "if(random()<" + idle.toFixed(3) + "&&time>B[0]+" + f4(dur) + "){e=Math.max(e,0.6);}" +
            "seedRandom(" + seed + "+fr*5,true);var jt=random()*2-1;";
    }
    /* Anchor shift of a colour copy (sgn -1 / +1): horizontal chromatic aberration, jittered each frame. */
    function rgbAnchorExpr(B, dur, fd, seed, idle, off, sgn) {
        return rgbCore(B, dur, fd, seed, idle) +
            "var v=[];for(var j=0;j<value.length;j++){v.push(value[j]);}" +
            "v[0]+=" + sgn + "*" + off.toFixed(2) + "*e*(0.7+0.6*Math.abs(jt));v[1]+=" + (off * 0.15).toFixed(2) + "*e*jt;v;";
    }
    function rgbOpacityExpr(B, dur, fd, seed, idle) { return rgbCore(B, dur, fd, seed, idle) + "(e>0.02)?100:0;"; }
    /* Shine wave: a bright band sweeps over the characters (first -> last) starting at ts, lasting dur s.
       every > 0 repeats the sweep every `every` seconds. w = band width (fraction of the word). */
    function shineExpr(ts, dur, w, every) {
        return "var n=Math.max(1,textTotal),x=(n>1)?(textIndex-1)/(n-1):0;var t=time-" + f4(ts) + ";" +
            (every > 0 ? "if(t>0){t=t%" + f4(every) + ";}" : "") +
            "var c=linear(t,0," + f4(dur) + ",-0.4,1.4);var d=(x-c)/" + Number(w).toFixed(3) + ";" +
            "(t<0)?0:100*Math.exp(-d*d);";
    }
    /* Neon tube flicker on layer opacity: hard random drop-outs for N frames after t0, then rare buzz dips. */
    function neonExpr(t0, N, fd, seed, idle) {
        return "var fr=Math.floor((time-" + f4(t0) + ")/" + fd.toFixed(6) + "+0.001);var v=value;" +
            "if(fr>=0){seedRandom(" + seed + "+fr*3,true);var r=random();" +
            "if(fr<" + N + "){v=(r<0.45)?value*0.15:value;}else if(r<" + idle.toFixed(3) + "){v=value*0.35;}}v;";
    }
    /* Ash flake (shape group, parent layer space): born at tb at (x,y), drifts with wind (wx,wy px/s, accelerating)
       plus a growing swirl of amplitude tu px. */
    function ashPosExpr(tb, x, y, wx, wy, tu, life, seed) {
        return "var t=Math.max(0,time-" + f4(tb) + ");var u=Math.min(1,t/" + f4(life) + ");seedRandom(" + seed + ",true);" +
            "var ph=random()*6.2832,fq=0.6+random()*1.6;" +
            "[" + x.toFixed(2) + "+(" + wx.toFixed(2) + ")*t*(0.4+u)+" + tu.toFixed(2) + "*u*Math.sin(fq*6.2832*t+ph)," +
            y.toFixed(2) + "+(" + wy.toFixed(2) + ")*t*(0.4+u)+" + tu.toFixed(2) + "*u*Math.cos(fq*5.1*t+ph)];";
    }
    function ashOpacityExpr(tb, life, fd) {
        var a = 2 * fd;
        return "var t=time-" + f4(tb) + ";(t<0)?0:((t<" + f4(a) + ")?100*t/" + f4(a) + ":100*Math.max(0,1-(t-" + f4(a) + ")/" + f4(life) + "));";
    }
    function ashScaleExpr(tb, life) {
        return "var u=clamp((time-" + f4(tb) + ")/" + f4(life) + ",0,1);var s=100*(1-0.7*u);[s,s];";
    }
    function ashRotExpr(tb, spin) { return "value+Math.max(0,time-" + f4(tb) + ")*" + spin.toFixed(1) + ";"; }

    /* ================= v5 builders ================= */
    /* v5 PATH-FOLLOW SMOOTH SHAKE ("oi line ei samne pichone"): after arriving, the word slides back and
       forth ALONG THE SAME CURVE it came in on (same pivot / radius), like a pendulum settling, NOT a spring
       bounce. The swing angle gets a smooth oscillation  amp * sin(2*pi*cyc*u) * env(u), u = 0..1 over L s.
       env rises with a sine (k = first 20 %) and falls with a raised cosine, so value AND speed start at 0
       (no kink after the ease-out) and the motion ends perfectly still. First lobe = back toward the entry side.
       o = {t0,d,A,dir,R,arc,amp(deg),cyc,L} */
    function pathCore(o) {
        return "var t0=" + o.t0.toFixed(4) + ",d=" + Math.max(0.0001, o.d).toFixed(4) + ",A=" + o.A.toFixed(3) +
            ",dir=" + o.dir + ",R=" + o.R.toFixed(2) + ",arc=" + o.arc + ";" +
            "var p=clamp((time-t0)/d,0,1);p=1-Math.pow(1-p,3);var a=dir*A*(1-p);" +
            "var tt=time-t0-d,L=" + Math.max(0.0001, o.L).toFixed(4) + ";" +
            "if(tt>0&&tt<L){var u=tt/L,k=0.2;var env=(u<k)?Math.sin(Math.PI/2*u/k):0.5*(1+Math.cos(Math.PI*(u-k)/(1-k)));" +
            "a+=dir*" + o.amp.toFixed(4) + "*Math.sin(2*Math.PI*" + o.cyc.toFixed(3) + "*u)*env;}" +
            "var r=a*Math.PI/180;";
    }
    function posPathExpr(o) {
        var X = o.ax ? 1 : 0, Y = o.ax ? 0 : 1;
        return pathCore(o) +
            "var v=[];for(var j=0;j<value.length;j++){v.push(value[j]);}" +
            "v[" + X + "]+=R*Math.sin(r);v[" + Y + "]+=arc*R*(1-Math.cos(r));v;";
    }
    /* rotation keeps following the curve tangent during the shake (that is what makes it read as "on the line") */
    function rotPathExpr(o) { return pathCore(o) + "value+arc*a;"; }
    /* scale: only the swing-in growth, no depth punch (no bounce) */
    function scalePathExpr(o) {
        return pathCore(o) + "var kk=linear(p,0,1," + (o.s0 / 100).toFixed(3) + ",1);" +
            "var v=[];for(var j=0;j<value.length;j++){v.push(j<2?value[j]*kk:value[j]);}v;";
    }
    /* v5 dust swirl: the v4 wiggly selector was ADDED to the stagger (selector mode Add), so letters floated
       randomly from the very first frame. Now: signed, deterministic per-letter amount that is exactly 0
       until that letter's own snap moment. */
    function swirlExpr(t0, spread, cd, order, seed, pw) {
        return staggerExpr(t0, spread, cd, order, seed, pw).replace(/100\*Math\.pow\(p,([0-9.]+)\);$/,
            "seedRandom(" + seed + "+i*29+5,true);var sg=(random()<0.5)?-1:1;sg*(0.5+random()*0.5)*100*Math.pow(p,$1);");
    }
    /* Roughen Edges "Border": glyphs erode from the edges into ragged grains during the outro. */
    function erodeBorderExpr(t0, od, maxB) {
        return "var p=clamp((time-" + f4(t0) + ")/" + f4(od) + ",0,1);Math.pow(p,1.4)*" + Number(maxB).toFixed(2) + ";";
    }
    /* Ash flake fill colour: starts as the letter colour (a piece of the letter), cools to ash grey. */
    function ashFillExpr(tb, life, c1, c2) {
        return "var u=clamp((time-" + f4(tb) + ")/" + f4(life * 0.35) + ",0,1);" +
            "var a=" + arrStr(c1.concat([1])) + ",b=" + arrStr(c2.concat([1])) + ";[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,1];";
    }
    /* Glow intensity that follows the shine band (0 outside a sweep). */
    function shineGlowExpr(ts, dur, every, amt) {
        return "var t=time-" + f4(ts) + ";" + (every > 0 ? "if(t>0){t=t%" + f4(every) + ";}" : "") +
            "(t<0||t>" + f4(dur) + ")?0:Math.sin(Math.PI*t/" + f4(dur) + ")*" + Number(amt).toFixed(3) + ";";
    }
    /* Neon hum: glow intensity breathes + buzzes a little forever. */
    function neonGlowExpr(base) {
        return "var b=" + Number(base).toFixed(3) + ";b*(0.85+0.1*Math.sin(time*6.2832*1.3)+0.05*Math.sin(time*6.2832*7.1));";
    }
    /* v5 scramble tint: 100 while char c is still a random glyph (T[c] .. T[c]+dur), else 0. */
    function scrambleTintExpr(T, dur) {
        return "var T=" + arrStr(T) + ";var i=textIndex-1;var a=0;" +
            "if(i>=0&&i<T.length&&time>=T[i]&&time<T[i]+" + f4(dur) + "){a=100;}a;";
    }
    /* v5.1: whole-layer erosion amount: exactly 0 before tA, eases in (p^2) to amt at tB. */
    function layerErodeExpr(tA, tB, amt) {
        return "var p=clamp((time-" + f4(tA) + ")/" + f4(Math.max(0.0001, tB - tA)) + ",0,1);p*p*" + Number(amt).toFixed(2) + ";";
    }
    /* ================= v6: CURVE SHAPE LIBRARY ================= */
    /* Every shape is a path u (0..1) -> [x, y] in a "comes from LEFT" frame: start x = -1, end exactly [0, 0]
       (= the word's final position), y + = down. Index 0 is the classic v5 round arc (pivot code, not here).
       Shapes follow the user's sketch (assets/reference/curve_shapes_user_sketch.png). */
    var CURVES = [
        { n: "Round arc (classic v5)", f: null },
        { n: "Hill (arch over)", f: function (u) { return [u - 1, -0.38 * Math.sin(Math.PI * u)]; } },
        { n: "Valley (dip under)", f: function (u) { return [u - 1, 0.38 * Math.sin(Math.PI * u)]; } },
        { n: "S-curve rising", f: function (u) { return [u - 1, 0.5 * (1 - u * u * (3 - 2 * u))]; } },
        { n: "S-curve falling", f: function (u) { return [u - 1, -0.5 * (1 - u * u * (3 - 2 * u))]; } },
        { n: "Wave (up-down)", f: function (u) { return [u - 1, -0.26 * Math.sin(2 * Math.PI * u)]; } },
        { n: "Wave (down-up)", f: function (u) { return [u - 1, 0.26 * Math.sin(2 * Math.PI * u)]; } },
        { n: "Quarter: drop in", f: function (u) { var a = u * Math.PI / 2; return [Math.sin(a) - 1, -0.75 * Math.cos(a)]; } },
        { n: "Quarter: rise in", f: function (u) { var a = u * Math.PI / 2; return [Math.sin(a) - 1, 0.75 * Math.cos(a)]; } },
        { n: "Hook from above", f: function (u) { var a = u * Math.PI / 2; return [-Math.cos(a), 0.8 * (Math.sin(a) - 1)]; } },
        { n: "Hook from below", f: function (u) { var a = u * Math.PI / 2; return [-Math.cos(a), -0.8 * (Math.sin(a) - 1)]; } },
        { n: "Swoop up (diagonal)", f: function (u) { return [u - 1, 0.65 * (1 - u) * (1 - u)]; } },
        { n: "Swoop down (diagonal)", f: function (u) { return [u - 1, -0.65 * (1 - u) * (1 - u)]; } },
        { n: "Steep rise, flat land", f: function (u) { var q = 1 - u; return [u - 1, 0.7 * q * q * q]; } },
        { n: "Steep fall, flat land", f: function (u) { var q = 1 - u; return [u - 1, -0.7 * q * q * q]; } },
        { n: "Bump + settle", f: function (u) { return [u - 1, -0.3 * Math.sin(2 * Math.PI * u) * (1 - u)]; } },
        { n: "Straight line", f: function (u) { return [u - 1, 0]; } }
    ];
    function curveNames() { var a = [], i; for (i = 0; i < CURVES.length; i++) { a.push(i + "  " + CURVES[i].n); } return a; }
    /* Sample shape ci, arc-length resampled to N points, mapped to pixel offsets.
       D = {ax, dir}: entry side (ax 0 = horizontal, dir -1 = from left/top). flip = +1/-1 mirrors the bulge.
       len = travel distance px, hgt = bulge scale (1 = as designed). Returns {P:[[x,y]..], L: total length px}. */
    function curvePoints(ci, D, flip, len, hgt, N) {
        N = N || 17;
        var f = CURVES[ci] && CURVES[ci].f ? CURVES[ci].f : CURVES[1].f, M = 200, raw = [], cum = [0], i, j;
        for (i = 0; i <= M; i++) {
            var q = f(i / M), main = -q[0] * D.dir * len, side = q[1] * flip * hgt * len;
            raw.push(D.ax ? [side, main] : [main, side]);
            if (i) { cum.push(cum[i - 1] + Math.sqrt(Math.pow(raw[i][0] - raw[i - 1][0], 2) + Math.pow(raw[i][1] - raw[i - 1][1], 2))); }
        }
        var L = cum[M], P = [];
        for (i = 0, j = 0; i < N; i++) {
            var s = L * i / (N - 1);
            while (j < M - 1 && cum[j + 1] < s) { j++; }
            var w = (cum[j + 1] - cum[j]) > 0 ? (s - cum[j]) / (cum[j + 1] - cum[j]) : 0;
            w = Math.max(0, Math.min(1, w));
            P.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * w, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * w]);
        }
        P[N - 1] = [0, 0];
        return { P: P, L: Math.max(1, L) };
    }
    function ptsStr(P) { var a = [], i; for (i = 0; i < P.length; i++) { a.push("[" + P[i][0].toFixed(1) + "," + P[i][1].toFixed(1) + "]"); } return "[" + a.join(",") + "]"; }
    /* Core expression for travel along a sampled curve + shake along the same curve.
       o = {P, L, t0, d, stag (s per char, used when pc), pc (1 = per character via textIndex), travel (1/0),
            shake (1/0), mode (0 smooth / 1 recoil), dist (px, smooth amplitude), cyc, len (s), sh (px recoil),
            freq, dec, rk (0..1 rotate along tangent)}
       Defines: p (eased 0..1), q (curve param incl. shake), c = [x,y] offset, ang (deg, relative to end tangent). */
    function curveCore(o) {
        return (o.PS ? curveMultiHead(o) :
            "var P=" + ptsStr(o.P) + ",N=P.length,Lt=" + o.L.toFixed(2) + ";" +
            "var ci=" + (o.pc ? "Math.max(0,textIndex-1)" : "0") + ";" +
            (o.T && o.T.length ? "var T=" + arrStr(o.T, 4) + ",ts=T[Math.min(T.length-1,ci)];" : "var ts=" + f4(o.t0) + "+ci*" + f4(o.stag || 0) + ";") +
            "var tsh=ts;") +
            "var d=" + f4(Math.max(0.0001, o.d)) + ";" +
            "var p=" + (o.travel ? "clamp((time-ts)/d,0,1);p=1-Math.pow(1-p,3);" : "1;") +
            "var tt=time-tsh-d,off=0;" +
            (o.shake ? (o.mode === 1 ?
                "if(tt>0){off=-" + Number(o.sh).toFixed(2) + "*Math.exp(-" + Number(o.dec).toFixed(3) + "*tt)*Math.sin(2*Math.PI*" + Number(o.freq).toFixed(3) + "*tt);}" :
                "var Ls=" + f4(Math.max(0.0001, o.len)) + ";if(tt>0&&tt<Ls){var u=tt/Ls,k=0.2;var env=(u<k)?Math.sin(Math.PI/2*u/k):0.5*(1+Math.cos(Math.PI*(u-k)/(1-k)));" +
                "off=-" + Number(o.dist).toFixed(2) + "*Math.sin(2*Math.PI*" + Number(o.cyc).toFixed(3) + "*u)*env;}") : "") +
            "var q=p+off/Lt;" +
            "function cv(q){if(q>=1){var e=P[N-1],g=P[N-2],m=(q-1)*(N-1);return [e[0]+(e[0]-g[0])*m,e[1]+(e[1]-g[1])*m];}" +
            "q=Math.max(0,q);var f=q*(N-1),i=Math.min(N-2,Math.floor(f)),u=f-i;" +
            "var a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],e=P[Math.min(N-1,i+2)],r=[];" +
            "for(var j=0;j<2;j++){r.push(0.5*((2*b[j])+(-a[j]+c[j])*u+(2*a[j]-5*b[j]+4*c[j]-e[j])*u*u+(-a[j]+3*b[j]-3*c[j]+e[j])*u*u*u));}return r;}" +
            "var c=cv(q);" +
            "function an(q){var h=0.5/(N-1),A=cv(q-h),B=cv(q+h);return Math.atan2(B[1]-A[1],B[0]-A[0])*180/Math.PI;}" +
            "var ang=an(q)-an(1);while(ang>180){ang-=360;}while(ang<-180){ang+=360;}ang*=" + Number(o.rk).toFixed(3) + ";";
    }
    /* v6.1 PER-WORD curves inside ONE text layer (Random curve on a multi-word line): every word gets its own
       sampled curve. o.PS = [{P,L}, ..] one per word, o.W = word index per character (spaces excluded, matches
       the "characters excluding spaces" selector), o.TW = word start times, o.FW = index of each word's first char.
       pc 1: every character travels on its word's curve (start T[ci] or TW[wi] + k*stag).
       pc 0: the word travels as one unit (all its chars share one start time = TW[wi]).
       o.wsh 1: shake starts after the word's LAST character arrived (word shakes as a unit). */
    function curveMultiHead(o) {
        var A = [], B = [], i;
        for (i = 0; i < o.PS.length; i++) { A.push(ptsStr(o.PS[i].P)); B.push(o.PS[i].L.toFixed(2)); }
        var h = "var PS=[" + A.join(",") + "],LS=[" + B.join(",") + "],W=[" + o.W.join(",") + "],TW=" + arrStr(o.TW, 4) + ",FW=[" + o.FW.join(",") + "];" +
            "var ci=Math.min(W.length-1,Math.max(0,textIndex-1)),wi=W[ci],P=PS[wi],N=P.length,Lt=LS[wi];";
        if (o.pc && o.T && o.T.length) { h += "var T=" + arrStr(o.T, 4) + ",ts=T[Math.min(T.length-1,ci)];"; }
        else if (o.pc) { h += "var ts=TW[wi]+(ci-FW[wi])*" + f4(o.stag || 0) + ";"; }
        else { h += "var ts=TW[wi];"; }
        if (o.wsh && o.pc) {
            h += "var lc=(wi+1<FW.length?FW[wi+1]:W.length)-1;" +
                (o.T && o.T.length ? "var tsh=T[Math.min(T.length-1,lc)];" : "var tsh=TW[wi]+(lc-FW[wi])*" + f4(o.stag || 0) + ";");
        } else { h += "var tsh=ts;"; }
        return h;
    }
    /* char -> word maps for curveMultiHead (counts non-space characters, like charCount) */
    function wordMaps(words) {
        var W = [], FW = [], i, j, n;
        for (i = 0; i < words.length; i++) {
            FW.push(W.length); n = Math.max(1, String(words[i]).replace(/\s/g, "").length);
            for (j = 0; j < n; j++) { W.push(i); }
        }
        return { W: W, FW: FW };
    }
    /* whole-word (layer) expressions */
    function curvePosExpr(o) { return curveCore(o) + "var v=[];for(var j=0;j<value.length;j++){v.push(value[j]);}v[0]+=c[0];v[1]+=c[1];v;"; }
    function curveRotExpr(o) { return curveCore(o) + "value+ang;"; }
    function curveScaleExpr(o, s0) {
        return curveCore(o) + "var kk=linear(p,0,1," + (s0 / 100).toFixed(3) + ",1);" +
            "var v=[];for(var j=0;j<value.length;j++){v.push(j<2?value[j]*kk:value[j]);}v;";
    }
    /* per-character selector amount: component k (0 = x, 1 = y, 2 = rotation) scaled to +-100 % of M */
    function curveSelExpr(o, k, M) {
        if (k === 3) { return curveCore(o) + "(1-p)*100;"; }   // per-char start-scale amount (animator value = start scale %)
        var v = k === 2 ? "ang" : "c[" + k + "]";
        return curveCore(o) + "clamp(" + v + "/" + Number(M).toFixed(2) + "*100,-100,100);";
    }
    /* largest |offset| reachable (incl. shake overshoot) -> animator property value for per-char selectors */
    function curveMax(o) {
        var m = 1, i;
        var G = o.PS || [{ P: o.P }], g;
        for (g = 0; g < G.length; g++) { for (i = 0; i < G[g].P.length; i++) { m = Math.max(m, Math.abs(G[g].P[i][0]), Math.abs(G[g].P[i][1])); } }
        return m * 1.25 + (o.shake ? (o.mode === 1 ? o.sh : o.dist) * 1.5 : 0) + 2;
    }
    /* Random curve picker: a shuffled "bag" so every word gets a different shape until all were used. */
    function pickCurve(bag, last) {
        if (!bag.length) {
            for (var i = 0; i < CURVES.length; i++) { bag.push(i); }
            for (var j = bag.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = bag[j]; bag[j] = bag[r]; bag[r] = t; }
            if (bag.length > 1 && bag[bag.length - 1] === last) { var z = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = z; }
        }
        return bag.pop();
    }
    /* classic v5 round arc (pivot R, swing angle A) sampled as curve points, so "Each character" mode can use it.
       o = {A, dir, R, arc, ax}; uniform in angle = uniform in arc length (circle). */
    function classicPts(o, N) {
        N = N || 17;
        var P = [], i, X = o.ax ? 1 : 0;
        for (i = 0; i < N; i++) {
            var r = o.dir * o.A * (1 - i / (N - 1)) * Math.PI / 180, q = [0, 0];
            q[X] = o.R * Math.sin(r); q[1 - X] = o.arc * o.R * (1 - Math.cos(r));
            P.push(q);
        }
        P[N - 1] = [0, 0];
        return { P: P, L: Math.max(1, Math.abs(o.R * o.A * Math.PI / 180)) };
    }
    // @@EXPR-END

    /* ---------------- parse pasted text ---------------- */
    /* v6: split one line into segments so marks can sit ANYWHERE in a line ("I am *Sample* now" -> 3 layers). */
    function splitMarks(s) {
        var re = /\*[^*]+\*|![^!]+!|_[^_]+_|#[^#]+#/g, out = [], last = 0, m, t;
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
    function randomizeScript(src, keepLines) {
        var TY = ["plain", "plain", "red", "red", "big", "outline", "fly"], last = "";
        if (keepLines) {
            /* v6.2: KEEP the user's own line breaks: every source line stays one line (words keep their order,
               each word gets random marks), blank lines stay scene breaks. */
            var L = String(src).split(/\r\n|\r|\n/), res = [], li, wi;
            for (li = 0; li < L.length; li++) {
                var ws = trim(L[li]).split(/\s+/), lineOut = [];
                for (wi = 0; wi < ws.length; wi++) {
                    if (!ws[wi]) { continue; }
                    var ty2; do { ty2 = TY[Math.floor(Math.random() * TY.length)]; } while (ty2 === last && ty2 !== "plain" && Math.random() < 0.7);
                    var t2 = markText(ty2, ws[wi].replace(/[\[\]]/g, ""));
                    if (t2) { lineOut.push(t2); last = ty2; }
                }
                if (lineOut.length) { res.push(lineOut.join(" ")); }
                else if (res.length && res[res.length - 1] !== "") { res.push(""); }
            }
            while (res.length && res[res.length - 1] === "") { res.pop(); }
            return res.join("\n");
        }
        var w = String(src).split(/\s+/), out = [], sc = [], lim = 2 + Math.floor(Math.random() * 2), i;
        for (i = 0; i < w.length; i++) {
            if (!w[i]) { continue; }
            var end = /[.!?\u0964]["')\]]*$/.test(w[i]), ty;
            do { ty = TY[Math.floor(Math.random() * TY.length)]; } while (ty === last && ty !== "plain" && Math.random() < 0.7);
            var t = markText(ty, w[i].replace(/[\[\]]/g, ""));
            if (t) { sc.push(t); last = ty; }
            if (sc.length && (end || sc.length >= lim)) { out.push(sc.join("\n")); sc = []; lim = 2 + Math.floor(Math.random() * 2); }
        }
        if (sc.length) { out.push(sc.join("\n")); }
        return out.join("\n\n");
    }
    function parseText(txt) {
        var raw = String(txt).split(/\r\n|\r|\n/), blocks = [], cur = [], i, s, st, m;
        for (i = 0; i < raw.length; i++) {
            s = trim(raw[i]);
            if (s === "") { if (cur.length) { blocks.push(cur); cur = []; } continue; }
            var D = null;   // v4: per-line entry side tag  [L] [R] [T]/[U] [B]/[D]
            var C = null;   // v6: per-line curve shape tag [C3] (number from the Curve shape list) or [CR] = random
            while ((m = s.match(/^\[(L|R|T|U|B|D|CR|C\d+)\]\s*/i))) {
                var tg = m[1].toUpperCase();
                if (tg.charAt(0) === "C") { C = (tg === "CR") ? -1 : parseInt(tg.substring(1), 10); }
                else {
                    D = (tg === "L") ? { ax: 0, dir: -1 } : (tg === "R") ? { ax: 0, dir: 1 } :
                        (tg === "T" || tg === "U") ? { ax: 1, dir: -1 } : { ax: 1, dir: 1 };
                }
                s = trim(s.substring(m[0].length));
            }
            var segs = splitMarks(s), si;
            for (si = 0; si < segs.length; si++) {
                s = segs[si]; st = "white";
                if ((m = s.match(/^\*(.+)\*$/))) { st = "red"; s = m[1]; }
                else if ((m = s.match(/^!(.+)!$/))) { st = "big"; s = m[1]; }
                else if ((m = s.match(/^_(.+)_$/))) { st = "outline"; s = m[1]; }
                else if ((m = s.match(/^#(.+)#$/))) { st = "fly"; s = m[1]; }
                s = trim(s);
                if (!s) { continue; }
                cur.push({ text: s, style: st, words: s.split(/\s+/), times: [], tagD: D, tagC: C });
            }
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
        } else if (line.style === "red" || line.style === "fly") {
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

    /* char appear times: word i starts at line.times[i], its letters every fpc frames (clipped before next word) */
    function charTimesFor(line, fpc, fd) {
        var out = [], i, j;
        for (i = 0; i < line.words.length; i++) {
            var n = Math.max(1, charCount(line.words[i])), t0 = line.times[i], step = fpc * fd;
            if (i + 1 < line.words.length && n > 1 && t0 + step * n > line.times[i + 1] - fd * 0.5) {
                step = Math.max(fd * 0.25, (line.times[i + 1] - fd * 0.5 - t0) / n);
            }
            for (j = 0; j < n; j++) { out.push(t0 + step * j); }
        }
        return out;
    }
    function addExprSel(l, ai, expr) {
        var si = addSelector(l, ai, "ADBE Text Expressible Selector");
        try { SEL(l, ai, si).property("ADBE Text Range Type2").setValue(2); } catch (e) {}   // chars excl. spaces
        try { SEL(l, ai, si).property("ADBE Text Expressible Amount").expression = expr; } catch (e1) {}
        return si;
    }
    /* v3 reveal for "fly" (#word#) and small white type-on: smooth per-letter, expression driven */
    function addRevealV3(l, line, S, fd) {
        var T, ai;
        if (line.style === "fly") {
            T = charTimesFor(line, S.flyFrames, fd);
            ai = addAnimator(l, "Reveal (fly)");
            addAnimProp(l, ai, "ADBE Text Opacity", 0);
            addAnimProp(l, ai, "ADBE Text Scale 3D", [260, 260, 100]);
            addAnimProp(l, ai, "ADBE Text Position 3D", S.letterDir && line.D ? letterOffset(line.D, line.size, 0.9) : [line.size * 0.5, -line.size * 0.45, 0]);
            addAnimProp(l, ai, "ADBE Text Rotation", rnd(-35, 35));
            addAnimProp(l, ai, "ADBE Text Blur", [line.size * 0.15, line.size * 0.05]);
            addExprSel(l, ai, revealCharExpr(T, S.flyFrames * 2 * fd));
            // letters land spaced, then the word tightens
            var ti = addAnimator(l, "Tighten");
            addAnimProp(l, ti, "ADBE Text Tracking Amount", S.flySpread);
            try {
                var tr = A(l, ti).property("ADBE Text Animator Properties").property("ADBE Text Tracking Amount");
                var tLast = T[T.length - 1] + S.flyFrames * 2 * fd;
                tr.setValueAtTime(tLast, S.flySpread);
                tr.setValueAtTime(tLast + S.tightFrames * fd, 0);
                tr.setTemporalEaseAtKey(1, [new KeyframeEase(0, 33)], [new KeyframeEase(0, 33)]);
                tr.setTemporalEaseAtKey(2, [new KeyframeEase(0, 80)], [new KeyframeEase(0, 80)]);
            } catch (e) {}
        } else {   // small white, letter by letter
            T = charTimesFor(line, S.charFrames, fd);
            ai = addAnimator(l, "Reveal (type)");
            addAnimProp(l, ai, "ADBE Text Opacity", 0);
            addAnimProp(l, ai, "ADBE Text Scale 3D", [75, 75, 100]);
            addAnimProp(l, ai, "ADBE Text Position 3D", [0, line.size * 0.25, 0]);
            addAnimProp(l, ai, "ADBE Text Blur", [4, 4]);
            addExprSel(l, ai, revealCharExpr(T, S.popFrames * fd));
            if (S.trackAmt) {   // letters start overlapped ("andhe") and open to normal spacing
                var oi = addAnimator(l, "Track Open");
                addAnimProp(l, oi, "ADBE Text Tracking Amount", -Math.abs(S.trackAmt));
                addExprSel(l, oi, revealCharExpr(T, S.trackFrames * fd));
            }
        }
        return T;
    }

    /* Reveal: word-pop (white) or typewriter letter-pop (emphasis) */
    function addReveal(l, line, S, fd) {
        if (line.style === "fly" || (line.style === "white" && S.smallType)) { return addRevealV3(l, line, S, fd); }
        var isWhite = line.style === "white";
        var ai = addAnimator(l, "Reveal");
        addAnimProp(l, ai, "ADBE Text Opacity", 0);
        if (isWhite) {
            addAnimProp(l, ai, "ADBE Text Scale 3D", [70, 70, 100]);
            addAnimProp(l, ai, "ADBE Text Position 3D", [0, line.size * 0.35, 0]);
            addAnimProp(l, ai, "ADBE Text Blur", [6, 6]);
        } else {
            addAnimProp(l, ai, "ADBE Text Scale 3D", [45, 45, 100]);
            addAnimProp(l, ai, "ADBE Text Position 3D", S.letterDir && line.D ? letterOffset(line.D, line.size, 0.45) : [0, line.size * 0.18, 0]);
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
        var cum = 0, charTimes = [], j;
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
            if (!isWhite) {   // moment each character starts to appear (for the white flash)
                for (j = 0; j < units[i]; j++) { charTimes.push(t0 + (t1 - t0) * j / units[i]); }
            }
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
        return charTimes;
    }

    /* v2: WHITE ELECTRIC FLASH — each letter flickers white as it appears (+ optional glow burst) */
    function addFlash(l, line, S, charTimes, fd) {
        if (!charTimes || !charTimes.length) { return; }
        var P = flashPattern(S.flashFrames);
        var ai = addAnimator(l, "White Flash");
        addAnimProp(l, ai, "ADBE Text Fill Color", [1, 1, 1]);
        if (line.style === "outline") { addAnimProp(l, ai, "ADBE Text Stroke Color", [1, 1, 1]); }
        addAnimProp(l, ai, "ADBE Text Scale 3D", [100 + S.flashScale, 100 + S.flashScale, 100]);
        if (S.streak > 0) {   // white motion-blur streak while white (reference: smeared over-exposed letters)
            addAnimProp(l, ai, "ADBE Text Blur", [line.size * S.streak / 100, line.size * S.streak / 400]);
        }
        var si = addSelector(l, ai, "ADBE Text Expressible Selector");
        try { SEL(l, ai, si).property("ADBE Text Range Type2").setValue(2); } catch (e) {}   // chars excl. spaces
        try { SEL(l, ai, si).property("ADBE Text Expressible Amount").expression =
            flashSelectorExpr(charTimes, fd, P, S.flashAmt); } catch (e1) {}

        if (!S.flashGlow) { return; }
        try {
            l.property("ADBE Effect Parade").addProperty("ADBE Glo2");
            var fx = l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties);
            fx.name = "KT Flash Glow";
            try { fx.property("ADBE Glo2-0002").setValue(85); } catch (e2) {}                 // threshold: only white glows
            try { fx.property("ADBE Glo2-0003").setValue(Math.max(10, line.size * 0.3)); } catch (e3) {} // radius
            try { fx.property("ADBE Glo2-0004").expression = glowExpr(charTimes, fd, P, S.glowAmt); } catch (e4) {}
        } catch (e5) {}
    }

    /* v2: CURVED SWING-IN + FRONT-BACK SETTLE SHAKE (layer transform expressions) */
    /* v6: which curve shape this line uses. -1 / "Random" = shuffled bag (different shape per word). */
    function lineCurve(line, S) {
        var c = (line.tagC !== null && line.tagC !== undefined) ? line.tagC : S.curveShape;
        line.curveRandom = 0;
        if (c < 0 || c >= CURVES.length) {
            if (!S.curveBag) { S.curveBag = []; }
            c = pickCurve(S.curveBag, S.lastCurve); S.lastCurve = c;
            line.curveRandom = 1;   // v6.1: Random -> every WORD of a multi-word layer gets its own shape
        }
        return c;
    }
    /* v6: travel along a library curve (or the classic arc in per-character mode) + shake along the same curve.
       Whole word -> layer Position/Rotation/Scale.  Each character -> Text animators (Position X, Y, Rotation,
       Scale) with Expressible selectors (amount = offset / M * 100, because selector amounts are limited to +-100 %). */
    function addCurveMotion(l, line, S, fd, ci, o, charTimes) {
        var comp = l.containingComp, D = line.D || { ax: 0, dir: -1 };
        var flip = S.curveFlip === 1 ? -1 : (S.curveFlip === 2 ? (Math.random() < 0.5 ? -1 : 1) : 1);
        var cp = ci === 0 ? classicPts(o) : curvePoints(ci, D, flip, comp.width * S.curveLen / 100, S.curveBend / 100);
        var pc = S.curveTarget === 1;
        var c = {
            P: cp.P, L: cp.L, t0: line.times[0], d: o.d, stag: S.curveStag * fd, pc: pc ? 1 : 0, travel: S.swing ? 1 : 0,
            shake: S.shake ? 1 : 0, mode: S.shakeMode === 1 ? 1 : 0,
            dist: line.size * S.curveShake / 100, cyc: S.pathCycles, len: S.pathFrames * fd,
            sh: line.size * S.shakePush / 100, freq: S.shakeFreq, dec: S.shakeDecay, rk: S.curveRot / 100
        };
        if (pc && charTimes && charTimes.length && S.curveStag <= 0) { c.T = charTimes; }
        var tg = l.property("ADBE Transform Group");
        /* v6.1: Random curve + several words in ONE layer -> a different shape per word (per-char animators,
           whole-word mode = all chars of a word share one start time; word shake stays inside the animators). */
        if (line.curveRandom && line.words && line.words.length > 1) {
            var PS = [{ P: cp.P, L: cp.L }], wi, wc;
            for (wi = 1; wi < line.words.length; wi++) {
                wc = pickCurve(S.curveBag, S.lastCurve); S.lastCurve = wc;
                PS.push(wc === 0 ? classicPts(o) : curvePoints(wc, D, flip, comp.width * S.curveLen / 100, S.curveBend / 100));
            }
            var mp = wordMaps(line.words), TW = [];
            for (wi = 0; wi < line.words.length; wi++) { TW.push(line.times[wi] !== undefined ? line.times[wi] : line.times[0]); }
            c.PS = PS; c.W = mp.W; c.FW = mp.FW; c.TW = TW;
            c.wsh = (c.shake && S.shakeTarget === 1) ? 1 : 0;
            if (!pc) { c.T = null; c.wsh = 0; }
            var Mm = curveMax(c), am;
            am = addAnimator(l, "Curve X"); addAnimProp(l, am, "ADBE Text Position 3D", [Mm, 0, 0]); addExprSel(l, am, curveSelExpr(c, 0, Mm));
            am = addAnimator(l, "Curve Y"); addAnimProp(l, am, "ADBE Text Position 3D", [0, Mm, 0]); addExprSel(l, am, curveSelExpr(c, 1, Mm));
            if (c.rk) { am = addAnimator(l, "Curve Rot"); addAnimProp(l, am, "ADBE Text Rotation", 90); addExprSel(l, am, curveSelExpr(c, 2, 90)); }
            if (c.travel && o.s0 !== 100) { am = addAnimator(l, "Curve Scale"); addAnimProp(l, am, "ADBE Text Scale 3D", [o.s0, o.s0, 100]); addExprSel(l, am, curveSelExpr(c, 3, 1)); }
            return;
        }
        if (!pc) {
            try { tg.property("ADBE Position").expression = curvePosExpr(c); } catch (e) {}
            try { tg.property("ADBE Rotate Z").expression = curveRotExpr(c); } catch (e1) {}
            try { tg.property("ADBE Scale").expression = curveScaleExpr(c, o.s0); } catch (e2) {}
            return;
        }
        var wordShake = c.shake && S.shakeTarget === 1;   // characters travel, the WHOLE word shakes afterwards
        if (wordShake) { c.shake = 0; }
        var M = curveMax(c), ai;
        ai = addAnimator(l, "Curve X"); addAnimProp(l, ai, "ADBE Text Position 3D", [M, 0, 0]); addExprSel(l, ai, curveSelExpr(c, 0, M));
        ai = addAnimator(l, "Curve Y"); addAnimProp(l, ai, "ADBE Text Position 3D", [0, M, 0]); addExprSel(l, ai, curveSelExpr(c, 1, M));
        if (c.rk) { ai = addAnimator(l, "Curve Rot"); addAnimProp(l, ai, "ADBE Text Rotation", 90); addExprSel(l, ai, curveSelExpr(c, 2, 90)); }
        if (c.travel && o.s0 !== 100) { ai = addAnimator(l, "Curve Scale"); addAnimProp(l, ai, "ADBE Text Scale 3D", [o.s0, o.s0, 100]); addExprSel(l, ai, curveSelExpr(c, 3, 1)); }
        if (wordShake) {
            var n = Math.max(1, charCount(line.text)), last = c.T ? c.T[c.T.length - 1] : c.t0 + (n - 1) * c.stag;
            var w = { P: c.P, L: c.L, t0: last, d: c.d, stag: 0, pc: 0, travel: 0, shake: 1, mode: c.mode, dist: c.dist,
                      cyc: c.cyc, len: c.len, sh: c.sh, freq: c.freq, dec: c.dec, rk: c.rk };
            try { tg.property("ADBE Position").expression = curvePosExpr(w); } catch (e3) {}
            try { tg.property("ADBE Rotate Z").expression = curveRotExpr(w); } catch (e4) {}
        }
    }
    function addMotion(l, line, S, fd, charTimes) {
        var D = line.D || { ax: 0, dir: -1 }, dir = D.dir;   // v4: side chosen by pickDir() or a [L]/[R]/[T]/[B] tag
        var arc = S.arcDir === 1 ? -1 : (S.arcDir === 2 ? (Math.random() < 0.5 ? -1 : 1) : 1);
        var o = {
            t0: line.times[0], d: S.swingFrames * fd,
            A: S.swing ? S.swingAngle : 0, dir: dir, R: l.containingComp.height * S.swingRadius / 100, arc: arc,
            dec: S.shakeDecay, freq: S.shakeFreq,
            sh: S.shake ? line.size * S.shakePush / 100 : 0,
            dep: S.shake ? S.shakeDepth : 0,
            wob: S.shake ? S.shakeRot : 0,
            s0: S.swing ? S.swingScale : 100,
            ax: D.ax,
            amp: S.shake ? S.pathAmp : 0, cyc: S.pathCycles, L: S.pathFrames * fd
        };
        var ci = lineCurve(line, S);
        line.curve = ci;
        if (ci > 0 || S.curveTarget === 1) {   // v6: library shape, or per-character travel (classic arc sampled)
            if (!o.R) { o.R = l.containingComp.height * 0.55; }
            if (!o.A) { o.A = 40; }
            addCurveMotion(l, line, S, fd, ci, o, charTimes);
            return dir;
        }
        var tg = l.property("ADBE Transform Group");
        if (S.shakeMode === 0) {   // v5: smooth shake ALONG the arrival curve (no recoil / no depth bounce)
            if (!o.R) { o.R = l.containingComp.height * 0.55; }
            try { tg.property("ADBE Position").expression = posPathExpr(o); } catch (e3) {}
            try { tg.property("ADBE Rotate Z").expression = rotPathExpr(o); } catch (e4) {}
            try { tg.property("ADBE Scale").expression = scalePathExpr(o); } catch (e5) {}
            return dir;
        }
        try { tg.property("ADBE Position").expression = posExpr(o); } catch (e) {}
        try { tg.property("ADBE Rotate Z").expression = rotExpr(o); } catch (e1) {}
        try { tg.property("ADBE Scale").expression = scaleExpr(o); } catch (e2) {}
        return dir;
    }

    /* v3: white OUTLINE ghost echo that trails behind the word while it flashes (call after layout+parenting) */
    function addGhost(l, line, S, charTimes, fd, dir, ax) {
        try {
            var g = l.duplicate();
            g.name = l.name + " (ghost)";
            g.moveAfter(l);
            var tp = g.property("ADBE Text Properties").property("ADBE Text Document"), td = tp.value;
            td.applyFill = false; td.applyStroke = true; td.strokeColor = [1, 1, 1];
            td.strokeWidth = Math.max(2, line.size * 0.03);
            tp.setValue(td);
            var tg = g.property("ADBE Transform Group"), off = line.size * S.ghostOff / 100;
            tg.property("ADBE Opacity").expression = ghostExpr(charTimes, fd, flashPattern(S.flashFrames), S.ghostAmt);
            // content shift = (dir*off, 0.4*off): behind the arrival side, slightly below (anchor moves the other way)
            tg.property("ADBE Anchor Point").expression = ax ?
                "value+[" + (-0.4 * off).toFixed(2) + "," + (-dir * off).toFixed(2) + "];" :
                "value+[" + (-dir * off).toFixed(2) + "," + (-0.4 * off).toFixed(2) + "];";
            return g;
        } catch (e) { return null; }
    }

    /* v3: small red / white pixel squares glitching around a red word on intro (shape layer parented to the text) */
    function addPixels(comp, l, line, S, fd, t0) {
        try {
            var r = l.sourceRectAtTime(t0 + 12 * fd, false), sl = comp.layers.addShape(), n = Math.round(S.pixCount), k;
            sl.name = "KT Pixels " + line.text;
            sl.inPoint = l.inPoint; sl.outPoint = Math.min(l.outPoint, t0 + (S.pixFrames + 1) * fd);
            var root = function () { return sl.property("ADBE Root Vectors Group"); };
            for (k = 0; k < n; k++) {
                root().addProperty("ADBE Vector Group");
                var gi = root().numProperties;
                var G = function () { return root().property(gi).property("ADBE Vectors Group"); };
                var sz = Math.max(2, Math.round(line.size * rnd(0.02, 0.07)));
                var x = r.left + rnd(-0.1, 1.1) * r.width, y = r.top + rnd(-0.25, 1.25) * r.height;
                G().addProperty("ADBE Vector Shape - Rect");
                G().property(1).property("ADBE Vector Rect Size").setValue([sz, sz]);
                G().property(1).property("ADBE Vector Rect Position").setValue([x, y]);
                G().addProperty("ADBE Vector Graphic - Fill");
                G().property(2).property("ADBE Vector Fill Color").setValue(Math.random() < 0.7 ? S.red : [1, 1, 1]);
                root().property(gi).property("ADBE Vector Transform Group").property("ADBE Vector Group Opacity").expression =
                    pixelExpr(t0, fd, Math.round(S.pixFrames), Math.floor(rnd(1, 99999)), 0.55);
            }
            sl.parent = l;
            sl.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
            sl.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
            sl.moveBefore(l);
            return sl;
        } catch (e) { return null; }
    }

    /* v3: white flash transition (light burst) at a scene change */
    function addFlashTransition(comp, t, fd) {
        try {
            var dur = 9 * fd, sl = comp.layers.addSolid([1, 1, 1], "KT White Flash", comp.width, comp.height, comp.pixelAspect, dur);
            sl.startTime = t - 3 * fd; sl.inPoint = t - 3 * fd; sl.outPoint = t + 6 * fd;
            var op = sl.property("ADBE Transform Group").property("ADBE Opacity");
            op.setValuesAtTimes([t - 3 * fd, t - fd, t + fd, t + 6 * fd], [0, 100, 95, 0]);
            sl.moveToBeginning();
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

    /* v5: fully adjustable drop shadow (Look tab): colour, opacity %, angle, distance, softness */
    function addShadow(l, S) {
        try {
            l.property("ADBE Effect Parade").addProperty("ADBE Drop Shadow");
            var fx = l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties);
            fx.name = "KT Shadow";
            try { fx.property("ADBE Drop Shadow-0001").setValue(S.shColor); } catch (e1) {}                       // colour
            try { fx.property("ADBE Drop Shadow-0002").setValue(Math.max(0, Math.min(100, S.shOpacity)) * 2.55); } catch (e2) {} // 0-255
            try { fx.property("ADBE Drop Shadow-0003").setValue(S.shAngle); } catch (e3) {}                       // direction
            try { fx.property("ADBE Drop Shadow-0004").setValue(Math.max(0, S.shDist)); } catch (e4) {}           // distance
            try { fx.property("ADBE Drop Shadow-0005").setValue(Math.max(0, S.shSoft)); } catch (e5) {}           // softness
        } catch (e) {}
    }


    /* ================= v4: direction ================= */
    /* Pick the entry side for the next moving line from the "Comes from" dropdown. */
    function pickDir(S) {
        var c = S.swingCount++, r = Math.random();
        var four = [{ ax: 0, dir: -1 }, { ax: 1, dir: -1 }, { ax: 0, dir: 1 }, { ax: 1, dir: 1 }];  // L, T, R, B
        switch (S.swingDir) {
            case 1: return { ax: 0, dir: -1 };                      // Left
            case 2: return { ax: 0, dir: 1 };                       // Right
            case 3: return { ax: 0, dir: r < 0.5 ? -1 : 1 };        // Random L/R
            case 4: return { ax: 1, dir: -1 };                      // Top
            case 5: return { ax: 1, dir: 1 };                       // Bottom
            case 6: return { ax: 1, dir: c % 2 === 0 ? -1 : 1 };    // Alternate T/B
            case 7: return four[c % 4];                             // Cycle L-T-R-B
            case 8: return four[Math.floor(r * 4) % 4];             // Random any side
            default: return { ax: 0, dir: c % 2 === 0 ? -1 : 1 };   // Alternate L/R
        }
    }
    /* Per-letter start offset on the entry side (k = distance in text sizes) with a little sideways scatter. */
    function letterOffset(D, size, k) {
        var v = dirVec(D.ax, D.dir), side = rnd(-0.15, 0.15) * size;
        return [v[0] * size * k + (D.ax ? side : 0), v[1] * size * k + (D.ax ? 0 : side), 0];
    }

    /* ================= v4: effect helpers ================= */
    function addFx(l, match, name) {
        l.property("ADBE Effect Parade").addProperty(match);
        var fx = l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties);
        if (name) { fx.name = name; }
        return fx;
    }
    /* set a value or expression on the first effect param that exists (match names first, then English names) */
    function fxSet(fx, keys, val, isExpr) {
        for (var i = 0; i < keys.length; i++) {
            try {
                var pr = fx.property(keys[i]);
                if (pr) { if (isExpr) { pr.expression = val; } else { pr.setValue(val); } return true; }
            } catch (e) {}
        }
        return false;
    }
    function windVec(S, D) {
        var w = S.windDir, V = [[0.85, -0.53], [1, 0], [-1, 0], [0, -1], [-0.85, -0.53], [0.85, 0.53]];
        if (w === 6) { var m = dirVec(D.ax, D.dir); return [-m[0] * 0.9 + (D.ax ? 0.3 : 0), -m[1] * 0.9 - (D.ax ? 0 : 0.35)]; }
        if (w === 7) { var a = rnd(0, 2 * Math.PI); return [Math.cos(a), Math.sin(a) * 0.8 - 0.2]; }
        return V[w] || V[0];
    }
    function dustOrder(S, wind) {
        if (S.dustOrder === 1) { return 0; }
        if (S.dustOrder === 2) { return 1; }
        if (S.dustOrder === 3) { return 3; }
        if (S.dustOrder === 4) { return wind[0] >= 0 ? 0 : 1; }   // upwind side first
        return 2;                                                // random (Thanos)
    }

    /* ================= v4: THANOS-SNAP DUST OUTRO (text animators + erosion) ================= */
    function addDust(l, line, S, t0, od, fd, wind) {
        var seed = Math.floor(rnd(1, 99999)), order = dustOrder(S, wind), z = line.size;
           // v6: intensity scales the erosion
        var spread = od * 0.55, cd = od * 0.45, dist = z * (1.2 + 2.5 * S.windAmt / 100);
        // 1) letters lose their colour and turn into grey ash just before they crumble
        var ti = addAnimator(l, "Dust Ash Tint");
        addAnimProp(l, ti, "ADBE Text Fill Color", S.ashColor);
        if (line.style === "outline") { addAnimProp(l, ti, "ADBE Text Stroke Color", S.ashColor); }
        addExprSel(l, ti, staggerExpr(t0 - od * 0.15, spread, od * 0.22, order, seed, 1));
        // 2) each letter blows away in the wind: drift, spin, blur, shrink, fade
        var di = addAnimator(l, "Dust Drift");
        addAnimProp(l, di, "ADBE Text Position 3D", [wind[0] * dist, wind[1] * dist, 0]);
        addAnimProp(l, di, "ADBE Text Rotation", rnd(-60, 60));
        addAnimProp(l, di, "ADBE Text Blur", [z * 0.08, z * 0.08]);   // v5: less blur -> reads as grains, not a fade
        var ks = Math.max(0, 70 / K); addAnimProp(l, di, "ADBE Text Scale 3D", [ks, ks, 100]);   // v6: more intensity = letters shrink to grains
        addAnimProp(l, di, "ADBE Text Opacity", 0);
        addExprSel(l, di, staggerExpr(t0, spread, cd, order, seed, 2));
        // 3) v5 per-letter swirl: signed, deterministic, EXACTLY 0 until that letter snaps.
        //    (v4 used a Wiggly selector in ADD mode -> every letter floated randomly from frame 1 = the bug.)
        var wi = addAnimator(l, "Dust Swirl");
        addAnimProp(l, wi, "ADBE Text Position 3D", [-wind[1] * z * 0.6, wind[0] * z * 0.6, 0]);
        addAnimProp(l, wi, "ADBE Text Rotation", 45);
        addExprSel(l, wi, swirlExpr(t0, spread, cd, order, seed, 1.5));
        // 4) the glyph edges erode and turn to grain (whole layer, ramps up during the outro)
        if (S.erode) {
            // v5.1: these effects act on the WHOLE layer. Starting them at t0 made letters that had not snapped
            // yet wobble / float (Turbulent Displace moves every pixel). Now they stay at exactly 0 until the LAST
            // letter has begun its own snap (t0 + spread), so still letters stay perfectly still.
            var ramp = function (amt) { return layerErodeExpr(t0 + spread, t0 + od, amt); };
            try {
                var td = addFx(l, "ADBE Turbulent Displace", "KT Dust Erode");
                fxSet(td, ["ADBE Turbulent Displace-0002", "Amount"], ramp(60 * EA / 100), true);
                fxSet(td, ["ADBE Turbulent Displace-0003", "Size"], Math.max(4, z * 0.06));
                fxSet(td, ["ADBE Turbulent Displace-0005", "Complexity"], 3);
                fxSet(td, ["ADBE Turbulent Displace-0006", "Evolution"], "time*180", true);
            } catch (e5) {}
            try {
                var sc = addFx(l, "ADBE Scatter", "KT Dust Grain");
                fxSet(sc, ["ADBE Scatter-0001", "Scatter Amount"], ramp(Math.min(1000, z * 1.5 * EA / 100)), true);
            } catch (e6) {}
            // v5: Roughen Edges eats the glyphs from the outside in -> ragged, grainy ash edges (clearly not a fade)
            try {
                var re = addFx(l, "ADBE Roughen Edges", "KT Ash Erode");
                fxSet(re, ["ADBE Roughen Edges-0003", "Border"], erodeBorderExpr(t0, od, Math.max(4, z * 0.22 * EA / 100)), true);
                fxSet(re, ["ADBE Roughen Edges-0004", "Edge Sharpness"], 1.2);
                fxSet(re, ["ADBE Roughen Edges-0005", "Fractal Influence"], 1);
                fxSet(re, ["ADBE Roughen Edges-0006", "Scale"], 25);
                fxSet(re, ["ADBE Roughen Edges-0009", "Complexity"], 4);
                fxSet(re, ["ADBE Roughen Edges-0010", "Evolution"], "time*240", true);
            } catch (e7) {}
        }
        return { order: order, spread: spread, cd: cd };
    }

    /* v4: ash flakes (shape layer parented to the text): hundreds of small grey/coloured flakes born where
       the letters crumble, then carried away by the wind with a swirl. Call after layout. */
    function addAshParticles(comp, l, line, S, t0, od, fd, wind, di) {
        try {
            var r = l.sourceRectAtTime(Math.max(l.inPoint, t0 - fd), false), n = Math.min(1500, Math.round(S.dustCount * (S.dustInt || 100) / 100)), k;   // v6: intensity = more grains
            if (n < 1 || r.width <= 0) { return null; }
            var life = Math.max(4 * fd, S.dustLife * fd), z = line.size;
            var dist = comp.width * S.windAmt / 100, sp = dist / (life * 1.4);
            var sl = comp.layers.addShape();
            sl.name = "KT Ash " + line.text;
            sl.inPoint = Math.max(l.inPoint, t0 - fd);
            sl.outPoint = t0 + od + life + 2 * fd;
            var col = line.style === "big" ? [1, 1, 1] : S.red;
            var pal = [S.ashColor, [S.ashColor[0] * 0.6, S.ashColor[1] * 0.6, S.ashColor[2] * 0.6],
                       [Math.min(1, S.ashColor[0] * 1.35), Math.min(1, S.ashColor[1] * 1.35), Math.min(1, S.ashColor[2] * 1.35)]];
            var root = function () { return sl.property("ADBE Root Vectors Group"); };
            for (k = 0; k < n; k++) {
                root().addProperty("ADBE Vector Group");
                var gi = root().numProperties;
                var G = function () { return root().property(gi).property("ADBE Vectors Group"); };
                var u = Math.random(), x = r.left + u * r.width;
                var y = r.top + (0.15 + 0.7 * Math.random()) * r.height;
                var f = di.order === 1 ? 1 - u : (di.order === 2 ? Math.random() : (di.order === 3 ? Math.abs(u - 0.5) * 2 : u));
                var tb = t0 + f * di.spread + rnd(0, di.cd * 0.7);
                var w = Math.max(0.5, rnd(S.dustSizeMin || 1, Math.max(S.dustSizeMin || 1, S.dustSizeMax || 4)));   // v6: user particle size (px)
                G().addProperty("ADBE Vector Shape - Rect");
                G().property(1).property("ADBE Vector Rect Size").setValue([w, w * rnd(0.4, 1)]);
                G().addProperty("ADBE Vector Graphic - Fill");
                G().property(2).property("ADBE Vector Fill Color").setValue(pal[k % 3]);
                // v5: a flake starts as a piece of the letter (letter colour) and cools to ash grey
                try { G().property(2).property("ADBE Vector Fill Color").expression = ashFillExpr(tb, life, col, pal[k % 3]); } catch (eF) {}
                var T = function () { return root().property(gi).property("ADBE Vector Transform Group"); };
                var lf = life * rnd(0.6, 1.3), turb = S.dustTurb * rnd(0.4, 1.2);
                T().property("ADBE Vector Position").expression =
                    ashPosExpr(tb, x, y, wind[0] * sp * rnd(0.6, 1.4), wind[1] * sp * rnd(0.6, 1.4) - z * rnd(0.2, 1.0), turb, lf, Math.floor(rnd(1, 99999)));
                T().property("ADBE Vector Group Opacity").expression = ashOpacityExpr(tb, lf, fd);
                T().property("ADBE Vector Scale").expression = ashScaleExpr(tb, lf);
                T().property("ADBE Vector Rotation").expression = ashRotExpr(tb, rnd(-540, 540));
            }
            sl.parent = l;
            sl.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([0, 0]);
            sl.property("ADBE Transform Group").property("ADBE Position").setValue([0, 0]);
            sl.moveBefore(l);
            return sl;
        } catch (e) { return null; }
    }

    /* v6.2: Thanos dust with CC Particle World (built into AE). A comp-size solid parented to the text layer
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
            // v6.3: Particle Type popup is 1-based: 1 Line, 2 Star, 3 Shaded Sphere, 4 Faded Sphere, 5 Darken & Faded,
            // 6 Bubble, 7 Motion Polygon, 8 Motion Square ... (CycoreFX manual). v6.2 used 8 = squares by mistake.
            grp("Particle", "Particle Type", 4);   // Faded Sphere = soft round ash grain
            grp("Particle", "Birth Size", Math.max(0.002, avg / W * 2.5)); grp("Particle", "Death Size", Math.max(0.001, avg / W * 1.2));
            // v6.4: "KT Dust Size %" slider on this solid scales Birth/Death Size live (Effect Controls) -> no code edit needed
            try {
                var ksl = ep.addProperty("ADBE Slider Control"); ksl.name = "KT Dust Size %";
                ksl.property(1).setValue(Math.max(1, S.dustCCSize || 100));
                var kx = 'value * effect("KT Dust Size %")(1) / 100;';
                fx.property("Particle").property("Birth Size").expression = kx;
                fx.property("Particle").property("Death Size").expression = kx;
            } catch (eK) {}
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

    /* v4: Digital glitch-out exit: letters blink out in random order with a sideways jump + white tint */
    function addGlitchOut(l, line, S, t0, od, fd) {
        var seed = Math.floor(rnd(1, 99999));
        var ai = addAnimator(l, "Glitch Out");
        addAnimProp(l, ai, "ADBE Text Opacity", 0);
        addAnimProp(l, ai, "ADBE Text Scale 3D", [100, 20, 100]);
        addAnimProp(l, ai, "ADBE Text Position 3D", [line.size * 0.2 * (Math.random() < 0.5 ? -1 : 1), 0, 0]);
        addExprSel(l, ai, glitchOutExpr(t0, od * 0.6, fd, 4, seed));
        var wi = addAnimator(l, "Glitch Out Tint");
        addAnimProp(l, wi, "ADBE Text Fill Color", [1, 1, 1]);
        addExprSel(l, wi, glitchOutExpr(t0 - 2 * fd, od * 0.6, fd, 4, seed));
    }
    /* v4: Fly-out exit: letters accelerate away, continuing the direction they came in */
    function addFlyOut(l, line, S, t0, od, fd) {
        var D = line.D || { ax: 0, dir: -1 }, v = dirVec(D.ax, D.dir), far = l.containingComp.width * 0.7;
        var order = D.ax ? 3 : (D.dir < 0 ? 1 : 0);   // the letter nearest the exit side leaves first
        var ai = addAnimator(l, "Fly Out");
        addAnimProp(l, ai, "ADBE Text Position 3D", [-v[0] * far, -v[1] * far, 0]);
        addAnimProp(l, ai, "ADBE Text Blur", D.ax ? [line.size * 0.05, line.size * 0.5] : [line.size * 0.5, line.size * 0.05]);
        addAnimProp(l, ai, "ADBE Text Rotation", rnd(-30, 30));
        addAnimProp(l, ai, "ADBE Text Opacity", 0);
        addExprSel(l, ai, staggerExpr(t0, od * 0.4, od * 0.6, order, Math.floor(rnd(1, 99999)), 3));
    }

    /* ================= v4: digital creative FX ================= */
    function addScramble(l, charTimes, S, fd) {
        try {
            l.property("ADBE Text Properties").property("ADBE Text Document").expression =
                scrambleExpr(charTimes, S.scrFrames * fd, fd, Math.floor(rnd(1, 99999)));
        } catch (e) {}
        // v5: while a letter is still "decoding" it is tinted terminal-green, scaled + slightly transparent
        var k = S.scrAmt / 100;
        if (k <= 0) { return; }
        var ai = addAnimator(l, "Scramble Tint");
        addAnimProp(l, ai, "ADBE Text Fill Color", S.scrColor);
        addAnimProp(l, ai, "ADBE Text Stroke Color", S.scrColor);
        addAnimProp(l, ai, "ADBE Text Scale 3D", [100 + 25 * k, 100 + 25 * k, 100]);
        addAnimProp(l, ai, "ADBE Text Opacity", Math.max(0, 100 - 35 * k));
        addExprSel(l, ai, scrambleTintExpr(charTimes, S.scrFrames * fd));
    }
    function addShine(l, line, S, ts) {
        var ai = addAnimator(l, "Shine Wave");
        var k = S.shineAmt / 100;
        var c = line.style === "big" ? [1, 0.86, 0.45] : [1, 0.96, 0.9];   // v5: gold band on white, white-hot on red
        addAnimProp(l, ai, "ADBE Text Fill Color", c);
        addAnimProp(l, ai, "ADBE Text Stroke Color", [1, 1, 1]);
        addAnimProp(l, ai, "ADBE Text Scale 3D", [100 + 18 * k, 100 + 18 * k, 100]);
        addAnimProp(l, ai, "ADBE Text Position 3D", [0, -line.size * 0.08 * k, 0]);
        addAnimProp(l, ai, "ADBE Text Tracking Amount", 25 * k);
        addExprSel(l, ai, shineExpr(ts, S.shineDur, S.shineWidth, S.shineEvery));
        // v5: glow that blooms only while the band passes
        try {
            var g = addFx(l, "ADBE Glo2", "KT Shine Glow");
            fxSet(g, ["ADBE Glo2-0002"], 55);
            fxSet(g, ["ADBE Glo2-0003"], Math.max(10, line.size * 0.35));
            fxSet(g, ["ADBE Glo2-0004"], shineGlowExpr(ts, S.shineDur, S.shineEvery, 2.5 * k), true);
        } catch (e) {}
    }
    function addNeon(l, line, S, fd) {
        try {
            l.property("ADBE Transform Group").property("ADBE Opacity").expression =
                neonExpr(line.times[0], Math.round(S.neonFrames), fd, Math.floor(rnd(1, 99999)), 0.03);
            var k = S.neonAmt / 100;
            var g = addFx(l, "ADBE Glo2", "KT Neon Glow");            // tight inner tube glow
            fxSet(g, ["ADBE Glo2-0002"], 15);
            fxSet(g, ["ADBE Glo2-0003"], Math.max(6, line.size * 0.12));
            fxSet(g, ["ADBE Glo2-0004"], neonGlowExpr(2.2 * k), true);
            var g2 = addFx(l, "ADBE Glo2", "KT Neon Bloom");          // v5: wide coloured bloom around it
            fxSet(g2, ["ADBE Glo2-0002"], 10);
            fxSet(g2, ["ADBE Glo2-0003"], Math.max(20, line.size * 0.6));
            fxSet(g2, ["ADBE Glo2-0004"], neonGlowExpr(1.4 * k), true);
        } catch (e) {}
    }
    /* RGB split: two coloured copies (red / cyan, blend ADD) under the word that jump apart on bursts. */
    function addRGB(l, line, S, B, fd) {
        var out = [], cols = [[1, 0, 0.1], [0, 0.85, 1]], sg = [-1, 1], k, seed = Math.floor(rnd(1, 99999));
        for (k = 0; k < 2; k++) {
            try {
                var c = l.duplicate();
                c.name = l.name + (k ? " (rgb cyan)" : " (rgb red)");
                c.moveAfter(l);
                var fxp = c.property("ADBE Effect Parade"), j;
                for (j = fxp.numProperties; j >= 1; j--) {
                    try { if (fxp.property(j).matchName === "ADBE Drop Shadow") { fxp.property(j).remove(); } } catch (eR) {}
                }
                var fx = addFx(c, "ADBE Fill", "KT RGB Fill");
                fxSet(fx, ["ADBE Fill-0002", "Color"], cols[k]);
                try { c.blendingMode = BlendingMode.ADD; } catch (eB) {}
                var tg = c.property("ADBE Transform Group");
                tg.property("ADBE Anchor Point").expression = rgbAnchorExpr(B, S.rgbDur, fd, seed, S.rgbIdle, line.size * S.rgbOff / 100 * S.rgbAmt / 100, sg[k]);
                tg.property("ADBE Opacity").expression = rgbOpacityExpr(B, S.rgbDur, fd, seed, S.rgbIdle);
                out.push(c);
            } catch (e) {}
        }
        return out;
    }

    /* ---------------- build one scene/block ---------------- */
    function buildBlock(comp, block, bi, S) {
        var fd = comp.frameDuration, W = comp.width, H = comp.height, i;
        var tIn = block.start, tOut = block.end;
        // v4: exit window. exitStart = when the outro begins, layEnd = when text layers end.
        var ex = S.exitStyle, od = S.outFrames * fd, exitStart = tOut, layEnd = tOut;
        if (ex === 1) { exitStart = tOut - S.exitFrames * fd; }
        else if (ex >= 2) {
            exitStart = Math.max(block.lastWord + 8 * fd, tOut - od);
            layEnd = Math.max(tOut, exitStart + od);
        }
        var tailEnd = layEnd + ((ex === 2 && S.ash) ? S.dustLife * fd * 1.3 + 2 * fd : 0);
        if (tailEnd > comp.duration) { comp.duration = tailEnd; }
        var wind = null;
        if (S.windDir === 7) { wind = windVec(S, { ax: 0, dir: -1 }); }   // random: same wind for the whole scene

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
            nul.property("ADBE Transform Group").property("ADBE Rotate Z").expression =
                "value+linear(time,inPoint,outPoint,0," + rnd(-2.5, 2.5).toFixed(2) + ");";
        }

        var layers = [], info = [];
        for (i = 0; i < block.length; i++) {
            var line = block[i];
            var emph = line.style !== "white";
            line.D = line.tagD || ((S.swing || S.shake) && (emph || S.motionSmall) ? pickDir(S) : { ax: 0, dir: -1 });
            var l = makeTextLayer(comp, line, S);
            l.inPoint = tIn; l.outPoint = layEnd;
            var charTimes = addReveal(l, line, S, fd);
            var isRed = line.style === "red" || line.style === "fly";
            var flashed = S.flash && (isRed || line.style === "outline" || (S.flashBig && line.style === "big"));
            if (flashed) {
                addFlash(l, line, S, charTimes, fd);
            }
            if (emph && S.arc && line.style !== "fly") { addArc(l, line, S); }
            if (emph && S.jitter) { addJitter(l, line, S); }
            if (S.shine && emph && charTimes && charTimes.length) {
                addShine(l, line, S, charTimes[charTimes.length - 1] + (S.swingFrames + 6) * fd);
            }
            if (S.scramble && emph && charTimes && charTimes.length) { addScramble(l, charTimes, S, fd); }
            if (S.neon && line.style === "outline") { addNeon(l, line, S, fd); }
            var lw = (block.length > 1) ? rnd(0, 0.12) * od : 0, xs = exitStart + lw, dInfo = null, wv = null;
            if (ex >= 2 && xs + od * 0.5 > layEnd) { xs = exitStart; }
            if (ex === 1) { addExit(l, line, S, tOut, fd); }
            else if (ex === 2) { wv = wind || windVec(S, line.D); dInfo = addDust(l, line, S, xs, od, fd, wv); }
            else if (ex === 3) { addGlitchOut(l, line, S, xs, od, fd); }
            else if (ex === 4) { addFlyOut(l, line, S, xs, od, fd); }
            if (S.shadow) { addShadow(l, S); }
            if (emph && S.glitch && line.style === "red" && Math.random() < 0.4) { addGlitch(l, line.times[0], fd); }
            if (S.mblur) { l.motionBlur = true; }
            l.property("ADBE Transform Group").property("ADBE Rotate Z").setValue(emph ? rnd(-7, 7) : rnd(-2, 2));
            var dir = line.D.dir;
            if ((S.swing || S.shake) && (emph || S.motionSmall)) { dir = addMotion(l, line, S, fd, charTimes); }
            layers.push(l);
            info.push({ flashed: flashed, isRed: isRed, charTimes: charTimes, dir: dir, ax: line.D.ax, emph: emph,
                        xs: xs, dInfo: dInfo, wind: wv });
        }

        // ---- layout (measure when fully revealed) ----
        var tm = Math.max(tIn, Math.min(tOut, exitStart) - fd);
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

        // ---- v3 extras that need final layout: ghost echo, pixel squares ----
        var extra = [];
        for (i = 0; i < layers.length; i++) {
            if (S.ghost && info[i].flashed && info[i].charTimes && info[i].charTimes.length) {
                var g = addGhost(layers[i], block[i], S, info[i].charTimes, fd, info[i].dir, info[i].ax);
                if (g) { extra.push(g); }
            }
            if (S.pixels && info[i].isRed && (S.pixAll || !S.pixDone)) {
                var px = addPixels(comp, layers[i], block[i], S, fd, block[i].times[0]);
                if (px) { extra.push(px); S.pixDone = true; }
            }
            // v4: RGB split copies (arrival burst, + exit burst for glitch-out)
            if (S.rgb && info[i].emph && info[i].charTimes && info[i].charTimes.length) {
                var B = [info[i].charTimes[0], block[i].times[0] + S.swingFrames * fd];
                if (ex === 3) { B.push(info[i].xs); }
                var rc = addRGB(layers[i], block[i], S, B, fd);
                for (var q = 0; q < rc.length; q++) { extra.push(rc[q]); }
            }
            // v4: ash flakes blowing away (Thanos dust)
            if (ex === 2 && S.ash && info[i].dInfo) {
                // v6.2 engine: 0 shape grains, 1 CC Particle World (falls back to grains if missing), 2 both
                var eng = S.dustEngine || 0, ccl = null, ash = null;
                if (eng >= 1) { ccl = addCCParticles(comp, layers[i], block[i], S, info[i].xs, od, fd, info[i].wind, info[i].dInfo); if (ccl) { extra.push(ccl); } }
                if (eng === 0 || eng === 2 || !ccl) { ash = addAshParticles(comp, layers[i], block[i], S, info[i].xs, od, fd, info[i].wind, info[i].dInfo); }
                if (ash) { extra.push(ash); }
            }
        }
        nul.moveToBeginning();

        // ---- v3: put everything under the selected layer (e.g. roto'd speaker in front of the text) ----
        if (S.underLayer) {
            var all = layers.concat(extra), ok = true;
            all.sort(function (a, b) { return a.index - b.index; });
            for (i = all.length - 1; i >= 0; i--) { try { all[i].moveAfter(S.underLayer); } catch (eU) { ok = false; } }
        }
    }

    /* ---------------- main ---------------- */
    function run(S, txt) {
        var comp = app.project.activeItem;
        if (!(comp && comp instanceof CompItem)) { alert("Please open/select a composition first."); return; }
        var blocks = parseText(txt);
        if (!blocks.length) { alert("Text box is empty."); return; }
        var fd = comp.frameDuration;
        S.underLayer = null; S.pixDone = false;
        if (S.under) {
            if (comp.selectedLayers.length) { S.underLayer = comp.selectedLayers[0]; }
            else { alert("'Text under selected layer' is on, but no layer is selected. Text will be placed on top."); }
        }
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
            nextFree = last + (S.holdFrames + ((S.exitStyle >= 2 && S.outWait) ? S.outFrames : 0)) * fd;
        }
        for (b = 0; b < blocks.length; b++) {
            var hold = (S.holdFrames + ((S.exitStyle >= 2 && S.outWait) ? S.outFrames : 0)) * fd;
            var e = (b + 1 < blocks.length) ? blocks[b + 1].start : blocks[b].lastWord + hold;
            if (e <= blocks[b].lastWord) { e = blocks[b].lastWord + hold; }
            blocks[b].end = e;
        }
        if (S.mblur) { comp.motionBlur = true; }
        S.swingCount = 0;
        for (b = 0; b < blocks.length; b++) { buildBlock(comp, blocks[b], b, S); }
        if (S.transition) { for (b = 1; b < blocks.length; b++) { addFlashTransition(comp, blocks[b].start, fd); } }
        return true;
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

    /* ---------------- UI ----------------
       Layout fix: the old single long column (with a fake scrollbar) did not scroll in AE,
       so lower controls were unreachable. Controls are now split into TABS, so every tab is
       short and fits in a small docked panel. CREATE button is always visible at the bottom. */
    function buildUI(thisObj) {
        var p = (thisObj instanceof Panel) ? thisObj : new Window("palette", SCRIPT, undefined, { resizeable: true });
        p.orientation = "column"; p.alignChildren = ["fill", "top"]; p.spacing = 4; p.margins = 6;

        var tabs = p.add("tabbedpanel");
        tabs.alignment = ["fill", "fill"]; tabs.alignChildren = ["fill", "top"];
        tabs.preferredSize = [340, 420]; tabs.minimumSize = [220, 120];

        function tab(name) {
            var t = tabs.add("tab", undefined, name);
            t.orientation = "column"; t.alignChildren = ["fill", "top"]; t.spacing = 4; t.margins = [6, 8, 6, 6];
            return t;
        }
        /* v5 SETTINGS REGISTRY: every control is registered once with its key + built-in default.
           Used for: load / save, "Reset to defaults", and the panel undo / redo history (Ctrl+Z). */
        var REG = [], busy = true;   // busy = true while building / applying (suppresses history)
        function getV(r) {
            if (r.t === "c") { return r.c.value ? "true" : "false"; }
            if (r.t === "d") { return String(r.c.selection ? r.c.selection.index : 0); }
            return String(r.c.text);
        }
        function setV(r, v) {
            if (r.t === "c") { r.c.value = (String(v) === "true"); }
            else if (r.t === "d") { var n = parseInt(v, 10); if (isNaN(n) || n < 0 || n >= r.c.items.length) { n = parseInt(r.d, 10) || 0; } r.c.selection = n; }
            else { r.c.text = String(v); }
        }
        function reg(c, k, d, t, keep) {
            var r = { c: c, k: k, d: String(d), t: t, keep: !!keep };
            REG.push(r); setV(r, gs(k, r.d));
            if (t === "c") { c.onClick = function () { onEdit(); }; } else { c.onChange = function () { onEdit(); }; }
            return c;
        }
        var REDRAW = [];   // v6: custom-drawn controls (colour swatches, curve preview) repainted after undo/reset
        function redrawAll() { for (var i = 0; i < REDRAW.length; i++) { try { REDRAW[i].hide(); REDRAW[i].show(); } catch (e) {} } }
        /* v6.4 NUMBER BOX: ONE bordered box (custom-drawn group) that holds a borderless edittext AND the
           up/down arrows (drawn triangles) INSIDE the same border. Ways to change the number:
           - click the up/down arrow (Shift+click = x10)
           - press and DRAG up/down on the arrows = scrub (mouse alternative when the host gives no wheel events)
           - press and DRAG left/right on the row label = scrub
           - Up/Down keys in the field (Shift = x10)
           - mouse wheel (only if the AE host fires a "mousewheel" event; harmless otherwise). */
        function numBox(parent, def, w) {
            var bx = parent.add("group"); bx.orientation = "row"; bx.alignChildren = ["left", "fill"];
            bx.spacing = 0; bx.margins = [3, 1, 1, 1];
            var e;
            try { e = bx.add("edittext", undefined, def, { borderless: true }); } catch (x) { e = bx.add("edittext", undefined, def); }
            e.preferredSize.width = Math.max(30, (w || 60) - 16);
            bx.onDraw = function () {
                try {
                    var g = this.graphics, W = this.size[0], H = this.size[1];
                    g.newPath(); g.rectPath(0, 0, W, H); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [0.12, 0.12, 0.12, 1]));
                    g.newPath(); g.rectPath(0.5, 0.5, W - 1, H - 1); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, [0.45, 0.45, 0.45, 1], 1));
                    g.newPath(); g.moveTo(W - 15.5, 2); g.lineTo(W - 15.5, H - 2); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, [0.3, 0.3, 0.3, 1], 1));
                } catch (x) {}
            };
            var ag = bx.add("group"); ag.orientation = "column"; ag.spacing = 0; ag.margins = 0; ag.alignment = ["right", "fill"];
            function arrow(dir) {
                var a = ag.add("group"); a.preferredSize = [14, 9]; a.dir = dir; a.hot = false;
                a.helpTip = "Click (Shift = x10), drag up/down to scrub, Up/Down keys, mouse wheel";
                a.onDraw = function () {
                    try {
                        var g = this.graphics, W = this.size[0], H = this.size[1], c = this.hot ? [1, 1, 1, 1] : [0.72, 0.72, 0.72, 1];
                        g.newPath();
                        if (this.dir > 0) { g.moveTo(W / 2, 1.5); g.lineTo(W - 3, H - 1.5); g.lineTo(3, H - 1.5); }
                        else { g.moveTo(3, 1.5); g.lineTo(W - 3, 1.5); g.lineTo(W / 2, H - 1.5); }
                        g.closePath(); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, c));
                    } catch (x) {}
                };
                return a;
            }
            var bu = arrow(1), bd = arrow(-1);
            return { box: bx, e: e, arrows: ag, up: bu, down: bd };
        }
        function spin(nb, def, lbl) {
            var e = nb.e, bu = nb.up, bd = nb.down;
            var dec = String(def).indexOf(".") >= 0, st = dec ? (Math.abs(num(def, 1)) < 1 ? 0.05 : 0.1) : 1;
            function bump(k) {
                var v = num(e.text, num(def, 0)) + k * st;
                e.text = dec ? String(Math.round(v * 1000) / 1000) : String(Math.round(v));
                onEdit();
            }
            bu.onClick = function (sh) { bump(sh ? 10 : 1); }; bd.onClick = function (sh) { bump(sh ? -10 : -1); };
            // drag-to-scrub: 4 px of mouse movement = 1 step; axis 1 = vertical (arrows), 0 = horizontal (label)
            var drag = null;
            function down(ev, axis, click) {
                var p = axis ? (ev.screenY || ev.clientY || 0) : (ev.screenX || ev.clientX || 0);
                drag = { axis: axis, p0: p, done: 0 };
                if (click) { click.onClick(ev && ev.shiftKey); }
            }
            function move(ev) {
                if (!drag) { return; }
                if (ev && ev.button === undefined && ev.buttons === 0) { drag = null; return; }
                var p = drag.axis ? (ev.screenY || ev.clientY || 0) : (ev.screenX || ev.clientX || 0);
                var d = drag.axis ? (drag.p0 - p) : (p - drag.p0), n = (d > 0 ? Math.floor(d / 4) : Math.ceil(d / 4));
                if (n !== drag.done) { bump((n - drag.done) * (ev.shiftKey ? 10 : 1)); drag.done = n; }
            }
            function up() { drag = null; }
            function hot(a, v) { a.hot = v; try { a.hide(); a.show(); } catch (x) {} }
            try {
                bu.addEventListener("mousedown", function (ev) { down(ev, 1, bu); });
                bd.addEventListener("mousedown", function (ev) { down(ev, 1, bd); });
                var targets = [bu, bd, nb.arrows, nb.box, e];
                for (var i = 0; i < targets.length; i++) {
                    targets[i].addEventListener("mousemove", move);
                    targets[i].addEventListener("mouseup", up);
                }
                bu.addEventListener("mouseover", function () { hot(bu, true); }); bu.addEventListener("mouseout", function () { hot(bu, false); });
                bd.addEventListener("mouseover", function () { hot(bd, true); }); bd.addEventListener("mouseout", function () { hot(bd, false); });
                if (lbl) {
                    lbl.helpTip = "Drag left/right on this label to change the number (Shift = x10)";
                    lbl.addEventListener("mousedown", function (ev) { down(ev, 0, null); });
                    lbl.addEventListener("mousemove", move); lbl.addEventListener("mouseup", up);
                    lbl.parent.addEventListener("mousemove", move); lbl.parent.addEventListener("mouseup", up);
                }
                e.addEventListener("keydown", function (ev) {
                    var kn = String(ev.keyName || "");
                    if (kn === "Up" || kn === "Down") { bump((kn === "Up" ? 1 : -1) * (ev.shiftKey ? 10 : 1)); try { ev.preventDefault(); } catch (x) {} }
                });
                var wheel = function (ev) {
                    var d = ev.wheelDelta || -(ev.detail || 0) || 0; if (d) { bump((d > 0 ? 1 : -1) * (ev.shiftKey ? 10 : 1)); }
                };
                e.addEventListener("mousewheel", wheel); nb.box.addEventListener("mousewheel", wheel);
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
            if (/^#/.test(String(def))) {
                var e = g.add("edittext", undefined, def); e.preferredSize.width = w || 60;
                reg(e, k, def, "e");
                return swatch(e);
            }
            var nb = numBox(g, def, w);      // v6.4: arrows INSIDE the bordered number box
            reg(nb.e, k, def, "e");
            REDRAW.push(nb.box);
            return spin(nb, def, s);
        }

        // ---- TAB 1 : Text ----
        var tT = tab("Text");
        tT.add("statictext", undefined, "1 line = 1 layer, blank line = new scene");
        var et = tT.add("edittext", undefined, "", { multiline: true, scrolling: true, wantReturn: true });
        reg(et, "text", SAMPLE, "e", true);   // keep = Reset does not wipe the user's text
        et.alignment = ["fill", "fill"]; et.preferredSize = [280, 130]; et.minimumSize = [150, 60];
        tT.add("statictext", undefined, "*red*  !BIG white!  _outline_  #FLY letters#  plain = small");
        /* v6 TAG HELPER: type a word, press "Add to box" -> inserted WITH its marks at the cursor of the main box
           (ScriptUI edittext.textselection = insert at caret); if the host gives no caret, it is added at the end. */
        function insertAtCursor(txt) {
            var before = et.text;
            try { et.active = true; et.textselection = txt; } catch (x) {}
            if (et.text === before) { et.text = before + ((before && !/\s$/.test(before)) ? " " : "") + txt; }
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
        var cRndK = reg(pRnd.add("checkbox", undefined, "Keep my line breaks (each line stays a line)"), "rndKeep", "false", "c");   // v6.2
        var bRndAdd = gRb.add("button", undefined, "Randomize + add to main box");
        var bRndRep = gRb.add("button", undefined, "Randomize + replace");
        bRndAdd.onClick = function () { var r = randomizeScript(eRnd.text, cRndK.value); if (r) { insertAtCursor((et.text ? "\n\n" : "") + r + "\n"); } };
        bRndRep.onClick = function () { var r = randomizeScript(eRnd.text, cRndK.value); if (r) { et.text = r; onEdit(); } };

        // ---- TAB 2 : Timing ----
        var tTi = tab("Timing");
        var eWord = row(tTi, "Frames / word", "word", "6");
        var eChar = row(tTi, "Frames / letter", "char", "1");
        var ePop = row(tTi, "Word pop length", "pop", "3");
        var eHold = row(tTi, "Hold after scene", "hold", "14");
        var cMark = reg(tTi.add("checkbox", undefined, "Sync words to markers"), "mark", "false", "c");
        tTi.add("statictext", undefined, "(markers of selected layer, else comp markers)");

        // ---- TAB 3 : Look (size / color / font) ----
        var tL = tab("Look");
        var eSmall = row(tL, "Small size % of H", "small", "6");
        var eRed = row(tL, "Red size % of H", "redp", "15");
        var eBig = row(tL, "Big white % of H", "big", "12");
        var eColor = row(tL, "Red color (hex)", "color", "#CC0000", 80);
        function fontRow(label, k, def) {
            var g = tL.add("group"); g.alignChildren = ["left", "center"]; g.spacing = 4;
            g.add("statictext", undefined, label).preferredSize.width = 70;
            var e = reg(g.add("edittext", undefined, def), k, def, "e"); e.preferredSize.width = 150;
            var b = g.add("button", undefined, "Get"); b.preferredSize = [40, 22];
            b.onClick = function () { var f = fontFromSelected(); if (f) { e.text = f; onEdit(); } };
            return e;
        }
        var eFW = fontRow("Light font", "fw", "Arial-BoldMT");
        var eFH = fontRow("Heavy font", "fh", "Arial-Black");
        // v5: text shadow controls
        var cSh = reg(tL.add("checkbox", undefined, "Drop shadow on text"), "sh", "true", "c");
        var eShC = row(tL, "Shadow color (hex)", "shC", "#000000", 80);
        var eShO = row(tL, "Shadow opacity %", "shO", "35");
        var eShDi = row(tL, "Shadow distance (px)", "shDi", "3");
        var eShSo = row(tL, "Shadow softness (px)", "shSo", "18");
        var eShAn = row(tL, "Shadow angle (deg)", "shAn", "135");

        // ---- TAB 4 : Layout ----
        var tLa = tab("Layout");
        var gV = tLa.add("group"); gV.alignChildren = ["left", "center"]; gV.spacing = 4;
        gV.add("statictext", undefined, "Block position").preferredSize.width = 120;
        var dV = reg(gV.add("dropdownlist", undefined, ["Center", "Upper", "Lower", "Random"]), "vpos", "0", "d");
        var eSpread = row(tLa, "Side spread %", "spread", "8");
        var eOverlap = row(tLa, "Big overlap %", "overlap", "18");
        var eArc = row(tLa, "Curve amount %", "arcAmt", "100");
        var eJit = row(tLa, "Jitter amount %", "jitAmt", "100");
        var cUnder = reg(tLa.add("checkbox", undefined, "Text under selected layer (roto subject)"), "under", "false", "c");

        // ---- TAB 5 : Options ----
        var tO = tab("Options"); tO.alignChildren = ["left", "top"];
        function cb(label, k, def) { return reg(tO.add("checkbox", undefined, label), k, def, "c"); }
        var cArc = cb("Curved baseline on big words", "arc", "true");
        var cJit = cb("Random letter jitter", "jit", "true");
        var cGl = cb("Pixel glitch on some red words", "glitch", "true");
        var cDrift = cb("Slow push / drift (per scene)", "drift", "true");
        var cMB = cb("Motion blur", "mb", "true");
        var cTr = cb("White flash transition between scenes", "trans", "false");
        var cTy = cb("Small words type letter by letter", "smallType", "true");
        var gTk = tO.add("group"); gTk.spacing = 4;
        gTk.add("statictext", undefined, "Overlap tracking").preferredSize.width = 100;
        var eTk = reg(gTk.add("edittext", undefined, "120"), "trackAmt", "120", "e"); eTk.preferredSize.width = 45; spin(eTk, "120");
        gTk.add("statictext", undefined, "frames");
        var eTkF = reg(gTk.add("edittext", undefined, "6"), "trackF", "6", "e"); eTkF.preferredSize.width = 35; spin(eTkF, "6");
        var gFy = tO.add("group"); gFy.spacing = 4;
        gFy.add("statictext", undefined, "#fly# frames/letter").preferredSize.width = 100;
        var eFyF = reg(gFy.add("edittext", undefined, "3"), "flyF", "3", "e"); eFyF.preferredSize.width = 35; spin(eFyF, "3");
        gFy.add("statictext", undefined, "spread");
        var eFyS = reg(gFy.add("edittext", undefined, "300"), "flyS", "300", "e"); eFyS.preferredSize.width = 45; spin(eFyS, "300");

        // ---- TAB 6 : Flash (v2 white electric flash) ----
        var tF = tab("Flash");
        function cbx(parent, label, k, def) { return reg(parent.add("checkbox", undefined, label), k, def, "c"); }
        var cFl = cbx(tF, "White flash on red / outline letters", "flash", "true");
        var cFlB = cbx(tF, "Also flash BIG white words", "flashBig", "false");
        var cFlG = cbx(tF, "Glow burst with the flash", "flashGlow", "true");
        var eFlF = row(tF, "Flash length (frames)", "flashF", "6");
        var eFlA = row(tF, "Flash strength %", "flashA", "100");
        var eFlS = row(tF, "Flash scale-up %", "flashS", "12");
        var eGl = row(tF, "Glow intensity", "glowA", "2.5");
        var eStk = row(tF, "Streak blur % of size", "streak", "25");
        var cGh = cbx(tF, "White outline ghost echo", "ghost", "true");
        var eGhA = row(tF, "Ghost opacity %", "ghostA", "80");
        var eGhO = row(tF, "Ghost offset % of size", "ghostO", "10");
        var cPx = cbx(tF, "Pixel squares on red intro", "pixels", "true");
        var cPxA = cbx(tF, "...on every red word (else 1st only)", "pixAll", "false");
        var ePxN = row(tF, "Pixel count / frames", "pixN", "14", 40);
        var ePxF = reg(ePxN.parent.add("edittext", undefined, "6"), "pixF", "6", "e"); ePxF.preferredSize.width = 35; spin(ePxF, "6");

        // ---- TAB 7 : Motion (v2 curved swing-in + front-back settle) ----
        var tM = tab("Motion");
        var gM = tM.add("group"); gM.spacing = 6;
        var cSw = cbx(gM, "Curved swing-in", "swing", "true");
        var cSk = cbx(gM, "Front-back shake", "shake", "true");
        var cMs = cbx(tM, "Also move small white text", "motionSmall", "false");
        function dd(parent, label, items, k, def) {
            var g = parent.add("group"); g.alignChildren = ["left", "center"]; g.spacing = 4;
            g.add("statictext", undefined, label).preferredSize.width = 120;
            return reg(g.add("dropdownlist", undefined, items), k, def, "d");
        }
        // v4: entry side (indices must match pickDir()). Per-line override: start a line with [L] [R] [T] [B]
        var dDir = dd(tM, "Comes from", ["Alternate L/R", "Left", "Right", "Random L/R", "Top", "Bottom",
                                         "Alternate T/B", "Cycle L-T-R-B", "Random any side"], "swDir", "0");
        var cLd = cbx(tM, "Letters also slide in from that side", "letterDir", "true");
        tM.add("statictext", undefined, "Per line: start with [L] [R] [T] [B]  e.g. [T]*ever*");
        var dArc = dd(tM, "Curve", ["Rises from below", "Drops from above", "Random"], "arcDir", "0");
        var eSwF = row(tM, "Swing length (frames)", "swF", "9");
        var eSwA = row(tM, "Swing angle (deg)", "swA", "40");
        var eSwR = row(tM, "Curve radius % of H", "swR", "55");
        var eSwS = row(tM, "Start scale %", "swS", "70");

        // ---- TAB 7a : Curve (v6 curve shape library + per-character travel) ----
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
        function drawCurvePreview(gp, forceIdx, hi) {
            try {
                var g = gp.graphics, W = gp.size[0], H = gp.size[1], small = forceIdx !== undefined;
                g.newPath(); g.rectPath(0, 0, W, H); g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, hi ? [0.3, 0.1, 0.1, 1] : [0.13, 0.13, 0.13, 1]));
                if (hi) { g.newPath(); g.rectPath(1, 1, W - 2, H - 2); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, [1, 0.85, 0.2, 1], 2)); }
                var idx = small ? forceIdx : (dCv.selection ? dCv.selection.index : 0), list = idx >= CURVES.length ? [1, 3, 5, 9, 12] : [idx];
                var fl = (dFl.selection && dFl.selection.index === 1) ? -1 : 1, bend = num(eCB.text, 100) / 100, li, i;
                var padX = small ? 6 : 20, padY = small ? 6 : 10, ah = small ? 5 : 9;
                for (li = 0; li < list.length; li++) {
                    var ci = list[li], P = (ci === 0 ? classicPts({ A: 40, dir: -1, R: 100, arc: fl, ax: 0 }, 33)
                                                    : curvePoints(ci, { ax: 0, dir: -1 }, fl, 100, bend, 33)).P;
                    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
                    for (i = 0; i < P.length; i++) { x0 = Math.min(x0, P[i][0]); x1 = Math.max(x1, P[i][0]); y0 = Math.min(y0, P[i][1]); y1 = Math.max(y1, P[i][1]); }
                    var sc = Math.min((W - 2 * padX) / Math.max(1, x1 - x0), (H - 2 * padY) / Math.max(1, y1 - y0));
                    var ox = padX - x0 * sc, oy = H / 2 - (y0 + y1) / 2 * sc;
                    var pen = g.newPen(g.PenType.SOLID_COLOR, list.length > 1 ? [0.55 + 0.1 * li, 0.3, 0.3, 1] : [0.9, 0.12, 0.12, 1], small ? 1.5 : 2);
                    g.newPath(); g.moveTo(ox + P[0][0] * sc, oy + P[0][1] * sc);
                    for (i = 1; i < P.length; i++) { g.lineTo(ox + P[i][0] * sc, oy + P[i][1] * sc); }
                    g.strokePath(pen);
                    // arrow head at the landing point (direction of the last segment)
                    var a = P[P.length - 2], b = P[P.length - 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), ex = ox + b[0] * sc, ey = oy + b[1] * sc;
                    g.newPath(); g.moveTo(ex - ah * Math.cos(ang - 0.45), ey - ah * Math.sin(ang - 0.45)); g.lineTo(ex, ey);
                    g.lineTo(ex - ah * Math.cos(ang + 0.45), ey - ah * Math.sin(ang + 0.45)); g.strokePath(pen);
                }
            } catch (x) {}
        }
        pv.onDraw = function () { drawCurvePreview(this); };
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
        }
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

        // ---- TAB 7b : Shake (v5: smooth along-the-curve mode + the v4 recoil mode) ----
        var tSk = tab("Shake");
        // indices must match addMotion(): 0 = smooth along the arrival curve (v5), 1 = recoil + depth punch (v4)
        var dShM = dd(tSk, "Shake style", ["Smooth along curve", "Recoil + depth (v4)"], "shMode", "0");
        tSk.add("statictext", undefined, "Smooth: slides back/forward on the same curve, no bounce");
        var ePaA = row(tSk, "Curve shake (deg)", "pathA", "5");
        var ePaC = row(tSk, "Back-forth count", "pathC", "2");
        var ePaL = row(tSk, "Shake length (frames)", "pathL", "22");
        tSk.add("statictext", undefined, "---- Recoil + depth (v4) only ----");
        var eShP = row(tSk, "Shake push % of size", "shP", "12");
        var eShD = row(tSk, "Depth punch %", "shD", "10");
        var eShF = row(tSk, "Shake speed (Hz)", "shF", "3.5");
        var eShK = row(tSk, "Shake decay", "shK", "5.5");
        var eShR = row(tSk, "Shake rotate (deg)", "shR", "3");

        // ---- TAB 8 : Outro (v4 exit styles incl. THANOS-SNAP DUST) ----
        var tX = tab("Outro");
        // indices must match buildBlock(): 0 none, 1 fade+shrink, 2 Thanos dust, 3 glitch-out, 4 fly-out
        var dEx = dd(tX, "Exit style", ["None (hard cut)", "Fade + shrink", "Thanos dust (ash)",
                                        "Digital glitch-out", "Fly-out (entry dir)"], "exitStyle", "2");
        var eOutF = row(tX, "Outro length (frames)", "outF", "36");
        var cOutW = cbx(tX, "Wait for outro before next scene", "outWait", "true");
        // indices must match windVec(): 0 R+up,1 R,2 L,3 up,4 L+up,5 R+down,6 back to entry side,7 random
        var dWind = dd(tX, "Wind blows", ["Right + up", "Right", "Left", "Up", "Left + up", "Right + down",
                                          "Back where it came from", "Random (per scene)"], "windDir", "0");
        // indices must match dustOrder(): 0 random,1 L>R,2 R>L,3 center out,4 upwind first
        var dOrd = dd(tX, "Dust order", ["Random (like the movie)", "Left to right", "Right to left",
                                         "Center outward", "Upwind side first"], "dustOrder", "0");
        var eWindA = row(tX, "Wind strength %", "windA", "40");
        var cErode = cbx(tX, "Letters crumble (Turbulent + Scatter)", "erode", "true");
        var eErodeA = row(tX, "Crumble amount %", "erodeA", "100");
        var cAsh = cbx(tX, "Ash flake particles", "ash", "true");
        // v6.2: particle engine (indices must match buildBlock(): 0 grains, 1 CC Particle World, 2 both)
        var dDEng = dd(tX, "Particle engine", ["Shape grains (always works)", "CC Particle World (fallback grains)",
                                               "Both (CC + grains)"], "dustEng", "0");
        var eAshN = row(tX, "Flakes per line", "ashN", "150");
        var eDsMin = row(tX, "Particle size min (px)", "dsMin", "1");
        var eDsMax = row(tX, "Particle size max (px)", "dsMax", "4");
        var eDsI = row(tX, "Dust intensity %", "dsInt", "100");
        var eDsCC = row(tX, "CC dust size %", "dsCC", "100");   // v6.4: CC Particle World grain size (also live slider)
        var eAshL = row(tX, "Flake life (frames)", "ashL", "30");
        var eAshT = row(tX, "Flake swirl (px)", "ashT", "40");
        var eAshC = row(tX, "Ash color (hex)", "ashC", "#8C8782", 80);

        // ---- TAB 9 : FX (v4 digital creative) ----
        var tFx = tab("FX");
        var cScr = cbx(tFx, "Decode / scramble letters (hacker)", "scramble", "false");
        var eScrF = row(tFx, "Scramble frames / letter", "scrF", "5");
        var eScrA = row(tFx, "Scramble tint %", "scrA", "100");
        var eScrC = row(tFx, "Scramble color (hex)", "scrC", "#38FF7A", 80);
        var cRgb = cbx(tFx, "RGB split (chromatic) glitch", "rgb", "false");
        var eRgbD = row(tFx, "RGB burst length (s)", "rgbD", "0.5");
        var eRgbO = row(tFx, "RGB offset % of size", "rgbO", "10");
        var eRgbA = row(tFx, "RGB intensity %", "rgbA", "100");
        var eRgbI = row(tFx, "Idle glitch chance %", "rgbI", "6");
        var cShine = cbx(tFx, "Shine wave over big words", "shine", "false");
        var eShnD = row(tFx, "Shine sweep (s)", "shnD", "0.7");
        var eShnA = row(tFx, "Shine intensity %", "shnA", "100");
        var eShnW = row(tFx, "Shine band width", "shnW", "0.25");
        var eShnE = row(tFx, "Repeat every (s, 0=once)", "shnE", "0");
        var cNeon = cbx(tFx, "Neon flicker on _outline_ words", "neon", "false");
        var eNeoF = row(tFx, "Neon flicker frames", "neoF", "12");
        var eNeoA = row(tFx, "Neon glow %", "neoA", "100");

        tabs.selection = 0;

        // ---- bottom buttons (always visible) ----
        var gb = p.add("group"); gb.alignment = ["fill", "bottom"]; gb.spacing = 4;
        var bGo = gb.add("button", undefined, "CREATE ANIMATION"); bGo.alignment = ["fill", "center"];
        var bSample = gb.add("button", undefined, "Sample"); bSample.preferredSize.width = 60;
        var gb2 = p.add("group"); gb2.alignment = ["fill", "bottom"]; gb2.spacing = 4;
        var bUndo = gb2.add("button", undefined, "Undo setting");
        var bRedo = gb2.add("button", undefined, "Redo setting");
        bUndo.helpTip = "Undo the last PANEL setting change only (Ctrl+Z in the panel). Never removes created layers.";
        var bReset = gb2.add("button", undefined, "Reset to defaults");

        /* ---- v6 UNDO / REDO = PANEL SETTINGS ONLY ----
           The user asked: Undo must NEVER remove the created animation layers. The panel keeps its own history of
           setting snapshots and NEVER calls AE Edit > Undo (v5 forwarded to AE command 16 -> removed the build).
           To remove a build use AE's own Edit > Undo (click the comp first so AE has the keyboard focus). */
        var hist = [], redo = [], MAXH = 100;
        function snap() { var o = {}, i; for (i = 0; i < REG.length; i++) { o[REG[i].k] = getV(REG[i]); } return o; }
        function same(a, b) { for (var k in a) { if (a.hasOwnProperty(k) && a[k] !== b[k]) { return false; } } return true; }
        function applySnap(o) {
            busy = true;
            try { for (var i = 0; i < REG.length; i++) { if (o.hasOwnProperty(REG[i].k)) { setV(REG[i], o[REG[i].k]); } } }
            finally { busy = false; }
            redrawAll(); try { updCv(); } catch (x) {}
        }
        function saveAll() { for (var i = 0; i < REG.length; i++) { ss(REG[i].k, getV(REG[i])); } }
        var cur = null;
        function updBtns() {
            try { bUndo.enabled = hist.length > 0; bRedo.enabled = redo.length > 0; } catch (e) {}
        }
        function onEdit() {
            if (busy) { return; }
            var n = snap();
            if (cur && same(n, cur)) { return; }
            hist.push({ t: "ui", s: cur }); if (hist.length > MAXH) { hist.shift(); }
            cur = n; redo = []; saveAll(); updBtns();
        }
        function doUndo() {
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
        }
        bUndo.onClick = doUndo;
        bRedo.onClick = doRedo;
        bReset.onClick = function () {
            if (!confirm("Reset ALL settings to the built-in defaults?\n(Your text is kept. Undo restores the old settings.)")) { return; }
            var d = {}, i;
            for (i = 0; i < REG.length; i++) { if (!REG[i].keep) { d[REG[i].k] = REG[i].d; } }
            onEdit();
            hist.push({ t: "ui", s: cur }); redo = [];
            applySnap(d); cur = snap(); saveAll(); updBtns();
        };
        // keyboard: Ctrl/Cmd+Z = undo, Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y = redo (works while the panel has focus)
        try {
            p.addEventListener("keydown", function (ev) {
                var mod = ev.ctrlKey || ev.metaKey, k = String(ev.keyName || "").toUpperCase();
                if (!mod) { return; }
                if (k === "Z") { if (ev.shiftKey) { doRedo(); } else { doUndo(); } try { ev.preventDefault(); } catch (e1) {} }
                else if (k === "Y") { doRedo(); try { ev.preventDefault(); } catch (e2) {} }
            });
        } catch (eK) {}
        busy = false; cur = snap(); updBtns(); updCv();

        bSample.onClick = function () { et.text = SAMPLE; tabs.selection = 0; onEdit(); };

        bGo.onClick = function () {
            var S = {
                wordFrames: num(eWord.text, 6), charFrames: num(eChar.text, 1), popFrames: num(ePop.text, 3),
                holdFrames: num(eHold.text, 14), markers: cMark.value,
                smallPct: num(eSmall.text, 6), redPct: num(eRed.text, 15), bigPct: num(eBig.text, 12),
                red: hexToRGB(eColor.text), fontWhite: trim(eFW.text), fontHeavy: trim(eFH.text),
                vpos: dV.selection ? dV.selection.index : 0, spread: num(eSpread.text, 8),
                overlap: num(eOverlap.text, 18), arcAmt: num(eArc.text, 100), jitAmt: num(eJit.text, 100),
                arc: cArc.value, jitter: cJit.value, glitch: cGl.value, drift: cDrift.value, driftAmt: 4,
                mblur: cMB.value, shadow: cSh.value, exitFrames: 4,
                exitStyle: dEx.selection ? dEx.selection.index : 0, outFrames: Math.max(4, num(eOutF.text, 36)),
                outWait: cOutW.value, windDir: dWind.selection ? dWind.selection.index : 0,
                dustOrder: dOrd.selection ? dOrd.selection.index : 0, windAmt: num(eWindA.text, 40),
                erode: cErode.value, erodeAmt: num(eErodeA.text, 100), ash: cAsh.value,
                dustCount: Math.max(0, Math.min(600, num(eAshN.text, 150))), dustLife: Math.max(4, num(eAshL.text, 30)),
                dustTurb: num(eAshT.text, 40), ashColor: hexToRGB(eAshC.text), letterDir: cLd.value,
                scramble: cScr.value, scrFrames: Math.max(1, num(eScrF.text, 4)),
                rgb: cRgb.value, rgbDur: Math.max(0.05, num(eRgbD.text, 0.4)), rgbOff: num(eRgbO.text, 6),
                rgbIdle: Math.max(0, Math.min(1, num(eRgbI.text, 4) / 100)),
                shine: cShine.value, shineDur: Math.max(0.05, num(eShnD.text, 0.6)), shineEvery: Math.max(0, num(eShnE.text, 0)),
                neon: cNeon.value, neonFrames: Math.max(1, num(eNeoF.text, 8)),
                flash: cFl.value, flashBig: cFlB.value, flashGlow: cFlG.value,
                flashFrames: Math.max(2, num(eFlF.text, 6)), flashAmt: num(eFlA.text, 100),
                flashScale: num(eFlS.text, 12), glowAmt: num(eGl.text, 2.5),
                swing: cSw.value, shake: cSk.value, motionSmall: cMs.value,
                swingDir: dDir.selection ? dDir.selection.index : 0, arcDir: dArc.selection ? dArc.selection.index : 0,
                swingFrames: Math.max(1, num(eSwF.text, 9)), swingAngle: num(eSwA.text, 40),
                swingRadius: num(eSwR.text, 55), swingScale: num(eSwS.text, 70),
                shakePush: num(eShP.text, 12), shakeDepth: num(eShD.text, 10),
                shakeFreq: num(eShF.text, 3.5), shakeDecay: Math.max(0.1, num(eShK.text, 5.5)), swingCount: 0,
                shakeRot: num(eShR.text, 3), streak: num(eStk.text, 25),
                ghost: cGh.value, ghostAmt: num(eGhA.text, 80), ghostOff: num(eGhO.text, 10),
                pixels: cPx.value, pixAll: cPxA.value, pixCount: Math.max(1, num(ePxN.text, 14)), pixFrames: Math.max(1, num(ePxF.text, 6)),
                transition: cTr.value, smallType: cTy.value, trackAmt: num(eTk.text, 120), trackFrames: Math.max(1, num(eTkF.text, 6)),
                flyFrames: Math.max(1, num(eFyF.text, 3)), flySpread: num(eFyS.text, 300), tightFrames: 8,
                under: cUnder.value,
                // v5
                shakeMode: dShM.selection ? dShM.selection.index : 0, pathAmp: num(ePaA.text, 5),
                pathCycles: Math.max(0.5, num(ePaC.text, 2)), pathFrames: Math.max(2, num(ePaL.text, 22)),
                shColor: hexToRGB(eShC.text), shOpacity: num(eShO.text, 35), shDist: num(eShDi.text, 3),
                shSoft: num(eShSo.text, 18), shAngle: num(eShAn.text, 135),
                scrAmt: num(eScrA.text, 100), scrColor: hexToRGB(eScrC.text), rgbAmt: num(eRgbA.text, 100),
                shineAmt: num(eShnA.text, 100), shineWidth: Math.max(0.05, num(eShnW.text, 0.25)), neonAmt: num(eNeoA.text, 100),
                // v6
                curveShape: (dCv.selection && dCv.selection.index < CURVES.length) ? dCv.selection.index : -1,
                curveFlip: dFl.selection ? dFl.selection.index : 0, curveLen: Math.max(1, num(eCL.text, 45)),
                curveBend: num(eCB.text, 100), curveTarget: dCT.selection ? dCT.selection.index : 0,
                curveStag: Math.max(0, num(eCS.text, 1)), curveShake: Math.max(0, num(eCK.text, 15)),
                curveRot: num(eCR.text, 100), shakeTarget: dST.selection ? dST.selection.index : 0,
                curveBag: [], lastCurve: -1,
                dustSizeMin: Math.max(0.3, num(eDsMin.text, 1)), dustSizeMax: Math.max(0.3, num(eDsMax.text, 4)),
                dustInt: Math.max(10, Math.min(1000, num(eDsI.text, 100))),
                dustEngine: dDEng.selection ? dDEng.selection.index : 0,
                dustCCSize: Math.max(1, Math.min(2000, num(eDsCC.text, 100)))
            };
            onEdit(); saveAll();

            // one AE undo group per CREATE, always closed (finally) -> one Ctrl+Z removes the whole build
            var built = false;
            app.beginUndoGroup(SCRIPT);
            try { built = run(S, et.text) === true; }
            catch (err) { alert("Error: " + err.toString() + (err.line ? " (line " + err.line + ")" : "")); built = true; }
            finally { app.endUndoGroup(); }
            // v6: no history entry for a build -> panel Undo never touches the created layers
            // give keyboard focus back to the comp viewer so AE's own Ctrl+Z works right away
            try { var ac = app.project.activeItem; if (ac && ac instanceof CompItem) { ac.openInViewer(); } } catch (eV) {}
        };

        p.onResizing = p.onResize = function () { this.layout.resize(); };
        p.layout.layout(true);
        p.layout.resize();
        if (p instanceof Window) { p.center(); p.show(); }
        return p;
    }

    buildUI(thisObj);
})(this);
