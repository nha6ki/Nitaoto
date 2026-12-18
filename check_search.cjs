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
for(const [field,count] of [['en',1530],['parentEn',14],['familyEn',77]]){
 assert(rows.every(r=>r[field]?.trim()),'Missing '+field);
 assert.equal(new Set(rows.map(r=>r[field])).size,count,field);
}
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

// Exercise the actual capture analysis without a microphone or network.
for(const [name,digest] of Object.entries({
 'yamnet-embedding.tflite':'56be2b0acf3f6d069dcfec7db3634d8a1e8526bef2f37188d253cb83cc768366',
 'yamnet-u8.bin':'6c63c49ba9a5b45560ded4d0e74fc6734b88e837f8f2546c619d3438db0c0319',
 'yamnet-pink8.bin':'3bb6312142af4a52904470030662a17dced4f6fd9cc1ef9863242a2e2303bf22'
})){
 const buf=fs.readFileSync('public/'+name);
 assert.equal(require('node:crypto').createHash('sha256').update(buf).digest('hex'),digest);
}
for(const file of ['litert/core.js','litert/wasm-utils.js','YAMNet.txt','Apache-2.0.txt','capture.js','analysis.js'])assert(read(file).length);
for(const variant of ['','_compat']){
 const base='litert_wasm'+variant+'_internal';
 assert(read(base+'.js').length);
 assert.equal(fs.readFileSync('public/'+base+'.wasm').readUInt32BE(),0x0061736d);
}
for(const file of ['capture','home','compare','ui'])new vm.Script(read(file+'.js'));
const messages=[];
const audio=vm.runInNewContext(read('analysis.js')+'\n;({power,span,steady,prepare,analyze,gain,cosine,run:self.onmessage})',
 {self:{},postMessage:msg=>messages.push(msg)});
for(const size of [15999,16000,160000])audio.run({data:{pcm:new Int16Array(size)}});
assert.equal(messages.length,3);
assert(messages.every(m=>m.error));
const tone=Int16Array.from({length:32000},(_,j)=>Math.round(8000*Math.sin(j*2*Math.PI*500/32000)));
const clip=new Int16Array(160000);
clip.set(tone,64000);
assert.deepEqual([...audio.span(clip,audio.power(clip))],[61600,98400]);
assert(audio.steady(tone));
assert.equal(audio.prepare(clip).length,80000);
assert.equal(audio.prepare(tone.slice(0,16000)).length,15600);
assert(audio.gain(tone)>0&&audio.gain(tone)<1);
const chart=audio.analyze(tone);
assert.equal(chart.wave.length,160);
assert.equal(chart.pixels.length,40*48*4);
assert.deepEqual([...chart.shares],[0,100,0]);
for(const hist of chart.profile)assert.equal(hist.reduce((a,b)=>a+b),10000);
const db=fs.readFileSync('public/yamnet-u8.bin');
assert.equal(audio.cosine(db.subarray(0,1024),db)[0],1);
console.log('Recording assets, silence, trim, loudness, analysis, resampling and similarity OK');

for(const page of ['index','listen','sounds']){
 const html=read(page+'.html');
 for(const [,file,hash] of html.matchAll(/(?:src|href)="([\w-]+\.(?:css|js))(?:\?v=([^"]+))?"/g)){
  const digest=require('node:crypto').createHash('sha256').update(read(file)).digest('hex');
  assert.equal(hash,digest.slice(0,12),file+' cache version');
 }
}
