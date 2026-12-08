import {render} from "preact";
import AtlasIsland from "../src/components/islands/AtlasIsland.jsx";

const root = document.getElementById("atlas-preview-root");
root.replaceChildren();
render(<AtlasIsland/>, root);
