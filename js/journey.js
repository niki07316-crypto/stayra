(()=>{
// Recover once when a cached document references a newer script.
if(!window.Prostoria){
 if(!window.routeRecovery){
  window.routeRecovery=true;
  const url=new URL(location.href);
  if(!url.searchParams.has('_ui')){
   url.searchParams.set('_ui','11');location.replace(url.href)
  }else{
   const hint=document.createElement('a');hint.href=url.href;
   hint.textContent='Не удалось загрузить страницу. Проверить подключение и повторить';
   (document.body||document.documentElement).prepend(hint)
  }
 }
 return
}

 const header=document.querySelector('.mast .frame,#site-nav');
 const skip=document.createElement('a');
 skip.className='skip-main';skip.href='#main';skip.textContent='К содержанию';
 skip.onclick=event=>{
  const main=document.querySelector('main')||document.getElementById('panel');
  event.preventDefault();
  if(main){main.tabIndex=-1;main.focus({preventScroll:true});main.scrollIntoView({block:'start'})}
 };
 document.body.prepend(skip);
 const paths=Prostoria.paths;
 const links=[
 [paths.search, 'search','Поиск'],[paths.saved,'heart','Избранное'],
 [paths.stays,'briefcase','Поездки'],[paths.messages,'mail','Сообщения'],[paths.profile,'user','Профиль']
 ];
 const nav=document.createElement('nav');
 nav.className='journey';nav.setAttribute('aria-label','Главные разделы');
 nav.innerHTML=links.map(([href,icon,label])=>`<a href="${href}"><i data-lucide="${icon}"></i><span>${label}</span></a>`).join('');
 const groups=[
  ['Путешествия',[['stays','briefcase','Мои поездки'],['saved','heart','Избранное',paths.saved]]],
  ['Моё жильё',[['today','calendar-days','Сегодня'],['incoming','inbox','Заявки гостей'],['manage','house','Объекты и календарь']]],
  ['Общение',[['messages','mail','Сообщения'],['notices','bell','Уведомления'],['help','circle-question-mark','Помощь']]],
  ['Управление',[['review','shield-check','Модерация'],['finance','wallet','Финансы']]],
  ['Аккаунт',[['profile','user','Мой профиль',paths.profile]]]
 ];
 const hostLink=document.createElement('a');
 hostLink.className='host-door';hostLink.href=paths.manage;hostLink.textContent='Сдать жильё';
 header.append(hostLink);
 const workLinks=[[paths.today,'calendar-days','Сегодня'],[paths.incoming,'inbox','Заявки'],[paths.manage,'house','Объекты'],...links.slice(3)];
 const areas=document.createElement('nav');
 areas.className='areas';areas.setAttribute('aria-label','Переключить раздел Простории');
 areas.innerHTML='<a href="/" aria-label="Ищу жильё">Ищу жильё</a><a href="/hub#today" aria-label="Я хозяин">Я хозяин</a>';
 hostLink.after(areas);areas.hidden=true;
 const memory='prostoria.areas';
 const allowed='city start finish people low high kind rooms beds bedCount pets children ac kitchen lift parking washer wifi favs recent folder home sort map'.split(' ');
 function destination(raw){
  if(typeof raw!=='string')return '/';
  try{
   const u=new URL(raw,location.origin);
   if(u.origin!==location.origin)return '/';
   if(u.pathname==='/hub'&&u.hash==='#catalog'&&/^[1-9]\d{0,8}$/.test(u.searchParams.get('home'))){
    const params=new URLSearchParams();
    for(const k of allowed)if(u.searchParams.has(k))params.set(k,u.searchParams.get(k));
    return '/hub?'+params+'#catalog'
   }
   if(u.pathname==='/hub'&&/^#stays(\/\d+)?$/.test(u.hash))return '/hub'+u.hash;
   if(!/^\/(search|cities|kazan|home-\d+)?$/.test(u.pathname))return '/';
   const q=new URLSearchParams();
   for(const k of allowed)if(u.searchParams.has(k))q.set(k,u.searchParams.get(k));
   return u.pathname+(q.size?'?'+q:'')
  }catch{return '/'}
 }
 // Only restore the last listing on an explicit switch, never on a direct link.
 document.addEventListener('click',ev=>{
  if(!hosting||ev.defaultPrevented)return;
  try{
   const m=JSON.parse(sessionStorage.getItem(memory)||'{}');
   const article=ev.target.closest('article[id^="home-"]');
   if(location.hash==='#manage'&&article&&/^home-\d+$/.test(article.id)){
    m.lastHome=article.id;
    sessionStorage.setItem(memory,JSON.stringify(m))
   }
   const link=ev.target.closest('a');
   if(link===areas.children[1]&&link.getAttribute('href')===paths.manage&&/^home-\d+$/.test(m.lastHome)){
    link.href='/hub?resumeHome='+m.lastHome.slice(5)+'#manage'
   }
  }catch{}
 });
 let working=false;
 function area(section,house){
  areas.hidden=false;hostLink.hidden=true;
  const second=areas.children[1],label=hosting?'Я хозяин':'Хочу сдать';
  second.textContent=label;second.setAttribute('aria-label',label);
  if(!hosting){
   const first=areas.children[0];
   first.href='/';second.href=paths.manage;
   for(const a of areas.children)a.removeAttribute('aria-current');
   const active=areas.children[section==='manage'||new URLSearchParams(location.search).get('next')==='manage'?1:0];
   active.removeAttribute('href');active.setAttribute('aria-current','true')
  }
  let m={};
  if(hosting)try{m=JSON.parse(sessionStorage.getItem(memory))||{};if(typeof m!=='object')m={}}catch{}
  const shared=['messages','notices','help','finance','review'].includes(section)||location.pathname.includes('account');
  const next=hosting&&(house||shared&&m.work===true);
  if(hosting){
   if(house)m.host=section;
   else if(!shared&&!['/terms','/details'].includes(location.pathname.replace(/\.html$/,'')))m.guest=destination(location.href);
   m.work=next;
   try{sessionStorage.setItem(memory,JSON.stringify(m))}catch{}
   areas.children[0].href=destination(m.guest);
   areas.children[1].href=paths[['manage','incoming','today'].includes(m.host)?m.host:'today'];
   [...areas.children].forEach((a,i)=>{
    if(i===Number(next)){a.setAttribute('aria-current','true');a.removeAttribute('href')}
    else a.removeAttribute('aria-current')
   });
  }
  if(working!==next){
   working=next;
   (working?workLinks:links).slice(0,3).forEach(([url,icon,title],i)=>{
    const a=nav.children[i];a.href=url;
    a.innerHTML='<i data-lucide="'+icon+'"></i><span>'+title+'</span>'
   });
   window.lucide?.createIcons();document.dispatchEvent(new Event('journey-links'))
  }
 }
 function mark(){
  const section=location.pathname.match(/^\/hub(?:\.html)?$/)?location.hash.slice(1).split('/')[0]:'';
  const house=['today','incoming','manage'].includes(section);
  area(section,house);
  const i=working&&house?['today','incoming','manage'].indexOf(section):house?-1:location.pathname.includes('account')?4:section==='messages'?3:section==='stays'?2:
    ['notices','help','review','finance','claim'].includes(section)?4:
    new URLSearchParams(location.search).get('favs')==='1'?1:
    /\/(terms|details)(\.html)?$/.test(location.pathname)?-1:0;
  [...nav.children].forEach((a,n)=>n===i?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const current=house?paths[section]:section==='help'?paths.help:location.pathname.replace(/\.html$/,'')===paths.cities?paths.cities:i>=0?links[i][0]:location.pathname.replace(/\.html$/,'');
  for(const a of document.querySelectorAll('.journey-footer a')){
   if(a.getAttribute('href')===current||(current===paths.saved&&new URL(a.href).searchParams.get('favs')==='1'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
  }
  if(house)hostLink.setAttribute('aria-current','page');else hostLink.removeAttribute('aria-current');
 }
 let hosting=false;
 addEventListener('pageshow',e=>{if(e.persisted)mark()});
 function mode(host){
  hosting=host;
  renderFooter();document.dispatchEvent(new Event('journey-links'));
  hostLink.href=host?paths.today:paths.manage;
  hostLink.textContent=host?'Моё жильё':'Сдать жильё';
  mark()
 }
 window.journeySections=(host,moderator=false,finance=false,current='',counts={})=>groups.map(([label,items])=>{
  if(current==='profile'&&items[0][0]==='profile')return '';
  const entries=items.filter(([k])=>k==='review'?moderator:k==='finance'?finance:
   !host&&['incoming','today'].includes(k)?k===current:true);
  if(!entries.length)return '';
  return '<div class="rail-group"><span class="rail-label">'+(!host&&label==='Моё жильё'?'Для хозяев':label)+'</span>'+entries.map(([key,icon,title,path])=>{
   const url=path||(location.pathname.includes('account')?paths[key]:'#'+key);
   return '<a href="'+url+'" '+(current===key?'aria-current="page"':'')+'><i aria-hidden="true" data-lucide="'+icon+'"></i>'+(!host&&key==='manage'?'Сдать жильё':title)+(Number(counts[key])>0?'<span class="counter">'+Number(counts[key])+'</span>':'')+'</a>'
  }).join('')+'</div>'
 }).join('');
 document.addEventListener('DOMContentLoaded',()=>{renderFooter();mark()});
 function renderFooter(){
  const footer=document.querySelector('.journey-footer');
  if(!footer)return;
  footer.innerHTML=[
   ['Найти жильё',[[paths.search,'Поиск'],[paths.cities,'Города России'],[links[1][0],'Избранное']]],
   ['Путешествия',[[paths.stays,'Мои поездки'],[paths.messages,'Сообщения'],[paths.help,'Помощь']]],
   ['Хозяевам',hosting?[[paths.manage,'Объекты и календарь'],[paths.incoming,'Заявки гостей'],[paths.today,'Сегодня']]:[[paths.manage,'Сдать жильё'],[paths.rates,'Тарифы и оплата']]],
   ['Простория',[[paths.profile,'Мой профиль'],[paths.details,'Контакты и реквизиты'],[paths.terms,'Пользовательское соглашение']]]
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
