'use strict';
window.renderProperty=function listing(h,q,{previewStay,box,$,e,minFor,boundaryIssue,full,field,nextDates,offer,info,neighborhood,comments,housingReport,monthWidget,form,area,zones,tripTools,photoLoader,loadImage,similarHomes,quotes}){
 if(!h){
  const city=document.querySelector('meta[name="listing-city"]')?.content||q.get('city')||'';
  const similar=new URLSearchParams();
  if(city)similar.set('city',city);
  for(const key of ['start','finish','people'])if(q.has(key))similar.set(key,q.get(key));
  box.innerHTML='<section class="panel"><h2>Предложение недоступно</h2><p>Объявление снято или ссылка устарела. Вы можете посмотреть другие варианты.</p><a class="textlink" href="/search?'+e(similar.toString())+'">Искать похожее жильё'+(city?' · '+e(city):'')+'</a></section>';
  return
 }
 $('.intro h1').textContent=h.title;
 const a=q.get('start')||'',b=q.get('finish')||'',guests=q.get('people')||'1';
 const n=(Date.parse(b)-Date.parse(a))/86400000;
 const invalid=!a||!b||!Number.isInteger(n)||n<minFor(h,a,b)||n>90||a<h.today||
   !/^[1-9]\d?$/.test(guests)||+guests>h.capacity||boundaryIssue(h,a,b)||full(h,a,b,guests);
 const back=new URLSearchParams(q);for(const field of ['home','ask','prior','early','token','stay'])back.delete(field);
 const controls=field('Заезд','start',a,'date','required min="'+e(h.today||Stayra.TODAY)+'"')+
 field('Выезд','finish',b,'date','required min="'+e(h.today||Stayra.TODAY)+'"')+
 field('Гостей · до '+Number(h.capacity),'people',guests,'number','required min="1" max="'+Number(h.capacity)+'"');
 const next=invalid?nextDates(h,a,b,n,guests):offer(h,a,b,guests,n);
 box.innerHTML='<div class="room-actions"><a class="textlink" href="/search?'+e(back.toString())+'">← Вернуться к поиску</a>'+
 '<button type="button" id="share-trip" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 13v7h16v-7"/></svg>Поделиться</button></div>'+
 '<dialog class="share-room" aria-label="Поделиться жильём"><button class="close-share" type="button" aria-label="Закрыть" autofocus>×</button><p>Поделиться жильём</p><h2></h2>'+
 '<label><input type="checkbox"><span>Добавить даты и гостей<small></small></span></label>'+
 '<input readonly aria-label="Ссылка на жильё"><button class="copy-link" type="button">Скопировать ссылку</button><span id="share-info" role="status"></span></dialog>'+
 '<nav class="room-nav" aria-label="В карточке">'+
 [['.gallery','Фотографии'],['#results h2','Описание'],['.neighborhood','Район'],['.calendar-link','Календарь'],['#ask-host','Написать хозяину'],['[data-action=reprice]','Даты и цена']].filter((_,j)=>j||h.photos?.length).map(([target,title])=>'<button type="button" data-jump="'+target+'">'+title+'</button>').join('')+'</nav>'+
 '<div class="detail-grid"><article class="panel" id="results">'+info(h,true)+neighborhood(h)+comments(h)+
 housingReport(h)+'<details class="calendar-link"><summary>Посмотреть календарь</summary>'+monthWidget(h)+'</details>'+
 '<details id="ask-host" data-id="'+Number(h.id)+'"><summary>Написать хозяину</summary><a class="textlink">Войти и задать вопрос</a>'+form('send',h,area('Сообщение','text',1000),'Отправить',true)+'</details></article>'+
 '<aside class="panel"><h2>Ваша поездка</h2><button type="button" class="view-calendar">Выбрать в календаре</button><p>Заезд, выезд и срок отмены — по времени объекта'+(zones[h.details?.zone]?' · '+e(zones[h.details.zone]):'')+'</p>'+form('reprice',h,controls,'Проверить даты')+
 '<div id="summary">'+next+'</div><button type="button" class="ask-first" aria-controls="ask-host">Сначала задать вопрос хозяину</button><p>Сообщение не резервирует даты и не требует оплаты.</p></aside></div>';
 $('#ask-host form').hidden=true;tripTools(h,q,invalid);
 const room=box.querySelector('.detail-grid');
 room.querySelector('.ask-first').onclick=()=>box.querySelector('[data-jump="#ask-host"]').click();
 room.querySelector('.view-calendar').onclick=()=>box.querySelector('[data-jump=".calendar-link"]').click();
 box.querySelector('.room-nav').onclick=ev=>{
  const btn=ev.target.closest('button[data-jump]');
  if(!btn)return;
  const target=room.querySelector(btn.dataset.jump);
  if(!target)return;
  if(target.matches('details'))target.open=true;
  const focus=target.matches('details')?target.querySelector('summary'):target;
  if(!focus.hasAttribute('tabindex')&&!focus.matches('summary'))focus.tabIndex=-1;
  focus.focus({preventScroll:true});target.scrollIntoView({block:'start'})
 };
 const hero=box.querySelector('#results .gallery img[data-photo]');
 if(hero){photoLoader.unobserve(hero);hero.fetchPriority='high';loadImage(hero)}
 Saved.recent(h.id);box.querySelector('#results').prepend(Saved.button(h.id));
 const edit=box.querySelector('[data-action=reprice]');
 if(location.hash==='#catalog/repeat'&&!a&&!b){
  edit.insertAdjacentHTML('beforebegin','<p>Новая поездка · выберите даты и число гостей. Стоимость рассчитаем по текущим ценам.</p>');
  edit.elements.start.focus({preventScroll:true});
  edit.closest('aside').scrollIntoView({block:'center'});
 }
 const suggestions=document.createElement('section');
 suggestions.className='similar';suggestions.setAttribute('aria-live','polite');box.append(suggestions);
 similarHomes(h,q,suggestions);
 $('#summary').setAttribute('aria-live','polite');
 $('#summary').setAttribute('aria-atomic','true');
 edit.oninput=()=>{box.querySelector('.room-period')?.remove();box.querySelector('.trip-total')?.remove();suggestions.remove();quotes.delete(+h.id);$('#summary').innerHTML=previewStay(h,edit)};
};
