// Scenes for the Fujimoto folding exposition. Every mark, crossing, chain,
// ratio and angle in a frame is computed by the kernel in fold-model.mjs from
// data/fold-specimens.json; each builder throws if its specimen stops showing
// its point. Nothing is drawn by hand.
import {Q,parse,show,val,eq,add,sub,abs,mul,far,near,half,ONE,innerPoint,cf,chain,moveOf,tree,mixedChain,chainCost,rounds,ratio,golden,G,ATLAS,degrees,sideAngle,D} from './fold-model.mjs';

const sci=x=>{if(x>=1e-3)return x.toPrecision(2);const e=Math.floor(Math.log10(x));return `${(x/10**e).toFixed(1)} × 10${String(e).replace('-','⁻').replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`;};
const sup=n=>String(n).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const C={back:'#fffaf0',lift:'#e6bd22',paper:'#f4cf34',edge:'#a8860c',crease:'#26307a',acc:'#c8371b',ok:'#11805a',muted:'currentColor'};
const r2=x=>Math.round(x*100)/100;
const text=(x,y,v,{size=15,anchor='start',weight=500,opacity=1,fill='currentColor'}={})=>
  `<text x="${r2(x)}" y="${r2(y)}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}"${opacity<1?` opacity="${opacity}"`:''}>${v}</text>`;
const line=(a,b,{stroke=C.crease,width=2,dash='',opacity=1,motion=''}={})=>
  `<line${motion?` data-motion="${motion}"`:''} x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(b[0])}" y2="${r2(b[1])}" stroke="${stroke}" stroke-width="${width}"${dash?` stroke-dasharray="${dash}"`:''}${opacity<1?` stroke-opacity="${opacity}"`:''} stroke-linecap="round"/>`;
const dot=(p,{r=5,fill=C.acc,motion=''}={})=>`<circle${motion?` data-motion="${motion}"`:''} cx="${r2(p[0])}" cy="${r2(p[1])}" r="${r}" fill="${fill}"/>`;
const poly=(pts,{fill='none',stroke='currentColor',width=1.5,opacity=1}={})=>
  `<polyline points="${pts.map(p=>p.map(r2).join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"${opacity<1?` stroke-opacity="${opacity}"`:''} stroke-linejoin="round"/>`;
const sheet=(x,y,w,h)=>`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" fill="${C.paper}" stroke="${C.edge}" stroke-width="1.2"/>`;
const panel=(x,y,lines)=>lines.filter(l=>l!=null).map((l,i)=>text(x,y+i*22,l,{size:i===0?16:14,weight:i===0?650:500})).join('');
const need=(ok,what)=>{if(!ok)throw Error(what+' specimen no longer shows its point');};
const frame=(svg,description)=>({svg,description});

/* ---------- 0 · the physical fold ---------- */
// A fold turns one side of the crease line over in space. At 0° and 180° the
// flap is computed exactly (180° is the rational reflection in the crease); in
// between it is the same rotation shown in an oblique projection.
const div=([a,b],[c,d])=>Q(a*d,b*c);
const V={sub:(p,q)=>[sub(p[0],q[0]),sub(p[1],q[1])],add:(p,q)=>[add(p[0],q[0]),add(p[1],q[1])],mul:(k,p)=>[mul(k,p[0]),mul(k,p[1])],
  dot:(p,q)=>add(mul(p[0],q[0]),mul(p[1],q[1])),cross:(p,q)=>sub(mul(p[0],q[1]),mul(p[1],q[0]))};
const VE=(p,q)=>eq(p[0],q[0])&&eq(p[1],q[1]);
// Signed side of p relative to the directed line a→b, and the exact crossing of segment p–q with it.
const side=(a,b,p)=>Math.sign(val(V.cross(V.sub(b,a),V.sub(p,a))));
const meet=(a,b,p,q)=>{const u=V.sub(b,a),t=div(V.cross(u,V.sub(a,p)),V.cross(u,V.sub(q,p)));return V.add(p,V.mul(t,V.sub(q,p)));};
const clip=(pts,a,b,sgn)=>pts.flatMap((p,i)=>{const q=pts[(i+1)%pts.length],sp=side(a,b,p),sq=side(a,b,q),out=[];
  if(sp*sgn>=0)out.push(p);if(sp&&sq&&sp!==sq)out.push(meet(a,b,p,q));return out;});
const foot=(a,b,p)=>{const u=V.sub(b,a);return V.add(a,V.mul(div(V.dot(V.sub(p,a),u),V.dot(u,u)),u));};
export const reflect=(a,b,p)=>V.sub(V.mul(Q(2),foot(a,b,p)),p);
function creaseScene({width,mark,landings,crossing,base_mark}){
  const w=parse(width),a=parse(mark),z=Q(0);
  const A=[z,z],B=[w,z],F=[w,ONE],E=[z,ONE],Cm=[mul(sub(ONE,a),w),z],Pt=innerPoint(a,w,ONE),Pf=[Pt[0],z],top=[Pt[0],ONE];
  const pt=xs=>xs.map(parse);
  need(VE(reflect(E,B,F),pt(landings.F))&&VE(reflect(F,Cm,B),pt(landings.B))&&VE(Pt,pt(crossing))&&eq(div(Pt[0],w),parse(base_mark))&&eq(far(a),parse(base_mark)),'fold-crease');
  need(VE(meet(E,B,F,Cm),Pt),'fold-crease crossing');
  const sheetPts=[A,B,F,E];
  // Each fold: crease a→b, the flap on side +1 turns over toward the viewer.
  const folds={eb:{a:E,b:B,sgn:side(E,B,F)},fc:{a:F,b:Cm,sgn:side(F,Cm,B)},drop:{a:Pf,b:top,sgn:side(Pf,top,B)}};
  const X0=60,Y0=158,s=112;
  const at=(f,deg)=>p=>{const v=[val(p[0]),val(p[1])];if(side(f.a,f.b,p)*f.sgn<=0||!deg)return [v[0],v[1],0];
    if(deg===180){const r=reflect(f.a,f.b,p);return [val(r[0]),val(r[1]),0];}
    const c=foot(f.a,f.b,p),cv=[val(c[0]),val(c[1])],d=[v[0]-cv[0],v[1]-cv[1]],t=deg*Math.PI/180,h=Math.hypot(...d);
    return [cv[0]+d[0]*Math.cos(t),cv[1]+d[1]*Math.cos(t),h*Math.sin(t)];};
  const scr=([x,y,h])=>[X0+s*(x-.35*h),Y0-s*(y+.8*h)];
  const shape=(pts,fill,key)=>`<polygon data-motion="${key}" points="${pts.map(p=>scr(p).map(r2).join(',')).join(' ')}" fill="${fill}" stroke="${C.edge}" stroke-width="1.2" stroke-linejoin="round"/>`;
  // Creases already made, split at the moving crease so each piece rides its own half.
  const pieces=(f,made)=>made.flatMap(([p,q,name])=>{const sp=side(f.a,f.b,p),sq=side(f.a,f.b,q);
    return sp&&sq&&sp!==sq?[[p,meet(f.a,f.b,p,q),name+'1'],[meet(f.a,f.b,p,q),q,name+'2']]:[[p,q,name]];});
  const halves=(k,deg)=>{const f=folds[k],m=at(f,deg),flap=clip(sheetPts,f.a,f.b,f.sgn).map(m);
    return {f,m,base:shape(clip(sheetPts,f.a,f.b,-f.sgn).map(m),C.paper,'base-'+k),flap:shape(flap,deg>90?C.back:deg?C.lift:C.paper,'flap-'+k),cover:deg===180?flap:null};};
  const crease=(m,[p,q,name],o={})=>line(scr(m(p)),scr(m(q)),{width:1.6,dash:'6 4',motion:'cr-'+name,...o});
  const lbl=(m,p,t,dx=0,dy=0,o)=>{const [x,y]=scr(m(p));return text(x+dx,Math.max(14,y+dy),t,{size:13,...o});};
  // Strictly inside a convex flap (screen-free, plan coordinates).
  const inside=(poly,[x,y])=>{const sg=poly.map((p,i)=>{const q=poly[(i+1)%poly.length];return Math.sign((q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]));});return sg.every(v=>v===sg[0]&&v!==0);};
  const made=[[E,B,'eb'],[F,Cm,'fc'],[Pf,top,'drop']];
  // A frame folds `k` by `deg`; `done` creases are drawn; `prev` lays the last flap back down on top.
  const draw=(k,deg,done,prev,marks='')=>{const {f,m,base,flap,cover}=halves(k,deg),cs=pieces(f,made.slice(0,done));
    const under=cs.filter(([p,q])=>side(f.a,f.b,p)*f.sgn<=0&&side(f.a,f.b,q)*f.sgn<=0),over=cs.filter(c=>!under.includes(c));
    let g=base+under.map(c=>crease(m,c)).join('');
    if(prev){const h=halves(prev,0);g+=h.flap;}
    g+=flap+over.map(c=>crease(m,c)).join('');
    const id=at(f,0);
    const hidden=cover&&inside(cover,[val(Cm[0]),val(Cm[1])]),lb=deg===180?{B:[-14,-6],F:[8,6]}:{B:[4,16],F:[4,-4]};
    return g+lbl(id,A,'A',-14,16)+lbl(m,B,'B',...lb.B)+lbl(m,F,'F',...lb.F)+lbl(id,E,'E',-14,-4)+(hidden?'':dot(scr(id(Cm)),{r:4,fill:C.crease,motion:'c'})+lbl(id,Cm,'C',-4,18))+marks;
  };
  const px=300,P=p=>scr([val(p[0]),val(p[1]),0]),Lf=pt(landings.F),Lb=pt(landings.B);
  // One table drives both renderings: [fold, angle, creases made, previous flap, panel, description, extras].
  const steps=[
    ['eb',0,0,null,['A 3 : 2 sheet',`mark C at BC = ${show(a)} · AB`,'Fold 1: bring F over','a crease from E to B'],
      `A flat 3 : 2 sheet ABFE with a mark C on the base, ${show(a)} of the width from B. The first fold will crease from corner E to corner B.`],
    ['eb',60,0,null,['Fold 1, lifting','the corner F rises','the crease line EB','stays on the table'],
      'The triangle EBF lifts off the table, turning about the line from E to B; the rest of the sheet does not move.'],
    ['eb',95,0,null,['Fold 1, turning over','past upright, the white','back of the paper','comes into view'],
      'The flap has turned past upright, so its white back now faces up.'],
    ['eb',180,0,null,['Fold 1, flat',`F lands at (${landings.F.join(', ')})`,'the mirror image of F','in the line EB'],
      `Pressed flat, the corner F lands at (${landings.F.join(', ')}), its exact mirror image in the line EB, below the base of the sheet.`,{land:Lf}],
    ['fc',0,1,'eb',['Unfold','the crease EB stays','Fold 2: bring B over','a crease from F to C'],
      'Unfolding leaves the crease from E to B. The second fold will crease from corner F to the mark C.'],
    ['fc',45,1,null,['Fold 2, lifting','the triangle FCB','carries part of','the first crease'],
      'The triangle FCB lifts, turning about the line from F to C, and carries the lower part of the first crease with it.'],
    ['fc',120,1,null,['Fold 2, turning over','the flap shows its back','as it passes upright','toward the sheet'],
      'The triangle FCB has turned past upright and shows its white back as it comes down over the sheet.'],
    ['fc',180,1,null,['Fold 2, flat',`B lands at (${landings.B.join(', ')})`,'the mirror image of B','in the line FC'],
      `Pressed flat, the corner B lands at (${landings.B.join(', ')}), its exact mirror image in the line FC.`,{land:Lb}],
    ['drop',0,2,'fc',['Unfold','two creases cross at P',`P = (${crossing.join(', ')})`,'Fold 3: a crease through P','square to the base'],
      `Unfolding shows both creases. They cross at P = (${crossing.join(', ')}). The third fold creases through P, square to the base.`,{p:true}],
    ['drop',90,2,null,['Fold 3, upright','the right-hand strip','stands on the line','through P'],
      'The strip to the right of P stands upright on the vertical line through P, carrying the ends of both creases.',{p:true}],
    ['drop',180,2,null,['Fold 3, flat','B lands on the base','and F on the top edge','the crease marks AB'],
      'Pressed flat, the strip lies over the sheet: B lands on the base and F on the top edge, both reflected in the line through P.',{p:true}],
    ['drop',0,3,'drop',['Unfold: three creases',`the third meets AB`,`at ${base_mark} of its length`,`= 1/(1 + ${show(a)})`],
      `Unfolded, the sheet keeps three creases. The third meets the base at ${base_mark} of AB, which is 1/(1 + ${show(a)}): two folds and a pinch divide the edge.`,{p:true,foot:true}],
  ];
  const id0=at(folds.drop,0);
  const svgOf=([k,deg,done,prev,lines,,x={}])=>draw(k,deg,done,prev)
    +(x.land?dot(P(x.land),{r:4,motion:'land'}):'')
    +(x.p&&!x.foot&&!deg?dot(P(Pt),{motion:'p'})+lbl(id0,Pt,'P',10,4,{weight:650}):'')
    +(x.foot?dot(P(Pf),{r:5,motion:'foot'})+lbl(id0,Pf,base_mark+' of AB',0,36,{weight:650,fill:C.acc,anchor:'middle'}):'')
    +panel(px,32,lines);
  const v2=p=>[val(p[0]),val(p[1])],line2=(p,q)=>[...v2(p),...v2(q)];
  const corners=[[A,'A'],[B,'B'],[F,'F'],[E,'E']].map(([p,text])=>({p:v2(p),text,kind:'corner',paper:true}));
  const stateOf=([k,deg,done,,lines,,x={}])=>({w:val(w),h:1,creases:made.slice(0,done).map(([p,q])=>line2(p,q)),
    fold:{a:v2(folds[k].a),b:v2(folds[k].b),sgn:folds[k].sgn,angle:deg},
    marks:[{p:v2(Cm)},...(x.p?[{p:v2(Pt)}]:[]),...(x.foot?[{p:v2(Pf),accent:true}]:[])],
    pins:[...corners,{p:v2(Cm),text:'C',kind:'edge',paper:true},...(x.p?[{p:v2(Pt),text:'P',kind:'point',paper:true}]:[]),
      ...(x.land?[{p:v2(x.land),text:'',kind:'land',paper:false}]:[]),
      ...(x.foot?[{p:v2(Pf),text:base_mark+' of AB',kind:'edge',paper:true}]:[])],
    panel:lines});
  return {title:'Folding the sheet',viewBox:'0 0 480 210',step:2400,
    help:'Each flap turns about its crease line. The flat and folded states are exact: a folded corner lands on its mirror image in the crease, computed in rationals. Where the browser supports WebGL the sheet is shown as paper on a cutting mat, turning continuously; the drawn frames are the same states.',
    frames:steps.map(st=>frame(svgOf(st),st[5])),three:{states:steps.map(stateOf)}};
}

/* ---------- 1 · one map: the inner point ---------- */
function divideScene({marks,points}){
  const as=marks.map(parse);
  need(as.every((a,i)=>eq(far(a),parse(points[i]))),'fold-divide');
  const X0=30,Y0=184,s=150;
  const box=(w,h)=>({P:([x,y])=>[X0+s*val(x),Y0-s*val(y)],w,h});
  const rect=(w)=>{const {P}=box(w);const [x1,y1]=P([w,ONE]);return sheet(X0,y1,x1-X0,Y0-y1);};
  const geo=(a,w=Q(3,2),stage=3)=>{
    const {P}=box(w),E=[Q(0),ONE],B=[w,Q(0)],F=[w,ONE],Cm=[mul(sub(ONE,a),w),Q(0)],Pt=innerPoint(a,w,ONE);
    let g=rect(w)+text(X0-6,Y0+18,'A',{anchor:'end'})+text(P(B)[0]+4,Y0+18,'B')+text(X0-6,P(E)[1]+4,'E',{anchor:'end'})+text(P(F)[0]+4,P(F)[1]+4,'F')
      +dot(P(Cm),{r:4,fill:C.crease,motion:'c'})+text(P(Cm)[0],Y0+18,'C',{anchor:'middle'});
    if(stage>=1)g+=line(P(E),P(B),{motion:'eb'});
    if(stage>=2)g+=line(P(F),P(Cm),{motion:'fc'})+dot(P(Pt),{motion:'p'});
    if(stage>=3)g+=line(P(Pt),P([Pt[0],Q(0)]),{stroke:C.acc,dash:'4 4',motion:'drop'})+dot(P([Pt[0],Q(0)]),{r:4,motion:'foot'});
    return {g,Pt};
  };
  const px=290, a0=as[0];
  const fr=[];
  fr.push(frame(geo(a0,undefined,0).g+panel(px,40,['A 3 : 2 sheet',`Mark C with BC = ${show(a0)} · AB`])+'',
    `A rectangle ABFE, three units wide and two high, with a mark C on the base at distance ${show(a0)} of the width from B.`));
  fr.push(frame(geo(a0,undefined,1).g+panel(px,40,['Crease 1',`diagonal E to B`]),'Crease the diagonal from the top-left corner E to the bottom-right corner B.'));
  fr.push(frame(geo(a0,undefined,2).g+panel(px,40,['Crease 2','F to C','they cross at P']),'Crease from the top-right corner F to the mark C. The two creases cross at a point P.'));
  as.forEach((a,i)=>{const {g,Pt}=geo(a,undefined,3);
    fr.push(frame(g+panel(px,40,[`a = ${show(a)}`,`P sits at ${show(far(a))} of AB`,`height ${show(near(a))} of AE`,`1/(1 + a) = ${show(far(a))}`]),
      `With a = ${show(a)}, dropping P to the base marks ${show(far(a))} of AB, which is 1/(1 + ${show(a)}). Its height is ${show(near(a))} of AE, which is a/(1 + a).`));});
  // Square, then the half-turn that turns method I into method II.
  const {P}=box(ONE),a=a0,Pt=innerPoint(a),turned=[sub(ONE,Pt[0]),sub(ONE,Pt[1])];
  need(eq(add2(turned[0],turned[1]),ONE)&&eq(mul(turned[1],a),turned[0]),'fold-divide square');
  fr.push(frame(geo(a,ONE,3).g+panel(px-60,40,['Square sheet',`P = (${show(Pt[0])}, ${show(Pt[1])})`,'Fujimoto: methods I and II','“become one method”']),
    `On a square sheet the same two creases give P = (${show(Pt[0])}, ${show(Pt[1])}).`));
  fr.push(frame(rect(ONE)+line(P([Q(0),ONE]),P([ONE,Q(0)]),{dash:'7 5'})+line(P([Q(0),Q(0)]),P([a,ONE]))+dot(P(turned),{motion:'p'})
    +text(P([a,ONE])[0],P([a,ONE])[1]-6,'E′',{anchor:'middle'})+panel(px-60,40,['Half-turn: method II',`45° line meets B to E′`,`at (${show(turned[0])}, ${show(turned[1])})`,'the same point, turned']),
    `Turn the square half a turn. P lands at (${show(turned[0])}, ${show(turned[1])}), on the 45° line and on the line from the corner to E′ at ${show(a)} along the top: method II.`));
  // The same states as paper: each crease is made by folding over and back.
  const v2=p=>[val(p[0]),val(p[1])];
  const paper=(a,w,stage,lines,{via=null,turn=0}={})=>{
    const E=[Q(0),ONE],B=[w,Q(0)],F=[w,ONE],A=[Q(0),Q(0)],Cm=[mul(sub(ONE,a),w),Q(0)],Pt=innerPoint(a,w,ONE),Pf=[Pt[0],Q(0)],top=[Pt[0],ONE];
    const cr=[[E,B,F],[F,Cm,B],[Pf,top,B]].map(([p,q,r])=>({line:[...v2(p),...v2(q)],fold:{a:v2(p),b:v2(q),sgn:Math.sign(val(V.cross(V.sub(q,p),V.sub(r,p))))}}));
    return {w:val(w),h:1,turn,creases:cr.slice(0,stage).map(c=>c.line),fold:null,via:via===null?undefined:cr[via].fold,
      marks:[{p:v2(Cm)},...(stage>=2?[{p:v2(Pt)}]:[]),...(stage>=3?[{p:v2(Pf),accent:true}]:[])],
      pins:[...[[A,'A'],[B,'B'],[F,'F'],[E,'E']].map(([p,text])=>({p:v2(p),text,kind:'corner',paper:true})),{p:v2(Cm),text:'C',kind:'edge',paper:true},
        ...(stage>=2?[{p:v2(Pt),text:'P',kind:'point',paper:true}]:[]),...(stage>=3?[{p:v2(Pf),text:show(far(a))+' of AB',kind:'edge',paper:true}]:[])],
      panel:lines};
  };
  const states=[paper(a0,Q(3,2),0,['A 3 : 2 sheet',`Mark C with BC = ${show(a0)} · AB`]),
    paper(a0,Q(3,2),1,['Crease 1','diagonal E to B'],{via:0}),
    paper(a0,Q(3,2),2,['Crease 2','F to C','they cross at P'],{via:1}),
    ...as.map((a,i)=>paper(a,Q(3,2),3,[`a = ${show(a)}`,`P sits at ${show(far(a))} of AB`,`height ${show(near(a))} of AE`,`1/(1 + a) = ${show(far(a))}`],i?{}:{via:2})),
    paper(a0,ONE,3,['Square sheet',`P = (${show(Pt[0])}, ${show(Pt[1])})`,'Fujimoto: methods I and II','“become one method”']),
    paper(a0,ONE,3,['Half-turn: method II',`45° line meets B to E′`,`at (${show(turned[0])}, ${show(turned[1])})`,'the same point, turned'],{turn:180})];
  need(states.length===fr.length,'fold-divide paper states');
  return {title:'Two creases divide an edge',viewBox:'0 0 480 210',step:3200,three:{states},
    help:'Every frame is computed exactly from the inner-point formula P = (w/(1+a), h·a/(1+a)). Change a and the crossing moves, but it always marks 1/(1 + a) of the edge. On a square, a half-turn carries Fujimoto’s method I onto method II. Where the browser supports WebGL each crease is made by folding real-looking paper over and back, and the half-turn spins the sheet.',
    frames:fr};
}
const add2=(a,b)=>Q(a[0]*b[1]+a[1]*b[0],a[1]*b[1]);

/* ---------- 2 · the tree of exact marks ---------- */
function treeScene({depth,target,cf:digits,folds}){
  const t=parse(target),levels=tree(depth),path=chain(t);
  need(path.length-1===folds&&cf(t[1],t[0]).join()===digits.join()&&digits.reduce((x,y)=>x+y)-1===folds&&levels[depth].some(x=>eq(x,t)),'fold-tree');
  need(new Set(levels.flat().map(show)).size===levels.flat().length,'fold-tree uniqueness');
  const X=x=>30+420*val(x),Y=d=>36+d*36;
  const draw=(upto,hi=-1)=>{
    let g=line([X(Q(0)),Y(depth)+24],[X(ONE),Y(depth)+24],{stroke:'currentColor',width:1,opacity:.5})
      +text(X(Q(0)),Y(depth)+40,'0',{size:12,anchor:'middle'})+text(X(ONE),Y(depth)+40,'1',{size:12,anchor:'middle'})+text(X(Q(1,2)),Y(depth)+40,'1/2',{size:12,anchor:'middle'});
    for(let d=1;d<=upto;d++)levels[d].forEach((x,i)=>{const parent=d===1?levels[0][0]:levels[d-1][i>>1];g+=line([X(parent),Y(d-1)],[X(x),Y(d)],{stroke:'currentColor',width:1,opacity:.35});});
    for(let d=0;d<=upto;d++){const order=[...levels[d]].sort((a,b)=>val(a)-val(b)).map(show);levels[d].forEach(x=>{g+=dot([X(x),Y(d)],{r:4,fill:C.crease})+text(X(x),Y(d)-8+(d===depth&&order.indexOf(show(x))%2?26:0),show(x),{size:12,anchor:'middle'});});}
    for(let i=0;i<hi;i++)g+=line([X(path[i]),Y(i)],[X(path[i+1]),Y(i+1)],{stroke:C.acc,width:3});
    for(let i=0;i<=hi&&i<path.length;i++)g+=dot([X(path[i]),Y(i)],{r:5.5});
    return g;
  };
  const fr=[];
  for(let d=0;d<=depth;d++)fr.push(frame(draw(d),d===0?'The full edge, 1, is the only mark before any fold.':
    d===1?'One fold: both moves from 1 give the same mark, 1/2.':
    `After ${d} folds the marks are ${levels[d].map(show).join(', ')}. Each mark a has children 1/(1 + a) and a/(1 + a).`));
  fr.push(frame(draw(depth,path.length-1)+text(30,22,`${show(t)}: ${folds} folds, ${show([t[1],t[0]])} = [${digits.join('; ')}], ${digits.join(' + ')} − 1 = ${folds}`,{size:14,fill:C.acc,weight:650}),
    `The only path to ${show(t)} is ${path.map(show).join(' → ')}: ${folds} folds, the sum of the continued-fraction digits of ${show([t[1],t[0]])} minus one.`));
  return {title:'Every fraction folded exactly',viewBox:'0 0 480 230',
    help:'Marks are placed at their true positions on the edge. The two moves never produce the same mark twice below the first fold, so every reduced fraction in (0, 1) appears exactly once, at the depth given by its continued fraction.',
    frames:fr};
}

/* ---------- 3 · the cost of one fraction ---------- */
function costScene({target,cf:digits,chain:expected}){
  const t=parse(target),path=chain(t);
  need(path.map(show).join()===expected.join()&&digits.join()===cf(t[1],t[0]).join()&&digits.reduce((x,y)=>x+y)-1===path.length-1,'fold-cost');
  const X=x=>30+420*val(x),y0=160;
  const axis=line([X(Q(0)),y0],[X(ONE),y0],{stroke:'currentColor',width:1.4})+[Q(0),Q(1,2),ONE].map(x=>line([X(x),y0-6],[X(x),y0+6],{stroke:'currentColor',width:1})+text(X(x),y0+18,show(x),{size:12,anchor:'middle'})).join('');
  const arc=(a,b,last)=>{const mx=(X(a)+X(b))/2,h=Math.min(55,Math.abs(X(a)-X(b))*.3+10);return `<path d="M${r2(X(a))},${y0} Q${r2(mx)},${r2(y0-2*h)} ${r2(X(b))},${y0}" fill="none" stroke="${last?C.acc:C.crease}" stroke-width="${last?2.6:1.8}"${last?'':' stroke-dasharray="6 4"'}/>`;};
  const body=k=>{const x=path[k];
    let g=axis;for(let i=0;i<k;i++)g+=arc(path[i],path[i+1],i===k-1);
    path.slice(0,k).forEach(p=>g+=dot([X(p),y0],{r:3.5,fill:C.crease}));
    return g+dot([X(x),y0],{r:6,motion:'mark'})+text(X(x),y0+38,show(x),{size:14,anchor:'middle',fill:C.acc,weight:650});};
  const fr=path.map((x,k)=>{
    const m=k?moveOf(path[k-1],x):null;
    const g=body(k)+panel(30,22,[k?`fold ${k}: ${m==='far'?'1/(1 + a)':'a/(1 + a)'}`:'start: the edge',`a = ${k?show(path[k-1]):'—'} → ${show(x)}`]);
    return frame(g,k?`Fold ${k} takes a = ${show(path[k-1])} to ${show(x)} by the ${m==='far'?'far move 1/(1 + a)':'near move a/(1 + a)'}.`:`Start from the full edge 1, aiming for ${show(t)}.`);
  });
  const n=path.length-1;
  fr.push(frame(body(n)+panel(30,22,[`${n} folds, no shorter route`,`${show([t[1],t[0]])} = [${digits.join('; ')}]`,`${digits.join(' + ')} − 1 = ${n}`]),
    `${show(t)} took ${n} folds. Reading the walk backwards is the subtractive Euclidean algorithm on 13 and 5, so the count is ${digits.join(' + ')} − 1 = ${n} and no construction is shorter.`));
  return {title:'Folding 5/13 one crossing at a time',viewBox:'0 0 480 210',
    help:'Each arc is one division fold: the new mark is computed exactly from the previous one. Walking back up from the target is Euclid’s algorithm, which is why the number of folds is the sum of the continued-fraction digits minus one.',
    frames:fr};
}

/* ---------- 4 · Fujimoto's approximate thirds ---------- */
function convergeScene({guess,limit,rounds:r,ratio:k}){
  const g=parse(guess),L=parse(limit),marks=rounds('thirds',g,r),Bs=marks.filter((_,i)=>i%2===0);
  need(eq(ratio('thirds'),parse(k))&&Bs.slice(1).every((b,i)=>eq(abs(sub(b,L)),mul(parse(k),abs(sub(Bs[i],L))))),'fold-converge');
  const X=x=>40+400*val(x),y0=110;
  const strip=sheet(X(Q(0)),y0-26,400,52)+[Q(1,3),Q(2,3)].map(x=>line([X(x),y0-34],[X(x),y0+34],{stroke:'currentColor',width:1,dash:'3 3',opacity:.6})+text(X(x),y0+50,show(x),{size:12,anchor:'middle'})).join('')
    +text(X(Q(0)),y0+50,'A',{size:13,anchor:'middle'})+text(X(ONE),y0+50,'B',{size:13,anchor:'middle'});
  const body=i=>{const m=marks[i];let s=strip;marks.slice(0,i).forEach(p=>s+=line([X(p),y0-26],[X(p),y0+26],{stroke:C.crease,width:1.2,opacity:.45}));
    return s+line([X(m),y0-26],[X(m),y0+26],{stroke:C.acc,width:2.6,motion:'crease'})+dot([X(m),i%2===0?y0-26:y0+26],{r:4.5,motion:'tip'});};
  const pnl=[];
  const fr=marks.map((m,i)=>{
    const top=i%2===0,name=(top?'B':'A')+Math.ceil(i/2);
    let s=body(i);
    const target=top?L:sub(ONE,L),err=abs(sub(m,target));
    pnl.push([`${name} = ${show(m)}`,`distance to ${show(target)}: ${show(err)}`]);
    s+=panel(40,24,pnl.at(-1));
    return frame(s,i===0?`First guess B0 = ${show(m)}, ${show(err)} from the two-thirds point.`:
      top?`Fold end B over to A${Math.ceil(i/2)} and crease at its midpoint: B${Math.ceil(i/2)} = ${show(m)}, now ${show(err)} from 2/3.`:
      `Fold end A over to B${Math.ceil(i/2)-1} and crease at its midpoint: A${Math.ceil(i/2)} = ${show(m)}, ${show(err)} from 1/3.`);
  });
  const e=Bs.map(b=>show(abs(sub(b,L))));
  pnl.push(['Each round: error × '+show(parse(k)),e.join(' → ')]);
  fr.push(frame(body(marks.length-1)+panel(40,24,pnl.at(-1)),
    `Each round of two folds multiplies the distance to 2/3 by exactly ${show(parse(k))}: ${e.join(', ')}. That is one binary digit per fold.`));
  // The same steps on a paper strip: each mark is made by folding an end onto
  // the previous mark and back; the crease is at their midpoint.
  const H=.16,xs=marks.map(val);
  const strip3=(i,via)=>({w:1,h:H,creases:xs.slice(1,i+1).map((x,j)=>[x,0,x,H,...(j===i-1?[1]:[])]),fold:null,
    ...(via?{via:{a:[xs[i],0],b:[xs[i],H],sgn:i%2?1:-1}}:{}),
    marks:[{p:[xs[0],H/2]},...(i?[{p:[xs[i],H/2],accent:true}]:[])],
    pins:[{p:[0,H/2],text:'A',kind:'corner',paper:true},{p:[1,H/2],text:'B',kind:'corner',paper:true},
      {p:[1/3,0],text:'1/3',kind:'edge',paper:true},{p:[2/3,0],text:'2/3',kind:'edge',paper:true},
      {p:[xs[i],H],text:i?(i%2?'A':'B')+Math.ceil(i/2):'B0',kind:'edge',paper:true}],
    panel:pnl[i]});
  const states=[...xs.map((_,i)=>strip3(i,i>0)),strip3(xs.length-1,false)];
  // Each paper fold lands the folded end exactly on the previous mark.
  need(states.every((st,i)=>!st.via||Math.abs((i%2?0:1)+2*(st.via.a[0]-(i%2?0:1))-xs[i-1])<1e-12),'fold-converge paper');
  return {title:'Fujimoto’s thirds settle at one bit per fold',viewBox:'0 0 480 180',step:3200,three:{states,view:[-.08,-1,.95]},
    help:'A fold that brings an end onto a mark creases at their midpoint. The ideal marks 1/3 and 2/3 are midpoints of the same kind, and the end is exact, so each new mark carries half the previous mark’s error, each measured from its own ideal: 7/30 from 2/3, then 7/60 from 1/3, then 7/120 from 2/3. Each round of two folds divides the error by four. Where the browser supports WebGL the strip is paper: each step folds an end onto the last mark and back, leaving the new crease in red.',
    frames:fr};
}

/* ---------- 5 · rates at a matched fold budget ---------- */
function ratesScene({budget,rounds:spec,advantage}){
  const rows=spec.map(x=>({...x,r:parse(x.ratio)}));
  need(rows.every(x=>eq(ratio(x.name),x.r)),'fold-rates ratios');
  const err=(x,n)=>{let e=ONE;for(let k=x.folds;k<=n;k+=x.folds)e=mul(e,x.r);return e;};
  const fifths=rows.find(x=>x.name==='fifths'),binary=rows.find(x=>x.name==='binary');
  need(eq(err(fifths,budget),mul(err(binary,budget),Q(advantage))),'fold-rates advantage');
  const pl=50,pw=240,pt=26,ph=140,Xn=n=>pl+pw*n/budget,Ylog=e=>pt+ph*Math.min(4,-Math.log10(val(e)))/4;
  const colour={thirds:C.crease,fifths:'#97541b',binary:C.acc};
  const axes=line([pl,pt],[pl,pt+ph],{stroke:'currentColor',width:1})+line([pl,pt+ph],[pl+pw,pt+ph],{stroke:'currentColor',width:1})
    +[0,1,2,3,4].map(l=>text(pl-6,Ylog(Q(1,10**l))+4,l?`10⁻${'¹²³⁴'[l-1]}`:'1',{size:12,anchor:'end'})).join('')
    +[0,4,8,12].map(n=>text(Xn(n),pt+ph+18,String(n),{size:12,anchor:'middle'})).join('')+text(pl+pw/2,pt+ph+36,'folds',{size:12,anchor:'middle'});
  const steps=[0,2,4,6,8,10,12].filter(n=>n<=budget);
  const fr=steps.map(n=>{
    let s=axes;
    rows.forEach((x,i)=>{const pts=[[Xn(0),Ylog(ONE)]];let e=ONE;for(let k=1;k<=n;k++){if(k%x.folds===0){pts.push([Xn(k),Ylog(e)]);e=mul(e,x.r);}pts.push([Xn(k),Ylog(e)]);}
      s+=poly(pts,{stroke:colour[x.name],width:2.4})+text(pl+pw+8,pt+16+i*22,`${x.label}: ${show(err(x,n))}`,{size:12.5,fill:colour[x.name],weight:600});});
    return frame(s,n===0?'All three methods start from the same first-guess error.':
      `After ${n} folds the errors, relative to the first guess, are ${rows.map(x=>`${x.label} ${show(err(x,n))}`).join(', ')}.`);
  });
  fr.push(frame(fr.at(-1).svg+text(pl+8,pt+ph-10,`binary is ${advantage}× sharper at ${budget} folds`,{size:14,fill:C.acc,weight:650}),
    `At ${budget} folds the binary cycle AABB is (3/8)⁴ ÷ (1/16)³ = ${advantage} times more accurate than Fujimoto’s fifths round, which gains about 0.47 bits per fold.`));
  return {title:'Three rounds race over twelve folds',viewBox:'0 0 480 210',
    help:'Each curve is the exact error factor of one round, applied whenever a round completes, on a log scale. Thirds and the binary fifths cycle gain one bit per fold; Fujimoto’s fifths round gains log₂(8/3)/3 ≈ 0.47 bits per fold.',
    frames:fr};
}

/* ---------- 6 · the golden chain ---------- */
function goldenScene({steps,ratios}){
  const xs=golden(steps);
  need(xs.map(show).join()===ratios.join()&&xs.every((x,n)=>n===0||Math.abs(val(x)-G)<=G**n+1e-12),'fold-golden');
  const X=x=>60+170*x,Y=y=>196-170*y;
  let base=poly([[X(0),Y(0)],[X(1),Y(0)],[X(1),Y(1)],[X(0),Y(1)],[X(0),Y(0)]],{opacity:.5,width:1})+line([X(0),Y(0)],[X(1),Y(1)],{stroke:'currentColor',width:1,opacity:.5})
    +poly(Array.from({length:41},(_,i)=>[X(i/40),Y(1/(1+i/40))]),{stroke:C.crease,width:2.2})+line([X(G),Y(0)],[X(G),Y(1)],{stroke:'currentColor',width:1,dash:'3 3',opacity:.6})
    +text(X(G),Y(1)-6,'g',{size:13,anchor:'middle'})+text(X(1)+4,Y(.5),'y = 1/(1 + x)',{size:12,fill:C.crease});
  const fr=xs.map((x,n)=>{
    const pts=[[X(0),Y(0)]];for(let i=0;i<n;i++)pts.push([X(val(xs[i])),Y(val(xs[i+1]))],[X(val(xs[i+1])),Y(val(xs[i+1]))]);
    let s=base+(n?poly(pts,{stroke:C.acc,width:2}):'')+dot([X(val(x)),Y(0)],{r:5,motion:'mark'});
    s+=panel(270,26,[`φ${sup(n)}(0) = ${show(x)}`,`|${show(x)} − g| ≈ ${sci(Math.abs(val(x)-G))}`,n?`bound g${sup(n+1)} ≈ ${sci(G**(n+1))}`:'start at the edge 0',n?(val(x)>G?'above g':'below g'):null]);
    return frame(s,n===0?'Start the chain at 0. The curve is y = 1/(1 + x), the division map; the dashed line is the golden section g.':
      `Fold ${n}: φ sends ${show(xs[n-1])} to ${show(x)}, ${val(x)>G?'above':'below'} g by about ${sci(Math.abs(val(x)-G))}, within the proved bound g${sup(n+1)}.`);
  });
  return {title:'Chaining the division lands on the golden section',viewBox:'0 0 480 220',
    help:'A cobweb: go up to the curve y = 1/(1 + x), then across to the diagonal y = x, and repeat. The marks are the Fibonacci ratios 1/2, 2/3, 3/5, 5/8, …; they alternate around g = (√5 − 1)/2 and close in on it.',
    frames:fr};
}

/* ---------- 7 · side division angles ---------- */
function anglesScene({rows}){
  rows.forEach(r=>{const a=sideAngle(parse(r.mark))-360/r.n;need(degrees(a)===r.error&&Math.abs(a)<=+r.bound+1e-12,'fold-angles '+r.n);});
  const O=[160,182],s=135,P=([x,y])=>[O[0]+s*x,O[1]-s*y];
  const base=`<polygon points="${[P([-1,0]),P([1,0]),P([0,1])].map(p=>p.map(r2).join(',')).join(' ')}" fill="${C.paper}" stroke="${C.edge}" stroke-width="1.2"/>`
    +dot(O,{r:3.5,fill:C.crease})+text(O[0],O[1]+18,'O',{size:13,anchor:'middle'})+text(P([-1,0])[0]-4,O[1]+18,'B',{size:13,anchor:'end'});
  const ray=(deg,len)=>[O[0]-s*len*Math.cos(deg/D),O[1]-s*len*Math.sin(deg/D)];
  const fr=[frame(base+panel(305,30,['Half a square','marks on the side BT']),'Half of a square: base B to the right corner, apex at the top, centre O of the base. Marks on the left side are at heights 1/2, 3/4, 5/8 and 9/16.')];
  rows.forEach(r=>{const f=parse(r.mark),deg=sideAngle(f),truth=360/r.n,p=P([val(f)-1,val(f)]);
    let g=base+line(O,ray(truth,1.05),{stroke:'currentColor',width:1.2,dash:'4 3',opacity:.7})+line(O,p,{stroke:C.acc,width:2.4,motion:'ray'})+dot(p,{r:4.5,motion:'mark'});
    g+=panel(305,30,[`${r.n}-gon, mark ${show(f)}`,`∠POB = ${deg.toFixed(2)}°`,`needed ${truth.toFixed(2)}°`,r.error==='0.00'?'exact':`error ${r.error}°`,r.error==='0.00'?null:`bound < ${r.bound}°`]);
    fr.push(frame(g,r.error==='0.00'?`Mark ${show(f)} sees the base at exactly 45°, the central angle of the octagon.`:
      `Mark ${show(f)} sees the base at ${deg.toFixed(2)}° against the ${r.n}-gon’s ${truth.toFixed(2)}°: ${r.error[0]==='+'?'over':'under'} by ${r.error.slice(1)}°, inside the proved ${r.bound}° bound.`));});
  fr.push(frame(base+rows.map(r=>line(O,P([val(parse(r.mark))-1,val(parse(r.mark))]),{stroke:C.acc,width:1.6})).join('')+panel(305,30,['All four marks','pentagon under, < 0.5°','hexagon under, < 1°','heptagon over, < 0.75°','octagon exact']),
    'All four side-division marks together. Each error’s sign and a degree bound are proved over the reals, with no trigonometric assumption.'));
  return {title:'Side division approximates polygon angles',viewBox:'0 0 480 210',
    help:'The angle a mark at height f sees from O is arctan(f/(1 − f)). Fujimoto’s table gives these to two decimals; here each is compared with the exact central angle 360°/n.',
    frames:fr};
}

/* ---------- 8 · the whole atlas ---------- */
function atlasScene({rows}){
  need(rows.length===ATLAS.length&&rows.every((r,i)=>r.n===ATLAS[i].n&&r.how===ATLAS[i].how&&r.error===degrees(ATLAS[i].error)),'fold-atlas');
  const groups=[['side division',0,4],['22.5° lines',4,8],['rectangles and strips',8,14]];
  const z=300,SC=2,k=70,Xe=e=>z+k*Math.max(-SC,Math.min(SC,e)),rowY=i=>24+i*13.4;
  const head=line([z,14],[z,rowY(13)+6],{stroke:'currentColor',width:1})+text(z-k*SC,12,'−2°',{size:11,anchor:'middle'})+text(z+k*SC-8,12,'+2°',{size:11,anchor:'middle'});
  const draw=upto=>head+rows.map((r,i)=>{if(i>=upto)return'';const e=ATLAS[i].error,exact=r.error==='0.00',y=rowY(i);
    return text(8,y+4,`${r.polygon}, ${r.how}`,{size:11})+(exact?`<circle cx="${z}" cy="${y}" r="4.5" fill="none" stroke="${C.ok}" stroke-width="2"/>`:
      `<rect data-motion="bar${i}" x="${r2(Math.min(z,Xe(e)))}" y="${r2(y-3.5)}" width="${r2(Math.abs(Xe(e)-z))}" height="7" fill="${e<0?C.crease:C.acc}"/>`)+text(476,y+4,exact?'exact':r.error+'°',{size:11,anchor:'end'});}).join('');
  const fr=groups.map(([name,,b])=>frame(draw(b),`${name[0].toUpperCase()+name.slice(1)}: ${rows.slice(groups.find(g=>g[0]===name)[1],b).map(r=>`${r.polygon.toLowerCase()} ${r.error==='0.00'?'exact':r.error+'°'}`).join(', ')}.`));
  const under=rows.filter(r=>r.error[0]==='−').length,over=rows.filter(r=>r.error[0]==='+').length,exact=rows.length-under-over;
  fr.push(frame(draw(rows.length),`All ${rows.length} constructions: ${under} undershoot, ${over} overshoot and ${exact} are exact. Every sign and every exact case is proved; the inexact side-division and 22.5° line errors also have proved degree bounds.`));
  return {title:'Every angle in the booklet’s tables',viewBox:'0 0 480 210',
    help:'Signed error of each construction’s central angle against 360°/n, in degrees, on a ±2° scale. Blue bars undershoot, red bars overshoot, green rings are exact.',
    frames:fr};
}

/* ---------- 9 · halving plus division (open) ---------- */
function mixedScene({q,chain:expected,moves,division,checked}){
  const {chain:path,moves:ms}=mixedChain(q);
  need(path.map(show).join()===expected.join()&&ms.join()===moves.join()&&ms.length===chainCost(q)&&division===q-1&&path.every((x,i)=>!i||eq({half,near,far}[ms[i-1]](path[i-1]),x)),'fold-mixed');
  const fr=path.map((x,k)=>{
    let s=text(20,28,`1/${q} by halving and division`,{size:16,weight:650})+text(20,50,`binary ${q.toString(2)}: halve for each digit, near-fold for each further 1`,{size:13});
    path.forEach((p,i)=>{const cx=40+i*80,on=i<=k;s+=`<circle cx="${cx}" cy="110" r="22" fill="${on?C.paper:'none'}" stroke="${i===k?C.acc:C.edge}" stroke-width="${i===k?2.6:1.2}"/>`+text(cx,115,show(p),{size:13,anchor:'middle',opacity:on?1:.35});
      if(i)s+=text(cx-40,92,ms[i-1]==='half'?'÷2':'a/(1+a)',{size:11,anchor:'middle',opacity:i<=k?1:.35});});
    s+=panel(20,170,[k===path.length-1?`${k} steps, against ${division} by division alone`:`step ${k}`]);
    return frame(s,k===0?`Aim for 1/${q}. Division alone costs ${division} folds.`:`Step ${k}: ${ms[k-1]==='half'?'halve':'near-fold'} ${show(path[k-1])} to get ${show(x)}.`);
  });
  const pl=50,pw=380,pt=20,ph=150,QM=64,YM=14,Xq=v=>pl+pw*(v-1)/(QM-1),Yc=c=>pt+ph-ph*Math.min(c,YM)/YM;
  let s=line([pl,pt+ph],[pl+pw,pt+ph],{stroke:'currentColor',width:1})+line([pl,pt],[pl,pt+ph],{stroke:'currentColor',width:1});
  const band=[];for(let v=2;v<=QM;v++)band.push([Xq(v),Yc(2*Math.log2(v))]);for(let v=QM;v>=2;v--)band.push([Xq(v),Yc(Math.log2(v))]);
  s+=`<polygon points="${band.map(p=>p.map(r2).join(',')).join(' ')}" fill="${C.paper}" fill-opacity=".55"/>`+line([Xq(2),Yc(1)],[Xq(YM+1),Yc(YM)],{stroke:C.crease,width:2});
  for(let v=2;v<=QM;v++)s+=dot([Xq(v),Yc(chainCost(v))],{r:2.6});
  s+=[0,7,14].map(c=>text(pl-6,Yc(c)+4,String(c),{size:11,anchor:'end'})).join('')+[2,32,64].map(v=>text(Xq(v),pt+ph+16,String(v),{size:11,anchor:'middle'})).join('')
    +text(Xq(YM+1)+6,Yc(YM)+12,'q − 1, division only',{size:12,fill:C.crease})+text(pl+pw,pt+ph-8,'dots: binary chain cost',{size:12,anchor:'end',fill:C.acc});
  fr.push(frame(s,`For 1/q up to ${QM}: division alone costs q − 1 (line). The binary chain (dots) stays in the shaded band between log₂ q and 2 log₂ q. That it is optimal is conjectured, and exhaustive search confirms it for q ≤ ${checked}.`));
  return {title:'Halving and division together',viewBox:'0 0 480 200',
    help:'Halving a mark is one fold and reading a mark from the other end is free. The binary chain of q reaches 1/q in ⌊log₂ q⌋ + popcount(q) − 1 steps. The bounds log₂ q and 2 log₂ q are proved; equality with the chain cost is an open conjecture.',
    frames:fr};
}

export function foldScenes(data){
  const s=data.specimens;
  return {
    'fold-crease':creaseScene(s['fold-crease']),
    'fold-divide':divideScene(s['fold-divide']),
    'fold-tree':treeScene(s['fold-tree']),
    'fold-cost':costScene(s['fold-cost']),
    'fold-converge':convergeScene(s['fold-converge']),
    'fold-rates':ratesScene(s['fold-rates']),
    'fold-golden':goldenScene(s['fold-golden']),
    'fold-angles':anglesScene(s['fold-angles']),
    'fold-atlas':atlasScene(s['fold-atlas']),
    'fold-mixed':mixedScene(s['fold-mixed']),
  };
}
