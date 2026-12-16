// GET custom ID 6 returns the selected key's averaged live ADC, int16 LE.
export async function readPeak(api,row,col){
 const a=await api.request(true,6,[row,col]);
 if(a[3]!==row||a[4]!==col)throw Error('单键测试响应位置不匹配');
 return new DataView(a.buffer,a.byteOffset,a.byteLength).getInt16(5,true);
}
export function openPeakTest({api,row,col,baseline,parent,make,notice,onSample=()=>{},onReset=()=>{},onSave,onPrevious,onNext,run=fn=>fn()}){
 const dialog=make('dialog',null,'ec-calibration-reminder ec-key-test-dialog');
 const title=make('h3',`按键 ${row},${col} · 基准 ADC 与按下测试`),hint=make('p','已自动开始测试，请将此键按到底，可反复按压。测试记录最大值；下方可单独修改基准 ADC。'),values=make('p','当前 ADC：—　最大 ADC：—'),delta=make('p',`基准 ADC：${baseline??'—'}`),state=make('p',null,'muted');state.setAttribute('role','status');
 const start=make('button','开始测试','primary'),stop=make('button','停止'),reset=make('button','清除最大值'),close=make('button','关闭');stop.disabled=true;reset.disabled=true;
 const previous=make('button','上一个按键'),next=make('button','下一个按键');previous.disabled=!onPrevious;next.disabled=!onNext;const controls=make('div',null,'ec-key-edit-row');controls.append(start,stop,reset,previous,next);
 const editRow=make('div',null,'ec-key-edit-row'),label=make('label','基准 ADC'),input=make('input'),save=make('button','保存基准','primary'),saveState=make('p',null,'muted');input.type='range';input.min=0;input.max=1000;input.step=1;input.value=baseline===undefined?0:Math.max(0,Math.min(1000,baseline));input.setAttribute('aria-label','基准 ADC');const output=make('output',input.value,'ec-baseline-output');input.oninput=()=>{output.textContent=input.value};input.onkeydown=e=>{if(e.key!=='Tab')e.preventDefault()};label.append(input,output);editRow.append(label,save);saveState.setAttribute('role','status');
 const footer=make('div',null,'ec-key-test-footer');footer.append(close);dialog.append(title,hint,values,delta,state,controls,make('hr'),editRow,saveState,footer);document.body.append(dialog);
 save.onclick=()=>run(async()=>{if(input.value==='')throw Error('请填写基准 ADC');const value=Number(input.value);if(!Number.isInteger(value)||value<0||value>1000)throw Error('基准范围为 0–1000');save.disabled=true;next.disabled=true;previous.disabled=true;try{const written=await api.key(row,col,value);baseline=written;onSave?.(written);saveState.textContent='基准写入指令已应答';delta.textContent=`基准 ADC：${baseline}　最大增量：${peak===null?'—':peak-baseline}`}catch(e){saveState.textContent='基准写入失败';throw e}finally{save.disabled=false;next.disabled=!onNext;previous.disabled=!onPrevious}});
 let active=false,closed=false,timer=null,pending=false,peak=null;
 const halted=()=>{active=false;clearTimeout(timer);stop.disabled=true;start.disabled=pending;reset.disabled=pending};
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
    delta.textContent='基准 ADC：'+(baseline??'—')+'　最大增量：'+(baseline===undefined?'—':peak-baseline);
   }
   const text='当前 ADC：'+current+'　最大 ADC：'+peak;
   if(values.textContent!==text)values.textContent=text;
   if(state.textContent==='正在读取…')state.textContent='正在测试，请按压所选按键。';
  }catch(e){
   if(closed||!active)return;
   halted();state.textContent='无法读取实时 ADC，请确认固件已接入单键测试指令（ID 6）。';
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
 const begin=()=>{if(pending)return;peak=null;onReset();active=true;start.disabled=true;stop.disabled=false;reset.disabled=true;state.textContent='正在读取…';poll()};
 previous.onclick=()=>{if(save.disabled||!onPrevious)return;closed=true;halted();dialog.close();onPrevious()};
 next.onclick=()=>{if(save.disabled||!onNext)return;closed=true;halted();dialog.close();onNext()};
 start.onclick=begin;reset.onclick=()=>{halted();begin()};stop.onclick=()=>{halted();state.textContent='测试已停止，保留最大值。'};close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{closed=true;halted();document.removeEventListener('visibilitychange',visibility);dialog.remove()},{once:true});dialog.showModal();close.focus();begin();
}
