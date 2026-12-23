// One row for every state the workbook marks “drawn”: what computation now
// says about it, and what only folding can settle. The classes are assigned by
// hand; the test suite fails when a drawn state is missing from the table.
import {models} from '../models.mjs';
import {results,recheck} from './checks.mjs';

export const CLASSES={
  computed:['Already computed','The kernel computes this state from its creases. The page says “drawn” only because the label carries over from an earlier step.'],
  derived:['Now computed','The page shows a drawing. A crease pattern in this folder now produces the state from the sheet.'],
  strained:['Between two states','Exact: no unstretched state exists here. The picture shows a movement in which paper must bend, so it can only be approximate.'],
  conflict:['Creases disagree','Exact: the creases printed just before do not lead to this state.'],
  base:['Computed base, drawn finish','The state underneath is computed and rechecked. The finishing folds are given in words only, so the final shape is a drawing.'],
  figure:['Figure only','No crease data leads here. Nothing about the shape has been computed.'],
};
const span=(a,b=a)=>[...Array(b-a+1)].map((_,i)=>a+i);
// [model, steps, class, checks, note, question for the folder]
const T=(m,steps,cls,by='',note='',ask='')=>({m,steps,cls,by:by.split(' ').filter(Boolean),note,ask});
const LOOK='Does the paper reach the shape in the picture without a fold the text does not mention?';
const TABLE=[
  T('star',span(17,19),'base','twist-5-1-4','','Do the five loose corners fold outwards flat, and do they frame a pentagon?'),
  T('basic-forms',[3],'base','twist-6-1-2'),T('basic-forms',[6],'base','twist-6-1-3'),T('basic-forms',[9],'base','twist-6-1-2-shifted'),T('basic-forms',[12],'base','twist-6-3-8-shifted'),T('basic-forms',[15],'base','twist-6-1-4'),T('basic-forms',[18],'base','twist-6-1-4-shifted'),
  T('other-polygons',[4],'base','twist-3-1-4-shifted'),T('other-polygons',[8],'base','twist-4-1-4-shifted'),T('other-polygons',[12],'base','twist-5-1-4-shifted'),T('other-polygons',[16],'base','','The seven-sided twist is checked numerically only; its corners need cube roots.'),
  T('petals',[12,13],'base','twist-6-1-2'),T('pinwheel',[12,13],'base','twist-6-1-2'),T('narcissus',[12,13],'base','twist-6-1-3'),
  T('zinnia',span(13,17),'base','twist-6-1-4-shifted'),T('dahlia',span(13,18),'base','twist-6-1-4-shifted'),
  T('decoration-belt',[6,7],'base','twist-6-1-2','Each head is a checked twist. How the strip folds between two heads is not computed.','Does the strip between two heads fold narrow without a crease that is not shown?'),
  T('arrowhead',span(6,8),'figure','arrowhead-pleats','The three small twists stop inside the hexagon: their pleats are not carried to the edge.','Can the three twists close together? Where do their pleats run out?'),
  T('leaf-amaranth',span(8,13),'base','twist-6-1-6'),
  T('ribbon',span(7,11),'figure','free-ribbon','The creases just made fold flat only with other hands, and then into a different shape.'),T('ribbon',[14],'base','twist-6-1-3-shifted'),
  T('rose-medallion',span(8,14),'figure','','Reverse folds and sinks on the stem; each would need its own crease pattern.'),T('rose-medallion',span(25,38),'base','twist-6-1-4'),
  T('stem-and-leaves',span(7,10),'figure','leaves-alone','The strengthened creases do not fold flat by themselves; the step does not say which older creases join in.','Which grid creases did you have to use besides the strengthened ones?'),
  T('pudding-and-plate',[12],'base','twist-8-1-2'),T('pudding-and-plate',[13,14],'figure','','Curved paper. Fujimoto’s point is that the finished surface has no creases.'),
  T('sakura',span(10,12),'base','twist-5-1-3 stem-golden','The base uses 0.618 for the golden ratio.'),T('sweet-bowl',span(14,17),'figure'),
  T('box',[12],'strained','tube-4'),T('box',[13],'computed','box-13'),T('box',[14,15],'computed','box-14'),
  T('hexagonal-box',[13],'strained','tube-6'),T('hexagonal-box',[14],'computed','hexagonal-box-14'),T('hexagonal-box',[15],'computed','hexagonal-box-15'),
  T('coffee-cup',[11],'strained','tube-6'),T('coffee-cup',[12],'computed','coffee-cup-12'),T('coffee-cup',[13],'base','coffee-cup-12','The cup is computed; the handle and the foot are drawn.'),
  T('cup-with-large-base',[8],'strained','tube-6'),T('cup-with-large-base',[9,11,12],'figure','','The spread foot and the pleated rim are drawn.'),
  T('apple',span(12,17),'figure'),
  T('grapes',[15,17,18],'base','berry-closed berry-net','Part of the computed berry.','Do five triangles fit along the sheet? The grid of step 10 has room for four and a half.'),T('grapes',[16],'figure'),
  T('grapes',[19],'derived','berry-closed berry-net','The small tab X that plugs into the stalk is not included.','Does the berry close with five triangles round the middle?'),T('grapes',[23,24],'figure','','A knotted strip.'),T('grapes',[25],'base','berry-closed','Each berry is computed; how the bunch hangs is drawn.'),
  T('solids-on-a-plane',[3,4,6,7],'figure'),T('oil-tank',[7,8,10,11,12],'figure'),T('garden-stones',[5,6],'figure'),
  T('tumbling-triangles',span(8,12),'figure','','The solids are regular tetrahedra, but no map from the strip to the chain is given.'),T('rotation',span(5,7),'figure','free-rotation','The creases just made fold flat only with other hands, and then into a different shape.'),
  T('concave-tetrahedron',[11,12],'figure'),T('concave-tetrahedron',[13],'base','tetrahedron-closed','The closed form with its last edge open.'),
  T('concave-tetrahedron',[14],'derived','tetrahedron-closed tetrahedron-flaps','The drawing leaves out four small flaps.','What becomes of the four narrow triangles at the middles of the sides?'),
  T('concave-cube',[10],'figure','cube-creases'),T('concave-cube',[11],'conflict','cube-edges cube-creases','','Do all twelve edges appear? Which edge is missing or doubled?'),
  T('skeleton-complex-4',span(9,11),'figure'),T('skeletons',[6,7],'base','','The skeleton of step 5 is computed; what stands on it is drawn.'),
  T('pinocchio',[6],'figure','pinocchio-corner pinocchio-fits','Step 5 draws the pentagon 45° off its text.','Can the corner be drawn out for the cap once the five sides are folded in?'),
  T('pinocchio',span(7,13),'figure','','The five pleats of step 7 have no measured position.','Where does each pleat start, and how wide is it?'),
  T('fang-of-shark',[7],'derived','fang-rolled'),T('fang-of-shark',[8],'strained','tube-6'),T('fang-of-shark',[9],'derived','fang-closed','','Does the band snap flat, and does the tooth stand up?'),
  T('empty-can',[9],'strained','tube-6'),T('empty-can',[10],'computed','empty-can-10'),
  T('gepetto',[9],'figure','','','Do the four sides hang from the centre square without extra folds?'),
  T('gepetto',[10],'conflict','gepetto-printed gepetto-control','The control pattern folds flat, but it is our construction and not the booklet’s.','Which of the four pleats lies on top? Did one change hands?'),T('gepetto',[11,12],'figure','','These steps start from the disputed twist of step 10.'),
  T('vase',[19,20],'figure'),
  T('six-pointed-star',[8],'conflict','star-incomplete star-hands','','Which creases did you add, and which ones changed from mountain to valley?'),T('six-pointed-star',[9,10],'figure','','These steps start from the collapse of step 8.'),
];
const ASK={computed:'Does the paper match the picture?',derived:'Does the paper match the computed state?',strained:'Where does the paper bend or buckle while you turn it?',conflict:LOOK,base:'Which finishing folds did you make, and does the result look like the picture?',figure:LOOK};
const firstSentence=t=>{const s=t.match(/^.*?[.!?:](?=\s|$)/)?.[0]||t;return s.replace(/:$/,'.');};

let cache=null;
/** Rows in booklet order: 162 at the merge of the workbook. */
export function inventory(){
  if(cache)return cache;
  const byKey=new Map();for(const t of TABLE)for(const s of t.steps){const k=t.m+' '+s;if(byKey.has(k))throw Error('classified twice: '+k);byKey.set(k,t);}
  const known=new Map(results().map(r=>[r.id,r])),rows=[];
  for(const m of models)m.steps.forEach((s,i)=>{if(!s.after.drawn)return;const step=i+1,k=m.id+' '+step,t=byKey.get(k);if(!t)throw Error('unclassified drawn state: '+k);byKey.delete(k);
    for(const id of t.by){const r=known.get(id);if(!r)throw Error(`${k}: no check ${id}`);if(!r.ok)throw Error(`${k}: check ${id} failed: ${r.detail}`);}
    // The last computed state on the same piece of paper.
    let b=i;while(b>=0&&m.steps[b].after.drawn)b=m.steps[b].single?-1:b-1;
    const before=b>=0?m.steps[b].after:null,folded=before&&before.faces.length>1;
    if(t.cls==='base'&&!t.by.length&&!folded)throw Error(k+': no computed base');
    const bad=folded?recheck(before,t.by.includes('stem-golden')?1e-4:undefined):[];if(bad.length)throw Error(`${k}: base step ${b+1}: ${bad[0]}`);
    rows.push({model:m.id,title:m.title,page:m.pages,step,final:step===m.steps.length,label:s.drawn?'drawn here':'carried over',shows:firstSentence(s.text),
      class:t.cls,checks:t.by,...(folded?{base:b+1}:{}),...(t.note?{note:t.note}:{}),ask:t.ask||ASK[t.cls]});});
  if(byKey.size)throw Error('classified but not drawn: '+[...byKey.keys()].join(', '));
  return cache=rows;
}
export const tally=rows=>Object.fromEntries(Object.keys(CLASSES).map(c=>[c,rows.filter(r=>r.class===c).length]));
