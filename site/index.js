const {pool}=soundSearch;
const by=id=>document.getElementById(id),box=by('sounds');
let clips=initialIds.slice(0,2).map(id=>pool[id]);
let recentB=[clips[1].clip_id];
let openNames=false,heard=0,active=-1,track;
const previousPairs=[];
function rememberPrevious(){
 previousPairs.push({clips:clips.slice(),recent:recentB.slice()});
 if(previousPairs.length>30)previousPairs.shift();
 by('prev').disabled=false
}
const sample=items=>items[Math.floor(Math.random()*items.length)];
function chooseSimilar(a){
 const options=soundSearch.alternatives(a);
 const restart=recentB.length===options.length;
 const exclude=restart?recentB.slice(-2):recentB;
 const next=sample(options.filter(r=>!exclude.includes(r.clip_id)));
 if(next)recentB=restart?[next.clip_id]:[...recentB,next.clip_id];
 return next;
}
function shufflePair(){
 // Draw a type first so types with many recordings are not overrepresented.
 const used=new Set(clips.map(s=>s.label_id)),groups=new Map();
 for(const a of rows){
  if(used.has(a.label_id))continue;
  const choices=a.near.slice(0,3).map(id=>pool[id]).filter(b=>!used.has(b.label_id));
  if(!choices.length)continue;
  if(!groups.has(a.label_id))groups.set(a.label_id,[]);
  groups.get(a.label_id).push({a,choices});
 }
 if(!groups.size)return null;
 const {a,choices}=sample(sample([...groups.values()]));
 return [a,sample(choices)];
}
const shape=on=>'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+(on?'M3 3H17V17H3Z':'M5 2L18 10L5 18Z')+'"/></svg>';
function stop(){comparison.watch(null,-1);if(track){track.onended=track.ontimeupdate=track.onerror=null;track.pause();playback.release(track);track=null}active=-1;update()}
function update(){
 [...box.children].forEach((b,i)=>{
  const on=i===active,done=heard&(1<<i);
  b.classList.toggle('active',on);
  b.querySelector('.disc').innerHTML=shape(on);
  const action=on?tr('停止'):done?tr('もう一度'):tr('再生');
  b.querySelector('small').textContent=action;
  b.setAttribute('aria-label',b.querySelector('strong').textContent+' '+(done&&!on?tr('もう一度再生'):action));
  if(!on)b.querySelector('.meter span').style.width=done?'100%':'0%'
 })
}

function play(i){
 const prev=active;stop();if(prev===i)return;
 by('error').textContent='';const a=track=new Audio(clips[i].src);active=i;comparison.watch(a,i);
 a.ontimeupdate=()=>{if(a===track)box.children[i].querySelector('.meter span').style.width=(100*a.currentTime/clips[i].seconds)+'%'};
 a.onended=()=>{if(track===a){heard|=1<<i;stop();}};
 a.onerror=()=>{if(track===a){stop();by('error').textContent=tr('音を再生できませんでした。通信状態を確認して、もう一度お試しください。')}};
 playback.play(a,playbackVolume(clips[i])).catch(()=>{if(a===track)a.onerror?.()});update()
}

language.bind();
function showNames(){
 by('reveal').textContent=openNames?tr('Bの名前を隠す'):tr('Bの正体を見る');
 by('credits').replaceChildren();
 clips.forEach((s,i)=>{
  box.children[i].querySelector('.picture').innerHTML=soundArt(i&&!openNames?'hidden':s.label_id);
  box.children[i].querySelector('strong').textContent=(i===0||openNames)?'AB'[i]+'　'+soundName(s):tr('B　何の音？');
  if(openNames)by('credits').append(credit(s,'AB'[i]+'　'));
 })
}
function render(){
 stop();openNames=false;heard=0;
 by('error').textContent='';
 by('prev').disabled=!previousPairs.length;

 const name=soundName(clips[0]);
 by('notice').textContent=language.en?'Sound A is '+name+'.':'Aは「'+name+'」です。';
 box.replaceChildren();
 clips.forEach((s,i)=>{
  const b=document.createElement('button');b.className='clip';b.innerHTML='<i class="picture" aria-hidden="true"></i><span class="disc"></span><strong aria-live="polite"></strong><small></small><div class="meter"><span></span></div>';
  b.onclick=()=>play(i);box.append(b)
 });
 const ids=clips.map(s=>s.clip_id);
 comparison.pair(...ids);showNames();update();rememberPairs()
}
let changes=0;
by('shuffleB').onclick=()=>{
 const a=clips[0];
 rememberPrevious();
 const next=chooseSimilar(a);
 if(!next){previousPairs.pop();by('error').textContent=tr('似た音を選べませんでした。もう一度お試しください。');return}
 if(active===1)stop();

 clips[1]=next;
 heard&=1;openNames=false;by('error').textContent='';
 comparison.pair(a.clip_id,next.clip_id);
 if(active===0)comparison.watch(track,0);
 showNames();update();rememberPairs();
 changes++;
 by('notice').textContent=language.en?'Kept '+soundName(a)+' and changed B. Shuffle '+changes:'Aの「'+a.ja+'」を固定し、Bを変更しました。'+changes+'回目';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  box.children[1].animate([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:210,easing:'ease-out'})
 }
};
by('shuffle').onclick=()=>{
 const next=shufflePair();
 if(!next){by('error').textContent=tr('音の組み合わせを変更できませんでした。もう一度シャッフルしてください。');return}
 rememberPrevious();recentB=[next[1].clip_id];clips=next;render();window.scrollTo(0,0)
};

by('reveal').onclick=()=>{openNames=!openNames;showNames();update()};
by('prev').onclick=()=>{
 const last=previousPairs.pop();
 if(last){
  recentB=last.recent;
  clips=last.clips;render()
 }
 window.scrollTo(0,0)
};
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});

// Only retain catalog IDs within this tab. Never restore audio or a revealed answer.
function rememberPairs(){
 try{
  sessionStorage.setItem('nt-pair-v4',JSON.stringify({pack,ids:clips.map(s=>s.clip_id),recent:recentB}))
 }catch{}
}
function resumePair(){
 try{
  sessionStorage.removeItem('nt-set-v3');
  const v=JSON.parse(sessionStorage.getItem('nt-pair-v4'));
  if(v?.pack!==pack||!Array.isArray(v.ids)||v.ids.length!==2)return;
  const [a,b]=v.ids.map(id=>typeof id==='string'&&Object.hasOwn(pool,id)?pool[id]:null);
  if(!a||!b||!a.near.includes(b.clip_id))return;
  const used=v.recent;
  if(!Array.isArray(used)||used.at(-1)!==b.clip_id||new Set(used).size!==used.length||!used.every(id=>a.near.includes(id)))return;
  clips=[a,b];recentB=used
 }catch{}
}
document.addEventListener('languagechange',()=>{
 by('notice').textContent='';
 refreshMessage(by('error'));
 showNames();update();
});
resumePair();
render();
