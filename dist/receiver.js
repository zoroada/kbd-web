// Receiver-only protocol. 32-byte reports; firmware version is little endian; protocol version remains big endian.
export class ReceiverProtocol {
 constructor(transport){this.transport=transport}
 async setChannel(channel){
  if(!Number.isInteger(channel)||channel<0||channel>2)throw Error('通道必须为 0、1 或 2');
  const reply=await this.transport.send([4,channel],{retry:false});
  if(reply[0]!==4)throw Error('接收器切换通道应答无效');
  const actual=await this.transport.send([3],{retry:true});
  if(actual[0]!==3||actual[1]!==channel)throw Error('接收器当前通道与所选通道不一致，请重新读取');
  return actual[1];
 }
 async readInfo(){
  const p=await this.transport.send([1],{retry:true});
  if(p[0]!==1||p[1]!==0||p[2]!==1)throw Error('设备不是支持协议版本 1 的接收器');
  const v=await this.transport.send([2],{retry:true}),c=await this.transport.send([3],{retry:true});
  if(v[0]!==2||c[0]!==3)throw Error('接收器返回的命令不匹配');
  const version=new DataView(v.buffer,v.byteOffset,v.byteLength).getUint32(1,true);
  return {protocol:1,version,versionHex:'0x'+version.toString(16).padStart(8,'0').toUpperCase(),channel:c[1]};
 }
}
export class ReceiverTransport {
 constructor(device,{onLog=()=>{},timeout=3000,retryDelay=100}={}){
  this.onLog=onLog;this.timeout=timeout;this.retryDelay=retryDelay;this.device=device;this.queue=Promise.resolve();this.pending=null;this.dead=false;
  const collection=device.collections.find(c=>c.usagePage===0xff60&&c.usage===0x61);
  if(!collection)throw Error('接收器没有 Raw HID 通讯接口');
  this.report=collection.outputReports?.[0]?.reportId??0;this.input=collection.inputReports?.[0]?.reportId??0;
  const hex=a=>Array.from(a,x=>x.toString(16).padStart(2,'0')).join(' ');
  this.onLog(`接收器接口：输出 Report ID=${this.report}，声明输入 Report ID=${this.input}`);
  this.hex=hex;this.received=0;
  this.listener=e=>{
   const a=new Uint8Array(e.data.buffer,e.data.byteOffset,e.data.byteLength).slice();this.received++;
   this.onLog(`接收器 RX report=${e.reportId} 长度=${a.length}：${hex(a)}`);
   if(!this.pending){this.onLog('接收器 RX：当前无等待中的命令');return}
   if(a.length!==32){this.onLog('接收器 RX：长度不是32字节，忽略');return}
   if(a[0]!==this.pending.command){this.onLog(`接收器 RX：命令不匹配，等待 0x${this.pending.command.toString(16)}`);return}
   // Match the 32-byte receiver payload, not just the first descriptor report ID.
   if(e.reportId!==this.input)this.onLog('接收器 RX：输入Report ID与首个描述不同，已按长度及命令匹配');
   this.pending.resolve(a);
  };
  device.addEventListener('inputreport',this.listener);
 }
 send(bytes,{retry=true}={}){const task=this.queue.then(async()=>{
  if(this.dead||!this.device.opened)throw Error('接收器已断开');
  const attempts=retry&&[1,2,3].includes(bytes[0])?3:1;
  for(let attempt=1;attempt<=attempts;attempt++){
  if(this.dead||!this.device.opened)throw Error('接收器已断开');
  try{
  const reply=await new Promise((resolve,reject)=>{
   const packet=new Uint8Array(32);packet.set(bytes);
   let sent=false,response=null,finished=false;
   const done=()=>{if(finished||!sent||!response)return;finished=true;clearTimeout(timer);this.pending=null;resolve(response)};
   const fail=e=>{if(finished)return;finished=true;clearTimeout(timer);this.pending=null;reject(e)};
   const timer=setTimeout(()=>{const e=Error(`接收器命令 0x${bytes[0].toString(16)} 超时：${!sent?'USB发送尚未完成':!response?'USB发送完成，但未收到匹配回复':'等待命令完成'}（已发送 ${attempt} 次）`);e.timeout=true;fail(e)},this.timeout);
   const pending={command:bytes[0],resolve:a=>{response=a;done()},reject:fail};this.pending=pending;
   this.onLog(`接收器 TX 第${attempt}/${attempts}次 report=${this.report}：${this.hex(packet)}`);
   Promise.resolve().then(()=>this.device.sendReport(this.report,packet)).then(()=>{this.onLog('接收器 TX：USB发送完成');sent=true;done()}).catch(e=>{this.onLog('接收器 TX失败：'+e.message);fail(e)});
  });
  await new Promise(resolve=>setTimeout(resolve,50));
  return reply;
  }catch(e){
   if(!e.timeout||attempt===attempts||this.dead||!this.device.opened){this.dead=true;throw e}
   this.onLog(`接收器命令 0x${bytes[0].toString(16)} 超时，准备第 ${attempt+1}/${attempts} 次发送`);
   await new Promise(resolve=>setTimeout(resolve,this.retryDelay));
  }
  }
 });this.queue=task.catch(()=>{});return task}

 sendBootloader(){
  const task=this.queue.then(async()=>{
   if(this.dead||!this.device.opened)throw Error('接收器已断开');
   const packet=new Uint8Array(32);packet[0]=0x0b;
   this.booting=true;this.dead=true;
   this.onLog(`接收器 Boot TX report=${this.report}：${this.hex(packet)}`);
   await this.device.sendReport(this.report,packet);
  });
  this.queue=task.catch(()=>{});return task;
 }

 async close(){this.dead=true;this.pending?.reject(Error('接收器已断开'));this.device.removeEventListener('inputreport',this.listener);if(this.device.opened)await this.device.close()}
}
