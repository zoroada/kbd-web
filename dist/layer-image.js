// SPDX-License-Identifier: GPL-2.0-or-later
import {layoutBounds,keyShape} from './layout.js?v=compound-keys-2';

const unit=72;
const tones=[
 ['#30415d','#f5f8ff','普通键'],
 ['#166359','#94ffe3','图层'],
 ['#514080','#ebe1ff','Tap Dance / 宏'],
 ['#734722','#ffe4ad','组合 / 双功能'],
 ['#202e43','#b5c6da','透明 / 禁用']
];

function tone(text){
 if(/^(MO|TO|TG|OSL|TT|DF|PDF|LT|LM)\s*\(?\d/i.test(text))return 1;
 if(/^(TD\s*\(|M\d+$|MACRO\()/i.test(text))return 2;
 if(/^(▽|△|—|KC_TRNS|KC_NO|TRNS|N\/C|Transparent)$/i.test(text))return 4;
 return /_T|Ctrl|Shift|Alt|Gui|\(\w+\)/i.test(text)?3:0;
}

export function renderLayers(name,keys,layers){
 if(!keys.length||!layers.length)throw Error('没有可导出的键位');
 const bounds=layoutBounds(keys);
 const width=Math.max(960,Math.ceil(bounds.width*unit)+200);
 const row=Math.ceil(bounds.height*unit)+52;
 const height=112+layers.length*row;
 const svg=[`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="system-ui,sans-serif" font-weight="600" dominant-baseline="central">`];
 const measure=document.createElement('canvas').getContext('2d');
 function box(x,y,w,h,r,color){
  svg.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`);
 }
 function text(value,x,y,size,color,max,align='left'){
  const clean=String(value).replace(/[^\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,' ');
  const escaped=clean.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  measure.font='600 '+size+'px system-ui,sans-serif';
  const fit=measure.measureText(clean).width>max?` textLength="${max}" lengthAdjust="spacingAndGlyphs"`:'';
  const anchor={left:'start',center:'middle',right:'end'}[align];
  svg.push(`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}"${fit}>${escaped}</text>`);
 }
 box(0,0,width,height,0,'#0d1627');
 text('ZOROKB',28,35,25,'#72ebd4',145);
 text(name,184,35,24,'white',width-385);
 text('共 '+layers.length+' 层',width-30,35,20,'#cad9ee',150,'right');
 tones.forEach(([fill,,title],i)=>{
  const x=30+i*180;
  box(x,67,17,17,4,fill);text(title,x+25,76,16,'#c7d7ed',150);
 });
 const shapes=keys.map(k=>keyShape(k,unit,6).fill);
 layers.forEach((values,n)=>{
  const top=104+n*row;
  box(18,top,width-36,row-14,18,'#18253a');
  text('第 '+n+' 层',82,top+row/2-7,22,'#83eedb',102,'center');
  keys.forEach((k,i)=>{
   const value=String(values[i]??'—').trim()||'—';
   const [fill,ink]=tones[tone(value)];
   const x=64+(width-bounds.width*unit)/2+(k.rx-bounds.minX)*unit;
   const y=top+22+(k.ry-bounds.minY)*unit;
   svg.push(`<g transform="translate(${x} ${y}) rotate(${k.r}) translate(${(k.x-k.rx)*unit} ${(k.y-k.ry)*unit})">`);
   const w=k.w*unit-6,h=k.h*unit-6;
   svg.push(`<path d="${shapes[i]}" fill="${fill}" stroke="white" stroke-opacity=".19"/>`);
   const lines=(k.encoder?[(k.col?'↻':'↺')+' '+(k.row+1)]:[]).concat(value.split('\n'));
   const step=Math.min(20,(h-4)/lines.length);
   lines.forEach((line,j)=>text(line,w/2,h/2+(j-(lines.length-1)/2)*step,step*.88,ink,Math.max(1,w-6),'center'));
   svg.push('</g>');
  });
 });
 svg.push('</svg>');
 return svg.join('');
}

export async function downloadLayers(name,keys,layers){
 const blob=new Blob([renderLayers(name,keys,layers)],{type:'image/svg+xml;charset=utf-8'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download=name.replace(/[\\/:*?"<>|]/g,'-')+'-'+layers.length+'层.svg';
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
