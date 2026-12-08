import { useEffect,useRef } from "preact/hooks";
import markup from "../../generated/torus-markup.json";
import { mountTorus } from "../../lib/torus.mjs";
import "../../styles/torus.css";
import "../../styles/islands.css";

export default function TorusIsland() {
  const host=useRef(null);
  useEffect(()=>mountTorus(host.current),[]);
  return <div class="live-island torus-island" aria-label="PSC torus diagnostic">
    <div ref={host} dangerouslySetInnerHTML={{__html:markup}} />
    <p class="island-scope">Diagnostic only · not a covering-degree or PSC proof.</p>
  </div>;
}
