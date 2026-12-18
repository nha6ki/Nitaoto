// Same fixed-point profiles and rounding as Android's Comparison.kt.
const soundSearch=(()=>{
 const pool=Object.fromEntries(rows.map(r=>[r.clip_id,r]));
 function overlap(x,y){
  let total=0;
  for(let i=0;i<x.length;i++)total+=Math.min(x[i],y[i]);
  return Math.floor((total+50)/100);
 }
 function sum(a,b){
  const x=profiles[a],y=profiles[b];
  return overlap(x[0],y[0])+overlap(x[1],y[1]);
 }
 function score(a,b){return Math.round(sum(a,b)/2)}
 function alternatives(a){
  const ranked=rows.filter(r=>r.label_id!==a.label_id&&profiles[r.clip_id][2]!==profiles[a.clip_id][2])
   .map(r=>({r,value:sum(a.clip_id,r.clip_id)}))
   .sort((x,y)=>y.value-x.value||(x.r.clip_id<y.r.clip_id?-1:1));
  const seen=new Set(),choices=[];
  for(const {r} of ranked){
   if(seen.has(r.label_id))continue;
   seen.add(r.label_id);choices.push(r);
   if(choices.length===8)break;
  }
  return choices;
 }
 return {pool,score,alternatives};
})();

// Only attenuate the player. Similarity and visualizations use the original data.
function playbackVolume(record,volume=1){
 return Math.min(1,volume*10**((-24-record.lufs)/20));
}
function credit(record,side=''){
 const el=document.createElement('div');
 el.className='source-note';
 const sources={fsd:'FSD50K · Freesound',fs:'Freesound',soc:'Sounds of Changes',wws:'Work With Sounds · Wikimedia Commons',commons:'Wikimedia Commons',np:'Yellowstone National Park · NPS'};
 const fields={recordist:tr('録音者'),account:tr('掲載アカウント'),notice:tr('指定表記'),listed:tr('配布ページの表示（2026年12月）'),original:tr('リミックス元')};
 function link(url,label){
  const a=document.createElement('a');a.href=url;a.textContent=label;a.target='_blank';a.rel='noreferrer';el.append(a);
 }
 el.append(side,record.title,' · ',record.source==='fsd'?tr('収録時の名義')+' ':'',record.creator,document.createElement('br'));
 link(record.source_url,sources[record.source]);el.append(' · ');link(record.license_url,record.license);
 for(const [key,value] of record.notes){
  el.append(document.createElement('br'),fields[key]+'　');
  if(key==='original')link(value,value);else el.append(value);
 }
 return el;
}
