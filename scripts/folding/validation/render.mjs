// Prints the fold-test booklet to docs/folding-validation/fold-tests-{a4,letter}.pdf.
// Needs Playwright with Chromium: NODE_PATH=$(npm root -g) node scripts/folding/validation/render.mjs
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {booklet} from './sheets.mjs';

/** Identifies the booklet a PDF was printed from, so a test can tell when the PDFs are old. */
export const fingerprint=()=>createHash('sha256').update(booklet()).digest('hex')+'\n';
export const at=name=>fileURLToPath(new URL('../../../docs/folding-validation/'+name,import.meta.url));
async function render(){
  const {chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch(),page=await browser.newPage();
  await page.setContent(booklet());
  // Text that does not fit its page would be cut off silently in print.
  const cut=await page.$$eval('.page',ps=>ps.filter(p=>p.scrollHeight>p.clientHeight+1||p.scrollWidth>p.clientWidth+1).map(p=>p.querySelector('h2').textContent));
  if(cut.length)throw Error('does not fit its page: '+cut.join('; '));
  for(const format of ['A4','Letter'])await page.pdf({path:at(`fold-tests-${format.toLowerCase()}.pdf`),format,printBackground:true,margin:{top:0,right:0,bottom:0,left:0}});
  await browser.close();writeFileSync(at('fold-tests.sha256'),fingerprint());
}
if(process.argv[1]===fileURLToPath(import.meta.url))await render();
