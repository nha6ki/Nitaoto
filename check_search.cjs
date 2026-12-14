const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ctx = vm.createContext({atob});
for(const name of ['catalog','pair-data','yam-index','search']){
 vm.runInContext(fs.readFileSync(__dirname+'/dist/'+name+'.js','utf8'),ctx);
}
const {rows,pairData,soundSearch:search}=vm.runInContext('({rows,pairData,soundSearch})',ctx);
const pool=pairData.pool;
const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
assert.equal(rows.length,2698);
assert.equal(Object.keys(pool).length,2662);
for(const r of rows)assert.equal(search.available(r.clip_id),Object.hasOwn(pool,r.clip_id));
for (const a of [...Object.values(pool),...pairData.initial]) {
 for(const noise of [false,true]) {
  const list=search.candidates(a.id,noise);
  assert.equal(list.length,noise?32:5);
  const seen=new Set([a.label]);
  let prev=100;
  for (const {id,score} of list) {
   const b=pool[id];
   assert.ok(b && !seen.has(b.label),a.id+' / '+id);
   assert.notEqual(norm(a.author),norm(b.author));
   assert.ok(score<=prev && score>=0);
   assert.equal(search.describe(a.id,id,noise).score,score);
   seen.add(b.label);prev=score;
  }
 }
}
for(let i=0;i<pairData.initial.length;i+=2){
 const result=search.describe(pairData.initial[i].id,pairData.initial[i+1].id,true);
 assert.ok(result.score>=0 && result.score<=100);
}
console.log('All search entries and initial pairs passed.');
