// SPDX-License-Identifier: Apache-2.0
// Entirely synthetic test-suite sizes. Pairs are inclusive when scope is aligned.
const ref={a:50,b:50,c:50,ab:20,ac:20,bc:20,target:100,scope:'aligned'};
export const scenarios=[
  ['border',ref,'unknown'],
  ['enough',{...ref,tripleMin:10},'met'],
  ['ceiling',{...ref,cap:99},'missed'],
  ['conflict',{...ref,a:10,b:10,c:10,ab:9,ac:9,bc:2,target:12},'impossible'],
  ['check',{...ref,scope:'unconfirmed'},'clarify'],
  ['exact',{...ref,a:37,b:43,c:20,ab:7,ac:3,bc:0,target:90},'met'],
  ['exclusive',{...ref,scope:'exclusive'},'clarify'],
  ['narrow',{...ref,a:56,b:42,c:56,ab:21,ac:29,bc:17,target:100,tripleMin:12,tripleMax:13},'unknown']
];

