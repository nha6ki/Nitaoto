const {pool}=soundSearch;
const initial=initialIds.map(id=>pool[id]);
const by=id=>document.getElementById(id),box=by('sounds');
let clips=initial.slice();
const recentB=new Map();
// Keep a short undo trail on this page. Audio and revealed answers are never restored.
const previousPairs=[];
function rememberPrevious(){
 previousPairs.push({clips:clips.slice(),index});
 if(previousPairs.length>30)previousPairs.shift();
 by('prev').disabled=false
}
const edgesForShuffle=rows.flatMap(r=>r.near.map(id=>[r.clip_id,id]));
function chooseSimilar(a,current,previous){
 const others=soundSearch.alternatives(a).filter(r=>r.label_id!==current.label_id);
 const fresh=others.filter(r=>r.label_id!==previous);
 const choices=fresh.length?fresh:others;
 return choices[Math.floor(Math.random()*choices.length)];
}

function shufflePairs(previous) {
 const used=new Set(previous.map(s=>s.label_id)),chosen=[],order=edgesForShuffle.slice();
 for(let end=order.length;end>0 && chosen.length<initial.length;){
  const at=Math.floor(Math.random()*end);
  const [a,b]=order[at].map(id=>pool[id]);
  order[at]=order[--end];
  if(used.has(a.label_id)||used.has(b.label_id))continue;
  chosen.push(a,b);used.add(a.label_id);used.add(b.label_id)
 }
 return chosen
}
let index=0,openNames=false,heard=0,active=-1,track;
const count=clips.length/2;
const shape=on=>'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+(on?'M3 3H17V17H3Z':'M5 2L18 10L5 18Z')+'"/></svg>';
function stop(){comparison.watch(null,-1);if(track){track.onended=track.ontimeupdate=track.onerror=null;track.pause();track=null}active=-1;update()}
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
 by('error').textContent='';const a=track=new Audio(clips[index*2+i].src);a.volume=playbackVolume(clips[index*2+i]);active=i;comparison.watch(a,i);
 a.ontimeupdate=()=>{if(a===track)box.children[i].querySelector('.meter span').style.width=(100*a.currentTime/clips[index*2+i].seconds)+'%'};
 a.onended=()=>{if(track===a){heard|=1<<i;stop();}};
 a.onerror=()=>{if(track===a){stop();by('error').textContent=tr('音を再生できませんでした。通信状態を確認して、もう一度お試しください。')}};
 a.play().catch(()=>{if(a===track)a.onerror?.()});update()
}

const question=by('prompt').textContent;
language.bind();
function showNames(){
 by('prompt').textContent=openNames?tr('音の名前を見ながら、もう一度聴き比べられます。'):tr(question);
 by('reveal').textContent=openNames?tr('Bの名前を隠す'):tr('Bの正体を見る');
 by('credits').replaceChildren();
 clips.slice(2*index,2*index+2).forEach((s,i)=>{
  box.children[i].querySelector('.picture').innerHTML=soundArt(i&&!openNames?'hidden':s.label_id);
  box.children[i].querySelector('strong').textContent=(i===0||openNames)?'AB'[i]+'　'+soundName(s):tr('B　何の音？');
  if(openNames)by('credits').append(credit(s,'AB'[i]+'　'));
 })
}
by('chooseA').onchange=()=>{rememberPrevious();render(Number(by('chooseA').value))};
function render(n){
 stop();index=n;openNames=false;heard=0;
 by('error').textContent='';
 by('prev').disabled=!previousPairs.length;
 const select=by('chooseA');
 select.replaceChildren(...clips.filter((_,i)=>i%2===0).map((r,i)=>new Option(soundName(r),i,false,i===index)));

 const name=soundName(clips[2*index]);
 by('notice').textContent=language.en?'Sound A is '+name+'.':'Aは「'+name+'」です。';
 box.replaceChildren();
 clips.slice(2*index,2*index+2).forEach((s,i)=>{
  const b=document.createElement('button');b.className='clip';b.innerHTML='<i class="picture" aria-hidden="true"></i><span class="disc"></span><strong aria-live="polite"></strong><small></small><div class="meter"><span></span></div>';
  b.onclick=()=>play(i);box.append(b)
 });
 const ids=clips.slice(2*index,2*index+2).map(s=>s.clip_id);
 comparison.pair(...ids);showNames();update();rememberPairs()
}
let changes=0;
by('shuffleB').onclick=()=>{
 const at=index*2,a=clips[at],current=clips[at+1];
 const next=chooseSimilar(a,current,recentB.get(a.clip_id));
 if(!next){by('error').textContent=tr('似た音を選べませんでした。もう一度お試しください。');return}
 rememberPrevious();
 if(active===1)stop();
 recentB.set(a.clip_id,current.label_id);
 clips[at+1]=next;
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
 const next=shufflePairs(clips);
 if(next.length!==initial.length){by('error').textContent=tr('音の組み合わせを変更できませんでした。もう一度シャッフルしてください。');return}
 rememberPrevious();recentB.clear();clips=next;render(0);window.scrollTo(0,0)
};

by('reveal').onclick=()=>{openNames=!openNames;showNames();update()};
by('prev').onclick=()=>{
 const last=previousPairs.pop();
 if(last){
  const current=clips[2*index],b=clips[2*index+1];
  if(current.clip_id===last.clips[last.index*2].clip_id){
   recentB.set(current.clip_id,b.label_id)
  }else recentB.clear();
  clips=last.clips;render(last.index)
 }
 window.scrollTo(0,0)
};
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});

// Only retain catalog IDs within this tab. Never restore audio or a revealed answer.
function rememberPairs(){
 try{
  sessionStorage.setItem('nt-set-v2',JSON.stringify({index,ids:clips.every((s,i)=>s===initial[i])?null:clips.map((s,i)=>s===initial[i]?null:s.clip_id),recent:[...recentB]}))
 }catch{}
}
function resumePairs(){
 try{
  const v=JSON.parse(sessionStorage.getItem('nt-set-v2'));
  if(!v||!Number.isInteger(v.index)||v.index<0||v.index>=count)return 0;
  if(v.ids!==null){
   if(!Array.isArray(v.ids)||v.ids.length!==initial.length||!v.ids.every(id=>id===null||(typeof id==='string'&&Object.hasOwn(pool,id))))return 0;
   const restored=v.ids.map((id,i)=>id===null?initial[i]:pool[id]);
   for(let i=0;i<restored.length;i+=2){
    const a=restored[i], b=restored[i+1];
    if(a===initial[i]&&b===initial[i+1])continue;
    if(!a.near.includes(b.clip_id)&&!soundSearch.alternatives(a).includes(b))return 0
   }
   clips=restored
  }
  if(Array.isArray(v.recent))for(const entry of v.recent){
   if(Array.isArray(entry)&&clips.some(s=>s.clip_id===entry[0])&&typeof entry[1]==='string')recentB.set(entry[0],entry[1])
  }
  return v.index
 }catch{return 0}
}
document.addEventListener('languagechange',()=>{
 Array.from(by('chooseA').options).forEach((option,i)=>option.textContent=soundName(clips[2*i]));
 by('notice').textContent='';
 refreshMessage(by('error'));
 showNames();update();
});
render(resumePairs());
