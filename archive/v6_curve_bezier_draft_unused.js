// Archived Session #13: duplicate first draft of the v6 curve library (bezier version). It was dead code
// (overridden by the later sampled-path CURVES/curveCore in the main jsx). Kept for reference only.
    /* ================= v6 CURVE SHAPE LIBRARY (TASK 4) =================
       Every shape is a cubic bezier drawn for a word that enters FROM THE LEFT and ends at its final
       position (0,0). Units = "travel distance" (Motion tab: Curve travel %). AE y grows DOWN.
       p = [P0x,P0y, P1x,P1y, P2x,P2y]   (P3 is always 0,0).  Mirrored / rotated by the entry side.
       Index 0 is the classic v5 round arc (pivot rotation, built by addMotion's old path). */
    var CURVES = [
        { n: "Round arc (classic v5)", p: null },
        { n: "Hill arc over", p: [-1, 0.30, -0.75, -0.45, -0.30, -0.35] },
        { n: "S-curve rising", p: [-1, 0.40, -0.45, 0.45, -0.55, 0.00] },
        { n: "S-curve falling", p: [-1, -0.40, -0.45, -0.45, -0.55, 0.00] },
        { n: "Wave (dip-rise)", p: [-1, -0.30, -0.60, 0.50, -0.35, -0.40] },
        { n: "Valley / smile", p: [-1, -0.30, -0.65, 0.35, -0.30, 0.30] },
        { n: "Quarter drop from top", p: [-0.60, -0.90, -0.25, -0.85, -0.05, -0.40] },
        { n: "Quarter climb from bottom", p: [-0.50, 0.90, -0.45, 0.35, -0.20, 0.05] },
        { n: "Big rainbow arch", p: [-1, 0.50, -0.85, -0.65, -0.20, -0.60] },
        { n: "Hook down", p: [-1, -0.20, -0.40, -0.55, -0.10, -0.30] },
        { n: "Diagonal rise (eased)", p: [-1, 0.70, -0.60, 0.35, -0.30, 0.10] },
        { n: "Diagonal fall (eased)", p: [-1, -0.70, -0.60, -0.40, -0.30, -0.10] },
        { n: "Steep climb then glide", p: [-1, 0.80, -0.70, 0.20, -0.35, 0.10] },
        { n: "Slide down then flat", p: [-1, -0.60, -0.85, -0.05, -0.40, 0.00] },
        { n: "Overshoot loop", p: [-1, 0.20, 0.40, -0.60, 0.20, 0.50] },
        { n: "Swoop from top corner", p: [-0.80, -0.80, 0.50, -0.60, 0.30, 0.40] },
        { n: "Straight line", p: [-1, 0, -0.66, 0, -0.33, 0] }
    ];
    /* Map a library shape to pixel bezier points for an entry side D = {ax, dir} (see pickDir),
       flip = +1 / -1 (mirror the bulge), dist = travel distance in px. */
    function curvePts(ci, D, flip, dist) {
        var b = CURVES[ci] && CURVES[ci].p ? CURVES[ci].p : CURVES[1].p, out = [], i, x, y;
        for (i = 0; i < 6; i += 2) {
            x = -D.dir * b[i] * dist; y = b[i + 1] * flip * dist;
            if (D.ax) { out.push(y, -D.dir * b[i] * dist); } else { out.push(x, y); }
        }
        return out;
    }
    /* Shared expression core: c = [x,y] offset from the final position, ang = tangent angle change (deg).
       o = {P:[6 px], t0, d, amp (shake, fraction of the curve), cyc, L (shake length s), rot (0..1 follow
       tangent), s0 (start scale %), T (optional per-char start times -> per character mode), noTravel}.
       Travel: cubic ease-out along the bezier. Shake ("samne pichone"): the curve parameter q swings
       back toward the start and forward past the end (past the end = continue along the end tangent),
       smooth sine envelope -> no up/down bounce, no kink, ends perfectly still. */
    function curveCore(o) {
        var P = o.P, s = "var P=[" + arrStr(P, 2) + "];" +
            "function bz(u){var m=1-u;return [m*m*m*P[0]+3*m*m*u*P[2]+3*m*u*u*P[4],m*m*m*P[1]+3*m*m*u*P[3]+3*m*u*u*P[5]];}" +
            "function bd(u){var m=1-u;return [3*m*m*(P[2]-P[0])+6*m*u*(P[4]-P[2])-3*u*u*P[4],3*m*m*(P[3]-P[1])+6*m*u*(P[5]-P[3])-3*u*u*P[5]];}";
        s += o.T ? "var T=[" + arrStr(o.T, 4) + "];var t0=T[Math.min(T.length,Math.max(1,textIndex))-1];"
                 : "var t0=" + f4(o.t0) + ";";
        s += "var d=" + f4(Math.max(0.0001, o.d)) + ",L=" + f4(Math.max(0.0001, o.L)) + ";" +
            (o.noTravel ? "var p=1;" : "var p=clamp((time-t0)/d,0,1);p=1-Math.pow(1-p,3);") +
            "var q=p,tt=time-t0-d;if(tt>0&&tt<L){var u=tt/L,k=0.2;" +
            "var env=(u<k)?Math.sin(Math.PI/2*u/k):0.5*(1+Math.cos(Math.PI*(u-k)/(1-k)));" +
            "q=1-" + Number(o.amp || 0).toFixed(4) + "*Math.sin(2*Math.PI*" + Number(o.cyc || 1).toFixed(3) + "*u)*env;}" +
            "var tf=bd(1);if(Math.abs(tf[0])+Math.abs(tf[1])<0.001){tf=bd(0.98);}" +
            "var c,tg;if(q<=1){c=bz(q);tg=bd(Math.min(q,0.999));}else{tg=tf;c=[tf[0]*(q-1),tf[1]*(q-1)];}" +
            "var ang=(Math.atan2(tg[1],tg[0])-Math.atan2(tf[1],tf[0]))*180/Math.PI;" +
            "while(ang>180){ang-=360;}while(ang<-180){ang+=360;}ang*=" + Number(o.rot || 0).toFixed(3) + ";";
        return s;
    }
    /* whole word (layer transform) */
    function curvePosExpr(o) {
        return curveCore(o) + "var v=[];for(var j=0;j<value.length;j++){v.push(value[j]);}v[0]+=c[0];v[1]+=c[1];v;";
    }
    function curveRotExpr(o) { return curveCore(o) + "value+ang;"; }
    function curveScaleExpr(o) {
        return curveCore(o) + "var kk=linear(p,0,1," + ((o.s0 || 100) / 100).toFixed(3) + ",1);" +
            "var v=[];for(var j=0;j<value.length;j++){v.push(j<2?value[j]*kk:value[j]);}v;";
    }
    /* per character: Expressible Selector amounts (-100..100) that scale an animator value of K px / 90 deg */
    function curveCharAmtExpr(o, which, K) {
        var tail = which === "x" ? "c[0]/" + K.toFixed(2) + "*100;" : which === "y" ? "c[1]/" + K.toFixed(2) + "*100;" :
                   which === "r" ? "ang/90*100;" : "(1-p)*100;";   // "s" = start-scale amount
        return curveCore(o) + "clamp(" + tail.replace(/;$/, "") + ",-100,100);";
    }
    /* unique random curve picker: different shape for every word until all shapes were used */
    function curvePicker(rand) {
        var bag = [];
        return function () {
            if (!bag.length) { for (var i = 1; i < CURVES.length; i++) { bag.push(i); } }
            return bag.splice(Math.floor(rand() * bag.length) % bag.length, 1)[0];
        };
    }
