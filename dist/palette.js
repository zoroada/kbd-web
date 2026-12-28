import {customDemo} from './card-demo.js?v=3';
import {openAnyKey} from './any-key.js';
import {installKeyHints,bilingualDescription,attachKeyHint} from './key-descriptions.js?v=lights1';
// SPDX-License-Identifier: GPL-2.0-or-later
// Layouts and categories are exported from the Vial desktop application.
const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text!==undefined)e.textContent=text;return e};
// ISO Enter extends 0.25 units left on the top row only.
function shapeIsoEnter(button) {
 button.classList.add('iso-enter');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 141 191');
 svg.setAttribute('preserveAspectRatio','none');
 svg.setAttribute('aria-hidden','true');
 svg.innerHTML='<path vector-effect="non-scaling-stroke" d="M12 1H129Q140 1 140 12V179Q140 190 129 190H37Q26 190 26 179V97Q26 90 19 90H12Q1 90 1 79V12Q1 1 12 1Z"/>';
 button.prepend(svg);
}
let paletteDataPromise;
function paletteData(){return paletteDataPromise??=Promise.all(['vial-palette.json','vial-descriptions.json'].map(async path=>{const response=await fetch(path);if(!response.ok)throw Error('选择区资料加载失败');return response.json()})).catch(e=>{paletteDataPromise=undefined;throw e})}
export async function mountPalette(host,ctx){
 const [data,descriptions]=await paletteData();
 const {codes,label,pick,act,macroCount,tapCount,comboCount,overrideCount=0,repeatCount=0,readCards,editCard,layers}=ctx;
 const tabs=ctx.basicOnly?['Basic','ISO/JIS','App, Media and Mouse']:['Basic','ISO/JIS','Layers','Quantum','Backlight','App, Media and Mouse','Tap Dance','Combo','Key Override','Alt Repeat Key','User','Macro'];
 const root=make('div','vial-selector'),nav=make('div','vial-tabs'),viewport=make('div','vial-tab-viewport');
 nav.setAttribute('role','tablist');root.append(nav,viewport);host.append(root);
 const hideHint=installKeyHints(root);
 const buttons=[];
 const userCodes=new Map(ctx.userKeys?.map(k=>[k.code,k]));
 const choose=(code)=>act(()=>pick(code));
 function key(name,code=codes[name]){if(!Number.isInteger(code))return null;const display=label(code);const b=make('button','palette-key',name.endsWith('(kc)')?name.replace('(kc)','\n(kc)').replace('LSFT','LSft').replace('LCTL','LCtl').replace('RSFT','RSft').replace('RCTL','RCtl'):display);b.dataset.tone=keyTone(code);const user=userCodes.get(code);if(user)b.cardDemo=customDemo(user);attachKeyHint(b,user?(user.custom?user.description:`用户自定义按键 ${code-codes.QK_KB}，具体功能由键盘固件定义。\n${user.description}; behavior is defined by the keyboard firmware.`):bilingualDescription(name,display,descriptions),name+' · 0x'+code.toString(16).padStart(4,'0'));b.setAttribute('aria-label',display.replaceAll('\n',' ')||'空按键');b.onclick=()=>{if(name.endsWith('(kc)')){act(async()=>{await ctx.openKeyPicker(0,base=>{if(base>255)throw Error('请选择基础按键');return pick(code|base)},'选择基础按键',{basicOnly:true})})}else choose(code)};return b}
 function flow(names,body){const f=make('div','key-flow');for(const name of names){const b=key(name);if(b){if(data.groups.KEYCODES_BACKLIGHT.includes(name))b.dataset.backlight=name;f.append(b)}}body.append(f)}
 function physical(rows,body){const wrap=make('div','palette-layout-scroll'),board=make('div','palette-layout');let y=0,max=0;
 for(const row of rows){let x=0,w=1,h=1;for(const item of row){if(typeof item==='object'){x+=item.x||0;y+=item.y||0;w=item.w||w;h=item.h||h;continue}const b=key(item);if(b){b.classList.add('layout-key');
 const extension=item==='KC_ENTER' && h===2 && rows===data.layouts.iso_100 ? .25 : 0;
 if(extension)shapeIsoEnter(b);
 Object.assign(b.style,{left:`${(x-extension)*100/23}%`,top:`${y*100/6.25}%`,width:`${(w+extension-.09)*100/23}%`,height:`${(h-.09)*100/6.25}%`});board.append(b)}x+=w;max=Math.max(max,x);w=h=1}y++}wrap.append(board);body.append(wrap)}
 function any(){const b=make('button','palette-key','Any');attachKeyHint(b,'手动输入 QMK 键码名称或十六进制数值，分配自定义按键。\nEnter a QMK keycode name or hexadecimal value to assign a custom key.','Any');b.onclick=()=>openAnyKey(ctx,choose);return b}
 const panels=new Map();let active=ctx.initialTab||'Basic',disposed=false;
 function prepare(tab){
  if(panels.has(tab))return panels.get(tab);
  const pane=make('div','vial-tab-body');panels.set(tab,pane);
  pane.append(make('p','muted','正在后台读取配置…'));
  build(tab,pane).catch(error=>{pane.replaceChildren();pane.append(make('p','muted','读取失败：'+error.message));const retry=make('button','','重新读取');retry.onclick=()=>{panels.delete(tab);const fresh=prepare(tab);if(active===tab)viewport.replaceChildren(fresh)};pane.append(retry)});
  return pane;
 }
 function draw(tab){if(active===tab&&viewport.firstChild)return;active=tab;ctx.onTabChange?.(tab);buttons.forEach((b,i)=>{b.classList.toggle('active',tabs[i]===tab);b.setAttribute('aria-selected',String(tabs[i]===tab))});viewport.replaceChildren(prepare(tab))}
 async function build(tab,body){body.replaceChildren();
 if(tab==='Basic'||tab==='ISO/JIS'){physical(data.layouts[tab==='Basic'?'ansi_100':'iso_100'],body);const extras=make('div','key-flow');extras.append(any());for(const n of [...data.groups.KEYCODES_SPECIAL,...data.groups.KEYCODES_SHIFTED]){const b=key(n);if(b)extras.append(b)}body.append(extras);return}
 if(tab==='User'){flow((ctx.userKeys||[]).map(k=>k.id),body);return}
 if(tab==='Quantum'){
  body.classList.add('quantum-compact');
  const columns=Array.from({length:8},()=>{const column=make('div','quantum-column');body.append(column);return column});
  const columnFor={'单次修饰':0,'组合修饰':1,'点按 / 长按':2,'双用途':2,'设备':3,'全键无冲 / 分体':3,'键位设置':4,'声音 / 音乐':5,'触觉反馈':6,'自动 Shift':7,'组合 / 重复':7,'其他':7};
  const section=(title,groups)=>{
   for(const [heading,names] of groups){
    const valid=names.filter(n=>Number.isInteger(codes[n]));if(!valid.length)continue;
    const box=make('section','quantum-region');box.dataset.kind=title;
    box.style.setProperty('--region-span',valid.length>24?'4':valid.length>14?'3':valid.length>8?'2':'2');
    box.append(make('h4','',heading));flow(valid,box);
    box.querySelectorAll(".palette-key").forEach((button,i)=>{button.dataset.quantum=valid[i]});
    columns[columnFor[heading]??7].append(box);
   }
  };
  const mods=data.groups.KEYCODES_MODIFIERS||[],quantum=data.groups.KEYCODES_QUANTUM||[];
  section('修饰键',[
   ['单次修饰',mods.filter(n=>n.startsWith('OSM('))],
   ['组合修饰',mods.filter(n=>n.endsWith('(kc)')&&!n.includes('_T('))],
   ['点按 / 长按',mods.filter(n=>n.includes('_T('))],
   ['双用途',mods.filter(n=>!n.startsWith('OSM(')&&!n.endsWith('(kc)'))]
  ]);
  const functional=[
   ['设备',data.groups.KEYCODES_BOOT||[]],
   ['键位设置',quantum.filter(n=>n.startsWith('MAGIC_')&&!/NKRO|EE_HANDS/.test(n))],
   ['全键无冲 / 分体',quantum.filter(n=>/NKRO|EE_HANDS/.test(n))],
   ['声音 / 音乐',quantum.filter(n=>/^(AU_|CLICKY_|MU_)/.test(n))],
   ['触觉反馈',quantum.filter(n=>n.startsWith('HPT_'))],
   ['自动 Shift',quantum.filter(n=>n.startsWith('KC_AS'))],
   ['组合 / 重复',quantum.filter(n=>/^(CMB_|QK_CAPS_WORD|QK_REPEAT|QK_ALT_REPEAT)/.test(n))]
  ];
  const assigned=new Set(functional.flatMap(g=>g[1]));functional.push(['其他',quantum.filter(n=>!assigned.has(n))]);
  section('功能',functional);return;
 }
 if(tab==='Layers'){
  const grid=make('div','function-groups layer-groups');
  for(const [base,name,title] of [
   ['QK_MOMENTARY','MO','按住临时切层'],
   ['QK_TO','TO','直接切换图层'],
   ['QK_DEF_LAYER','DF','设置默认层'],
   ['QK_TOGGLE_LAYER','TG','开关指定图层'],
   ['QK_ONE_SHOT_LAYER','OSL','仅下一键生效'],
   ['QK_LAYER_TAP_TOGGLE','TT','按住临时切层，连击切换']
  ]){
   const section=make('section','function-group'),keys=make('div','key-flow');
   for(let i=0;i<layers;i++){
    const b=key(name+'('+i+')',codes[base]+i);
    if(!b)continue;
    b.layerDemo={name,index:i,count:layers};
    keys.append(b);
   }
   if(!keys.childElementCount)continue;
   section.append(make('h4','',name+' · '+title),keys);
   grid.append(section);
  }
  body.append(grid);return;
 }
 if(['Macro','Tap Dance','Combo','Key Override','Alt Repeat Key'].includes(tab)){const type=tab==='Macro'?'macro':tab==='Tap Dance'?'tap':tab==='Key Override'?'override':tab==='Alt Repeat Key'?'repeat':'combo',grid=make('div','entry-cards');body.append(grid);const loading=make('p','muted','正在后台读取配置…');grid.append(loading);const summaries=await readCards(type);if(disposed||panels.get(tab)!==body)return;grid.replaceChildren();const count=type==='macro'?summaries.length:{tap:tapCount,combo:comboCount,override:overrideCount,repeat:repeatCount}[type];if(!count){grid.append(make('p','muted','当前固件未提供此功能。'));return}
 for(let i=0;i<count;i++){const card=make('div','entry-card'),name=type==='macro'?`M${i}`:type==='tap'?`TD(${i})`:(type==='override'||type==='repeat')?String(i):`Combo ${i}`,main=make('button','entry-main');main.append(make('strong','entry-name',name));const entry=summaries[i];
 if(entry?.demo)main.cardDemo=entry.demo;
 const lines=entry?.lines??entry??[];if(!lines.length)main.append(make('span','entry-empty','N/C'));else{const preview=make('span','entry-preview');lines.forEach(line=>preview.append(make('span','',line)));main.append(preview)}attachKeyHint(main,type==='repeat'?'配置替代重复键的原按键与替代按键。\nConfigure the original key and its alternative repeat key.':type==='override'?'满足修饰键条件时，将触发键替换为另一个按键。点击编辑。\nReplace a trigger key when modifier conditions match. Click to edit.':type==='combo'?'同时按下配置的多个输入键时，触发此组合键的输出动作。点击编辑。\nPress the configured input keys together to trigger the combo output. Click to edit.':bilingualDescription(name,name),name+(lines.length?'\n'+lines.join('\n'):' · 尚未配置'));main.onclick=()=>{if(type==='combo'||type==='override'||type==='repeat'){if(ctx.allowEdit!==false)act(()=>editCard(type,i))}else choose(codes[type==='macro'?'QK_MACRO':'QK_TAP_DANCE']+i);grid.querySelectorAll('.entry-card').forEach(c=>c.classList.remove('selected'));card.classList.add('selected')};const edit=make('button','entry-edit','编辑');edit.setAttribute('aria-label',`编辑 ${name}`);attachKeyHint(edit,`打开 ${name} 的动作配置。\nEdit the actions configured in ${name}.`);edit.onclick=()=>act(()=>editCard(type,i));card.append(main);if(ctx.allowEdit!==false)card.append(edit);grid.append(card)}if(type==='override'){body.append(make('p','muted','Key Override 对整个键盘生效，不需要分配到单独按键。'));flow(['QK_KEY_OVERRIDE_TOGGLE','QK_KEY_OVERRIDE_ON','QK_KEY_OVERRIDE_OFF','KO_TOGG','KO_ON','KO_OFF'],body)}return}
 if(tab==='Backlight'||tab==='App, Media and Mouse'){
  const lighting=tab==='Backlight';
  const categories=lighting?[
   ['单色背光',/^BL_/],
   ['RGB 开关与调节',/^RGB_(?!M_)/],
   ['RGB 预设灯效',/^RGB_M_/],
   ['RGB 矩阵灯光',/^RM_/]
  ]:[
   ['扩展功能键',/^KC_F\d+$/],
   ['电源、亮度与锁定',/^KC_(PWR|SLEP|WAKE|BRIU|BRID|LCAP|LNUM|LSCR)$/],
   ['编辑与操作',/^KC_(EXEC|HELP|SLCT|STOP|AGIN|UNDO|CUT|COPY|PSTE|FIND)$/],
   ['应用启动',/^KC_(CALC|MAIL|MSEL|MYCM)$/],
   ['浏览器导航',/^KC_W(?!H_|AKE)/],
   ['媒体播放与音量',/^KC_(MPRV|MNXT|MUTE|VOL|_VOL|MSTP|MPLY|MRWD|MFFD|EJCT)/],
   ['鼠标移动与按键',/^KC_(MS_|BTN)/],
   ['滚轮与鼠标加速',/^KC_(WH_|ACL)/]
  ];
  const grid=make('div','function-groups');
  const remaining=new Set(lighting?data.groups.KEYCODES_BACKLIGHT:data.groups.KEYCODES_MEDIA);
  for(const [title,pattern] of [...categories,['其他',/.*/]]){
   const names=[...remaining].filter(n=>pattern.test(n)&&Number.isInteger(codes[n]));
   if(!names.length)continue;
   names.forEach(n=>remaining.delete(n));
   const section=make('section','function-group');
   section.append(make('h4','',title));
   flow(names,section);
   grid.append(section);
  }
  body.append(grid);return;
 }
 const names=data.groups.KEYCODES_USER||[];
 flow(names.length?names:Object.keys(codes).filter(n=>/^USER|^QK_KB/.test(n)),body);
 }
 const titles={'Basic':'基础键','Layers':'图层','Backlight':'背光','App, Media and Mouse':'应用与多媒体','Combo':'组合键','Key Override':'按键覆盖','Alt Repeat Key':'替代重复键','User':'自定义','Macro':'宏'};
 tabs.forEach(tab=>{const b=make('button','',titles[tab]||tab);b.title=tab;b.setAttribute('role','tab');b.onclick=()=>draw(tab);buttons.push(b);nav.append(b)});
 draw(active);
 // Only read firmware-backed tabs when visible, including after cache invalidation.
 const unsubscribe=ctx.subscribe?.(tab=>{
  if(!tab||disposed)return;
  panels.delete(tab);
  if(active===tab)viewport.replaceChildren(prepare(tab));
 });
 const dispose=()=>{disposed=true;hideHint();unsubscribe?.();panels.clear()};
 return {select:draw,dispose};
}

// USB HID keyboard usages shared by the device layout and the key picker.
export function keyTone(code){
 if(code===41)return 'escape';
 if(code===40||code===88)return 'enter';
 if(code>=79&&code<=82)return 'arrow';
 if((code>=224&&code<=231)||[42,43,44,57,76,101].includes(code))return 'modifier';
 if(code>=58&&code<=69)return 'function';
 return 'regular';
}
