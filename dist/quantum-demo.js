// Each frame contains an action, the simulated result and the key's pressed state.
const modifiers={
 LSFT:'左 Shift',RSFT:'右 Shift',LCTL:'左 Ctrl',RCTL:'右 Ctrl',
 LALT:'左 Alt',RALT:'右 Alt',LGUI:'左 GUI',RGUI:'右 GUI',
 C_S:'Ctrl + Shift',LCA:'Ctrl + Alt',LCG:'Ctrl + GUI',LSA:'Shift + Alt',
 LAG:'Alt + GUI',SGUI:'Shift + GUI',LCAG:'Ctrl + Alt + GUI',RCG:'右 Ctrl + 右 GUI',
 RCAG:'右 Ctrl + Alt + GUI',MEH:'Ctrl + Shift + Alt',HYPR:'Ctrl + Shift + Alt + GUI',
 ALL:'Ctrl + Shift + Alt + GUI'
};
const dual={
 KC_LSPO:['(','左 Shift'],KC_RSPC:[')','右 Shift'],KC_LCPO:['(','左 Ctrl'],
 KC_RCPC:[')','右 Ctrl'],KC_LAPO:['(','左 Alt'],KC_RAPC:[')','右 Alt'],KC_SFTENT:['Enter','右 Shift']
};
const actions={
 QK_BOOT:['正常运行','进入固件更新模式'],QK_REBOOT:['正常运行','重新启动','恢复运行'],
 QK_CLEAR_EEPROM:['已保存的配置','清除 EEPROM','恢复默认配置'],
 MAGIC_CAPSLOCK_TO_CONTROL:['Caps Lock','改为 Ctrl'],MAGIC_UNCAPSLOCK_TO_CONTROL:['Ctrl','恢复 Caps Lock'],
 MAGIC_EE_HANDS_LEFT:['分体键盘','设为左半侧'],MAGIC_EE_HANDS_RIGHT:['分体键盘','设为右半侧'],
 CLICKY_UP:['按键音调','升高 ↑'],CLICKY_DOWN:['按键音调','降低 ↓'],CLICKY_RESET:['按键音调','恢复默认音调'],
 MU_MOD:['当前音乐模式','下一种音乐模式'],
 HPT_RST:['触觉反馈','恢复默认设置'],HPT_FBK:['触发时机','切换反馈时机'],
 HPT_MODI:['振动效果','下一个效果'],HPT_MODD:['振动效果','上一个效果'],
 HPT_CONI:['持续振动强度','增强 ↑'],HPT_COND:['持续振动强度','减弱 ↓'],
 HPT_DWLI:['振动时长','延长 ↑'],HPT_DWLD:['振动时长','缩短 ↓'],
 KC_ASDN:['自动 Shift 阈值','缩短等待时间'],KC_ASUP:['自动 Shift 阈值','延长等待时间'],
 KC_ASRP:['自动 Shift 阈值','输出当前等待时间'],
 QK_REPEAT_KEY:['上次输入 A','再次输入 A'],QK_ALT_REPEAT_KEY:['上次按 ←','反向示例 →']
};
const switches={
 AU:'声音',CLICKY:'按键音',MU:'音乐模式',HPT:'触觉反馈',CMB:'组合键',
 KC_AS:'自动 Shift',QK_CAPS_WORD:'单词大写',MAGIC_HOST_NKRO:'全键无冲',MAGIC_UNHOST_NKRO:'全键无冲',
 MAGIC_TOGGLE_NKRO:'全键无冲',MAGIC_NO_GUI:'GUI 键',MAGIC_UNNO_GUI:'GUI 键',MAGIC_TOGGLE_GUI:'GUI 键',HPT_BUZ:'电磁铁蜂鸣',HPT_CONT:'持续振动'
};
export function tapHoldOutputs(name){
 if(name.endsWith('_T(kc)'))return ['A',modifiers[name.slice(0,-6)]];
 return dual[name];
}
export function quantumSteps(name){
 if(name.startsWith('OSM(')){
  const mods=name.slice(4,-1).split('|').map(m=>modifiers[m.slice(4)]).join(' + ');
  return [['轻点',mods,true],['松开','等待下一键',false],['按 A',mods+' + A',false],['再按 A','仅 A',false]];
 }
 if(name.endsWith('(kc)')){
  const mod=modifiers[name.split('(')[0].replace(/_T$/,'')];
  return [['示例','基础键 A',false],['按下',mod+' + A',true],['松开','全部释放',false]];
 }

 if(name==='KC_GESC')return [['单按','Esc',true],['松开','等待输入',false],['Shift + 按键','~',true]];
 const swap=name.match(/^MAGIC_(SWAP|UNSWAP|TOGGLE)_(.+)_(.+)$/);
 if(swap){
  const labels={CONTROL:'Ctrl',CAPSLOCK:'Caps',CTL:'Ctrl',ALT:'Alt',GRAVE:'`',ESC:'Esc',BACKSLASH:'\\',BACKSPACE:'退格'};
  const [a,b]=swap.slice(2).map(k=>modifiers[k]||labels[k]||k);
  const frames=[['原键位',a+' · '+b,false],['交换',b+' · '+a,true]];
  if(swap[1]==='UNSWAP')return [['已交换',b+' · '+a,false],['恢复',a+' · '+b,true]];
  if(swap[1]==='TOGGLE')frames.push(['松开',b+' · '+a,false],['再按',a+' · '+b,true]);
  return frames;
 }
 if(actions[name]){
  const [before,after,end]=actions[name];
  return [['初始',before,false],['按下',after,true],['松开',end||after,false]];
 }
 const label=switches[name]||switches[name.replace(/_?(ON|OFF|TOG|TOGGLE|TG)$/,'')];
 if(!label)throw Error('缺少按键演示 '+name);
 const off=/OFF$|^MAGIC_(NO_GUI|UNHOST_NKRO)$/.test(name);
 const toggle=/TOG|TG$|HPT_CONT|HPT_BUZ/.test(name);
 const before=label+(off?'开启':'关闭'),after=label+(off?'关闭':'开启');
 const frames=[['初始',before,false],['按下',after,true],['松开',after,false]];
 if(toggle)frames.push(['再按',before,true]);
 return frames;
}
