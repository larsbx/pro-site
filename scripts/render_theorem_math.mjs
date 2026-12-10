/** Compile the authored TeX to semantic, offline MathML. No runtime renderer. */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import katex from 'katex';

const source = fileURLToPath(new URL('../data/theorems.json', import.meta.url));
const output = fileURLToPath(new URL('../data/theorem-math.json', import.meta.url));
const raw = readFileSync(source);
const catalogue = JSON.parse(raw.toString('utf8'));
const expressions = new Map();
function add(tex, display) {
  if (typeof tex !== 'string' || !tex.trim()) throw Error('Empty TeX expression');
  const key = JSON.stringify([display, tex]);
  if (expressions.has(key)) return;
  // Trust-sensitive commands and malformed TeX are rejected. KaTeX's MathML-only
  // output is semantic math, with no remote script, stylesheet or font request.
  const html = katex.renderToString(tex, {
    displayMode: display, output: 'mathml', throwOnError: true,
    strict: 'error', trust: false, maxExpand: 1000, maxSize: 20
  });
  const match = html.match(/^<span class="katex">(<math[\s\S]*<\/math>)<\/span>$/);
  if (!match || /katex-error|\\html(?:Class|Id|Style|Data)|\\href|\\url|\\includegraphics/.test(tex)) {
    throw Error('Unsupported or trust-sensitive TeX: ' + tex);
  }
  expressions.set(key, { tex, display, mathml: match[1] });
}
for (const theorem of catalogue.records) {
  for (const block of theorem.statement) {
    if ('display' in block) { add(block.display, true); continue; }
    if (typeof block.text !== 'string') throw Error('Unknown theorem block: ' + theorem.id);
    const re = /\\\((.+?)\\\)/gs;
    for (const match of block.text.matchAll(re)) add(match[1], false);
    if (/\\[()[\]]/.test(block.text.replace(re, ''))) {
      throw Error('Unbalanced inline or misplaced display TeX: ' + theorem.id);
    }
  }
}
const manifest = {
  version: 1,
  renderer: 'KaTeX ' + katex.version + ' / MathML only',
  source_sha256: createHash('sha256').update(raw).digest('hex'),
  expressions: [...expressions.values()]
};
const bytes = JSON.stringify(manifest, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== bytes) throw Error('Stale theorem MathML; run npm run render:theorems and review the result');
} else writeFileSync(output, bytes);
console.log(`${expressions.size} unique authored TeX expressions ${process.argv.includes('--check') ? 'checked' : 'compiled'}.`);
