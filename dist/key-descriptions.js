import {backlightDemo} from './backlight-demo.js';
import {cardDemo,settingsPreview} from './card-demo.js?v=3';
// SPDX-License-Identifier: GPL-2.0-or-later
import {quantumSteps,tapHoldOutputs} from './quantum-demo.js?v=2';
const meanings={
KC_NO:'不发送任何按键；此位置禁用。',KC_TRNS:'透明键：继续使用下方有效层在同一位置的按键。',
KC_ESCAPE:'Escape：退出或取消当前操作。',KC_ENTER:'回车：确认或换行。',KC_BSPACE:'退格：删除光标前的字符。',KC_DELETE:'Delete：删除光标后的字符或所选内容。',KC_TAB:'Tab：制表或切换焦点。',KC_SPACE:'输入空格。',KC_CAPSLOCK:'切换英文字母大小写锁定。',KC_NUMLOCK:'切换数字小键盘锁定。',KC_PSCREEN:'Print Screen：截取屏幕，具体行为由系统决定。',KC_SCROLLLOCK:'切换滚动锁定。',KC_PAUSE:'Pause / Break：暂停或中断，由当前应用决定。',KC_INSERT:'切换插入／覆盖输入模式。',KC_HOME:'跳到行首或内容开头。',KC_END:'跳到行尾或内容末尾。',KC_PGUP:'向上翻页。',KC_PGDOWN:'向下翻页。',KC_LEFT:'光标向左移动。',KC_RIGHT:'光标向右移动。',KC_UP:'光标向上移动。',KC_DOWN:'光标向下移动。',KC_APPLICATION:'打开上下文菜单。',
BL_TOGG:'切换单色背光的开启／关闭。',BL_STEP:'循环切换单色背光亮度档位。',BL_BRTG:'开启或关闭背光呼吸效果。',BL_ON:'将单色背光开启至最大亮度。',BL_OFF:'关闭单色背光。',BL_INC:'提高单色背光亮度。',BL_DEC:'降低单色背光亮度。',RGB_TOG:'开启或关闭 RGB 灯光。',RGB_MOD:'切换到下一个 RGB 灯效模式。',RGB_RMOD:'切换到上一个 RGB 灯效模式。',RGB_HUI:'增加 RGB 色相，改变灯光颜色。',RGB_HUD:'降低 RGB 色相，反向改变灯光颜色。',RGB_SAI:'增加 RGB 饱和度，让颜色更鲜艳。',RGB_SAD:'降低 RGB 饱和度，让颜色更接近白色。',RGB_VAI:'提高 RGB 灯光亮度。',RGB_VAD:'降低 RGB 灯光亮度。',RGB_SPI:'加快 RGB 灯效播放速度。',RGB_SPD:'减慢 RGB 灯效播放速度。',
RM_ON:'开启 RGB Matrix 矩阵灯光。',RM_OFF:'关闭 RGB Matrix 矩阵灯光。',RM_TOGG:'切换 RGB Matrix 矩阵灯光的开启／关闭。',RM_NEXT:'切换到下一个矩阵灯效。',RM_PREV:'切换到上一个矩阵灯效。',RM_HUEU:'增加矩阵灯光色相，改变颜色。',RM_HUED:'降低矩阵灯光色相，反向改变颜色。',RM_SATU:'增加矩阵灯光饱和度。',RM_SATD:'降低矩阵灯光饱和度。',RM_VALU:'提高矩阵灯光亮度。',RM_VALD:'降低矩阵灯光亮度。',RM_SPDU:'加快矩阵灯效播放速度。',RM_SPDD:'减慢矩阵灯效播放速度。',
KC_VOLU:'提高系统音量。',KC_VOLD:'降低系统音量。',KC_MUTE:'切换系统静音。',KC_MPLY:'媒体播放／暂停。',KC_MNXT:'下一首／下一个媒体项目。',KC_MPRV:'上一首／上一个媒体项目。',KC_MSTP:'停止媒体播放。',QK_BOOT:'进入固件引导模式，用于刷写固件；键盘可能暂时断开。',QK_REBOOT:'重新启动键盘。',QK_CLEAR_EEPROM:'清除键盘 EEPROM 配置，恢复固件默认设置。'
};
const modes={P:'常亮',B:'呼吸',R:'彩虹',SW:'旋涡',SN:'贪吃蛇',K:'往返扫描',X:'圣诞',G:'渐变',T:'测试'};
export function describeKey(name,display='',original={}){
 if(meanings[name])return meanings[name];
 const layer=name.match(/^(MO|TO|DF|TG|OSL|TT|PDF)\((\d+)\)$/);
 if(layer){const [,type,n]=layer;return {MO:`按住时启用第 ${n} 层，松开后退出。`,TO:`切换到第 ${n} 层，并关闭其他非默认层。`,DF:`将第 ${n} 层设为默认层（通常不跨重启保存）。`,PDF:`将第 ${n} 层设为默认层并持久保存。`,TG:`切换第 ${n} 层的开启／关闭。`,OSL:`为下一次按键临时启用第 ${n} 层。`,TT:`按住时启用第 ${n} 层；连续轻点达到固件阈值时切换该层。`}[type]}
 if(/^M\d+$/.test(name))return `执行宏 ${name.slice(1)} 中配置的动作序列。`;
 if(/^TD\(\d+\)$/.test(name))return `执行 ${name} 的轻点、长按或双击动作，由 Tap Dance 配置决定。`;
 if(name.startsWith('RGB_M_'))return `将 RGB 灯光切换为${modes[name.slice(6)]||display.replaceAll('\n',' ')}效果。`;
 if(/^KC_[A-Z]$/.test(name))return `输入字母 ${name.slice(3)}；大小写取决于 Shift 和 Caps Lock 状态。`;
 if(/^KC_[0-9]$/.test(name))return `输入数字 ${name.slice(3)}；按住 Shift 时输入键帽上方的符号。`;
 if(/^KC_F\d+$/.test(name))return `发送 ${name.slice(3)} 功能键，具体操作由当前应用决定。`;
 if(/^KC_[LR](CTRL|SHIFT|ALT|GUI)$/.test(name)){const m=name.match(/^KC_([LR])(.*)$/);return `${m[1]==='L'?'左':'右'}侧 ${m[2]==='GUI'?'系统修饰键（Windows 键／Mac Command）':m[2]+' 修饰键'}，可与其他按键组合使用。`}
 if(name.startsWith('KC_KP_'))return `发送数字小键盘的「${display.replaceAll('\n',' ')}」按键；受 Num Lock 和系统设置影响。`;
 if(name.endsWith('(kc)'))return `${original[name]||display.replaceAll('\n',' ')}。点击后选择基础键码，组成修饰或轻点／长按功能。`;
 if(original[name])return original[name];
 if(/^USER|^QK_KB/.test(name))return '用户／键盘自定义功能，具体作用由键盘固件定义。';
 return `发送「${display.replaceAll('\n',' ')||name}」按键；输出及操作由当前系统、键盘布局和应用决定。`;
}
export function attachKeyHint(button,meaning,identity=''){
 const text=meaning+(identity?'\n'+identity:'');
 button.setAttribute('aria-description',text);
}
// One set of listeners per palette, shared across its tabs.
export function installKeyHints(root){
 const parentOf=target=>target?.closest?.('[aria-description]');
 function show(event){
  const button=parentOf(event.target);
  if(button&&!button.contains(event.relatedTarget))showHint(button,button.getAttribute('aria-description'));
 }
 function leave(event){
  const button=parentOf(event.target);
  if(button&&!button.contains(event.relatedTarget))hideHint();
 }
 root.addEventListener('pointerover',show);
 root.addEventListener('focusin',show);
 root.addEventListener('pointerout',leave);
 root.addEventListener('focusout',leave);
 root.addEventListener('click',hideHint);
 return hideHint;
}
let tip, demoTimer;
function hideHint(){
 clearTimeout(demoTimer);
 if(tip)tip.hidden=true;
}

export function layerDemoSteps(name,index,count){
 const base=index===0&&count>1&&['TO','DF'].includes(name)?1:0;
 const start=['初始',base,false,650];
 const hold=['按住启用',index,true,1450];
 const release=['松开还原',base,false,1450];
 const press=['按下',index,true,550];
 const stay=['松开保持',index,false,1550];
 switch(name){
  case 'MO':return [start,hold,release];
  case 'TO':return [start,['切换图层',index,true,700],stay];
  case 'DF':return [start,['设为默认',index,true,800],['默认层已变',index,false,1700]];
  case 'TG':return [start,['按下开启',index,true,550],stay,['再按关闭',base,true,650],['已关闭',base,false,1150]];
  case 'OSL':return [start,press,['等待下一键',index,false,950],['使用下一键',index,false,850],['用完还原',base,false,1250]];
  case 'TT':return [start,hold,release];
 }
}

function addLayerDemo({name,index,count}){
 const steps=layerDemoSteps(name,index,count);
 const demo=document.createElement('div');
 demo.className='layer-demo layer-preview';
 demo.setAttribute('aria-hidden','true');
 const titles={MO:'按住临时启用',TO:'切换后保持',DF:'更改默认层',TG:'再次按下关闭',OSL:'仅下一键生效',TT:'长按与连点对比'};
 const heading=document.createElement('strong');
 heading.textContent=titles[name]+' · 目标层 '+index+'（第 '+(index+1)+' 层）';
 demo.append(heading);
 const lanes=document.createElement('section');
 demo.append(lanes);
 function lane(title){
  const cell=document.createElement('section');
  cell.innerHTML='<small></small><kbd></kbd><span></span><b></b>';
  cell.firstChild.textContent=title;
  const key=cell.querySelector('kbd');
  const keyName=name+'('+index+')';
  key.textContent=keyName;
  lanes.append(cell);
  return ([label,n,down],burst=false)=>{
   const next=name==='OSL'&&label==='使用下一键';
   key.textContent=next?'A':keyName;
   key.classList.toggle('down',(down||next)&&!burst);
   key.classList.toggle('burst',burst);
   cell.querySelector('span').textContent=label;
   cell.lastChild.textContent='层 '+n;
  };
 }
 const first=lane(name==='TT'?'长按':'');
 const second=name==='TT'?lane('连续轻点'):null;
 const track=document.createElement('div');
 track.className='demo-track';
 if(!second){
  for(let i=0;i<count;i++){
   const chip=document.createElement('i');
   chip.textContent=i;
   track.append(chip);
  }
  demo.append(track);
 }
 if(index===0&&steps[0][1]===0){
  const note=document.createElement('small');
  note.textContent='示例默认层为 0，操作前后层号相同';
  demo.append(note);
 }
 tip.prepend(demo);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 playSteps(demo,steps,i=>{
  if(second&&reduced)i=2;
  first(steps[i]);
  if(second)second([steps[0],['快速连点',index,true],['松开保持',index,false]][i],i===1&&!reduced);
  for(const chip of track.children)chip.classList.toggle('lit',Number(chip.textContent)===steps[i][1]);
  demo.classList.toggle('next-key',name==='OSL'&&i===3);
 });
}

function playSteps(demo,steps,render){
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(i){
  render(i);
  if(!reduced)demoTimer=setTimeout(()=>{
   if(demo.isConnected)draw((i+1)%steps.length);
  },steps[i][3]??(i===0&&!steps[i][2]?850:1350));
 }
 draw(reduced?steps.findIndex(step=>step[2]):0);
}

function addQuantumDemo(button){
 const name=button.dataset.quantum;
 const outputs=tapHoldOutputs(name);
 if(outputs){
  const comparison=document.createElement('div');
  comparison.className='tap-hold-demo';
  const caption=document.createElement('strong');
  caption.textContent=name.endsWith('(kc)')?name.replace('(kc)','(A)')+' · 以 A 为例':button.textContent.replace(/\s+/g,' ');
  comparison.append(caption);
  outputs.forEach((output,i)=>{
   const panel=document.createElement('div');
   panel.innerHTML='<kbd></kbd><b></b>';
   panel.firstChild.textContent=i?'长按':'短按';
   panel.lastChild.textContent=output;
   comparison.append(panel);
  });
  tip.prepend(comparison);
  return;
 }
 const steps=quantumSteps(name);
 const demo=document.createElement('div');
 demo.className='layer-demo quantum-demo';
 demo.setAttribute('aria-hidden','true');
 demo.innerHTML='<div><kbd></kbd><span></span><b></b></div><div class="demo-track"></div>';
 const key=demo.querySelector('kbd'),action=demo.querySelector('span'),result=demo.querySelector('b');
 key.textContent=button.textContent.replace(/\s+/g,' ').replace(/ ?\(kc\)/,'(A)');
 const track=demo.lastElementChild;
 for(const [label] of steps){
  const chip=document.createElement('i');
  chip.textContent=label;
  track.append(chip);
 }
 tip.prepend(demo);
 playSteps(demo,steps,i=>{
  const [label,output,down]=steps[i];
  key.classList.toggle('down',down);
  action.textContent=label+' →';
  result.textContent=output;
  Array.from(track.children).forEach((chip,j)=>chip.classList.toggle('lit',i===j));
 });
}

function showHint(button,text){
 hideHint();
 if(!tip){
  tip=document.createElement('div');
  tip.className='key-hint';
  tip.setAttribute('role','tooltip');
  window.addEventListener('scroll',hideHint,true);
  window.addEventListener('resize',hideHint);
  window.addEventListener('blur',hideHint);
 }
 (button.closest('dialog')||document.body).append(tip);
 tip.classList.toggle('card-hint',!!button.cardDemo);
 tip.style.zoom='';
 tip.textContent=text;
 if(button.cardDemo){
  const name=button.querySelector('.entry-name')?.textContent||button.textContent;
  tip.replaceChildren(cardDemo(button.cardDemo),settingsPreview(button.cardDemo,name));
 }
 if(button.dataset.backlight)tip.prepend(backlightDemo(button.dataset.backlight,button.textContent));
 if(button.layerDemo)addLayerDemo(button.layerDemo);
 if(button.dataset.quantum)addQuantumDemo(button);
 tip.hidden=false;
 const r=button.getBoundingClientRect();
 if(button.cardDemo){
  const space=Math.max(r.top,innerHeight-r.bottom)-16;
  const scale=Math.min(1,Math.max(space,(innerHeight-16)*0.72)/tip.offsetHeight);
  tip.style.zoom=String(scale);
  const {width,height}=tip.getBoundingClientRect();
  let left=Math.max(8,Math.min(r.left,innerWidth-width-8));
  let top=r.top>=height+16?r.top-height-8:r.bottom+8;
  if(top+height>innerHeight-8){
   top=Math.max(8,Math.min(r.top,innerHeight-height-8));
   if(r.right+width+16<=innerWidth)left=r.right+8;
   else if(r.left>=width+16)left=r.left-width-8;
  }
  tip.style.left=left/scale+'px';
  tip.style.top=top/scale+'px';
  return;
 }
 const h=tip.offsetHeight;
 tip.style.left=Math.max(8,Math.min(r.left,innerWidth-tip.offsetWidth-8))+'px';
 tip.style.top=Math.max(8,r.top>=h+16?r.top-h-8:Math.min(r.bottom+8,innerHeight-h-8))+'px';
}
const englishBasic={KC_NO:'No key: sends no input.',KC_TRNS:'Transparent: use the key at this position on the next active lower layer.',KC_ESCAPE:'Escape: cancel or exit.',KC_ENTER:'Enter: confirm or insert a line break.',KC_BSPACE:'Backspace: delete the character before the cursor.',KC_DELETE:'Delete: remove the character after the cursor or the selected item.',KC_TAB:'Tab: insert a tab or move focus.',KC_SPACE:'Insert a space.',KC_CAPSLOCK:'Toggle Caps Lock.',KC_NUMLOCK:'Toggle Num Lock.',KC_PSCREEN:'Print Screen: capture the screen; behavior depends on the operating system.',KC_SCROLLLOCK:'Toggle Scroll Lock.',KC_PAUSE:'Pause / Break: behavior depends on the application.',KC_INSERT:'Toggle insert / overwrite mode.',KC_HOME:'Move to the beginning of the line or content.',KC_END:'Move to the end of the line or content.',KC_PGUP:'Page up.',KC_PGDOWN:'Page down.',KC_LEFT:'Move left.',KC_RIGHT:'Move right.',KC_UP:'Move up.',KC_DOWN:'Move down.',KC_APPLICATION:'Open the context menu.'};
export function englishDescription(name,display='',original={}){
 if(original[name])return original[name];
 if(englishBasic[name])return englishBasic[name];
 const layer=name.match(/^(MO|TO|DF|TG|OSL|TT|PDF)\((\d+)\)$/);
 if(layer){const [,type,n]=layer;return {MO:`Activate layer ${n} while held; release to deactivate.`,TO:`Switch to layer ${n}, disabling other non-default layers.`,DF:`Set layer ${n} as the default layer.`,PDF:`Persistently set layer ${n} as the default layer.`,TG:`Toggle layer ${n} on or off.`,OSL:`Activate layer ${n} for the next keypress.`,TT:`Hold to activate layer ${n}; tap repeatedly to toggle it.`}[type]}
 if(/^M\d+$/.test(name))return `Run the action sequence configured in macro ${name.slice(1)}.`;
 if(/^TD\(\d+\)$/.test(name))return `Run the tap, hold or double-tap action configured in ${name}.`;
 if(/^KC_[A-Z]$/.test(name))return `Type the letter ${name.slice(3)}. Case depends on Shift and Caps Lock.`;
 if(/^KC_[0-9]$/.test(name))return `Type ${name.slice(3)}; hold Shift to type the upper symbol.`;
 if(/^KC_F\d+$/.test(name))return `Send the ${name.slice(3)} function key; behavior depends on the application.`;
 if(/^KC_[LR](CTRL|SHIFT|ALT|GUI)$/.test(name)){const [,side,mod]=name.match(/^KC_([LR])(.*)$/);return `${side==='L'?'Left':'Right'} ${mod==='GUI'?'GUI modifier (Windows / Command)':mod+' modifier'}. Combine with other keys.`}
 if(name.startsWith('KC_KP_'))return `Send numeric keypad ${display.replaceAll('\n',' ')}; behavior depends on Num Lock and the system.`;
 if(/^USER|^QK_KB/.test(name))return 'Custom keyboard function. Its behavior is defined by the firmware.';
 return `Send ${display.replaceAll('\n',' ')||name}; behavior depends on the system, keyboard layout and application.`;
}
function chineseFallback(name,display,original){
 const text=original[name]||'';
 const terms={'Left':'左侧','Right':'右侧','Control':'Ctrl 控制键','Shift':'Shift 换挡键','Alt':'Alt 修饰键','GUI':'系统修饰键','Caps Lock':'大写锁定键','Escape':'退出键','Backspace':'退格键','both sides':'左右两侧',' and ':'与','`':'反引号','\\':'反斜杠'};
 const translate=s=>{for(const [a,b] of Object.entries(terms).sort((a,b)=>b[0].length-a[0].length))s=s.replaceAll(a,b);return s};
 if(text.startsWith('Swap '))return '交换'+translate(text.slice(5))+'的功能。';
 if(text.startsWith('Unswap '))return '取消交换'+translate(text.slice(7))+'的功能。';
 if(text.startsWith('Toggle '))return '切换'+translate(text.slice(7))+'。';
 if(text.startsWith('Disable '))return '禁用'+translate(text.slice(8))+'。';
 if(text.startsWith('Enable '))return '启用'+translate(text.slice(7))+'。';
 return `「${display.replaceAll('\n',' ')||name}」功能键；详细行为见下方英文原版说明。`;
}
export function bilingualDescription(name,display='',original={}){
 let chinese=describeKey(name,display,original);
 if(!/[\u3400-\u9fff]/.test(chinese))chinese=chineseFallback(name,display,original);
 return `${chinese}\n${englishDescription(name,display,original)}`;
}
