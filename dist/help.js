import {showScene} from './help-scenes.js?v=4';
const guide = [
  ['首次连接','用支持数据传输的 USB 线连接键盘，在电脑上用 Chrome 或 Edge 打开本站。','点击左侧「键盘」，再点「连接键盘」。在浏览器列表里选择键盘并允许访问。','看到键盘布局后，核对型号和键位。设备选择框里如果同时有接收器，请选择键盘。','首次改键前，建议在「备份与恢复」中导出键盘配置 .vil。'],
  ['改键：Caps Lock 改成 Esc','在「键盘」页面选择第 0 层。','点击画面中的 Caps Lock，确认它已高亮。键层旁的「点位」显示该键在矩阵中的行和列。','在下方「基础键」中点 Esc。连接实机时，新键值会直接写入键盘。','打开一个菜单，按原来的 Caps Lock 键，菜单应关闭。要恢复原键，再选中同一位置并点 Caps Lock。'],
  ['设置 Fn 方向键','在第 0 层选一个空闲键，从「图层」中选 MO(1)。它会在按住时启用第 1 层。','切到第 1 层，依次把 H、J、K、L 设置成左、下、上、右方向键。','将第 1 层的 Fn 位置保留为透明键 KC_TRNS。透明键沿用下层功能，KC_NO 则不输出。','按住刚设置的 Fn 再按 H 测试。松开 Fn 后，H 应恢复输入字母。'],
  ['设置宏','如果要让一个键依次输入多个字符，打开「宏」，选一个空槽，添加输入内容并保存。','回到键盘选择触发位置，分配对应编号的宏。先在空白文档里试按。'],
  ['设置组合键','打开「组合键」，选择两个输入键和一个输出键，再保存。','例如同时按 J 和 K 输出 Esc。若正常打字也会误触，请换一组不常连续输入的按键。'],
  ['点按与长按','要让一个键承担两个功能，选中目标按键，在 Tap Dance 中选一个空槽，例如 TD(0)，将单击设为 Esc，长按设为左 Ctrl。','保存后，把同编号的 Tap Dance 键分配到键盘上。','在 TD(0) 编辑窗口中调整「判定时间（ms）」。图中以 200 毫秒为例。轻点经常被识别成长按时，可适当延长时间再测试。'],
  ['QMK 键位交换','打开「QMK 设置」，在「键位交换」中可以交换左 Alt 和系统键。macOS 的系统键对应 Command，Windows 对应 Win。','检查选项后点「保存」。如果只想改一个位置，请直接在键盘图上改键。'],
  ['调节灯光效果','支持灯光的键盘可在「灯光」里调节效果和亮度。确认实机效果后保存。'],
  ['调整键盘布局','打开「矩阵测试」，按实际键盘选择空格、退格等可选布局。可选项由键盘定义决定。'],
  ['测试按键','启动矩阵测试后逐个按下实体键，对照画面检查点位。测试期间键盘输入可能被拦截，请用鼠标退出。'],
  ['静电容校准','支持静电容校准的键盘可打开「静电容校准」。采集基准时松开所有按键，再按页面提示操作。'],
  ['备份与恢复 VIL','打开「文件备份」→「备份与恢复」。','点击「导出键盘配置 .vil」，将 VIL 文件存到电脑。','需要恢复时，连接对应型号键盘，选择「导入键盘配置 .vil」，核对目标设备和内容后再导入。'],
  ['预览 JSON 布局','JSON 布局描述键盘的物理排列。离线时从首页「加载布局」进入，连接键盘后从「文件备份」进入。选择「导入物理布局 .json」预览布局，已连接时保留键盘上的键码。选择「导出物理布局 .json」可保存当前布局定义。'],
  ['解锁键盘','如果写入要求解锁，请在「文件备份」里根据提示按住实机上的解锁按键。']
];

const manual = [
  ['蓝牙连接','在「键盘」的「自定义」中，把 BLE_1、BLE_2、BLE_3 分配到方便操作的位置，例如第 1 层的数字键。','在实体键盘上按下 BLE_1 对应的键。若设在第 1 层，先按住对应的 Fn。','打开电脑或手机的蓝牙设置，选择键盘完成配对。其他设备可分别使用 BLE_2 和 BLE_3。','之后按对应通道键即可切换。重新配对前，先在原设备的蓝牙列表中忽略该键盘。'],
  ['2.4G 接收器','将 24G_1、24G_2、24G_3 分配到键盘上，再把接收器插入电脑。','打开左侧「接收器」，连接接收器并读取通道。','在键盘上按相同编号的通道键。例如页面显示通道 2，就按 24G_2。','若查看的是原始通道值，0、1、2 分别对应 24G_1、24G_2、24G_3。'],
  ['有线与无线切换','将 U_O_W 分配到键盘，按下它可在 USB 有线输入和无线输入之间切换。','无线状态下，用 BLE_1 等蓝牙键或 24G_1 等接收器键选择连接方式。两种无线模式不能同时输出。'],
  ['灯光控制','在第 1 层选几个空闲位置，从「背光」中分配灯光开关、效果切换、亮度增加和降低。','按住进入第 1 层的键，再按对应灯光键测试。可用效果取决于硬件和固件。'],
  ['休眠与关机','无线使用时，按 KB_SLP 可手动休眠，按任意键唤醒。支持调节的型号可在「睡眠时间」里读取和修改时长。','按 KB_OFF 关机后，接入 USB 尝试开机。支持组合唤醒的型号也可同时按住空格和 S 约 5 秒。'],
  ['查看电量','蓝牙连接时，在系统蓝牙设备列表查看剩余电量。','有线或 2.4G 模式下，可将 PRT_BAT 分配到一个键，打开空白文档后按下。刚开机时请等待几秒再查看。'],
  ['更新键盘固件','先备份 VIL 配置。在「固件下载」中选择「静电容」或「机械」，核对型号和硬件版本后下载 UF2。','用 USB 连接键盘，在「键盘」页面选择「进入 Boot 模式」。等待电脑识别出可移动磁盘。','将键盘 UF2 文件复制到该磁盘。保持供电，等磁盘自动退出、键盘重启后再重新连接。'],
  ['更新接收器固件','在「固件下载」中选择「接收器」，下载匹配的 UF2 文件。请勿使用键盘固件。','插入接收器，打开左侧「接收器」，连接后点击「进入 Boot 模式」。','将文件复制到新出现的磁盘。不要在复制过程中拔出接收器。磁盘自动退出后等几秒，再重新插入并读取版本。'],
  ['排查连接与按键问题','蓝牙连接失败时，检查当前通道和系统里的配对记录。2.4G 没有输入时，先核对两端通道。','如果只有个别键异常，先检查当前键层、组合键和矩阵测试结果。'],
  ['重置键盘','确认确实需要重置后，再分配并按下 KB_RST，等待键盘重新启动。']
];

const saved = new Map();
const normalizeHelp = text => text.toLowerCase().replace(/[\s._-]/g,'').replace(/改建|改键/g,'改键');
const aliases = {'蓝牙连接':'配对 BLE','2.4G 接收器':'无线 24G','查看电量':'电池','点按与长按':'双功能 Tap Dance','设置 Fn 方向键':'键层 图层 layer','重置键盘':'恢复出厂','首次连接':'USB 授权','排查连接与按键问题':'没反应 失灵 连不上'};
// Each example pairs the physical key or UI selection with its effect.
const headings = new Map([
  [guide[0],['用数据线连接','授权访问键盘','核对设备','保存备份']],
  [guide[1],['选键层','点上方键盘里的原按键','点下方键码库里的新按键','试按实体键']],
  [guide[2],['指定 Fn 键','设置四个方向','保留透明键','测试按住和松开']],
  [manual[0],['在网页里分配通道键','在键盘上选择通道','在系统里配对','切换或重新配对']],
  [manual[1],['准备通道键','查看接收器通道','按下对应的键','核对原始通道值']],
  [manual[6],['备份并下载','进入 Boot 模式','复制文件并等待重启']],
  [manual[7],['下载接收器固件','进入 Boot 模式','复制文件并重新连接']]
]);
const groups = new Map([[guide[0],'基础改键'],[guide[3],'进阶按键'],[guide[6],'设备设置'],[guide[11],'配置与安全'],[manual[0],'连接设备'],[manual[3],'日常使用'],[manual[6],'更新与排障']]);
const warnings = new Map([[manual[9],'重置会清空当前配置，请先备份 VIL 文件。'],[manual[6],'只使用与键盘型号和硬件版本匹配的固件，更新期间不要断电。'],[manual[7],'接收器不能使用键盘固件，复制完成前不要拔出接收器。']]);
function illustrate(article,item) {
  if(warnings.has(item)) {
    const warning=document.createElement('p');
    warning.className='help-warning';
    warning.textContent=warnings.get(item);
    article.querySelector('ol').before(warning);
  }
}
export function showHelp(host, isManual) {
  const book = isManual ? manual : guide;
  const popular = isManual ? [manual[0],manual[1],manual[5]] : [guide[1],guide[2],guide.find(c=>c[0]==='备份与恢复 VIL')];
  host.innerHTML = `<div class="help-tools">
    <input type="search" aria-label="搜索两份教程" placeholder="搜索全部教程，例如改键、蓝牙、固件">
    <div class="help-popular" aria-label="常用操作"></div></div>
    <div class="help-index" role="group" aria-label="章节目录"></div>
    <article aria-live="polite"></article>`;
  const search = host.querySelector('input');
  const index = host.querySelector('.help-index');
  const article = host.querySelector('article');
  let current = saved.get(book) || popular[0];
  const all = [...book,...(isManual ? guide : manual)];
  const makeButton = (parent,text,fn) => {
    const b = document.createElement('button');
    b.type='button';
    b.textContent=text;
    b.onclick=fn;
    parent.append(b);
    return b;
  };
  function render(selected) {
    const q = normalizeHelp(search.value);
    const list = q ? all.filter(c=>normalizeHelp(c.join(' ')+(aliases[c[0]]||'')).includes(q)) : book;
    const item = list.includes(selected) ? selected : list[0];
    index.replaceChildren();
    article.replaceChildren();
    if (!item) {
      article.textContent='没有找到相关操作，试试更短的关键词。';
      makeButton(index,'清空搜索',()=>{search.value='';render(current);search.focus()});
      return;
    }
    if (book.includes(item) && (!q || selected)) {
      current=item;
      saved.set(book,item);
    }
    for (const chapter of list) {
      if(!q && groups.has(chapter)) {
        const group=document.createElement('div');
        group.className='help-group';
        group.textContent=groups.get(chapter);
        index.append(group);
      }
      const b=makeButton(index,chapter===guide[1] ? "修改按键" : chapter[0],()=>render(chapter));
      b.setAttribute('aria-pressed',String(chapter===item));
    }
    const [title,...steps]=item;
    const source=guide.includes(item) ? '改键与功能设置' : '键盘使用说明';
    article.innerHTML='<div class="help-source"></div><h2></h2><ol></ol>';
    article.firstChild.textContent=q ? source+' · '+list.length+' 项匹配' : source;
    const heading=article.querySelector('h2');
    heading.textContent=title;
    illustrate(article,item);
    const collection=guide.includes(item) ? guide : manual;
    showScene(article,collection===manual,collection.indexOf(item));
    for (const [i,step] of steps.entries()) {
      const li=document.createElement('li');
      li.innerHTML=step.replace(/「([^」]+)」|\b(?:[A-Z0-9]+(?:_[A-Z0-9]+)+|MO\(1\)|Esc|Fn|Caps Lock|Space|Ctrl)\b/g,(_,label)=>'<kbd>'+(label||_)+'</kbd>');
      if(headings.has(item)) {
        const action=document.createElement('strong');
        action.textContent=headings.get(item)[i];
        li.prepend(action);
      }
      article.querySelector('ol').append(li);
    }
    const active=index.querySelector('[aria-pressed=true]');
    if(index.scrollWidth>index.clientWidth) index.scrollLeft=active.offsetLeft;
    if(index.scrollHeight>index.clientHeight && (active.offsetTop<index.scrollTop || active.offsetTop+active.offsetHeight>index.scrollTop+index.clientHeight)) index.scrollTop=active.offsetTop;
  }
  popular.forEach((c,i)=>makeButton(host.querySelector('.help-popular'),(!isManual && i===0)?'修改按键':c[0],()=>{search.value='';render(c)}));
  search.oninput=()=>render(search.value ? null : current);
  render(current);
}
