const span=5000;
export function addReading(points,time,value,interval=100){
 points.push({time,value,interval});
 while(points[0].time<time-span)points.shift();
}

export function adcWave(canvas){
 const points=[];
 let duration=span,offset=0;
 const c=canvas.getContext('2d');
 canvas.setAttribute('aria-label','最近 5 秒的按键 ADC 波形，红点为采样值，绿色虚线为基准');
 canvas.setAttribute('role','img');
 function draw(base){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const ratio=window.devicePixelRatio||1;
  if(canvas.width!==Math.round(w*ratio))canvas.width=Math.round(w*ratio);
  if(canvas.height!==Math.round(h*ratio))canvas.height=Math.round(h*ratio);
  c.setTransform(ratio,0,0,ratio,0,0);
  c.clearRect(0,0,w,h);
  const style=getComputedStyle(canvas);
  const color=name=>style.getPropertyValue('--pk-'+name).trim();
  const last=points.at(-1);
  const values=points.map(p=>p.value);
  const low=Math.floor(Math.min(0,...values)/32)*32;
  const high=Math.ceil(Math.max(32,base??0,...values)/32)*32;
  const x=f=>44+(w-70)*f,y=v=>h-26-(h-60)*(v-low)/(high-low);
  c.font='12px system-ui';c.fillStyle=color('blue');
  c.fillText('ADC 波形 · '+duration/1000+' 秒',12,19);
  c.textAlign='right';c.fillStyle=color('green');
  if(base!=null)c.fillText('┄ 基准 '+base,w-12,19);
  c.fillStyle=color('muted');c.strokeStyle=color('line');c.lineWidth=1;
  c.beginPath();
  for(let i=0;i<=2;i++){
   const v=low+(high-low)*i/2;
   c.moveTo(x(0),y(v));c.lineTo(x(1),y(v));c.fillText(String(v),37,y(v)+4);
  }
  c.textAlign='center';
  for(let i=0;i<=5;i++){
   const pos=x(i/5);
   c.moveTo(pos,34);c.lineTo(pos,h-26);
   const ms=offset+(5-i)*duration/5;
   c.fillText((-ms/1000)+' s',pos,h-8);
  }
  c.stroke();
  if(base!=null){
   c.strokeStyle=color('green');c.setLineDash([5,4]);c.beginPath();
   c.moveTo(x(0),y(base));c.lineTo(x(1),y(base));c.stroke();c.setLineDash([]);
  }
  if(!last)return;
  c.beginPath();c.strokeStyle=color('blue');c.lineWidth=2;c.lineJoin='round';
  c.save();c.beginPath();c.rect(x(0)-3,30,w-64,h-52);c.clip();c.beginPath();
  const end=last.time-offset;
  const position=time=>x(1-(end-time)/duration);
  points.forEach(({time,value},i)=>{
   const pos=position(time);
   if(!i||time-points[i-1].time>Math.max(400,points[i].interval*1.5))c.moveTo(pos,y(value));
   else c.lineTo(pos,y(value));
  });
  c.stroke();
  const radius=Math.min(2.8,Math.max(0.65,Math.min(2,last.interval/30))*Math.pow(span/duration,0.7));
  c.fillStyle=document.documentElement.dataset.theme==='dark'?'#ff7878':'#e11d32';
  c.beginPath();
  for(const {time,value} of points){
   if(time<end-duration||time>end)continue;
   const px=position(time),py=y(value);
   c.moveTo(px+radius,py);
   c.arc(px,py,radius,0,Math.PI*2);
  }
  c.fill();c.restore();
 }
 return {
  view(scale,ms,base){
   duration=span/scale;
   offset=Math.max(0,Math.min(span-duration,ms));
   draw(base);
  },
  sample(value,interval){addReading(points,performance.now(),value,interval)},
  reset(base){points.length=0;draw(base)},
  draw
 };
}
