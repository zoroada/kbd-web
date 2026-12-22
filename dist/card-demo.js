const titles={custom:'自定义',macro:'宏',tap:'Tap Dance',combo:'组合键',override:'按键覆盖',repeat:'替代重复键'};
const gestures=['短按','长按','双击','短按后长按'];
const mods=mask=>['左 Ctrl','左 Shift','左 Alt','左 GUI','右 Ctrl','右 Shift','右 Alt','右 GUI'].filter((_,i)=>mask&(1<<i));

export function describeCard(type,v,format){
 const key=n=>n?format(n).replaceAll('\n',' ')||'—':'—';
 const configured=v.slice(0,{tap:4,combo:5,override:2,repeat:2}[type]).some(Boolean);
 let lines=[],inputs,outputs,enabled=true,note='';
 if(type==='tap'){
  inputs=gestures;
  outputs=configured?v.slice(0,4).map(key):['A','Shift','Esc','Ctrl'];
  if(configured){
   note=v[4]+' ms';
   lines=outputs.map((value,i)=>['Tap','Hold','Double','Tap-Hold'][i]+'  '+value).concat(note);
  }
 }else if(type==='combo'){
  inputs=configured?v.slice(0,4).filter(Boolean).map(key):['J','K'];
  outputs=[configured?key(v[4]):'Esc'];
  if(configured)lines=[inputs.join(' + '),'→ '+outputs[0]];
 }else{
  const override=type==='override';
  enabled=!configured||!!(override?v[6]&128:v[3]&8);
  const pair=configured?[key(v[0]),key(v[1])]:override?['退格','Delete']:['←','→'];
  inputs=override?[...(configured?mods(v[3]):['Shift']),pair[0]]:[pair[0],'替代重复键'];
  outputs=[pair[1]];
  if(configured){
   lines=[(override?'T':'K')+'  '+pair[0],(override?'R':'A')+'  '+pair[1],enabled?'已启用':'未启用'];
   if(override){
    const layers=Array.from({length:16},(_,i)=>i).filter(i=>v[2]&(1<<i));
    note=layers.length===16?'全部图层':layers.length?'层 '+layers.join('、'):'无生效图层';
    if(v[4])note+=' · 排除 '+mods(v[4]).join('、');
   }else if(v[3]&2)note='双向替代';
  }
 }
 const modifiers=mask=>mods(mask).join(' + ')||'无';
 let fields;
 if(type==='tap'){
  fields=gestures.map((label,i)=>[label,outputs[i]]);
  fields.push(['判定时间',configured?note:'200 ms']);
 }else if(type==='combo'){
  fields=Array.from({length:4},(_,i)=>['输入键 '+(i+1),configured?key(v[i]):inputs[i]||'—']);
  fields.push(['输出键',outputs[0]]);
 }else{
  const override=type==='override';
  const options=override?['按下触发键','按下必需修饰键','松开排除修饰键','任一修饰键','停用后不重发原键','按其他键时保持']:['默认替代','双向替代','忽略左右侧'];
  const bits=configured?v[override?6:3]:override?1:0;
  fields=[['启用',enabled?'是':'否']];
  if(override){
   fields.push(['生效层',configured?note.split(' · ')[0]:'全部图层'],['触发键',inputs.at(-1)],
    ['必需修饰键',configured?modifiers(v[3]):'左 Shift'],['排除修饰键',configured?modifiers(v[4]):'无'],
    ['抑制修饰键',configured?modifiers(v[5]):'左 Shift'],['替换键',outputs[0]]);
  }else fields.push(['原按键',inputs[0]],['替代按键',outputs[0]],['允许修饰键',configured?modifiers(v[2]):'无']);
  fields.push(['选项',options.filter((_,i)=>bits&(1<<i)).join('、')||'无']);
 }
 return {lines,demo:{type,inputs,outputs,note,fields,configured,status:!configured?'示例 · 尚未配置':enabled?'配置预览':'配置预览 · 未启用'}};
}

export function cardDemo({type,inputs,outputs,note,status,frames}){
 const root=document.createElement('div');
 root.className='card-demo '+type;
 function add(parent,tag,text){
  const el=document.createElement(tag);
  el.textContent=text;
  parent.append(el);
  return el;
 }
 add(root,'strong',titles[type]+' · '+status);
 if(type==='macro'){playMacro(root,frames);return root}
 if(type==='tap'){
  const grid=add(root,'div','');
  grid.className='tap-hold-demo';
  inputs.forEach((gesture,i)=>{
   const cell=add(grid,'div','');
   add(cell,'kbd',gesture);
   add(cell,'b',outputs[i]);
  });
 }else{
  add(root,'span',{custom:'按下自定义键',combo:'同时按下',override:'满足条件时按下',repeat:'先输入，再按替代重复键'}[type]);
  const row=add(root,'div','');
  row.className='card-sequence';
  inputs.forEach((key,i)=>{
   if(i)add(row,'span',type==='repeat'?'→':'+');
   add(row,'kbd',key);
  });
  add(root,'b',(type==='custom'?'':type==='override'?'替换为 ':'输出 ')+outputs[0]);
 }
 if(note)add(root,'small',note);
 return root;
}

export function settingsPreview({fields,configured},name){
 const panel=document.createElement('div');
 panel.className='card-settings';
 const title=document.createElement('strong');
 title.textContent=(configured?'当前设置':'示例设置')+' · '+name;
 panel.append(title);
 for(const [label,value] of fields){
  const term=document.createElement('span'),setting=document.createElement('b');
  term.textContent=label;
  setting.textContent=value;
  panel.append(term,setting);
 }
 return panel;
}

export function customDemo(user){
 const name=user.label.replace(/\s+/g,' ').trim();
 const id=name.toUpperCase().replaceAll('-','_');
 const channel=id.match(/^(BLE|24G)_([123])$/);
 const known={U_O_W:'USB 有线 ↔ 无线',KB_SLP:'进入休眠',KB_OFF:'关机',PRT_BAT:'输出电量（示例 80%）'};
 const supplied=user.description&&user.description!==user.id&&user.description!==name;
 const result=channel?(channel[1]==='BLE'?'蓝牙':'2.4G')+' 通道 '+channel[2]:known[id];
 const fields=[['按键',name],['编号',user.id],['键值','0x'+user.code.toString(16).padStart(4,'0')]];
 if(supplied)fields.push(['固件说明',user.description]);
 return {type:'custom',configured:true,status:'按键演示',fields,inputs:[name],
  outputs:[result|| (supplied?user.description:'执行固件定义的动作')]};
}

export function describeMacro(actions,index,format,editing=false){
 const configured=actions.length>0;
 const steps=configured?actions:[{type:'text',value:'Hello'},{type:'delay',value:300},{type:'tap',value:40}];
 const names={text:'输入文本',down:'按下',up:'松开',tap:'轻点',delay:'等待'};
 const frames=steps.map(({type,value})=>{
  const text=type==='text'?String(value):type==='delay'?value+' ms':format(Number(value)).replace(/\s+/g,' ');
  return [names[type],text||'—',type];
 });
 const fields=frames.slice(0,6).map(([action,text],i)=>[(i+1)+' · '+action,text]);
 if(frames.length>6)fields.push(['共 '+frames.length+' 步','仅列出前 6 步']);
 return {lines:configured?frames.map(([action,text])=>action+'  '+text):[],
  demo:{type:'macro',configured,frames,fields,status:'M'+index+' · '+(configured?(editing?'编辑预览':'动作预览'):'示例 · 尚未配置')}};
}

function playMacro(root,frames){
 const row=document.createElement('div');
 row.className='macro-playback';
 row.innerHTML='<span></span><kbd></kbd>';
 root.append(row);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(i){
  const [action,text,type]=frames[i];
  row.firstChild.textContent=(i+1)+' / '+frames.length+'　'+action;
  const key=row.lastChild;
  key.textContent=text;
  key.className=type;
  if(reduced)return;
  if(type!=='delay')key.animate([{transform:'translateY(0)'},{transform:'translateY(3px)'},{transform:'translateY(0)'}],{duration:380,direction:type==='up'?'reverse':'normal'});
  if(frames.length>1)setTimeout(()=>{
   if(root.isConnected&&!root.closest('[hidden],dialog:not([open])'))draw((i+1)%frames.length);
  },1100);
 }
 draw(0);
}
