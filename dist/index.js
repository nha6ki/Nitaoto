const {initial,pool,edges}=pairData;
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
const candidates=Object.values(pool);
function chooseSimilar(a,current,history,occupied){
 // Use the highest-scoring recording of each type so numerous takes do not bias the draw.
 const best=new Map();
 for(const b of candidates){
  if(a.group===b.group||a.label===b.label||occupied.has(b.label)||a.author.trim().toLowerCase()===b.author.trim().toLowerCase())continue;
  const score=comparison.similarity(a.profile,b.profile);
  if(!best.has(b.label)||score>best.get(b.label).score)best.set(b.label,{b,score})
 }
 const top=[...best.values()].sort((l,r)=>r.score-l.score).slice(0,16);
 const choices=top.filter(({b})=>b.label!==current.label&&!history.includes(b.label));
 if(!choices.length)return null;
 // Weighted sampling favours closer sounds and keeps tied scores equally likely.
 const weights=choices.map(({score})=>Math.exp((score-choices[0].score)/4));
 let draw=Math.random()*weights.reduce((a,b)=>a+b,0);
 for(let i=0;i<choices.length;i++){
  draw-=weights[i];
  if(draw<0)return choices[i].b
 }
 return choices[choices.length-1].b
}

function shufflePairs(previous) {
 const used=new Set(previous.map(s=>s.label)),chosen=[],order=edges.slice();
 for(let end=order.length;end>0 && chosen.length<initial.length;){
  const at=Math.floor(Math.random()*end);
  const [a,b]=order[at].map(id=>pool[id]);
  order[at]=order[--end];
  if(used.has(a.label)||used.has(b.label))continue;
  chosen.push(a,b);used.add(a.label);used.add(b.label)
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
  b.setAttribute('aria-label',b.querySelector('strong').textContent+' '+(on?'停止':'再生'));
  if(!on)b.querySelector('.meter span').style.width=done?'100%':'0%'
 })
}

function play(i){
 const prev=active;stop();if(prev===i)return;
 by('error').textContent='';const a=track=new Audio(clips[index*2+i].audio);a.volume=.66;active=i;comparison.watch(a,i);
 a.ontimeupdate=()=>{if(a===track)box.children[i].querySelector('.meter span').style.width=(100*a.currentTime/(a.duration||clips[index*2+i].seconds))+'%'};
 a.onended=()=>{if(track===a){heard|=1<<i;stop();}};
 a.onerror=()=>{if(track===a){stop();by('error').textContent='音を再生できませんでした。通信状態を確認して、もう一度お試しください。'}};
 a.play().catch(()=>{if(a===track)a.onerror?.()});update()
}

function showNames(){

 by('reveal').textContent=openNames?'Bの正体を隠す':'Bの正体を見る';
 by('credits').replaceChildren();
 clips.slice(2*index,2*index+2).forEach((s,i)=>{
  box.children[i].querySelector('.picture').innerHTML=soundArt(i&&!openNames?'hidden':s.label);
  box.children[i].querySelector('strong').textContent=(i===0||openNames)?'AB'[i]+'　'+s.name:'B　何の音？';
  if(openNames){
   const link=document.createElement('a');link.href=s.url;link.target='_blank';link.rel='noopener';
   link.textContent='AB'[i]+'の録音　'+(s.title?s.title+' · ':'')+s.author+(s.url.includes('soundsofchanges.eu/')?'（Sounds of Changes）':s.id?.startsWith('wm')?'（Wikimedia Commons）':'（Freesound）');
   const license=document.createElement('a');license.textContent=s.license;
   license.href=s.licenseUrl||(s.license==='CC0'?'https://creativecommons.org/publicdomain/zero/1.0/':'https://creativecommons.org/licenses/by/3.0/');
   license.target='_blank';license.rel='noopener';
   by('credits').append(link,' · ',license,document.createElement('br'));
  }
 })
}
function render(n){
 stop();index=n;openNames=false;heard=0;
 by('error').textContent='';
 by('prev').disabled=index===0&&!previousPairs.length;

 by('notice').textContent='Aは「'+clips[2*index].name+'」です。';
 box.replaceChildren();
 clips.slice(2*index,2*index+2).forEach((s,i)=>{
  const b=document.createElement('button');b.className='clip';b.innerHTML='<i class="picture" aria-hidden="true"></i><span class="disc"></span><strong aria-live="polite"></strong><div class="meter"><span></span></div>';
  b.onclick=()=>play(i);box.append(b)
 });
 const ids=clips.slice(2*index,2*index+2).map(s=>s.id);
 comparison.pair(...ids);showNames();update();rememberPairs()
}
let changes=0;
by('shuffleB').onclick=()=>{
 const at=index*2,a=clips[at],current=clips[at+1];
 const history=recentB.get(a.id)||[];
 const occupied=new Set(clips.filter((_,i)=>i!==at+1).map(s=>s.label));
 const next=chooseSimilar(a,current,history,occupied);
 if(!next){by('error').textContent='似た音を選べませんでした。もう一度お試しください。';return}
 rememberPrevious();
 if(active===1)stop();
 recentB.set(a.id,[current.label,...history].slice(0,10));
 clips[at+1]=next;
 heard&=1;openNames=false;by('error').textContent='';
 comparison.pair(a.id,next.id);
 if(active===0)comparison.watch(track,0);
 showNames();update();rememberPairs();
 by('notice').textContent='Aの「'+a.name+'」を固定し、Bを変更しました。'+(++changes)+'回目';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  box.children[1].animate([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:210,easing:'ease-out'})
 }
};
by('shuffle').onclick=()=>{
 const next=shufflePairs(clips);
 if(next.length!==initial.length){by('error').textContent='音の組み合わせを変更できませんでした。もう一度シャッフルしてください。';return}
 rememberPrevious();recentB.clear();clips=next;render(0);window.scrollTo(0,0)
};

by('reveal').onclick=()=>{openNames=!openNames;showNames();update()};
by('prev').onclick=()=>{
 const last=previousPairs.pop();
 if(last){
  const current=clips[2*index],b=clips[2*index+1];
  if(current.id===last.clips[last.index*2].id){
   recentB.set(current.id,[b.label,...(recentB.get(current.id)||[])].slice(0,10))
  }else recentB.clear();
  clips=last.clips;render(last.index)
 }else if(index)render(index-1);
 window.scrollTo(0,0)
};
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});

// Only retain catalog IDs within this tab. Never restore audio or a revealed answer.
function rememberPairs(){
 try{
  sessionStorage.setItem('nt-set-v1',JSON.stringify({index,ids:clips.every((s,i)=>s===initial[i])?null:clips.map((s,i)=>s===initial[i]?null:s.id),recent:[...recentB]}))
 }catch{}
}
function resumePairs(){
 try{
  const v=JSON.parse(sessionStorage.getItem('nt-set-v1'));
  if(!v||!Number.isInteger(v.index)||v.index<0||v.index>=count)return 0;
  if(v.ids!==null){
   if(!Array.isArray(v.ids)||v.ids.length!==initial.length||!v.ids.every(id=>id===null||(typeof id==='string'&&Object.hasOwn(pool,id))))return 0;
   clips=v.ids.map((id,i)=>id===null?initial[i]:pool[id])
  }
  if(Array.isArray(v.recent))for(const entry of v.recent){
   if(Array.isArray(entry)&&clips.some(s=>s.id===entry[0])&&Array.isArray(entry[1]))recentB.set(entry[0],entry[1].slice(0,10))
  }
  return v.index
 }catch{return 0}
}
render(resumePairs());
