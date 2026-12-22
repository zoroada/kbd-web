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
  try {
    return {files:await liveFiles(fallback)};
  } catch (error) {
    try {
      const response = await fetch(new URL('./firmware-index.json',import.meta.url), {
        cache:'no-store', signal:AbortSignal.timeout(5000)
      });
      if (!response.ok) throw error;
      const {time,files} = await response.json();
      if (!Number.isFinite(time)) throw error;
      const releases = Object.entries(files).map(([tag_name,names])=>({
        tag_name,assets:names.map(name=>({name,state:'uploaded',size:1}))
      }));
      const merged = latestFiles(releases,fallback);
      try { localStorage.setItem(cacheKey,JSON.stringify({time,files:merged,backup:true})); } catch {}
      return {files:merged,backup:time};
    } catch {
      throw error;
    }
  }
}

async function liveFiles(fallback) {
  const response = await fetch('https://api.github.com/repos/zoroada/keyboard_firmware/releases?per_page=100', {
    signal: AbortSignal.timeout(8000), cache:'no-store'
  });
  if (response.status === 429 || (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0')) {
    const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000;
    const retry = reset > Date.now() ? new Date(reset).toLocaleTimeString('zh-CN') + ' 后重试' : '稍后重试';
    throw Object.assign(new Error('GitHub 请求次数已达上限'), {retry});
  }
  if (!response.ok) throw Error('GitHub ' + response.status);
  const files = latestFiles(await response.json(), fallback);
  try { localStorage.setItem(cacheKey, JSON.stringify({time:Date.now(),files})); } catch {}
  return files;
}

export function showFirmware(host) {
  let cached;
  try { cached = JSON.parse(localStorage.getItem(cacheKey)); } catch {}
  let current = cached?.files || bundled;
  const bar = document.createElement('div');
  bar.className = 'fw-refresh';
  bar.innerHTML = '<span role="status"></span><button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10a8 8 0 1 0 0 5M20 4v6h-6"/></svg>刷新固件</button>';
  const button = bar.querySelector('button');
  const status = bar.querySelector('span');
  const list = document.createElement('div');
  host.replaceChildren(bar,list);
  renderFiles(list,current);

  async function check() {
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = '正在检查 GitHub 最新固件…';
    try {
      pending ??= refresh(current).finally(() => { pending = null; });
      const {files,backup} = await pending;
      if (!host.contains(bar)) return;
      const changed = JSON.stringify(current) !== JSON.stringify(files);
      if (changed) renderFiles(list,files);
      current = files;
      status.textContent = backup
        ? '备用清单 · 更新于 ' + new Date(backup).toLocaleString('zh-CN')
        : changed ? '固件清单已更新' : '已是最新版本';
    } catch (error) {
      status.textContent = error.retry ? 'GitHub 请求次数已达上限，已保留清单，请' + error.retry : '刷新失败，已保留原有清单，请稍后重试。';
    } finally {
      button.disabled = false;
    }
  }
  button.onclick = check;
  if (!cached?.backup && Date.now() - cached?.time < 24 * 60 * 60 * 1000) {
    status.textContent = '上次检查 ' + new Date(cached.time).toLocaleString('zh-CN');
  } else {
    check();
  }
}

function renderFiles(host, releases) {
  const previous = host.querySelector('input');
  const focused = previous && document.activeElement === previous;
  let active = host.querySelector('[aria-pressed=true]')?.value || '';
  host.innerHTML = `<div class="fw-tools">
    <div class="fw-tabs" role="group" aria-label="固件类型"></div>
    <input hidden type="search" placeholder="搜索当前分类的型号或文件名" aria-label="搜索当前分类的型号或文件名">
    <output aria-live="polite"></output>
  </div>`;
  const search = host.querySelector('input');
  const tabs = host.querySelector('.fw-tabs');
  search.value = previous?.value || '';

  for (const [id,label] of Object.entries(types)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.value = id;
    const count=Object.values(releases).flat().filter(file=>firmwareType(file)===id).length;
    const icons={
      receiver:'M8 9V3h8v6M11 5v1m2-1v1M6 9h12v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM10 16h4',
      ec:'M3 8h18M3 16h18M12 3v5m0 8v5M5 12h14',
      mx:'M4 17l2-12h12l2 12M3 17h18v3H3zM9 9h6'
    };
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg><strong></strong><span></span>';
    button.querySelector('strong').textContent=label+(id==='receiver'?'':'键盘');
    button.querySelector('span').textContent=count+' 个固件';
    button.setAttribute('aria-pressed', String(id === active));
    button.onclick = () => {
      active = active === id ? '' : id;
      for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab.value === active));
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
    const grid=document.createElement('div');
    grid.className='fw-grid';
    section.append(grid);
    const rows = files.map(file => {
      const name = /^Zoro-kbd-2\.4G-Receiver-/i.test(file) ? 'Zoro 2.4G 接收器' : file.replace(/(-v[\d.]+-\d+)?\.uf2$/i, '');
      const type = firmwareType(name);
      const row = document.createElement('a');
      row.className = 'fw-download';
      row.href = base + '/download/' + tag + '/' + encodeURIComponent(file);
      row.download = file;
      row.setAttribute('aria-label','下载 '+file);
      row.innerHTML = '<strong></strong><small></small><span>下载 UF2 <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg></span>';
      row.querySelector('strong').textContent = name;
      row.querySelector('small').textContent = file;
      grid.append(row);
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
    search.hidden = !active;
    empty.hidden = !active || count > 0;
    if (!active) {
      summary.textContent = '选择设备类型，查看可下载的固件';
      return;
    }
    summary.textContent = query ? '找到 ' + count + ' 个文件' : '共 ' + count + ' 个文件';
  };
  search.oninput();
  if (focused) search.focus({preventScroll:true});
}
