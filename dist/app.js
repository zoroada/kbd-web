import {asciiName,connectionProfiles,supportsProfiles,readProfiles,writeProfiles} from './device-profiles.js?v=4';
import {describeCard,cardDemo,describeMacro} from './card-demo.js?v=3';
import {bindLayerTip} from './layer-tip.js?v=5';
import {readSleepTime,writeSleepTime} from './sleep-time.js';
import {ReceiverProtocol,ReceiverTransport} from './receiver.js?v=receiver-boot-7';
const mountEcCalibration=async(host,...args)=>{
 const view=await import('./ec-calibration.js?v=ui14');
 if(host.isConnected)return view.mountEcCalibration(host,...args);
};
import {checkVilCompatibility,parseVil,stringifyVil,vilToSnapshot,snapshotToVil} from './vil-file.js?v=73';
import {saveFile} from './file-save.js';
const mountLighting=async(host,...args)=>{
 const view=await import('./lighting.js?v=perf1');
 if(host.isConnected)return view.mountLighting(host,...args);
};
import {installUserKeycodes} from './user-keycodes.js';
import {installMatrixInputGuard} from './matrix-input-guard.js';
import {buildAdvancedEntry} from './advanced-entry.js';
import {updateMatrixKeys} from './matrix-state.js';
const mountSettings=async(host,...args)=>{
 const view=await import('./settings.js?v=mac2');
 if(host.isConnected)return view.mountSettings(host,...args);
};
import {installDeviceCache} from './device-cache.js?v=override-repeat-2';
import {parseLayout,keyShape,keyRectangles,layoutBounds,parseLayoutFile,layoutChoices,changeLayoutChoice,visibleLayout} from './layout.js?v=compound-keys-4';
import {mountPalette,keyTone} from './palette.js?v=map3';
// SPDX-License-Identifier: GPL-2.0-or-later
import {createLabeler,encoderDirection} from './key-labels.js';
import {Transport,Keyboard,integer,u16,read16} from './protocol.js?v=perf6';
const $=s=>document.querySelector(s), el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
let userKeys=[],bootDevice=null;
let receiver=null,receiverInfo=null;
let kb=null,previewDefinition=null,previewOptions=0,page=0,layer=0,selected=null,keydefs=[],codes={},macros=[],matrixTimer=null,matrixStart=null,testedKeys=new Set(),busy=false,settingsSchema,officialLabels={},encoderValues=new Map(),label=()=>'';
const pages=[['⌘','键盘'],['↻','旋钮'],['≋','宏'],['☼','灯光'],['♧','Tap Dance'],['⌗','组合键'],['⇄','按键覆盖'],['↪','替代重复键'],['⚙','QMK 设置'],['▦','矩阵测试'],['◇','文件备份'],['◉','静电容校准'],['⌁','接收器'],['◷','睡眠时间'],['↓','固件下载'],['','改键与功能设置'],['','键盘使用说明']];
function notice(s){$('#notice').textContent=s;const local=$('#security-notice');if(local)local.textContent=s;const info=document.querySelector('.vil-file-dialog[open] .vil-feedback,dialog.device-options[open] .security-feedback');if(info)info.textContent=s}
async function run(fn){if(busy)return;busy=true;document.body.setAttribute('aria-busy','true');try{await fn()}catch(e){notice('操作失败：'+e.message);console.error(e)}finally{busy=false;document.body.removeAttribute('aria-busy')}}
function button(text,fn,cls=''){const b=el('button',cls,text);b.onclick=()=>run(fn);return b}let currentPaletteTab='Basic';let editorHost=null;function panel(title){const p=el('div','panel');if(title)p.append(el('h3','',title));(editorHost||$('#content')).append(p);return p}function field(parent,title,value,max=65535){const d=el('div','field'),i=el('input');i.type='number';i.min=0;i.max=max;i.value=value;d.append(el('label','',title),i);parent.append(d);return i}function select(parent,items,value){const s=el('select');items.forEach(([v,t])=>{const o=el('option','',t);o.value=v;s.append(o)});s.value=value;parent.append(s);return s}const hex=n=>'0x'+n.toString(16).padStart(4,'0');function parse(s){s=String(s).trim();if(s in codes)return codes[s];return integer(s)}
const modifierTemplates=new Map();
async function loadCodes(){
 const device=kb;
 const json=async path=>(await fetch(path)).json();
 const tables=await Promise.all([json('keycodes-v'+(device.version>=6?6:5)+'.json'),json('vial-labels.json')]);
 if(kb!==device)throw Error('键盘已断开');
 [codes,officialLabels]=tables;
 modifierTemplates.clear();
 for(const [name,value] of Object.entries(codes)){
  if(name.endsWith('(kc)')&&!modifierTemplates.has(value))modifierTemplates.set(value,name);
 }
 userKeys=installUserKeycodes(codes,officialLabels,kb.definition);label=createLabeler(codes,officialLabels);keydefs=parseLayout(kb.definition);installDeviceCache(kb);testedKeys.clear();encoderValues.clear();selected=null;layer=0}
function stopMatrix(){matrixOutput=null;if(matrixTimer){clearInterval(matrixTimer);matrixTimer=null}}
import {encoderOutput} from './matrix-encoder.js';
let matrixOutput=null;
// Register before the input guard stops propagation.
window.addEventListener('keydown',event=>matrixOutput?.(event),true);
window.addEventListener('wheel',event=>matrixOutput?.(event),{capture:true,passive:true});
installMatrixInputGuard(window,()=>matrixTimer!==null);
let currentPalette;
async function render(){currentPalette?.dispose();currentPalette=null;document.querySelector('dialog.device-options[open]')?.close();document.body.classList.toggle('receiver-page',page===12||page>=14);stopMatrix();$('#disconnect').disabled=!kb;const title=$('#title'),connected=!!kb&&page!==12&&page<14;
 title.classList.toggle('connected-name',connected);
 const statusBar=$('#notice');
 if(connected){
  $('header').prepend(statusBar,title);
 }else{
  $('#subtitle').before(title);
  $('#content').before(statusBar);
 }
 if(!kb){
  $('#security-dialog')?.close();
  document.querySelectorAll('dialog.ec-calibration-reminder[open],dialog.key-picker-dialog[open],#modal[open]').forEach(d=>d.close());
 }$('#content').replaceChildren();document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',Number(b.dataset.page)===page));if(page===15||page===16){
 const manual=page===16;
 document.body.classList.add('device-ready');
 $('#title').textContent=pages[page][1];
 $('#subtitle').textContent=manual?'连接、切换设备与日常维护':'按键映射、键层与进阶设置';
 const host=panel();
 host.classList.add('help-book');
 const {showHelp}=await import('./help.js?v=7');
 if(host.isConnected)showHelp(host,manual);
 return;
}if(page===14){
 document.body.classList.add('device-ready');
 $('#title').textContent='固件下载';
 $('#subtitle').textContent='下载前请核对型号、硬件版本和轴体类型。';
 const host=panel();
 host.classList.add('firmware-library');
 const {showFirmware}=await import('./firmware.js?v=12');
 if(host.isConnected)showFirmware(host);
 return;
}if(page===12){receiverPage();return}if(!kb&&previewDefinition){renderLayoutPreview();return}if(!kb){$('#title').textContent='连接键盘或加载布局 JSON';$('#subtitle').textContent='通过 USB 连接设备，或打开本地 JSON 预览布局。';document.body.classList.remove('device-ready');const p=panel();p.classList.add('empty');welcome(p);return}document.body.classList.add('device-ready');$('#title').textContent=kb.t.device?.productName||kb.definition.name||'你的键盘工作台';if(page===0)await keymap();else if(page===1)await encoders();else if(page===2)await entryOverview('Macro');else if(page===4||page===5)await entryOverview(page===4?'Tap Dance':'Combo');else if(page>=6&&page<=7)await dynamicUI(page-4);else await security()}
pages.forEach(([icon,name],i)=>{const b=button(`${icon}　${name}`,async()=>{page=i;await render()});if(![1,2,3,4,5,6,7,8,9,10,11,13].includes(i))$('nav').append(b);b.dataset.page=i});
const icons={
 usb:'M12 19V3m-3 3 3-3 3 3M12 16l-6-5V8m6 5 6-5V6M10 20a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 bluetooth:'M5 6l14 12-7 4V2l7 5L5 18',
 profiles:'M2 4h14v11H2z M5 19h6 M8 15v4 M18 9h4v12h-8v-4',
 15:'M3 5h18v14H3z M6 9h2m4 0h6M6 15h9m3 0h1M9 7v4m7 2v4',
 16:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 10:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5z M8 12l3 3 5-6',
 14:'M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5',
 boot:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
 0:'M3 5h18v14H3z M6 9h1m3 0h1m3 0h1m3 0h.1M6 12h1m3 0h1m3 0h1m3 0h.1M8 15h8',
 3:'M9 17h6m-5 4h4M9 14a6 6 0 1 1 6 0v1H9z',
 8:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4v4m8 2v4m-8 2v4',
 9:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 11:'M2 12h5l3-9 4 18 3-9h5',
 12:'M2 8Q12-1 22 8M5 12q7-7 14 0M8 16q4-4 8 0M12 20h.1',
 13:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z'
};
function addIcon(button,id){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 const path=document.createElementNS(svg.namespaceURI,'path');
 path.setAttribute('d',icons[id]);svg.append(path);button.prepend(svg);
}
const configStudio=document.createElement('a');
configStudio.href='https://zoroada.github.io/Kbd_config_studio/';
configStudio.target='_blank';
configStudio.rel='noopener';
configStudio.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6m0-6L10 14m0-9H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-5"/></svg>Kbd Config Studio';
$('nav').append(configStudio);

for(const item of document.querySelectorAll('aside nav button')){
 const id=item.dataset.page;
 if(!icons[id])continue;
 item.textContent=pages[id][1];
 addIcon(item,id);
}


let welcomeArt;
function chooseWelcomeArt(){
 const colors=['cartoon','black','white','blue','violet','orange','pink'];
 const key='st65.lastColor';
 let previous;
 try { previous=sessionStorage.getItem(key); } catch { /* Storage disabled */ }
 const choices=colors.filter(color=>color!==previous);
 const color=choices[Math.floor(Math.random()*choices.length)];
 try { sessionStorage.setItem(key,color); } catch { /* Storage disabled */ }
 return 'st65-'+color+'.png?v=2';
}

function welcome(panel){
 const copy=el('div','welcome-copy'),actions=el('div','welcome-actions');
 const files=button('加载布局',openFileMenu);
 files.setAttribute('aria-haspopup','dialog');
 actions.append(button('连接键盘',connect,'primary'),files);
 copy.append(el('h2','','配置你的键盘'),el('p','','使用 Chrome 或 Edge 通过 USB 连接键盘，或载入本地布局进行预览。'),actions);
 const art=el('img');art.src=(welcomeArt ??= chooseWelcomeArt());art.width=2172;art.height=724;art.alt='ST65 QGAA 电路板元件面';
 panel.append(art,copy);
}
async function connectReceiver(){
 if(!navigator.hid)throw Error('请使用桌面 Chrome 或 Edge 连接接收器');
 const devices=await navigator.hid.requestDevice({filters:[{vendorId:0x8888,usagePage:0xff60,usage:0x61}]});if(!devices.length)return;
 const dev=devices[0];if(dev.vendorId!==0x8888)throw Error('请选择 VID 为 0x8888 的接收器');if(receiver){await receiver.close();receiver=null;receiverInfo=null}
 if(kb?.t.device===dev){stopMatrix();kb.t.dispose();if(dev.opened)await dev.close();kb=null;}
 try{if(!dev.opened)await dev.open();receiver=new ReceiverTransport(dev);receiverInfo=await new ReceiverProtocol(receiver).readInfo();notice('已读取接收器版本与当前通道。')}catch(e){if(receiver)await receiver.close().catch(()=>{});else if(dev.opened)await dev.close().catch(()=>{});receiver=null;receiverInfo=null;throw e}finally{if(page===12)await render()}
}
function receiverPage(){
 document.body.classList.add('device-ready');$('#title').textContent=receiver?.device.productName||'接收器';$('#subtitle').textContent='独立读取接收器固件版本与当前无线通道。';
 const card=panel('接收器信息'),grid=el('div','receiver-info-grid');card.classList.add('receiver-panel');
 for(const [name,value] of [['连接状态',receiver&&!receiver.dead?'已连接':'未连接'],['接收器版本',receiverInfo?.version??'—']]){const item=el('div','receiver-info-item');item.append(el('span','muted',name),el('strong','',value));grid.append(item)}
 const channelCard=el('div','receiver-info-item');channelCard.append(el('span','muted','当前通道'));const channels=el('div','receiver-channels');
 for(let channel=0;channel<3;channel++){
  const selected=receiverInfo?.channel===channel,b=button(`通道 ${channel+1}`,async()=>{
   if(receiverInfo?.channel===channel)return;
   const device=receiver;try{const actual=await new ReceiverProtocol(device).setChannel(channel);if(receiver===device){receiverInfo.channel=actual;notice(`已切换到通道 ${actual+1}。`)}}finally{if(page===12)await render()}
  },selected?'receiver-channel active':'receiver-channel');b.disabled=!receiver||receiver.dead;b.setAttribute('aria-pressed',String(selected));channels.append(b);
 }
 channelCard.append(channels);if(receiverInfo&&![0,1,2].includes(receiverInfo.channel))channelCard.append(el('small','muted',`设备返回通道：${receiverInfo.channel}`));grid.insertBefore(channelCard,grid.children[1]);
 card.append(grid);if(receiverInfo)card.append(el('p','muted',`协议版本：${receiverInfo.protocol}`));
 const actions=el('div','toolbar');const connectButton=button(receiver?'重新连接接收器':'连接接收器',connectReceiver,'primary'),readButton=button('读取版本与通道',async()=>{try{receiverInfo=await new ReceiverProtocol(receiver).readInfo();notice('接收器信息已更新。')}finally{if(page===12)await render()}}),disconnectButton=button('断开接收器',async()=>{await receiver.close();receiver=null;receiverInfo=null;notice('接收器已断开。');await render()});readButton.disabled=!receiver||receiver.dead;disconnectButton.disabled=!receiver;
 const bootButton=button('进入 Boot 模式',async()=>{const device=receiver;try{await device.sendBootloader();notice('已发送接收器 Boot 指令，请使用固件工具刷写。')}finally{if(receiver===device){await device.close().catch(()=>{});receiver=null;receiverInfo=null}if(page===12)await render()}});bootButton.disabled=!receiver||receiver.dead;
 actions.append(connectButton,readButton,bootButton,disconnectButton,button('返回键盘',async()=>{page=0;await render()}));card.append(actions);
}
navigator.hid?.addEventListener('disconnect',e=>{if(receiver?.device===e.device){const old=receiver;receiver=null;receiverInfo=null;old.close().catch(()=>{});notice(old.booting?'接收器在 Boot 指令后断开，请使用固件工具刷写。':'接收器已断开。');if(page===12)render()}});
function openFileMenu(){return openSecurity()}
function importPicker(title,accept,handler){
 const label=el('label','file-action',title),input=el('input');
 input.type='file';input.accept=accept;input.setAttribute('aria-label',title);label.classList.add('native-picker');
 input.onchange=()=>{const file=input.files[0];input.value='';if(file)handler(file)};
 label.append(input);return label;
}
function fileActions(parent){
 const actions=el('div','file-actions');
 const load=importPicker('导入键盘配置 .vil','.vil,.json,application/json',loadVilFile);
 const save=button('导出键盘配置 .vil',()=>saveFile(async()=>stringifyVil(snapshotToVil(await snapshot(),decodeMacro)),(kb.definition.name||'keyboard')+'.vil'),'file-action');save.disabled=!kb;
 const json=importPicker('导入物理布局 .json','.json,application/json',loadLayoutFile);
 const layout=kb?.definition??previewDefinition;
 const exportLayout=button('导出物理布局 .json',()=>download(layout,(layout.name||'keyboard')+'.json'),'file-action');
 exportLayout.disabled=!layout;
 actions.append(load,save,json,exportLayout);
 parent.append(actions,el('p','muted','配置文件（.vil）保存各层键码、宏和组合键。布局文件（.json）描述按键位置和矩阵映射，导入时不会改写键码。'));
}
async function openSecurity(caption='文件'){
 const device=kb;
 const existing=$('#security-dialog');if(existing?.open){existing.focus();return}
 const dialog=el('dialog','security-dialog');dialog.id='security-dialog';
 const head=el('div','security-dialog-header'),title=el('h2','',caption),close=el('button','','关闭');title.id='security-dialog-title';dialog.setAttribute('aria-labelledby',title.id);head.append(title,close);
 const feedback=el('p','security-feedback'),body=el('div','security-dialog-body');feedback.id='security-notice';feedback.setAttribute('role','status');
 dialog.append(head,feedback,body);document.body.append(dialog);
 const dismiss=()=>dialog.close();close.onclick=dismiss;dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 const refresh=async()=>{if(kb!==device||!dialog.isConnected){dismiss();return}body.replaceChildren();await security(body,refresh)};
 dialog.showModal();try{await refresh()}catch(e){dismiss();throw e}
}
async function rebootToBootloader(){
 const device=kb;if(!device)throw Error('请先连接键盘');stopMatrix();
 if((await device.vial(5))[0]!==1){
  await device.vial(6);notice('进入 Boot 模式前需解锁，请按住「文件备份」显示的物理解锁按键。');
  let unlocked=false;
  for(let i=0;i<150;i++){
   if(kb!==device)throw Error('设备已断开');
   if((await device.vial(7))[0]===1){unlocked=true;break}
   await new Promise(resolve=>setTimeout(resolve,200));
  }
  if(!unlocked)throw Error('物理解锁超时，未发送 Boot 指令');
 }
 bootDevice=device;
 try{
  await device.rebootToBootloader();
  if(kb===device)await disconnect();
  
  notice('已发送进入 Boot 模式指令，设备将断开并重新枚举。');
 }finally{bootDevice=null}
}
async function connect(){
 if(!navigator.hid)throw Error('浏览器不支持 WebHID，请使用桌面 Chrome 或 Edge');
 const [dev]=await navigator.hid.requestDevice({filters:[{usagePage:0xff60,usage:0x61}],exclusionFilters:[{vendorId:0x8888}]});
 if(!dev)return;
 if(dev.vendorId===0x8888)throw Error('这是接收器，请进入接收器页面连接');
 const dialog=$('#read-progress'),stage=dialog.querySelector('strong'),detail=dialog.querySelector('span');
 function progress(label,done,total){
  if(stage.textContent!==label)stage.textContent=label;
  detail.textContent=total?Math.floor(done*100/total)+'% · '+done+' / '+total+' 字节':dev.productName||'正在读取配置…';
 }
 progress('连接键盘');
 dialog.oncancel=e=>e.preventDefault();
 dialog.showModal();
 try{
  stopMatrix();
  if(receiver?.device===dev){await receiver.close();receiver=null;receiverInfo=null}
  if(kb?.t?.device?.opened)await kb.t.device.close();
  kb?.t.dispose();kb=null;previewDefinition=null;notice('');
  let next;
  try{
   await dev.open();
   next=new Keyboard(new Transport(dev));
   await next.init(undefined,progress);
   kb=next;
   progress('加载键码表');
   await loadCodes();
   progress('显示键盘布局');
   $('#connect').textContent='重新连接';
   await render();
  }catch(e){
   next?.t.dispose();
   await dev.close().catch(()=>{});
   kb=null;await render();throw e;
  }
 }catch(e){
  throw Error(stage.textContent+'时出错：'+e.message,{cause:e});
 }finally{dialog.close()}
}
async function disconnect(){
 const device=kb;if(!device)return;
 stopMatrix();matrixStart=null;device.t.dead=true;
 try{if(device.t.device.opened)await device.t.device.close()}
 catch(e){if(device.t.device.opened){device.t.dead=false;throw e}}
 device.t.dispose();kb=null;selected=null;keydefs=[];encoderValues.clear();testedKeys.clear();macros=[];layer=0;page=0;previewDefinition=null;previewOptions=0;
 if($('#modal').open)$('#modal').close();
 $('#connect').textContent='连接键盘';
 notice('已断开设备连接。');await render();
}
$('#disconnect').onclick=()=>run(disconnect);
$('#connect').onclick=()=>run(connect);navigator.hid?.addEventListener('disconnect',e=>{if(kb?.t?.device===e.device){if(bootDevice===kb)return;stopMatrix();kb.t.dispose();kb=null;notice('设备已断开，请重新连接。');render()}});
async function loadVilFile(file){
 while(busy)await new Promise(resolve=>setTimeout(resolve,50));
 await run(async()=>{if(file.size>4*1024*1024)throw Error('VIL 文件不能超过 4 MB');const data=parseVil(await file.text());await showVilFile(data,file.name)});
};
import {downloadLayers} from './layer-image.js?v=svg1';

async function showVilFile(data,name){
 const dialog=el('dialog','vil-file-dialog vil-preview'),head=el('header','vil-head'),close=el('button','','退出布局');
 const rows=data.layout[0].length,cols=data.layout[0][0].length;
 const meta=el('div','vil-meta');
 meta.append(el('strong','',name),el('small','muted',`${data.layout.length} 层　·　${rows} × ${cols} 矩阵　·　${(data.macro||[]).length} 个宏`));
 head.append(el('span','vil-mark','VIL'),meta,close);
 const bar=el('div','vil-bar'),toolbar=el('div','vil-tabs'),tools=el('div','vil-tools'),matrix=el('div','vil-matrix'),info=el('div','vil-feedback muted'),inspect=el('div','vil-inspect');
 bar.append(toolbar,tools);dialog.append(head,bar,info,matrix,inspect);
 function fit(){
  const board=matrix.querySelector('.keyboard');
  if(board&&matrix.clientWidth)board.style.zoom=Math.min(1,(board.parentElement.clientWidth-30)/parseFloat(board.style.width));
 }
 const observer=new ResizeObserver(fit);
 observer.observe(matrix);
 dialog.addEventListener('close',()=>{observer.disconnect();dialog.remove()},{once:true});
 const matches=d=>d?.matrix?.rows===rows&&d.matrix.cols===cols;
 let definition=matches(previewDefinition)?previewDefinition:null;
 let mismatch='',layoutName='';
 if(kb){
  try{
   if(kb.macroCount==null)kb.macroCount=(await kb.send(12))[1];
   checkVilCompatibility(data,kb);
   if(matches(kb.definition))definition=kb.definition;
  }catch(e){mismatch=e.message}
 }
 if(!definition&&rows===5&&cols===12&&String(data.uid)==='10868723390092719'&&data.layout[0][3][1]===-1){
  definition=await fetch('hx40-layout.json').then(r=>r.json()).catch(()=>null);
 }
 const version=(data.vial_protocol??kb?.version??6)>=6?6:5;
 const [table,labels]=await Promise.all(['keycodes-v'+version+'.json','vial-labels.json'].map(url=>fetch(url).then(r=>r.json()).catch(()=>({}))));
 const readable=createLabeler(table,labels);
 let index=0;
 const toggle=el('button','','原始键码');
 toggle.setAttribute('aria-pressed','false');
 toggle.onclick=()=>{toggle.setAttribute('aria-pressed',String(toggle.getAttribute('aria-pressed')!=='true'));draw()};
 function describe(k,raw){
  inspect.replaceChildren(el('span','',k.encoder?`旋钮 ${k.row+1} ${encoderDirection(k.col)}`:`行 ${k.row} · 列 ${k.col}`),el('code','',String(raw??'—')));
  data.layout.forEach((l,i)=>{
   const value=k.encoder?data.encoder_layout?.[i]?.[k.row]?.[k.col]:l[k.row][k.col];
   inspect.append(el('span',i===index?'active':'',`L${i}  ${format(value).replaceAll('\n',' ')}`));
  });
 }
 function format(raw){
  if(raw==null||raw===-1)return '—';
  const key=String(raw);
  if(toggle.getAttribute('aria-pressed')==='true')return key;
  if(/^(0x[0-9a-f]+|[0-9]+)$/i.test(key))return readable(Number(key));
  return Object.hasOwn(labels,key)?labels[key]:key.replaceAll('KC_','').replace('(','\n(');
 }
 const exportImage=el('button','','导出全部层 SVG');
 const draw=()=>{
  const fallback={layouts:{keymap:data.layout[0].map((row,r)=>row.map((_,c)=>r+','+c))}};
  const layout=definition||fallback;
  const keys=parseLayout(layout).filter(k=>definition||data.layout.some(l=>l[k.row][k.col]!==-1));
  exportImage.onclick=async()=>{
   exportImage.disabled=true;
   try{
    const visible=visibleLayout(keys,layout.layouts.labels||[],data.layout_options??0);
    const layers=data.layout.map((rows,i)=>visible.map(k=>format(k.encoder?data.encoder_layout?.[i]?.[k.row]?.[k.col]:rows[k.row][k.col])));
    await downloadLayers(layout.name||name,visible,layers);
   }catch(e){info.textContent=e.message}finally{exportImage.disabled=false}
  };
  matrix.replaceChildren();
  drawBoard(matrix,false,true,false,{definition:layout,keys,options:data.layout_options??0,format,describe,layers:data.layout,current:index,
   value:k=>k.encoder?data.encoder_layout?.[index]?.[k.row]?.[k.col]:data.layout[index][k.row][k.col]});
  fit();
  inspect.textContent='悬停或点击按键，查看原始键码和各层映射';
  info.classList.toggle('loaded',!!layoutName);
  info.textContent=layoutName?'已加载 '+layoutName+' · '+matrix.querySelectorAll('.key').length+' 个按键':definition?'物理布局 · '+(definition.name||'已加载'):'当前按矩阵预览，选择对应的布局 JSON 可还原实际键位。';
  toolbar.querySelectorAll('[data-layer]').forEach(b=>b.classList.toggle('active',Number(b.dataset.layer)===index));
 };
 toolbar.append(el('span','layer-label','键层'));
 data.layout.forEach((_,i)=>{const b=el('button','',String(i));b.dataset.layer=i;b.onclick=()=>{index=i;draw()};toolbar.append(b)});
 info.setAttribute('role','status');
 if(mismatch)info.after(el('div','vil-error',mismatch));
 const choose=importPicker('选择布局 JSON','.json,application/json',async file=>{
  const previous=definition,previousName=layoutName;
  info.classList.remove('loaded');
  info.textContent='正在读取 '+file.name;
  try{
   if(file.size>4*1024*1024)throw Error('布局文件不能超过 4 MB');
   const d=parseLayoutFile(await file.text());
   if(!matches(d))throw Error(`JSON 矩阵为 ${d.matrix.rows} × ${d.matrix.cols}，当前 VIL 需要 ${rows} × ${cols}`);
   definition=d;layoutName=file.name;draw();
  }catch(e){
   if(definition!==previous){definition=previous;layoutName=previousName;draw()}
   info.classList.remove('loaded');
   info.textContent=file.name+' 加载失败，'+e.message;
  }
 });
 tools.append(toggle,choose,exportImage);draw();
 $('#security-dialog')?.close();
 const details=el('details'),summary=el('summary','','完整配置'),text=el('textarea');text.readOnly=true;text.value=stringifyVil(data);details.append(summary,text);dialog.append(details);
 const actions=el('div','actions'),save=button('另存为 .vil',()=>saveFile(()=>stringifyVil(data),name));actions.append(save);
 const device=kb;
 if(device)actions.append(button('导入当前键盘',async()=>{
  if(kb!==device)throw Error('键盘连接已变化，请重新读取文件');
  if(!confirm('将此 VIL 配置写入当前键盘？'))return;
  const baseline=await snapshot();const next=vilToSnapshot(data,baseline,codes,encodeMacro);validateSnapshot(next);await restore(next);
  dialog.close();dialog.remove();await loadCodes();await render();notice('VIL 配置已导入键盘。');
 },'primary'));
 else actions.prepend(el('small','muted','连接键盘后重新打开文件即可导入'));
 dialog.append(actions);document.body.append(dialog);close.onclick=()=>dialog.close();dialog.showModal();fit();
}
const layoutFile=$('#layout-file');
function layoutPickerLabel(){return importPicker('导入物理布局 .json',layoutFile.accept,loadLayoutFile)}
layoutFile.onchange=()=>{const file=layoutFile.files[0];layoutFile.value='';if(file)loadLayoutFile(file)};
async function loadLayoutFile(file){
 // The native picker opens immediately. Only parsing waits for an active operation.
 while(busy)await new Promise(resolve=>setTimeout(resolve,50));
 await run(async()=>{
 if(file.size>4*1024*1024)throw Error('布局文件不能超过 4 MB');
 notice('正在读取布局 JSON：'+file.name);
 const definition=parseLayoutFile(await file.text());
 if(kb&&(definition.matrix.rows!==kb.rows||definition.matrix.cols!==kb.cols))throw Error('JSON 矩阵尺寸与已连接键盘不匹配');
 const parsed=parseLayout(definition);
 $('#security-dialog')?.close();
 keydefs=parsed;previewOptions=0;selected=null;page=0;
 if(kb){kb.definition={...kb.definition,name:definition.name||kb.definition.name,layouts:definition.layouts};notice('布局已载入，键值来自已连接键盘。')}
 else{previewDefinition=definition;notice('布局预览：显示矩阵位置与旋钮方向，连接设备后可读取真实键值。')}
 await render();
 });
};
function renderLayoutPreview(){
 document.body.classList.add('device-ready');$('#title').textContent=previewDefinition.name||'JSON 布局预览';$('#subtitle').textContent=`本地 JSON · ${previewDefinition.matrix.rows} × ${previewDefinition.matrix.cols} 矩阵 · 尚未连接设备`;
 const p=panel();p.classList.add('mapping-panel');
 p.append(button('退出布局',async()=>{previewDefinition=null;previewOptions=0;keydefs=[];$('#notice').replaceChildren();await render()}));
 drawLayoutChoices(p);drawBoard(p,false,true);const info=el('p','muted','点击按键查看矩阵位置；圆形按键表示 JSON 定义的旋钮方向。');info.id='selection';p.append(info);
}
function drawLayoutChoices(parent){
 const definition=kb?kb.definition:previewDefinition,labels=definition?.layouts?.labels||[];
 if(!labels.length){const row=el('div','layout-choices');row.append(el('span','layout-choices-title','布局'),el('span','muted','默认布局'));const load=layoutPickerLabel();row.append(load);parent.append(row);return;}
 const row=el('div','layout-choices');row.append(el('span','layout-choices-title','布局'));
 for(const choice of layoutChoices(labels,kb?kb.layoutOptions:previewOptions)){
  const group=el('label','layout-choice');group.append(el('span','',choice.title));
  const control=el(typeof labels[choice.index]==='string'?'input':'select');
  if(control.tagName==='INPUT'){control.type='checkbox';control.checked=choice.value===1}
  else{choice.options.forEach((name,i)=>{const option=el('option','',name);option.value=i;control.append(option)});control.value=choice.value}
  control.onchange=()=>run(async()=>{const value=control.type==='checkbox'?Number(control.checked):Number(control.value),packed=changeLayoutChoice(labels,kb?kb.layoutOptions:previewOptions,choice.index,value);try{const testing=control.closest('dialog.device-options'),resume=testing&&!!matrixTimer;if(kb)await kb.setOptions(packed);else previewOptions=packed;selected=null;await render();if(testing){await openDeviceOptions(pages[9][1],layoutUI);if(resume&&matrixStart)await matrixStart()}}catch(e){if(control.type==='checkbox')control.checked=choice.value===1;else control.value=choice.value;throw e}});
  group.append(control);row.append(group);
 }
 parent.append(row);
}
function layerBar(p,changeLayer){
 const bar=el('div','toolbar layers');bar.setAttribute('role','group');bar.setAttribute('aria-label','Layer');bar.append(el('span','layer-label','键层'));
 for(let i=0;i<kb.layers;i++){
  const b=button(String(i),async()=>{if(changeLayer)return changeLayer(i,bar);layer=i;selected=null;await render()},i===layer?'active':'');
  b.setAttribute('aria-label',`切换到第 ${i} 层`);b.setAttribute('aria-pressed',String(i===layer));bar.append(b);
 }
 p.append(bar);
}
function drawModifierLegend(button,code,k){
 button.dataset.tone=keyTone(code);
 const template=modifierTemplates.get(code&0xff00);
 if(!template)return;
 const host=button.querySelector('.compound-legend')||button;host.replaceChildren();
 const title=(officialLabels[template]||template).replace(/\s*\(kc\)/,'').replace(/_T$/,'');
 host.append(el('span','modifier-name',title));
 const base=el('span','modifier-base',code&255?label(code&255):'');
 base.setAttribute('role','button');base.setAttribute('aria-label','选择基础按键');
 base.onclick=event=>{event.stopPropagation();run(()=>openKeyPicker(code&255,async value=>{if(value>255){notice('请选择基础按键');return}selected=k;await applyCode((code&0xff00)|value)},'选择基础按键',{basicOnly:true}))};
 host.append(base);button.classList.add('modifier-key');
}
const boardKeys=new WeakMap();
function updateLegend(button,k,code){
 const text=label(code);
 if(k.encoder){
  button.querySelector('.encoder-legend').textContent=text;
  button.setAttribute('aria-label','旋钮 '+(k.row+1)+' '+encoderDirection(k.col)+' '+text.replaceAll('\n',' '));
 }else{
  button.classList.remove('modifier-key');
  (button.querySelector('.compound-legend')||button).textContent=text;
  drawModifierLegend(button,code,k);
 }
 if(!k.encoder) button.setAttribute('aria-label',text+' · '+pointLabel(k)+' · '+hex(code));
 if(k.encoder || kb.layers<2) button.title=text+' · '+hex(code);
}
async function loadEncoders(device,index,keys){
 const values=new Map();
 for(const {k} of keys)if(k.encoder&&!values.has(k.row))values.set(k.row,await device.encoder(index,k.row));
 return values;
}
async function changeLayer(index,bar){
 const panel=bar.closest('.mapping-panel'),device=kb;
 if(index===layer)return;
 const keys=boardKeys.get(panel.querySelector('.keyboard'));
 const values=await loadEncoders(device,index,keys);
 if(device!==kb||!panel.isConnected)return;
 for(const {k,b} of keys){
  const code=k.encoder?values.get(k.row)[k.col]:device.code(index,k.row,k.col);
  if(k.encoder||code!==device.code(layer,k.row,k.col))updateLegend(b,k,code);
  b.classList.remove('selected');
 }
 layer=index;selected=null;encoderValues=values;
 panel.querySelector('#selection').textContent='';
 bar.querySelectorAll('button').forEach((b,i)=>{
  b.classList.toggle('active',i===index);
  b.setAttribute('aria-pressed',String(i===index));
 });
}
function drawBoard(p,test=false,preview=false,adc=false,vil=null){
 const wrap=el('div','boardWrap'),board=el('div','keyboard');
 const keys=[];
 const definition=vil?.definition??(preview?previewDefinition:kb.definition);
 const defs=visibleLayout(vil?.keys??keydefs,definition.layouts.labels||[],vil?.options??(preview?previewOptions:kb.layoutOptions)).filter(k=>!adc||!k.encoder),bounds=layoutBounds(defs),unit=test?51:61.2,keyGap=test?5:6;
 board.style.width=bounds.width*unit+'px';board.style.height=bounds.height*unit+'px';
 for(const k of defs){
  if(!preview&&!k.encoder&&(k.row>=kb.rows||k.col>=kb.cols))continue;
  if(k.encoder&&![0,1].includes(k.col))continue;
  const code=preview?undefined:k.encoder?encoderValues.get(k.row)?.[k.col]:kb.code(layer,k.row,k.col);
  const b=el('button',k.encoder?'encoder-key layout-encoder':'key');
  if(k.encoder){b.append(el('span','encoder-legend',preview?`E${k.row+1}`:code===undefined?'…':label(code)),el('span','encoder-direction',encoderDirection(k.col)));b.dataset.encoder=k.row;b.dataset.direction=k.col;b.setAttribute('aria-label',`旋钮 ${k.row+1} ${encoderDirection(k.col)} ${code===undefined?'':label(code).replaceAll('\n',' ')}`)}
  else{if(test&&!adc&&testedKeys.has(`${k.row},${k.col}`))b.classList.add('tested');b.textContent=adc?'—':preview?(previewDefinition?.previewLabels?.[`${k.row},${k.col}`]??`${k.row},${k.col}`):label(code);b.dataset.coord=k.row+','+k.col}
  if(!test&&!vil&&selected&&!!selected.encoder===!!k.encoder&&selected.row===k.row&&selected.col===k.col)b.classList.add('selected');
  if(adc){b.classList.add('adc-key');b.setAttribute('aria-label',`矩阵 ${k.row},${k.col}，ADC 未读取`)}
  b.title=adc?`矩阵 ${k.row},${k.col} · ADC 未读取`:k.encoder?`旋钮 ${k.row+1} · ${encoderDirection(k.col)} · JSON (${k.x}, ${k.y})`:`矩阵 ${k.row},${k.col} · ${preview?'布局位置':hex(code)}`;
  Object.assign(b.style,{left:(k.x-bounds.minX)*unit+'px',top:(k.y-bounds.minY)*unit+'px',width:k.w*unit-keyGap+'px',height:k.h*unit-keyGap+'px'});
  const shape=keyRectangles(k).length>1?keyShape(k,unit,keyGap):null;
  if(!k.encoder&&shape?.compound){
   b.classList.add('compound-key');
   const legend=el('span','compound-legend',b.textContent);b.textContent='';
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('aria-hidden','true');
   svg.innerHTML=`<path class="shape-shadow" d="${shape.fill}" transform="translate(0 3)"/><path class="shape-fill" d="${shape.fill}"/><path class="shape-outline" d="${shape.outline}"/>`;
   b.append(svg,legend);
  }
  if(!preview&&!test&&!k.encoder)drawModifierLegend(b,code,k);
  if(k.r){b.style.transformOrigin=`${(k.rx-k.x)*unit}px ${(k.ry-k.y)*unit}px`;b.style.transform=`rotate(${k.r}deg)`}
  b.onclick=()=>{if(test)return;if(preview){$('#selection').textContent=k.encoder?`旋钮 ${k.row+1} · ${encoderDirection(k.col)} · 坐标 ${k.x},${k.y}`:`矩阵 ${k.row},${k.col} · 坐标 ${k.x},${k.y} · 尺寸 ${k.w} × ${k.h}`;return;}selected=k;board.querySelector('.selected')?.classList.remove('selected');b.classList.add('selected');$('#selection').textContent=pointLabel(k)};
  if(vil){
   const raw=vil.value(k);
   const legend=b.querySelector('.compound-legend,.encoder-legend')||b;
   legend.textContent=vil.format(raw);
   b.title=k.row+','+k.col+' · '+(raw??'—');
   b.onmouseenter=b.onfocus=b.onclick=()=>vil.describe(k,raw);
   b.classList.toggle('vil-code',legend.textContent.startsWith('0x'));
   b.setAttribute('aria-label',legend.textContent+' · '+b.title);
   b.removeAttribute('title');
  }
  if(!k.encoder && !test && !adc && !vil && !preview && kb.layers>1) {
   b.setAttribute('aria-label',b.textContent+' · '+b.title);
   b.removeAttribute('title');
  }
  board.append(b);
  if(!preview&&!test)keys.push({k,b});
 }
 keys.sort((a,b)=>a.k.y-b.k.y||a.k.x-b.k.x);
 boardKeys.set(board,keys);
 if(!vil&&!preview&&!test&&!adc) bindLayerTip(board,kb.layers,()=>layer,kb.code.bind(kb),label);
 wrap.append(board);p.append(wrap);
 return keys;
}
function pointLabel(key){
 return !key?'':key.encoder?'旋钮 '+(key.row+1)+' · '+encoderDirection(key.col):'点位　'+key.row+' 行 · '+key.col+' 列';
}
// Queue one background probe at a time so user commands can run between probes.
function checkOption(device,id){
 device.optionChecks??=new Map();
 if(!device.optionChecks.has(id)){
  const probe=()=>id==='profiles'?supportsProfiles(device):hasOption(device,id);
  const background=[11,13,'profiles'].includes(id);
  const result=background?(device.probeQueue??Promise.resolve()).then(probe):probe();
  if(background)device.probeQueue=result.catch(()=>false);
  device.optionChecks.set(id,result);
 }
 return device.optionChecks.get(id);
}
// Probe only GET commands. An unsupported command may echo the entire request.
async function hasOption(device,id){
 if(id===3)return ['vialrgb','qmk_rgblight','qmk_backlight','qmk_backlight_rgblight'].includes(device.definition.lighting);
 if(id!==11&&id!==13)return true;
 const prefix=id===11?[0x15,0,2]:[0x18,0];
 try{
  for(const marker of [0xa5,0x5a]){
   const reply=await device.t.send([...prefix,marker,marker],{retry:false});
   if(reply.length!==32||prefix.some((v,i)=>reply[i]!==v))return false;
   const value=read16(reply,prefix.length);
   if(value!==marker*257)return id===13||value<=1024;
  }
 }catch(e){console.debug(pages[id][1]+'检测失败 '+e.message)}
 return false;
}
const expandedLayouts=new WeakMap();
function layoutPanel(host,controls,exportImage,device){
 const tools=el('div','mapping-options layout-tools'),panel=el('div','layout-grid');
 drawLayoutChoices(panel);
 const row=panel.firstElementChild,count=row.querySelectorAll('.layout-choice').length;
 const toggle=el('button','layout-toggle','物理布局');
 toggle.append(el('span','layout-count',String(count||'默认')));
 panel.id='physical-options';
 toggle.setAttribute('aria-controls',panel.id);
 panel.popover='auto';
 panel.setAttribute('aria-label','物理布局');
 toggle.popoverTargetElement=panel;
 function position(){
  const rect=toggle.getBoundingClientRect(),w=document.documentElement.clientWidth;
  const edge=controls.getBoundingClientRect().bottom;
  const below=innerHeight-edge-22,above=rect.top-22;
  const flip=below<230&&above>below;
  panel.style.right=Math.max(12,Math.min(w-rect.right,w-panel.offsetWidth-12))+'px';
  panel.style.top=flip?'auto':edge+10+'px';
  panel.style.bottom=flip?innerHeight-rect.top+10+'px':'auto';
  panel.style.maxHeight=Math.max(100,flip?above:below)+'px';
 }
 const cleanup=()=>{
  window.removeEventListener('resize',position);
  window.removeEventListener('scroll',position,true);
  removal.disconnect();
 };
 const removal=new MutationObserver(()=>{if(!panel.isConnected)cleanup()});
 panel.addEventListener('beforetoggle',event=>{
  const open=event.newState==='open';
  toggle.setAttribute('aria-expanded',String(open));
  if(open){
   expandedLayouts.set(device,expandedLayouts.get(device)??0);
   removal.observe(document.body,{childList:true,subtree:true});
   window.addEventListener('resize',position);
   window.addEventListener('scroll',position,true);
   requestAnimationFrame(()=>{if(panel.matches(':popover-open')){position();row.scrollTop=expandedLayouts.get(device)??0}});
  }else{
   cleanup();
   queueMicrotask(()=>{if(panel.isConnected&&!panel.matches(':popover-open'))expandedLayouts.delete(device)});
  }
 });
 row.onscroll=()=>{if(panel.matches(':popover-open'))expandedLayouts.set(device,row.scrollTop)};
 const close=el('button','layout-dismiss','×');
 close.setAttribute('aria-label','关闭物理布局');
 close.onclick=()=>panel.hidePopover();
 const heading=el('div','layout-heading');
 heading.append(el('strong','','物理布局'),el('span','muted',count?'更改后自动写入键盘':'当前使用默认布局'),layoutPickerLabel(),close);
 row.querySelector('.layout-choices-title').remove();
 if(!count)row.remove();
 panel.prepend(heading);
 tools.append(exportImage,toggle);controls.append(tools);host.append(controls,panel);
 if(expandedLayouts.has(device))queueMicrotask(()=>{
  if(panel.isConnected)panel.showPopover();
 });
}
async function keymap(){
 const p=panel();p.classList.add('mapping-panel');const controls=el('div','mapping-controls');const group=el('div','layer-group');layerBar(group,changeLayer);
 const point=el('span','key-point',pointLabel(selected));point.id='selection';point.setAttribute('role','status');
 group.append(point);controls.append(group);
 const options=el('div','mapping-options');
 for(const [id,mount] of [[3,mountLighting],[8,mountSettings],[13,mountSleep],[9,layoutUI],[11,mountEcCalibration]]){
  const title=pages[id][1],trigger=button(title,()=>openDeviceOptions(title,mount));
  trigger.setAttribute('aria-haspopup','dialog');
  addIcon(trigger,id);
  trigger.hidden=true;
  checkOption(kb,id).then(supported=>{trigger.hidden=!supported});
  options.append(trigger);
 }
 const profiles=button('设备名称定义',()=>openDeviceOptions('设备名称定义',mountProfiles));
 profiles.setAttribute('aria-haspopup','dialog');
 addIcon(profiles,'profiles');
 profiles.hidden=true;
 checkOption(kb,'profiles').then(supported=>{profiles.hidden=!supported});
 options.append(profiles);
 const safety=button('文件备份',()=>openSecurity('文件备份'));
 const boot=button('进入 Boot 模式',()=>openDeviceOptions('进入 Boot 模式',(host,device)=>{
  host.append(el('p','','键盘将断开连接并进入固件刷写模式。若设备已锁定，还需按住物理解锁按键。'));
  const dialog=host.closest('dialog'),cancel=el('button','','取消');
  cancel.onclick=()=>dialog.close();
  const enter=button('确认进入',async()=>{dialog.close();if(kb===device)await rebootToBootloader()},'primary');
  const actions=el('div','boot-actions');actions.append(cancel,enter);host.append(actions);
 }));
 for(const trigger of [safety,boot])trigger.setAttribute('aria-haspopup','dialog');
 addIcon(safety,10);addIcon(boot,"boot");
 const exportImage=button('导出全部层 SVG',async()=>{
  exportImage.disabled=true;
  try{
   const layers=[];
   for(let i=0;i<device.layers;i++){
    const encoders=await loadEncoders(device,i,keys);
    if(kb!==device)throw Error('键盘连接已变化');
    layers.push(keys.map(({k})=>{
     const code=k.encoder?encoders.get(k.row)[k.col]:device.code(i,k.row,k.col);
     return code===0?'N/C':code===1?'▽':label(code);
    }));
   }
   await downloadLayers(device.definition.name||'ZOROKB',keys.map(({k})=>k),layers);
  }finally{exportImage.disabled=false}
 });
 addIcon(exportImage,14);
 options.append(safety,boot);
 controls.append(options);
 layoutPanel(p,controls,exportImage,kb);
 const device=kb,keys=drawBoard(p);
 const edit=panel();edit.classList.add('selector-panel');
 await selector(edit,currentPaletteTab);
 if(!p.isConnected||device!==kb)return;
 const values=await loadEncoders(device,layer,keys);
 if(!p.isConnected||device!==kb)return;
 encoderValues=values;
 for(const {k,b} of keys)if(k.encoder)updateLegend(b,k,values.get(k.row)[k.col]);
}
async function cardSummaries(type,device=kb,format=label){
 if(type==='macro'){const macroData=await device.macros();return macroData.map((bytes,i)=>describeMacro(decodeMacro(bytes),i,format))}
 const id={tap:0,combo:1,override:2,repeat:3}[type],entries=[];
 for(let i=0;i<device.counts[id];i++){
  entries.push(describeCard(type,await device.dynamic(id,i),format));
 }
 return entries;
}
async function selector(host,initialTab){
 // Basic key selection must not wait for macro USB reads. Macro loads on demand.
 const device=kb,format=label;
 const palette=await mountPalette(host,{codes,label,userKeys,openKeyPicker,layers:kb.layers,macroCount:kb.macroCount,tapCount:kb.counts[0],comboCount:kb.counts[1],overrideCount:kb.counts[2],repeatCount:kb.counts[3],initialTab,onTabChange:tab=>{currentPaletteTab=tab},act:run,pick:applyCode,readCards:type=>cardSummaries(type,device,format),subscribe:device.viewCache.subscribe,editCard:openEntry});
 if(!host.isConnected){palette.dispose();return}
 currentPalette=palette;
}
async function entryOverview(tab){const p=panel();await selector(p,tab)}
async function openEntry(type,index){
 const modal=$('#modal');modal.classList.toggle('advanced-editor',type==='override'||type==='repeat');modal.classList.toggle('macro-editor',type==='macro');$('#modalBody').replaceChildren();$('#modalTitle').textContent=type==='macro'?`编辑 M${index}`:type==='tap'?`编辑 TD(${index})`:type==='repeat'?`编辑 Alt Repeat Key ${index}`:type==='override'?`编辑 Key Override ${index}`:`编辑 Combo ${index}`;
 editorHost=$('#modalBody');try{if(type==='macro')await macroUI(index);else await dynamicUI(type==='tap'?0:type==='override'?2:type==='repeat'?3:1,index)}finally{editorHost=null}
 if(!modal.open)modal.showModal();
}
async function applyCode(code){
  const written=selected;
  if(!written)throw Error('请先选择一个按键或旋钮方向');
  if(written.encoder){await kb.setEncoder(layer,written.row,written.col,code)}
  else{await kb.setKey(layer,written.row,written.col,code)}
  // Update only the changed key: retain the selector, active tab and scroll position.
  const target=written.encoder?document.querySelector(`.layout-encoder[data-encoder="${written.row}"][data-direction="${written.col}"]`):document.querySelector(`.key[data-coord="${written.row},${written.col}"]`);
  if(written.encoder){const values=encoderValues.get(written.row);if(values)values[written.col]=code}
  if(target)updateLegend(target,written,code);
  if(selected===written&&target){
   const keys=boardKeys.get(target.closest('.keyboard'));
   const next=keys[keys.findIndex(item=>item.b===target)+1]?.b;
   if(next)next.click();
   else{target.classList.remove('selected');selected=null;$('#selection').textContent=''}
  }

}
async function encoders(){const p=panel('旋钮映射');layerBar(p);const ids=[...new Set(keydefs.filter(k=>k.encoder).map(k=>k.row))];if(!ids.length){p.append(el('p','','设备定义没有旋钮。'));return}for(const id of ids){const values=await kb.encoder(layer,id),box=el('div','panel');box.append(el('h3','',`旋钮 ${id}`));const a=field(box,'方向 0（固件定义）',values[0]),b=field(box,'方向 1（固件定义）',values[1]);box.append(button('写入旋钮',async()=>{await kb.setEncoder(layer,id,0,parse(a.value));await kb.setEncoder(layer,id,1,parse(b.value));notice('旋钮映射已写入')}));p.append(box)}}
function keyPickerButton(value,onChange,title='选择按键'){
 const b=el('button','key-value-button',label(value)||'▽');b.type='button';b.value=value;b.title=title+' · '+hex(value);b.setAttribute('aria-label',title+'：'+(label(value).replaceAll('\n',' ')||'空按键'));
 b.onclick=()=>run(()=>openKeyPicker(Number(b.value),code=>{b.value=code;b.textContent=label(code)||'▽';b.title=title+' · '+hex(code);b.setAttribute('aria-label',title+'：'+(label(code).replaceAll('\n',' ')||'空按键'));onChange?.(code)},title));return b;
}
async function openKeyPicker(value,onChange,title,options={}){
 const dialog=el('dialog','key-picker-dialog'),head=el('div','key-picker-header'),current=el('span','key-picker-current',label(value)||'▽'),close=el('button','','关闭');
 head.append(el('strong','',title),current,close);const host=el('div','key-picker-content');dialog.append(head,host);document.body.append(dialog);
 let picker;
 dialog.addEventListener('close',()=>{picker?.dispose();dialog.remove()},{once:true});
 const dismiss=()=>dialog.close();close.onclick=dismiss;dialog.addEventListener('cancel',event=>{event.preventDefault();dismiss()});dialog.showModal();
 const device=kb,format=label;
 try{picker=await mountPalette(host,{codes,label,userKeys,openKeyPicker,layers:device.layers,macroCount:device.macroCount,tapCount:device.counts[0],comboCount:device.counts[1],overrideCount:device.counts[2],repeatCount:device.counts[3],initialTab:'Basic',basicOnly:!!options.basicOnly,act:run,pick:async code=>{integer(code);await onChange(code);dismiss()},readCards:type=>cardSummaries(type,device,format),subscribe:device.viewCache.subscribe,allowEdit:false,editCard:openEntry});if(!dialog.open)picker.dispose()}
 catch(e){dismiss();throw e}
}
const dynamicNames=[['短按','长按','双击','短按后长按','判定时间（ms）'],['输入键 1','输入键 2','输入键 3','输入键 4','输出键'],['触发键','替换键','生效层位掩码','必需修饰位','排除修饰位','抑制修饰位','选项位（128 为启用）'],['原按键','替代按键','允许修饰位','选项位（8 为启用）']];
async function dynamicUI(type,initialIndex=0){
 const p=panel(['Tap Dance','Combo','Key Override','Alt Repeat Key'][type]);if(!kb.counts[type]){p.append(el('p','','当前固件未提供此功能。'));return}
 const s=select(p,Array.from({length:kb.counts[type]},(_,i)=>[i,String(i)]),initialIndex);s.setAttribute('aria-label','编号');const layout=el('div','entry-workspace'),body=el('div'),preview=el('div','entry-live');
 layout.append(body,preview);p.append(layout);
 if(editorHost){
  p.classList.add('action-editor',type<2?'gesture-editor':'rule-editor');
  $('#modalTitle').textContent=p.querySelector('h3').textContent;
  p.querySelector('h3').textContent=['动作编号','组合编号','规则编号','规则编号'][type];
  for(const option of s.options)option.textContent=type===0?'TD('+option.value+')':'# '+option.value;
 }
 let readDraft;
 function refresh(){
  const {demo}=describeCard(['tap','combo','override','repeat'][type],readDraft(),label);
  if(demo.configured)demo.status=demo.status.replace('配置预览','编辑预览');
  const view=cardDemo(demo);
  if(type===0){
   view.querySelector('strong').textContent=demo.configured?'动作预览':'动作示例 · 尚未配置';
   view.querySelector('small')?.remove();
  }
  preview.replaceChildren(view);
 }
 function picker(value,change,title){
  return keyPickerButton(value,code=>{change?.(code);refresh()},title);
 }
 body.addEventListener('change',refresh);
 body.addEventListener('input',refresh);
 body.addEventListener('click',event=>{if(event.target.closest('.advanced-layer-tools'))refresh()});
 async function load(reset=false){const index=Number(s.value);const values=reset?[[0,0,0,0,200],[0,0,0,0,0],[0,0,0,0,0,0,0],[0,0,0,0]][type].slice():[...await kb.dynamic(type,index)];body.replaceChildren();
  if(type===2||type===3){const read=buildAdvancedEntry(body,type,values,{keyButton:picker});readDraft=read;refresh();const actions=el('div','actions');actions.append(button('重置',()=>load(true)),button('保存',async()=>{await kb.dynamic(type,index,read());notice('配置已保存');if($('#modal').open)$('#modal').close()},'primary'));layout.querySelector(':scope > .actions')?.remove();layout.append(actions);return}
  const inputs=values.map((value,i)=>{
   const isKey=type===0?i<4:type===1?true:i<2;
   if(!isKey)return field(body,dynamicNames[type][i],value,(type===2&&i>=3||type===3&&i>=2)?255:65535);
   const row=el('div','field'),name=dynamicNames[type][i],key=picker(value,null,name);row.append(el('label','',name),key);body.append(row);return key;
  });
  readDraft=()=>inputs.map(input=>Number(input.value));refresh();
  const actions=el('div','actions');actions.append(button('重置',()=>load(true)),button('保存',async()=>{await kb.dynamic(type,index,inputs.map((input,i)=>integer(input.value,(type===2&&i>=3||type===3&&i>=2)?255:65535)));notice('配置已保存');if($('#modal').open)$('#modal').close()},'primary'));body.append(actions);
 }
 let loaded=initialIndex;
 s.onchange=()=>{
  if(busy){s.value=loaded;return}
  run(async()=>{
   s.disabled=true;
   try{await load();loaded=Number(s.value)}
   catch(error){s.value=loaded;throw error}
   finally{s.disabled=false}
  });
 };
 await load();
}
function encodeMacro(actions){const out=[];for(const a of actions){if(a.type==='text'){const bytes=[...new TextEncoder().encode(a.value)];if(bytes.some(b=>b===0||b<=3))throw Error('文本不能包含宏控制字符');out.push(...bytes)}else if(a.type==='delay'){if(kb.version<2)throw Error('固件不支持延时');const n=integer(a.value,65024);out.push(1,4,n%255+1,Math.floor(n/255)+1)}else{let k=parse(a.value);const op={tap:1,down:2,up:3}[a.type];if(!op)throw Error('未知宏动作');if(kb.version>=2)out.push(1);if(k>255){if(kb.version<5)throw Error('固件不支持扩展宏键码');if(!(k&255))k=(k>>8)|0xff00;out.push(op+4,...u16(k))}else{if(!k)throw Error('宏动作不能使用空键码');out.push(op,k)}}}return out}
function decodeMacro(bytes){const a=[];let text=[];const flush=()=>{if(text.length){a.push({type:'text',value:new TextDecoder().decode(new Uint8Array(text))});text=[]}};for(let i=0;i<bytes.length;){let op=kb.version>=2?(bytes[i]===1?bytes[i+1]:0):(bytes[i]<=3?bytes[i]:0);if(!op){text.push(bytes[i++]);continue}flush();i+=kb.version>=2?2:1;if(op===4){a.push({type:'delay',value:(bytes[i]-1)+(bytes[i+1]-1)*255});i+=2}else if(op>=1&&op<=7){let k=op>=5?read16(bytes,i):bytes[i];i+=op>=5?2:1;if(k>0xff00)k=(k&255)<<8;a.push({type:['tap','down','up'][(op-1)%4],value:hex(k)})}else throw Error('无法解析的宏操作')}flush();return a}
import {recordMacro,mouseLabel} from './macro-recorder.js?v=67';
import {timeline} from './macro-timeline.js';
async function macroUI(initialIndex=0){
 const p=panel();p.classList.add('macro-workspace');macros=await kb.macros();if(!kb.macroCount){p.append(el('p','','固件未启用宏。'));return}
 let index=initialIndex;const drafts=new Map(),tabs=el('div','macro-tabs'),body=el('div','macro-rows'),footer=el('div','macro-footer'),memory=el('span','muted');let actions=[];
 const tabButtons=macros.map((_,i)=>{const b=button('M'+i,()=>{drafts.set(index,actions);index=i;load()});tabs.append(b);return b});const preview=el('div','entry-live macro-live');
 let selected=0;
 const track=el('div','mt-track'),inspector=el('div','mt-inspector'),legend=el('div','mt-legend');
 legend.innerHTML='<span class="mt-down">▼ 按下</span><span class="mt-up">▲ 释放</span><span><span class="mt-down">▼</span><span class="mt-up">▲</span> 轻点 / 文本</span><span>点击键帽或时间编辑</span>';
 body.append(track);p.append(tabs,legend,body,inspector,preview,footer);
 function paint(){timeline(track,actions,v=>mouseLabel(parse(v),codes)??label(parse(v)).replace(/\s+/g,' '),selected,i=>{selected=i;draw()})}
 function usage(){
  preview.replaceChildren(cardDemo(describeMacro(actions,index,label,true).demo));
  try{const size=macros.reduce((sum,m,i)=>sum+(drafts.has(i)?encodeMacro(drafts.get(i)).length:m.length)+1,0);memory.textContent=`宏内存：${size} / ${kb.macroSize} 字节`}catch(e){memory.textContent=e.message}}
 const editText=button('编辑文本…',()=>{
  const dialog=el('dialog','macro-text-editor'),title=el('h3','','编辑 M'+index+' 文本'),input=el('textarea'),error=el('p','danger'),buttons=el('div','actions');
  input.setAttribute('aria-label','宏动作 JSON');input.spellcheck=false;
  input.value=JSON.stringify(actions.map(a=>[a.type,a.type==='text'?a.value:a.type==='delay'?Number(a.value):a.value]),null,2);
  const close=()=>{dialog.close();dialog.remove()};
  const apply=button('应用',()=>{try{
   const list=JSON.parse(input.value);if(!Array.isArray(list))throw Error('请输入动作数组');
   const next=list.flatMap(item=>{
    if(!Array.isArray(item)||!['text','tap','down','up','delay'].includes(item[0]))throw Error('动作格式无效');
    const [type,...values]=item;if(type==='text'){if(values.length!==1||typeof values[0]!=='string')throw Error('文本动作需要字符串');return [{type,value:values[0]}]}
    if(type==='delay'){if(values.length!==1)throw Error('延时动作需要一个数值');return [{type,value:integer(values[0],65024)}]}
    return values.map(value=>({type,value:hex(parse(value))}));
   });encodeMacro(next);actions=next;draw();close();
  }catch(e){error.textContent=e.message}});
  buttons.append(button('取消',close),apply);dialog.append(title,input,error,buttons);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 });
 const add=button('+ 添加动作',()=>{actions.push({type:'text',value:''});selected=actions.length-1;draw()});
 const record=button('● 录制按键',()=>{
  const used=macros.reduce((sum,m,i)=>sum+(drafts.has(i)?encodeMacro(drafts.get(i)).length:m.length)+1,0);
  recordMacro({codes,index,remaining:kb.macroSize-used,encode:encodeMacro,timing:kb.version>=2,
   append:steps=>{actions.push(...steps);selected=actions.length-1;draw();body.scrollTop=body.scrollHeight}});
 },'record-keys');
 const enter=button('轻点 Enter',()=>{actions.push({type:'tap',value:hex(codes.KC_ENTER??40)});selected=actions.length-1;draw()});
 const revert=button('重置',()=>{actions=[];draw()});
 const save=button('保存',async()=>{
  if((await kb.vial(5))[0]!==1)throw Error('请先在「文件备份」完成物理解锁');
  drafts.set(index,actions);const next=macros.map((m,i)=>drafts.has(i)?encodeMacro(drafts.get(i)):[...m]);
  await kb.saveMacros(next);macros=next;drafts.clear();notice('宏已保存');if($('#modal').open)$('#modal').close();
 },'primary');footer.append(editText,memory,record,add,enter,revert,save);
 function move(i,delta){const j=i+delta;if(j<0||j>=actions.length)return;[actions[i],actions[j]]=[actions[j],actions[i]];selected=j;draw()}
 function draw(){
  drafts.set(index,actions);tabButtons.forEach((b,i)=>b.classList.toggle('active',i===index));$('#modalTitle').textContent='编辑 M'+index;inspector.replaceChildren();
  selected=Math.max(0,Math.min(selected,actions.length-1));paint();
  track.querySelector('.mt-current')?.scrollIntoView({block:'nearest'});
  actions.forEach((a,i)=>{
   if(i!==selected)return;
   const row=el('div','macro-action'),arrows=el('div','macro-move'),up=button('←',()=>move(i,-1)),down=button('→',()=>move(i,1));
   up.disabled=i===0;down.disabled=i===actions.length-1;up.setAttribute('aria-label','上移动作');down.setAttribute('aria-label','下移动作');arrows.append(up,down);row.append(arrows);
   const type=select(row,[['text','Text'],['tap','Tap'],['down','Down'],['up','Up'],['delay','Delay (ms)']],a.type);
   type.onchange=()=>{a.type=type.value;a.value=a.type==='text'?'':a.type==='delay'?100:'0x0004';draw()};
   const value=el('div','macro-value');
   if(['tap','down','up'].includes(a.type))value.append(keyPickerButton(parse(a.value),code=>{a.value=hex(code);paint();usage()},'宏动作按键'));
   else{const input=el('input');input.type=a.type==='delay'?'number':'text';if(a.type==='delay'){input.min=0;input.max=65024}input.value=a.value;input.setAttribute('aria-label',a.type==='delay'?'延时（毫秒）':'输入文本');input.oninput=()=>{a.value=input.value;paint();usage()};value.append(input)}
   const remove=button('×',()=>{actions.splice(i,1);draw()},'macro-delete');remove.setAttribute('aria-label','删除动作');row.append(value,remove);inspector.append(row);
  });usage();
 }
 function load(){selected=0;actions=drafts.get(index)??decodeMacro(macros[index]);draw()}load();
}
async function mountProfiles(host,device,ui){
 const current=await readProfiles(device);
 const form=el('form','device-profiles');
 const hint=el('p','muted','名称最多 29 个 ASCII 字符。中文转拼音，无法转写的字符用 ? 代替。');
 const grid=el('div','profile-grid');
 const radio=el('section','profile-radio');
 const heading=el('h3','','2.4G 默认层');
 addIcon(heading,12);
 radio.append(heading);
 for(const title of ['连接方式','设备名称','默认层'])grid.append(el('strong','',title));
 const layers=Array.from({length:device.layers},(_,i)=>[i,'Layer '+i]);
 const fields=connectionProfiles(device).map(({id,channel,name,layer})=>{
  const label=el('label','',channel),input=name===null?null:el('input');
  const target=input?grid:el('div','profile-receiver');
  if(input)addIcon(label,id==='usb'?'usb':'bluetooth');
  else{
   label.textContent='接收器 '+id.slice(2);
   radio.append(target);
  }
  target.append(label);
  if(input){
   input.id=label.htmlFor='profile-'+id;
   input.setAttribute('aria-label',channel+' 设备名称');
   input.value=name;
   input.spellcheck=false;
   const convert=event=>{
    if(event.isComposing)return;
    const raw=input.value,value=asciiName(raw);
    if(raw===value)return;
    const cursor=asciiName(raw.slice(0,input.selectionStart)).length;
    input.value=value;
    input.setSelectionRange(cursor,cursor);
   };
   input.oninput=convert;
   input.oncompositionend=convert;
   grid.append(input);
  }
  const choice=select(target,layers,layer);
  if(!input)choice.id=label.htmlFor='profile-'+id;
  choice.setAttribute('aria-label',channel+' 默认层');
  return {id,input,choice};
 });
 function fill(saved){
  connectionProfiles(device,saved).forEach(({name,layer},i)=>{
   if(fields[i].input)fields[i].input.value=name;
   fields[i].choice.value=layer;
  });
 }
 const actions=el('div','boot-actions');
 const reset=el('button','','恢复默认'),save=el('button','primary','保存配置');
 reset.type='button';
 reset.onclick=()=>{fill();ui.notice('已填入示例默认值，请保存后重启设备或切换蓝牙 / 2.4G 信道。')};
 form.oninput=()=>ui.notice('有未保存的修改');
 form.onsubmit=event=>{
  event.preventDefault();
  if(device!==kb)return ui.notice('键盘已断开，请重新连接。');
  const data={};
  for(const {id,input,choice} of fields)data[id]=input?{name:asciiName(input.value),layer:Number(choice.value)}:{layer:Number(choice.value)};
  ui.run(async()=>{
   form.inert=true;
   ui.notice('正在写入并核对配置…');
   try{
    fill(await writeProfiles(device,data));
    ui.notice('配置已写入键盘并核对成功。');
   }catch(e){ui.notice('保存未完成，重新打开可查看键盘当前配置。'+e.message)}
   finally{form.inert=false}
  });
 };
 actions.append(reset,save);
 const note=el('p','profile-restart-note','保存后，需重启设备或切换蓝牙 / 2.4G 信道，配置才会生效。切换信道相当于重启设备。');
 form.append(grid,hint,radio,note,actions);
 host.append(form);
 fill(current);
}
async function openDeviceOptions(title,mount){
 const dialog=el('dialog','device-options'),header=el('div','security-dialog-header');
 const close=el('button','','关闭'),host=el('div'),feedback=el('div','security-feedback','正在读取…');
 feedback.setAttribute('role','status');
 dialog.setAttribute('aria-label',title);
 close.onclick=()=>dialog.close();
 dialog.onclose=()=>dialog.remove();
 header.append(el('h2','',title),close);
 dialog.append(header,feedback,host);
 document.body.append(dialog);
 dialog.showModal();
 const report=message=>{feedback.textContent=message};
 try{
  await mount(host,kb,{notice:report,run:fn=>run(async()=>{try{await fn()}catch(e){report('操作失败：'+e.message)}})});
  if(feedback.textContent==='正在读取…')feedback.textContent='';
 }catch(e){report('读取失败：'+e.message)}
}
async function layoutUI(q,device,{notice,run}){
 const dialog=q.closest('dialog');
 dialog.addEventListener('close',()=>{if(matrixStart===start){stopMatrix();matrixStart=null}},{once:true});
 const button=(title,fn)=>{const b=el('button','',title);b.onclick=()=>run(fn);return b};
 drawLayoutChoices(q);drawBoard(q,true);
 const wrap=q.querySelector('.boardWrap'),board=wrap.querySelector('.keyboard');
 dialog.classList.add('matrix-fit');
 const naturalWidth=parseFloat(board.style.width),naturalHeight=parseFloat(board.style.height);
 const horizontalSpace=node=>{
  const css=getComputedStyle(node);
  return ['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth'].reduce((n,k)=>n+parseFloat(css[k]),0);
 };
 dialog.style.width=Math.max(440,Math.ceil(naturalWidth+horizontalSpace(dialog)+horizontalSpace(wrap)+2))+'px';
 function fitMatrix(){
  const available=wrap.getBoundingClientRect().width-horizontalSpace(wrap)-1;
  if(available<=0||!naturalWidth||!naturalHeight)return;
  const scale=Math.min(1,available/naturalWidth,window.innerHeight*0.55/naturalHeight);
  board.style.zoom=String(scale);
 }
 const observer=new ResizeObserver(fitMatrix);
 observer.observe(wrap);
 window.addEventListener('resize',fitMatrix);
 dialog.addEventListener('close',()=>{
  observer.disconnect();
  window.removeEventListener('resize',fitMatrix);
 },{once:true});
 fitMatrix();
 q.append(el('p','muted','按住：蓝色 · 已按过：绿色。测试期间屏蔽网页键盘操作，请使用鼠标停止测试；切换布局保留测试记录。'));
 const keys=q.querySelectorAll('.key');
 const encoders=[...q.querySelectorAll('.layout-encoder')].map(b=>{
  const k={encoder:true,row:Number(b.dataset.encoder),col:Number(b.dataset.direction)};
  const id='encoder-'+k.row+'-'+k.col;
  b.classList.toggle('tested',testedKeys.has(id));
  return {b,k,id};
 });
 if(encoders.length){
  q.append(el('p','muted','旋钮按第 '+layer+' 层映射匹配浏览器输入。同键或鼠标滚轮也可能触发，系统拦截的音量键等无法检测。'));
  const values=await loadEncoders(device,layer,encoders);
  if(!dialog.open||device!==kb)return;
  for(const item of encoders){
   item.code=values.get(item.k.row)[item.k.col];
   updateLegend(item.b,item.k,item.code);
  }
 }
 function onOutput(event){
  if(!dialog.open||!q.isConnected||device!==kb)return;
  const code=encoderOutput(event,codes);
  if(!code)return;
  for(const item of encoders){
   if(item.code!==code)continue;
   testedKeys.add(item.id);
   item.b.classList.add('pressed','tested');
   clearTimeout(item.timer);
   item.timer=setTimeout(()=>item.b.classList.remove('pressed'),180);
  }
 }
 let lastFrame;
 const clearPressed=()=>{lastFrame=null;
  for(const {b,timer,id} of encoders){
   clearTimeout(timer);b.classList.remove('pressed');b.classList.toggle('tested',testedKeys.has(id));
  }
  keys.forEach(b=>b.classList.remove('pressed'))};
 const start=matrixStart=async()=>{
  if((await device.vial(5))[0]!==1)throw Error('请先到「文件备份」解锁设备');
  if(!dialog.open||kb!==device)return;
  stopMatrix();
  if(2+device.rows*Math.ceil(device.cols/8)>32)throw Error('矩阵超过单包容量');
  if(encoders.length)matrixOutput=onOutput;
  matrixTimer=setInterval(()=>{
   if(!dialog.open||!q.isConnected){stopMatrix();return}
   if(busy||document.hidden)return;
   run(async()=>{
   try{const data=await device.send(2,3);if(!dialog.open||kb!==device||matrixStart!==start)return;
    if(lastFrame&&data.every((v,i)=>v===lastFrame[i]))return;
    updateMatrixKeys(keys,data,device.rows,device.cols,testedKeys);
    lastFrame=data;}
   catch(e){stopMatrix();clearPressed();throw e}
  })},100);document.activeElement?.blur?.();notice('矩阵测试进行中，键盘输入已屏蔽，请使用鼠标操作。');
 };
 const actions=el('div','actions');actions.append(button('开始测试',matrixStart),button('停止测试',()=>{stopMatrix();clearPressed();notice('测试已停止，已测试记录保留。')}),button('清除测试记录',()=>{testedKeys.clear();clearPressed();keys.forEach(b=>b.classList.remove('tested'));notice('测试记录已清除。')}));q.append(actions);
}
async function security(host=null,refresh=render){
 const device=kb;
 const securityPanel=title=>{if(!host)return panel(title);const box=el('div','panel');box.append(el('h3','',title));host.append(box);return box};
 const lock=securityPanel('安全锁'),status=el('p','',device?'正在读取安全锁状态…':'设备未连接'),positions=el('p','muted',device?'':'连接键盘后可查看物理解锁按键。');lock.append(status,positions);
 const requireDevice=()=>{if(!device||kb!==device)throw Error('请先连接键盘')};
 const unlock=button('开始物理解锁',async()=>{
  requireDevice();await device.vial(6);notice('请持续按住上述物理按键。');
  for(let i=0;i<150;i++){requireDevice();const value=await device.vial(7);if(value[0]===1){notice('解锁成功');await refresh();return}await new Promise(resolve=>setTimeout(resolve,200))}
  throw Error('解锁等待超时，请重新尝试');
 }),setLock=button('锁定设备',async()=>{requireDevice();await device.vial(8);notice('设备已锁定');await refresh()});
 unlock.disabled=setLock.disabled=!device;lock.append(unlock,setLock);
 fileActions(securityPanel('备份与恢复'));
 const protocol=securityPanel('设备与协议');protocol.append(el('p','',device?`UID ${device.uid} · VIA ${device.via} · Vial ${device.version}`:'设备未连接'));
 protocol.append(el('p','muted','进入 Boot 模式后，请使用对应固件工具刷写。'));
 if(device){try{
  const value=await device.vial(5);if(kb!==device)return;
  status.textContent=value[0]===1?'设备当前已解锁':'设备当前已锁定';const coords=[];
  for(let i=2;i<32;i+=2)if(value[i]!==255&&value[i+1]!==255)coords.push(`${value[i]},${value[i+1]}`);
  positions.textContent='物理解锁需持续按住矩阵位置：'+(coords.join('、')||'无');
 }catch(e){status.textContent='安全锁状态读取失败：'+e.message}}
}
function parseVilOrBackup(text){const data=JSON.parse(text.replace(/^\uFEFF/,''));return data.format==='vial-studio-1'?data:parseVil(text)}
function download(data,name='vial-studio-backup.json'){return saveFile(()=>data,name)}
async function snapshot(){const data={format:'vial-studio-1',uid:kb.uid,rows:kb.rows,cols:kb.cols,layers:kb.layers,version:kb.version,keymap:Array.from(kb.keymap),layoutOptions:kb.layoutOptions,macros:await kb.macros(),dynamic:[],encoders:[],settings:{}};for(let t=0;t<4;t++){const entries=[];for(let i=0;i<kb.counts[t];i++)entries.push(await kb.dynamic(t,i));data.dynamic.push(entries)}for(const id of [...new Set(keydefs.filter(k=>k.encoder).map(k=>k.row))])for(let l=0;l<kb.layers;l++)data.encoders.push([l,id,await kb.encoder(l,id)]);const schema=await (await fetch('qmk_settings.json')).json(),supported=new Set(await kb.supportedSettings()),widths={};for(const tab of schema.tabs)for(const f of tab.fields)if(supported.has(f.qsid))widths[f.qsid]=f.width||1;for(const [id,w] of Object.entries(widths))data.settings[id]=[w,await kb.setting(Number(id),w)];return data}
function validateSnapshot(d){if(d.format!=='vial-studio-1'||d.uid!==kb.uid||d.rows!==kb.rows||d.cols!==kb.cols||d.layers!==kb.layers||d.version!==kb.version)throw Error('备份的设备、协议版本或矩阵不匹配');if(!Array.isArray(d.keymap)||d.keymap.length!==kb.keymap.length)throw Error('键位数据长度不匹配');d.keymap.forEach(x=>integer(x,255));if(!Array.isArray(d.macros)||!Array.isArray(d.dynamic)||d.dynamic.length!==4||!Array.isArray(d.encoders)||typeof d.settings!=='object')throw Error('备份字段不完整');d.macros.forEach(a=>{if(!Array.isArray(a))throw Error('宏结构错误');a.forEach(x=>{integer(x,255);if(!x)throw Error('宏内容不能包含终止符')})});for(const e of d.encoders){if(!Array.isArray(e)||e.length!==3||!Array.isArray(e[2])||e[2].length!==2)throw Error('旋钮结构错误');integer(e[0],kb.layers-1);integer(e[1],255);e[2].forEach(x=>integer(x))}for(const [id,v] of Object.entries(d.settings)){integer(id);if(!Array.isArray(v)||v.length!==2||![1,2,4].includes(v[0]))throw Error('设置字段错误');integer(v[1],2**(v[0]*8)-1)}d.dynamic.forEach((a,t)=>{if(a.length!==kb.counts[t])throw Error('动态条目数量不匹配');a.forEach(v=>{if(v.length!==[5,5,7,4][t])throw Error('动态字段数量不匹配');v.forEach((x,i)=>integer(x,(t===2&&i>=3||t===3&&i>=2)?255:65535))})});integer(d.layoutOptions,4294967295)}
async function restore(d){await kb.macros();if(d.macros.length!==kb.macroCount||d.macros.flatMap(a=>[...a,0]).length>kb.macroSize)throw Error('宏数量或容量不匹配');if((await kb.vial(5))[0]!==1)throw Error('恢复前请先解锁设备');for(let l=0;l<kb.layers;l++)for(let r=0;r<kb.rows;r++)for(let c=0;c<kb.cols;c++){const i=((l*kb.rows+r)*kb.cols+c)*2,n=d.keymap[i]*256+d.keymap[i+1];if(n!==kb.code(l,r,c))await kb.setKey(l,r,c,n)}for(const [l,id,v] of d.encoders)for(let dir=0;dir<2;dir++)await kb.setEncoder(l,id,dir,v[dir]);await kb.setOptions(d.layoutOptions);await kb.saveMacros(d.macros);for(let t=0;t<4;t++)for(let i=0;i<d.dynamic[t].length;i++)await kb.dynamic(t,i,d.dynamic[t][i]);for(const [id,[w,v]] of Object.entries(d.settings))await kb.setting(Number(id),w,v)}
$('#close').onclick=()=>{$('#modal').close();run(render)};render();

async function mountSleep(card,device,{notice,run}){
 const row=el('div','toolbar');
 const action=(title,fn,cls)=>{const b=el('button',cls,title);b.onclick=()=>run(fn);return b};
 card.classList.add('sleep-panel');const input=field(row,'睡眠时间',0);input.step='1';input.disabled=true;
 const status=el('p','muted','点击读取获取键盘当前设置。时间单位由固件定义。');
 let loaded=false;
 const read=action('读取睡眠时间',async()=>{const value=await readSleepTime(device.t);input.value=value;input.disabled=false;loaded=true;save.disabled=false;status.textContent=`当前保存值：${value}。时间单位由固件定义。`});
 const save=action('保存睡眠时间',async()=>{if(!loaded)return;const value=integer(input.valueAsNumber);save.disabled=read.disabled=input.disabled=true;try{const actual=await writeSleepTime(device.t,value);input.value=actual;status.textContent=`已保存：${actual}。`;notice('睡眠时间已写入，并读回确认。')}finally{save.disabled=read.disabled=input.disabled=false}},'primary');
 save.disabled=true;row.append(read,save);card.append(row,status);
 try{const value=await readSleepTime(device.t);input.value=value;input.disabled=false;loaded=true;save.disabled=false;status.textContent=`当前保存值：${value}。时间单位由固件定义。`}catch(e){status.textContent='读取失败：'+e.message+'，可点击读取重试。'}
}

const copyQQ=$('#copy-qq');
let copyTimer;
copyQQ.onclick=async()=>{
 const label=copyQQ.firstChild;
 try{
  await navigator.clipboard.writeText(copyQQ.querySelector('span').textContent);
  label.textContent='已复制 ';
 }catch{
  const selection=window.getSelection();
  selection.selectAllChildren(copyQQ.querySelector('span'));
  label.textContent='请手动复制 ';
 }
 clearTimeout(copyTimer);
 copyTimer=setTimeout(()=>label.textContent='QQ ',2000);
};
$('#show-wechat').onclick=()=>$('#wechat').showModal();
