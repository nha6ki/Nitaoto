// Shared by the inference worker and the two catalog comparison views.
const pack='__PACK__';
async function checkedBytes(url,digest){
 const response=await fetch(url);
 if(!response.ok)throw Error('Resource unavailable');
 const bytes=new Uint8Array(await response.arrayBuffer());
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 if(Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==digest)throw Error('Version mismatch');
 return bytes;
}
function similarity(q,db,offset=0){
 if(q.length!==1024||offset<0||offset+1024>db.length)throw Error('Invalid embedding');
 let dot=0,xx=0,yy=0;
 for(let j=0;j<1024;j++){
  const x=q[j],y=db[offset+j];
  dot+=x*y;xx+=x*x;yy+=y*y;
 }
 if(!xx||!yy)throw Error('Empty embedding');
 return 100*dot/Math.sqrt(xx*yy);
}
function points(value){
 if(!Number.isFinite(value))throw Error('Invalid score');
 return (Math.floor(value*10+.5)/10).toFixed(1);
}
function closest(rows,values){
 if(rows.length!==values.length||!values.every(Number.isFinite))throw Error('Invalid scores');
 const sorted=rows.map((row,i)=>({row,value:values[i]}))
  .sort((a,b)=>b.value-a.value||(a.row.clip_id<b.row.clip_id?-1:1));
 const used=new Set(),hits=[];
 for(const item of sorted){
  if(used.has(item.row.label_id))continue;
  used.add(item.row.label_id);hits.push(item);
  if(hits.length===5)break;
 }
 return hits;
}
