export function bindLayerTip(board, count, active, read, format) {
  if (count < 2) return;
  let timer, target, events;
  const tip = document.createElement('div');
  tip.className = 'layer-tip';

  tip.setAttribute('role','tooltip');
  tip.setAttribute('popover','manual');
  function hide() {
    clearTimeout(timer);
    events?.abort();
    target = null;
    tip.remove();
  }
  function show() {
    if (!target?.isConnected) return;
    const [row,col] = target.dataset.coord.split(',').map(Number);
    const current = active();
    tip.replaceChildren();
    const heading = document.createElement('strong');
    heading.textContent = row+' 行 · '+col+' 列';
    tip.append(heading);
    for (let i=0; i<count; i++) {
      const raw = read(i,row,col);
      const line = document.createElement('div');
      const value = document.createElement('b');
      line.textContent = '层 '+i;
      if (i===current) line.className='current';
      if ([1,'KC_TRNS','KC_TRANSPARENT','_______'].includes(raw)) value.textContent='▽';
      else if ([0,'KC_NO','XXXXXXX'].includes(raw)) value.textContent='无操作';
      else value.textContent = format(raw) || '—';
      if (value.textContent.split('\n').some(part=>part.length>6)) value.className='compact';
      line.append(value);
      tip.append(line);
    }
    (board.closest('dialog') || document.body).append(tip);
    tip.showPopover?.();
    tip.style.zoom = '1';
    const scale = Math.min(0.8, (innerHeight - 18) / (tip.scrollHeight + 2));
    tip.style.zoom = String(scale);
    const r=target.getBoundingClientRect(), w=tip.offsetWidth*scale, h=tip.offsetHeight*scale;
    const right=r.right+10, left=r.left-w-10;
    const x=right+w<=innerWidth-8 ? right : left>=8 ? left : (r.left+r.right-w)/2;
    const y=x===right || x===left ? (r.top+r.bottom-h)/2 : r.top>h+10 ? r.top-h-10 : r.bottom+10;
    tip.style.left=Math.max(8,Math.min(innerWidth-w-8,x))/scale+'px';
    tip.style.top=Math.max(8,Math.min(innerHeight-h-8,y))/scale+'px';
    events=new AbortController();
    for(const type of ['scroll','resize','blur','keydown','pointerdown'])
      window.addEventListener(type,hide,{capture:true,signal:events.signal});
  }
  board.addEventListener('pointerover',e=>{
    const key=e.target.closest('[data-coord]');
    if (!key || key===target || e.pointerType==='touch') return;
    hide();
    target=key;
    timer=setTimeout(show,180);
  });
  board.addEventListener('pointerout',e=>{
    if(target && !target.contains(e.relatedTarget)) hide();
  });
}
