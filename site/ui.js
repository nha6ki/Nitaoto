const symbols={
 mic:'M8 5a4 4 0 0 1 8 0v7a4 4 0 0 1-8 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v4m-4 0h8',
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 play:'M6 4v16l14-8Z',stop:'M5 5h14v14H5Z',pause:'M5 4h5v16H5zM14 4h5v16h-5z',
 listen:'M3 16v-4a9 9 0 0 1 18 0v4M3 14a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2ZM21 14a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2Z',
 search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0ZM16 16l5.5 5.5',
 auto:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM12 2v20A10 10 0 0 0 12 2Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5 20 20m0-16-1.5 1.5M4 20l1.5-1.5',
 moon:'M20.5 15.4A9.5 9.5 0 0 1 8.6 3.5a9.5 9.5 0 1 0 11.9 11.9Z',
 star:'m12 2 3.2 6.4 7 1-5.1 5 1.2 7L12 18l-6.3 3.4 1.2-7-5.1-5 7-1Z',
 history:'M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v6l4 2',
 tune:'M3 7h5m4 0h9M3 17h9m4 0h5M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M16 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 audio:'M2 10v4m4-9v14m4-17v20m4-15v10m4-13v16m4-10v4',
 close:'M6 6l12 12M6 18 18 6',down:'m6 9 6 6 6-6',check:'m4 12 5 5L20 6',
 plus:'M4 12h16M12 4v16',list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
 volume:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14'
};
function icon(k,filled=false){
 return '<svg class="ico" viewBox="0 0 24 24" fill="'+(filled||['play','pause','stop'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+symbols[k]+'"/></svg>'
}
function activate(n){
 document.querySelectorAll('.bar nav a').forEach((a,i)=>i===n?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
}
(()=>{
 const h=document.querySelector('.bar');
 const skip=document.createElement('a');
 skip.href='#main';skip.className='skip';skip.textContent='本文へ移動';
 skip.onclick=e=>{e.preventDefault();document.querySelector('main').focus()};
 h.before(skip);
 h.innerHTML='<a class="brand" href="./" aria-label="Nitaoto ホーム"><svg width="36" height="36" viewBox="0 0 38 36" aria-hidden="true"><g stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M3 15v6M9 8v20M15 3v30M21 12v12"/><path d="M27 7v22M33 14v8" stroke="#e48953"/></g></svg>Nitaoto</a><nav aria-label="メインメニュー">'+
 ['ホーム','聴き比べ','音の一覧'].map((v,i)=>'<a href="'+['./','listen.html','sounds.html'][i]+'">'+icon(['home','listen','list'][i])+v+'</a>').join('')+
 '</nav><div class="preferences"><button class="language" type="button"></button><div class="themebox"><button id="theme" aria-expanded="false" aria-controls="modes"></button><div id="modes" hidden></div></div></div>';
 activate(Number(document.body.dataset.page));
 document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon))),{once:true})
})();
