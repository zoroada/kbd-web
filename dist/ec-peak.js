import {adcWave} from './adc-wave.js?v=5';
let sampleInterval=100;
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
 const canvas=make('canvas',null,'adc-wave');
 const wave=adcWave(canvas);
 const tools=make('div',null,'wave-tools'),pan=make('input');
 pan.type='range';pan.min=0;pan.step=1;pan.setAttribute('aria-label','查看波形时间段');
 const zooms=[1,2,5,10];
 let scale=1,drag=null;
 function move(ms){
  pan.value=ms;
  wave.view(scale,Number(pan.max)-Number(pan.value),baseline);
 }
 function zoom(next){
  const center=scale===1?5000:Number(pan.value)+2500/scale;
  scale=next;
  pan.max=5000-5000/scale;
  pan.disabled=scale===1;
  tools.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(zooms[i]===scale)));
  canvas.classList.toggle('pannable',scale>1);
  move(next===1?0:center-2500/scale);
 }
 for(const n of zooms){
  const b=make('button',n+'×');
  b.onclick=()=>zoom(n);
  tools.append(b);
 }
 tools.append(pan);
 pan.oninput=()=>move(pan.value);
 canvas.onpointerdown=e=>{
  if(scale===1)return;
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,start:Number(pan.value)};
 };
 canvas.onpointermove=e=>{
  if(drag&&canvas.hasPointerCapture(e.pointerId))
   move(drag.start+(drag.x-e.clientX)*5000/scale/(canvas.clientWidth-70));
 };
 canvas.onlostpointercapture=()=>{drag=null};
 const resize=new ResizeObserver(()=>wave.draw(baseline));
 resize.observe(canvas);
 const hint=make('div','将按键按到底，可重复测试。测试期间请用鼠标暂停或关闭。','peak-hint');
 const start=make('button','开始测试','primary'),stop=make('button','暂停'),reset=make('button','清除最大值'),close=make('button','关闭');stop.disabled=true;reset.disabled=true;
 const previous=make('button','上一个按键'),next=make('button','下一个按键');previous.disabled=!onPrevious;next.disabled=!onNext;const controls=make('div',null,'peak-controls');const nav=make('div');nav.append(previous,next);controls.append(start,stop,reset,nav);
 const editRow=make('div',null,'peak-edit'),label=make('label','调整基准'),input=make('input'),save=make('button','保存基准','primary'),saveState=make('p',null,'muted');input.type='range';input.min=0;input.max=1000;input.step=1;input.value=baseline===undefined?0:Math.max(0,Math.min(1000,baseline));input.setAttribute('aria-label','基准 ADC');const output=make('output',input.value,'ec-baseline-output');input.oninput=()=>{output.textContent=input.value};label.append(input,output);editRow.append(label,save);saveState.setAttribute('role','status');
 const rate=make('label','采样周期','peak-rate'),period=make('select');
 for(const ms of [25,50,100,200,500]){
  const option=make('option',ms+' ms');
  option.value=ms;
  period.append(option);
 }
 period.value=sampleInterval;
 rate.append(period);
 head.insertBefore(rate,state);
 head.append(close);dialog.append(head,metrics,meter,canvas,tools,hint,controls,editRow,saveState);document.body.append(dialog);
 save.onclick=()=>run(async()=>{if(input.value==='')throw Error('请填写基准 ADC');const value=Number(input.value);if(!Number.isInteger(value)||value<0||value>1000)throw Error('基准范围为 0–1000');save.disabled=true;next.disabled=true;previous.disabled=true;try{const written=await api.key(row,col,value);baseline=written;wave.draw(baseline);onSave?.(written);saveState.textContent='基准写入指令已应答';showPeak()}catch(e){saveState.textContent='基准写入失败';throw e}finally{save.disabled=false;next.disabled=!onNext;previous.disabled=!onPrevious}});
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
 period.onchange=()=>{
  sampleInterval=Number(period.value);
  if(active&&!pending&&!closed&&!document.hidden){
   clearTimeout(timer);
   timer=setTimeout(poll,sampleInterval);
  }
 };
 let frame=null;
 const poll=async()=>{
  if(!active||closed||!dialog.open||!parent.isConnected||api.device.t.dead){halted();return}
  if(document.hidden||pending)return;
  const started=performance.now();
  pending=true;
  try{
   const current=await readPeak(api,row,col);
   if(closed||!active||!dialog.open)return;
   wave.sample(current,sampleInterval);
   frame??=requestAnimationFrame(()=>{frame=null;wave.draw(baseline)});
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
   if(active&&!closed&&dialog.open&&!document.hidden)timer=setTimeout(poll,Math.max(0,sampleInterval-(performance.now()-started)));
  }
 };
 const visibility=()=>{
  clearTimeout(timer);
  if(!document.hidden&&active&&!pending)poll();
 };
 document.addEventListener('visibilitychange',visibility);
 const defaultHint=hint.textContent;
 let paused=false;
 const begin=()=>{
  if(pending)return;
  tools.hidden=true;zoom(1);hint.textContent=defaultHint;
  if(!paused){
   peak=null;wave.reset(baseline);showPeak();live.textContent='—';fill.style.width='0%';onReset();
  }
  paused=false;start.textContent='开始测试';
  state.classList.add('live');active=true;start.disabled=true;stop.disabled=false;reset.disabled=true;state.textContent='正在读取…';poll()};
 previous.onclick=()=>{if(save.disabled||!onPrevious)return;closed=true;halted();dialog.close();onPrevious()};
 next.onclick=()=>{if(save.disabled||!onNext)return;closed=true;halted();dialog.close();onNext()};
 start.onclick=begin;reset.onclick=()=>{paused=false;halted();begin()};
 stop.onclick=()=>{
  halted();paused=true;state.textContent='已暂停';start.textContent='继续测试';
  tools.hidden=false;zoom(1);
  hint.textContent='选择放大倍数后，拖动波形或滑块查看细节。0 秒为暂停前最后一次采样。';
 };
 close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{closed=true;guard.abort();resize.disconnect();cancelAnimationFrame(frame);wave.reset(baseline);halted();document.removeEventListener('visibilitychange',visibility);dialog.remove()},{once:true});dialog.showModal();begin();stop.focus({focusVisible:false});
}
