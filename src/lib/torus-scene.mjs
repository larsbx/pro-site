import {TAU,torus,cube} from "./torus-math.mjs";
export const colors=["#0D9488","#DB8130","#8B68D8"],orbitColor="#1486CA";
const range=n=>Array.from({length:n},(_,i)=>i);
export const gridT=[
  ...range(18).map(i=>range(65).map(j=>torus([i/18,j/64]))),
  ...range(10).map(i=>range(97).map(j=>torus([j/96,i/10])))
];
export const gridC=[];
for(let axis=0;axis<3;axis++)for(const a of [0,1])for(const b of [0,1]){
  const p=[0,0,0],q=[0,0,0];p[(axis+1)%3]=q[(axis+1)%3]=a;p[(axis+2)%3]=q[(axis+2)%3]=b;q[axis]=1;gridC.push([cube(p),cube(q)]);
}
// Merge the static wire grid into one draw call per geometry, preserving every segment.
export function gridVertices(cubeMode){
  const v=[];
  for(const path of cubeMode?gridC:gridT)for(let i=1;i<path.length;i++)v.push(...path[i-1],...path[i]);
  return Float32Array.from(v);
}
export const facesT=[];
for(let i=0;i<32;i++)for(let j=0;j<16;j++){
  facesT.push({p:[[i/32,j/16],[(i+1)/32,j/16],[(i+1)/32,(j+1)/16],[i/32,(j+1)/16]].map(v=>torus(v)),light:.66+.22*Math.sin(TAU*(j+.5)/16)});
}
