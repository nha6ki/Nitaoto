// One worker per recording. PCM, features and inference buffers die with it.
'use strict';
const range=(size,fn)=>Array.from({length:size},(_,i)=>fn(i));
const sum=a=>a.reduce((x,y)=>x+y,0);
function power(pcm){
 return range(Math.ceil(pcm.length/800),j=>{
  const start=j*800,end=Math.min(start+800,pcm.length);
  let p=0;
  for(let i=start;i<end;i++)p+=pcm[i]**2;
  return p/(end-start);
 });
}

// SoundSpan.detect: retain one continuous event with a little context.
function span(pcm,ms){
 const n=pcm.length,full=[0,n],peak=Math.max(...ms);
 const floor=ms.slice().sort((a,b)=>a-b)[Math.floor(ms.length/5)];
 if(n<48000||peak<Math.max(1024,6*floor))return full;
 const threshold=Math.max(5*floor,.003*peak,1024);
 let start=0,end=0,best=-1,energy=0,first=0,last=-33;
 for(let i=0;i<ms.length;i++){
  if(ms[i]<threshold)continue;
  if(i-last>32){first=i;energy=0}
  energy+=ms[i]-floor;last=i;
  if(energy>best){best=energy;start=first;end=i}
 }
 if(best<0)return full;
 let a=Math.max(0,(start-3)*800),b=Math.min(n,(end+4)*800);
 if(b-a<32000){a=Math.max(0,Math.min(n-32000,Math.floor((a+b-32000)/2)));b=a+32000}
 return n-b+a<16000?full:[a,b];
}
function steady(pcm){
 const n=Math.floor(pcm.length/800),p=[],d=[];
 for(let j=0;j<n;j++){
  let s=0,q=0,t=0;
  for(let i=j*800;i<(j+1)*800;i++){
   s+=pcm[i];q+=pcm[i]**2;
   if(i%800)t+=(pcm[i]-pcm[i-1])**2;
  }
  p.push(Math.max(0,q/800-(s/800)**2));d.push(t/799);
 }
 function ratio(arr){
  arr.sort((a,b)=>a-b);
  return arr[Math.floor(.9*n)]/Math.max(1e-9,arr[Math.floor(.1*n)]);
 }
 const a=ratio(p),b=ratio(d);
 return (a<2&&b<1.5)||(a<4&&b<1.23);
}

// K-weighting and gated loudness for playback only, as in PlaybackLevel.kt.
function gain(pcm){
 function filter(b,c,d,e,f){
  let u=0,v=0;
  return x=>{const y=b*x+u;u=c*x-e*y+v;v=d*x-f*y;return y};
 }
 const shelf=filter(1.5111778995687646,-2.464889413360141,1.0416332735222955,-1.5390450962506403,.626966855981559);
 const high=filter(1,-2,1,-1.9850896689886883,.9851453206695515);
 const blocks=[],ring=new Float64Array(12800);
 let total=0,peak=0;
 for(let i=0;i<pcm.length;i++){
  const x=pcm[i]/32768,y=high(shelf(x)),pos=i%12800,start=i+1-12800;
  peak=Math.max(peak,Math.abs(x));total+=y*y-ring[pos];ring[pos]=y*y;
  if(start>=0&&(!(start%3200)||i===pcm.length-1)&&total/12800>=1.1725e-7)blocks.push(total/12800);
 }
 if(!blocks.length||!peak)return 1;
 const gate=.1*sum(blocks)/blocks.length,kept=blocks.filter(x=>x>=gate);
 const level=-.691+10*Math.log10(sum(kept)/kept.length);
 return Math.min(10**((-24-level)/20),15.848931924611133,.84/peak);
}

function distribution(values,total=10000){
 const weight=sum(values),exact=values.map(x=>x*total/weight),v=exact.map(Math.floor);
 const order=range(v.length,i=>i).sort((a,b)=>(exact[b]-v[b])-(exact[a]-v[a]));
 for(const i of order.slice(0,total-sum(v)))v[i]++;
 return v;
}
const N=1024,hann=range(N,i=>.5-.5*Math.cos(2*Math.PI*i/(N-1))),scale=2/sum(hann);
const real=range(512,i=>Math.cos(2*Math.PI*i/N)),imag=range(512,i=>-Math.sin(2*Math.PI*i/N));
const reverse=range(N,i=>parseInt(i.toString(2).padStart(10,'0').split('').reverse().join(''),2));
const band=range(513,i=>i<2?0:Math.min(24,1+Math.floor(3*Math.log2(i/2)+1e-9)));
const bins=range(48,i=>{
 const a=2*2**(i/6),b=2*2**((i+1)/6),lo=Math.ceil(a-1e-8),hi=Math.ceil(b-1e-8);
 return hi>lo?range(hi-lo,k=>k+lo):[Math.round(Math.sqrt(a*b))];
});
const colors=[0x0c1d2e,0x20365b,0x256381,0x1b9997,0x77ce9b,0xf9de74,0xfff9d5];
function fft(x,y){
 for(let w=2;w<=N;w*=2){
  for(let start=0;start<N;start+=w)for(let j=0;j<w/2;j++){
   const a=start+j,b=a+w/2,k=j*N/w;
   const t=real[k]*x[b]-imag[k]*y[b],u=real[k]*y[b]+imag[k]*x[b];
   x[b]=x[a]-t;y[b]=y[a]-u;x[a]+=t;y[a]+=u;
  }
 }
}
function analyze(pcm){
 const ms=power(pcm),peak=Math.max(...ms),levels=Array(12).fill(0);
 const frames=Math.ceil(pcm.length/400),width=Math.ceil(frames/2);
 const wave=new Int8Array(2*frames),grid=new Float64Array(width*48);
 const spectrum=Array(25).fill(0),shares=[0,0,0];
 const x=new Float64Array(N),y=new Float64Array(N),amps=new Float64Array(513);
 for(const v of ms)levels[Math.min(11,Math.max(0,12+Math.floor(2*Math.log10(Math.max(v/peak,1e-10)))))]++;
 for(let f=0;f<frames;f++){
  const center=f*400,samples=pcm.subarray(center,center+400);
  wave[2*f]=Math.round(Math.min(...samples)*127/32768);
  wave[2*f+1]=Math.round(Math.max(...samples)*127/32768);
  y.fill(0);
  for(let j=0;j<N;j++)x[reverse[j]]=(pcm[center+j-512]||0)*hann[j]/32768;
  fft(x,y);
  for(let k=0;k<=512;k++){
   const energy=(x[k]*x[k]+y[k]*y[k])*(k===0||k===512 ? .5 : 1);
   spectrum[band[k]]+=energy;shares[k<8?0:k<64?1:2]+=energy;
   amps[k]=Math.sqrt(energy)*scale;
  }
  for(let j=0;j<48;j++){
   const at=(47-j)*width+Math.floor(f/2);
   for(const k of bins[j])grid[at]=Math.max(grid[at],amps[k]);
  }
 }
 const pixels=new Uint8ClampedArray(grid.length*4);
 grid.forEach((v,i)=>{
  const value=Math.min(6,Math.max(0,(20*Math.log10(Math.max(v,1e-8))+85)*6/70));
  const k=Math.min(5,Math.floor(value));
  for(let j=0;j<3;j++){
   const shift=16-8*j,a=(colors[k]>>shift)&255,b=(colors[k+1]>>shift)&255;
   pixels[4*i+j]=Math.round(a+(b-a)*(value-k));
  }
  pixels[4*i+3]=255;
 });
 return {wave,width,pixels,shares:distribution(shares,100),profile:[distribution(spectrum),distribution(levels)]};
}

// YamSearch.kt uses a 33-tap decimator, then 0.975 s windows with a 0.48 s hop.
function prepare(pcm){
 const taps=range(33,i=>{
  const t=i-16;
  return (t?Math.sin(Math.PI*.47*t)/(Math.PI*t):.47)*(.5+.5*Math.cos(Math.PI*t/16));
 });
 const total=sum(taps),y=new Float64Array(Math.ceil(pcm.length/2));
 for(let k=0;k<33;k++)taps[k]/=total;
 for(let i=0;i<y.length;i++){
  for(let k=0;k<33;k++)y[i]+=(pcm[2*i+k-16]||0)*taps[k];
  y[i]/=32768;
 }
 const dc=sum(y)/y.length;
 let energy=0,peak=0;
 for(let i=0;i<y.length;i++){y[i]-=dc;energy+=y[i]**2;peak=Math.max(peak,Math.abs(y[i]))}
 const g=Math.min(.08/Math.max(1e-8,Math.sqrt(energy/y.length)),.97/Math.max(1e-8,peak));
 const samples=new Float32Array(Math.max(15600,y.length));
 for(let i=0;i<y.length;i++)samples[i]=y[i]*g;
 return samples;
}
async function encode(pcm,model,Tensor){
 const samples=prepare(pcm),last=samples.length-15600,acc=new Int32Array(1024);
 for(let start=0;;start=Math.min(last,start+7680)){
  const input=new Tensor(samples.slice(start,start+15600),[15600]);
  let out;
  try{
   [out]=await model.run(input);
   const v=await out.data();
   if(!(v instanceof Int8Array)||v.length!==1024)throw Error('YAMNet output');
   for(let i=0;i<1024;i++)acc[i]+=v[i]+128;
  }finally{out?.delete();input.delete()}
  if(start===last)break;
 }
 const peak=Math.max(...acc);
 if(!peak)throw Error('Empty embedding');
 return Uint8ClampedArray.from(acc,v=>v*255/peak);
}
function cosine(q,db){
 const xx=q.reduce((s,x)=>s+x*x,0);
 const values=new Float64Array(db.length/1024);
 for(let i=0;i<values.length;i++){
  let dot=0,yy=0;
  for(let j=0;j<1024;j++){
   const y=db[1024*i+j];yy+=y*y;dot+=q[j]*y;
  }
  if(!yy)throw Error('Missing feature');
  values[i]=dot/Math.sqrt(xx*yy);
 }
 return values;
}
async function features(file,size){
 const response=await fetch(file);
 if(!response.ok)throw Error(file);
 const data=new Uint8Array(await response.arrayBuffer());
 if(data.length!==1024*size)throw Error('Feature count');
 return data;
}
async function engine(){
 const {loadLiteRt,loadAndCompile,Tensor}=await import('./litert/core.js');
 await loadLiteRt(new URL('./',self.location.href).href);
 const model=await loadAndCompile('yamnet-embedding.tflite',{accelerator:'wasm'});
 return {Tensor,model};
}
let resources;
self.onmessage=async({data:{pcm,full,size}})=>{
 try{
  if(pcm.length<16000||pcm.length>160000)return postMessage({error:'0.5秒以上録音してください。'});
  const ms=power(pcm);
  let lo=32767,hi=-32768;
  for(const x of pcm){lo=Math.min(lo,x);hi=Math.max(hi,x)}
  if(hi-lo<64||Math.max(...ms)<1024)return postMessage({error:'音が小さすぎます。マイクを音に近づけて録り直してください。'});
  const bounds=span(pcm,ms),part=full?pcm:pcm.subarray(...bounds);
  const graph=analyze(part);
  postMessage({graph,bounds,steady:steady(part),gain:gain(part)});
  resources??=Promise.all([engine(),features('yamnet-u8.bin',size),features('yamnet-pink8.bin',size).catch(()=>null)]);
  const [{Tensor,model},db,noisy]=await resources;
  const query=await encode(part,model,Tensor);
  const raw=cosine(query,db),noise=noisy?cosine(query,noisy).map((v,i)=>Math.max(v,raw[i])):null;
  postMessage({raw,noise});
 }catch(e){
  resources=null;
  postMessage({fallback:true});
 }
};
