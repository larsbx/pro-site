import { bmlStart,bmlPaths,settings } from "./bml.mjs";
const {net,sim}=bmlStart(settings),paths=bmlPaths(net,sim);
console.log(`<svg viewBox="0 0 ${net.W} ${net.H}" class="preview-art" role="img" aria-label="Seeded BML finite torus, 48 by 32"><rect width="${net.W}" height="${net.H}" fill="#eff4ed"/><path d="${paths[1]}" fill="#c66e32"/><path d="${paths[2]}" fill="#267c91"/></svg>`);
