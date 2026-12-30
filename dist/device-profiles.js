import {groups} from './device-ascii.js';

let latin;
export function asciiName(value) {
  if (/^[ -~]*$/.test(value)) return value.slice(0,29);
  if (!latin) {
    latin = new Map();
    for (const [text,chars] of Object.entries(groups))
      for (const c of chars) latin.set(c,text);
  }
  let result = '';
  for (const c of value.normalize('NFKD').replace(/\p{M}/gu,'')) {
    result += /^[ -~]$/.test(c) ? c : latin.get(c) ?? '?';
    if (result.length >= 29) break;
  }
  return result.slice(0,29);
}

export function connectionProfiles(device, saved = {}) {
  const defaults = [
    ['usb', 'USB', device.definition.name || 'USB', 0],
    ['bt1', '蓝牙 1', 'Windows PC', 0],
    ['bt2', '蓝牙 2', 'MacBook', 1],
    ['bt3', '蓝牙 3', 'iPad', 2],
    ['rf1', '2.4G 1', null, 0],
    ['rf2', '2.4G 2', null, 1],
    ['rf3', '2.4G 3', null, 3],
  ];
  return defaults.map(([id, channel, name, layer]) => {
    const entry = saved?.[id];
    const value = entry?.layer ?? layer;
    return {
      id, channel,
      name: name===null ? null : asciiName(entry?.name ?? name),
      layer: Number.isInteger(value) && value >= 0 && value < device.layers ? value : 0,
    };
  });
}

const command = 0x19;
const named = [
  ['usb', 0, 1], ['bt1', 2, 5], ['bt2', 3, 6], ['bt3', 4, 7],
];
const receivers = ['rf1','rf2','rf3'];

async function exchange(device, sub, ...payload) {
  const reading = [0,2,3,4,8].includes(sub);
  const channel = ['USB','USB','蓝牙 1','蓝牙 2','蓝牙 3','蓝牙 1','蓝牙 2','蓝牙 3','2.4G','2.4G'][sub];
  const operation = channel + (reading?' 读取':' 写入') + ' (0x19 / '+sub+')';
  for (let attempt=0; ; attempt++) {
    try {
      const reply = await device.t.send([command, sub, ...payload], {retry:false});
      if (reply.length !== 32 || reply[0] !== command || reply[1] !== sub)
        throw Error('响应无效');
      return reply;
    } catch (error) {
      if (error.timeout && reading && attempt===0) continue;
      throw Object.assign(Error(operation+' '+(error.timeout?'响应超时':error.message)),{timeout:error.timeout});
    }
  }
}

function checkLayer(device, layer) {
  if (!Number.isInteger(layer) || layer < 0 || layer >= device.layers)
    throw Error('设备配置层号超出范围');
  return layer;
}

export async function supportsProfiles(device) {
  try {
    // An older firmware may simply echo the request. GET must replace this byte.
    const reply = await device.t.send([command,0,255],{retry:false});
    return reply.length===32 && reply[0]===command && reply[1]===0 && reply[2]<device.layers;
  } catch { return false; }
}

async function readChannel(device,get) {
  if (get===8) {
    const rf = await exchange(device,8,255,255,255);
    return receivers.map((_,i)=>checkLayer(device,rf[2+i]));
  }
  const reply = await exchange(device,get,255);
  const end = reply.indexOf(0,3);
  const name = new TextDecoder('utf-8',{fatal:true}).decode(reply.slice(3,end<0?32:end));
  return {name,layer:checkLayer(device,reply[2])};
}

export async function readProfiles(device) {
  const result = {};
  for (const [id,get] of named) result[id]=await readChannel(device,get);
  const rf = await readChannel(device,8);
  receivers.forEach((id,i)=>{result[id]={layer:rf[i]}});
  return result;
}

// A missed SET acknowledgement is ambiguous. Never resend it; check the matching GET.
async function saveChannel(device,get,packet,matches) {
  let timeout;
  try { await exchange(device,...packet); }
  catch (error) {
    if (!error.timeout) throw error;
    timeout=error.message;
  }
  try {
    const actual=await readChannel(device,get);
    if (!matches(actual)) throw Error('子命令 '+packet[0]+' 读回值与设置不一致');
    return actual;
  } catch (error) {
    throw Error((timeout?timeout+'，':'')+'写入后核对失败，'+error.message);
  }
}

export async function writeProfiles(device,data) {
  // Validate every channel before sending any SET. Transport zero-pads to 32 bytes.
  const packets = named.map(([id,get,set])=>{
    const {name,layer} = data[id];
    const bytes = new TextEncoder().encode(name);
    if (name!==asciiName(name)) throw Error('设备名称最多 29 个可打印 ASCII 字符');
    return {id,get,packet:[set,checkLayer(device,layer),...bytes]};
  });
  const rf = receivers.map(id=>checkLayer(device,data[id].layer));
  let actual;
  try { actual=await readProfiles(device); }
  catch (error) { throw Error('写入前读取失败，'+error.message); }
  for (const {id,get,packet} of packets) {
    const matches=row=>row.layer===data[id].layer && row.name===data[id].name;
    if (!matches(actual[id])) actual[id]=await saveChannel(device,get,packet,matches);
  }
  if (receivers.some((id,i)=>actual[id].layer!==rf[i])) {
    const values=await saveChannel(device,8,[9,...rf],row=>rf.every((v,i)=>v===row[i]));
    receivers.forEach((id,i)=>{actual[id].layer=values[i]});
  }
  return actual;
}
