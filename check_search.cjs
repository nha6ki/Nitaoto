// Check the actual Pages artifact. Node 20+, no npm dependencies.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const hash=(data,format='hex')=>require('node:crypto').createHash('sha256').update(data).digest(format);
const folders=fs.readdirSync('public').filter(n=>/^data-[a-f0-9]{16}$/.test(n));
assert.equal(folders.length,1);
const dir='public/'+folders[0]+'/';
const read=file=>fs.readFileSync(dir+file,'utf8');
const meta=JSON.parse(read('manifest.json'));
const db=fs.readFileSync(dir+'yamnet-u8.bin');
assert.equal(meta.schema,2);
assert.equal(meta.index,hash(db));
assert.equal(meta.model,'56be2b0acf3f6d069dcfec7db3634d8a1e8526bef2f37188d253cb83cc768366');
assert.equal(meta.model,hash(fs.readFileSync(dir+'yamnet-embedding.tflite')));
assert.equal(db.length,2594*1024);
assert(!fs.existsSync(dir+'yamnet-pink8.bin'));
const scripts=names=>names.map(n=>read(n+'.js')).join('\n');
const api=vm.runInNewContext(scripts(['features','catalog','sound-art','playback','search'])+
 '\n;({rows,initialIds,soundArt,soundSearch,playbackVolume,pack,catalogVersion,points,closest,similarity})',
 {window:{addEventListener(){}},crypto:require('node:crypto').webcrypto,fetch:async()=>({ok:true,arrayBuffer:async()=>db})});
const {rows,initialIds,soundArt,soundSearch,playbackVolume}=api;
assert.equal(api.catalogVersion,api.pack);
assert.equal(api.pack,folders[0]);
const ids=rows.map(r=>r.clip_id);
assert.equal(hash(JSON.stringify(ids)),meta.order);
assert.equal(ids.length,2594);
assert.equal(new Set(ids).size,2594);
assert.equal(Object.keys(meta.records).length,2594);
assert.equal(fs.readdirSync('public/audio').length,ids.length);
const charts=new Map();
for(const name of fs.readdirSync(dir+'plots')){
 for(const [id,data] of Object.entries(JSON.parse(read('plots/'+name)))){
  assert(!charts.has(id));charts.set(id,data);
 }
}
assert.equal(charts.size,ids.length);
for(const [field,count] of [['label_id',1530],['en',1530],['parent',14],['family',77],['parentEn',14],['familyEn',77]]){
 assert(rows.every(r=>r[field]?.trim()),field);
 assert.equal(new Set(rows.map(r=>r[field])).size,count,field);
}
assert.equal(rows.filter(r=>r.added).length,366);
assert.equal(rows.filter(r=>r.notes.length).length,798);
const get=id=>soundSearch.pool[id];
const distinct=list=>new Set(list.map(id=>get(id).label_id)).size;
assert.equal(distinct(initialIds),12);
for(let i=0;i<12;i+=2)assert(get(initialIds[i]).near.slice(0,3).includes(initialIds[i+1]));
const types=new Map();
for(const [i,r] of rows.entries()){
 const id=r.clip_id,[ogg,pcm,samples,vector,plot,record]=meta.records[id];
 types.set(r.label_id,1+(types.get(r.label_id)||0));
 assert.notEqual(soundArt(r.label_id),soundArt('hidden'),r.label_id);
 assert.equal(hash(fs.readFileSync('public/'+r.src.split('?')[0])),ogg,id);
 assert.match(pcm,/^[a-f0-9]{64}$/);
 assert.equal(hash(db.subarray(1024*i,1024*i+1024)),vector,id);
 assert.equal(hash(JSON.stringify(charts.get(id))),plot,id);
 // Python preserves the trailing .0 in a whole-valued floating point loudness.
 const serialized=JSON.stringify(r).replace(/"lufs":(-?\d+),/,'"lufs":$1.0,');
 assert.equal(hash(serialized),record,id);
 assert(r.source_url.startsWith('https://')&&r.license_url.startsWith('https://'));
 const [n,wave,bands,image]=charts.get(id),png=Buffer.from(image,'base64');
 assert.equal(n,samples);
 assert(n>=16000&&n<=160000&&Buffer.from(wave,'base64').length===2*Math.ceil(n/400));
 assert.equal(png.readUInt32BE(16),Math.ceil(n/800));assert.equal(png.readUInt32BE(20),49);
 assert(bands.length===3&&bands.every(x=>Number.isInteger(x)&&x>=0)&&bands.reduce((a,b)=>a+b,0)===100);
 assert(playbackVolume(r)>0&&playbackVolume(r)<=1);
 assert.equal(r.near.length,8);assert.equal(distinct([id,...r.near]),9);
 for(const other of r.near)assert.notEqual(r.artist,get(other).artist);
}
assert(Math.max(...types.values())<=15);
for(const page of ['index','listen','sounds']){
 const html=fs.readFileSync('public/'+page+'.html','utf8');assert(!/__\w+__/.test(html));
 for(const [,local] of html.matchAll(/(?:href|src)="([^"]+\.(?:js|css))"/g)){
  assert(local.startsWith(api.pack+'/')&&fs.existsSync('public/'+local),local);
 }
 if(page!=='index')assert(html.includes('sha256-'+hash(read('catalog.js'),'base64')));
}
console.log('Catalog, assets, ordered IDs, 2,594 vectors, credits, loudness and charts OK');

// Independent exhaustive check: score each unordered pair once. Keep the best
// recording per type, then sort types (the producer sorts all recordings first).
function neighbors(){
 const count=rows.length,norms=new Float64Array(count);
 const scores=new Float64Array(count*count);
 for(let i=0;i<count;i++){
  const a=i*1024;
  for(let k=0;k<1024;k++)norms[i]+=db[a+k]**2;
  assert(norms[i]>0);
  for(let j=0;j<i;j++){
   const b=j*1024;
   let dot=0;
   for(let k=0;k<1024;k++)dot+=db[a+k]*db[b+k];
   scores[i*count+j]=scores[j*count+i]=dot/Math.sqrt(norms[i]*norms[j]);
  }
 }
 for(const [i,a] of rows.entries()){
  const best=new Map();
  const compare=(u,v)=>scores[i*count+v]-scores[i*count+u]||(ids[u]<ids[v]?-1:1);
  for(let j=0;j<count;j++){
   const b=rows[j];
   if(b.label_id===a.label_id||b.artist===a.artist)continue;
   const old=best.get(b.label_id);
   if(old===undefined||compare(j,old)<0)best.set(b.label_id,j);
  }
  assert.deepEqual([...a.near],[...best.values()].sort(compare).slice(0,8).map(j=>ids[j]),a.clip_id);
 }
}
neighbors();
console.log('All 20,752 neighbor slots match the independent ranking');
const audio=vm.runInNewContext(scripts(['features','analysis'])+
 '\n;({power,span,gain,prepare,analyze,to32,encode})',{self:{},importScripts(){},Int8Array});
const tone=Int16Array.from({length:32000},(_,i)=>Math.round(12000*Math.sin(2*Math.PI*i/32)));
for(const rate of [8000,16000,22050,24000,32000,44100,48000,88200,96000,192000]){
 const buffer=new Float32Array(rate*5).fill(.25);
 for(const count of [rate/2,rate/2+1,rate*5-1,rate*5]){
  const result=audio.to32({buffer,count,rate});
  assert.equal(result.length,Math.round(count*32000/rate));assert.equal(result[8000],8192);
 }
}
assert.equal(Math.max(...audio.power(new Int16Array(16000).fill(256))),0);
assert.equal(audio.power(Int16Array.from({length:800},(_,i)=>i%2?32:-32))[0],1024);
const tiny=new Int16Array(16001);tiny[16000]=64;assert(Math.max(...audio.power(tiny))<1024);
const clip=new Int16Array(160000);clip.set(tone,64000);
assert.deepEqual([...audio.span(clip,audio.power(clip))],[61600,98400]);
for(const [gap,end] of [[19,97600],[20,50400]]){
 const ms=Array(200).fill(0);
 ms.fill(2000,20,60);ms.fill(2000,60+gap,100+gap);
 assert.deepEqual([...audio.span(clip,ms)],[13600,end]);
}
assert.equal(audio.prepare(clip).length,80000);
assert.equal(audio.prepare(tone.slice(0,16000)).length,15600);
assert(audio.gain(tone)>0&&audio.gain(tone)<1);
const chart=audio.analyze(tone);
assert.equal(chart.wave.length,160);assert.equal(chart.pixels.length,40*49*4);
assert.deepEqual([...chart.shares],[0,100,0]);
assert.equal(audio.analyze(new Int16Array(16000).fill(256)).shares,null);
assert.equal(api.points(84.61667),'84.6');
assert.throws(()=>api.similarity(new Uint8Array(1024),db));
const test=[['b','x'],['a','y'],['c','x']].map(([clip_id,label_id])=>({clip_id,label_id}));
assert.equal(api.closest(test,[50,50,49]).map(x=>x.row.clip_id).join(','),'a,b');
(async()=>{
 for(const [n,expected] of [[16000,1],[31200,1],[32000,2],[46560,2],[160000,10]]){
  let calls=0;
  const values=new Int8Array(1024).fill(-128);values[0]=-126;values[1]=-127;
  const q=await audio.encode(clip.slice(0,n),{run(){calls++;return [{data:()=>values,delete(){}}]}},class{delete(){}});
  assert.equal(calls,expected);assert.equal(q[1],128);
 }
 assert.equal(api.points(await soundSearch.score('fs270918','fs404688')),'87.9');
 console.log('Recording limits, span boundaries, waveforms, model windows, scores OK');
})().catch(e=>{console.error(e);process.exitCode=1});
