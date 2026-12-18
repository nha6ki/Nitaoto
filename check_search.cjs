// Validate exactly what Pages will serve, without npm dependencies.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync('public/'+file,'utf8');
const {rows,profiles,initialIds,soundArt,soundSearch,playbackVolume}=vm.runInNewContext(
 ['catalog','profiles','sound-art','search'].map(name=>read(name+'.js')).join('\n')+
 '\n;({rows,profiles,initialIds,soundArt,soundSearch,playbackVolume})');
const ids=new Set(rows.map(r=>r.clip_id));
assert.equal(rows.length,2594);
assert.equal(ids.size,2594);
assert.equal(fs.readdirSync('public/audio').length,ids.size);
const charts=Object.assign({},...fs.readdirSync('public/plots').map(file=>JSON.parse(read('plots/'+file))));
assert.equal(Object.keys(charts).length,ids.size);
assert.equal(new Set(rows.map(r=>r.label_id)).size,1530);
assert.equal(rows.filter(r=>r.added).length,366);
assert.equal(new Set(rows.map(r=>r.parent)).size,14);
assert.equal(new Set(rows.map(r=>r.family)).size,77);
const get=id=>soundSearch.pool[id];
const author=id=>profiles[id][2];
const distinct=list=>new Set(list.map(id=>get(id).label_id)).size;
assert.equal(distinct(initialIds),12);
for(let i=0;i<initialIds.length;i+=2)assert(get(initialIds[i]).near.includes(initialIds[i+1]));
for(const r of rows){
 const id=r.clip_id;
 assert.notEqual(soundArt(r.label_id),soundArt('hidden'),r.label_id);
 assert(fs.existsSync('public/'+r.src.split('?')[0]));
 assert(r.source_url.startsWith('https://')&&r.license_url.startsWith('https://'));
 const [n,wave,bands,png]=charts[id];
 assert(n>0&&n<=160000&&Buffer.from(wave,'base64').length===2*Math.ceil(n/400));
 assert(png.startsWith('iVBOR')&&bands.reduce((a,b)=>a+b,0)===100);
 assert(playbackVolume(r)>0&&playbackVolume(r)<=1);
 assert.equal(r.near.length,3);
 assert.equal(distinct([id,...r.near]),4);
 assert.equal(soundSearch.score(id,id),100);
 for(const other of r.near){
  assert.notEqual(author(id),author(other));
  const score=soundSearch.score(id,other);
  assert(Number.isInteger(score)&&score>=0&&score<=100&&score===soundSearch.score(other,id));
 }
}
for(const id of initialIds){
 const picks=Array.from(soundSearch.alternatives(get(id)),x=>x.clip_id);
 assert.equal(picks.length,8);assert.equal(distinct([id,...picks]),9);
}
for(const page of ['index','listen','sounds']){
 const html=read(page+'.html');assert(!/__\w+__/.test(html));
 for(const [,local] of html.matchAll(/(?:href|src)="([\w-]+\.(?:js|css|html))/g))assert(fs.existsSync('public/'+local), local);
}
console.log('Android 1.0.0: 1530 types, 2594 recordings, 7782 links, credits, charts, illustrations and levels OK');
