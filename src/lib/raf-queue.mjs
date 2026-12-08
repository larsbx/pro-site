// Coalesce any number of input/resize events into a single display frame.
export function createRafQueue(request,cancel,render){
  let pending=null,disposed=false;
  function schedule(){
    if(disposed||pending!==null)return;
    pending=request(now=>{pending=null;if(!disposed)render(now);});
  }
  function clear(){if(pending!==null)cancel(pending);pending=null;}
  return {schedule,clear,dispose(){disposed=true;clear();},get pending(){return pending!==null;}};
}
