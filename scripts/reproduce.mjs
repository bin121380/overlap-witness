// SPDX-License-Identifier: Apache-2.0
import {join} from 'node:path';
import {existsSync,copyFileSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {context,root,read,write,digest} from './runtime.mjs';
import {questions} from '../src/questions.mjs';

const mode=process.argv[2]??'verify';
if(!['record','verify','replay'].includes(mode)) throw new Error('Expected record, verify or replay');
const c=context(), saved=join(root,'evidence');
const staged=join(c.tmp,'evidence');
const cmd=(verb,receipt,pack)=>JSON.parse(c.run('cli','receipt',verb,receipt,'--pack',pack));
const source=id=>readFileSync(join(root,'notes',id,'SKILL.md'),'utf8').replace(/\r\n/g,'\n').trim();

function checkLink(bundle,query,pin,objectId){
  assert.equal(bundle.receipt.query,query,'Wrong question');
  assert.equal(bundle.receipt.hitCount,1);
  assert.equal(bundle.receipt.match,'all');
  assert.equal(bundle.redacted.caller,true);
  assert.ok(!Object.hasOwn(bundle.receipt,'caller'));
  assert.ok(!Object.hasOwn(bundle.receipt,'recordDigest'));
  assert.equal(bundle.pack.byteSha256,pin.sha256);
  assert.equal(bundle.pack.stateRoot,pin.stateRoot);
  assert.deepEqual(bundle.receipt.queryResult.hits,[{objectId,kind:'chunk'}]);
}
function checkPair(file,pack,id,index,pin){
  const bundle=read(file);
  const query=questions.find(q=>q[0]===id)[1];
  checkLink(bundle,query,pin,index[id].objectId);
  const v=cmd('verify',file,pack), cite=cmd('cite',file,pack);
  assert.equal(v.ok,true);
  assert.equal(v.receiptId,bundle.receipt.receiptId);
  assert.equal(v.integrity,'record-and-replay');
  assert.equal(v.redactedCaller,true);
  assert.equal(v.decision,'allow');
  assert.equal(cite.bundleSha256,'sha256-'+digest(file));
  assert.equal(cite.pack.byteSha256,pin.sha256);
  assert.equal(cite.pack.stateRoot,pin.stateRoot);
  return {v,cite};
}
function controls(pack,folder,pin,index){
  // A receipt for another question is still valid. The host must bind the question.
  const other=read(join(folder,'bounds.receipt.json'));
  assert.throws(()=>checkLink(other,questions[0][1],pin,index.scope.objectId),/Wrong question/);
  const wrong=join(c.tmp,'other-image.v5');
  const bytes=readFileSync(pack);
  bytes[bytes.length-1]^=1;
  writeFileSync(wrong,bytes);
  assert.throws(()=>cmd('verify',join(folder,'bounds.receipt.json'),wrong),/failed/);
  console.log('PASS   valid receipt in wrong slot rejected by host, altered image rejected by CLI');
}

async function recordOrRebuild(){
  const info=c.build();
  const {pin}=info;
  const pack=c.mount(info);
  mkdirSync(staged);
  const index={};
  copyFileSync(pack,join(staged,'skills.v5'));
  copyFileSync(info.policy,join(staged,'policy.json'));
  write(join(staged,'pin.json'),pin);
  await c.useServer(async(call,hello)=>{
    const status=await call('knolo_status'),verify=await call('knolo_verify');
    assert.equal(status.mounts.length,1);
    assert.equal(status.mounts[0].status,'ready');
    assert.equal(verify.results[0].valid,true);
    assert.equal(verify.results[0].byteSha256,pin.sha256);
    assert.equal(verify.results[0].stateRoot,pin.stateRoot);
    write(join(staged,'mount.json'),{protocol:hello.protocolVersion,server:hello.serverInfo,status,verify});
    for(const [id,query,title] of questions){
      const r=await call('knolo_search',{query,limit:5});
      assert.equal(r.hits.length,1,id);
      const {imageId,objectId,stateRoot,receiptId}=r.hits[0];
      assert.equal(stateRoot,pin.stateRoot);
      const result=await call('knolo_get',{imageId,objectId,stateRoot});
      assert.ok(result.content.startsWith('source: notes/'+id+'/SKILL.md\n'));
      assert.ok(result.content.includes(title));
      assert.equal(result.content.slice(result.content.indexOf('\n\n')+2).trim(),source(id));
      index[id]={query,objectId,path:'notes/'+id+'/SKILL.md',noteSha256:digest(join(c.tmp,'notes',id,'SKILL.md'))};
      const file=join(staged,id+'.receipt.json');
      c.run('cli','receipt','export',receiptId,'--config',c.config,'--redact','--out',file);
      const {v,cite}=checkPair(file,pack,id,index,pin);
      write(join(staged,id+'.verify.json'),v);
      write(join(staged,id+'.cite.json'),cite);
      console.log('PASS   '+id+'   search → get → export → verify → cite');
    }
  });
  write(join(staged,'index.json'),index);
  controls(pack,staged,pin,index);
  if(mode==='record'){
    // Refuse to overwrite any prior evidence. Move it aside deliberately to re-record.
    const {renameSync}=await import('node:fs');
    assert.ok(!existsSync(saved),'Evidence already exists');
    renameSync(staged,saved);
  } else {
    assert.deepEqual(pin,read(join(saved,'pin.json')));
    assert.deepEqual(index,read(join(saved,'index.json')));
    assert.deepEqual(read(info.policy),read(join(saved,'policy.json')));
    console.log('PASS   independent rebuild reproduced the image, roots, policy and all five source objects');
  }
}
function verifySaved(){
  const pin=read(join(saved,'pin.json')), index=read(join(saved,'index.json'));
  const pack=join(saved,'skills.v5');
  assert.equal(digest(pack),pin.sha256);
  c.run('cli','verify',pack);
  for(const [id] of questions){
    const file=join(saved,id+'.receipt.json');
    const {v,cite}=checkPair(file,pack,id,index,pin);
    assert.deepEqual(v,read(join(saved,id+'.verify.json')));
    assert.deepEqual(cite,read(join(saved,id+'.cite.json')));
    assert.deepEqual(read(file).policy,read(join(saved,'policy.json')));
    console.log('PASS   '+id+'   stored verify and cite outputs match');
  }
  controls(pack,saved,pin,index);
}
try{
  if(mode!=='record') verifySaved();
  if(mode!=='verify') await recordOrRebuild();
} finally {c.cleanup()}

