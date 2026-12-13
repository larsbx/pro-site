import {readFileSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";

const source=readFileSync(new URL("../assets/psc-scenes-foundations.js",import.meta.url),"utf8");
const {foundations,foundationModel:{sigma,parikh,words}}=await import(
    "data:text/javascript;base64,"+Buffer.from(source).toString("base64")
);

test("all Fibonacci frames use exact replacements and Parikh counts",()=>{
    assert.deepEqual(words,["a","ab","aba","abaab","abaababa","abaababaabaab"]);
    for(let i=0;i<words.length-1;i++){
        assert.equal(sigma(words[i]),words[i+1]);
        const [a,b]=parikh(words[i]);
        assert.deepEqual(parikh(words[i+1]),[a+b,a]);
        const frame=foundations.fibonacci.frames[i];
        assert.match(frame.description,new RegExp(words[i+1]));
        assert.equal([...frame.svg.matchAll(/class="psc-[ab]"/g)].length,words[i].length+words[i+1].length);
    }
    assert.deepEqual(parikh(sigma("abaab")),[5,3]);
    assert.match(foundations.matrix.frames.at(-1).description,/5 a's and 3 b's/);
});
test("origin moves one contiguous position, preserving the word",()=>{
    const frames=foundations.language.frames;
    assert.equal(frames.length,7);
    for(let i=0;i<frames.length;i++){
        const window=words[5].slice(i,i+5);
        assert.ok(frames[i].description.includes(`window is ${window}, with ${window[2]}`));
    }
});
test("exact inflation identities in Z[β], not approximate float checks",()=>{
    // Represent x+yβ as [x,y]; β²=1+β.
    const inflate=([x,y])=>[y,x+y];
    const lengths={a:[0,1],b:[1,0]};
    const total=w=>[...w].reduce(([x,y],c)=>[x+lengths[c][0],y+lengths[c][1]],[0,0]);
    for(const word of ["a","b",...words]){
        assert.deepEqual(inflate(total(word)),total(sigma(word)));
    }
});
test("scene contracts are accessible and self-contained",()=>{
    assert.deepEqual(Object.keys(foundations),["fibonacci","matrix","eigenvalues","language","tiling"]);
    for(const scene of Object.values(foundations)){
        assert.ok(scene.title.length && scene.help.length);
        assert.ok(scene.frames.length>=4 && scene.frames.length<=7);
        for(const frame of scene.frames){
            assert.ok(frame.description.length && frame.svg.length);
            assert.doesNotMatch(frame.svg,/<script|<svg\b|https?:|on(?:click|load)=/i);
            assert.doesNotMatch(frame.svg,/NaN|Infinity/);
            const keys=[...frame.svg.matchAll(/data-motion="([^"]+)"/g)].map(m=>m[1]);
            assert.equal(keys.length,new Set(keys).size);
        }
    }
});
