// SPDX-License-Identifier: GPL-2.0-or-later
const hex=n=>'0x'+n.toString(16).toUpperCase().padStart(4,'0');
const layers={MO:'MOMENTARY',TO:'TO',DF:'DEF_LAYER',TG:'TOGGLE_LAYER',OSL:'ONE_SHOT_LAYER',TT:'LAYER_TAP_TOGGLE'};
export function keyCatalog({codes,label,layers:count,tapCount,macroCount,basicOnly}){
 const max=basicOnly?255:65535;
 const names=new Map(),wrappers=new Map();
 function add(name,n){
  if(Number.isInteger(n)&&n>=0&&n<=max)names.set(name.toUpperCase(),n);
 }
 for(const [name,n] of Object.entries(codes)){
  if(name.endsWith('(kc)')){
   if(!basicOnly)wrappers.set(name.slice(0,-4),n);
  }else add(name,n);
 }
 if(!basicOnly){
  for(const [prefix,suffix] of Object.entries(layers)){
   for(let i=0;i<count;i++)add(prefix+'('+i+')',codes['QK_'+suffix]+i);
  }
  for(let i=0;i<tapCount;i++)add('TD('+i+')',codes.QK_TAP_DANCE+i);
  for(let i=0;i<macroCount;i++)add('M'+i,codes.QK_MACRO+i);
 }
 const rows=Array.from(names,([name,code])=>({name,code,title:label(code).replace(/\s+/g,' ')}));
 const basic=rows.filter(row=>row.code<=255&&row.name.startsWith('KC_'));
 function resolve(raw){
  const q=raw.trim().toUpperCase();
  if(/^(?:0X[0-9A-F]{1,4}|[0-9]+)$/.test(q))return Number(q)<=max?Number(q):undefined;
  const match=q.match(/^([A-Z_]+)\((KC_\w+)\)$/);
  if(match&&wrappers.has(match[1])&&names.get(match[2])<=255)return wrappers.get(match[1])|names.get(match[2]);
  return names.get(q)??names.get('KC_'+q);
 }
 function search(raw){
  const q=raw.trim().toUpperCase();
  if(!q)return basic.slice(0,30);
  if(/^(0X|\d)/.test(q))return rows.filter(r=>r.code===resolve(q));
  const hits=[];
  for(const row of rows){
   const n=row.name,t=row.title.toUpperCase();
   const score=n===q?0:n==='KC_'+q?1:n.startsWith(q)?2:t===q?3:n.startsWith('KC_'+q)?4:n.includes(q)||t.includes(q)?5:9;
   if(score<9)hits.push({...row,score});
  }
  for(const [prefix,base] of wrappers){
   if(!q.includes('(')&&!prefix.startsWith(q))continue;
   for(const row of basic){
    const name=prefix+'('+row.name+')';
    if(name.startsWith(q))hits.push({name,code:base|row.code,title:prefix+' + '+row.title,score:name===q?0:6});
   }
  }
  return hits.sort((a,b)=>a.score-b.score).slice(0,60);
 }
 return {resolve,search,max};
}

export function openAnyKey(ctx,choose){
 const {resolve,search,max}=keyCatalog(ctx);
 const dialog=document.createElement('dialog');
 dialog.className='any-key';
 dialog.setAttribute('aria-labelledby','any-title');
 dialog.innerHTML=`<form>
  <h2 id="any-title">Any · 自定义键值</h2>
  <p>输入键名、十进制或十六进制数值（0–${max}）</p>
  <input autofocus autocomplete="off" spellcheck="false" aria-label="搜索或输入键值" role="combobox" aria-autocomplete="list" aria-controls="any-list" aria-expanded="true" placeholder="例如 KC_A、Enter、0x0004">
  <div id="any-list" role="listbox" aria-label="匹配的键码"></div>
  <output aria-live="polite"></output>
  <div class="actions"><button type="button">取消</button><button class="primary">应用键值</button></div>
 </form>`;
 const form=dialog.querySelector('form'),input=form.querySelector('input'),list=form.querySelector('#any-list');
 const output=form.querySelector('output'),apply=form.querySelector('.primary');
 let rows,index;
 function complete(i){
  input.value=rows[i].name;
  update();
  input.focus();
 }
 function highlight(i){
  if(index>=0)list.children[index].setAttribute('aria-selected','false');
  index=i;
  const item=list.children[i];
  item.setAttribute('aria-selected','true');
  input.setAttribute('aria-activedescendant',item.id);
  item.scrollIntoView({block:'nearest'});
 }
 function update(){
  rows=search(input.value);
  index=-1;
  input.removeAttribute('aria-activedescendant');
  list.replaceChildren();
  list.scrollTop=0;
  rows.forEach(({name,code,title},i)=>{
   const option=document.createElement('div');
   option.id='any-option-'+i;
   option.setAttribute('role','option');
   for(const value of [name,title,hex(code)]){
    const span=document.createElement('span');
    span.textContent=value;
    option.append(span);
   }
   option.onclick=()=>complete(i);
   list.append(option);
  });
  const code=resolve(input.value);
  if(!rows.length)list.textContent=code===undefined?'未找到匹配项，请检查键名或数值范围':'自定义数值';
  apply.disabled=code===undefined;
  output.textContent=code===undefined?'↑ ↓ 选择候选，Tab 补全，Esc 取消':ctx.label(code).replace(/\s+/g,' ')+'  ·  '+hex(code)+'  ·  '+code;
 }
 input.oninput=update;
 input.onkeydown=e=>{
  if(e.isComposing||!rows.length)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   highlight(e.key==='ArrowDown'?(index+1)%rows.length:index<=0?rows.length-1:index-1);
  }else if((e.key==='Tab'&&!e.shiftKey||e.key==='Enter')&&(index>=0||input.value.trim()&&resolve(input.value)===undefined)){
   e.preventDefault();
   complete(Math.max(0,index));
  }
 };
 form.querySelector('button').onclick=()=>dialog.close();
 form.onsubmit=e=>{
  e.preventDefault();
  const code=resolve(input.value);
  if(code===undefined)return;
  dialog.close();
  choose(code);
 };
 dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);
 dialog.showModal();
 update();
}
