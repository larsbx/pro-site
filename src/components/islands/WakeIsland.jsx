import {useEffect,useMemo,useRef,useState} from "preact/hooks";
import dataset from "../../generated/wake-data.json";
import traced from "../../generated/wake-rays.json";
import wakePoster from "../../generated/wake-background.png?inline";
import {wakeBackground,drawWake} from "../../lib/wake.mjs";
import "../../styles/islands.css";
import {Help, HelpField, describe} from "../Help.jsx";
const rows=dataset.rows;
const choices=q=>rows.filter(r=>r.q===q);
const initial=rows.find(r=>r.p===3&&r.q===7);

function Cycle({row}){
  const sequence=[];
  let x=row.lo;
  for(let k=0;k<row.q;k++){sequence.push(x);x=(2*x)%row.den;}
  const pos=v=>{const i=sequence.indexOf(v),a=2*Math.PI*i/sequence.length-Math.PI/2;return [115+83*Math.cos(a),115+83*Math.sin(a)];};
  // A cyclic graph of exact residues; screen placement has no geometric claim.
  return <svg viewBox="0 0 230 230" class="wake-cycle" role="img" {...describe("wake-cycle")} aria-label={`Doubling cycle modulo ${row.den}: ${sequence.join(", ")}`}>
    <circle cx="115" cy="115" r="83" fill="none" stroke="#c4d6c8"/>
    {sequence.map((v,i)=>{const a=pos(v),b=pos(sequence[(i+1)%sequence.length]);const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l;const end=[b[0]-12*ux,b[1]-12*uy];return <g key={v}><line x1={a[0]+12*ux} y1={a[1]+12*uy} x2={end[0]} y2={end[1]} stroke="#879f91"/><path d={`M${end[0]} ${end[1]}l${-5*ux+3*uy} ${-5*uy-3*ux}l${-6*uy} ${6*ux}z`} fill="#879f91"/></g>})}
    <text x="115" y="113" textAnchor="middle" fontSize="18" fontWeight="650" fill="#214d3e">mod {row.den}</text><text x="115" y="132" textAnchor="middle" fontSize="11" fill="#557268">x ↦ 2x</text>
    {sequence.map(v=>{const [x,y]=pos(v);const highlight=v===row.lo||v===row.hi;return <g key={v}><circle cx={x} cy={y} r="12" fill={highlight?"#f5d6a6":"#e1ede1"} stroke={highlight?"#b88237":"#9fbda8"}/><text x={x} y={y+3.7} fontSize={v>999?9:10} textAnchor="middle" fill="#263d33">{v}</text></g>})}
  </svg>;
}
export default function WakeIsland(){
  const [row,setRow]=useState(initial),[showRaster,setShowRaster]=useState(true);
  const canvas=useRef(null),bg=useRef(null);
  const available=useMemo(()=>choices(row.q),[row.q]);
  useEffect(()=>{
    if(!showRaster||!canvas.current)return;
    try{if(!bg.current)bg.current=wakeBackground(canvas.current);drawWake(canvas.current,row,bg.current,traced[row.p+"/"+row.q]);}catch{ /* static diagnostic raster is retained */ }
  },[row,showRaster]);
  const setQ=q=>{const a=choices(q);setRow(a.find(v=>v.p===row.p)||a[Math.floor((a.length-1)/2)]);};
  return <div class="live-island wake-island" aria-label="Math-vizops Mandelbrot wake">
    <div class="wake-plots" data-ped-visual-group>
      {showRaster&&<div class="ped-visual"><canvas {...describe("wake-raster")} ref={canvas} width="700" height="470" class="wake-raster" style={{backgroundImage:"url("+wakePoster+")"}} role="img" aria-label={`Numerical Mandelbrot raster with the Newton-traced rays at ${row.lo}/${row.den} and ${row.hi}/${row.den} meeting at the ${row.p}/${row.q} root`}/><Help topic="wake-raster"/></div>}
      <div class="cycle-panel ped-visual"><Cycle row={row}/><div class="wake-exact" {...describe("wake-cycle")}><strong>{row.p}/{row.q}</strong><span>θ− {row.lo}/{row.den}</span><span>θ+ {row.hi}/{row.den}</span><code>{row.word.toString(2).padStart(row.q,"0")}</code></div><Help topic="wake-cycle"/></div>
    </div>
    <div class="island-controls">
      <HelpField topic="wake-q"><label>Denominator <output>{row.q}</output><input {...describe("wake-q")} type="range" min="2" max="12" step="1" value={row.q} onInput={e=>setQ(Number(e.currentTarget.value))}/></label></HelpField>
      <HelpField topic="wake-p"><label>Numerator<select {...describe("wake-p")} value={row.p} onChange={e=>setRow(available.find(v=>v.p===Number(e.currentTarget.value)))}>{available.map(v=><option key={v.p} value={v.p}>{v.p}</option>)}</select></label></HelpField>
      <HelpField topic="wake-backdrop" klass="ped-check"><label class="check-control"><input {...describe("wake-backdrop")} type="checkbox" checked={showRaster} onChange={e=>setShowRaster(e.currentTarget.checked)}/> Numerical backdrop</label></HelpField>
      <a href="https://github.com/larsbx/math-vizops/blob/ab2bf4a830b98bdc700a04c7b8ef6bbe4d070ef6/vizops/wake/build.py" target="_blank" rel="noopener noreferrer">Source</a>
    </div>
    <p class="island-scope">Exact wake fractions. Imported landing relation; numerical root and Newton-traced rays.</p>
  </div>;
}
