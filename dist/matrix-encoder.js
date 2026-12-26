// Browser events identify the mapped output, not the physical source.
const keys={
 Enter:'ENTER',Escape:'ESCAPE',Backspace:'BSPACE',Tab:'TAB',Space:'SPACE',Minus:'MINUS',Equal:'EQUAL',
 BracketLeft:'LBRACKET',BracketRight:'RBRACKET',Backslash:'BSLASH',Semicolon:'SCOLON',Quote:'QUOTE',
 Backquote:'GRAVE',Comma:'COMMA',Period:'DOT',Slash:'SLASH',CapsLock:'CAPSLOCK',
 ArrowUp:'UP',ArrowDown:'DOWN',ArrowLeft:'LEFT',ArrowRight:'RIGHT',
 PageUp:'PGUP',PageDown:'PGDOWN',Home:'HOME',End:'END',Insert:'INSERT',Delete:'DELETE',
 AudioVolumeUp:'VOLU',AudioVolumeDown:'VOLD',AudioVolumeMute:'MUTE',
 MediaTrackNext:'MNXT',MediaTrackPrevious:'MPRV',MediaPlayPause:'MPLY'
};
export function encoderOutput(event,codes){
 if(event.type==='wheel'){
  const {deltaX:x,deltaY:y}=event;
  if(!x&&!y)return;
  return codes['KC_WH_'+(Math.abs(x)>Math.abs(y)?(x>0?'R':'L'):(y>0?'D':'U'))];
 }
 if(event.repeat)return;
 const code=event.code||event.key;
 const suffix=/^(Key[A-Z]|Digit\d|F\d{1,2})$/.test(code)?code.replace(/^(Key|Digit)/,''):keys[code];
 if(suffix)return codes['KC_'+suffix];
}
