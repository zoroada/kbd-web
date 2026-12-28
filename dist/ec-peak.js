// GET custom ID 6 returns the selected key's averaged live ADC, int16 LE.
export async function readPeak(api,row,col){
 const a=await api.request(true,6,[row,col]);
 if(a[3]!==row||a[4]!==col)throw Error('单键测试响应位置不匹配');
 return new DataView(a.buffer,a.byteOffset,a.byteLength).getInt16(5,true);
}
export function openPeakTest({api,row,col,baseline,parent,make,notice,onSample=()=>{},onReset=()=>{},onSave,onPrevious,onNext,run=fn=>fn()}){
 const dialog=make('dialog',null,'ec-calibration-reminder ec-key-test-dialog');
 const head=make('div',null,'peak-head'),title=make('h3','单键 ADC 测试'),state=make('span',null,'peak-state');
 state.setAttribute('role','status');dialog.setAttribute('aria-label',title.textContent);
 head.append(title,make('span',`行 ${row} · 列 ${col}`,'peak-coordinate'),state);
 const metrics=make('div',null,'peak-metrics');
 const [live,maximum,base,gain]=['当前 ADC','最大 ADC','基准 ADC','最大增量'].map(name=>{
  const item=make('div'),number=make('strong','—');
  item.append(make('span',name),number);metrics.append(item);return number;
 });
 const meter=make('div',null,'peak-meter'),fill=make('div'),marker=make('i');
 meter.setAttribute('aria-hidden','true');meter.append(fill,marker);
 const percent=n=>Math.min(100,Math.max(0,n/1024*100))+'%';
 function showPeak(){
  base.textContent=baseline??'—';maximum.textContent=peak??'—';
  gain.textContent=peak===null||baseline==null?'—':peak-baseline;
  marker.hidden=peak===null;marker.style.left=percent(peak);
 }
 const hint=make('div','将按键按到底，可重复测试。测试期间请用鼠标停止或关闭。','peak-hint');
 const start=make('button','开始测试','primary'),stop=make('button','停止'),reset=make('button','清除最大值'),close=make('button','关闭');stop.disabled=true;reset.disabled=true;
 const previous=make('button','上一个按键'),next=make('button','下一个按键');previous.disabled=!onPrevious;next.disabled=!onNext;const controls=make('div',null,'peak-controls');const nav=make('div');nav.append(previous,next);controls.append(start,stop,reset,nav);
 const editRow=make('div',null,'peak-edit'),label=make('label','调整基准'),input=make('input'),save=make('button','保存基准','primary'),saveState=make('p',null,'muted');input.type='range';input.min=0;input.max=1000;input.step=1;input.value=baseline===undefined?0:Math.max(0,Math.min(1000,baseline));input.setAttribute('aria-label','基准 ADC');const output=make('output',input.value,'ec-baseline-output');input.oninput=()=>{output.textContent=input.value};label.append(input,output);editRow.append(label,save);saveState.setAttribute('role','status');
 head.append(close);dialog.append(head,metrics,meter,hint,controls,editRow,saveState);document.body.append(dialog);
 save.onclick=()=>run(async()=>{if(input.value==='')throw Error('请填写基准 ADC');const value=Number(input.value);if(!Number.isInteger(value)||value<0||value>1000)throw Error('基准范围为 0–1000');save.disabled=true;next.disabled=true;previous.disabled=true;try{const written=await api.key(row,col,value);baseline=written;onSave?.(written);saveState.textContent='基准写入指令已应答';showPeak()}catch(e){saveState.textContent='基准写入失败';throw e}finally{save.disabled=false;next.disabled=!onNext;previous.disabled=!onPrevious}});
 let active=false,closed=false,timer=null,pending=false,peak=null;
 // The test keyboard also sends HID events. Keep them away from focused controls.
 const guard=new AbortController();
 const blockTestKey=event=>{
  if(!active||closed||!dialog.open)return;
  event.preventDefault();
  event.stopImmediatePropagation();
 };
 for(const type of ['keydown','keypress','keyup']){
  window.addEventListener(type,blockTestKey,{capture:true,signal:guard.signal});
 }
 dialog.addEventListener('cancel',blockTestKey);
 const halted=()=>{active=false;state.classList.remove('live');clearTimeout(timer);stop.disabled=true;start.disabled=pending;reset.disabled=pending};
 const poll=async()=>{
  if(!active||closed||!dialog.open||!parent.isConnected||api.device.t.dead){halted();return}
  if(document.hidden||pending)return;
  pending=true;
  try{
   const current=await readPeak(api,row,col);
   if(closed||!active||!dialog.open)return;
   if(peak===null||current>peak){
    peak=current;
    onSample({current,peak});
    showPeak();
   }
   if(live.textContent!==String(current)){live.textContent=current;fill.style.width=percent(current)}
   if(state.textContent!=='测试中')state.textContent='测试中';
  }catch(e){
   if(closed||!active)return;
   halted();state.textContent='读取失败';hint.textContent='无法读取实时 ADC，请确认固件支持单键测试指令（ID 6）。';
   notice('单键 ADC 测试失败：'+e.message);
  }finally{
   pending=false;
   if(!closed){start.disabled=active;reset.disabled=false}
   if(active&&!closed&&dialog.open&&!document.hidden)timer=setTimeout(poll,100);
  }
 };
 const visibility=()=>{
  clearTimeout(timer);
  if(!document.hidden&&active&&!pending)poll();
 };
 document.addEventListener('visibilitychange',visibility);
 const defaultHint=hint.textContent;
 const begin=()=>{if(pending)return;hint.textContent=defaultHint;peak=null;showPeak();live.textContent='—';fill.style.width='0%';state.classList.add('live');onReset();active=true;start.disabled=true;stop.disabled=false;reset.disabled=true;state.textContent='正在读取…';poll()};
 previous.onclick=()=>{if(save.disabled||!onPrevious)return;closed=true;halted();dialog.close();onPrevious()};
 next.onclick=()=>{if(save.disabled||!onNext)return;closed=true;halted();dialog.close();onNext()};
 start.onclick=begin;reset.onclick=()=>{halted();begin()};stop.onclick=()=>{halted();state.textContent='已停止'};close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{closed=true;guard.abort();halted();document.removeEventListener('visibilitychange',visibility);dialog.remove()},{once:true});dialog.showModal();begin();stop.focus({focusVisible:false});
}
