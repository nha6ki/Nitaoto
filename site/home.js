function progress(){
 const action=document.querySelector('#resume span');
 try{
  const v=JSON.parse(sessionStorage.getItem('nt-set-v3'));
  const resume=v?.pack===pack&&(!v.ids||v.ids.every(id=>id===null||shelf.available(id)))&&(v.index>0||v.ids)&&v.index>=0&&v.index<6;
  action.textContent=resume?tr('続きから聴く'):tr('聴き比べを始める');
 }catch{}
 for(const k of ['saved','recent'])document.getElementById(k+'Count').textContent=shelf.data[k].length;
}
progress();window.addEventListener('pageshow',progress)

;(()=>{
 const $=id=>document.getElementById(id);
 const lead=$('lead').textContent,title=$('headline').textContent;
 language.bind();
 const bars=Array.from({length:48},(_,i)=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg','path');
  el.setAttribute('stroke',i<24?'var(--mint)':'var(--orange)');
  el.setAttribute('stroke-width',5.8);el.setAttribute('stroke-linecap','round');
  $('bars').append(el);return el;
 });
 function draw(levels){
  bars.forEach((el,i)=>{
   const peak=(c,w,h)=>h*Math.exp(-(((i-c)/w)**2));
   const h=levels?Math.min(42,2+levels[i]*40):3+peak(4,3.2,37)+peak(12,1.5,5)+peak(17,2,10)+peak(25,3,39)+peak(34,3.3,28)+peak(45,3,18);
   el.setAttribute('d','M'+(5+i*10)+' '+(46-h)+'v'+h*2);
  });
 }
 draw();
 let session=null,active=null;
 const player=new Audio();
 function stop(){
  player.onended=player.ontimeupdate=player.onerror=null;
  player.pause();player.removeAttribute('src');player.load();active=null;
  comparison.watch(null,-1);
  for(const id of ['mic','match']){
   $(id).querySelector('i').innerHTML=icon('play');
   $(id).querySelector('span').textContent=tr('再生');
   $(id).querySelector('em').style.removeProperty('--played');
  }
 }
 function release(s){
  clearTimeout(s.watchdog);
  s.stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});
  if(s.node){
   if(s.node.port)s.node.port.close();else s.node.onaudioprocess=null;
   s.node.disconnect();s.node=null;
  }
  s.source?.disconnect();
  if(s.ctx&&s.ctx.state!=='closed')s.ctx.close().catch(()=>{});
  s.ctx=s.stream=s.source=null;
 }
 function clearResult(s){
  stop();comparison.clear();
  if(s?.url){URL.revokeObjectURL(s.url);s.url=null}
  $('ranking').replaceChildren();$('source').replaceChildren();$('details').open=false;
  $('playError').hidden=true;$('results').hidden=true;
 }
 function reset(message='',focus=true){
  const s=session;session=null;
  if(s){
   release(s);s.worker?.terminate();clearTimeout(s.timeout);
   s.buffer=s.pcm=s.whole=s.part=s.result=null;
  }
  clearResult(s);progress();draw();
  $('headline').textContent=tr(title);$('lead').textContent=tr(lead);
  $('elapsed').hidden=true;$('elapsed').value=0;
  $('home').hidden=false;$('cancel').hidden=true;
  $('record').disabled=false;$('record').classList.remove('live');
  $('record').textContent=(message?tr('録り直す'):tr('録音を始める'));
  $('message').hidden=!message;$('message').textContent=message;
  if(focus)$('record').focus({preventScroll:true});
 }
 const scripts=new Map();
 function script(name){
  if(!scripts.has(name))scripts.set(name,new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   if(name==='catalog')tag.integrity='sha256-__CATALOG__';
   tag.src=pack+'/'+name+'.js';tag.async=false;
   tag.onload=resolve;tag.onerror=()=>{scripts.delete(name);reject(Error(name))};
   document.head.append(tag);
  }));
  return scripts.get(name);
 }
 async function catalog(){
  await script('catalog');
  if(catalogVersion!==pack)throw Error('Catalog version');
  await script('search');
 }
 function fail(s,text){if(session===s)reset(text)}
 async function start(){
  reset('',false);
  window.scrollTo(0,0);
  if(!window.WebAssembly||!window.Worker||!window.crypto?.subtle){
   reset(tr('このブラウザでは録音を検索できません。聴き比べや音の一覧をお試しください。'));return;
  }
  if(!navigator.mediaDevices?.getUserMedia||!window.AudioContext){
   reset(tr('このブラウザでは録音できません。HTTPSで開くか、別のブラウザをお試しください。'));return;
  }
  const s=session={phase:'permission',count:0,attempt:0};
  $('cancel').hidden=false;$('record').disabled=true;
  $('record').textContent=tr('マイクを確認中…');
  $('headline').textContent=tr('マイクの準備中');
  $('lead').textContent=tr('ブラウザでマイクの使用を許可してください。');
  try{
   const ctx=s.ctx=new AudioContext();
   const resume=ctx.resume().catch(()=>{});
   const stream=await navigator.mediaDevices.getUserMedia({audio:{
    channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false
   }});
   if(session!==s){stream.getTracks().forEach(t=>t.stop());return}
   s.stream=stream;
   const track=stream.getAudioTracks()[0];
   const settings=track.getSettings?.();
   // The processing context, not the device, determines the delivered sample rate.
   if(settings?.channelCount===0)throw Error('No microphone channel');
   track.onended=()=>fail(s,tr('マイクの接続が切れました。接続を確認して録り直してください。'));
   s.watchdog=setTimeout(()=>fail(s,tr('マイクから音を取得できませんでした。録り直してください。')),10000);
   await resume;
   if(session!==s)return;
   const rate=s.rate=ctx.sampleRate;
   const buffer=s.buffer=new Float32Array(rate*5),levels=Array(48).fill(0);
   s.source=ctx.createMediaStreamSource(stream);
   let block=0;
   function receive(input){
    if(session!==s||s.phase!=='record')return;
    const prev=s.count;
    const part=input.subarray(0,buffer.length-prev);
    buffer.set(part,prev);s.count+=part.length;
    if(s.count>=buffer.length){finish(s);return}
    if(prev<rate/2&&s.count>=rate/2){
     $('elapsed').value=s.count/rate;
     $('record').disabled=false;
    }
    while(Math.round((block+1)*rate/20)<=s.count){
     let peak=0;
     const end=Math.round((block+1)*rate/20);
     for(let i=Math.round(block*rate/20);i<end;i++)peak=Math.max(peak,Math.abs(buffer[i]));
     block++;
     levels.shift();levels.push(Math.sqrt(Math.min(1,peak)));draw(levels);
     $('elapsed').value=s.count/rate;
     $('lead').textContent=(Math.floor(s.count*10/rate)/10).toFixed(1)+tr('秒　・　5秒で自動停止');
    }
   }
   if(ctx.audioWorklet){
    try{
     await ctx.audioWorklet.addModule(pack+'/capture.js');
     if(session!==s)return;
     s.node=new AudioWorkletNode(ctx,'nitaoto-mic',{channelCount:1,channelCountMode:'explicit'});
     s.node.port.onmessage=e=>receive(e.data);
     s.node.onprocessorerror=()=>fail(s,tr('録音が中断されました。録り直してください。'));
    }catch{if(session!==s)return}
   }
   if(!s.node){
    s.node=ctx.createScriptProcessor(1024,1,1);
    s.node.onaudioprocess=e=>receive(e.inputBuffer.getChannelData(0));
   }
   s.phase='record';s.source.connect(s.node);s.node.connect(ctx.destination);
   $('headline').textContent=tr('録音中');$('lead').textContent=tr('0.0秒　・　5秒で自動停止');
   $('elapsed').hidden=false;
   $('record').innerHTML=icon('stop')+tr('停止して探す');$('record').disabled=true;
   $('record').classList.add('live');draw(levels);
   clearTimeout(s.watchdog);
   s.watchdog=setTimeout(()=>finish(s),5500);

  }catch(e){
   const denied=['NotAllowedError','SecurityError'].includes(e.name);
   fail(s,denied?tr('録音にはマイクの許可が必要です。ブラウザのサイト設定をご確認ください。ほかの機能は許可なしで使えます。'):tr('マイクを使用できません。接続やほかのアプリでの使用状況をご確認ください。'));
  }
 }
 function busy(){
  $('results').hidden=true;$('home').hidden=false;$('cancel').hidden=false;draw();
  $('record').disabled=true;$('record').classList.remove('live');
  $('elapsed').hidden=true;
  $('record').textContent=tr('比較中…');$('headline').textContent=tr('似た音を探しています');
  $('lead').textContent=tr('録音した音の特徴を調べています。');
 }
 function finish(s){
  if(s!==session||s.phase!=='record')return;
  s.phase='analysis';release(s);
  if(s.count<s.rate/2){reset(tr('0.5秒以上録音してください。'));return}
  search(s,true);
 }
 function search(s,full){
  clearResult(s);busy();s.phase='analysis';s.full=full;
  const attempt=++s.attempt;
  const current=()=>session===s&&s.phase==='analysis'&&attempt===s.attempt;
  function close(){
   clearTimeout(s.timeout);s.worker?.terminate();s.worker=null;
  }
  function failed(){
   if(!current())return;
   close();
   if(s.whole){present(s,true,'この区間では検索できませんでした。録音全体の結果を表示しています。');return}
   present(s,true,'検索できませんでした。通信状態を確認して再検索してください。ページを再読み込みすると録音は消えます。');
  }
  function run(){
   if(!current()||!s.pcm||!ready)return;
   if(ready==='failed'){failed();return}
   clearTimeout(s.timeout);
   s.timeout=setTimeout(failed,30000);
   $('lead').textContent=tr('初回は検索用データの読み込みに時間がかかります。');
   s.worker.postMessage({pcm:full?s.pcm:s.pcm.subarray(...s.bounds),size:rows.length});
  }
  let ready=false;
  try{
   const w=s.worker=new Worker(pack+'/analysis.js');
   w.onerror=w.onmessageerror=failed;
   w.onmessage=({data})=>{
    if(!current())return;
    if(data.quiet){fail(s,tr('音が小さすぎます。マイクを音に近づけて録り直してください。'));return}
    if(data.failed){failed();return}
    if(data.pcm){
     s.pcm=data.pcm;s.buffer=null;s.bounds=data.bounds;s.gain=data.gain;
     run();return;
    }
    try{
     const list=closest(rows,data.values);
     const part=full?s.pcm:s.pcm.subarray(...s.bounds),g=data.graph;
     const canvas=document.createElement('canvas');
     canvas.width=g.width;canvas.height=49;
     canvas.getContext('2d').putImageData(new ImageData(g.pixels,g.width,49),0,0);
     const trace=[part.length,btoa(String.fromCharCode(...new Uint8Array(g.wave.buffer))),g.shares,canvas.toDataURL().split(',')[1]];
     close();
     s[full?'whole':'part']={trace,list,gain:data.gain};
     present(s,full);
    }catch{failed()}
   };
   s.timeout=setTimeout(failed,45000);
   if(!s.pcm)w.postMessage({input:{buffer:s.buffer,count:s.count,rate:s.rate}});
   catalog().then(()=>{ready=true;run()},()=>{if(current()){ready='failed';if(s.pcm)failed()}});
  }catch{failed()}
 }
 function audioUrl(pcm,gain,rate=32000){
  const wav=new ArrayBuffer(44+pcm.length*2),v=new DataView(wav);
  const word=(index,str)=>[...str].forEach((c,i)=>v.setUint8(index+i,c.charCodeAt(0)));
  word(0,'RIFF');word(8,'WAVEfmt ');word(36,'data');
  for(const [i,x] of [[4,wav.byteLength-8],[16,16],[24,rate],[28,rate*2],[40,pcm.length*2]])v.setUint32(i,x,true);
  for(const [i,x] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,x,true);
  pcm.forEach((x,i)=>v.setInt16(44+i*2,Math.round(x*gain),true));
  return URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));
 }
 function present(s,full,note=''){
  clearResult(s);s.phase='done';s.full=full;s.note=note;
  s.result=full?s.whole:s.part;
  if(s.pcm)s.url=audioUrl(full?s.pcm:s.pcm.subarray(...s.bounds),s.result?.gain??s.gain);
  else if(s.buffer){
   // Keep a preview available even when the conversion worker could not start.
   const raw=Int16Array.from(s.buffer.subarray(0,s.count),x=>Math.max(-32768,Math.min(32767,Math.round(x*32768))));
   s.url=audioUrl(raw,1,s.rate);
  }
  $('home').hidden=true;$('results').hidden=false;
  show(s);window.scrollTo(0,0);$('heading').focus({preventScroll:true});
 }
 function show(s,refresh=false){
  if(!refresh)stop();
  const result=s.result,has=!!result;
  $('heading').textContent=tr(has?'似ている音':'録音を保持しています');
  $('notice').hidden=!s.note;$('notice').textContent=tr(s.note);
  $('results').classList.toggle('review',!has);
  for(const id of ['score','match','save','picks','graphs'])$(id).hidden=!has;
  $('again').hidden=has;
  $('mic').hidden=!s.url;
  $('interval').hidden=!has||s.bounds[1]-s.bounds[0]===s.pcm.length;
  $('mic').querySelector('strong').textContent=tr(s.full?'録音した音':'選んだ区間');
  if(!has)return;
  const [a,b]=s.bounds,unit=language.en?' s':'秒';
  $('interval').firstElementChild.textContent=tr(s.full?'録音全体を使用中':'選んだ区間')+'\n'+
    tr('目立つ部分')+' '+(a/32000).toFixed(2)+'–'+(b/32000).toFixed(2)+unit+' ('+((b-a)/32000).toFixed(2)+unit+')';
  $('switch').textContent=tr(s.full?'目立つ部分で探す':'録音全体に戻す');
  const {list,trace}=result;
  function choose(i,keep=false){
   if(!keep){stop();$('playError').hidden=true}
   const {row,value}=list[i];s.row=row;
   $('score').firstElementChild.textContent=tr('候補')+' '+(i+1)+' / '+list.length;
   $('score').lastElementChild.textContent=tr('類似度')+' '+points(value)+(language.en?' / 100':' 点');
   $('match').querySelector('strong').textContent=soundName(row);
   Array.from($('ranking').children).forEach((node,j)=>node.setAttribute('aria-pressed',i===j));
   favorite();$('source').replaceChildren(credit(row));
   if(!keep)comparison.pair('mic',row.clip_id,trace);
  }
  $('ranking').replaceChildren(...list.map(({row,value},i)=>{
   const b=document.createElement('button');
   b.innerHTML='<span>'+(i+1)+'</span><strong></strong><span>'+points(value)+(language.en?'':' 点')+'</span>';
   b.querySelector('strong').textContent=soundName(row);
   b.onclick=()=>{revealSelection();choose(i)};return b;
  }));
  choose(refresh?Math.max(0,list.findIndex(item=>item.row===s.row)):0,refresh);
 }
 function revealSelection(){
  // Keep the playback controls reachable when choosing a match near the bottom.
  if($('score').getBoundingClientRect().top<0)$('score').scrollIntoView({block:'start'});
 }
 function favorite(){
  if(!session?.row)return;
  const saved=shelf.data.saved.includes(session.row.clip_id);
  $('save').innerHTML=icon('star',saved)+(saved?tr('お気に入りを解除'):tr('Bをお気に入りに'));
  $('save').setAttribute('aria-pressed',saved);
 }
 function play(id){
  const same=active===id;stop();$('playError').hidden=true;
  if(same)return;
  const s=session,mic=id==='mic',row=s.row,button=$(id);
  active=id;
  button.querySelector('i').innerHTML=icon('stop');
  button.querySelector('span').textContent=tr('停止');
  player.src=mic?s.url:row.src;

  player.ontimeupdate=()=>button.querySelector('em').style.setProperty('--played',100*player.currentTime/player.duration+'%');
  player.onended=()=>{if(!mic)shelf.heard(row.clip_id);stop()};
  const error=()=>{if(session===s&&active===id&&s.row===row){stop();$('playError').hidden=false}};
  player.onerror=error;
  playback.play(player,playbackVolume(mic?null:row)).catch(e=>{if(e.name!=='AbortError')error()});
  comparison.watch(player,mic?0:1);
 }
 $('mic').onclick=()=>play('mic');$('match').onclick=()=>play('match');
 $('again').onclick=()=>search(session,true);
 $('switch').onclick=()=>{
  const s=session;
  window.scrollTo(0,0);
  if(!s.full||s.part)present(s,!s.full);
  else search(s,false);
 };
 $('save').onclick=()=>{shelf.toggle(session.row.clip_id);favorite()};
 $('record').onclick=()=>session?.phase==='record'?finish(session):start();
 $('retry').onclick=start;
 $('cancel').onclick=()=>{
  const s=session;
  if(s?.whole&&s.phase==='analysis'){
   clearTimeout(s.timeout);s.worker?.terminate();s.worker=null;present(s,true);
  }else reset();
  window.scrollTo(0,0);
 };
 $('discard').onclick=()=>{reset();window.scrollTo(0,0)};
 document.addEventListener('languagechange',()=>{
  progress();
  const s=session;
  if(s?.phase==='done'){

   show(s,true);
   for(const id of ['mic','match'])$(id).querySelector('span').textContent=active===id?tr('停止'):tr('再生');
  }else if(s?.phase==='record'){
   $('headline').textContent=tr('録音中');
   $('lead').textContent=Number($('elapsed').value).toFixed(1)+tr('秒　・　5秒で自動停止');
   $('record').innerHTML=icon('stop')+tr('停止して探す');
  }else if(s){
   for(const id of ['headline','lead','record'])refreshMessage($(id));
  }else{
   $('headline').textContent=tr(title);$('lead').textContent=tr(lead);
   $('record').textContent=($('message').hidden?tr('録音を始める'):tr('録り直す'));
   refreshMessage($('message'));
  }
 });
 document.addEventListener('shelf-sync',()=>{progress();favorite()});
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return;
  if(session?.phase==='record'||session?.phase==='permission')reset(tr('ページを離れたため録音をキャンセルしました。'),false);
  else if(active)stop();
 });
 window.addEventListener('pagehide',()=>reset('',false));
})();
