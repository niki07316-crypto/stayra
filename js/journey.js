(()=>{
 const header=document.querySelector('.mast .frame,#site-nav');
 const links=[
 ['/', 'search','Поиск'],['/search?favs=1&people=1','heart','Избранное'],
 ['/hub#stays','briefcase','Поездки'],['/hub#messages','mail','Сообщения'],['/account','user','Профиль']
 ];
 const nav=document.createElement('nav');
 nav.className='journey';nav.setAttribute('aria-label','Главные разделы');
 nav.innerHTML=links.map(([href,icon,label])=>`<a href="${href}"><i data-lucide="${icon}"></i><span>${label}</span></a>`).join('');
 const personal=nav.children[2];
 function mark(){
  const section=location.hash.slice(1).split('/')[0];
  const i=location.pathname.includes('account')?4:section==='messages'?3:['today','stays','incoming','manage'].includes(section)?2:Saved.mode==='favs'?1:0;
  [...nav.children].forEach((a,n)=>n===i?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 }
 function mode(host){
  personal.href=host?'/hub#today':'/hub#stays';
  personal.querySelector('span').textContent=host?'Сегодня':'Поездки';
  mark()
 }
 window.journeyMode=mode;
 addEventListener('hashchange',mark);
 header.append(nav);window.lucide?.createIcons();mark();
 if(header.closest('.mast')){
  Saved.ready.then(async()=>{
   try{
    if(!Saved.account())return;
    const r=await fetch('https://api.stayra.ru/',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:'{"action":"me"}',signal:AbortSignal.timeout(8000)});
    mode((await r.json()).user?.mode==='host')
   }catch{}
  })
 }
})();
