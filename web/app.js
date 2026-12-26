// SPDX-License-Identifier: Apache-2.0
const el=id=>document.getElementById(id);
let zh=document.documentElement.lang.startsWith('zh'),old=null;
const tr=(cn,en)=>zh?cn:en;
const num=x=>Number(x).toLocaleString('en-US');
const words={
print:['打印报告','Print report'],save:['保存输入','Save inputs'],eyebrow:['三组数据去重核算','Three-set coverage check'],
subtitle:['只需三组总数和两两重叠数。试着移动滑杆，看看同样的输入能产生哪些结果。','Use three totals and three pair counts. Move the slider to explore every possible outcome.'],
preset:['切换合成示例','Try a synthetic case'],counts:['输入汇总数','Input totals'],reset:['恢复示例','Reset example'],local:['无需名单。所有计算都在本机完成。','Only aggregates are needed. Calculations stay on this device.'],
scope:['统计口径','Counting rules'],aligned:['口径一致，交集包含三组共有项','Aligned, pairs include all three'],unconfirmed:['时间或统计口径未确认','Scope unconfirmed'],exclusive:['两两重叠不含三组共有项','Pairs exclude all three'],
scopeHint:['每组内部已去重，使用同一编号体系和统计窗口。零表示已确认没有重叠。','Use one ID system and time window. Deduplicate each list first. Enter zero only for a known zero.'],
target:['最低覆盖目标','Minimum target'],extra:['补充已核实的约束','Add confirmed constraints'],
tripleMin:['三组共有数下限','Triple minimum'],tripleMax:['三组共有数上限','Triple maximum'],cap:['总体规模上限','Population ceiling'],
capHint:['未知时留空。若已知确切共有数，上下限填同一个值。','Leave unknown values blank. For an exact triple, enter the same number twice.'],
claim:['待核实的去重总数','Reported total'],possible:['可能的去重总数','Attainable distinct totals'],
witness:['一种可行的分布','One possible allocation'],witnessHint:['七列互不重复。实心点标出该列属于哪些组。','Each column counts a distinct group. Filled dots show which lists it belongs to.'],
slider:['三组共有数','Common to all three'],method:['怎么算出范围和结论','How the range and decision are calculated'],
proof:['查看五条规则与 Knolo 检索凭据','Inspect the five rules and their Knolo receipts'],
proofHint:['下面是随包保存的英文规则和验证输出。查询重放验证检索链路。输入真实性和本页计算需另外核对。','These are stored verification outputs for the published-format image. Replay checks retrieval integrity. Validate inputs and arithmetic separately.'],
footer:['仅使用本地数据。示例均为合成数据。','Local processing only. All examples use synthetic data.']
};
const spec={
 border:['目标两侧都可行','On the boundary'],enough:['达到最低目标','Target guaranteed'],ceiling:['总体上限不足','Population ceiling'],conflict:['汇总数相互矛盾','Conflicting reports'],check:['统计口径待确认','Check the scope'],exact:['唯一确定的结果','An exact answer'],exclusive:['交集统计不一致','Exclusive pairs'],narrow:['只差一项','One apart'],custom:['自定义输入','Custom inputs']
};
const statuses={met:['确认达标','Target met'],missed:['确认未达标','Below target'],unknown:['尚不能确定','Undecided'],clarify:['需核对口径','Check scope'],impossible:['数据矛盾','Inconsistent'],invalid:['请检查输入','Check inputs']};
const around={zero:['非负约束','Nonnegativity'],aOnly:['只在 A 中','A only'],bOnly:['只在 B 中','B only'],cOnly:['只在 C 中','C only'],abOnly:['A 与 B 交集','A ∩ B'],acOnly:['A 与 C 交集','A ∩ C'],bcOnly:['B 与 C 交集','B ∩ C'],cap:words.cap,tripleMin:words.tripleMin,tripleMax:words.tripleMax};
function word(x){return x[zh?0:1]}
function say(id,value){el(id).textContent=value}
function node(tag,text,cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;return n}
let preset='border';
function locale(){
  document.documentElement.lang=tr('zh-CN','en');
  document.title=tr('三组数据去重核算','Distinct coverage')+' · Overlap Witness';
  document.querySelectorAll('[data-t]').forEach(n=>n.textContent=word(words[n.dataset.t]));
  say('language',tr('English','中文'));
  el('preset').replaceChildren(...Object.entries(spec).map(([id,labels])=>{const opt=node('option',word(labels));opt.value=id;opt.disabled=id==='custom';return opt}));
  el('preset').value=preset;
  const info=el('evidence');info.replaceChildren();
  info.append(node('p','SHA-256  '+evidence.pin.sha256),node('p','stateRoot  '+evidence.pin.stateRoot));
  for (const [id,detail] of Object.entries(evidence.notes)){
    const item=node('details','');
    item.append(node('summary',detail.verify.receiptId.slice(0,8)+'  ·  '+detail.query),node('p',detail.note),node('pre',JSON.stringify({verify:detail.verify,cite:detail.cite},null,2)));
    info.append(item);
  }
}
function loadCase(name){
  const data=scenarios.find(([id])=>id===name)[1];preset=name;el('preset').value=preset;
  for(const k of [...REQUIRED,...OPTIONAL,'scope'])el(k).value=data[k]??'';
  el('claim').value=name==='border'?'100':'';
  el('additional').open=OPTIONAL.some(k=>data[k]!==undefined);
  old=null;render(true);
}
function asCount(input,max=LIMIT){
  const raw=input.value.trim();
  const valid=/^[0-9]+$/.test(raw)&&Number(raw)<=max;
  input.setAttribute('aria-invalid',String(!valid));input.classList.toggle('long',raw.length>6);
  return valid?Number(raw):null;
}
function explain(x,r){
  const n=num(x.target);
  if (r.status==='clarify') return x.scope==='exclusive'
    ? tr('请确认三组共有数，再把它分别加回三项“仅两组重叠”数据。','Confirm the triple, then add it back once to each exclusive pair before entering the counts.')
    :tr('先核实对象、编号、去重方式与时间范围是否一致。','Confirm the entity, identifiers, deduplication rules and reporting window first.');
  if (r.status==='impossible') return tr('三组共有数必须同时 ≥ '+num(r.bounds.lo)+' 和 ≤ '+num(r.bounds.hi)+'。没有符合条件的分布。','The common count must be both at least '+num(r.bounds.lo)+' and at most '+num(r.bounds.hi)+'. No allocation fits.');
  if (r.status==='met')return tr('至少覆盖 '+num(r.low.unique)+' 项，达到目标 '+n+'。','Even the minimum of '+num(r.low.unique)+' meets the target of '+n+'.');
  if (r.status==='missed')return tr('最多覆盖 '+num(r.high.unique)+' 项，距目标还差 '+num(x.target-r.high.unique)+' 项或更多。','At most '+num(r.high.unique)+' can be covered. The shortfall is at least '+num(x.target-r.high.unique)+'.');
  return tr('要确认是否达到 '+n+' 项，只需再问一个问题。三组共同包含的记录是否至少有 '+num(r.cut)+' 项？','To settle the target of '+n+', ask one question. Are at least '+num(r.cut)+' cases in all three sets?');
}
function claim(){
  const c=el('claim');c.removeAttribute('aria-invalid');
  if(!old?.r.low||!c.value.trim()){say('claimResult',tr('可选。待核实的总数不会影响计算范围。','Optional. This claim never constrains the range.'));return}
  const n=asCount(c,3*LIMIT);
  if(n===null){say('claimResult',tr('请输入 0 到 3 万亿之间的整数。','Use a whole number from 0 to 3 trillion.'));return}
  const z=assessClaim(old.x,n);
  const msg=z.status==='contradicted'?tr('与汇总矛盾。需要三组共有 '+num(z.requiredTriple)+' 项，超出可行范围。','Contradicted. A triple of '+num(z.requiredTriple)+' is outside the feasible range.'):z.status==='forced'?tr('这是唯一可能的去重总数。','Forced. This is the only possible total.'):tr('此总数可能成立，前提是三组共有 '+num(z.witness.t)+' 项。','Compatible with '+num(z.witness.t)+' in all three. Other totals also fit.');
  say('claimResult',msg);
}
function draw(){
  if(!old?.r.low)return;
  const {x,r}=old;
  const t=Number(el('t').value);
  const w=buildWitness(x,t), q=reconstruct(w.counts);
  const meets=q.unique>=x.target;
  say('amount',num(t));say('limits',num(r.bounds.lo)+' – '+num(r.bounds.hi));
  say('worldTotal',tr('情形 ', 'Example ')+num(q.unique)+'  ·  '+(meets?tr('达标','Meets target'):tr('低于目标','Below target')));el('worldTotal').dataset.type=meets?'met':'missed';
  const diagram=el('diagram');diagram.replaceChildren();
  const max=Math.max(1,...Object.values(r.low.counts),...Object.values(r.high.counts));
  diagram.classList.toggle('large',max>=100000);
  const tags=['A','B','C','AB','AC','BC','ABC'];
  for(let j=-1;j<tags.length;j++){
    const ids=tags[j]??'';
    const c=node('div','','col '+(ids.length===3?'all':ids.length===2?'pair':''));
    const n=j<0?0:w.counts[ATOMS[j]];
    const p=node('div',j<0?'':num(n),'pillar');
    const bar=node('i','');bar.style.height=(n?Math.max(1,74*n/max):0)+'px';p.append(bar);c.append(p);
    const matrix=node('div','','circles');
    for(const k of 'ABC')matrix.append(j<0?node('b',k):node('i','',ids.includes(k)?'on':''));
    if(ids.length>1){
      const link=node('span','');const id0='ABC'.indexOf(ids[0]);link.style.top=(17+21*id0)+'px';link.style.height=((('ABC'.indexOf(ids.at(-1)))-id0)*21)+'px';matrix.append(link);
    }
    const label=j<0?'':ids.length===3?'ABC':tr('仅 '+ids,ids+' only');
    if(ids)c.setAttribute('aria-label',label+' '+num(n));
    c.append(matrix,node('div',label,'cellLabel'));diagram.append(c);
  }
  const verify=el('recalc');verify.replaceChildren(node('b',tr('反算核对','Rebuilt totals')));
  for(const k of ['a','b','c','ab','ac','bc']) verify.append(node('span',k.toUpperCase()+' '+num(q[k])));
  for(const button of el('jump').children)button.setAttribute('aria-pressed',String(Number(button.dataset.triple)===t));
  el('t').setAttribute('aria-valuetext',num(t)+' / '+num(q.unique));
}
function render(fresh=false){
  const x={scope:el('scope').value};
  let ok=true;
  for (const k of [...REQUIRED,...OPTIONAL]) {
    const input=el(k);
    if(OPTIONAL.includes(k)&&input.value.trim()===''){input.removeAttribute('aria-invalid');continue}
    x[k]=asCount(input);if(x[k]===null)ok=false;
  }
  const n=x.target==null?'…':num(x.target);
  say('question',tr('三组数据去重后能达到 '+n+' 项吗？','Do the three sets cover at least '+n+' cases?'));
  el('save').disabled=!ok;el('print').disabled=!ok;
  const oldT=Number(el('t').value);
  const r=ok?solve(x):{status:'invalid'};
  old=ok?{r,x}:null;
  const active=!!r.low;
  el('viz').hidden=!active;el('hold').hidden=active;
  const status=word(statuses[r.status]);
  el('status').dataset.type=r.status;say('status',status);
  const label=active?(r.low.unique===r.high.unique?num(r.low.unique):num(r.low.unique)+' – '+num(r.high.unique)):'—';
  say('rangeValue',label);el('rangeValue').classList.toggle('long',label.length>13);
  const message=ok?explain(x,r):tr('必填项不能留空。请输入 0 到 1 万亿的整数，不加千分位。','Fill every required field with a whole number from 0 to 1 trillion, without separators.');
  say('explain',message);
  let method=tr('设 t 为三组共有数。先将三组总数相加，减去三个两两交集，再加回 t。七个互斥区域都必须非负。','Let t be the count in all three. Add the three set sizes, subtract the three inclusive pairs, then add t back. All seven cells must be nonnegative.');
  if(r.bounds)method+=' '+tr('基础值为 ','The base is ')+num(r.base)+tr('。约束下限的因素为 ','. The lower limit follows from ')+r.bounds.from.map(k=>word(around[k])).join(', ')+' (t ≥ '+num(r.bounds.lo)+')'+tr('，约束上限的因素为 ','. The upper limit follows from ')+r.bounds.to.map(k=>word(around[k])).join(', ')+' (t ≤ '+num(r.bounds.hi)+')'+tr('。','.');
  say('math',method);
  if(!active){
    say('hold',r.bounds?tr('请先检查这些约束是否对应同一批数据。','Recheck the following constraints against the same snapshot. ')+ ' '+r.bounds.from.concat(r.bounds.to).map(k=>word(around[k])).join(' / '):tr('口径和必填数字确认后才计算覆盖范围。','Coverage is withheld until the counts and definitions are confirmed.'));
    claim();return;
  }
  const {lo,hi}=r.bounds;
  el('t').min=lo;el('t').max=hi;el('t').disabled=lo===hi;
  el('t').value=fresh?(r.boundary?r.cut-1:lo):Math.max(lo,Math.min(hi,oldT));
  if (el('t').valueAsNumber < lo || el('t').valueAsNumber > hi) el('t').value=String(lo);
  const jump=el('jump');jump.replaceChildren();
  const steps=[[lo,tr('最少','Minimum')]];
  if(r.boundary)steps.push([r.cut-1,tr('差 1 项','One short')],[r.cut,tr('刚好达标','Exact target')]);
  steps.push([hi,tr('最多','Maximum')]);
  const set=new Set();
  for(const [v,label] of steps) {
    if(set.has(v))continue;set.add(v);
    const btn=node('button',label+' · '+num(v+r.base));btn.dataset.triple=v;btn.onclick=()=>{el('t').value=v;draw()};jump.append(btn);
  }
  draw();claim();
}
el('language').onclick=()=>{zh=!zh;locale();render()};
el('reset').onclick=()=>loadCase('border');
el('preset').onchange=e=>loadCase(e.target.value);
el('print').onclick=()=>{const state=el('method').open;el('method').open=true;window.print();el('method').open=state};
el('save').onclick=()=>{
  if(!old)return;
  const anchor=document.createElement('a');
  const url=URL.createObjectURL(new Blob([JSON.stringify(old.x,null,2)+'\n'],{type:'application/json'}));
  anchor.href=url;anchor.download='counts.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
};
for (const k of [...REQUIRED,...OPTIONAL,'scope']) el(k).oninput=()=>{preset='custom';el('preset').value=preset;render()};
el('claim').oninput=claim;
el('t').oninput=draw;
locale();loadCase('border');

