const fs=require('fs');const src=fs.readFileSync(''+''+__dirname+'/../after-effects/KineticText_invideoStyle.jsx','utf8');
const block=src.split("@@EXPR-BEGIN")[1].split("// @@EXPR-END")[0].replace(/^[^\n]*\n/,"");
const L=new Function(block+"\nreturn {CURVES,curvePoints,curvePosExpr,curveRotExpr,curveSelExpr,curveMax,pickCurve};")();
const clamp=(v,a,b)=>Math.min(Math.max(v,a),b), linear=(t,a,b,c,d)=>c+(d-c)*clamp((t-a)/(b-a),0,1);
function run(e,env){const {time,textIndex=1,value=[500,300]}=env;return eval(e);}
for(let ci=1;ci<L.CURVES.length;ci++){const C=L.curvePoints(ci,{ax:0,dir:-1},1,800,1);
 const o={P:C.P,L:C.L,t0:1,d:0.3,travel:1,shake:1,mode:0,dist:20,cyc:2,len:0.7,rk:0.5};
 const a=run(L.curvePosExpr(o),{time:0.5}), b=run(L.curvePosExpr(o),{time:3});
 console.log(ci,L.CURVES[ci].n,'start',a.map(x=>x.toFixed(0)),'end',b.map(x=>x.toFixed(1)),'mid',run(L.curvePosExpr(o),{time:1.4}).map(x=>x.toFixed(1)));}
