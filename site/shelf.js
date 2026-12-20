const shelf=(()=>{
 const available=new Set(__IDS__);
 const visible=id=>available.has(id);
 // Home and Listen share this tab's pair. Home does not load the full catalog.
 const pairKey='nt-pair-v4';
 function listeningPair(){
  try{
   const v=JSON.parse(sessionStorage.getItem(pairKey));
   if(v?.pack!==pack||!Array.isArray(v.ids)||v.ids.length!==2)return null;
   const [a,b]=v.ids,used=v.recent;
   if(!visible(a)||!Array.isArray(used)||used.length>8||!used.length||used.at(-1)!==b)return null;
   if(used.includes(a)||new Set(used).size!==used.length||!used.every(visible))return null;
   return v;
  }catch{return null}
 }
 function saveListeningPair(ids,recent){
  try{sessionStorage.setItem(pairKey,JSON.stringify({pack,ids,recent}))}catch{}
 }
 const names=['自動','ライト','ダーク'], device=matchMedia('(prefers-color-scheme: dark)');
 let state={saved:[],recent:[],logging:true,mode:0},persistent=true;
 const ids=a=>Array.isArray(a)?[...new Set(a.filter(v=>typeof v==='string'&&/^(wm|fs|np|soc)\d+$/.test(v)))]:[];
 function load(){
  try{
   const d=JSON.parse(localStorage.getItem('nitaoto_shelf_v1')||'{}');
   state={saved:ids(d.saved),recent:ids(d.recent).slice(0,30),logging:d.logging!==false,mode:[0,1,2].includes(d.mode)?d.mode:0}
  }catch{persistent=false}
 }
 function paint(){
  document.documentElement.dataset.theme=state.mode===2||(!state.mode&&device.matches)?'dark':'light';
  document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  const b=document.getElementById('theme');
  if(b){
   b.textContent=(language.en?'Theme · ':'配色・')+tr(names[state.mode]);
   b.setAttribute('aria-label',tr('配色を変更。現在は')+tr(names[state.mode]));
   document.querySelectorAll('#modes button').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===state.mode))
  }
  for(const key of ['saved','recent']){
   const n=document.getElementById(key+'Count');if(n)n.textContent=state[key].filter(visible).length
  }
  if(!persistent){const hint=document.getElementById('storeHint');if(hint)hint.textContent=tr('このブラウザでは、お気に入り、探索履歴、設定を保存できません。ページを離れると変更内容は失われます。')}
 }
 function change(f){
  if(persistent)load();f(state);
  try{localStorage.setItem('nitaoto_shelf_v1',JSON.stringify(state))}catch{persistent=false}
  paint()
 }
 load();paint();device.addEventListener('change',paint);
 const theme=document.getElementById('theme'), modes=document.getElementById('modes');
 function show(open){modes.hidden=!open;theme.setAttribute('aria-expanded',open)}
 names.forEach((name,i)=>{
  const b=document.createElement('button');b.innerHTML=icon(['auto','sun','moon'][i])+(i?name:'端末に合わせる');
  b.onclick=()=>{change(s=>s.mode=i);show(false);theme.focus()};modes.append(b)
 });
 document.addEventListener('languagechange',paint);
 theme.onclick=()=>show(modes.hidden);
 document.addEventListener('click',e=>{if(!e.target.closest('.themebox'))show(false)});
 document.addEventListener('focusin',e=>{if(!e.target.closest('.themebox'))show(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modes.hidden){show(false);theme.focus()}});
 paint();
 function sync(){if(persistent)load();paint();document.dispatchEvent(new Event('shelf-sync'))}
 window.addEventListener('storage',e=>{if(e.key==='nitaoto_shelf_v1')sync()});
 window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
 return {available:visible,listeningPair,saveListeningPair,get data(){return {...state,saved:state.saved.filter(visible),recent:state.recent.filter(visible)}},toggle:id=>change(s=>s.saved=s.saved.includes(id)?s.saved.filter(x=>x!==id):[id,...s.saved]),
 heard:id=>{if(state.logging)change(s=>{if(s.logging)s.recent=[id,...s.recent.filter(x=>x!==id)].slice(0,30)})},
 clear:()=>change(s=>s.recent=[]),record:v=>change(s=>s.logging=v)}
})();
