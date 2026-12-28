const names={down:'按下',up:'释放',tap:'轻点',text:'文本',delay:'延时'};
export function timeline(root,steps,format,selected=-1,choose){
 const frag=document.createDocumentFragment();
 const make=(tag,cls,text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
 function item(i){
  const a=steps[i],gap=a.type==='delay';
  const n=make(choose?'button':'span','mt-item '+(gap?'mt-gap':'mt-key')+(selected===i?' mt-current':''));
  const text=gap?a.value+' ms':a.type==='text'?a.value||'输入文本':format(a.value);
  n.title=(i+1)+' · '+names[a.type]+' '+text;
  n.setAttribute('aria-label',n.title);
  if(choose){n.type='button';n.onclick=()=>choose(i);n.setAttribute('aria-pressed',String(i===selected))}
  n.append(make('span','mt-caption',text));
  if(!gap){
   const icons=make('span','mt-icons');
   if(a.type!=='up')icons.append(make('span','mt-down','▼'));
   if(a.type!=='down')icons.append(make('span','mt-up','▲'));
   n.append(icons);
  }
  return n;
 }
 for(let i=0;i<steps.length;i++){
  const unit=make('div','mt-unit');
  if(steps[i].type==='delay'){
   unit.append(item(i));
   if(steps[i+1]&&steps[i+1].type!=='delay')unit.append(item(++i));
  }else{
   if(i)unit.append(make('span','mt-link'));
   unit.append(item(i));
  }
  frag.append(unit);
 }
 if(!steps.length)frag.append(make('span','mt-empty',choose?'点击「录制按键」或「添加动作」开始编辑':'等待按键…'));
 root.replaceChildren(frag);
}
