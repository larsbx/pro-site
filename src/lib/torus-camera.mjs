// Shared orthographic camera for Three and the software projection.
import {TAU,clamp} from "./torus-math.mjs";
export const DEFAULT_CAMERA=Object.freeze({yaw:42*Math.PI/180,pitch:.54,zoom:1});
export const wrapYaw=x=>((x+Math.PI)%TAU+TAU)%TAU-Math.PI;
export function cameraTarget(v){
  return {yaw:wrapYaw(v.yaw),pitch:clamp(v.pitch,-70*Math.PI/180,70*Math.PI/180),zoom:clamp(v.zoom,.75,1.6)};
}
export function createCameraRig(initial=DEFAULT_CAMERA){
  let target=cameraTarget(initial),current={...target},last=null;
  const set=v=>{target=cameraTarget({...target,...v});};
  const remaining=()=>Math.max(Math.abs(wrapYaw(target.yaw-current.yaw)),Math.abs(target.pitch-current.pitch),Math.abs(target.zoom-current.zoom));
  const moving=()=>remaining()>0;
  function advance(now,immediate=false){
    if(!moving()){last=null;return false;}
    const dt=last===null?1000/60:clamp(now-last,0,50);last=now;
    const a=immediate?1:1-Math.exp(-dt/55);
    const go=(value,goal,delta=goal-value)=>Math.abs(delta)<.001||immediate?goal:value+a*delta;
    current={yaw:wrapYaw(go(current.yaw,target.yaw,wrapYaw(target.yaw-current.yaw))),pitch:go(current.pitch,target.pitch),zoom:go(current.zoom,target.zoom)};
    // Assign exact target on settling so a paused view has no RAF tail.
    if(remaining()<.001){current={...target};last=null;}
    return true;
  }
  return {set,advance,moving,get current(){return current;},get target(){return target;}};
}
export function cameraProjection(w,h,{yaw,pitch,zoom}){
  const scale=Math.min(w,h)*zoom/5.28,cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw);
  return {x:(x,y,z)=>w/2+scale*(x*sy-z*cy),y:(x,y,z)=>h/2-scale*(-x*sp*cy+y*cp-z*sp*sy),
    p:([x,y,z])=>[w/2+scale*(x*sy-z*cy),h/2-scale*(-x*sp*cy+y*cp-z*sp*sy),x*cp*cy+y*sp+z*cp*sy]};
}
