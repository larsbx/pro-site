// Scenes for the twist part of the Fujimoto exposition. Every crease, face,
// folded position, layer order and edge mark is computed by twist-model.mjs
// from the twist specimens in data/fold-specimens.json; each builder throws if
// its specimen stops showing its point.
import {C,r2,text,line,dot,panel,need,frame} from './svg-kit.mjs';
import {cx,pattern,faces,creases,place3d,sectors,creaseList,failures,flat,creaseMV,maekawa,ORDERS,PERMS,validOrders,
  gluable,gluableRule,edgeB,edgeC,edgeMark,neighbor} from './twist-model.mjs';

const frac=s=>{const [a,b]=String(s).split('/');return +a/(+b||1);};
const gcd=(a,b)=>b?gcd(b,a%b):a;
/** Exact sum of two fractions written a/b, as text. */
const fsum=(x,y)=>{const [a,b]=x.split('/').map(Number),[c,d]=y.split('/').map(Number),n=a*d+c*b,m=b*d,g=gcd(n,m);return m/g===1?String(n/g):`${n/g}/${m/g}`;};
const near=(a,b,tol=1e-9)=>Math.abs(a-b)<=tol;
const deg=z=>((Math.atan2(z[1],z[0])*180/Math.PI)%360+360)%360;
const shape=(pts,{fill=C.paper,stroke=C.edge,width=1.2,opacity=1,motion='',dash=''}={})=>
  `<polygon${motion?` data-motion="${motion}"`:''} points="${pts.map(p=>p.map(r2).join(',')).join(' ')}" fill="${fill}"${opacity<1?` fill-opacity="${opacity}"`:''} stroke="${stroke}" stroke-width="${width}"${dash?` stroke-dasharray="${dash}"`:''} stroke-linejoin="round"/>`;
const screen=(o,s)=>([x,y])=>[o[0]+s*x,o[1]-s*y];
const MV={M:{stroke:C.crease,width:1.8},V:{stroke:C.acc,width:1.8,dash:'5 4'}};
// Order A, read from the paper's front: inner edges and crease a are mountains, crease d a valley (Lean `twist_mv`).
const creaseStyle=c=>c.kind==='pleat-back'?MV.V:MV.M;
const SECTOR={'pleat k':'#c99700','polygon':'#4f5fb0','pleat k − 1':'#2f9e72','wedge':C.acc};
const SHORT={'pleat k':'k','polygon':'P','pleat k − 1':'k−1','wedge':'W'};

/** The flat crease pattern on the sheet: paper, creases, optional extras underneath the creases. */
function drawPattern(P,S,{mv=true,under='',only=null}={}){
  const cs=creases(P).filter(c=>!only||only.includes(c.kind));
  return shape(P.A.map(S))+under+cs.map((c,i)=>line(S(c.a),S(c.b),{...(mv?creaseStyle(c):{stroke:C.crease,width:1.6}),motion:'cr'+i})).join('');
}
/** Top view of the sheet in space (oblique, so lifted faces rise on screen); faces painted bottom first. */
function drawSpace(P,t,S,{lean=[.22,.5]}={}){
  const fs=place3d(P,t).map(f=>({...f,z:f.pts.reduce((s,p)=>s+p[2],0)/f.pts.length}));
  fs.sort((a,b)=>a.z-b.z);
  return fs.map(f=>{const scr=f.pts.map(([x,y,z])=>S([x-lean[0]*z,y+lean[1]*z])),
    up=f.pts.reduce((s,p,i)=>{const q=f.pts[(i+1)%f.pts.length];return s+p[0]*q[1]-p[1]*q[0];},0)>0;
    return shape(scr,{fill:up?C.paper:C.back,motion:f.id});}).join('');
}
const twistState=(P,t,lines,extra={})=>({kind:'twist',n:P.n,r:P.r,phi:P.phi,beta:P.beta,t,panel:lines,pins:[],...extra});

/* ---------- 1 · the crease pattern and one vertex ---------- */
function vertexScene({n,ratio,ratios,sectors:angles,probe,path}){
  const P=pattern({n,r:frac(ratio)}),{A,B,d,r}=P;
  // Pleat parallelograms (Twist.lean `twist_parallelogram`) and the four sector angles at B₀.
  for(let k=0;k<n;k++){const D=cx.add(A[k],cx.scale(r,cx.sub(A[(k+1)%n],A[k]))),u=cx.sub(D,B[(k+1)%n]),v=cx.sub(A[k],B[k]);need(near(u[0],v[0])&&near(u[1],v[1]),'twist-vertex parallelogram');}
  const dirs=[d[0],cx.sub(B[1],B[0]),cx.sub(B[n-1],B[0]),d[n-1]].map(deg),rays=dirs.map(a=>a-dirs[0]).map(a=>(a+360)%360);
  const secs=[0,1,2,3].map(i=>((rays[(i+1)%4]||360)-rays[i]+360)%360||360);
  need(secs.every((s,i)=>near(s,angles[i],1e-9)),'twist-vertex sectors');
  // Kawasaki: reflect a probe in creases a, b, c, d in turn (Twist.lean `twist_vertex_flat`).
  const ref=(a,z)=>{const t=2*a*Math.PI/180;return [Math.cos(t)*z[0]+Math.sin(t)*z[1],Math.sin(t)*z[0]-Math.cos(t)*z[1]];};
  const z0=cx.scale(probe.radius,cx.exp(probe.angle*Math.PI/180)),pts=[z0];
  for(const a of rays)pts.push(ref(a,pts.at(-1)));
  need(pts.every((p,i)=>near(deg(p),(path[i]+360)%360,1e-9))&&near(pts[4][0],z0[0])&&near(pts[4][1],z0[1]),'twist-vertex reflections');
  const S=screen([150,120],100),Z=screen([140,125],92);
  const marks=k=>cx.add(A[k],cx.scale(r,cx.sub(A[(k+1)%n],A[k])));
  const para=shape([B[0],A[0],marks(0),B[1]].map(S),{fill:C.acc,opacity:.22,stroke:C.acc,width:1.4});
  const pat=(stage,PP=P)=>{const only=stage===0?[]:stage===1?['inner','pleat']:null;
    return drawPattern(PP,S,{mv:false,only,under:stage>=2&&PP===P?para:''})+shape(PP.B.map(S),{fill:'none',stroke:C.crease,width:1.6})
      +(stage>=2?PP.A.map((_,k)=>dot(S(cx.add(PP.A[k],cx.scale(PP.r,cx.sub(PP.A[(k+1)%n],PP.A[k])))),{r:2.6,fill:C.crease})).join(''):'');};
  const names=['a','b','c','d'],sectorName=['pleat k','polygon','pleat k − 1','wedge'];
  const vertex=upto=>{const R=1.12;let g='';
    for(let i=0;i<4;i++){const a0=rays[i],a1=rays[(i+1)%4]||360,m=(a0+(a1<a0?a1+360:a1))/2*Math.PI/180;
      g+=text(...Z([.42*Math.cos(m),.42*Math.sin(m)]).map((v,j)=>v+(j?5:0)),`${secs[i]}°`,{size:13,anchor:'middle',fill:SECTOR[sectorName[i]],weight:650});}
    g+=rays.map((a,i)=>{const e=cx.exp(a*Math.PI/180);return line(Z([0,0]),Z(cx.scale(R,e)),{width:2,stroke:C.crease})+text(...Z(cx.scale(R+.1,e)).map((v,j)=>v+(j?5:0)),names[i],{size:14,anchor:'middle',weight:650});}).join('');
    g+=dot(Z([0,0]),{r:3.5,fill:C.crease})+text(...Z([-.04,.1]),'B₀',{size:13,anchor:'end'});
    if(upto>=0){g+=pts.slice(0,upto+1).map((p,i)=>i<upto?line(Z(p),Z(pts[i+1]),{stroke:C.acc,width:1.3,dash:'3 3'}):'').join('');
      g+=pts.slice(0,upto).map(p=>`<circle cx="${r2(Z(p)[0])}" cy="${r2(Z(p)[1])}" r="3.5" fill="none" stroke="${C.acc}" stroke-width="1.3"/>`).join('');
      g+=dot(Z(pts[upto]),{r:5,motion:'z'})+text(...Z(pts[upto]).map((v,j)=>v+(j?-8:8)),upto===0||upto===4?'z':`z${'₁₂₃₄'[upto-1]}`,{size:13,weight:650});}
    return g;};
  const P2=pattern({n,r:frac(ratios[0])}),P4=pattern({n,r:frac(ratios[1])});
  const steps=[
    [pat(0),['Two hexagons','outer radius 1',`inner radius r = ${ratio}`,'(Fujimoto, p. 6)'],`Two concentric regular hexagons: the sheet, of radius 1, and a centre hexagon of radius ${ratio}.`],
    [pat(1),['Radial pleat creases','from each inner corner','straight out to','the outer corner'],'From each corner of the centre hexagon a crease runs straight out to the matching outer corner.'],
    [pat(2),['The second crease',`each outer edge is marked`,`at the fraction r = ${ratio}`,'every pleat (shaded) is','a parallelogram'],`Each outer edge is marked at the fraction ${ratio}; a crease from the next inner corner to that mark completes the pleat. Every pleat is a parallelogram, for every ratio.`],
    [vertex(-1),['One inner vertex','four creases a, b, c, d',`sectors ${secs.join('°, ')}°`,'pleat, centre, pleat, wedge'],`At an inner vertex four creases meet, cutting sectors of ${secs.join(', ')} degrees: pleat k, the centre, pleat k − 1 and the wedge.`],
    [vertex(0),['A test point z','folding flat would','reflect it in each','crease in turn'],'A test point z in the first sector. Folding the vertex flat reflects the paper in each crease in turn.'],
    [vertex(1),['Reflect in a',`z moves to ${path[1]<0?path[1]+360:path[1]}°`,'into the wedge'],'Reflected in crease a, the point moves into the wedge.'],
    [vertex(2),['Reflect in b',`now at ${path[2]}°`,'in pleat k − 1'],'Reflected in crease b, it lands in the sector of pleat k − 1.'],
    [vertex(3),['Reflect in c',`now at ${path[3]}°`,'in the centre sector'],'Reflected in crease c, it lands in the centre sector.'],
    [vertex(4),['Reflect in d','z is back where','it started: the four','reflections cancel','(Kawasaki)'],'Reflected in crease d, the point returns exactly to where it started. The four reflections compose to the identity, which is Kawasaki’s condition for folding this vertex flat.'],
    [pat(2,P2),['Change the ratio',`r = ${ratios[0]}: a bigger centre,`,'wider pleats, and the','same four angles'],`With ratio ${ratios[0]} the centre and the pleats grow, but every inner vertex has the same four angles, so the same reflections cancel.`],
    [pat(2,P4),[`r = ${ratios[1]}`,'the angles never depend','on r: every ratio','folds flat locally'],`With ratio ${ratios[1]} the angles are again the same: the ratio never enters the vertex condition.`],
  ];
  return {title:'A twist vertex',viewBox:'0 0 480 240',
    help:'The crease pattern of Fujimoto’s basic twist, then one inner vertex magnified. Reflecting a point in the four creases in turn returns it to its start, which is Kawasaki’s condition; the angles, and so the check, do not depend on the ratio r.',
    frames:steps.map(([g,lines,desc])=>frame(g+panel(300,32,lines),desc))};
}

/* ---------- 2 · collapsing the twist (paper view) ---------- */
function collapseScene({n,ratios,order,mv,maekawa:mk,widths}){
  const P=ratios.map(r=>pattern({n,r:frac(r)}));
  need(flat(P[0].theta,P[0].beta,ORDERS[order])&&creaseMV(P[0].theta,P[0].beta,ORDERS[order]).map(m=>m?'M':'V').join('')===mv&&maekawa(creaseMV(P[0].theta,P[0].beta,ORDERS[order]))===mk,'twist-collapse order');
  // Shift law (TwistFolding.lean `pleat_width`): the pleat is a strip of width r·sin(2π/n).
  const width=p=>{const u=p.d[0],v=cx.sub(p.B[1],p.B[0]);return Math.abs(u[0]*v[1]-u[1]*v[0]);};
  P.forEach((p,i)=>need(near(width(p),widths[ratios[i]],5e-5)&&near(width(p),p.r*Math.sin(2*Math.PI/n)),'twist-collapse width'));
  const S=screen([150,128],92);
  const W=p=>width(p).toFixed(3);
  const steps=[
    [P[0],0,['Mountains and valleys',`order ${order} at every vertex:`,'solid creases fold away,','dashed ones toward you'],`The crease pattern with its mountain folds solid and valley folds dashed, read from layer order ${order} at every inner vertex.`],
    [P[0],.3,['Collapsing','each pleat turns under','the centre about','its inner edge'],'Each pleat starts to turn under the centre hexagon about the inner edge it shares with it, and each wedge turns about its own crease.'],
    [P[0],.7,['Nearly flat','the wedges swing round','as the pleats tuck under'],'The pleats are nearly under the centre; the wedges swing round with them.'],
    [P[0],1,['Folded flat','the centre lies on top',`${mv.split('').join(' ')} at every vertex:`,`#M − #V = ${mk}`],`Folded flat. The centre hexagon lies on top and every inner vertex has the assignment ${mv.split('').join(' ')}, so the number of mountains minus valleys is ${mk}.`],
    [P[1],1,[`r = ${ratios[1]}`,'a bigger centre and',`pleats of width ${W(P[1])}`,'the same angles and','layer order'],`With ratio ${ratios[1]} the folded twist has a bigger centre and pleats of width ${W(P[1])}, r times sin 60°; the angles of the folded form are unchanged.`],
    [P[2],1,[`r = ${ratios[2]}`,`pleats of width ${W(P[2])}`,'only the scale of the','centre and pleats moves'],`With ratio ${ratios[2]} the pleats narrow to width ${W(P[2])}. The ratio scales the centre and the pleat widths and nothing else.`],
    [P[0],0,['Unfolded again','the same creases',`r = ${ratios[0]}`],'Unfolded, the sheet shows the same crease pattern.'],
  ];
  const svgOf=([p,t,lines])=>(t?drawSpace(p,t,S):drawPattern(p,S))+panel(300,32,lines);
  return {title:'Collapsing the twist',viewBox:'0 0 480 250',step:3000,
    help:'The basic hexagon twist folded flat. The flat crease pattern and the folded state are exact: each face lands on its folded map, and layers follow the proved order A at every inner vertex. Real paper bends while it collapses, so the in-between frames turn each face rigidly about its crease and are illustrative only. Where WebGL is available the sheet is shown as paper.',
    frames:steps.map(st=>frame(svgOf(st),st[3])),three:{states:steps.map(([p,t,lines])=>twistState(p,t,lines)),view:[-.12,-1,1.9]}};
}

/* ---------- 3 · layer orders at one vertex ---------- */
function layersScene({theta,cases,counts}){
  const named=Object.fromEntries(Object.entries(ORDERS));
  for(const c of cases){
    const o=named[c.order],fs=failures(theta,c.beta,o);
    need(fs.length===0===c.valid,'twist-layers validity');
    if(c.valid)need(creaseMV(theta,c.beta,o).map(m=>m?'M':'V').join('')===c.mv,'twist-layers assignment');
    else need(fs.some(f=>f.crease===c.crease&&f.sheet===c.sheet),'twist-layers piercing');
  }
  for(const [b,k] of counts)need(PERMS.filter(o=>flat(theta,b,o)).length===k&&validOrders(theta,b).length===k,'twist-layers count');
  const O=[66,126],R=50;
  const vertex=beta=>{const rays=[0,beta,beta+180-2*theta,360-2*theta],names=['pleat k','polygon','pleat k − 1','wedge'];let g='';
    for(let i=0;i<4;i++){const a0=rays[i]*Math.PI/180,a1=(i<3?rays[i+1]:360)*Math.PI/180,P0=[O[0]+R*Math.cos(a0),O[1]-R*Math.sin(a0)],P1=[O[0]+R*Math.cos(a1),O[1]-R*Math.sin(a1)];
      g+=`<path data-motion="sec${i}" d="M${O[0]},${O[1]} L${r2(P0[0])},${r2(P0[1])} A${R},${R} 0 ${a1-a0>Math.PI?1:0} 0 ${r2(P1[0])},${r2(P1[1])} Z" fill="${SECTOR[names[i]]}" fill-opacity=".3" stroke="${SECTOR[names[i]]}" stroke-width="1"/>`;
      const m=(a0+a1)/2;g+=text(O[0]+R*.62*Math.cos(m),O[1]-R*.62*Math.sin(m)+4,SHORT[names[i]],{size:12,anchor:'middle',weight:650});}
    rays.forEach((a,i)=>{const e=[Math.cos(a*Math.PI/180),-Math.sin(a*Math.PI/180)];g+=text(O[0]+(R+11)*e[0],O[1]+(R+11)*e[1]+4,'abcd'[i],{size:12,anchor:'middle'});});
    return g+text(O[0],O[1]+R+30,`β = ${beta}°, 2θ = ${2*theta}°`,{size:12,anchor:'middle'});};
  const X=x=>142+(x+90)*(150/270),Y=l=>206-(l-1)*38;
  const section=(beta,order,fail)=>{const s=sectors(theta,beta,order);let g=line([X(-90),218],[X(180),218],{stroke:'currentColor',width:1,opacity:.4})
      +text(X(45),234,'position along the fold line',{size:11,anchor:'middle',opacity:.7});
    for(const sh of s)g+=line([X(sh.lo),Y(sh.layer)],[X(sh.hi),Y(sh.layer)],{stroke:SECTOR[sh.name],width:6,motion:'bar-'+SHORT[sh.name]})
      +text(X(sh.lo)-4,Y(sh.layer)+4,SHORT[sh.name],{size:11,anchor:'end',weight:650});
    for(const [name,p,q,x] of creaseList(s)){const bad=fail&&fail.crease===name;
      g+=line([X(x),Y(p.layer)],[X(x),Y(q.layer)],{stroke:bad?C.acc:C.crease,width:bad?2.6:1.8,motion:'crease-'+name})
        +text(X(x)+('bd'.includes(name)?4:-4),(Y(p.layer)+Y(q.layer))/2+4,name,{size:11,anchor:'bd'.includes(name)?'start':'end',fill:bad?C.acc:'currentColor'});}
    if(fail){const sh=s.find(x=>x.name===fail.sheet);g+=text(X(fail.x),Y(sh.layer)+5,'✕',{size:16,anchor:'middle',fill:C.acc,weight:700});}
    return g;};
  const caseFrame=c=>{const o=named[c.order],fs=failures(theta,c.beta,o),f=c.valid?null:fs.find(x=>x.crease===c.crease&&x.sheet===c.sheet);
    const stack=[...sectors(theta,c.beta,o)].sort((a,b)=>a.layer-b.layer).map(x=>SHORT[x.name]).join(' · ');
    const lines=[`Order ${c.order}, β = ${c.beta}°`,'bottom → top:',stack,
      c.valid?`folds flat: ${c.mv.split('').join(' ')}`:`✕ crease ${c.crease} would`,c.valid?`#M − #V = ${String(maekawa(c.mv.split('').map(x=>x==='M'))).replace('-','−')}`:`pass through ${SHORT[c.sheet]}`];
    const desc=c.valid?`At β = ${c.beta} degrees, order ${c.order} (bottom to top ${stack}) folds flat with mountains and valleys ${c.mv.split('').join(' ')} on creases b, c, d, a.`
      :`At β = ${c.beta} degrees, order ${c.order} fails: crease ${c.crease} would have to pass through the ${c.sheet} layer.`;
    return [vertex(c.beta)+section(c.beta,o,f),lines,desc];};
  const B0=50,B1=286,bx=b=>B0+(b/180)*(B1-B0);
  const bands=()=>{const rows=[['A',2*theta,180,true,false],['B',0,180-2*theta,false,true],['C',180-2*theta,180,true,false],['D',0,2*theta,false,true]];let g='';
    rows.forEach(([nm,lo,hi],i)=>{const y=70+i*30;g+=text(B0-8,y+5,nm,{size:14,anchor:'end',weight:650})+line([bx(lo),y],[bx(hi),y],{stroke:C.ok,width:8,motion:'band'+nm});});
    for(const b of [0,2*theta,180-2*theta,180])g+=line([bx(b),56],[bx(b),186],{stroke:'currentColor',width:1,opacity:.3})+text(bx(b),202,`${b}°`,{size:12,anchor:'middle'});
    g+=text((B0+B1)/2,222,'pleat angle β',{size:12,anchor:'middle',opacity:.75});
    for(const [b,k] of counts)g+=text(bx(b),46,String(k),{size:13,anchor:'middle',weight:650});
    return g+text(B0-8,46,'valid:',{size:12,anchor:'end'});};
  const steps=[...cases.map(caseFrame),
    [bands(),['Every β folds','B or C always applies;','with reversals, 4 or 6','of the 24 orders fold'],`The ranges of the four orders over pleat angles from 0 to 180 degrees, for the hexagon (2θ = ${2*theta} degrees). B or C covers every β, so every pleat angle folds flat. Counting reversals, exactly 4 of the 24 stackings are valid, or 6 at the two boundary angles.`]];
  return {title:'Which layer orders fold flat',viewBox:'0 0 480 245',
    help:'Folding a vertex flat lays its four sectors alternately face up and face down along one line. Each bar is a sector at its folded position and layer; each vertical stroke is a crease joining two layers. A stacking fails when a crease would pass through a layer lying across its position. Validity for all 24 stackings is recomputed by enumeration.',
    frames:steps.map(([g,lines,desc])=>frame(g+panel(300,32,lines),desc))};
}

/* ---------- 4 · the shifted (ずれ) twist ---------- */
function zureScene({n,ratio,phis,betas,widths}){
  const r=frac(ratio),P=phis.map((phi,i)=>pattern({n,r,phi,beta:betas[i]}));
  // Pleats square to the outer edges: β = 90° + φ, width r·|ω − 1|·cos φ (`perpendicular_pleat`).
  P.forEach((p,i)=>{const edge=cx.sub(p.A[1],p.A[0]),u=p.d[0],dot_=u[0]*edge[0]+u[1]*edge[1];
    const w=Math.abs(u[0]*cx.sub(p.B[1],p.B[0])[1]-u[1]*cx.sub(p.B[1],p.B[0])[0]);
    need(near(dot_,0)&&near(betas[i],90+phis[i])&&near(w,widths[i],5e-5)&&near(w,r*cx.abs(cx.sub(p.omega,[1,0]))*Math.cos(phis[i]*Math.PI/180)),'twist-zure perpendicular pleats');});
  const Z=P.at(-1);need(near(Z.d[0][0]*Z.B[0][1]-Z.d[0][1]*Z.B[0][0],0)&&Z.d[0][0]*Z.B[0][0]+Z.d[0][1]*Z.B[0][1]>0,'twist-zure radial');
  const basic=pattern({n,r});
  const S=screen([150,128],92);
  const steps=[
    [P[0],0,['Square pleats','φ = 0°: the inner edges','pushed straight out',`β = ${betas[0]}°, width ${widths[0]}`],'Pleats square to the outer edges, with the centre hexagon not turned: each pleat is an inner edge pushed straight out.'],
    [P[1],0,[`Turn the centre: φ = ${phis[1]}°`,'pleats stay square','to the outer edges',`β = ${betas[1]}°, width ${widths[1].toFixed(3)}`],`The centre hexagon turned by ${phis[1]} degrees; the pleats stay square to the outer edges, so the sector angle grows to ${betas[1]} degrees and the pleats narrow.`],
    [P[2],0,[`φ = ${phis[2]}°`,`β = 90° + φ = ${betas[2]}°`,`width r·cos φ = ${widths[2].toFixed(3)}`],`At ${phis[2]} degrees the sector angle is ${betas[2]} degrees and the pleat width is r cos φ.`],
    [P[3],0,['Fujimoto’s ずれ (p. 14)',`φ = ${phis[3]}°: the pleats leave`,'the centre radially:',`the basic vertex, β = ${betas[3]}°`],`At ${phis[3]} degrees the centre’s corners face the midpoints of the outer edges, and each pleat leaves its inner corner radially: this is the basic vertex, with β = ${betas[3]} degrees.`],
    [P[3],.5,['Collapsing the ずれ','the same moves as','the basic twist'],'Collapsing the shifted twist: each pleat turns under the centre exactly as in the basic twist.'],
    [P[3],1,['Folded flat','same angles, layers','and pleat width as the','basic twist; the pleats','end at edge midpoints'],'Folded flat, the shifted twist has the same vertex angles, layer order and pleat width as the basic twist; its pleats are shorter because they end at the midpoints of the outer edges.'],
    [basic,1,['The basic twist',`same r = ${ratio}, φ = 0`,'the vertex is identical:','ずれ turns the outer','polygon, not the vertex'],'The basic twist with the same ratio, folded: the vertex is identical. The shift turns the outer polygon, not the vertex.'],
  ];
  const svgOf=([p,t,lines])=>(t?drawSpace(p,t,S):drawPattern(p,S))+panel(300,32,lines);
  return {title:'The shifted twist',viewBox:'0 0 480 250',step:3000,
    help:'Pleats square to the outer edges, with the centre hexagon turned by φ. The sector angle is 90° + φ and the pleat width r·cos φ (the hexagon has |ω − 1| = 1). At φ = 30° the pleats are radial, so Fujimoto’s shifted twist has the basic vertex. The collapse frames are illustrative; the flat and folded states are exact.',
    frames:steps.map(st=>frame(svgOf(st),st[3])),three:{states:steps.map(([p,t,lines])=>twistState(p,t,lines)),view:[-.12,-1,1.9]}};
}

/* ---------- 5 · gluing round the centre ---------- */
function gluingScene({triangle,square,band}){
  const tri=pattern({n:triangle.n,r:.32,beta:triangle.beta}),sq=pattern({n:square.n,r:.36,beta:square.beta});
  need(gluable(triangle.n,tri.theta,triangle.beta)===triangle.gluable&&gluableRule(triangle.n,tri.theta,triangle.beta)===triangle.gluable,'twist-gluing triangle');
  need(gluable(square.n,sq.theta,square.beta)===square.gluable&&gluableRule(square.n,sq.theta,square.beta)===square.gluable,'twist-gluing square');
  // In the alternating range every valid order has opposite types on its two inner edges (`edges_alternate`).
  need(PERMS.filter(o=>flat(tri.theta,triangle.beta,o)).every(o=>edgeB(o)!==edgeC(o))&&band[0]===180-2*tri.theta&&band[1]===2*tri.theta,'twist-gluing band');
  for(let m=4;m<=8;m++)for(let b=5;b<180;b+=5)need(gluable(m,180/m,b),'twist-gluing n ≥ 4');
  const S=screen([150,138],108),Sq=screen([150,128],88);
  // Edge k is B_kB_{k+1}: crease b at B_k and crease c at B_{k+1}; walk round fixing each vertex in turn.
  const E=triangle.edges,typeStyle=t=>t==='M'?{stroke:C.crease,width:3.4}:{stroke:C.acc,width:3.4,dash:'7 5'};
  const edges=(P,S_,types,bad=-1)=>P.B.map((b,k)=>types[k]?line(S_(b),S_(P.B[(k+1)%P.n]),{...typeStyle(types[k]),motion:'e'+k}):'').join('')
    +P.B.map((b,k)=>text(...S_(cx.scale(1.55,b)).map((v,j)=>v+(j?5:0)),`B${'₀₁₂₃'[k]}`,{size:13,anchor:'middle'})).join('')
    +(bad>=0?`<circle cx="${r2(S_(P.B[bad])[0])}" cy="${r2(S_(P.B[bad])[1])}" r="11" fill="none" stroke="${C.acc}" stroke-width="2.4"/>`:'');
  const pat=(P,S_)=>drawPattern(P,S_,{mv:false})+shape(P.B.map(S_),{fill:'#fff8dc',stroke:C.crease,width:1});
  const B0=56,B1=286,bx=b=>B0+(b/180)*(B1-B0);
  const chart=()=>{let g='';for(let m=3;m<=8;m++){const y=48+(m-3)*26;g+=text(B0-6,y+5,`n = ${m}`,{size:12,anchor:'end'})+line([bx(0),y],[bx(180),y],{stroke:C.ok,width:8});
      if(m===3)g+=line([bx(band[0]),y],[bx(band[1]),y],{stroke:C.acc,width:8});}
    for(const b of [0,band[0],90,band[1],180])g+=text(bx(b),214,`${b}°`,{size:12,anchor:'middle'});
    return g+text((B0+B1)/2,232,'pleat angle β; red: cannot glue',{size:12,anchor:'middle',opacity:.8});};
  const steps=[
    [pat(tri,S)+edges(tri,S,[]),['A triangle twist','pleats square to the',`inner edges: β = ${triangle.beta}°`,`inside (${band[0]}°, ${band[1]}°)`],`A triangle twist whose pleats are square to the inner edges, so the sector angle is ${triangle.beta} degrees, inside the range from ${band[0]} to ${band[1]}.`],
    [pat(tri,S)+edges(tri,S,[E[0]]),['Start at B₀','its edge B₀B₁ is a','mountain (solid)','one of two choices'],'Choose the inner edge from B₀ to B₁ to be a mountain.'],
    [pat(tri,S)+edges(tri,S,[E[0],E[1]]),['At B₁ the two inner','edges must differ:','B₁B₂ is a valley','(dashed)'],'In this range only orders C and D fold, and both give the two inner edges at a vertex opposite types. So at B₁ the edge to B₂ must be a valley.'],
    [pat(tri,S)+edges(tri,S,E),['At B₂ they differ','again: B₂B₀ is','a mountain'],'At B₂ the types differ again, so the edge from B₂ back to B₀ is a mountain.'],
    [pat(tri,S)+edges(tri,S,E,0),['Back at B₀: both','edges are mountains ✕','types must alternate','round an odd cycle'],'Back at B₀ both of its inner edges are mountains, but they must differ. Types that alternate cannot close up round three edges, so this triangle twist cannot fold flat.'],
    [pat(sq,Sq)+edges(sq,Sq,['M','M','M','M']),['A square twist',`β = ${square.beta}° again; now`,`2θ = 180° − 2θ = ${2*sq.theta}°:`,'orders A and B apply,','one edge type: it glues'],`A square twist with the same sector angle. Now orders A and B apply, which give both inner edges at a vertex the same type, and making every inner edge a mountain glues.`],
    [chart(),['Only the triangle fails','n odd and','180° − 2θ < β < 2θ;','for n ≥ 4 that','range is empty'],'For each polygon from 3 to 8 sides, the pleat angles that glue round the centre. Only the triangle has a failing range, between 60 and 120 degrees; for four or more sides the range is empty.'],
  ];
  return {title:'Gluing round the centre',viewBox:'0 0 480 245',
    help:'Neighbouring inner vertices share an inner edge, so its mountain or valley type must agree from both ends. In the alternating range each vertex needs two different types, which cannot close up round an odd cycle. The chart is recomputed by searching every choice of layer order at every vertex.',
    frames:steps.map(([g,lines,desc])=>frame(g+panel(300,32,lines),desc))};
}

/* ---------- 6 · edge matching in a tessellation ---------- */
function tessellationScene({frames:specs}){
  const R=60,cells=[[0,0],[1,0],[0,1]];
  need(neighbor(cells[0],0).join()===cells[1].join()&&neighbor(cells[0],1).join()===cells[2].join()&&neighbor(cells[1],2).join()===cells[2].join(),'twist-tessellation carrier');
  const centre=([q,s])=>[1.5*q*R,Math.sqrt(3)*(s+q/2)*R],vert=(c,j)=>cx.add(centre(c),cx.scale(R,cx.exp(j*Math.PI/3)));
  // Shared edges: (cell, side) and its neighbour across that side, which reads the edge the other way.
  const shared=[[0,0,1],[0,1,2],[1,2,2]];
  const O=[78,192],S=([x,y])=>[O[0]+x,O[1]-y],COL=['#c99700','#2f9e72','#4f5fb0'],NAME=['r','s','t'];
  const frameOf=(sp,i)=>{
    const ratios=sp.ratios.map(v=>v==null?null:frac(v));let g='';
    // Each cell is a basic twist of its own ratio; its pleat crease B_{k+1}D_k ends at the edge mark D_k.
    cells.forEach((c,ci)=>{if(ratios[ci]==null)return;const T=pattern({n:6,r:ratios[ci]}),at=p=>S(cx.add(centre(c),cx.scale(R,p)));
      g+=shape([0,1,2,3,4,5].map(j=>S(vert(c,j))),{fill:C.paper,stroke:C.edge})
        +creases(T).map(k=>line(at(k.a),at(k.b),{stroke:C.crease,width:1,opacity:.45})).join('')+shape(T.B.map(at),{fill:'none',stroke:C.crease,width:1,opacity:.45})
      +text(...S(centre(c)).map((v,j)=>v+(j?5:0)),`${NAME[ci]} = ${sp.ratios[ci]}`,{size:12,anchor:'middle',weight:700,fill:COL[ci]});});
    const lines=[];
    shared.forEach(([ci,k,cj],e)=>{if(ratios[ci]==null||ratios[cj]==null)return;
      const a=vert(cells[ci],k),b=vert(cells[ci],k+1),p=edgeMark(a,b,ratios[ci]),q=edgeMark(b,a,ratios[cj]);
      const match=near(p[0],q[0])&&near(p[1],q[1]);
      need(match===sp.match[e]&&match===near(ratios[ci]+ratios[cj],1),'twist-tessellation match');
      const inward=(c,pt)=>{const m=centre(cells[c]),u=cx.sub(m,pt);return cx.add(pt,cx.scale(5/cx.abs(u),u));};
      g+=line(S(a),S(b),{stroke:match?C.ok:C.acc,width:3,motion:'edge'+e})
        +dot(S(inward(ci,p)),{r:4.5,fill:COL[ci],motion:`m${e}a`})+dot(S(inward(cj,q)),{r:4.5,fill:COL[cj],motion:`m${e}b`});
      lines.push(`${NAME[ci]} + ${NAME[cj]} = ${fsum(sp.ratios[ci],sp.ratios[cj])} ${match?'✓':'✕'}`);});
    return [g,lines];};
  const texts=[
    [['Two twists side by side','each marks the shared','edge at its own ratio,','read the other way'],'Two twists meet along an edge. Each marks the edge where its pleat leaves, at its own ratio, but they traverse the edge in opposite directions, so with equal ratios of one third the marks miss.'],
    [['Complementary ratios','the marks meet exactly','when r + s = 1'],'With ratios one third and two thirds the marks meet: they agree exactly when the ratios add to 1.'],
    [['A third twist','t must be 1 − r and','1 − s: with t = 2/3','s + t misses'],'A third twist touching both. Matching the first needs t = 1 − r = 2/3, but matching the second needs t = 1 − s = 1/3: with t = 2/3 one edge fails.'],
    [['Or t = 1/3','now r + t misses: three','mutual neighbours','cannot all pair up'],'With t = 1/3 the other edge fails. Three mutually adjacent cells give three complement equations.'],
    [['All ratios ½','the only solution;','every cell lies in','such a triple'],'With every ratio one half all three edges match. It is the only solution, and since every cell of the hexagonal carrier lies in such a triple, direct matching forces ratio one half everywhere. This is necessary for a tessellation, not a proof that it folds.'],
  ];
  const steps=specs.map((sp,i)=>{const [g,checks]=frameOf(sp,i);return [g,[...texts[i][0],...checks.map(c=>c)],texts[i][1]];});
  return {title:'Tessellating twists',viewBox:'0 0 480 250',
    help:'Each hexagon is a basic twist with its own ratio. A twist’s pleat leaves each outer edge at that ratio along the edge, read in the cell’s own direction; a neighbour reads the same edge backwards. The marks are recomputed from the geometry and compared with the rule r + s = 1.',
    frames:steps.map(([g,lines,desc])=>frame(g+panel(290,24,lines.slice(0,7)),desc))};
}

export function twistScenes(s){
  return {
    'twist-vertex':vertexScene(s['twist-vertex']),
    'twist-collapse':collapseScene(s['twist-collapse']),
    'twist-layers':layersScene(s['twist-layers']),
    'twist-zure':zureScene(s['twist-zure']),
    'twist-gluing':gluingScene(s['twist-gluing']),
    'twist-tessellation':tessellationScene(s['twist-tessellation']),
  };
}
