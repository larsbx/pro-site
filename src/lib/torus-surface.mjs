// One presentation owner for the 3D stage. SVGElement.hidden is not the
// HTML hidden property; remove the SSR poster from the DOM after a live
// draw. Retain the detached node only to restore a true static fallback.
export function createSurfacePresenter(stage,poster,fallback,webgl){
  let mode=null;
  function show(next){
    if(next!=="poster"&&next!=="canvas"&&next!=="webgl")throw Error("Invalid torus surface");
    if(next===mode)return;
    fallback.hidden=next!=="canvas";
    webgl.hidden=next!=="webgl";
    for(const node of stage.querySelectorAll(".psc-ssr")){
      if(next!=="poster"||node!==poster)node.remove();
    }
    if(next==="poster"&&poster){
      if(poster.parentNode!==stage)stage.prepend(poster);
      poster.removeAttribute("hidden");
    }
    stage.dataset.surface=next;
    mode=next;
  }
  show("poster");
  return {show,get mode(){return mode;}};
}
