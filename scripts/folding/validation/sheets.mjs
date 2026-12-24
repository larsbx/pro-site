// The printable fold-test booklet as one HTML file. Every page is a box of
// fixed millimetres that fits A4 and US Letter, so patterns print true to
// size; render.mjs turns it into the two PDFs.
import {diagram,viewBox,INK} from '../draw.mjs';
import {model,results} from './checks.mjs';
import {inventory,CLASSES} from './inventory.mjs';
import {SHEETS,SIDE,ROUNDS,BASIS} from './protocol.mjs';

const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),f=v=>+v.toFixed(3);
const DASH={V:'2.4 1.4',M:'4 1 .8 1',F:''},WIDTH={V:.35,M:.35,F:.15},BOX='<i class="box"></i>';
const line=(l,to)=>{const [a,b]=[to(l.a),to(l.b)];return `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${INK[l.k]||'#777'}" stroke-width="${WIDTH[l.k]}"${DASH[l.k]?` stroke-dasharray="${DASH[l.k]}"`:''}/>`;};
/** A crease pattern at true size: the outline is a square of SIDE millimetres. */
export function pattern({outline,lines,labels}){
  const xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1]),k=SIDE/(Math.max(...xs)-Math.min(...xs)),to=([x,y])=>[1+(x-Math.min(...xs))*k,1+(Math.max(...ys)-y)*k],S=SIDE+2;
  return `<svg class="pattern" viewBox="0 0 ${S} ${S}" width="${S}mm" height="${S}mm"><rect x="1" y="1" width="${SIDE}" height="${SIDE}" fill="none" stroke="#000" stroke-width=".3"/>${lines.map(l=>line(l,to)).join('')}${labels.map(l=>{const [x,y]=to(l.p);return `<circle cx="${f(x)}" cy="${f(y)}" r=".7"/><text x="${f(x+(x>S*.9?-1.6:1.6))}" y="${f(y-1.6)}" font-size="4"${x>S*.9?' text-anchor="end"':''}>${esc(l.t)}</text>`;}).join('')}</svg>`;
}
const RULER=`<svg class="ruler" viewBox="0 0 104 9" width="104mm" height="9mm"><path d="M2 1v4M102 1v4M2 3H102${[...Array(9)].map((_,i)=>`M${12+10*i} 2v2`).join('')}" stroke="#000" stroke-width=".25" fill="none"/><text x="52" y="8.4" font-size="3.4" text-anchor="middle">100 mm. Measure this before you cut.</text></svg>`;
const LINES=[['V','valley: towards you'],['M','mountain: away from you'],['F','crease already made, or a guide']];
const legend=`<ul class="legend">${LINES.map(([k,t])=>`<li><svg viewBox="0 0 14 3" width="14mm" height="3mm">${line({a:[0,1.5],b:[14,1.5],k},p=>p)}</svg> ${t}</li>`).join('')}</ul>`;
const page=(title,body,cls='')=>`<section class="page ${cls}"><h2>${title}</h2>${body}</section>`;
const chunk=(xs,n)=>xs.length?[xs.slice(0,n),...chunk(xs.slice(n),n)]:[];
const table=(head,rows)=>`<table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

const rounds=s=>['A',...s.templates.map(t=>t.round)],roundsAt=(s,i)=>['A',...s.templates.filter(({steps:[a,b]})=>i>=a&&i<=(b??Infinity)).map(t=>t.round)];
function record(s,m){
  const R=rounds(s);
  return page(`${esc(m.title)}: record`,`<p>Booklet page ${m.pages.join('–')}. Rounds: ${R.join(', ')}. Fill this in while you fold. Do not turn to the predictions at the end until everything here is measured.</p>`+
    table(['','Name or initials','Date (YYYY-MM-DD)','Paper: kind, weight, side in mm','Attempts'],R.map(r=>[`Round ${r}`,'','','','']))+
    `<h3>Measure</h3>`+table(['','What',...R.map(r=>'Round '+r)],s.measures.map(x=>[`<code>${x.id}</code>`,esc(x.what[0].toUpperCase()+x.what.slice(1))+` (${x.unit})`,...R.map(()=>'')]))+
    `<h3>Answer after folding</h3>${s.ask.map(q=>`<p class="ask">${esc(q)}</p><div class="rule"></div><div class="rule"></div>`).join('')}<h3>Creases you had to add, move or leave out</h3><div class="rule"></div><div class="rule"></div>`,'record');
}
function steps(s,m){
  const pages=chunk(m.steps.map((x,i)=>({...x,i:i+1})),9);
  return pages.map((xs,p)=>page(`${esc(m.title)}: ${xs.length>1?`steps ${xs[0].i}–${xs.at(-1).i}`:`step ${xs[0].i}`}`,(p?'':legend)+xs.map(x=>`<div class="step"><svg viewBox="${viewBox}">${diagram(x)}</svg><div><p><b>${x.i}.</b> ${esc(x.text)}</p>${x.after.drawn?'<p class="drawn">drawn: a guide to the shape only</p>':''}</div><div class="ticks">${roundsAt(s,x.i).map(r=>`<p><b>${r}</b> ${BOX} as shown ${BOX} differs ${BOX} stuck</p>`).join('')}</div></div>`).join(''))).join('');
}
const templates=(s,m)=>s.templates.map(t=>page(`${esc(m.title)}: pattern for round ${t.round}`,`<p class="caption">${esc(t.caption)}</p>${pattern(t)}<div class="foot">${legend}${RULER}</div>`,'template')).join('');

const COVER=page('Fold tests for the Fujimoto workbook',`
<p>These sheets are for someone who can follow a folding diagram. They test what a computer cannot: whether <b>real paper</b> reaches the shapes that the workbook shows, from its instructions alone.</p>
<h3>What you need</h3><p>Plain copy paper (about 80 g/m²), a ruler, scissors, a protractor. Cut squares of ${SIDE} mm.</p>
<h3>Print</h3><p>Print at <b>100 %</b>, single-sided; switch off “fit to page”. Every pattern page has a 100 mm bar. If the bar is not between 99.5 and 100.5 mm, print again.</p>${RULER}
<h3>Fold in rounds, in this order</h3>${table(['Round','Paper','It tests'],[['A',esc(ROUNDS.A),'the instructions'],['B',esc(ROUNDS.B),'the crease pattern'],['C',esc(ROUNDS.C),'whether the idea works with other creases']])}
<ol><li>Use a new sheet for every attempt.</li><li>After each step tick one box: <b>as shown</b>; <b>differs</b> (you got further, but it looks different); <b>stuck</b> (you could not do it). Leave the rest empty after “stuck”. A round has boxes only at the steps it covers.</li><li>Tick what the paper did, not what you think was meant. A failure is a result.</li><li>If you added a crease the text does not mention, that step “differs”. Draw the crease on the sheet.</li><li>Measure to the nearest half millimetre and the nearest degree.</li><li>Take a photograph of the result and of the sheet unfolded again.</li><li>Only then read the predictions on the last pages.</li></ol>
<h3>Pass it on</h3><p>Results are collected in the project’s public repository, github.com/larsbx/pro-site, in <code>docs/folding-validation/observations.json</code>; the README beside it describes the form. Two people who fold independently are worth more than one person who folds twice.</p>
<h3>Contents</h3><p>${SHEETS.map(s=>esc(model(s.model).title)).join(' · ')} · predictions</p>
<p class="small">After Shuzo Fujimoto, 創造性を開発する ねじり折り (2), 1983, pages 46–52. Designs remain their authors’. The diagrams are redrawn and the instructions are written anew.</p>`,'cover');

const shown=x=>x.predict==null?'no prediction':`${x.predict.toFixed(1)} ${x.unit}`;
function answers(){
  const byId=new Map(results().map(r=>[r.id,r])),rows=inventory();
  const tableOf=page('Predictions: open after measuring',`<p>For a square of exactly ${SIDE} mm and paper without thickness. “Exact” and “numerical” are results of computation. “Chosen by the workbook” is not a prediction about the design: the booklet gives no size, so a different value is no error. As a rule of thumb, fold again when a length is off by 2 mm or more.</p>`+
    table(['Model','What','Prediction','Basis'],SHEETS.flatMap(s=>s.measures.map((x,i)=>[i?'':esc(model(s.model).title),esc(x.what),shown(x),BASIS[x.basis]||'none computed']))),'answers');
  const said=s=>{const drawn=rows.filter(r=>r.model===s.model),ids=[...new Set([...drawn.flatMap(r=>r.checks),...(byId.has(s.model)?[s.model]:[])])];
    return `<h3>${esc(model(s.model).title)}</h3>${ids.length?`<ul>${ids.map(id=>`<li>${esc(byId.get(id).claim)} <i>(${byId.get(id).method})</i></li>`).join('')}</ul>`:'<p>No check beyond the kernel’s own.</p>'}${drawn.length?`<p>Drawn steps: ${drawn.map(r=>`${r.step} (${CLASSES[r.class][0].toLowerCase()})`).join(', ')}.</p>`:'<p>Every step is computed. The animation folds one flap after another; how the pleats close together is not computed.</p>'}`;};
  return tableOf+chunk(SHEETS,5).map((g,i)=>page('What computation says'+(i?', continued':''),g.map(said).join(''),'answers')).join('');
}
const CSS=`@page{margin:0}*{box-sizing:border-box}body{margin:0;font:10pt/1.35 "DejaVu Sans","Noto Sans CJK JP",sans-serif;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:190mm;height:259mm;margin:10mm auto;overflow:hidden;break-after:page;position:relative}@media print{.page{margin:0 auto;position:relative;top:10mm;height:259mm}}
h1,h2{font-size:15pt;margin:0 0 3mm}h3{font-size:11pt;margin:4mm 0 1.5mm}p{margin:0 0 2mm}ol,ul{margin:0 0 2mm;padding-left:6mm}li{margin-bottom:1mm}
table{border-collapse:collapse;width:100%;margin-bottom:2mm}td,th{border:.2mm solid #777;padding:1.2mm 1.6mm;text-align:left;vertical-align:top;font-size:9pt}.record td{height:9mm}.record tbody td:first-child{white-space:nowrap}
.rule{border-bottom:.2mm solid #999;height:7.5mm}.ask{margin:3mm 0 0}.legend{list-style:none;display:flex;gap:6mm;padding:0;font-size:8pt;margin:0 0 1mm}.legend li{margin:0;display:flex;align-items:center;gap:1.5mm}
.step{display:grid;grid-template-columns:56mm 1fr 58mm;gap:3mm;height:26.8mm;border-top:.2mm solid #bbb;padding-top:.6mm;font-size:8.6pt;align-items:start}.step svg{width:56mm;height:25.8mm}.step p{margin:0 0 .8mm}.drawn{color:#8a3a00;font-style:italic}
.ticks{font-size:7.6pt;padding-top:1mm}.ticks p{margin-bottom:1.6mm;white-space:nowrap}.box{display:inline-block;width:3mm;height:3mm;border:.25mm solid #000;vertical-align:-.4mm;margin-left:1mm}
.pattern{display:block;margin:0 auto}.caption{min-height:14mm;font-size:9pt}.foot{margin-top:4mm;font-size:8pt}.ruler{display:block}.small{font-size:8pt;color:#444}.answers{font-size:9pt}.answers td{padding:.8mm 1.6mm}code{font-family:"DejaVu Sans Mono",monospace;font-size:.92em}`;
export const booklet=()=>`<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>Fold tests for the Fujimoto workbook</title><style>${CSS}</style></head><body>\n${COVER}\n${SHEETS.map(s=>{const m=model(s.model);return record(s,m)+steps(s,m)+templates(s,m);}).join('\n')}\n${answers()}\n</body></html>\n`;
