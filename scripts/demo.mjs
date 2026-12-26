// SPDX-License-Identifier: Apache-2.0
import {join} from 'node:path';
import {writeFileSync,readFileSync} from 'node:fs';
import {root,read} from './runtime.mjs';
import {questions} from '../src/questions.mjs';
const file=path=>readFileSync(join(root,path),'utf8').replace(/\r\n/g,'\n');
const notes={};
for (const [id,query] of questions) {
  const entry=kind=>read(join(root,'evidence',id+'.'+kind+'.json'));
  notes[id]={query,note:file('notes/'+id+'/SKILL.md'),verify:entry('verify'),cite:entry('cite')};
}
const evidence={notes,pin:read(join(root,'evidence/pin.json'))};
const js=['"use strict";',file('src/overlap.mjs'),file('src/cases.mjs'),
  'const evidence='+JSON.stringify(evidence).replaceAll('<','\\u003c')+';',file('web/app.js')].join('\n').replace(/^export /gm,'');
const html=file('web/layout.html').replace('@@CSS@@',()=>file('web/base.css')).replace('@@JS@@',()=>js);
writeFileSync(join(root,'index.html'),html.replace('@@LANG@@','en'));
if(process.argv[2]) writeFileSync(process.argv[2],html.replace('@@LANG@@','zh-CN'));

