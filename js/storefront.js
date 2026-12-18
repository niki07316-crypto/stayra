'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const form=el('search-form'), params=new URLSearchParams(location.search);
 const {city,start,finish,people}=form.elements;
 const {low,high,kind}=form.elements;
 const selected=params.get('kind');
 if(selected)kind.add(new Option(selected,selected,true,true));
 const day=86400000;
 const today=new Date(Date.now()+2*3600000).toISOString().slice(0,10);
 start.min=finish.min=today;
 for(const field of [city,start,finish,people,low,high])if(params.has(field.name))field.value=params.get(field.name);
 form.elements.pets.checked=params.get('pets')==='yes';
 function validate(){
   el('budget').textContent=start.value&&finish.value?'Бюджет за весь срок, ₽':'Бюджет за ночь, ₽';
   high.setCustomValidity(low.value&&high.value&&+low.value>+high.value?'Максимальная цена ниже минимальной':'');
   start.setCustomValidity(!start.value&&finish.value?'Выберите дату заезда':'');
   const n=(finish.valueAsNumber-start.valueAsNumber)/day;
   finish.setCustomValidity(start.value&&!finish.value?'Выберите дату выезда':n<=0?'Выезд должен быть позже заезда':n>90?'Выберите не более 90 ночей':'');
 }
 form.oninput=validate;
 validate();
 function state(title,detail='',retry=false){
   el('heading').textContent=title;
   el('message').textContent=detail;
   el('retry').hidden=!retry;
   el('cards').replaceChildren();
 }
 async function api(action,fields){
   const response=await fetch('https://api.stayra.ru/',{
     method:'POST',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000),
     headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...fields})});
   if(!response.ok)throw Object.assign(Error('network'),{status:response.status});
   return response.json();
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
   append('p',h.city+' · '+h.kind+' · До '+h.capacity+' чел.');
   const basis={owner:'Право собственности',representative:'Полномочия представителя',lease:'Разрешение на сдачу по договору'}[h.proof?.basis];
   if(basis)append('p','Проверено · '+basis);
   append('strong',total.toLocaleString('ru')+(n?' ₽ за весь срок':' ₽ за ночь по базовой цене'));
   const url=new URL('hub.html',location.href);
   url.search=new URLSearchParams({...q,home:h.id});url.hash='catalog';
   append('a','Посмотреть жильё').href=url;
   el('cards').append(card);
 }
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
   const key=++generation;
   const q=append?active:Object.fromEntries(new FormData(form));
   const previous=el('cards').childElementCount;
   more.hidden=true;
   if(!append){
     active=q;next=null;
     if(!form.checkValidity()||['start','finish'].some(k=>params.get(k)&&!q[k])){
       state('Проверьте параметры поиска','Укажите обе даты или оставьте обе пустыми. Проверьте диапазон цен.');return;
     }
     state('Проверяем предложения…');
   }else el('message').textContent='Загружаем следующие варианты…';
   try{
     const result=await api('search',append?{...q,cursor:next}:q);
     if(key!==generation)return;
     const homes=result?.homes;
     if(!Array.isArray(homes)||!Array.isArray(result.kinds)||!Array.isArray(result.cities)||
        !Number.isInteger(result.count)||homes.some(h=>!h||!price(h.id)||!price(h.total)||!price(h.capacity)||
        typeof h.city!=='string'||typeof h.title!=='string'))throw SyntaxError();
     if(!append)filters(result,q);
     if(!result.cities.length){state('Пока нет опубликованных объектов','Здесь появится жильё после проверки.');return}
     if(!homes.length){state('Нет подходящих вариантов','Попробуйте изменить даты, бюджет или число гостей.');return}
     el('heading').textContent='Найдено вариантов — '+result.count;
     homes.forEach(h=>render(h,+h.total,!!q.start,q));
     next=result.next;
     more.hidden=!next;
     const count=el('cards').childElementCount;
     el('message').textContent=(q.start?'По стоимости за весь срок':'По базовой цене за ночь')+' · Показано '+count+' из '+result.count;
     if(append)el('cards').children[previous]?.querySelector('a')?.focus();
   }catch(error){
     if(key!==generation)return;
     if(error.status===409){state('Результаты изменились','Обновите поиск, чтобы увидеть актуальные цены.',true);return}
     if(error.status===400){state('Проверьте параметры поиска','Измените даты, тип жилья или бюджет.');return}
     if(append){more.hidden=false;el('message').textContent='Не удалось загрузить продолжение. Повторите попытку.';return}
     state(error instanceof SyntaxError?'Сервер вернул нечитаемый ответ':'Нет связи с каталогом','Ваш выбор сохранён. Повторите проверку.',true);
   }
 }
 more.onclick=()=>load(true);
 el('retry').onclick=()=>load();
 load();
})();
