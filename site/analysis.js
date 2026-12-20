// One worker per recording. PCM, features and inference buffers die with it.
'use strict';
importScripts('features.js');
function to32(s) {
  const rate=s.rate, n=s.count, input=s.buffer;
  if(!Number.isFinite(rate)||rate<=0||n<1||n>input.length||n>rate*5) throw RangeError("invalid rate or length");
  const ratio=rate/32000, length=Math.round(n*32000/rate);
  const pcm=x=>Math.max(-32768,Math.min(32767,Math.round(x*32768)));
  if(rate===32000) return Int16Array.from(input.subarray(0,n),pcm);
  const radius=Math.max(16,Math.ceil(rate/3000)), taps=2*radius;
  const cutoff=ratio>1 ? .96/ratio : 1;
  const kernels=Array.from({length:321},(_,phase)=>{
    let total=0;
    const h=Float64Array.from({length:taps},(_,k)=>{
      const t=k-radius+1-phase/320;
      const value=(t===0?cutoff:Math.sin(Math.PI*cutoff*t)/(Math.PI*t))*(.5+.5*Math.cos(Math.PI*t/radius));
      total+=value;return value;
    });
    for(let i=0;i<h.length;i++)h[i]/=total;
    return h;
  });
  const out=new Int16Array(length);
  for(let i=0;i<length;i++){
    const p=i*ratio, base=Math.floor(p), start=base-radius+1;
    const h=kernels[Math.round((p-base)*320)];
    let sum=0;
    for(let k=Math.max(0,-start);k<Math.min(taps,n-start);k++)sum+=input[start+k]*h[k];
    out[i]=pcm(sum);
  }
  return out;
}

const range=(size,fn)=>Array.from({length:size},(_,i)=>fn(i));
const sum=a=>a.reduce((x,y)=>x+y,0);
function power(pcm){
 return range(Math.ceil(pcm.length/800),j=>{
  const end=Math.min(pcm.length,(j+1)*800);
  let s=0,p=0;
  for(let i=end-800;i<end;i++){s+=pcm[i];p+=pcm[i]**2}
  return Math.max(0,p/800-(s/800)**2);
 });
}

// SoundSpan.detect: retain one continuous event with a little context.
function span(pcm,ms){
 const n=pcm.length,full=[0,n];
 const floor=ms.slice().sort((a,b)=>a-b)[Math.floor(ms.length/5)];
 if(n<48000)return full;
 const threshold=Math.max(5*floor,1024);
 let start=0,end=0,best=-1,energy=0,first=0,last=-33;
 for(let i=0;i<ms.length;i++){
  if(ms[i]<threshold)continue;
  if(i-last>20){first=i;energy=0}
  energy+=(ms[i]-floor)*Math.min(1,(n-i*800)/800);last=i;
  if(energy>best){best=energy;start=first;end=i}
 }
 if(best<0)return full;
 let a=Math.max(0,(start-3)*800),b=Math.min(n,(end+4)*800);
 if(b-a<32000){a=Math.max(0,Math.min(n-32000,Math.floor((a+b-32000)/2)));b=a+32000}
 return n-b+a<16000?full:[a,b];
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

function distribution(values,total){
 if(!sum(values))return null;
 const weight=sum(values),exact=values.map(x=>x*total/weight),v=exact.map(Math.floor);
 const order=range(v.length,i=>i).sort((a,b)=>(exact[b]-v[b])-(exact[a]-v[a]));
 for(const i of order.slice(0,total-sum(v)))v[i]++;
 return v;
}
const N=1024,hann=range(N,i=>.5-.5*Math.cos(2*Math.PI*i/(N-1))),scale=2/sum(hann);
const real=range(512,i=>Math.cos(2*Math.PI*i/N)),imag=range(512,i=>-Math.sin(2*Math.PI*i/N));
const reverse=range(N,i=>parseInt(i.toString(2).padStart(10,'0').split('').reverse().join(''),2));
const bins=range(48,i=>{
 const a=2*2**(i/6),b=2*2**((i+1)/6),lo=Math.ceil(a-1e-8),hi=Math.ceil(b-1e-8);
 return hi>lo?range(hi-lo,k=>k+lo):[Math.round(Math.sqrt(a*b))];
});
bins[47].push(512);
bins.push([0,1]);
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
 const mean=sum(pcm)/pcm.length;
 const frames=Math.ceil(pcm.length/400),width=Math.ceil(frames/2);
 const wave=new Int8Array(2*frames),grid=new Float64Array(width*49);
 const shares=[0,0,0];
 const x=new Float64Array(N),y=new Float64Array(N),amps=new Float64Array(513);
 for(let f=0;f<frames;f++){
  const center=f*400,samples=pcm.subarray(center,center+400);
  wave[2*f]=Math.round(Math.min(...samples)*127/32768);
  wave[2*f+1]=Math.round(Math.max(...samples)*127/32768);
  y.fill(0);
  for(let j=0;j<N;j++)x[reverse[j]]=((pcm[center+j-512]??mean)-mean)*hann[j]/32768;
  fft(x,y);
  for(let k=0;k<=512;k++){
   const energy=(x[k]*x[k]+y[k]*y[k])*(k===0||k===512 ? .5 : 1);
   shares[k<8?0:k<64?1:2]+=energy;
   amps[k]=Math.sqrt(energy)*scale*(k===0||k===512?Math.SQRT1_2:1);
  }
  for(let j=0;j<49;j++){
   const at=(j===48?48:47-j)*width+Math.floor(f/2);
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
 return {wave,width,pixels,shares:distribution(shares,100)};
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
async function engine(){
 const {loadLiteRt,loadAndCompile,Tensor}=await import('./litert/core.js');
 await loadLiteRt(new URL('./',self.location.href).href);
 const bytes=await checkedBytes('yamnet-embedding.tflite','__MODEL__');
 const model=await loadAndCompile(bytes,{accelerator:'wasm'});
 return {Tensor,model};
}
self.onmessage=async({data})=>{
 try{
  if(data.input){
   const pcm=to32(data.input);
   if(pcm.length<16000||pcm.length>160000)throw Error('Length');
   const ms=power(pcm);
   if(Math.max(...ms)<1024)return postMessage({quiet:true});
   postMessage({pcm,bounds:span(pcm,ms),gain:gain(pcm)},[pcm.buffer]);
   return;
  }
  const {pcm,size}=data;
  const graph=analyze(pcm);
  const [{Tensor,model},db]=await Promise.all([engine(),checkedBytes('yamnet-u8.bin','__INDEX__')]);
  if(db.length!==size*1024)throw Error('Index length');
  const q=await encode(pcm,model,Tensor);
  const values=Float64Array.from({length:size},(_,i)=>similarity(q,db,1024*i));
  postMessage({graph,values,gain:gain(pcm)});
 }catch{postMessage({failed:true})}
};
