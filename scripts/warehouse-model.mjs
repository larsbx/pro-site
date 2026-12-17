// Exact, immutable kernel for the warehouse exposition figures. A floor is an array of
// row strings over 'A' (aisle) and 'S' (storage), listed top to bottom as drawn, so row
// index r is y = H-1-r. Every function is pure.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const key=([x,y])=>x+','+y;
export const size=s=>({W:s[0].length,H:s.length});
export const at=(s,[x,y])=>s[s.length-1-y][x];
export const cells=s=>s.flatMap((row,r)=>[...row].map((c,x)=>[c,[x,s.length-1-r]]));
const inside=(s,[x,y])=>{const {W,H}=size(s);return x>=0&&y>=0&&x<W&&y<H;};
const side=([x,y])=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
export const sideNeighbours=(s,p)=>side(p).filter(q=>inside(s,q));
export const count=(s,c)=>cells(s).filter(([d])=>d===c).length;
export const share=s=>({storage:count(s,'S'),all:cells(s).length});

/** Aisle cells reachable from the first aisle cell, by sides. */
function component(s){
  const aisle=cells(s).filter(([c])=>c==='A').map(([,p])=>p);
  if(!aisle.length)return new Set();
  const seen=new Set([key(aisle[0])]), queue=[aisle[0]];
  while(queue.length){
    const p=queue.shift();
    for(const q of sideNeighbours(s,p))if(at(s,q)==='A'&&!seen.has(key(q))){seen.add(key(q));queue.push(q);}
  }
  return seen;
}
export const connected=s=>component(s).size===count(s,'A')&&count(s,'A')>0;
/** Storage cells with no aisle cell beside them. */
export const unserved=s=>cells(s).filter(([c,p])=>c==='S'&&!sideNeighbours(s,p).some(q=>at(s,q)==='A')).map(([,p])=>p);
export const accessible=s=>connected(s)&&unserved(s).length===0;

// Lattices of unit-area cells for Theorem W1. Each gives the neighbours of a cell id and one
// adjacent pair (u, v). Hexagons use axial coordinates; a triangle (x, y) points up when x + y
// is even.
const LATTICES={
  square:{nbrs:([x,y])=>side([x,y]),u:[0,0],v:[1,0]},
  hexagon:{nbrs:([q,r])=>[[q+1,r],[q-1,r],[q,r+1],[q,r-1],[q+1,r-1],[q-1,r+1]],u:[0,0],v:[1,0]},
  triangle:{nbrs:([x,y])=>[[x-1,y],[x+1,y],(x+y)%2===0?[x,y-1]:[x,y+1]],u:[0,0],v:[1,0]},
};
export const lattices=Object.keys(LATTICES);
/** W1's charge on lattice name: the cells v newly serves, and k = Δ − 2 − t. */
export function charge(name){
  const L=LATTICES[name], has=(list,p)=>list.some(q=>key(q)===key(p));
  const Nu=L.nbrs(L.u), Nv=L.nbrs(L.v);
  if(!has(Nu,L.v)||!has(Nv,L.u))throw Error('lattice pair not adjacent: '+name);
  const shared=Nv.filter(p=>has(Nu,p));
  const fresh=Nv.filter(p=>key(p)!==key(L.u)&&!has(Nu,p));
  const delta=Nv.length, t=shared.length, k=delta-2-t;
  if(fresh.length!==k+1)throw Error('charge count: '+name);
  return {name,u:L.u,v:L.v,neighbours:Nv,shared,fresh,delta,t,k};
}

/** The comb of 1 × k bricks: one k × (2k + 1) period, as tiles of unit cells (x, y). */
export function combPeriod(k){
  const bar={kind:'bar',cells:Array.from({length:k},(_,x)=>[x,0])};
  const bricks=[1,k+1].flatMap(y0=>Array.from({length:k},(_,x)=>({kind:'brick',cells:Array.from({length:k},(_,i)=>[x,y0+i])})));
  return {k,width:k,height:2*k+1,tiles:[bar,...bricks]};
}
/** Tile the plane by a period on an m × n torus of periods; tiles carry a stable index. */
export function combTorus(k,m,n){
  const p=combPeriod(k);
  return Array.from({length:m*n},(_,i)=>[i%m,Math.floor(i/m)]).flatMap(([a,b])=>
    p.tiles.map(t=>({kind:t.kind,cells:t.cells.map(([x,y])=>[x+a*p.width,y+b*p.height])})));
}
/** Side adjacency of tiles on the torus W × H. */
export function tileGraph(tiles,W,H){
  const owner=new Map();
  tiles.forEach((t,i)=>t.cells.forEach(c=>owner.set(key(c),i)));
  return tiles.map((t,i)=>{
    const out=new Set();
    for(const [x,y] of t.cells)for(const [a,b] of side([x,y])){
      const j=owner.get(key([(a+W)%W,(b+H)%H]));
      if(j!==undefined&&j!==i)out.add(j);
    }
    return out;
  });
}
/** Exact facts about the comb of depth k: every brick touches a bar, and the W5 charge κ.
 *  Four periods across, so the bars on either side of a bar are not adjacent to each other. */
export function combFacts(k){
  const m=4,n=3,W=4*k,H=3*(2*k+1), tiles=combTorus(k,m,n), g=tileGraph(tiles,W,H);
  const bars=tiles.map((t,i)=>t.kind==='bar'?i:-1).filter(i=>i>=0);
  const served=tiles.every((t,i)=>t.kind==='bar'||[...g[i]].some(j=>tiles[j].kind==='bar'));
  const kappa=Math.max(...bars.flatMap(v=>[...g[v]].map(u=>[...g[v]].filter(w=>w!==u&&!g[u].has(w)).length)));
  const area=t=>t.cells.length, total=tiles.reduce((a,t)=>a+area(t),0);
  const storage=tiles.filter(t=>t.kind==='brick').reduce((a,t)=>a+area(t),0);
  return {k,served,kappa,storage:storage/total,exact:[2*k,2*k+1]};
}

export function validateSpecimens(data){
  if(data.schema_version!==1)throw Error('warehouse specimen schema');
  if(!/^[0-9a-f]{40}$/.test(data.source.revision))throw Error('warehouse source pin');
  for(const [id,x] of Object.entries(data.specimens))
    for(const s of [x.rows,x.connected,x.sparse].filter(r=>Array.isArray(r)&&typeof r[0]==='string'))
      if(!s.length||s.some(r=>r.length!==s[0].length||!/^[AS]+$/.test(r)))throw Error('invalid warehouse floor '+id);
  return data;
}
export const loadSpecimens=root=>validateSpecimens(JSON.parse(readFileSync(resolve(root,'data/warehouse-specimens.json'),'utf8')));
