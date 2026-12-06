const grooves=document.getElementById('grooves');
for(let i=0;i<32;i++){
 const p=document.createElementNS('http://www.w3.org/2000/svg','path'),a=i*3.7;
 p.setAttribute('d',i<16?'M0 '+(276+a)+' C245 '+(179+a)+' 330 '+(427-a)+' 690 '+(224+a):'M0 '+(308+a/2)+' C310 '+(448-a)+' 420 '+(116+1.8*a)+' 680 '+(342-a));
 p.setAttribute('stroke',i<16?'#9ee5c3':'#ffc39c');p.setAttribute('opacity','.64');grooves.append(p)
}
function progress(){
 const action=document.querySelector('#resume span');
 try{
  const v=JSON.parse(sessionStorage.getItem('nt-set-v1'));
  const resume=v&&(!v.ids||v.ids.every(id=>id===null||shelf.available(id)))&&(v.index>0||v.ids)&&v.index>=0&&v.index<6;
  action.textContent=resume?'続きから聴く':'聴き比べを始める';
 }catch{}
 for(const k of ['saved','recent'])document.getElementById(k+'Count').textContent=shelf.data[k].length;
}
progress();window.addEventListener('pageshow',progress)
