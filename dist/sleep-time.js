// SPDX-License-Identifier: GPL-2.0-or-later
export async function readSleepTime(transport){
 const response=await transport.send([0x18,0],{retry:true});
 if(response[0]!==0x18||response.length<4)throw Error('睡眠时间响应无效');
 return response[2]|response[3]<<8;
}
export async function writeSleepTime(transport,value){
 if(!Number.isInteger(value)||value<0||value>65535)throw Error('睡眠时间必须是 0–65535 的整数');
 const response=await transport.send([0x17,0,value&255,value>>>8],{retry:false});
 if(response[0]!==0x17)throw Error('睡眠时间写入响应无效');
 const actual=await readSleepTime(transport);
 if(actual!==value)throw Error(`睡眠时间未保存：读回值为 ${actual}`);
 return actual;
}
