import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
// assets/package.json is CommonJS for existing scripts. The file is imported
// as ESM by browsers; using a data URL preserves the existing package scope.
const src = await readFile(new URL('../assets/psc-scenes-geometry.js',import.meta.url),'utf8');
const { cycleMode, scalarResidues, toyRealization, loopWeights, refinedLoopWeights, loopSum, geometry } = await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
test('four exact Gaussian units obey the eigenfunction equation',()=>{
  for(let k=-4;k<=7;k++) {
    const [a,b]=cycleMode(k);
    assert.deepEqual(cycleMode(k+1),[b===0?0:-b,a]);
  }
});
test('residue paths are compatible and eventually distinguish 1 and 5',()=>{
  const a=scalarResidues(1), b=scalarResidues(5);
  assert.deepEqual(a,[1,1,1]);
  assert.deepEqual(b,[1,1,5]);
  assert.deepEqual(a.slice(0,2),b.slice(0,2));
  for(const residues of [a,b]) {
    assert.equal(residues[2]%4,residues[1]);
    assert.equal(residues[1]%2,residues[0]);
  }
});
test('toy fibre collects exactly three inputs and does not encode proximity',()=>{
  assert.deepEqual(Object.keys(toyRealization).filter(x=>toyRealization[x]==='z'),['T1','T2','T3']);
  assert.equal(toyRealization.T4,'z′');
  assert.match(geometry.fibre.help,/no proximity relation/);
});
test('oriented loop measurement is preserved by splitting one edge',()=>{
  assert.equal(loopWeights[0],refinedLoopWeights[0]+refinedLoopWeights[1]);
  assert.deepEqual(loopWeights.slice(1),refinedLoopWeights.slice(2));
  assert.equal(loopSum(loopWeights),5);
  assert.equal(loopSum(refinedLoopWeights),5);
});
test('each scene has distinct, descriptive and bounded evidence frames',()=>{
  for(const {frames,help,viewBox} of Object.values(geometry)) {
    assert.match(help,/not /);
    assert.match(viewBox,/^0 0 480 \d+$/);
    assert.ok(frames.length>=4&&frames.length<=7);
    assert.equal(new Set(frames.map(x=>x.svg)).size,frames.length);
    assert.equal(new Set(frames.map(x=>x.description)).size,frames.length);
    assert.ok(frames.every(x=>x.description.length>30&&!x.svg.includes('<svg')));
  }
});
