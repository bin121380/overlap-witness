// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from 'node:fs';
import {solve,assessClaim} from './overlap.mjs';
import {scenarios} from './cases.mjs';
const [file,claim]=process.argv.slice(2);
if (file==='--help') {
  console.log('node src/cli.mjs [counts.json [reported_total]]\nInput: { "a":50, "b":50, "c":50, "ab":20, "ac":20, "bc":20, "target":100, "scope":"aligned" }\nOptional nonnegative integers: cap, tripleMin, tripleMax. No IDs or raw records.');
} else {
  try {
    const value=file?JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,'')):scenarios[0][1];
    const out=solve(value);
    if (claim!==undefined) {
      if (!/^\d+$/.test(claim)) throw new TypeError('reported');
      out.claim=assessClaim(value,Number(claim));
    }
    console.log(JSON.stringify(out,null,2));
  } catch (error) {
    const note=error instanceof TypeError ? error.message : 'file or JSON';
    console.error('Invalid input ('+note+'). Run node src/cli.mjs --help.');
    process.exitCode=2;
  }
}

