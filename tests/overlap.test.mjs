// SPDX-License-Identifier: Apache-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import {LIMIT,solve,reconstruct,assessClaim} from '../src/overlap.mjs';
import {scenarios} from '../src/cases.mjs';

const ref=scenarios[0][1];
function check(x,w) {
  const r=reconstruct(w.counts);
  for (const k of ['a','b','c','ab','ac','bc']) assert.equal(r[k],x[k],k);
  assert.equal(r.unique,w.unique);
  assert.equal(w.t,w.counts.abc);
  assert.ok(r.unique<=(x.cap??Infinity));
  assert.ok(w.t>=(x.tripleMin??0) && w.t<=(x.tripleMax??Infinity));
}
test('cases, attainable endpoints, and a one-person step across the target',()=>{
  for (const [k,x,want] of scenarios) {
    const out=solve(x);
    assert.equal(out.status,want,k);
    if (out.low) {
      for (const w of [out.low,out.high,...(out.boundary??[])]) check(x,w);
      if (out.boundary) assert.deepEqual(out.boundary.map(w=>w.unique),[x.target-1,x.target]);
    } else assert.ok(!Object.hasOwn(out,'high'));
  }
});
test('the six counts agree even when the decision changes',()=>{
  const result=solve(ref);
  assert.deepEqual(result.boundary.map(w=>w.t),[9,10]);
  assert.equal(result.possibleCounts,21);
  assert.equal(assessClaim(ref,100).status,'compatible');
  assert.equal(assessClaim(ref,111).status,'contradicted');
  assert.equal(assessClaim({...ref,tripleMin:10,tripleMax:10},100).status,'forced');
  assert.equal(assessClaim({...ref,scope:'exclusive'},100).status,'clarify');
  assert.equal(assessClaim({...ref,cap:0},100).status,'impossible');
});
test('contradiction certificate gives two conflicting constraints',()=>{
  const r=solve(scenarios[3][1]);
  assert.deepEqual(r.bounds.from,['aOnly']);
  assert.deepEqual(r.bounds.to,['bcOnly']);
  assert.equal(r.shortfall,6);
});
test('missing, guessed, negative, extra, fractional or unsafe counts cannot become zero',()=>{
  for (const v of [null,true,false,-1,'','0',0.1,NaN,Infinity,undefined,LIMIT+1]) {
    assert.throws(()=>solve({...ref,a:v}),TypeError);
    assert.throws(()=>solve({...ref,cap:v}),TypeError);
  }
  for (const x of [{},null,[],{...ref,units:2},{...ref,scope:'ok'},Object.create(ref)]) assert.throws(()=>solve(x),TypeError);
  assert.throws(()=>assessClaim(ref,0.5),TypeError);
  assert.throws(()=>reconstruct({}),TypeError);
});
test('exact endpoints: empty domain, all disjoint, fully nested, and large totals',()=>{
  const z={a:0,b:0,c:0,ab:0,ac:0,bc:0,target:0,scope:'aligned'};
  assert.equal(solve({...z,cap:0}).status,'met');
  assert.equal(solve({...z,target:1}).status,'missed');
  assert.equal(solve({...z,a:LIMIT,b:LIMIT,c:LIMIT}).low.unique,3*LIMIT);
  assert.equal(solve({...z,a:LIMIT,b:LIMIT,c:LIMIT,ab:LIMIT,ac:LIMIT,bc:LIMIT}).high.unique,LIMIT);
  assert.equal(solve({...z,a:2,b:3,c:6,ab:2,ac:2,bc:3,target:6}).low.unique,6);
  assert.equal(solve({...ref,tripleMin:12,tripleMax:11}).status,'impossible');
});

// Independent oracle: enumerate actual subsets of a small labelled universe.
// No inclusion-exclusion, bound expressions or atom construction here.
const bits=n=>n.toString(2).split('1').length-1;
function universe(n){
  const seen=new Map();
  for(let a=0;a<2**n;a++) for(let b=0;b<2**n;b++) for(let c=0;c<2**n;c++){
    const k=[a,b,c,a&b,a&c,b&c].map(bits).join(',');
    if (!seen.has(k)) seen.set(k,new Map());
    seen.get(k).set(bits(a|b|c),bits(a&b&c));
  }
  return seen;
}
test('every six-count vector in 0..5 with population 5, even impossible vectors',t=>{
  const n=5,seen=universe(n);
  let examined=0;
  for(let a=0;a<=n;a++)for(let b=0;b<=n;b++)for(let c=0;c<=n;c++)
  for(let ab=0;ab<=n;ab++)for(let ac=0;ac<=n;ac++)for(let bc=0;bc<=n;bc++){
    const key=[a,b,c,ab,ac,bc].join(',');
    const x={a,b,c,ab,ac,bc,cap:n,target:3,scope:'aligned'};
    const r=solve(x);
    const possible=seen.get(key);
    examined++;
    if(!possible){assert.equal(r.status,'impossible',key);continue;}
    const values=[...possible.keys()];
    assert.equal(r.low.unique,Math.min(...values));
    assert.equal(r.high.unique,Math.max(...values));
    assert.equal(r.possibleCounts,values.length);
    check(x,r.low);check(x,r.high);
    for(const [k,v] of possible) assert.equal(assessClaim(x,k).witness.t,v);
  }
  assert.equal(examined,46656);
  t.diagnostic('Compared '+examined+' vectors against '+(2**(3*n))+' concrete triples of sets. '+seen.size+' vectors were feasible.');
});
test('all feasible 4-person summaries with extra bounds and every target 0..5',t=>{
  let checked=0;
  for(const [key,options] of universe(4)){
    const [a,b,c,ab,ac,bc]=key.split(',').map(Number);
    for(let u=0;u<=4;u++)for(let v=u;v<=4;v++)for(let target=0;target<=5;target++){
      const x={a,b,c,ab,ac,bc,scope:'aligned',target,cap:4,tripleMin:u,tripleMax:v};
      const counts=[...options].filter(([,n])=>n>=u && n<=v).map(([total])=>total);
      const rs=solve(x);checked++;
      const verdict=!counts.length?'impossible':counts.every(n=>n>=target)?'met':counts.every(n=>n<target)?'missed':'unknown';
      assert.equal(rs.status,verdict);
      if(rs.boundary) for(const w of rs.boundary) check(x,w);
    }
  }
  t.diagnostic(checked+' bounded threshold decisions.');
});

