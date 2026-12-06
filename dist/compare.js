const comparison=(()=>{
 const root=document.getElementById('comparison');
 const tabs=['波形','スペクトログラム','音域の割合'];
 root.innerHTML='<div class="vChoices" role="group" aria-label="グラフの種類"></div><div class="vBody"></div><div class="vHelp"></div>';
 const choices=root.firstElementChild,body=choices.nextElementSibling,help=body.nextElementSibling;
 const loading=document.createElement('div');
 loading.className='muted';loading.setAttribute('role','status');
 root.append(loading);loading.hidden=true;
 const panel=document.createElement('div');
 panel.className='vScore';
 panel.innerHTML='<span>音の類似度</span><span class="vScale" aria-hidden="true"><i></i></span><span class="vTotal" aria-live="polite"></span>';
 root.prepend(panel);
 // Shared by the score display and the fixed-A shuffle.
 function similarity(left,right){
   const overlap=(a,b)=>Math.round(a.reduce((sum,n,j)=>sum+Math.min(n,b[j]),0)/100);
   return Math.round((overlap(left[0],right[0])+overlap(left[1],right[1]))/2)
 }
 function scorePair(){
   const total=similarity(records[0].slice(4),records[1].slice(4));
   panel.querySelector('.vTotal').textContent=total+' / 100';
   panel.querySelector('.vScale i').style.width=total+'%';
 }
 let selected=0,records=[],frame=0,playing=null,active=-1,probe=null;
 tabs.forEach((label,i)=>{
   const b=document.createElement('button');b.textContent=label;b.type='button';
   b.onclick=()=>{selected=i;render()};choices.append(b)
 });
 function trace(encoded){
   const values=Int8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
   let path='';
   for(let i=0;i<values.length;i+=2)path+='M'+(i/2+.5)+' '+(127-values[i+1])+'V'+(127-values[i]);
   return '<svg viewBox="0 0 '+values.length/2+' 254" preserveAspectRatio="none" aria-hidden="true"><path d="'+path+'" stroke="currentColor" stroke-width="1.12"/></svg>'
 }
 function drawTime(){
   const spec=selected===1;
   let html='<div class="vPanel'+(spec?' vSpec':'')+'">';
   records.forEach(([samples,wave,bands,image],i)=>{
     const duration=samples/32000,letter='AB'[i],pct=duration*20;
     html+='<div class="vTrack"><b>'+letter+'</b>'+(spec?'<div class="vFreq"><span>16k</span><span>1k</span><span>63 Hz</span></div>':'')+
      '<div class="vPlot" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0" aria-label="'+letter+'の'+tabs[selected]+'、'+duration.toFixed(2)+'秒"><div class="vData" style="width:'+pct+'%">'+
      (spec?'<img alt="" src="data:image/png;base64,'+image+'">':trace(wave))+
      '</div><i class="vPlay" hidden></i><i class="vMark" hidden></i></div></div>'
   });
   html+='<div class="vTicks">'+[0,1,2,3,4,5].map(n=>'<span style="left:'+n*20+'%">'+n+(n===5?'秒':'')+'</span>').join('')+'</div></div>';
   body.innerHTML=html;
   help.innerHTML=(spec?'<span class="vLegend">弱<i></i>強</span>上ほど高い音を示し、強い音ほど明るく映ります。':'波形の振れ幅は音の強さを表します。')+'<span class="vReadout">グラフを押して同じ時刻を比較</span>';
   for(const plot of body.querySelectorAll('.vPlot')){
     plot.onkeydown=e=>{
       if(!['ArrowLeft','ArrowRight','Home','End','Delete','Backspace'].includes(e.key))return;
       e.preventDefault();
       if(e.key==='Home')probe=0;
       else if(e.key==='End')probe=1;
       else if(e.key==='Delete'||e.key==='Backspace')probe=null;
       else probe=Math.max(0,Math.min(1,(probe??0)+(e.key==='ArrowRight'?.02:-.02)));
       mark()
     };
     plot.onclick=e=>{
       const rect=plot.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
       probe=probe!==null&&Math.abs(probe-x)<.014?null:x;mark()
     }
   }
   mark();cursor()
 }
 function mark(){
   const label=help.querySelector('.vReadout');
   if(!label)return;
   label.textContent=probe===null?'グラフを押して同じ時刻を比較':(probe*5).toFixed(2)+'秒 · 同じ位置を押すと線が消えます';
   body.querySelectorAll('.vPlot').forEach(p=>{
     p.setAttribute('aria-valuenow',((probe??0)*5).toFixed(2));
     p.setAttribute('aria-valuetext',probe===null?'位置を選んでいません。左右の矢印キーで移動できます。':(probe*5).toFixed(2)+'秒。Deleteキーで線を消せます。')
   });
   body.querySelectorAll('.vMark').forEach(el=>{el.hidden=probe===null;el.style.left='min('+100*probe+'%, calc(100% - 2px))'})
 }
 function drawBands(){
   const bars=['低音','中音','高音'].map((title,j)=>{
     const columns=records.map((r,i)=>{
       const v=r[2][j];return '<div class="vBar"><b>'+'AB'[i]+'</b><div><i style="width:'+v+'%"></i></div><strong>'+v+'%</strong></div>'
     }).join('');
     return '<section class="vGroup"><h3>'+title+'</h3>'+columns+'</section>'
   });
   body.innerHTML='<div class="vBands">'+bars.join('')+'</div>';
   help.textContent='音のエネルギーを3つの音域に分けて示します。低音は250 Hz未満、中音は250 Hz以上かつ2 kHz未満、高音は2 kHz以上です。'
 }
 function render(){
   if(!records.length)return;
   [...choices.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(selected===i)));
   if(selected===2)drawBands();else drawTime()
 }
 function cursor(){
   body.querySelectorAll('.vPlay').forEach((el,i)=>{
     el.hidden=!playing||i!==active;
     if(!el.hidden)el.style.left=Math.min(100,playing.currentTime*20)+'%'
   })
 }
 function watch(audio,i){
   cancelAnimationFrame(frame);playing=audio;active=i;
   function tick(){cursor();if(playing&&!playing.ended)frame=requestAnimationFrame(tick)}
   tick()
 }
 // Fetch only the two relevant chunks. Ignore a response after another pair was picked.
 const chunks=new Map();
 let request=0;
 function fetchTrace(id){
   const key=id.slice(-2).padStart(2,'0');
   if(!chunks.has(key)){
     const task=fetch('plots/'+key+'.json').then(res=>{
       if(!res.ok)throw Error(res.status);
       return res.json();
     }).catch(err=>{chunks.delete(key);throw err});
     chunks.set(key,task);
     if(chunks.size>12)chunks.delete(chunks.keys().next().value)
   }
   return chunks.get(key).then(t=>{
     if(!t[id]){chunks.delete(key);throw Error('Missing recording')}
     return t[id]
   })
 }
 async function pair(a,b){
   const token=++request;
   watch(null,-1);probe=null;records=[];
   for(const el of [panel,choices,body,help])el.hidden=true;
   loading.hidden=false;
   loading.textContent='グラフを読み込んでいます…';
   try{
     const next=await Promise.all([fetchTrace(a),fetchTrace(b)]);
     if(token!==request)return;
     records=next;loading.hidden=true;
     for(const el of [panel,choices,body,help])el.hidden=false;
     scorePair();render();cursor()
   }catch(err){
     if(token!==request)return;
     loading.textContent='グラフを読み込めませんでした。';
     const retry=document.createElement('button');retry.textContent='再読み込み';
     retry.onclick=()=>pair(a,b);loading.append(retry)
   }
 }
 return {pair,watch,similarity}
})();
