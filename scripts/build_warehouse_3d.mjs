// Bundle the warehouse 3D layer (three.js, pinned in package.json) into one local classic script.
import {build} from 'vite';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(process.argv[2]||resolve(root,'.astro-public/assets'));
await build({root,logLevel:'warn',configFile:false,publicDir:false,
  build:{outDir:out,emptyOutDir:false,minify:true,copyPublicDir:false,
    lib:{entry:resolve(root,'scripts/warehouse-3d.mjs'),formats:['iife'],name:'warehouse3d',fileName:()=>'warehouse-3d.js'}}});
console.log('Warehouse 3D layer: '+out+'/warehouse-3d.js');
