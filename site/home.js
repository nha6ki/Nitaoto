function progress(){
 const action=document.querySelector('#resume span');
 try{
  const v=JSON.parse(sessionStorage.getItem('nt-set-v2'));
  const resume=v&&(!v.ids||v.ids.every(id=>id===null||shelf.available(id)))&&(v.index>0||v.ids)&&v.index>=0&&v.index<6;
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
  el.setAttribute('stroke',i<24?'#a6ebd4':'#ffc599');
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
   s.buffer=s.pcm=s.graph=s.trace=s.rankings=null;
  }
  clearResult(s);progress();draw();
  $('headline').textContent=tr(title);$('lead').textContent=tr(lead);
  $('elapsed').hidden=true;$('elapsed').value=0;
  $('home').hidden=false;$('cancel').hidden=true;
  $('record').disabled=false;$('record').classList.remove('live');
  $('record').innerHTML=icon('mic')+(message?tr('録り直す'):tr('録音を始める'));
  $('message').hidden=!message;$('message').textContent=message;
  if(focus)$('record').focus({preventScroll:true});
 }
 const scripts=new Map();
 function script(name){
  if(!scripts.has(name))scripts.set(name,new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   tag.src=name+'.js?v=language1';tag.async=false;
   tag.onload=resolve;tag.onerror=()=>{scripts.delete(name);reject(Error(name))};
   document.head.append(tag);
  }));
  return scripts.get(name);
 }
 async function catalog(){
  await Promise.all([script('catalog'),script('profiles')]);
  await script('search');
 }
 function fail(s,text){if(session===s)reset(text)}
 async function start(){
  reset('',false);
  window.scrollTo(0,0);
  if(!navigator.mediaDevices?.getUserMedia||!window.AudioContext||!window.Worker){
   reset(tr('このブラウザでは録音できません。HTTPSで開くか、別のブラウザをお試しください。'));return;
  }
  const s=session={phase:'permission',count:0};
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
   stream.getAudioTracks()[0].onended=()=>fail(s,tr('マイクの接続が切れました。接続を確認して録り直してください。'));
   s.watchdog=setTimeout(()=>fail(s,tr('マイクから音を取得できませんでした。録り直してください。')),10000);
   await resume;
   if(session!==s)return;
   const rate=s.rate=ctx.sampleRate;
   const buffer=s.buffer=new Float32Array(rate*5),levels=Array(48).fill(0);
   s.source=ctx.createMediaStreamSource(stream);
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
    const step=Math.floor(rate/20);
    if(Math.floor(prev/step)!==Math.floor(s.count/step)){
     let peak=0;
     for(let i=Math.max(0,s.count-step);i<s.count;i++)peak=Math.max(peak,Math.abs(buffer[i]));
     levels.shift();levels.push(Math.sqrt(peak*2));draw(levels);
     $('elapsed').value=s.count/rate;
     $('lead').textContent=(Math.floor(s.count*10/rate)/10).toFixed(1)+tr('秒　・　5秒で自動停止');
    }
   }
   if(ctx.audioWorklet){
    try{
     await ctx.audioWorklet.addModule('capture.js?v=record101');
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
   catalog().catch(()=>{});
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
 async function finish(s){
  if(s!==session||s.phase!=='record')return;
  s.phase='analysis';release(s);
  if(s.count<s.rate/2){reset(tr('0.5秒以上録音してください。'));return}
  busy();
  s.timeout=setTimeout(()=>fail(s,tr('音の一覧を読み込めませんでした。通信状態を確認してお試しください。')),45000);
  try{
   const n=Math.round(s.count*32000/s.rate);
   const offline=new OfflineAudioContext(1,n,32000);
   const source=offline.createBufferSource();
   source.buffer=offline.createBuffer(1,s.count,s.rate);
   source.buffer.copyToChannel(s.buffer.subarray(0,s.count),0);
   s.buffer=null;
   source.connect(offline.destination);source.start();
   const [rendered]=await Promise.all([offline.startRendering(),catalog()]);
   if(session!==s)return;
   s.pcm=Int16Array.from(rendered.getChannelData(0),v=>Math.max(-32768,Math.min(32767,Math.round(v*32768))));
   search(s,false);
  }catch{fail(s,tr('録音を分析できませんでした。通信状態を確認してもう一度お試しください。'))}
 }
 function search(s,full){
  clearTimeout(s.timeout);clearResult(s);busy();s.phase='analysis';s.full=full;s.graph=null;
  try{s.worker??=new Worker('analysis.js?v=record101')}
  catch{fail(s,tr('このブラウザでは音を分析できません。別のブラウザをお試しください。'));return}
  const fallback=()=>{
   if(session!==s||s.phase!=='analysis')return;
   s.worker.terminate();s.worker=null;
   if(s.graph)complete(s,{});else fail(s,tr('音を分析できませんでした。再読み込みしてお試しください。'));
  };
  s.worker.onerror=fallback;
  s.worker.onmessage=({data})=>{
   if(session!==s||s.phase!=='analysis')return;
   if(data.error)fail(s,tr(data.error));
   else if(data.graph){
    Object.assign(s,data);
    $('lead').textContent=tr('初回は検索用データの読み込みに時間がかかります。');
   }
   else if(data.fallback)fallback();
   else complete(s,data);
  };
  s.timeout=setTimeout(fallback,30000);
  s.worker.postMessage({pcm:s.pcm,full,size:rows.length});
 }
 function rank(values,noisy){
  const sorted=rows.map((row,i)=>({row,value:values?values[i]:soundSearch.score('mic',row.clip_id)/100}))
   .sort((a,b)=>b.value-a.value||(a.row.clip_id<b.row.clip_id?-1:1));
  const used=new Set(),hits=[];
  for(const item of sorted){
   if(used.has(item.row.label_id))continue;
   used.add(item.row.label_id);hits.push(item);
   if(hits.length===50)break;
  }
  const top=hits[0].value,gap=top-hits[49].value;
  return {list:hits.slice(0,5),weak:!!values&&(noisy?gap<.0968:top+4*gap<1.3113)};
 }
 function audioUrl(pcm,gain){
  const wav=new ArrayBuffer(44+pcm.length*2),v=new DataView(wav);
  const word=(index,str)=>[...str].forEach((c,i)=>v.setUint8(index+i,c.charCodeAt(0)));
  word(0,'RIFF');word(8,'WAVEfmt ');word(36,'data');
  for(const [i,x] of [[4,wav.byteLength-8],[16,16],[24,32000],[28,64000],[40,pcm.length*2]])v.setUint32(i,x,true);
  for(const [i,x] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,x,true);
  pcm.forEach((x,i)=>v.setInt16(44+i*2,Math.round(x*gain),true));
  return URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));
 }
 function complete(s,{raw,noise}){
  clearTimeout(s.timeout);s.phase='done';
  const g=s.graph,[a,b]=s.bounds,partial=a>0||b<s.pcm.length;
  if(!partial){s.worker?.terminate();s.worker=null}
  const part=s.full?s.pcm:s.pcm.subarray(a,b);
  s.url=audioUrl(part,s.gain);
  const canvas=document.createElement('canvas');
  canvas.width=g.width;canvas.height=48;
  canvas.getContext('2d').putImageData(new ImageData(g.pixels,g.width,48),0,0);
  s.trace=[part.length,btoa(String.fromCharCode(...new Uint8Array(g.wave.buffer))),g.shares,canvas.toDataURL().split(',')[1]];
  if(!raw)profiles.mic=g.profile;
  try{s.rankings=[rank(raw,false),noise?rank(noise,true):null]}finally{delete profiles.mic}
  s.graph=null;s.expanded=!s.steady;
  $('fallback').hidden=!!raw;$('noiseOption').hidden=!noise;
  resultLabels(s,!!raw);
  $('home').hidden=true;$('results').hidden=false;
  show(s);window.scrollTo(0,0);$('heading').focus({preventScroll:true});
 }
 function resultLabels(s,raw){
  const [a,b]=s.bounds,partial=a>0||b<s.pcm.length;
  $('interval').hidden=!partial;
  $('interval').firstElementChild.textContent=s.full?tr('録音全体を使用中'):(language.en?'Auto-selected part\n':'自動で選んだ区間\n')+(a/32000).toFixed(2)+'–'+(b/32000).toFixed(2)+(language.en?' s':' 秒');
  $('switch').textContent=s.full?tr('選んだ区間で探す'):tr('全体で探す');
  $('mic').querySelector('strong').textContent=partial&&!s.full?tr('選んだ区間'):tr('録音した音');
  $('scoreGuide').textContent=language.en
   ? (raw?'Higher scores mean more similar audio features.':'Higher scores mean more overlap in frequency and loudness.')+' Scores do not give the probability of identifying the sound.'
   : (raw?'音の特徴':'音域と強弱')+'が近いほど点数が高くなります。点数は音の正体を当てる確率ではありません。';
 }
 function show(s,refresh=false){
  if(!refresh)stop();
  const {list,weak}=s.rankings[Number($('noise').checked)]||s.rankings[0];
  $('heading').textContent=s.expanded?tr('似ている音'):tr('録音を確認');
  $('results').classList.toggle('review',!s.expanded);
  $('show').hidden=s.expanded;
  for(const id of ['score','match','save','picks','graphs'])$(id).hidden=!s.expanded;
  $('warning').hidden=false;
  if(s.steady)$('warning').textContent=tr('音の変化が少ない録音です。探している音が聞こえるか、再生して確かめてください。');
  else if(weak)$('warning').textContent=tr('似た特徴の音が多く、候補を絞り込めませんでした。参考として聴き比べてください。');
  else if(s.pcm.length<64000)$('warning').textContent=tr('短い録音では候補が変わりやすくなります。音が続く場合は少し長めに録音してみてください。');
  else $('warning').hidden=true;
  if(!s.expanded)return;
  function choose(i,keep=false){
   if(!keep){stop();$('playError').hidden=true}
   const {row,value}=list[i];s.row=row;
   $('score').firstElementChild.textContent=tr('候補')+' '+(i+1)+' / '+list.length;
   $('score').lastElementChild.textContent=tr('類似度')+' '+Math.round(100*value)+(language.en?' / 100':' 点');
   $('match').querySelector('strong').textContent=soundName(row);
   Array.from($('ranking').children).forEach((node,j)=>node.setAttribute('aria-pressed',i===j));
   favorite();$('source').replaceChildren(credit(row));
   if(!keep)comparison.pair('mic',row.clip_id,s.trace);
  }
  $('ranking').replaceChildren(...list.map(({row,value},i)=>{
   const b=document.createElement('button');
   b.innerHTML='<span>'+(i+1)+'</span><strong></strong><span>'+Math.round(100*value)+(language.en?'':' 点')+'</span>';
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
  player.volume=mic?1:playbackVolume(row);
  player.ontimeupdate=()=>button.querySelector('em').style.setProperty('--played',100*player.currentTime/player.duration+'%');
  player.onended=()=>{if(!mic)shelf.heard(row.clip_id);stop()};
  const error=()=>{if(session===s&&active===id&&s.row===row){stop();$('playError').hidden=false}};
  player.onerror=error;
  player.play().catch(e=>{if(e.name!=='AbortError')error()});
  comparison.watch(player,mic?0:1);
 }
 $('mic').onclick=()=>play('mic');$('match').onclick=()=>play('match');
 $('show').onclick=()=>{session.expanded=true;show(session);$('match').focus()};
 $('noise').onchange=()=>{revealSelection();show(session)};
 $('switch').onclick=()=>{window.scrollTo(0,0);search(session,!session.full)};
 $('save').onclick=()=>{shelf.toggle(session.row.clip_id);favorite()};
 $('record').onclick=()=>session?.phase==='record'?finish(session):start();
 $('retry').onclick=start;
 $('cancel').onclick=$('discard').onclick=()=>{reset();window.scrollTo(0,0)};
 document.addEventListener('languagechange',()=>{
  progress();
  const s=session;
  if(s?.phase==='done'){
   resultLabels(s,$('fallback').hidden);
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
   $('record').innerHTML=icon('mic')+($('message').hidden?tr('録音を始める'):tr('録り直す'));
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
