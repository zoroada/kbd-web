import {timeline} from './macro-timeline.js';
import {encoderOutput} from './matrix-encoder.js';

const mouseNames=['鼠标左键','鼠标右键','鼠标中键','侧键后退','侧键前进'];
export function mouseUsage(button,codes){
 const id=[1,3,2,4,5][button];
 if(id&&codes['KC_BTN'+id])return {code:mouseNames[id-1],key:codes['KC_BTN'+id]};
}
export function mouseLabel(key,codes){
 return mouseNames.find((_,i)=>codes['KC_BTN'+(i+1)]===key);
}

const hid = {
 ControlLeft:224,ShiftLeft:225,AltLeft:226,MetaLeft:227,
 ControlRight:228,ShiftRight:229,AltRight:230,MetaRight:231,
 PrintScreen:70,ScrollLock:71,Pause:72,NumLock:83,NumpadDivide:84,
 NumpadMultiply:85,NumpadSubtract:86,NumpadAdd:87,NumpadEnter:88,
 Numpad0:98,NumpadDecimal:99,IntlBackslash:100,ContextMenu:101,NumpadEqual:103
};
export function keyUsage(e,codes){
 if(/^Numpad[1-9]$/.test(e.code))return 88+Number(e.code.at(-1));
 return hid[e.code]??encoderOutput(e,codes);
}

export function toActions(events,mode,fixed){
 const out=[];
 for(const [i,e] of events.entries()){
  let delay=i===0||mode==='none'?0:mode==='fixed'?fixed:Math.max(0,Math.round(e.time-events[i-1].time));
  if(!Number.isFinite(delay)||!Number.isInteger(delay)||delay>3600000||delay<0)throw Error('间隔无效');
  while(delay>0){
   const value=Math.min(delay,65024);
   out.push({type:'delay',value});
   delay-=value;
  }
  out.push({type:e.type,value:'0x'+e.key.toString(16).padStart(4,'0')});
 }
 return out;
}

export function releases(held,time){
 return [...held].reverse().map(([code,key])=>({type:'up',key,code,time}));
}

export function recordMacro({codes,index,remaining,encode,append,timing}){
 const dialog=document.createElement('dialog');
 dialog.className='macro-recorder';
 dialog.setAttribute('aria-label','录制按键');
 dialog.innerHTML=`
  <h3>录制到 M${index}</h3>
  <p class="rec-status" role="status"></p>
  <div class="rec-strip"></div>
  <div class="rec-mouse">在这里按鼠标左键、右键、中键或侧键
   <div>侧键被浏览器拦截时，按住左键模拟 <button type="button" data-side="3">后退</button> <button type="button" data-side="4">前进</button></div>
  </div>
  <div class="rec-options">
   <label>动作间隔 <select><option value="real">真实间隔</option><option value="fixed">固定间隔</option><option value="none">无间隔</option></select></label>
   <label hidden><input type="number" min="1" max="65024" value="50" required> ms</label>
   <span></span>
  </div>
  <p class="rec-error" role="alert"></p>
  <div class="actions"><button>取消</button><button>停止录制</button><button class="primary">追加到宏</button></div>`;
 const [cancel,toggle,apply]=dialog.querySelectorAll('.actions button');
 const mode=dialog.querySelector('select'),fixed=dialog.querySelector('input');
 const strip=dialog.querySelector('.rec-strip'),status=dialog.querySelector('.rec-status');
 const usage=dialog.querySelector('.rec-options span'),error=dialog.querySelector('.rec-error');
 if(!timing){mode.value='none';mode.disabled=true}
 const events=[],held=new Map(),listeners=new AbortController();
 let active=false,result=[];
 function update(){
  fixed.parentElement.hidden=mode.value!=='fixed';
  apply.disabled=true;
  error.textContent='';
  try{
   if(mode.value==='fixed'&&!fixed.validity.valid)throw Error('固定间隔请输入 1 到 65024 的整数');
   result=toActions(events,mode.value,fixed.valueAsNumber);
   const labels=new Map(events.map(e=>[e.key,e.code.replace(/^Key|^Digit/,'')]));
   timeline(strip,result,v=>labels.get(Number(v)));
   if(active)strip.scrollTop=strip.scrollHeight;
   const used=encode(result).length;
   usage.textContent=used+' / '+remaining+' 可用字节';
   if(used>remaining)throw Error('超过宏容量，请选择无间隔或重新录制');
   apply.disabled=active||!events.length;
  }catch(e){error.textContent=e.message}
 }
 function push(type,key,code,time){
  events.push({type,key,time,code});
 }
 function stop(message=''){
  if(!active)return;
  active=false;
  const time=performance.now();
  for(const e of releases(held,time))push(e.type,e.key,e.code,e.time);
  held.clear();mouseHeld.clear();
  toggle.textContent='重新录制';
  dialog.classList.remove('recording');
  if(timing)mode.disabled=false;
  fixed.disabled=false;
  status.textContent=(message||'录制结束')+' · '+events.length+' 个按键事件，可调整动作间隔';
  update();
 }
 function start(){
  events.length=0;strip.replaceChildren();active=true;
  status.textContent='正在录制，请按键。点击停止或按 Esc 结束，切换窗口自动停止。';
  dialog.classList.add('recording');
  toggle.textContent='停止录制';
  mode.disabled=fixed.disabled=true;
  toggle.focus();update();
 }
 function capture(e){
  if(!active||!dialog.open)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='Escape'){stop();return}
  if(e.repeat)return;
  record(e,keyUsage(e,codes));
 }
 function record(e,key){
  if(e.type==='keydown'){
   if(held.has(e.code))return;
   if(!key){status.textContent='未识别 '+e.code+'，已跳过，仍在录制';return}
   // Reserve room for every release, even if recording stops mid-chord.
   const pending=[...events,{type:'down',key},{type:'up',key},...releases(held,e.timeStamp)];
   if(encode(toActions(pending,'none',0)).length>remaining){
    stop('宏空间不足，已跳过最后一个按键');return;
   }
   held.set(e.code,key);
   push('down',key,e.code,e.timeStamp);
  }else{
   if(!held.has(e.code))return;
   push('up',held.get(e.code),e.code,e.timeStamp);
   held.delete(e.code);
  }
  update();
  if(events.length>=512)stop('已达录制上限');
 }
 const pad=dialog.querySelector('.rec-mouse'),mouseHeld=new Map();
 function mouse(e){
  if(!active||!dialog.open)return;
  const down=e.type==='mousedown';
  if(down&&!pad.contains(e.target))return;
  const side=e.target.closest?.('[data-side]');
  const event=down?mouseUsage(e.button===0&&side?Number(side.dataset.side):e.button,codes):mouseHeld.get(e.button);
  if(!event)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(down){
   if(mouseHeld.has(e.button)||held.has(event.code))return;
   mouseHeld.set(e.button,event);
  }else mouseHeld.delete(e.button);
  record({type:down?'keydown':'keyup',code:event.code,timeStamp:e.timeStamp},event.key);
 }
 for(const type of ['contextmenu','auxclick','dragstart'])pad.addEventListener(type,e=>e.preventDefault());
 const opts={capture:true,signal:listeners.signal};
 window.addEventListener('mousedown',mouse,opts);
 window.addEventListener('mouseup',mouse,opts);
 window.addEventListener('keydown',capture,opts);
 window.addEventListener('keyup',capture,opts);
 window.addEventListener('blur',()=>stop('窗口失焦，已停止'),{signal:listeners.signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('页面隐藏，已停止')},opts);
 dialog.onclose=()=>{listeners.abort();dialog.remove()};
 cancel.onclick=()=>dialog.close();
 toggle.onclick=()=>active?stop():start();
 mode.onchange=fixed.oninput=update;
 apply.onclick=()=>{if(!apply.disabled){append(result);dialog.close()}};
 document.body.append(dialog);dialog.showModal();start();
}
