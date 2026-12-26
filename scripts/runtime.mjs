// SPDX-License-Identifier: Apache-2.0
// Only fixed CLI verbs on local files. All subprocesses use isolated homes.
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,copyFileSync,realpathSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { dirname,join,basename,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import {questions} from '../src/questions.mjs';

export const root=realpathSync(join(dirname(fileURLToPath(import.meta.url)),'..'));
export const read=p=>JSON.parse(readFileSync(p,'utf8'));
export const write=(p,x)=>writeFileSync(p,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
export const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const bins=Object.fromEntries(['cli','box','mcp'].map(k=>[k,join(root,'node_modules','@knolo',k,'bin',k==='cli'?'knolo.mjs':'knolo-'+k+'.mjs')]));

export function context() {
  const tmp=mkdtempSync(join(root,'.run-'));
  const home=join(tmp,'home');
  const audit=join(tmp,'audit');
  const config=join(tmp,'receiver.json');
  const built=join(tmp,'built');
  const release=join(tmp,'release');
  const notes=join(tmp,'notes');
  for(const folder of [home,audit,built,release,notes]) mkdirSync(folder);
  const env={HOME:home,USERPROFILE:home,GROK_HOME:join(home,'grok'),TMPDIR:tmp,TMP:tmp,TEMP:tmp,NO_COLOR:'1'};
  for(const k of ['SystemRoot','WINDIR','PATH','LANG','PATHEXT','ComSpec']) if(process.env[k]) env[k]=process.env[k];
  function cleanup(){
    const real=realpathSync(tmp);
    if (dirname(real)!==root || !/^\.run-[A-Za-z0-9]+$/.test(basename(real))) throw new Error('Unexpected scratch path');
    rmSync(real,{recursive:true,force:false,maxRetries:3});
  }
  function run(tool,...args) {
    const proc=spawnSync(process.execPath,[bins[tool],...args],{cwd:tmp,env,encoding:'utf8',timeout:30000,windowsHide:true,maxBuffer:4e6});
    if(proc.error) throw proc.error;
    if(proc.status!==0) throw new Error([tool,...args.slice(0,2),'failed',proc.stderr,proc.stdout].join(' '));
    return proc.stdout.trim();
  }
  function build(){
    // Copy exactly the five committed public notes, irrespective of the current home.
    for (const [id] of questions) {
      mkdirSync(join(notes,id));
      const source=readFileSync(join(root,'notes',id,'SKILL.md'),'utf8').replace(/\r\n/g,'\n');
      writeFileSync(join(notes,id,'SKILL.md'),source);
    }
    const cfg=join(tmp,'box.json');
    write(cfg,{output:built,grokHome:env.GROK_HOME,agents:['publisher'],agentId:'publisher',autoRebuild:false,
      scopes:{skills:{roots:[notes]},files:{roots:[]},memory:{roots:[]},transcripts:{roots:[]}}});
    run('box','build','--config',cfg);
    run('box','verify','--strict','--config',cfg);
    run('box','export','--config',cfg,'--out',release,'--scope','skills','--license','Apache-2.0');
    const info=read(join(built,'pins.json'));
    assert.deepEqual(Object.keys(info.scopes),['skills']);
    const {sha256,stateRoot}=info.scopes.skills;
    const image=join(release,'skills.v5');
    assert.equal(digest(image),sha256);
    assert.equal(digest(join(built,'skills.v5')),sha256);
    const policy=join(tmp,'policy.json');
    copyFileSync(join(built,'policy.json'),policy);
    run('cli','verify',image);
    return {image,policy,pin:{sha256,stateRoot}};
  }
  function mount({image,policy,pin}){
    const copy=join(tmp,'receiver.v5');
    copyFileSync(image,copy);
    run('cli','mount','add','sha256:'+pin.sha256,'--path',copy,'--policy',policy,'--config',config,
      '--id','skills','--agent','reviewer','--audit-dir',audit);
    return copy;
  }
  async function useServer(fn){
    const child=spawn(process.execPath,[bins.mcp,'--config',config],{stdio:['pipe','pipe','pipe'],cwd:tmp,env,windowsHide:true});
    let lastError='',id=0;
    const pending=new Map();
    child.stderr.setEncoding('utf8').on('data',s=>{lastError=(lastError+s).slice(-1300)});
    const stopped=new Promise(resolve=>{
      child.once('error',e=>{lastError=String(e)});
      child.once('close',code=>{
        for (const p of pending.values()) p.reject(new Error('MCP stopped: '+lastError));
        resolve(code);
      });
    });
    const rl=createInterface({input:child.stdout,crlfDelay:Infinity});
    rl.on('line',line=>{
      let obj;
      try{obj=JSON.parse(line)}catch{lastError='Unexpected stdout';child.kill();return}
      const task=pending.get(obj.id);
      if(!task) return;
      if(obj.error) task.reject(new Error(JSON.stringify(obj.error)));
      else task.resolve(obj.result);
    });
    const send=obj=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...obj})+'\n');
    const rpc=(method,params)=>{
      const req=++id;
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{pending.delete(req);reject(new Error(method+' timeout '+lastError))},15000);
        const finish=handler=>value=>{clearTimeout(timer);pending.delete(req);handler(value)};
        pending.set(req,{resolve:finish(resolve),reject:finish(reject)});
        send({id:req,method,params});
      });
    };
    const call=async(name,args={})=>{
      const r=await rpc('tools/call',{name,arguments:args});
      if(r.isError) throw new Error(name+' '+r.content[0].text);
      return r.structuredContent??JSON.parse(r.content[0].text);
    };
    try{
      const hello=await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'overlap-witness',version:'1.0.0'}});
      send({method:'notifications/initialized',params:{}});
      const tools=(await rpc('tools/list',{})).tools.map(t=>t.name);
      for(const tool of ['knolo_status','knolo_verify','knolo_search','knolo_get']) assert.ok(tools.includes(tool));
      return await fn(call,hello);
    } finally {
      child.stdin.end();
      const kill=setTimeout(()=>child.kill(),3000);
      await stopped; clearTimeout(kill); rl.close();
    }
  }
  return {tmp,config,audit,build,mount,useServer,run,cleanup};
}

