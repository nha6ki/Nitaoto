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
 panel.innerHTML='<span>類似度</span><span class="vScale" aria-hidden="true"><i></i></span><span class="vTotal" aria-live="polite"></span>';
 root.prepend(panel);
 function scorePair(total){
   panel.querySelector('.vTotal').textContent=points(total)+' / 100';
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
     html+='<div class="vTrack"><b>'+letter+'</b>'+(spec?'<div class="vFreq"><span>16k</span><span>1k</span><span>62.5 Hz</span></div>':'')+
      '<div class="vPlot" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0" aria-label="'+letter+(language.en?' ':'の')+tr(tabs[selected])+(language.en?', ':'、')+duration.toFixed(2)+tr('秒')+'"><div class="vData" style="width:'+pct+'%">'+
      (spec?'<div class="vMain"><img alt="" src="data:image/png;base64,'+image+'"></div><div class="vSub"><img alt="" src="data:image/png;base64,'+image+'"></div>':trace(wave))+
      '</div><i class="vPlay" hidden></i><i class="vMark" hidden></i></div></div>'
   });
   html+='<div class="vTicks">'+[0,1,2,3,4,5].map(n=>'<span style="left:'+n*20+'%">'+n+(n===5?tr('秒'):'')+'</span>').join('')+'</div></div>';
   body.innerHTML=html;
   const legend=language.en
    ? '<span class="vLegend">Soft<i></i>Loud</span>Higher frequencies are at the top. Brighter colors show stronger signals. The strip below shows frequencies under 62.5 Hz.'
    : '<span class="vLegend">弱<i></i>強</span>上ほど高く、明るいほど強い成分です。下の帯は62.5 Hz未満です。';
   help.innerHTML=(spec?legend:tr('波形の振れ幅は音の強さを表します。'))+'<span class="vReadout"></span>';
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
   label.hidden=probe===null;
   label.textContent=probe===null?'':(probe*5).toFixed(2)+tr('秒 · 同じ位置を押すと線が消えます。');
   body.querySelectorAll('.vPlot').forEach(p=>{
     p.setAttribute('aria-valuenow',((probe??0)*5).toFixed(2));
     p.setAttribute('aria-valuetext',probe===null?tr('位置を選んでいません。左右の矢印キーで移動できます。'):(probe*5).toFixed(2)+tr('秒。Deleteキーで線を消せます。'))
   });
   body.querySelectorAll('.vMark').forEach(el=>{el.hidden=probe===null;el.style.left='min('+100*probe+'%, calc(100% - 2px))'})
 }
 function drawBands(){
   const bars=[tr('低音'),tr('中音'),tr('高音')].map((title,j)=>{
     const columns=records.map((r,i)=>{
       if(!r[2])return '<div class="vBar">'+'AB'[i]+' —</div>';
       const v=r[2][j];return '<div class="vBar"><b>'+'AB'[i]+'</b><div><i style="width:'+v+'%"></i></div><strong>'+v+'%</strong></div>'
     }).join('');
     return '<section class="vGroup"><h3>'+title+'</h3>'+columns+'</section>'
   });
   body.innerHTML='<div class="vBands">'+bars.join('')+'</div>';
   help.textContent=tr('音のエネルギーを3つの音域に分けて示します。低音は250 Hz未満、中音は250 Hz以上かつ2 kHz未満、高音は2 kHz以上です。')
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
 const chunks=new Map(),hashes=__PLOTS__;
 let request=0;
 function fetchTrace(id){
   const key=id.slice(-2).padStart(2,'0');
   if(!chunks.has(key)){
     const task=checkedBytes(pack+'/plots/'+key+'.json',hashes[key]).then(bytes=>{
       return JSON.parse(new TextDecoder().decode(bytes));
     }).catch(err=>{chunks.delete(key);throw err});
     chunks.set(key,task);
     if(chunks.size>12)chunks.delete(chunks.keys().next().value)
   }
   return chunks.get(key).then(t=>{
     if(!t[id]){chunks.delete(key);throw Error('Missing recording')}
     return t[id]
   })
 }
 async function pair(a,b,recording=null){
   const token=++request;
   watch(null,-1);probe=null;records=[];
   for(const el of [panel,choices,body,help])el.hidden=true;
   loading.hidden=false;
   loading.textContent=tr('グラフを読み込んでいます…');
   try{
     const [first,second,total]=await Promise.all([recording||fetchTrace(a),fetchTrace(b),recording?null:soundSearch.score(a,b)]);
     if(token!==request)return;
     records=[first,second];loading.hidden=true;
     for(const el of [panel,choices,body,help])el.hidden=false;
     panel.hidden=!!recording;
     if(!recording)scorePair(total);
     render();cursor()
   }catch(err){
     if(token!==request)return;
     loading.textContent=tr('比較データを読み込めませんでした。再試行しても直らない場合はページを再読み込みしてください。');
     const retry=document.createElement('button');retry.textContent=tr('再読み込み');
     retry.onclick=()=>pair(a,b,recording);loading.append(retry)
   }
 }
 function clear(){
   request++;watch(null,-1);records=[];selected=0;probe=null;
   body.replaceChildren();help.replaceChildren();loading.replaceChildren();
 }
 document.addEventListener('languagechange',()=>{
   if(!loading.hidden&&loading.firstChild){
     const retry=loading.querySelector('button');
     loading.firstChild.data=retry?tr('比較データを読み込めませんでした。再試行しても直らない場合はページを再読み込みしてください。'):tr('グラフを読み込んでいます…');
     if(retry)retry.textContent=tr('再読み込み');
   }
   render();
 });
 return {pair,watch,clear}
})();
