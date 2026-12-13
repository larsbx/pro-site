// Literal, deterministic scenes for the introductory Fibonacci examples.
// Integers and words are calculated exactly; geometric lengths in SVG are
// numerical drawings of the displayed exact algebraic lengths.
const alphabet = ["a", "b"];
const sigma = word => [...word].map(c => c === "a" ? "ab" : "a").join("");
const parikh = word => alphabet.map(c => [...word].filter(d => d === c).length);
const words = ["a"];
for (let i = 0; i < 5; i++) words.push(sigma(words.at(-1)));
const superscript = ["⁰", "¹", "²", "³", "⁴", "⁵"];
const phi = (1 + Math.sqrt(5)) / 2;
const conjugate = (1 - Math.sqrt(5)) / 2;
const ink = "currentColor";
const paint = {a:"#246b56", b:"#97541b"};

const motion = key => key ? ` data-motion="${key}"` : "";
function text(x,y,value,{size=18,anchor="start",muted=false,weight=500,fill=ink,key}={}) {
    return `<text${motion(key)} x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}" fill="${fill}"${muted?' opacity=".78"':""}>${value}</text>`;
}
function line(x1,y1,x2,y2,{opacity=.48,width=1.5,dashed=false,key}={}) {
    return `<line${motion(key)} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ink}" opacity="${opacity}" stroke-width="${width}"${dashed?' stroke-dasharray="4 4"':""}/>`;
}
function tile(c,x,y,w=27,h=35,{opacity=1,caption=c,rx=3,key}={}) {
    return `<g opacity="${opacity}"><rect${motion(key)} class="psc-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${paint[c]}"/>${text(x+w/2,y+h/2+6,caption,{size:18,anchor:"middle",weight:650,fill:"white",key:key&&key+"-label"})}</g>`;
}
function outline(x,y,w,h,{dash=false,opacity=1,r=4,key}={}) {
    return `<rect${motion(key)} x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${ink}" stroke-width="1.7" opacity="${opacity}"${dash?' stroke-dasharray="5 4"':""}/>`;
}
function arrow(x1,y1,x2,y2,width=2,opacity=.9) {
    const d = Math.hypot(x2-x1,y2-y1);
    if (d === 0) return "";
    const dx=(x2-x1)/d, dy=(y2-y1)/d, h=Math.min(8,d*.4), k=h*.55;
    return `<path d="M${x1} ${y1} L${x2} ${y2} M${x2-h*dx+k*dy} ${y2-h*dy-k*dx} L${x2} ${y2} L${x2-h*dx-k*dy} ${y2-h*dy+k*dx}" fill="none" stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" opacity="${opacity}"/>`;
}

function fibonacciFrame(n) {
    const source=words[n], dest=words[n+1], cell=28, x=94, top=34, bottom=112;
    let parents="", children="", connectors="", i=0;
    for (const [parentIndex,c] of [...source].entries()) {
        const image=sigma(c), cx=x+(i+image.length/2)*cell;
        parents+=tile(c,cx-(cell-2)/2,top,cell-2,34,{key:`fibonacci-${n}-${parentIndex}`});
        for (const child of image) {
            const childX=x+i*cell;
            connectors+=line(cx,top+34,childX+(cell-2)/2,bottom,{opacity:.47,width:1.5});
            children+=tile(child,childX,bottom,cell-2,34,{key:`fibonacci-${n+1}-${i}`});
            i++;
        }
    }
    const markup=text(12,23,"a → ab",{weight:650})+text(128,23,"b → a",{weight:650})
        +text(12,57,`σ${superscript[n]}(a)`)+text(12,135,`σ${superscript[n+1]}(a)`)
        +connectors+parents+children;
    return {svg:markup,description:`Iteration ${n} is ${source}; replacing every letter in order gives ${dest} at iteration ${n+1}.`};
}

function matrixFrame(stage) {
    const source="abaab", [a,b]=parikh(source), [outA,outB]=parikh(sigma(source));
    let svg=text(12,31,"Word")
        +[...source].map((c,i)=>tile(c,88+i*29,12,27,32)).join("")
        +text(340,33,`${a} a · ${b} b`,{anchor:"middle",weight:650});
    svg+=line(12,57,468,57,{opacity:.25});
    // Column labels refer to source letters, row labels to counted output letters.
    svg+=text(119,77,"Image of",{anchor:"middle",size:16,muted:true});
    const highlights = stage===1?[0]:stage===2?[1]:stage>=3?[0,1]:[];
    for (const i of highlights) {
        svg+=`<rect x="${79+i*55}" y="82" width="48" height="103" rx="5" fill="${paint[alphabet[i]]}" opacity=".12"/>`;
        svg+=`<rect x="${79+i*55}" y="82" width="48" height="103" rx="5" fill="none" stroke="${ink}" opacity=".62" stroke-width="1.5"/>`;
    }
    const columns = alphabet.map(c=>parikh(sigma(c)));
    for(let j=0;j<2;j++){
        svg+=tile(alphabet[j],89+j*55,85,28,28);
        for(let i=0;i<2;i++)
            svg+=text(103+j*55,143+i*29,columns[j][i],{anchor:"middle",weight:650,size:20});
    }
    svg+=text(12,143,"Count a",{size:16,muted:true})+text(12,172,"Count b",{size:16,muted:true});
    svg+=`<path d="M79 119 H75 V181 H79 M183 119 H187 V181 H183" fill="none" stroke="${ink}" opacity=".7" stroke-width="1.8"/>`;
    svg+=line(212,77,212,188,{opacity:.25});
    let desc="";
    if(stage===0) {
        svg+=text(233,90,"Read each column",{size:18,weight:650})
           +tile("a",235,103,28,29)+arrow(271,117,294,117,1.6)
           +tile("a",303,103,27,29)+tile("b",332,103,27,29)
           +tile("b",235,145,28,29)+arrow(271,159,294,159,1.6)
           +tile("a",303,145,27,29);
        desc="The word abaab has 3 a's and 2 b's; each matrix column counts the letters in one substitution image.";
    } else if(stage===1 || stage===2){
        const letter=alphabet[stage-1], multiplier=stage===1?a:b,
            column=columns[stage-1], contribution=column.map(n=>n*multiplier);
        svg+=text(233,91,`From ${multiplier} ${letter}’s`,{weight:650})
            +text(233,119,`${multiplier} × (${column.join(", ")}) = (${contribution.join(", ")})`,{size:20});
        svg+=contribution.map((count,j)=>{
            const x=236, y=136+j*28;
            return count?Array.from({length:count},(_,i)=>tile(alphabet[j],x+i*28,y,26,25)).join("")
                :text(x,y+19,`No ${alphabet[j]}’s`,{size:16,muted:true});
        }).join("");
        desc=`The ${multiplier} occurrences of ${letter} contribute (${contribution.join(", ")}) to the output counts.`;
    } else if(stage===3){
        const c1=columns[0].map(n=>n*a), c2=columns[1].map(n=>n*b);
        svg+=text(233,93,"Add contributions",{weight:650})
            +text(233,126,`(${c1.join(", ")}) + (${c2.join(", ")})`,{size:21})
            +text(233,164,`= (${outA}, ${outB})`,{size:24,weight:650});
        desc=`Adding the two column contributions gives the exact output count vector (${outA}, ${outB}).`;
    } else {
        svg+=text(233,91,"Resulting counts",{weight:650})
            +[outA,outB].map((count,j)=>Array.from({length:count},(_,i)=>tile(alphabet[j],234+i*29,105+j*35,27,31)).join("")).join("")
            +text(233,190,`(${outA}, ${outB})`,{size:20,weight:650});
        desc=`Applying σ to the source word separately gives ${sigma(source)}, with exactly ${outA} a's and ${outB} b's; the matrix computes only the counts.`;
    }
    return {svg,description:desc};
}

function eigenvalueFrame(n) {
    const origin=187, unit=62, values=[phi**n,conjugate**n];
    let svg='<defs><marker id="psc-foundation-eigen-head" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L7 3.5 L0 7 Z" fill="currentColor"/></marker></defs>';
    for(let i=0;i<2;i++){
        const base=i===0?29:119, y=base+31, value=values[i], label=i===0?"β":"β′";
        const exact=n===0?"1":n===1?label:i===0?`β${superscript[n]}`:`(β′)${superscript[n]}`;
        const approx=n===0?"":` ≈ ${value.toFixed(3).replace("-", "−")}`;
        svg+=text(12,base-9,i===0?"Expanding direction":"Contracting direction",{weight:650})
            +text(468,base-9,`${exact}${approx}`,{anchor:"end",size:18,weight:650});
        svg+=line(97,y,464,y,{opacity:.37,width:1.5})
            +line(origin,y-7,origin,y+7,{opacity:.85})
            +line(origin+unit,y-5,origin+unit,y+5,{opacity:.48});
        svg+=text(origin,y+25,"0",{size:16,anchor:"middle",muted:true})
            +text(origin+unit,y+25,"1",{size:16,anchor:"middle",muted:true});
        const end=origin+unit*value;
        svg+=`<line data-motion="eigen-coordinate-${i}" x1="${origin}" y1="${y}" x2="${end}" y2="${y}" stroke="${ink}" stroke-width="3.5" marker-end="url(#psc-foundation-eigen-head)"/>`;
        svg+=`<circle cx="${origin}" cy="${y}" r="3" fill="${ink}"/>`;
    }
    const desc=n===0?"Both eigenvectors start with unit scalar coordinate."
        :`After ${n} matrix multiplications the expanding coordinate is β to power ${n}, approximately ${values[0].toFixed(3)}, and the contracting coordinate is β′ to power ${n}, approximately ${values[1].toFixed(3)}.`;
    return {svg,description:desc};
}

function languageFrame(step) {
    const word=words[5], first=step, origin=first+2, window=word.slice(first,first+5);
    const x=36, pitch=31.5, y=49;
    let svg=text(x+(origin+.5)*pitch,22,"Origin",{anchor:"middle",weight:650,key:"shift-origin-label"})
        +line(x+(origin+.5)*pitch,28,x+(origin+.5)*pitch,41,{opacity:1,width:1.5,key:"shift-origin-stem"});
    svg+=outline(x+first*pitch-3,y-4,5*pitch+4,46,{opacity:1,key:"shift-window"});
    svg+=text(11,y+24,"…",{muted:true})+text(454,y+24,"…",{muted:true});
    svg+=[...word].map((c,i)=>tile(c,x+i*pitch,y,pitch-2,38)).join("");
    // The tape stays in place; five selected cells travel together.
    svg+=line(x+first*pitch+5,96,170,114,{opacity:.35,key:"shift-left-connector"})
        +line(x+(first+5)*pitch-7,96,319,114,{opacity:.35,key:"shift-right-connector"});
    svg+=text(12,138,"Local window",{size:17,muted:true});
    svg+=[...window].map((c,i)=>tile(c,166+i*31,119,29,35)).join("");
    svg+=[-2,-1,0,1,2].map((k,i)=>text(180.5+i*31,173,k<0?"−"+(-k):k>0?"+"+k:"0",{anchor:"middle",size:16,weight:k===0?700:500})).join("");
    svg+=outline(166+2*31-3,116,35,41,{opacity:.9});
    return {svg,description:`After ${step} shift${step===1?"":"s"} the selected five-letter window is ${window}, with ${word[origin]} at local index zero.`};
}

function tilingFrame(stage) {
    const x=78, unit=85, row1=42, row2=120, h=37;
    let svg="", desc="";
    function interval(y,length,caption,key){
        return outline(x,y,length*unit,h,{dash:true,opacity:.9,key})
            +text(x+unit*length/2,y+h/2+6,caption,{anchor:"middle",weight:650,key:key&&key+"-label"});
    }
    const label=(y,caption)=>text(12,y+h/2+6,caption,{size:19,weight:650});
    if(stage===0) {
        svg=text(x,27,"Original lengths",{weight:650})
            +label(row1,"a")+tile("a",x,row1,unit*phi,h,{caption:"a · β",key:"inflating-a"})
            +label(row2,"b")+tile("b",x,row2,unit,h,{caption:"b · 1",key:"inflating-b"});
        desc="Give a length β and b length 1, with one common scale for both tiles.";
    } else if(stage===1) {
        svg=text(x,27,"Inflate by β",{weight:650})
            +label(row1,"a")+interval(row1,phi*phi,"β² = β + 1","inflating-a")
            +label(row2,"b")+interval(row2,phi,"β × 1 = β","inflating-b");
        svg+=line(x+unit*phi,row1+h+3,x+unit*phi,row1+h+16,{opacity:.6})
            +line(x+unit,row2+h+3,x+unit,row2+h+16,{opacity:.6});
        desc="Inflate each original tile by β; the former a now has length β² and the former b has length β.";
    } else if(stage===2) {
        svg=text(x,27,"Subdivide the first interval",{weight:650})
            +label(row1,"a")+tile("a",x,row1,unit*phi,h,{caption:"a · β",rx:0})
            +tile("b",x+unit*phi,row1,unit,h,{caption:"b · 1",rx:0})
            +label(row2,"b")+interval(row2,phi,"β","inflating-b");
        svg+=outline(x,row1,unit*(phi+1),h,{r:0,opacity:.55});
        desc="The inflated a divides exactly into a and b because β² equals β plus 1.";
    } else if(stage===3) {
        svg=text(x,27,"Substitution images",{weight:650})
            +label(row1,"a")+tile("a",x,row1,unit*phi,h,{caption:"a · β",rx:0})
            +tile("b",x+unit*phi,row1,unit,h,{caption:"b · 1",rx:0})
            +label(row2,"b")+tile("a",x,row2,unit*phi,h,{caption:"a · β",rx:0,key:"inflating-b"});
        desc="The inflated b becomes a with no further split because β times 1 equals β; both rules now preserve the same inflation factor.";
    } else {
        svg=text(x,27,"One common scale",{weight:650})
            +label(row1,"ab")+tile("a",x,row1,unit*phi,h,{caption:"a",rx:0})
            +tile("b",x+unit*phi,row1,unit,h,{caption:"b",rx:0})
            +label(row2,"aba")+tile("a",x,row2,unit*phi,h,{caption:"a",rx:0})
            +tile("b",x+unit*phi,row2,unit,h,{caption:"b",rx:0})
            +tile("a",x+unit*(phi+1),row2,unit*phi,h,{caption:"a",rx:0})
            +line(x,row1+h+1,x,row2-1,{opacity:.42})
            +line(x+unit*phi,row1+h+1,x+unit*(phi+1),row2-1,{opacity:.42})
            +line(x+unit*(phi+1),row1+h+1,x+unit*(2*phi+1),row2-1,{opacity:.42});
        desc="The adjacent tiles ab inflate harmoniously into aba; both image lengths add, so the whole interval is β times as long.";
    }
    return {svg,description:desc};
}

export const foundations = {
    fibonacci:{
        title:"Substitution, one generation at a time",
        help:"The upper row is the current word; the lower row records every literal replacement. Connecting lines identify the source of every new symbol. The rule and letter order stay fixed. These five exact finite iterations illustrate the rule, not a claim about every substitution.",
        frames:Array.from({length:5},(_,n)=>fibonacciFrame(n))
    },
    matrix:{
        title:"Count the substitution images",
        viewBox:"0 0 480 207",
        help:"Follow one matrix column at a time. A contribution equals the number of source letters times their image-count vector. Add contributions to get the output counts. Here the source word and matrix stay fixed, and every count is exact. Counts alone cannot recover the order.",
        frames:Array.from({length:5},(_,n)=>matrixFrame(n))
    },
    eigenvalues:{
        title:"One direction grows; the other contracts",
        viewBox:"0 0 480 185",
        help:"Start with unit scalar coordinates along each Fibonacci eigenvector; every step multiplies those coordinates by its own eigenvalue. Negative β′ reverses the sign at odd steps. Both axes share the same numerical scale and display approximate magnitudes of exact algebraic values. This example does not establish a spectral theorem.",
        frames:Array.from({length:4},(_,n)=>eigenvalueFrame(n))
    },
    language:{
        title:"Move the origin through a legal word",
        help:"The upper tape is a fixed finite Fibonacci word, and the five selected symbols form a contiguous factor. Every step moves the origin one letter to the right; the local labels below stay centred on zero. Each factor shown is exact, but a finite tape does not describe the entire two-sided shift.",
        frames:Array.from({length:7},(_,n)=>languageFrame(n))
    },
    tiling:{
        title:"Inflation agrees with substitution",
        viewBox:"0 0 480 183",
        help:"The letter lengths stay β and 1. First inflate tile intervals by β, then subdivide them into their actual substitution images. Widths share a common numerical scale illustrating exact algebraic identities. The chosen lengths give compatible finite patches; they are not a proof of recognizability or pure discrete spectrum.",
        frames:Array.from({length:5},(_,n)=>tilingFrame(n))
    }
};

export const foundationModel = {sigma,parikh,words};
