language.bind();
const $=id=>document.getElementById(id), player=$("player");
// Accept kana variants, full-width characters and Android's search aliases.
function fold(text){
 return text.normalize('NFKC').toLowerCase().normalize('NFD')
  .replace(/(?<=[a-z])\p{M}+/gu,'').normalize('NFC')
  .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
}
const searchTerms=new Map(rows.map(r=>[r.clip_id,fold([
 r.ja,r.en,r.keywords,r.parent,r.family,r.label_id,r.creator,r.title,r.source,
 ...r.notes.filter(([k])=>['account','recordist'].includes(k)).map(([,v])=>v)
].join(' '))]));
const lookupClip=new Map(rows.map(r=>[r.clip_id,r]));
let section=['saved','recent'].includes(location.hash.slice(1))?location.hash.slice(1):'all';
function favState(b,r){
 const yes=shelf.data.saved.includes(r.clip_id);
 const label=language.en
  ?(b.id==='keepB'?(yes?'Remove B from favorites':'Save B to favorites'):(yes?'Remove from favorites':'Add to favorites'))
  :(b.id==='keepB'?'Bを':'')+(yes?'お気に入りから外す':'お気に入りに追加');
 b.innerHTML=icon('star',yes)+(b.id==='keepB'?label:'<span>'+(yes?tr('保存済み'):(language.en?'Favorite':'お気に入り'))+'</span>');b.setAttribute('aria-label',label);b.title=label;
 b.setAttribute('aria-pressed',yes)
}
function paintShelf(){
 for(const name of ["saved","recent"])$(name+"Count").textContent=shelf.data[name].length;
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===section));
 $('historyTools').hidden=section!=='recent';$('logging').checked=shelf.data.logging;
 $('forget').disabled=!shelf.data.recent.length;
 $('recover').textContent=hasFilters()?tr('検索条件をクリア'):tr('すべての音を見る');
 $('emptyMsg').textContent=section==='saved'&&!shelf.data.saved.length?tr('お気に入りはまだありません。音を選んで「お気に入り」を押すと、ここに追加できます。'):section==='recent'&&!shelf.data.recent.length?(shelf.data.logging?tr('探索履歴はまだありません。「すべて」から音を選び、最後まで聴いてみましょう。'):tr('履歴はオフです。記録するには「履歴を残す」をオンにしてください。')):tr('該当する録音がありません。キーワードや絞り込み条件を変えてみてください。');
 if(cur)favState($('favorite'),cur)
}
function showSection(name){
 $('catalogLoading').hidden=true;
 section=name;$('query').value='';$('family').value='';$('new').checked=false;
 $('items').scrollTop=0;cur=null;filter()
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{
 const name=b.dataset.view;
 try{history.replaceState(null,'',name==='all'?location.pathname:'#'+name)}catch{}
 showSection(name)
};
$('favorite').onclick=()=>{if(!cur)return;shelf.toggle(cur.clip_id);if(section==='saved'){filter();(cur?$('favorite'):$('recover')).focus({preventScroll:true})}else update()};
$('logging').onchange=()=>shelf.record($('logging').checked);
$('forget').onclick=()=>{if(confirm(tr('探索履歴をすべて消去しますか？ お気に入りは残ります。'))){shelf.clear();filter()}};
document.addEventListener('shelf-sync',()=>{if(section==='all')update();else filter();if(modal.open)paint()});

const play=$('play'),seek=$('seek'),wave=$('wave');
function drawWave(r){
 const bars=Array.from(atob(r.wave),v=>v.charCodeAt(0));
 const svg='<svg viewBox="0 0 '+(bars.length*4)+' 64" preserveAspectRatio="none" aria-hidden="true">'+bars.map((h,i)=>'<rect x="'+(4*i+1)+'" y="'+(32-h/2)+'" width="2.6" rx="1.3" height="'+h+'" fill="currentColor"/>').join('')+'</svg>';
 wave.innerHTML=svg+svg
}
function progressAudio(){
 const duration=player.duration||Number(cur?.seconds)||0;
 const f=duration?player.currentTime/duration:0;
 seek.value=Math.round(f*1000);wave.style.setProperty('--pos',(100*f)+'%');
 const sec=x=>Math.max(0,x).toFixed(1)+tr('秒');
 $('time').textContent=sec(duration-player.currentTime);
 seek.setAttribute('aria-valuetext',sec(player.currentTime)+' / '+sec(duration));
 play.textContent=player.paused?tr('再生'):tr('一時停止');
 play.setAttribute('aria-label',player.paused?tr('再生'):tr('一時停止'))
}
for(const evt of ['timeupdate','loadedmetadata','play','pause','ended'])player.addEventListener(evt,progressAudio);
play.onclick=()=>{
 $('failed').textContent='';
 if(!player.paused){player.pause();return}
 const id=cur?.clip_id;
 playback.play(player,volumeFor(cur)).catch(e=>{if(id===cur?.clip_id&&e.name!=='AbortError')$('failed').textContent=tr('音を再生できませんでした。通信状態を確認して、もう一度お試しください。')})
};
seek.oninput=()=>{if(cur&&player.readyState){player.currentTime=(player.duration||Number(cur.seconds))*Number(seek.value)/1000;progressAudio()}};
function volumeFor(record){return playbackVolume(record,Number($('volume').value)/100)}
function setLevel(){if(cur)playback.level(player,volumeFor(cur))}
$('volume').oninput=setLevel;
$('filters').onclick=()=>{
 $('filterBox').hidden=!$('filterBox').hidden;$('filters').setAttribute('aria-expanded',!$('filterBox').hidden)
};
function hasFilters(){
 return !!($('query').value.trim()||$('family').value||$('new').checked)
}
function clearFilters(){
 $('query').value=$('family').value='';$('new').checked=false;
 if(location.hash==='#added'||location.hash.startsWith('#clip-')){history.replaceState(null,'',location.pathname)}
}
$('reset').onclick=()=>{clearFilters();filter()};
$('recover').onclick=()=>{
 if(hasFilters()){
  clearFilters();filter();$('query').focus();
 }else document.querySelector('[data-view=all]').click();
};
function focusList(){
 const current=$('items').querySelector('[aria-pressed=true]');
 if(!current)return;
 current.focus({preventScroll:true});
 document.querySelector('.listtop').scrollIntoView({block:'start'});
}
$('toList').onclick=focusList;
$('sources').onclick=()=>{
 const guide=$('guide');
 guide.open=true;
 $('sourceHeading').focus({preventScroll:true});
 $('sourceHeading').scrollIntoView({block:'start'});
};
$('query').addEventListener('keydown',e=>{
 if(e.isComposing||!cur)return;
 if(e.key==='ArrowDown'||(e.key==='Enter'&&matchMedia('(max-width:760px)').matches)){
  e.preventDefault();focusList()
 }
});
const catalogOrder=rows;
const byType=new Map();
for(const r of catalogOrder){
 if(!byType.has(r.label_id))byType.set(r.label_id,[]);
 byType.get(r.label_id).push(r.clip_id)
}
function takeLabel(r){
 const group=byType.get(r.label_id);
 return group.length>1?(language.en?'Clip ':'録音')+(group.indexOf(r.clip_id)+1):'';
}
function takeName(r){
 const label=takeLabel(r);
 return label?label+' · ':'';
}
// All sounds are grouped by type. Favourites and history retain recording-level order.
let groups=new Map(),results=[];
function setGroups(items){
 results=items;
 groups=new Map();
 for(const r of items){
  if(!groups.has(r.label_id))groups.set(r.label_id,[]);
  groups.get(r.label_id).push(r)
 }
}
const pageSize=50;
let page=0;
function turnPage(change){
 const first=shown[(page+change)*pageSize];
 if(first){select(first);focusList()}
}
$('pageBack').onclick=()=>turnPage(-1);
$('pageForward').onclick=()=>turnPage(1);
function listRows(){
 const previous=page;
 page=Math.floor(Math.max(0,shown.indexOf(cur))/pageSize);
 const pageCount=Math.ceil(shown.length/pageSize);
 $('pagebar').hidden=pageCount<2;
 $('pageNum').textContent=(language.en?'Page ':'')+(page+1)+' / '+pageCount+(language.en?'':' ページ');
 $('pageBack').disabled=page===0;
 $('pageForward').disabled=page+1>=pageCount;
 const list=$('items'),focus=list.contains(document.activeElement),scroll=list.scrollTop;
 const old=new Map(Array.from(list.children,b=>[b.dataset.clip,b]));
 const fragment=document.createDocumentFragment();
 for(const r of shown.slice(page*pageSize,(page+1)*pageSize)){
  let b=old.get(r.clip_id);
  if(!b){
   b=document.createElement('button');b.dataset.clip=r.clip_id;
   b.innerHTML='<span class="listIcon" aria-hidden="true">'+soundArt(r.label_id)+'</span><span class="listName"><b></b><small></small></span><span class="flag"></span><span class="duration"></span>';
   b.onclick=()=>{
    if(cur!==r)select(r);
    const detail=document.querySelector('article');
    if(matchMedia('(max-width:760px)').matches){
     detail.scrollIntoView({block:'start'});play.focus({preventScroll:true})
    }
   }
  }
  const alternatives=groups.get(r.label_id);
  const grouped=section==='all';
  const family=language.en?r.familyEn:r.family;
  const count=grouped?clipCount(alternatives.length):'';
  b.querySelector('b').textContent=soundName(r);
  b.querySelector('small').textContent=grouped?family:takeName(r)+family+' · '+r.creator;
  b.querySelector('.duration').textContent=grouped?count:Number(r.seconds).toFixed(1)+tr('秒');
  b.querySelector('.duration').classList.toggle('recordCount',grouped);
  b.title=grouped?soundName(r)+(language.en?' ('+count+')':'（'+count+'）'):r.title+' · '+r.creator+' · '+r.clip_id;
  b.setAttribute('aria-pressed',cur===r);
  b.tabIndex=cur===r?0:-1;
  b.querySelector('.flag').innerHTML=((grouped?alternatives:[r]).some(a=>shelf.data.saved.includes(a.clip_id))?icon('star',true):'');
  fragment.append(b)
 }
 list.replaceChildren(fragment);list.scrollTop=page===previous?scroll:0;
 if(focus)list.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 $('listHint').textContent=cur?(shown.indexOf(cur)+1)+' / '+shown.length:'';
 const activeCount=[$('family').value,$('new').checked].filter(Boolean).length;
 $('filters').classList.toggle('filtered',activeCount>0);
 $('filters').querySelector('span').textContent=tr('絞り込み')+(activeCount?(language.en?' ('+activeCount+')':'（'+activeCount+'）'):'');
 $('filters').setAttribute('aria-label',language.en?(activeCount?'Filters, '+activeCount+' active':'Filters'):activeCount?'絞り込み・'+activeCount+'件の条件を適用中':'絞り込み');
}

let shown=[],cur=null;
$('take').onchange=()=>{const r=lookupClip.get($('take').value);if(r&&results.includes(r))select(r)};
function refreshTakes(){
  const items=cur&&section==='all'?groups.get(cur.label_id):null;
  $('choice').hidden=!items||items.length<2;
  if($('choice').hidden){$('take').replaceChildren();return}
  const opts=items.map(r=>new Option(takeName(r)+r.creator+(language.en?' (':'（')+Number(r.seconds).toFixed(1)+(language.en?' s)':'秒）'),r.clip_id,false,r===cur));
  $('take').replaceChildren(...opts)
}
$('items').addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||!cur)return;
 const i=shown.indexOf(cur);
 const at={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:shown.length-1}[e.key];
 if(!Number.isInteger(at))return;
 e.preventDefault();
 if(shown[at])select(shown[at])
});
const categories=new Map();
for(const r of rows){
 if(!categories.has(r.parent))categories.set(r.parent,new Map());
 categories.get(r.parent).set(r.family,r);
}
function clipCount(n){
 return n.toLocaleString('en-US')+(language.en?(n===1?' clip':' clips'):'件');
}
function totals(types,clips){
 return types.toLocaleString('en-US')+(language.en?(types===1?' type · ':' types · '):'種類・')+clipCount(clips);
}
function renderCategories(){
 const menu=$('family'),chosen=menu.value;
 menu.replaceChildren(new Option(tr('すべての分類'),''));
 for(const [parent,families] of categories){
  const group=document.createElement('optgroup');
  group.label=language.en?families.values().next().value.parentEn:parent;
  group.append(new Option(language.en?'All · '+group.label:parent+'すべて','parent:'+parent));
  for(const [family,r] of families)group.append(new Option(language.en?r.familyEn:family,family));
  menu.append(group);
 }
 menu.value=chosen;
 $('summary').textContent=totals(byType.size,rows.length)+(language.en?'':'の録音');
}
renderCategories();
function update(){paintShelf();
 shown=section==='all'?Array.from(groups.values(),g=>g.includes(cur)?cur:g[0]):results;
 $('count').textContent=section==='all'?totals(shown.length,results.length):clipCount(shown.length)+(language.en?'':'の録音');
 $('mobileResults').hidden=!shown.length||(!hasFilters()&&shown.length===1);
 $('toList').hidden=shown.length===1;
 $('matches').textContent=(shown.indexOf(cur)+1).toLocaleString('ja-JP')+' / '+shown.length.toLocaleString('ja-JP');
 listRows();
 if(!cur)return;
 $('prev').disabled=shown.indexOf(cur)<1;$('next').disabled=shown.indexOf(cur)>=shown.length-1;
}
function select(r){const changed=cur!==r;if(changed){player.pause();$('failed').textContent=''}cur=r;$('empty').hidden=!!r;$('detail').hidden=!r;if(r){if(changed||!player.hasAttribute('src')){
 if(changed && player.hasAttribute('src') && location.hash.startsWith('#clip-')&&location.hash!=='#clip-'+r.clip_id){
  history.replaceState(null,'',location.pathname+'#clip-'+r.clip_id)
 }
 player.src=r.src;setLevel();drawWave(r);progressAudio()}
 $('recordArt').innerHTML=soundArt(r.label_id);
 $('name').textContent=soundName(r);
 $('tag').textContent=language.en?r.parentEn+' · '+r.familyEn:r.parent+' · '+r.family;
 $('eng').hidden=language.en&&section==='all';
 $('eng').textContent=language.en?takeLabel(r):(section==='all'&&groups.get(r.label_id)?.length>1?'':takeName(r))+r.en;
 $('source').replaceChildren(credit(r));
 $('metrics').textContent=language.en?'Type ID '+r.label_id+' · Clip ID '+r.clip_id+' · Duration '+r.seconds+' s':'分類ID '+r.label_id+'　録音ID '+r.clip_id+'　長さ '+r.seconds+tr('秒');
 }else{player.removeAttribute('src');player.load()}refreshTakes();update();
 const x=$('items').querySelector('[aria-pressed=true]');if(x){const list=$('items'),d=x.getBoundingClientRect().top-list.getBoundingClientRect().top;if(d<0)list.scrollTop+=d;else if(d+x.offsetHeight>list.clientHeight)list.scrollTop+=d+x.offsetHeight-list.clientHeight}
}

function filter(){
 const q=fold($('query').value).trim().split(/\s+/);
 const chosen=$('family').value;
 const scope=section==='all'?catalogOrder:shelf.data[section].map(id=>lookupClip.get(id)).filter(Boolean);
 const matches=scope.filter(r=>
  (!$('new').checked||r.added)&&(!chosen||r.family===chosen||'parent:'+r.parent===chosen)&&
  q.every(w=>/^(fs|wm|np|soc)\d+$/.test(w)?w===r.clip_id:searchTerms.get(r.clip_id).includes(w)));
 setGroups(matches);select(matches.includes(cur)?cur:matches[0]);
}
player.onended=()=>{if(cur&&player.currentSrc===new URL(cur.src,document.baseURI).href){shelf.heard(cur.clip_id);if(section==='recent')filter();else update()}};player.onerror=()=>{if(cur)$('failed').textContent=tr('音を読み込めませんでした。通信状態を確認して、もう一度お試しください。')};
$('prev').onclick=()=>select(shown[shown.indexOf(cur)-1]);$('next').onclick=()=>select(shown[shown.indexOf(cur)+1]);function changedFilters(){
 $('catalogLoading').hidden=true;
 cur=null;$('items').scrollTop=0;
 if(location.hash==='#added'||location.hash.startsWith('#clip-')){
  history.replaceState(null,'',location.pathname)
 }
 filter()
}
$('query').oninput=changedFilters;$('family').onchange=changedFilters;$('new').onchange=changedFilters;
document.addEventListener('visibilitychange',()=>{if(document.hidden)player.pause()});

const modal=$('listen');
let origin,dest,idx,seen=[false,false],openB=false,tune=null,side=-1;
function halt(){comparison.watch(null,-1);if(tune){tune.onended=tune.onerror=tune.ontimeupdate=null;tune.pause();playback.release(tune)}tune=null;side=-1;$('playbar').value=0}
function paint(keepMessage=false){

 $('keepB').hidden=!openB;if(openB)favState($('keepB'),dest);
 for(let i=0;i<2;i++){const b=$(i?'pb':'pa');b.innerHTML='<i class="picture" aria-hidden="true">'+soundArt(i?(openB?dest.label_id:'hidden'):origin.label_id)+'</i><span>'+icon(side===i?'stop':'play')+'</span>';const title=document.createElement('strong');title.textContent=(i?'B　':'A　')+(i?(openB?soundName(dest):tr('何の音？')):soundName(origin));b.append(title);let x=document.createElement('small');x.textContent=side===i?tr('停止'):seen[i]?tr('もう一度'):tr('再生');b.append(x)}
 $('reveal').hidden=openB;$('jump').hidden=$('creditB').hidden=!openB;
 $('pairSources').hidden=!openB;
 if(!openB)$('pairSources').open=false;
 if(!keepMessage)$('detailmsg').textContent='';
 $('creditB').replaceChildren()
 if(openB)$('creditB').append(credit(origin,'A　'),credit(dest,'B　'));
}
function matchesOf(r){return r.near.slice(0,3)}
function pick(n){halt();idx=n;dest=lookupClip.get(matchesOf(origin)[n]);comparison.pair(origin.clip_id,dest.clip_id);openB=false;seen[1]=false;$('opts').replaceChildren();matchesOf(origin).forEach((_,i)=>{let b=document.createElement('button');b.textContent=tr('候補')+' '+(i+1);b.setAttribute('aria-label',tr('候補')+' '+(i+1));b.setAttribute('aria-pressed',String(i===idx));b.onclick=()=>{if(i!==idx){pick(i);$('opts').children[i].focus({preventScroll:true})}};$('opts').append(b)});paint()}
function explore(r){player.pause();seen=[false,false];origin=r;pick(0);if(!modal.open)modal.showModal();else $('opts').firstElementChild.focus({preventScroll:true});modal.scrollTop=0}

$('keepB').onclick=()=>{if(openB){shelf.toggle(dest.clip_id);paint()}};
function playSide(i){const before=side;halt();if(i===before){paint();return}side=i;const a=new Audio((i?dest:origin).src);tune=a;comparison.watch(a,i);paint();a.ontimeupdate=()=>{$('playbar').value=a.currentTime/(a.duration||Number((i?dest:origin).seconds))||0};a.onended=()=>{if(tune===a){seen[i]=true;if(i===0||openB)shelf.heard((i?dest:origin).clip_id);halt();paint();}};playback.play(a,volumeFor(i?dest:origin)).catch(()=>{if(tune===a){halt();paint();$('detailmsg').textContent=tr('音を再生できませんでした。通信状態を確認して、もう一度お試しください。')}})}
$('explore').onclick=()=>explore(cur);$('pa').onclick=()=>playSide(0);$('pb').onclick=()=>playSide(1);
$('reveal').onclick=()=>{if(openB)return;halt();openB=true;if(seen[1])shelf.heard(dest.clip_id);paint();$('jump').focus({preventScroll:true})};
$('jump').onclick=()=>explore(dest);$('close').onclick=()=>modal.close();modal.onclose=()=>{halt();if(section!=='all')filter();else update()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&modal.open){halt();paint()}})
function route(){
 $('catalogLoading').hidden=true;
 const hash=location.hash;
 if(hash==='#xy'){location.replace('listen.html');return}
 if(modal.open){halt();modal.close()}
 player.pause();
 const deep=hash.startsWith('#clip-');
 if(deep){
  section='all';$('query').value=$('family').value='';$('new').checked=false;
  const requested=lookupClip.get(hash.slice(6));
  if(!requested){
   history.replaceState(null,'',location.pathname);
   showSection('all');
   $('catalogLoading').textContent=tr('この録音は掲載を終了しました。ほかの音をお楽しみください。');
   $('catalogLoading').hidden=false;
   return
  }
  cur=requested;player.removeAttribute('src');filter();return
 }
 showSection(['#saved','#recent'].includes(hash)?hash.slice(1):'all');
 if(hash==='#added'){$('new').checked=true;$('filterBox').hidden=false;$('filters').setAttribute('aria-expanded','true');filter()}

}
$('catalogLoading').hidden=true;
document.querySelector('.grid').hidden=false;
$('query').disabled=$('filters').disabled=false;
window.addEventListener('hashchange',route);
window.addEventListener('pagehide',()=>{player.pause();halt()});
window.addEventListener('pageshow',e=>{if(e.persisted&&modal.open)paint()});
route();

document.addEventListener('languagechange',()=>{
 renderCategories();
 if(cur){select(cur);progressAudio()}else update();
 for(const id of ['failed','catalogLoading','detailmsg'])refreshMessage($(id));
 if(modal.open){
  Array.from($('opts').children).forEach((b,i)=>{
   b.textContent=tr('候補')+' '+(i+1);
   b.setAttribute('aria-label',b.textContent);
  });
  paint(true);
 }
});
