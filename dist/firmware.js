import bundled from './firmware-list.js?v=2';

const base = 'https://github.com/zoroada/keyboard_firmware/releases';
const normalize = value => value.toLowerCase().replace(/[\s._-]+/g, '');

const types = {receiver:'接收器', ec:'静电容', mx:'机械'};
export function firmwareType(name) {
  if (/receiver|接收器/i.test(name)) return 'receiver';
  return /ec/i.test(name) ? 'ec' : 'mx';
}

const cacheKey = 'zoroada-firmware-v1';
let pending;

export function latestFiles(items, fallback = bundled) {
  const chosen = new Map();
  function add(tag, files) {
    if (!/^v?\d+\.\d+\.\d+$/i.test(tag)) return;
    const version = tag.replace(/^v/i,'');
    for (const file of files) {
      if (!/^[^/\\]+\.uf2$/i.test(file)) continue;
      const group = firmwareType(file) === 'receiver' ? 'receiver' : 'keyboard';
      const old = chosen.get(group);
      if (!old || version.localeCompare(old.version,'en',{numeric:true}) > 0)
        chosen.set(group, {tag,version,files:[file]});
      else if (old.tag === tag) old.files.push(file);
    }
  }
  for (const release of items) {
    if (!release.draft && !release.prerelease)
      add(release.tag_name, release.assets.filter(a => a.state === 'uploaded' && a.size > 0).map(a => a.name));
  }
  if (!chosen.size) throw Error('没有可用的正式版');
  for (const [tag,files] of Object.entries(fallback)) {
    if (![...chosen.values()].some(entry => entry.tag === tag)) add(tag,files);
  }
  const result = {};
  for (const {tag,files} of chosen.values()) (result[tag] ??= []).push(...files.sort());
  return result;
}

async function refresh(fallback) {
  const response = await fetch('https://api.github.com/repos/zoroada/keyboard_firmware/releases?per_page=100', {
    signal: AbortSignal.timeout(8000), cache:'no-cache'
  });
  if (!response.ok) throw Error('GitHub ' + response.status);
  const files = latestFiles(await response.json(), fallback);
  try { localStorage.setItem(cacheKey, JSON.stringify({time:Date.now(),files})); } catch {}
  return files;
}

export function showFirmware(host) {
  let cached;
  try { cached = JSON.parse(localStorage.getItem(cacheKey)); } catch {}
  const initial = cached?.files || bundled;
  renderFiles(host, initial);
  if (Date.now() - cached?.time < 24 * 60 * 60 * 1000) return;
  const status = document.createElement('p');
  status.className = 'muted';
  status.textContent = '正在检查 GitHub 最新固件…';
  host.querySelector('.fw-tools').after(status);
  pending ??= refresh(initial).finally(() => { pending = null; });
  pending.then(files => {
    if (!status.isConnected) return;
    status.remove();
    if (JSON.stringify(initial) !== JSON.stringify(files)) renderFiles(host, files);
  }).catch(() => {
    status.textContent = '暂时无法检查更新，当前显示上次保存的固件清单。';
  });
}

function renderFiles(host, releases) {
  const previous = host.querySelector('input');
  const focused = previous && document.activeElement === previous;
  let active = host.querySelector('[aria-pressed=true]')?.value || 'receiver';
  host.innerHTML = `<div class="fw-tools">
    <div class="fw-tabs" role="group" aria-label="固件类型"></div>
    <input type="search" placeholder="搜索当前分类的型号或文件名" aria-label="搜索当前分类的型号或文件名">
    <output aria-live="polite"></output>
  </div>`;
  const search = host.querySelector('input');
  const tabs = host.querySelector('.fw-tabs');
  search.value = previous?.value || '';
  if (focused) search.focus({preventScroll:true});
  for (const [id,label] of Object.entries(types)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = id;
    button.textContent = label;
    button.setAttribute('aria-pressed', String(id === active));
    button.onclick = () => {
      if (active === id) return;
      active = id;
      for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab === button));
      search.value = '';
      search.oninput();
      if (host.getBoundingClientRect().top < 0) host.scrollIntoView();
    };
    tabs.append(button);
  }
  const summary = host.querySelector('output');
  const sections = Object.entries(releases).map(([tag, files]) => {
    const label = files[0].includes('Receiver') ? '接收器固件' : '键盘固件';
    const section = document.createElement('section');
    section.innerHTML = '<h3><b></b><span></span><a target="_blank" rel="noopener noreferrer">发布说明 ↗</a></h3>';
    const title = section.querySelector('b');
    section.querySelector('span').textContent = tag;
    section.querySelector('a').href = base + '/tag/' + tag;
    const rows = files.map(file => {
      const name = /^Zoro-kbd-2\.4G-Receiver-/i.test(file) ? 'Zoro 2.4G 接收器' : file.replace(/(-v[\d.]+-\d+)?\.uf2$/i, '');
      const type = firmwareType(name);
      const row = document.createElement('div');
      row.className = 'fw-row';
      row.innerHTML = '<div><strong></strong><small></small></div><a target="_blank" rel="noopener noreferrer">下载 UF2</a>';
      row.querySelector('strong').textContent = name;
      row.querySelector('small').textContent = file;
      const link = row.querySelector('a');
      link.href = base + '/download/' + tag + '/' + encodeURIComponent(file);
      link.setAttribute('aria-label','下载 '+file);
      section.append(row);
      return {row, type, key: normalize(types[type]+label+' '+name+' '+file)};
    });
    host.append(section);
    return query => {
      let count = 0;
      for (const {row,key,type} of rows) {
        row.hidden = !key.includes(query) || (active !== type);
        if (!row.hidden) count++;
      }
      section.hidden = !count;
      title.textContent = types[active] + '固件';
      return count;
    };
  });
  const empty = document.createElement('p');
  empty.textContent = '没有匹配的固件，请检查型号或切换固件类型。';
  host.append(empty);
  search.oninput = () => {
    const query = normalize(search.value);
    const count = sections.reduce((total,filter) => total + filter(query), 0);
    empty.hidden = count > 0;
    summary.textContent = query ? '找到 ' + count + ' 个文件' : '共 ' + count + ' 个文件';
  };
  search.oninput();
}
