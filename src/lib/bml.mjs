// The initializer is the upstream app's BML lab initialization; transitions
// are imported byte-for-byte from the existing traffic-theory-research app.
import { torus } from "../../vendor/traffic/src/raster.js";
import { fromGrid, toGrid, halfStep, DEFAULTS, CLASSIC, TRAIN } from "../../vendor/traffic/src/sim.js";
import { makeRng } from "../../vendor/traffic/src/rng.js";
export { CLASSIC, TRAIN, toGrid };
export const settings = { W:48,H:32,density:.32,seed:1,rule:CLASSIC };
export function bmlStart({W,H,density,seed}) {
  if(!Number.isInteger(W)||!Number.isInteger(H)||W<8||W>64||H<8||H>64||!Number.isFinite(density)||density<0||density>1||!Number.isSafeInteger(seed))throw new RangeError("BML control bounds");
  const net=torus(W,H), r=makeRng(seed);
  const grid=Array.from({length:H},()=>Array.from({length:W},()=>{const u=r.float();return u<density/2?1:u<density?2:0;}));
  return {net,sim:fromGrid(net,grid)};
}
export function bmlAdvance(state,rule) {
  if(rule!==CLASSIC&&rule!==TRAIN)throw new RangeError("BML rule");
  return {...state,sim:halfStep(state.net,state.sim,{...DEFAULTS,rule})};
}
export function bmlPaths(net,sim) {
  const grid=toGrid(net,sim),paths=["","",""];
  grid.forEach((row,y)=>row.forEach((v,x)=>{if(v)paths[v]+=`M${x+.08} ${net.H-y-.92}h.84v.84h-.84z`;}));
  return paths;
}
