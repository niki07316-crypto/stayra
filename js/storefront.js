'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const form=el('search-form'), params=new URLSearchParams(location.search);
 const {city,start,finish,people}=form.elements;
 const {low,high,kind}=form.elements;
 const collection=Saved.mode;
 if(collection){
  const hidden=document.createElement('input');hidden.type='hidden';hidden.name=collection;hidden.value='1';form.append(hidden);
  const link=document.createElement('a');link.href='/search';link.textContent='Весь каталог';el('saved-note').before(link);
 }
 Saved.refresh();
 const selected=params.get('kind');
 if(selected)kind.add(new Option(selected,selected,true,true));
 const day=86400000;
 const today=new Date(Date.now()+2*3600000).toISOString().slice(0,10);
 start.min=finish.min=today;
 for(const field of [city,start,finish,people,low,high])if(params.has(field.name))field.value=params.get(field.name);
 const labels={wifi:'Wi-Fi',kitchen:'Кухня',parking:'Парковка',ac:'Кондиционер',washer:'Стиральная машина',lift:'Лифт'};
 const convenience=Object.keys(labels);
 function comforts(node,keys){
   const names=convenience.filter(k=>Array.isArray(keys)&&keys.includes(k)).map(k=>labels[k]);
   if(!names.length)return;
   const line=document.createElement('small');line.className='comfort-summary';
   line.textContent=names.join(' · ');node.append(line);
 }
 for(const key of convenience)if(form.elements[key])form.elements[key].checked=params.get(key)==='yes';
 if(form.elements.rooms)form.elements.rooms.value=params.get('rooms')||'';
 form.elements.pets.checked=params.get('pets')==='yes';
 const chips=el('active-comforts');
 if(chips)for(const key of convenience){
   const field=form.elements[key];
   if(!field?.checked)continue;
   const remove=document.createElement('button');
   remove.type='button';remove.textContent=labels[key]+' ×';
   remove.setAttribute('aria-label','Убрать фильтр «'+labels[key]+'»');
   remove.onclick=()=>{
    const url=new URL(location.href);url.searchParams.delete(key);location.assign(url);
   };
   chips.append(remove);
 }
 function validate(){
   el('budget').textContent=start.value&&finish.value?'Бюджет за весь срок, ₽':'Бюджет за ночь, ₽';
   high.setCustomValidity(low.value&&high.value&&+low.value>+high.value?'Максимальная цена ниже минимальной':'');
   start.setCustomValidity(!start.value&&finish.value?'Выберите дату заезда':'');
   const n=(finish.valueAsNumber-start.valueAsNumber)/day;
   finish.setCustomValidity(start.value&&!finish.value?'Выберите дату выезда':n<=0?'Выезд должен быть позже заезда':n>90?'Выберите не более 90 ночей':'');
 }
 const errors=document.createElement('p');
 errors.id='search-error';errors.setAttribute('role','alert');form.after(errors);
 const controls=Array.from(form.elements).filter(x=>x.matches('input,select'));
 let invalid;
 function feedback(){
   validate();
   for(const field of controls){
     field.removeAttribute('aria-invalid');
     field.removeAttribute('aria-errormessage');
   }
   invalid=controls.find(field=>!field.validity.valid);
   errors.textContent='';
   if(!invalid)return true;
   const field=invalid;
   if(field.closest('#filters'))field.after(errors);else form.after(errors);
   field.setAttribute('aria-invalid','true');
   field.setAttribute('aria-errormessage',errors.id);
   const label=field.getAttribute('aria-label')||field.labels?.[0]?.textContent||'Значение';
   errors.textContent=field.validity.customError?field.validationMessage:
     field.validity.rangeUnderflow&&field.type==='date'?'Выберите дату не раньше сегодняшней':
     field.name==='people'?'Укажите от 1 до 50 гостей':label+' — проверьте значение';
   return false;
 }
 for(const field of controls)field.addEventListener('input',()=>invalid?feedback():validate());
 form.addEventListener('submit',event=>{
   if(feedback())return;
   event.preventDefault();
   const panel=invalid.closest('#filters');
   if(panel?.hidden)el('filter-toggle').click();
   invalid.focus();invalid.scrollIntoView({block:'center'});
 });
 form.noValidate=true;
 validate();
 function state(title,detail='',retry=false){
   el('heading').textContent=title;
   el('message').textContent=detail;
   el('retry').hidden=!retry;
   el('cards').replaceChildren();
 }
 async function api(action,fields){
   const response=await fetch('https://api.stayra.ru/',{
     method:'POST',credentials:'omit',redirect:'error',signal:action==='search'&&AbortSignal.any?AbortSignal.any([controller.signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),
     headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...fields})});
   if(!response.ok)throw Object.assign(Error('network'),{status:response.status});
   return response.json();
 }
 const points={l1:[55.77,37.596],l2:[55.763,37.592],l3:[55.91,36.86],l6:[59.965,30.31],l7:[59.933,30.35],l11:[43.43,39.92],l12:[43.68,40.2],l14:[43.58,39.72],l16:[55.79,49.116],l19:[55.77,49.13],l20:[54.706,20.512],l21:[54.73,20.49],l23:[56.32,44]};
 window.samplePoints=points;
 function inside(h,box){
   if(!box)return true;
   const [s,w,n,e]=box.split(',').map(Number),point=points[h.id];
   if(!point)return false;
   const [y,x]=point;
   return y>=s&&y<=n&&(w<e?x>=w&&x<=e:x>=w||x<=e);
 }
 const demo=window.StayraData;
 const examples=demo?.LISTINGS.filter(h=>['flat','house'].includes(h.type))||[];
 const samplePhotos={l1:['l1-0','l21-1'],l14:['l19-0','l21-0'],l19:['l1-1','l19-1'],l21:['l14-0','l14-1']};
 const norm=v=>v.trim().replace(/\s+/gu,' ').toLowerCase().replaceAll('ё','е');
 function cityLinks(cities,q){
   const links=el('towns');links.replaceChildren();
   for(const name of ['',...cities]){
     const link=document.createElement('a');
     link.textContent=name||'Все города';
     if(norm(q.city||'')===norm(name))link.setAttribute('aria-current','page');
     const url=new URL('/search',location.href);
     url.search=new URLSearchParams({...q,city:name});
     url.hash='towns';link.href=url;
     link.onclick=event=>{
       if(event.ctrlKey||event.metaKey||event.shiftKey)return;
       event.preventDefault();city.value=name;validate();
       if(!feedback()){form.requestSubmit();return}if(form.reportValidity()){url.search=new URLSearchParams(new FormData(form));location.assign(url)}
     };
     links.append(link);
   }
 }
 function showExamples(q){
   const nights=q.start?(Date.parse(q.finish)-Date.parse(q.start))/day:1;
   const rooms={l1:1,l2:1,l3:4,l6:1,l7:2,l11:2,l12:4,l14:1,l16:2,l19:3,l20:1,l21:3,l23:1};
   const query=norm(q.city||'');
   const exactCity=Array.from(el('cities').options).some(o=>norm(o.value)===query);
   const terms=query.split(' ');
   const matches=h=>exactCity?norm(h.city)===query:terms.every(word=>norm(h.city+' '+h.title).includes(word));
   const rows=examples.filter(h=>(!collection||Saved.list().includes(h.id))&&inside(h,q.bbox)&&(!q.rooms||rooms[h.id]===+q.rooms)&&convenience.every(k=>!q[k]||h.amen.includes(k))&&matches(h)&&
     (!q.kind||demo.TYPES[h.type]===q.kind)&&(!q.pets||h.pets)&&h.guests>=+q.people&&
     (!q.low||h.price*nights>=+q.low)&&(!q.high||h.price*nights<=+q.high))
     .sort((a,b)=>a.price-b.price);
   const grid=el('samples');grid.replaceChildren();
   el('examples').hidden=!rows.length;
   for(const h of rows){
     const card=document.createElement('article');
     const add=(parent,tag,text)=>{const x=document.createElement(tag);x.textContent=text;parent.append(x);return x};
     const pic=(parent,path)=>{const img=add(parent,'img','');img.alt=h.photos.length===1?h.city:h.title;img.src=path;img.loading='lazy'};
     const amount=(h.price*nights).toLocaleString('ru')+(q.start?' ₽ за весь срок':' ₽ за ночь');
     const area=h.city+' · '+h.area.split(' · ')[0]+' · до '+h.guests+' гостей';
     const photos=samplePhotos[h.id]?.map(name=>'img/rooms/'+name+'.jpg')||h.photos;
     pic(card,photos[0]);add(card,'span','Демо');add(card,'h3',h.title);
     comforts(add(card,'p',area),h.amen);add(card,'strong',amount);
     const open=add(card,'button','Посмотреть пример');
     open.onclick=()=>{
       Saved.recent(h.id);
       const body=el('sample-body');body.replaceChildren();
       add(body,'small','Демо · бронирование недоступно');
       add(body,'h2',h.title).id='sample-name';add(body,'p',area);
       add(body,'strong',amount);
       if(q.start)add(body,'p',q.start+' — '+q.finish+' · '+q.people+' гост.');
       add(body,'p',h.amen.map(k=>demo.AMEN[k]).filter(Boolean).join(' · '));
       for(const path of photos)pic(body,path);
       el('sample').onclose=()=>open.focus({preventScroll:true});el('sample').showModal();el('sample').scrollTop=0;
     };
     card.dataset.sample=h.id;grid.append(card);card.append(Saved.button(h.id));
   }
 }
 const price=n=>Number.isSafeInteger(+n)&&+n>0;
 function render(h,total,n,q){
   const card=document.createElement('article');
   function append(tag,text){
     const x=document.createElement(tag);x.textContent=text;card.append(x);return x;
   }
   if(h.photos?.length){
     const img=append('img','');img.alt=h.title;img.hidden=true;
     api('photo',{photo:String(h.photos[0])}).then(r=>{
       if(r.jpeg){img.onload=()=>img.hidden=false;img.src='data:image/jpeg;base64,'+r.jpeg}
     }).catch(()=>{});
   }
   append('h3',h.title);
   comforts(append('p',h.city+' · '+h.kind+' · До '+h.capacity+' чел.'),h.amenities);
   const basis={owner:'Право собственности',representative:'Полномочия представителя',lease:'Разрешение на сдачу по договору'}[h.proof?.basis];
   if(basis)append('p','Проверено · '+basis);
   if(h.discountPercent&&h.originalTotal>total){
     const label=document.createElement('small');label.className='comfort-summary';
     label.textContent='−'+h.discountPercent+'% за срок · экономия '+(h.originalTotal-total).toLocaleString('ru')+' ₽';
     card.querySelector('p').append(label)
   }
   append('strong',total.toLocaleString('ru')+(n?' ₽ за весь срок':' ₽ за ночь по базовой цене'));
   const url=new URL('hub.html',location.href);
   url.search=new URLSearchParams({...q,home:h.id});url.hash='catalog';
   append('a','Посмотреть жильё').href=url;
   card.dataset.home=h.id;if(h.point)card.dataset.point=h.point.join(',');el('cards').append(card);card.append(Saved.button(h.id));
 }
 let bbox,controller;
 let generation=0,next=null,active;
 const more=el('more');
 function filters(result,q){
   el('cities').replaceChildren(...result.cities.map(v=>new Option(v,v)));
   const current=kind.value;
   const options=new Set(result.kinds);
   if(current)options.add(current);
   kind.replaceChildren(new Option('Любой',''),...Array.from(options,v=>new Option(v,v)));
   kind.value=current;
   kind.parentElement.hidden=!options.size;
 }
 async function load(append=false){
   controller?.abort();controller=new AbortController();
   const key=++generation;
   const q=append?active:Object.fromEntries(new FormData(form));
   if(!append&&bbox)q.bbox=bbox;
   const previous=el('cards').childElementCount;
   more.hidden=true;
   if(!append){
     active=q;next=null;el('examples').hidden=true;
     if(!form.checkValidity()||['start','finish'].some(k=>params.get(k)&&!q[k])){
       state('Проверьте параметры поиска','Укажите обе даты или оставьте обе пустыми. Проверьте диапазон цен.');return;
     }
     state('Проверяем предложения…');
   }else el('message').textContent='Загружаем следующие варианты…';
   try{
     const payload={...q};delete payload.favs;delete payload.recent;
     if(collection){
       if(!await Saved.ready&&collection==='favs')await Saved.sync();
       if(key!==generation)return;
       payload.ids=Saved.list().filter(x=>!x.startsWith('l')).join(',');
     }
     const result=await api('search',append?{...payload,cursor:next}:payload);
     if(key!==generation)return;
     const homes=result?.homes;
     if(!Array.isArray(homes)||!Array.isArray(result.kinds)||!Array.isArray(result.cities)||
        !Number.isInteger(result.count)||homes.some(h=>!h||!price(h.id)||!price(h.total)||!price(h.capacity)||
        typeof h.city!=='string'||typeof h.title!=='string'))throw SyntaxError();
     if(!append){
       const cities=[...new Set([...result.cities,...examples.map(h=>h.city)])];
       cityLinks(cities,q);
       filters({cities,kinds:[...new Set([...result.kinds,...examples.map(h=>demo.TYPES[h.type])])]},q);
       if(!homes.length||collection)showExamples(q);
     }
     if(collection&&!homes.length){
       state(collection==='favs'?'Избранное':'Недавно смотрели',el('examples').hidden?'Здесь пока нет доступных вариантов. Проверьте фильтры или откройте каталог.':'Доступны демонстрационные варианты.');return
     }
     if(q.bbox&&!homes.length&&el('examples').hidden){state('В этой области ничего не найдено','Расширьте карту или снимите ограничение.');return}
     if(!result.cities.length){state('Пока нет опубликованных объектов',el('examples').hidden?'Попробуйте другой город или измените фильтры.':'Ниже можно посмотреть примеры без регистрации.');return}
     if(!homes.length){state('Нет подходящих вариантов','Попробуйте изменить даты, бюджет или число гостей.');return}
     el('heading').textContent='Найдено вариантов — '+result.count;
     homes.forEach(h=>render(h,+h.total,!!q.start,q));
     next=result.next;
     more.hidden=!next;
     const count=el('cards').childElementCount;
     el('message').textContent=(q.start?'По стоимости за весь срок':'По базовой цене за ночь')+' · Показано '+count+' из '+result.count;
     const pressure=result.pressure;
     if(pressure?.sample>=30&&pressure.booked*5>=pressure.sample*4&&pressure.booked<=pressure.sample)
      el('message').textContent+=' · На часть этих дат или весь срок есть брони у '+Number(pressure.booked)+' из '+Number(pressure.sample)+' отдельных домов и квартир города в Простории.';
     if(append)el('cards').children[previous]?.querySelector('a')?.focus();
   }catch(error){
     if(key!==generation)return;
     if(error.status===409){state('Результаты изменились','Обновите поиск, чтобы увидеть актуальные цены.',true);return}
     if(error.status===400){state('Проверьте параметры поиска','Измените даты, тип жилья или бюджет.');return}
     if(append){more.hidden=false;el('message').textContent='Не удалось загрузить продолжение. Повторите попытку.';return}
     state(error instanceof SyntaxError?'Сервер вернул нечитаемый ответ':'Нет связи с каталогом','Ваш выбор сохранён. Повторите проверку.',true);
   }
 }
 document.addEventListener('map-search',event=>{
   bbox=event.detail;load();
 });
 more.onclick=()=>load(true);
 el('retry').onclick=()=>load();
 load();
})();
