import {useEffect,useMemo,useRef,useState} from "preact/hooks";
import {bmlStart,bmlPaths,settings,CLASSIC,TRAIN} from "../../lib/bml.mjs";
import {createBmlStepper,createBmlCanvas} from "../../lib/bml-player.mjs";
import "../../styles/islands.css";
import {Help, HelpField, HelpAction, describe} from "../Help.jsx";
const report=s=>({t:s.sim.t,moved:s.sim.moved,cars:s.sim.pos.length});
// Gridlock City: the same transition model on real OpenStreetMap streets (register 41.14),
// a digest-pinned local lab (data/demo-provenance.json). Loaded only when the city view is chosen.
const CITY=(import.meta.env?.BASE_URL??"/")+"demos/guided/gridlock-city.html";

// The one-file review can supply a locally created Blob URL; Astro uses the route.
export default function BmlIsland({citySrc=CITY}={}){
  const initial=useMemo(()=>bmlStart(settings),[]);
  const [cfg,setCfg]=useState(()=>({...settings})),[posterState,setPosterState]=useState(initial);
  const [view,setView]=useState("torus");
  const [stats,setStats]=useState(()=>report(initial)),[running,setRunning]=useState(false),[rate,setRate]=useState(10),[ready,setReady]=useState(false);
  const board=useRef(null),canvas=useRef(null),player=useRef(null),readyRef=useRef(false);
  const paths=useMemo(()=>bmlPaths(posterState.net,posterState.sim),[posterState]);
  useEffect(()=>{
    const renderer=createBmlCanvas(board.current,canvas.current);
    const markReady=value=>{if(value!==readyRef.current){readyRef.current=value;setReady(value);}};
    const p=createBmlStepper(initial,settings.rule,{
      request:fn=>requestAnimationFrame(fn),cancel:id=>cancelAnimationFrame(id),
      reducedMotion:window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??false,
      draw:(motion,t)=>{if(renderer)markReady(renderer.draw(motion,t));},
      onCommit:s=>{setStats(report(s));if(!readyRef.current)setPosterState(s);},
      onRunning:setRunning
    });
    player.current=p;
    const resize=()=>{renderer?.measure();p.redraw();};
    const ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;ro?.observe(board.current);
    const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{if(entries.some(e=>!e.isIntersecting)&&p.playing)p.pause();}):null;
    observer?.observe(board.current);
    const pause=()=>{if(document.hidden&&p.playing)p.pause();};
    window.addEventListener("resize",resize);document.addEventListener("visibilitychange",pause);
    resize();
    return ()=>{p.dispose();ro?.disconnect();observer?.disconnect();window.removeEventListener("resize",resize);document.removeEventListener("visibilitychange",pause);player.current=null;};
  },[]);
  const reset=next=>{setCfg(next);const s=bmlStart(next);if(player.current){player.current.reset(s,next.rule);if(!readyRef.current)setPosterState(s);}else{setPosterState(s);setStats(report(s));}};
  const change=(key,value)=>reset({...cfg,[key]:value});
  const phase=stats.t%2===0?"East":"North";
  const show=next=>{if(next==="city"&&player.current?.playing)player.current.pause();setView(next);};
  return <div class="live-island bml-island" aria-label="BML traffic: torus and real streets">
    <div class="island-controls bml-views" role="group" aria-label="View" {...describe("bml-views")}>
      <button type="button" {...describe("bml-views")} aria-pressed={view==="torus"} onClick={()=>show("torus")}>Torus</button>
      <button type="button" {...describe("bml-views")} aria-pressed={view==="city"} onClick={()=>show("city")}>Real streets: Gridlock City</button><Help topic="bml-views"/>
    </div>
    {view==="city" ? <iframe class="bml-city" src={citySrc} title="Gridlock City: BML traffic on real OpenStreetMap streets" loading="lazy" {...describe("poster-gridlock-city")}/> : null}
    {view==="city" ? <p class="island-scope">Six real street windows, 7.5 m cells, traffic laws and re-routing; a finite simulation, not a road prediction. <a href={citySrc} target="_blank" rel="noopener">Open full page</a>. Map data © OpenStreetMap contributors. <Help topic="poster-gridlock-city"/></p> : null}
    <div class="bml-torus" hidden={view!=="torus"}>
    <div class="ped-visual"><div ref={board} {...describe("bml-board")} class="bml-board" style={{aspectRatio:cfg.W+" / "+cfg.H}} role="img" aria-label={`BML grid ${cfg.W} by ${cfg.H}, ${stats.cars} cars. Next phase ${phase}.`}>
      <svg class="bml-poster" hidden={ready} aria-hidden="true" viewBox={`0 0 ${posterState.net.W} ${posterState.net.H}`} preserveAspectRatio="xMidYMid meet">
        <rect width={posterState.net.W} height={posterState.net.H} fill="#eff4ed"/>
        <path d={paths[1]} fill="#c66e32"/><path d={paths[2]} fill="#267c91"/>
      </svg>
      <canvas ref={canvas} hidden={!ready} aria-hidden="true"/>
    </div><Help topic="bml-board"/></div>
    <div class="viz-readouts bml-readouts" {...describe("bml-board")} aria-live={running?"off":"polite"}><span><i class="key-dot east"/>East</span><span><i class="key-dot north"/>North</span><span class="bml-ticks">{stats.t} half-steps</span><span class="bml-moved">{stats.moved} moved</span><span class="bml-phase">Next: {phase}</span></div>
    <div class="island-controls">
      <button type="button" {...describe("bml-run")} aria-pressed={running} onClick={()=>{const p=player.current;if(p)p.playing?p.pause():p.play();}}>{running?"Pause":"Play"}</button>
      <button type="button" {...describe("bml-run")} onClick={()=>player.current?.step()}>Step</button>
      <button type="button" {...describe("bml-run")} onClick={()=>reset(cfg)}>Reset</button><Help topic="bml-run"/>
      <HelpField topic="bml-rule"><label>Rule<select {...describe("bml-rule")} value={cfg.rule} onChange={e=>change("rule",e.currentTarget.value)}><option value={CLASSIC}>Classic</option><option value={TRAIN}>Train</option></select></label></HelpField>
      <HelpField topic="bml-density"><label>Density <output>{Math.round(cfg.density*100)}%</output><input {...describe("bml-density")} type="range" min=".05" max=".95" step=".01" value={cfg.density} onInput={e=>change("density",Number(e.currentTarget.value))}/></label></HelpField>
      <HelpField topic="bml-rate"><label>Rate <output>{rate}</output><input {...describe("bml-rate")} type="range" min="1" max="20" step="1" value={rate} onInput={e=>{const v=Number(e.currentTarget.value);setRate(v);player.current?.setRate(v);}}/></label></HelpField>
      <HelpField topic="bml-grid"><label>Grid<select {...describe("bml-grid")} value={cfg.W} onChange={e=>{const W=Number(e.currentTarget.value);reset({...cfg,W,H:W===48?32:W});}}><option value="24">24 × 24</option><option value="48">48 × 32</option><option value="64">64 × 64</option></select></label></HelpField>
      <HelpAction topic="bml-seed"><button type="button" {...describe("bml-seed")} onClick={()=>change("seed",(cfg.seed+1)>>>0)}>Seed {cfg.seed}</button></HelpAction>
    </div>
    <p class="island-scope">Finite periodic grid; animation interpolates exact half-steps.</p>
    </div>
  </div>;
}
