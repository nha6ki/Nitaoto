const $=id=>document.getElementById(id), player=$("player");
// Retain earlier display names as search terms without changing the recording metadata.
const revisedNames={
 "ガン": "ガンの鳴き声",
 "ニワトリの時告げ": "雄鶏の鳴き声",
 "猫の喉鳴り": "猫が喉を鳴らす音",
 "水漏れの滴": "水滴が落ちる音",
 "池に飛び込む石": "石が水に落ちる音",
 "トースターの飛び出し": "トースターからパンが飛び出す音",
 "瓶のねじ蓋": "瓶のふたを回す音",
 "ガラスの触れ合い": "ガラスが触れ合う音",
 "オールをこぐ音": "オールで水をかく音",
 "トイレを流す音": "トイレの水を流す音",
 "木の床の足音": "木の床を歩く音",
 "草地の足音": "草の上を歩く音",
 "水洗タンクへの給水": "トイレのタンクに水がたまる音",
 "たき火の消火音": "たき火を消す音",
 "コンベヤーベルト": "ベルトコンベヤー",
 "暖炉の通風音": "暖炉を風が通る音",
 "カーペットの足音": "カーペットを歩く音",
 "カードを切る音": "カードをシャッフルする音",
 "犬の息づかい": "犬の息遣い",
 "蒸気の噴き出し": "蒸気が噴き出す音",
 "マッチを擦る音": "マッチをする音",
 "ドライアイスの泡": "ドライアイスが泡立つ音",
 "フォークが皿を擦る音": "フォークが皿にこすれる音",
 "線路の継ぎ目": "列車がレールの継ぎ目を通る音",
 "紙を切るはさみ": "はさみで紙を切る音",
 "ガラガラのおもちゃ": "赤ちゃん用のガラガラ",
 "時計の秒針": "時計の秒針の音",
 "新幹線の高速通過": "新幹線の通過音",
 "樹木の幹のきしみ": "木の幹がきしむ音",
 "鳥のさえずり（種不明）": "鳥のさえずり（種類不明）",
 "Hi hat": "Hi-hat",
 "Hook and loop fastener": "Hook-and-loop fastener",
 "High speed train whoosh": "High-speed train passing",
 "Wood circular saw": "Circular saw cutting wood",
 "Rooster crow": "Rooster crowing",
 "Steam locomotive chuff": "Steam locomotive chugging",
 "Card shuffling": "Shuffling cards",
 "Rowboat oars": "Rowing a boat",
 "Rain on metal roof": "Rain on a metal roof",
 "Rain on tent": "Rain on a tent",
 "Rain on window": "Rain on a window",
 "Jar lid twist": "Twisting a jar lid",
 "Stone splash": "Stone splashing into water",
 "Metal filing": "Filing metal",
 "Wooden floor footsteps": "Footsteps on a wooden floor",
 "Grass footsteps": "Footsteps on grass",
 "Carpet footsteps": "Footsteps on carpet",
 "Dry leaf footsteps": "Footsteps on dry leaves",
 "Stair footsteps": "Footsteps on stairs",
 "Snow footsteps": "Footsteps in snow",
 "Sand footsteps": "Footsteps on sand",
 "Gravel footsteps": "Footsteps on gravel",
 "Puddle footsteps": "Footsteps in a puddle",
 "Fabric ripping": "Ripping fabric",
 "Coffee grinder": "Grinding coffee beans",
 "Drinking through straw": "Drinking through a straw",
 "Violin bow": "Bowed violin",
 "Rail joint clatter": "Train passing over rail joints",
 "Leaking pipe drip": "Dripping water"
};
const aliases=new Map();
for(const r of rows){
 const old=[r.ja,r.en].filter(n=>Object.hasOwn(revisedNames,n));
 if(old.length)aliases.set(r.clip_id,old.join(' '));
 r.ja=revisedNames[r.ja]??r.ja;
 r.en=revisedNames[r.en]??r.en;
}
const lookupClip=new Map(rows.map(r=>[r.clip_id,r]));
let section=['saved','recent'].includes(location.hash.slice(1))?location.hash.slice(1):'all';
function favState(b,r){
 const yes=shelf.data.saved.includes(r.clip_id);
 const label=(b.id==='keepB'?'Bを':'')+(yes?'お気に入りから外す':'お気に入りに追加');
 b.innerHTML=icon('star',yes)+(b.id==='keepB'?label:'<span>'+(yes?'保存済み':'お気に入り')+'</span>');b.setAttribute('aria-label',label);b.title=label;
 b.setAttribute('aria-pressed',yes)
}
function paintShelf(){
 for(const name of ["saved","recent"])$(name+"Count").textContent=shelf.data[name].length;
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===section));
 $('historyTools').hidden=section!=='recent';$('logging').checked=shelf.data.logging;
 $('forget').disabled=!shelf.data.recent.length;
 $('emptyMsg').textContent=section==='saved'&&!shelf.data.saved.length?'お気に入りはまだありません。音を選んで「お気に入り」を押すと、ここに追加できます。':section==='recent'&&!shelf.data.recent.length?(shelf.data.logging?'再生履歴はまだありません。「すべて」から音を選び、最後まで聴いてみましょう。':'履歴はオフです。記録するには「履歴を残す」をオンにしてください。'):'該当する録音がありません。キーワードや絞り込み条件を変えてみてください。';
 if(cur)favState($('favorite'),cur)
}
function showSection(name){
 section=name;$('query').value='';$('family').value='';$('new').checked=false;
 $('items').scrollTop=0;cur=null;filter()
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{
 const name=b.dataset.view;
 try{history.replaceState(null,'',name==='all'?location.pathname:'#'+name)}catch{}
 showSection(name)
};
$('favorite').onclick=()=>{if(!cur)return;shelf.toggle(cur.clip_id);if(section==='saved')filter();else update()};
$('logging').onchange=()=>shelf.record($('logging').checked);
$('forget').onclick=()=>{if(confirm('再生履歴をすべて消去しますか？ お気に入りは残ります。')){shelf.clear();filter()}};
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
 const sec=x=>Math.max(0,x).toFixed(1)+'秒';
 $('time').textContent=sec(duration-player.currentTime);
 seek.setAttribute('aria-valuetext',player.currentTime.toFixed(1)+'秒 / '+duration.toFixed(1)+'秒');
 play.innerHTML=icon(player.paused?'play':'pause');
 play.setAttribute('aria-label',player.paused?'再生':'一時停止')
}
for(const evt of ['timeupdate','loadedmetadata','play','pause','ended'])player.addEventListener(evt,progressAudio);
play.onclick=()=>{
 $('failed').textContent='';
 if(!player.paused){player.pause();return}
 const id=cur?.clip_id;
 player.play().catch(e=>{if(id===cur?.clip_id&&e.name!=='AbortError')$('failed').textContent='音を再生できませんでした。通信状態を確認して、もう一度お試しください。'})
};
seek.oninput=()=>{if(player.duration){player.currentTime=player.duration*Number(seek.value)/1000;progressAudio()}};
$('volume').oninput=()=>{player.volume=Number($('volume').value)/100};
$('filters').onclick=()=>{
 $('filterBox').hidden=!$('filterBox').hidden;$('filters').setAttribute('aria-expanded',!$('filterBox').hidden)
};
function clearFilters(){
 $('query').value=$('family').value='';$('new').checked=false;
 if(location.hash==='#added'||location.hash.startsWith('#clip-')){history.replaceState(null,'',location.pathname)}
}
$('reset').onclick=()=>{clearFilters();filter()};
$('recover').onclick=()=>document.querySelector('[data-view=all]').click();
const familyOrder=new Map([...new Set(rows.map(r=>r.family))].map((f,i)=>[f,i]));
const catalogOrder=[...rows].sort((a,b)=>familyOrder.get(a.family)-familyOrder.get(b.family)||a.label_id.localeCompare(b.label_id)||Number(!a.matches.length)-Number(!b.matches.length));
const byType=new Map();
for(const r of catalogOrder){
 if(!byType.has(r.label_id))byType.set(r.label_id,[]);
 byType.get(r.label_id).push(r.clip_id)
}
function takeName(r){
 const group=byType.get(r.label_id);
 return group.length>1?'録音'+(group.indexOf(r.clip_id)+1)+' · ':''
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
 if(first)select(first)
}
$('pageBack').onclick=()=>turnPage(-1);
$('pageForward').onclick=()=>turnPage(1);
function listRows(){
 const previous=page;
 page=Math.floor(Math.max(0,shown.indexOf(cur))/pageSize);
 const pageCount=Math.ceil(shown.length/pageSize);
 $('pagebar').hidden=pageCount<2;
 $('pageNum').textContent=(page+1)+' / '+pageCount+' ページ';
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
   b.querySelector('b').textContent=r.ja;
   b.querySelector('small').textContent=section==='all'?r.family:takeName(r)+r.family+' · '+r.creator;
   b.title=r.title+' · '+r.creator+' · '+r.clip_id;

   b.onclick=()=>{
    if(cur!==r)select(r);
    const detail=document.querySelector('article');
    if(matchMedia('(max-width:760px)').matches && detail.getBoundingClientRect().top<0){
     detail.scrollIntoView({block:'start'});play.focus({preventScroll:true})
    }
   }
  }
  const alternatives=groups.get(r.label_id);
  const grouped=section==='all';
  b.querySelector('small').textContent=grouped?r.family:takeName(r)+r.family+' · '+r.creator;
  b.querySelector('.duration').textContent=grouped?alternatives.length+'件':Number(r.seconds).toFixed(1)+'秒';
  b.querySelector('.duration').classList.toggle('recordCount',grouped);
  b.title=grouped?r.ja+'（'+alternatives.length+'件）':r.title+' · '+r.creator+' · '+r.clip_id;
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
 $('filters').querySelector('span').textContent='絞り込み'+(activeCount?'（'+activeCount+'）':'');
 $('filters').setAttribute('aria-label',activeCount?'絞り込み・'+activeCount+'件の条件を適用中':'絞り込み');
}

let shown=[],cur=null;
$('take').onchange=()=>{const r=lookupClip.get($('take').value);if(r&&results.includes(r))select(r)};
function refreshTakes(){
  const items=cur&&section==='all'?groups.get(cur.label_id):null;
  $('choice').hidden=!items||items.length<2;
  if($('choice').hidden){$('take').replaceChildren();return}
  const opts=items.map(r=>new Option('録音'+(byType.get(r.label_id).indexOf(r.clip_id)+1)+' · '+r.creator+'（'+Number(r.seconds).toFixed(1)+'秒）',r.clip_id,false,r===cur));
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
for(const f of new Set(rows.map(r=>r.family)))$('family').add(new Option(f,f));
$('summary').textContent=new Set(rows.map(r=>r.label_id)).size.toLocaleString('ja-JP')+'種類・'+rows.length.toLocaleString('ja-JP')+'件の録音';
function update(){paintShelf();
 shown=section==='all'?Array.from(groups.values(),g=>g.includes(cur)?cur:g[0]):results;
 $('count').textContent=section==='all'?shown.length.toLocaleString('ja-JP')+'種類・'+results.length.toLocaleString('ja-JP')+'件':shown.length+'件の録音';
 listRows();
 if(!cur)return;
 $('prev').disabled=shown.indexOf(cur)<1;$('next').disabled=shown.indexOf(cur)>=shown.length-1;
}
function select(r){const changed=cur!==r;if(changed){player.pause();$('failed').textContent=''}cur=r;$('empty').hidden=!!r;$('detail').hidden=!r;if(r){if(changed||!player.hasAttribute('src')){
 if(changed && player.hasAttribute('src') && location.hash.startsWith('#clip-')&&location.hash!=='#clip-'+r.clip_id){
  history.replaceState(null,'',location.pathname+'#clip-'+r.clip_id)
 }
 player.src=r.src;drawWave(r);progressAudio()}$('explore').hidden=!r.matches.length;$('blocked').hidden=!!r.matches.length;$('blocked').textContent=r.qa!=='check'?'この録音は試聴のみです。似た音を探すには、別の録音を選んでください。':'話し声や音楽が含まれる可能性があるため、この録音は試聴のみです。';$('lic').href=r.license_url;$('lic').textContent=r.license;$('recordArt').innerHTML=soundArt(r.label_id);$('name').textContent=r.ja;$('tag').textContent=r.family;$('eng').textContent=(section==='all'&&groups.get(r.label_id)?.length>1?'':takeName(r))+r.en;$('source').textContent='録音者　'+r.creator+'　原題　'+r.title;$('link').href=r.source_url;$('link').textContent=(r.source_url.includes('soundsofchanges.eu/')?'Sounds of Changes':r.clip_id.startsWith('wm')?'Wikimedia Commons':'Freesound')+' で元の録音を見る';$('metrics').textContent='分類ID '+r.label_id+'　録音ID '+r.clip_id+'　長さ '+r.seconds+'秒　ラウドネス '+r.lufs+' LUFS　トゥルーピーク '+r.dbtp+' dBTP'}else{player.removeAttribute('src');player.load()}refreshTakes();update();
 const x=$('items').querySelector('[aria-pressed=true]');if(x){const list=$('items'),d=x.getBoundingClientRect().top-list.getBoundingClientRect().top;if(d<0)list.scrollTop+=d;else if(d+x.offsetHeight>list.clientHeight)list.scrollTop+=d+x.offsetHeight-list.clientHeight}
}

function filter(){const q=$('query').value.trim().toLowerCase().split(/\s+/);const matches=(section==="all"?catalogOrder:shelf.data[section].map(id=>lookupClip.get(id)).filter(Boolean)).filter(r=>(!$('new').checked||r.batch==='S06')&&(!$('family').value||r.family===$('family').value)&&q.every(w=>[r.ja,r.en,aliases.get(r.clip_id),r.family,r.clip_id,r.label_id,r.creator,r.title,r.source].join(' ').toLowerCase().includes(w)));setGroups(matches);select(matches.includes(cur)?cur:matches[0])}
player.volume=.55;player.onended=()=>{if(cur&&player.currentSrc===new URL(cur.src,document.baseURI).href){shelf.heard(cur.clip_id);if(section==='recent')filter();else update()}};player.onerror=()=>{if(cur)$('failed').textContent='音を読み込めませんでした。通信状態を確認して、もう一度お試しください。'};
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

const index=new Map(rows.map(r=>[r.clip_id,r])),modal=$('listen');
let origin,dest,idx,seen=[false,false],openB=false,tune=null,side=-1;
function halt(){comparison.watch(null,-1);if(tune){tune.onended=tune.onerror=tune.ontimeupdate=null;tune.pause()}tune=null;side=-1;$('playbar').value=0}
function paint(){

 $('keepB').hidden=!openB;if(openB)favState($('keepB'),dest);
 for(let i=0;i<2;i++){const b=$(i?'pb':'pa');b.innerHTML='<i class="picture" aria-hidden="true">'+soundArt(i?(openB?dest.label_id:'hidden'):origin.label_id)+'</i><span>'+icon(side===i?'stop':'play')+'</span>';const title=document.createElement('strong');title.textContent=(i?'B　':'A　')+(i?(openB?dest.ja:'何の音？'):origin.ja);b.append(title);let x=document.createElement('small');x.textContent=side===i?'停止':seen[i]?'もう一度':'再生';b.append(x)}
 $('reveal').hidden=openB;$('jump').hidden=$('creditB').hidden=!openB;
 $('pairSources').hidden=!openB;
 if(!openB)$('pairSources').open=false;
 $('detailmsg').textContent='';
 $('creditB').replaceChildren()
 if(openB){for(const [i,r] of [origin,dest].entries()){let p=document.createElement('p');p.className='muted';p.textContent='AB'[i]+'　'+r.title+' · '+r.creator+'　';for(const [txt,url] of [['元の録音',r.source_url],[r.license,r.license_url]]){const a=document.createElement('a');a.href=url;a.textContent=txt+' ';a.target='_blank';a.rel='noopener';p.append(a)}$('creditB').append(p)}}
}
let method='matches';
function matchesOf(r){return r[method]}
for(const [button,field] of [['acoustic','matches'],['learned','learned'],['hybrid','hybrid'],['discover','discover']]){
 $(button).onclick=()=>{if(method===field)return;method=field;$('currentMethod').textContent=$(button).textContent;
 $('discover').setAttribute('aria-pressed',String(field==='discover'));
 $('hybrid').setAttribute('aria-pressed',String(field==='hybrid'));
 $('description').textContent={matches:'音色や音量の変化が似ている録音を探します。',learned:'音を分類するAIモデル「YAMNet」が捉えた特徴を比べます。',discover:'「組み合わせ」の上位8件から、Aや他の候補と分類が異なる音を優先して選びます。',hybrid:'音色や音量の変化、YAMNetが捉えた特徴、音の強弱や繰り返しを合わせて比べます。'}[field];
 $('acoustic').setAttribute('aria-pressed',String(field==='matches'));
 $('learned').setAttribute('aria-pressed',String(field==='learned'));
 seen=[false,false];pick(0)}
}
function pick(n){halt();idx=n;dest=index.get(matchesOf(origin)[n]);comparison.pair(origin.clip_id,dest.clip_id);openB=false;seen[1]=false;$('opts').replaceChildren();matchesOf(origin).forEach((_,i)=>{let b=document.createElement('button');b.textContent='候補 '+(i+1);b.setAttribute('aria-pressed',String(i===idx));b.onclick=()=>{if(i!==idx){pick(i);$('opts').children[i].focus({preventScroll:true})}};$('opts').append(b)});paint()}
function explore(r){player.pause();seen=[false,false];origin=r;pick(0);if(!modal.open)modal.showModal();else $('opts').firstElementChild.focus({preventScroll:true});modal.scrollTop=0}

$('keepB').onclick=()=>{if(openB){shelf.toggle(dest.clip_id);paint()}};
function playSide(i){const before=side;halt();if(i===before){paint();return}side=i;const a=new Audio((i?dest:origin).src);tune=a;a.volume=player.volume;comparison.watch(a,i);paint();a.ontimeupdate=()=>{$('playbar').value=a.currentTime/a.duration||0};a.onended=()=>{if(tune===a){seen[i]=true;if(i===0||openB)shelf.heard((i?dest:origin).clip_id);halt();paint();}};a.play().catch(()=>{if(tune===a){halt();paint();$('detailmsg').textContent='音を再生できませんでした。通信状態を確認して、もう一度お試しください。'}})}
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
  const requested=index.get(hash.slice(6));
  if(!requested){
   history.replaceState(null,'',location.pathname);
   showSection('all');
   $('catalogLoading').textContent='この録音は掲載を終了しました。ほかの音をお楽しみください。';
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
