const soundSearch=(()=>{
 const pool=Object.fromEntries(rows.map(r=>[r.clip_id,r]));
 const index=new Map(rows.map((r,i)=>[r.clip_id,i*1024]));
 let pending;
 async function score(a,b){
  if(catalogVersion!==pack)throw Error('Catalog version');
  pending??=checkedBytes(pack+'/yamnet-u8.bin','__INDEX__').catch(e=>{pending=null;throw e});
  const db=await pending,i=index.get(a);
  if(db.length!==rows.length*1024||i===undefined||!index.has(b))throw Error('Catalog mismatch');
  return similarity(db.subarray(i,i+1024),db,index.get(b));
 }
 return {pool,score,alternatives:a=>a.near.map(id=>pool[id])};
})();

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
