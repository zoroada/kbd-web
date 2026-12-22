// SPDX-License-Identifier: GPL-2.0-or-later
const modes={P:'常亮',B:'呼吸',R:'彩虹',SW:'彩虹旋转',SN:'贪吃蛇',K:'往返扫描',X:'圣诞红绿',G:'渐变',T:'三色测试'};
const cycle=['P','B','SW','SN'];
export function lightFrame(name,time){
 const mono=name.startsWith('BL_');
 const cmd=name.replace(/^(BL|RGB|RM)_/,'');
 const phase=time%4;
 const pressed=phase>=1&&phase<1.4;
 const change=Math.min(1,Math.max(0,(phase-1)*2));
 let mode='P',hue=mono?205:216,sat=mono?12:90,level=1,speed=1,caption='';
 const more=/[IU]$|INC$/.test(cmd);
 const amount=more?change:1-change;
 if(cmd.startsWith('M_')){
  mode=cmd.slice(2);
  caption=modes[mode];
 }else if(['ON','OFF','TOGG','TOG'].includes(cmd)){
  level=cmd==='OFF'?1-change:change;
  if(cmd.startsWith('TOG')&&Math.floor(time/4)%2)level=1-level;
  caption=level>.5?'灯光开启':'灯光关闭';
 }else if(cmd==='STEP'){
  level=[.25,.5,.75,1,0][Math.floor(time)%5];
  caption='亮度 '+Math.round(level*100)+'%';
 }else if(cmd==='BRTG'){
  mode=Math.floor((time+3)/4)%2?'B':'P';
  caption=modes[mode];
 }else if(['MOD','RMOD','NEXT','PREV'].includes(cmd)){
  const forward=cmd==='MOD'||cmd==='NEXT';
  const step=Math.floor((time+3)/4)%cycle.length;
  mode=cycle[forward?step:(cycle.length-step)%cycle.length];
  caption=(forward?'下一种':'上一种')+' · '+modes[mode];
 }else if(cmd.startsWith('HU')){
  hue=160+amount*110;
  caption='色相 '+Math.round(hue)+'°';
 }else if(cmd.startsWith('SA')){
  sat=15+amount*85;
  caption='饱和度 '+Math.round(sat)+'%';
 }else if(cmd.startsWith('SP')){
  mode='SW';
  speed=.35+amount*1.65;
  caption='速度 '+speed.toFixed(1)+'×';
 }else if(cmd.startsWith('VA')||cmd==='INC'||cmd==='DEC'){
  level=.25+amount*.75;
  caption='亮度 '+Math.round(level*100)+'%';
 }
 return {mode,hue,sat,level,speed,caption,pressed:cmd==='STEP'?time%1<.25:pressed};
}

function paint(ctx,frame,t){
 const {mode,hue,sat,level}=frame;
 ctx.clearRect(0,0,280,98);
 for(let row=0;row<4;row++){
  for(let x=0;x<12;x++){
   const pos=row*12+(row%2?11-x:x);
   let h=hue,v=level;
   switch(mode){
    case 'B':v*=.58-.42*Math.cos(t*3);break;
    case 'R':h=t*90;break;
    case 'SW':h=x*26+row*12-t*110;break;
    case 'SN':v*=Math.max(.06,1-((t*14-pos+48)%48)/10);break;
    case 'K':v*=Math.max(.06,1-Math.abs(x-5.5-5.5*Math.sin(t*2))/3);break;
    case 'X':h=(x+Math.floor(t))%2?0:130;break;
    case 'G':h=180+x*12;break;
    case 'T':h=Math.floor(t)%3*120;break;
   }
   const color='hsl('+h+' '+sat+'% 62%)';
   const left=5+x*22.5,top=5+row*22.5;
   ctx.beginPath();
   ctx.roundRect(left,top,19,19,4);
   ctx.fillStyle='#354158';
   ctx.fill();
   ctx.globalAlpha=v;
   ctx.shadowBlur=10;
   ctx.shadowColor=color;
   ctx.fillStyle=color;
   ctx.fill();
   ctx.shadowBlur=0;
   ctx.globalAlpha=1;
  }
 }
}

export function backlightDemo(name,label){
 const demo=document.createElement('div');
 demo.className='layer-demo light-preview';
 demo.innerHTML='<div><kbd></kbd><span>示例</span><b></b></div><canvas width="560" height="196" aria-hidden="true"></canvas>';
 const key=demo.querySelector('kbd'),caption=demo.querySelector('b');
 key.textContent=label.replace(/\s+/g,' ');
 const ctx=demo.querySelector('canvas').getContext('2d');
 ctx.scale(2,2);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let last=-100,start=performance.now(),motion=0;
 function draw(now){
  if(!demo.isConnected||demo.closest('[hidden],dialog:not([open])'))return;
  if(now-last>=40){
   const t=reduced?2:(now-start)/1000;
   const frame=lightFrame(name,t);
   motion+=Math.min(80,now-last)*frame.speed/1000;
   last=now;
   key.classList.toggle('down',frame.pressed);
   if(caption.textContent!==frame.caption)caption.textContent=frame.caption;
   paint(ctx,frame,motion);
  }
  if(!reduced)requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw);
 return demo;
}
