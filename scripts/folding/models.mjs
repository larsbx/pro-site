// Every model of the booklet, in page order.
import basics from './models-basics.mjs';
import flowers from './models-flowers.mjs';
import rosettes from './models-rosettes.mjs';
import containers from './models-containers.mjs';
import surfaces from './models-surfaces.mjs';
import skeletons from './models-skeletons.mjs';
import others from './models-others.mjs';
export const models=[basics,flowers,rosettes,containers,surfaces,skeletons,others].flat()
  .map((m,i)=>[m,i]).sort(([a,i],[b,j])=>a.pages[0]-b.pages[0]||i-j).map(([m])=>m);
