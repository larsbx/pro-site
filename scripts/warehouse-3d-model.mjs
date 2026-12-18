// Pure geometry for the warehouse 3D views: from a scene frame's `model` to instance lists in
// world units (one cell = 1, y up, z = −y). No three.js here, so Node tests can check it.
export const LEVEL=0.42, GAP=6, MAX_HEIGHT=16;  // level height; gap between floors; tallest height framed
export const COLOURS={storage:'#2b7a62',rack:'#2b7a62',aisle:'#a4622a',port:'#3d5f9a',mark:'#d9a03a',strong:'#f0c04a',base:'#d9d6cc',
  r:'#2f9a6a',b:'#e0552e',w:'#9aa0aa',p:'#4b74c0'};     // robot states as in the SVG key, brightened for 3D
// A crate is [x, y0, z, height, sizeX, sizeZ, colour]; a tile is [x, z, colour, sizeX, sizeZ, height].
const ALONG=.98, ACROSS=.78, STACK=.86;                // lanes and rack rows read as continuous rows

/** Floor strings, top row first, to cells {x, y, c} with y = 0 the bottom row. */
const cellsOf=rows=>rows.flatMap((r,i)=>[...r].map((c,x)=>({x,y:rows.length-1-i,c})));
const tile=(x,y,c)=>c==='P'?[x,-y,'port',.96,.96,.12]:[x,-y,'aisle',.96,.96,.05];

/** Single-depth racks one level high: a storage cell is a crate, rows run along x. */
export function floorModel({rows,ring}){
  const marked=new Set(ring.map(p=>p.join())), crates=[], tiles=[];
  for(const {x,y,c} of cellsOf(rows))
    c==='S'?crates.push([x,0,-y,.6,ALONG,ACROSS,marked.has(x+','+y)?'mark':'storage']):tiles.push(tile(x,y,c));
  return {crates,tiles,bounds:{x0:0,x1:rows[0].length,y0:0,y1:rows.length}};
}

/** The comb: aisle bars flat; each 1 × k lane a continuous row of k crates entered from its bar. */
export function combModel({tiles,width,height}){
  const crates=[], flat=[], key=r=>r===2?'strong':r===1?'mark':null;
  for(const t of tiles)for(let i=0;i<t.w;i++)for(let j=0;j<t.h;j++){
    const x=t.x+i, y=t.y+j;
    if(t.kind==='bar'){const f=tile(x,y,'A');if(t.ring)f[2]=key(t.ring);flat.push(f);}
    else crates.push([x,0,-y,.6,t.w>1?ALONG:ACROSS,t.h>1?ALONG:ACROSS,key(t.ring)??'storage']);
  }
  return {crates,tiles:flat,bounds:{x0:0,x1:width,y0:0,y1:height}};
}

/** Racks beside the stack grid at one height: a crate per bin level; robots on aisles or stack tops. */
export function compareModel({height,floors,robots}){
  const crates=[], tiles=[], ox={racks:0,grid:floors.racks[0].length+GAP};
  for(const side of ['racks','grid'])for(const {x,y,c} of cellsOf(floors[side])){
    if(c!=='S'){tiles.push(tile(x+ox[side],y,c));continue;}
    // A rack cell is drawn as one translucent column, so robots in the aisles stay visible;
    // a stack is drawn bin by bin, since its levels are what a robot digs through.
    if(side==='racks')crates.push([x+ox.racks,0,-y,height*LEVEL,ALONG,ACROSS,'rack']);
    else for(let l=0;l<height;l++)crates.push([x+ox.grid,l*LEVEL,-y,LEVEL*.88,STACK,STACK,'storage']);
  }
  const top={racks:0,grid:height*LEVEL};
  const bots=robots?['racks','grid'].flatMap(side=>robots[side].map(([x,y,s])=>[x+ox[side],top[side],-y,s])):undefined;
  return {crates,tiles,robots:bots,offset:ox,top,
    bounds:{x0:0,x1:ox.grid+floors.grid[0].length,y0:0,y1:floors.racks.length,height:Math.max(height,MAX_HEIGHT)*LEVEL}};
}

export function build(model){
  if(model.type==='floor')return floorModel(model);
  if(model.type==='comb')return combModel(model);
  if(model.type==='compare')return compareModel(model);
  throw Error('unknown warehouse model '+model.type);
}

/** Corners of the drawn box and the camera direction (unit vector from target) at elevation e. */
export function frame(b,{elevation=1.0}={}){
  const cx=(b.x0+b.x1-1)/2, cz=-(b.y0+b.y1-1)/2, H=b.height??.6;
  const corners=[b.x0-.8,b.x1-.2].flatMap(x=>[-(b.y0-.8),-(b.y1-.2)].flatMap(z=>[0,H].map(y=>[x,y,z])));
  return {target:[cx,H/3,cz],direction:[0,Math.sin(elevation),Math.cos(elevation)],corners};
}

/** Robot replay: one tick of a run (cells x + W·y, states one letter per robot). */
export function replayTick(run,t,W){
  const n=run.state[0].length;
  return run.at.slice(t*n,(t+1)*n).map((u,i)=>[u%W,Math.floor(u/W),run.state[t][i]]);
}
