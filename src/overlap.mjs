// SPDX-License-Identifier: Apache-2.0
// No imports. The same code runs in the browser and the Node CLI.
// Counts stay below 10^12 so every sum and difference is an exact JS integer.
export const LIMIT = 1_000_000_000_000;
export const REQUIRED = ['a','b','c','ab','ac','bc','target'];
export const OPTIONAL = ['cap','tripleMin','tripleMax'];
export const ATOMS = ['aOnly','bOnly','cOnly','abOnly','acOnly','bcOnly','abc'];
const own = (obj,k) => Object.prototype.hasOwnProperty.call(obj,k);
const sum = record => Object.values(record).reduce((total,n)=>total+n,0);

export function validate(input) {
  const problem = field => { throw new TypeError(field); };
  if (input === null || typeof input!=='object' || Array.isArray(input)) problem('record');
  for (const k of Object.keys(input)) {
    if (![...REQUIRED,...OPTIONAL,'scope'].includes(k)) problem('unknown');
  }
  for (const key of [...REQUIRED,...OPTIONAL]) {
    if (!own(input,key) && OPTIONAL.includes(key)) continue;
    if (!own(input,key) || !Number.isSafeInteger(input[key]) || input[key]<0 || input[key]>LIMIT) problem(key);
  }
  if (!own(input,'scope') || !['aligned','unconfirmed','exclusive'].includes(input.scope)) problem('scope');
}

export function reconstruct(z) {
  for (const k of ATOMS) if (!own(z,k) || !Number.isSafeInteger(z[k]) || z[k]<0) throw new TypeError(k);
  const {aOnly,bOnly,cOnly,abOnly,acOnly,bcOnly,abc} = z;
  return {
    a:aOnly+abOnly+acOnly+abc, b:bOnly+abOnly+bcOnly+abc, c:cOnly+acOnly+bcOnly+abc,
    ab:abOnly+abc, ac:acOnly+abc, bc:bcOnly+abc,
    unique:ATOMS.reduce((n,k)=>n+z[k],0)
  };
}

function buildWitness(x,t) {
  const {a,b,c,ab,ac,bc}=x;
  const counts = {
    aOnly:a-ab-ac+t, bOnly:b-ab-bc+t, cOnly:c-ac-bc+t,
    abOnly:ab-t, acOnly:ac-t, bcOnly:bc-t, abc:t
  };
  const check=reconstruct(counts);
  if (!['a','b','c','ab','ac','bc'].every(k=>check[k]===x[k])) throw new Error('Broken witness');
  return {t,unique:sum(counts),counts};
}

// A missing scope confirmation must never silently authorize a numeric answer.
// Bound names identify the reports to re-check if the constraints conflict.
export function solve(input) {
  validate(input);
  const x={...input};
  if (x.scope!=='aligned') return {status:'clarify',reason:x.scope};
  const {a,b,c,ab,ac,bc,target}=x;
  const base=a+b+c-ab-ac-bc;
  const lower={zero:0,aOnly:ab+ac-a,bOnly:ab+bc-b,cOnly:ac+bc-c};
  const upper={abOnly:ab,acOnly:ac,bcOnly:bc};
  if (own(x,'cap')) upper.cap=x.cap-base;
  if (own(x,'tripleMin')) lower.tripleMin=x.tripleMin;
  if (own(x,'tripleMax')) upper.tripleMax=x.tripleMax;
  const lo=Math.max(...Object.values(lower)), hi=Math.min(...Object.values(upper));
  const active=(obj,n)=>Object.keys(obj).filter(k=>obj[k]===n);
  const bounds={lo,hi,lower,upper,from:active(lower,lo),to:active(upper,hi)};
  if (lo>hi) return {status:'impossible',base,bounds,shortfall:lo-hi};
  const low=buildWitness(x,lo),high=buildWitness(x,hi);
  const cut=target-base;
  const status=lo>=cut?'met':hi<cut?'missed':'unknown';
  const result={status,base,bounds,low,high,cut,possibleCounts:hi-lo+1};
  // Adjacent compatible arrangements sit on opposite sides of the target.
  if (status==='unknown') result.boundary=[buildWitness(x,cut-1),buildWitness(x,cut)];
  return result;
}

// A reported total is an assertion to test. Do not use it to tighten the input.
export function assessClaim(input,reported) {
  if (!Number.isSafeInteger(reported) || reported<0 || reported>3*LIMIT) throw new TypeError('reported');
  const out=solve(input);
  if (!out.low) return {status:out.status};
  const t=reported-out.base;
  if (t<out.bounds.lo || t>out.bounds.hi) return {status:'contradicted',requiredTriple:t};
  return {status:out.bounds.lo===out.bounds.hi?'forced':'compatible',witness:buildWitness(input,t)};
}

