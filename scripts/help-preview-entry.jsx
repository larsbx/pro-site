// Single-file local review only. Mount the four real Astro island components,
// not copies of their math/engines. The full dist/ retains the original routes.
import {render} from "preact";
import TorusIsland from "../src/components/islands/TorusIsland.jsx";
import BmlIsland from "../src/components/islands/BmlIsland.jsx";
import WakeIsland from "../src/components/islands/WakeIsland.jsx";
import AtlasIsland from "../src/components/islands/AtlasIsland.jsx";
import city from "../demos/guided/gridlock-city.html?raw";
import fold from "../demos/guided/fold-lab.html?raw";
import paper from "../demos/guided/mechanical-metamaterials.html?raw";

const urls=Object.fromEntries(Object.entries({
  "gridlock-city.html":city,"fold-lab.html":fold,"mechanical-metamaterials.html":paper
}).map(([name,source])=>["demos/guided/"+name,URL.createObjectURL(new Blob([source],{type:"text/html;charset=utf-8"}))]));
for(const a of document.querySelectorAll('a[href^="demos/guided/"]')){
  const url=urls[a.getAttribute("href")];if(url)a.href=url;
}
const components={
  torus:()=> <TorusIsland/>, bml:()=> <BmlIsland citySrc={urls["demos/guided/gridlock-city.html"]}/>,
  wake:()=> <WakeIsland/>, atlas:()=> <AtlasIsland/>
};
const mount=el=>{
  const Component=components[el.dataset.reviewIsland];
  if(!Component||el.dataset.reviewMounted)return;
  el.dataset.reviewMounted="true";el.replaceChildren();render(<Component/>,el);
};
const observer=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){observer.unobserve(target);mount(target);}
},{rootMargin:"150px"});
document.querySelectorAll("[data-review-island]").forEach(el=>observer?observer.observe(el):mount(el));
