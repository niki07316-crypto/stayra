(()=>{
 const header=document.querySelector('.mast .frame,#site-nav');
 const links=[
 ['/', 'search','Поиск'],['/search?favs=1&people=1','heart','Избранное'],
 ['/hub#stays','briefcase','Поездки'],['/hub#messages','mail','Сообщения'],['/account','user','Профиль']
 ];
 const nav=document.createElement('nav');
 nav.className='journey';nav.setAttribute('aria-label','Главные разделы');
 nav.innerHTML=links.map(([href,icon,label])=>`<a href="${href}"><i data-lucide="${icon}"></i><span>${label}</span></a>`).join('');
 const groups=[
  ['Путешествия',[['stays','briefcase','Мои поездки'],['saved','heart','Избранное','/search?favs=1&people=1']]],
  ['Моё жильё',[['today','calendar-days','Сегодня'],['incoming','inbox','Заявки гостей'],['manage','house','Объекты и календарь']]],
  ['Общение',[['messages','mail','Сообщения'],['notices','bell','Уведомления'],['help','circle-question-mark','Помощь']]],
  ['Управление',[['review','shield-check','Модерация'],['finance','wallet','Финансы']]],
  ['Аккаунт',[['profile','user','Мой профиль','/account']]]
 ];
 const hostLink=document.createElement('a');
 hostLink.className='host-door';hostLink.href='/hub#manage';hostLink.textContent='Сдать жильё';
 header.append(hostLink);
 function mark(){
  const section=location.hash.slice(1).split('/')[0];
  const house=['today','incoming','manage'].includes(section);
  const i=house?-1:location.pathname.includes('account')?4:section==='messages'?3:section==='stays'?2:
    ['notices','help','review','finance','claim'].includes(section)?4:
    new URLSearchParams(location.search).get('favs')==='1'?1:
    /\/(terms|details)(\.html)?$/.test(location.pathname)?-1:0;
  [...nav.children].forEach((a,n)=>n===i?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(house)hostLink.setAttribute('aria-current','page');else hostLink.removeAttribute('aria-current');
 }
 let hosting=false;
 function mode(host){
  hosting=host;
  renderFooter();
  hostLink.href=host?'/hub#today':'/hub#manage';
  hostLink.textContent=host?'Моё жильё':'Сдать жильё';
  mark()
 }
 window.journeySections=(host,moderator=false,finance=false,current='',counts={})=>groups.map(([label,items])=>{
  if(current==='profile'&&items[0][0]==='profile')return '';
  const entries=items.filter(([k])=>k==='review'?moderator:k==='finance'?finance:
   !host&&['incoming','today'].includes(k)?k===current:true);
  if(!entries.length)return '';
  return '<div class="rail-group"><span class="rail-label">'+(!host&&label==='Моё жильё'?'Для хозяев':label)+'</span>'+entries.map(([key,icon,title,path])=>{
   const url=path||(location.pathname.includes('account')?'/hub':'')+'#'+key;
   return '<a href="'+url+'" '+(current===key?'aria-current="page"':'')+'><i aria-hidden="true" data-lucide="'+icon+'"></i>'+(!host&&key==='manage'?'Сдать жильё':title)+(Number(counts[key])>0?'<span class="counter">'+Number(counts[key])+'</span>':'')+'</a>'
  }).join('')+'</div>'
 }).join('');
 document.addEventListener('DOMContentLoaded',renderFooter);
 function renderFooter(){
  const footer=document.querySelector('.journey-footer');
  if(!footer)return;
  footer.innerHTML=[
   ['Найти жильё',[['/','Поиск'],['/cities','Города России'],[links[1][0],'Избранное']]],
   ['Путешествия',[['/hub#stays','Мои поездки'],['/hub#messages','Сообщения'],['/hub#help','Помощь']]],
   ['Хозяевам',hosting?[['/hub#manage','Объекты и календарь'],['/hub#incoming','Заявки гостей'],['/hub#today','Сегодня']]:[['/hub#manage','Сдать жильё'],['/terms#rates','Тарифы и оплата']]],
   ['Простория',[['/account','Мой профиль'],['/details','Контакты и реквизиты'],['/terms','Пользовательское соглашение']]]
  ].map(([label,items])=>'<div><b>'+label+'</b>'+items.map(([url,title])=>'<a href="'+url+'">'+title+'</a>').join('')+'</div>').join('');
 }
 window.journeyMode=mode;
 addEventListener('hashchange',mark);
 header.insertBefore(nav,hostLink);window.lucide?.createIcons();mark();
 if(header.closest('.mast')){
  Saved.ready.then(async()=>{
   try{
    if(!Saved.account())return;
    if(['host','guest'].includes(window.savedProfileMode)){mode(window.savedProfileMode==='host');return}
    const r=await fetch('https://api.stayra.ru/',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:'{"action":"me"}',signal:AbortSignal.timeout(8000)});
    mode((await r.json()).user?.mode==='host')
   }catch{}
  })
 }
})();
