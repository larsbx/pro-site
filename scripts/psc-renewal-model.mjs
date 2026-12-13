// Independent verifier of the literal ordered graph projection. No dependency
// on the vendored Python enumerator, state-normalization order, or its ranks.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const assert = (ok, reason) => {if(!ok) throw Error('PSC certificate: '+reason);};
const eq = (a,b) => JSON.stringify(a)===JSON.stringify(b);
const word = arr => {
  assert(Array.isArray(arr)&&arr.length>0&&arr.every(a=>Number.isInteger(a)&&a>=0&&a<3),'invalid literal word');
  return arr.join('');
};
const key = (u,v) => u+'|'+v;
const diagonal = s => s.u===s.v;
export const inflate=(sigma,w)=>[...w].map(a=>sigma[Number(a)]).join('');
const zero = d => d.every(x=>x===0);
export function split(u,v){
  assert(u.length===v.length&&u.length>0,'unequal tracks');
  let start=0,d=[0,0,0];const parts=[],path=[0,0,0];
  for(let i=0;i<u.length;i++){
    d[Number(u[i])]++;d[Number(v[i])]--;path.push(...d);
    if(zero(d)){parts.push({u:u.slice(start,i+1),v:v.slice(start,i+1),span:[start,i+1]});start=i+1;}
  }
  assert(start===u.length,'unbalanced tracks');
  return {parts,path};
}
function distances(roots,adj) {
  const distance=Array(adj.length).fill(-1),queue=[];
  for(const i of roots){distance[i]=0;queue.push(i);}
  for(let j=0;j<queue.length;j++)for(const next of adj[queue[j]])if(distance[next]===-1){
    distance[next]=distance[queue[j]]+1;queue.push(next);
  }
  return distance;
}
export function verifyRecords(records, expectedSigma){
  const [header,...body]=records;
  assert(header.record==='header'&&header.schema==='psc-renewal-certificate-v1'&&header.scope==='one_literal_substitution_terminal_bpa','header');
  const sigma=header.sigma.map(word);
  assert(eq(sigma,expectedSigma.map(word)),'substitution');
  const states=[],edges=[],cuts=[];
  for(const r of body.slice(0,-1)){
    if(r.record==='state'){
      assert(r.id===states.length,'noncanonical state id');
      const u=word(r.top),v=word(r.bottom);
      assert(split(u,v).parts.length===1,'not irreducible first return');
      assert(eq(r.prefix_defect,split(u,v).path),'prefix defects');
      assert(eq(r.labels,[...u].map((a,i)=>3*Number(a)+Number(v[i]))),'ordered labels');
      states.push({u,v,record:r,row:[]});
    }else if(r.record==='edge')edges.push(r);
    else if(r.record==='cut')cuts.push(r);
    else assert(false,'unknown record');
  }
  const index=new Map(states.map((s,i)=>[key(s.u,s.v),i]));
  assert(index.size===states.length,'duplicate ordered state');
  for(const s of states)assert(index.has(key(s.v,s.u)),'missing orientation');
  const roots=[];
  for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)for(const [x,y] of [[a,b],[b,a]]){
    const i=index.get(key(''+x+y,''+y+x)); assert(i!==undefined,'missing swap seed');roots.push(i);
  }
  assert(eq(roots,header.roots),'root identities');
  for(const e of edges){
    const s=states[e.parent];
    assert(s&&states[e.child]&&e.ordinal===s.row.length,'missing/duplicate occurrence or bad edge id');
    s.row.push(e);
  }
  const reverse=states.map(()=>[]),diags=[];
  for(const [i,s] of states.entries()){
    const terminal=diagonal(s);if(terminal){assert(s.u.length===1,'non-singleton terminal');diags.push(i);}
    const parts=terminal?[]:split(inflate(sigma,s.u),inflate(sigma,s.v)).parts;
    assert(parts.length===s.row.length,'incomplete literal row');
    for(const [j,p] of parts.entries()){
      const e=s.row[j];
      assert(e.child===index.get(key(p.u,p.v))&&eq(e.span,p.span),'forged literal occurrence/span');
      reverse[e.child].push(i);
    }
  }
  const depth=distances(roots,states.map(s=>s.row.map(e=>e.child)));
  const hit=distances(diags,reverse);
  assert(depth.every(d=>d>=0),'unreachable surplus state');
  for(const [i,s] of states.entries()){
    assert(s.record.discovery_depth===depth[i]&&s.record.coincidence_depth===hit[i],'forged rank');
    const r=s.record;
    if(depth[i]===0)assert(r.discovery_parent===-1&&r.discovery_ordinal===-1&&r.seed===i,'bad root ancestry');
    else assert(states[r.discovery_parent]?.row[r.discovery_ordinal]?.child===i&&depth[r.discovery_parent]===depth[i]-1 &&
      states[r.discovery_parent].record.seed===r.seed,'bad discovery ancestry');
  }
  const summary=body.at(-1);
  assert(summary.record==='summary'&&summary.ordered_state_count===states.length&&summary.edge_count===edges.length&&
    summary.cut_count===cuts.length&&cuts.length===states.reduce((n,s)=>n+Math.max(0,s.row.length-1),0)&&
    summary.max_discovery_depth===Math.max(...depth)&&summary.max_coincidence_depth===Math.max(...hit)&&
    summary.max_first_return_length===Math.max(...states.map(s=>s.u.length))&&
    states[summary.longest_state]?.u.length===summary.max_first_return_length&&
    summary.nonproductive_count===hit.filter(x=>x===-1).length,'summary mismatch');
  return {sigma,states,roots,depth,hit,summary,records};
}
export function loadCertificates(root,folder){
  const manifest=JSON.parse(readFileSync(new URL('../data/psc-renewal-replay.json',import.meta.url),'utf8'));
  const result={};
  for(const [name,receipt] of Object.entries(manifest.specimens)){
    const raw=readFileSync(folder+'/'+receipt.file);
    assert(createHash('sha256').update(raw).digest('hex')===receipt.sha256,'source fixture hash');
    const parsed=raw.toString('utf8').trimEnd().split('\n').map(JSON.parse);
    assert(parsed[0].source_revision===manifest.oracle.revision,'source revision');
    const graph=verifyRecords(parsed,receipt.sigma);
    assert(eq(graph.summary,receipt.summary),'manifest summary');
    result[name]=graph;
  }
  return result;
}
export function selectedPath(graph,start){
  assert(graph.hit[start]>=0,'no coincidence witness');
  let i=start;const path=[];
  while(graph.hit[i]>0){
    const edge=graph.states[i].row.find(e=>graph.hit[e.child]===graph.hit[i]-1);
    assert(edge,'missing selected rank-decreasing edge');path.push(edge);i=edge.child;
  }
  return path;
}
export function arithmetic(sigma){
  const M=Array.from({length:3},(_,i)=>sigma.map(w=>[...w].filter(a=>Number(a)===i).length));
  const mul=(A,B)=>A.map(row=>B[0].map((_,j)=>row.reduce((n,v,k)=>n+v*B[k][j],0)));
  const det=M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1])-M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0])+M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0]);
  const a=-M.reduce((n,row,i)=>n+row[i],0);
  const b=[[0,1],[0,2],[1,2]].reduce((n,[i,j])=>n+M[i][i]*M[j][j]-M[i][j]*M[j][i],0),c=-det;
  const p=x=>x**3+a*x*x+b*x+c;
  const disc=a*a*b*b-4*b**3-4*a**3*c-27*c*c+18*a*b*c;
  const power=mul(mul(M,M),M), roots=[-2,-1,1,2].map(x=>[x,p(x)]);
  assert(det===2&&power.flat().every(x=>x>0)&&roots.every(([,v])=>v!==0)&&disc<0&&p(2)<0&&p(3)>0,'PIP arithmetic');
  return {M,power,det,coeff:[1,a,b,c],disc,roots,bounds:[p(2),p(3)]};
}

// A separate finite balanced-pair mass certificate (not the upstream strict
// geometric-packet coefficient theorem). The Perron length row is
// l=(1,beta,1+2/beta), with 2<beta<3, hence 1<=l_i<3.
// Count both the whole twice-inflated word and retained nonterminal children;
// terminal descendants persist as coincidences, so their omitted weight is loss.
export function massCertificate(g){
  const a=arithmetic(g.sigma);
  assert(eq(a.coeff,[1,-2,-2,-2])&&eq(g.sigma,['1','0112','001']),'Perron length identity scope');
  const count=w=>[...w].reduce((p,c)=>(p[Number(c)]++,p),[0,0,0]);
  const sum=p=>p.reduce((n,x)=>n+x,0);
  const rows=[];
  for(const [id,s] of g.states.entries()){
    if(diagonal(s))continue;
    const full=count(inflate(g.sigma,inflate(g.sigma,s.u)));
    const retained=[0,0,0];
    // Iterate both levels with literal multiplicity, not unique child sets.
    for(const e of s.row)for(const f of g.states[e.child].row){
      const t=g.states[f.child];
      if(!diagonal(t))count(t.u).forEach((n,j)=>retained[j]+=n);
    }
    const lost=full.map((n,j)=>n-retained[j]);
    assert(lost.every(n=>n>=0)&&sum(lost)>0,'no positive two-step loss');
    rows.push({id,full,retained,lost,numerator:sum(lost),denominator:3*sum(full)});
  }
  const worst=rows.reduce((x,y)=> x.numerator*y.denominator<=y.numerator*x.denominator?x:y);
  const gcd=(a,b)=>b?gcd(b,a%b):a;
  const div=gcd(worst.numerator,worst.denominator);
  const lossRatio=[worst.numerator/div,worst.denominator/div];
  assert(rows.every(r=>r.numerator*lossRatio[1]>=r.denominator*lossRatio[0]),'two-step rational inequality');
  return {rows,worst,lossRatio,q:[lossRatio[1]-lossRatio[0],lossRatio[1]]};
}
