// Rows contain a label and a list of controls. * marks the control to use.
const guideScenes = [
 ['配置你的键盘','使用 USB 数据线连接后选择键盘', ['','*连接键盘','加载布局']],
 ['键盘','先点上方原键，再点下方新键',['键层','*0','1','2','3'],['键盘','*Caps Lock','A','S','D','F'],['基础键','*Esc','F1','F2','F3']],
 ['键盘 · 第 1 层','按住 MO(1) 后，方向键生效',['第 0 层','*MO(1)','H','J','K','L'],['第 1 层','▽','*←','*↓','*↑','*→']],
 ['编辑宏','示例：按一次宏键输入 Hello',['宏编号','0  ⌄'],['动作 1','文本  ⌄','*Hello'],['','+ 添加动作','轻点 Enter'],['','重置','*保存']],
 ['Combo','同时按 J 和 K 输出 Esc',['编号','0  ⌄'],['输入键 1','*J'],['输入键 2','*K'],['输入键 3','▽'],['输入键 4','▽'],['输出键','*Esc'],['','重置','*保存']],
 ['编辑 TD(0)','设置轻点和长按，另两项留空',['Tap Dance','0  ⌄'],['轻点','*Esc'],['长按','*左 Ctrl'],['双击','▽'],['双击后长按','▽'],['判定时间（ms）','200'],['','重置','*保存']],
 ['QMK 设置','交换左侧两个修饰键',['','*键位交换','点按与长按'],['交换左 Alt 与左系统键','*☑'],['禁用左右系统键','☐'],['','*保存','撤销修改','恢复默认']],
 ['灯光','先预览效果，再保存',['亮度','~65'],['速度','~40'],['','*保存']],
 ['矩阵测试','以切换空格布局为例，选项随型号变化',['布局','*空格  ⌄'],['整键','Space　　　　　'],['分裂','Space','Space']],
 ['矩阵测试','蓝色表示按住，绿色表示已测试',['','+A','+S','*D','F','G'],['','开始测试','*停止测试','清除测试记录']],
 ['静电容校准','采集基准前松开全部按键',['','*校准基准 ADC'],['触发偏移','~55'],['释放偏移','~40'],['','保存校准 ADC']],
 ['文件备份','备份与恢复',['备份','*导出键盘配置 .vil'],['恢复','导入键盘配置 .vil']],
 ['文件','备份与恢复',['键位配置','导入键盘配置 .vil'],['物理布局','*导入物理布局 .json']],
 ['文件备份','安全锁',['状态','已锁定'],['','*开始物理解锁','锁定设备']]
];
const manualScenes = [
 ['键盘 · 自定义','示例：第 1 层的三个数字键',['数字键','1','2','3'],['通道键','*BLE_1','BLE_2','BLE_3'],['电脑蓝牙设置','键盘','*连接']],
 ['接收器','示例：接收器和键盘都选通道 2',['','*读取版本与通道'],['接收器','1','*2','3'],['键盘','24G_1','*24G_2','24G_3']],
 ['键盘 · 自定义','用同一个键在有线和无线之间切换',['模式切换','*U_O_W'],['无线通道示例','BLE_1','24G_1']],
 ['键盘 · 背光','将灯光控制键放在第 1 层',['键层','0','*1','2'],['灯光控制','*开关','切换效果'],['亮度','降低','提高']],
 ['键盘 · 自定义','休眠与关机的唤醒方式不同',['休眠','*KB_SLP'],['唤醒','任意键'],['关机','KB_OFF'],['支持组合开机的型号','Space','S']],
 ['键盘 · 自定义','有线或 2.4G 模式下查看电量',['分配按键','*PRT_BAT'],['空白文档中的示例','80%']],
 ['固件下载','以机械键盘为例，请按实际型号选择',['','接收器','静电容','*机械'],['对应型号','*下载 UF2'],['键盘页面','进入 Boot 模式']],
 ['固件下载','只选接收器专用文件',['','*接收器','静电容','机械'],['Zoro 2.4G 接收器','*下载 UF2'],['接收器页面','进入 Boot 模式']],
 ['连接与按键检查','按故障现象选择入口',['无线无输入','接收器','*读取版本与通道'],['单键异常','矩阵测试','*开始测试']],
 ['重置键盘','先保存配置，再设置重置键',['备份与恢复','*导出键盘配置 .vil'],['自定义','KB_RST']]
];

export function showScene(article, manual, index) {
  const [title,caption,...rows]=(manual ? manualScenes : guideScenes)[index];
  const box=document.createElement('div');
  box.className='help-scene';
  const add=(parent,tag,text)=>{
    const node=document.createElement(tag);
    node.textContent=text;
    parent.append(node);
    return node;
  };
  const bar=add(box,'div','');
  add(bar,'span','界面示意 · 仅供对照');
  const zoom=add(bar,'button','放大查看');
  const frame=add(box,'section','');
  add(frame,'h3',title);
  const body=add(frame,'div','');
  for(const [label,...controls] of rows){
    const line=add(body,'div','');
    if(label) add(line,'span',label);
    for(const value of controls){
      const node=add(line,'b',value.replace(/^[*+~]/,''));
      if(value.startsWith('*')) node.className='chosen';
      if(value.startsWith('+')) node.className='tested';
      if(value.startsWith('~')){
        node.textContent='';
        node.className='track';
        node.style.setProperty('--level',value.slice(1)+'%');
      }
    }
  }
  add(frame,'p',caption);
  zoom.onclick=()=>{
    const dialog=document.createElement('dialog');
    dialog.className='help-scene help-zoom';
    const close=add(dialog,'button','关闭');
    close.onclick=()=>dialog.close();
    dialog.append(frame.cloneNode(true));
    dialog.onclose=()=>{dialog.remove();zoom.focus()};
    document.body.append(dialog);
    dialog.showModal();
  };
  article.querySelector('ol').before(box);
}
