// One graph per page. An already normalized microphone preview uses unity gain.
function playbackVolume(record,volume=1){
 return record?Math.min(1,volume*10**((-24-record.lufs)/20)):1;
}
const playback=(()=>{
 let context,paths=new WeakMap();
 function level(audio,value){
  const path=paths.get(audio);
  if(!path){if(!window.AudioContext)audio.volume=value;return}
  const now=context.currentTime,param=path.gain;
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value,now);
  param.linearRampToValueAtTime(value,now+.018);
 }
 async function play(audio,value){
  if(!window.AudioContext){audio.volume=value;return audio.play()}
  context??=new AudioContext();
  let path=paths.get(audio);
  if(!path){
   path=context.createGain();
   path.input=context.createMediaElementSource(audio);
   path.input.connect(path).connect(context.destination);
   paths.set(audio,path);
  }
  audio.volume=1;
  path.gain.cancelScheduledValues(context.currentTime);
  path.gain.setValueAtTime(value,context.currentTime);
  await Promise.all([context.resume(),audio.play()]);
 }
 window.addEventListener('pagehide',e=>{
  if(e.persisted)context?.suspend().catch(()=>{});
  else{context?.close().catch(()=>{});context=null;paths=new WeakMap()}
 });
 function release(audio){
  const path=paths.get(audio);
  if(path){path.input.disconnect();path.disconnect();paths.delete(audio)}
  audio.removeAttribute('src');audio.load();
 }
 return {play,level,release};
})();
