// Bundles the paper view (scripts/fold-3d.js + the three.js modules it uses)
// into one local classic script, so expositions load it from file:// too and
// make no external requests. Output is deterministic for a fixed lockfile.
import {build} from 'rolldown';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const output=resolve(process.argv[2]||resolve(root,'.astro-public/assets/fold-3d.js'));
await build({input:resolve(root,'scripts/fold-3d.js'),logLevel:'warn',
  output:{file:output,format:'iife',name:'FoldStageModule',minify:true,comments:{legal:true}}});
console.log('Paper view: '+output);
