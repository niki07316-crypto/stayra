'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const form=el('search-form'), params=new URLSearchParams(location.search);
 const {city,start,finish,people}=form.elements;
 const normalize=s=>s.trim().replace(/\s+/g,' ').toLowerCase().replaceAll('ё','е');
 const day=86400000;
 const today=new Date(Date.now()+2*3600000).toISOString().slice(0,10);
 start.min=finish.min=today;
 for(const field of [city,start,finish,people])if(params.has(field.name))field.value=params.get(field.name);
 form.elements.pets.checked=params.get('pets')==='yes';
 function validate(){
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
   if(!response.ok)throw Error('network');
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
 async function load(){
   const q=Object.fromEntries(new FormData(form));
   if(!form.checkValidity()||['start','finish'].some(k=>params.get(k)&&!q[k])){
     state('Проверьте даты и число гостей','Укажите обе даты или оставьте обе пустыми.');return;
   }
   const n=q.start?(Date.parse(q.finish)-Date.parse(q.start))/day:0;
   state('Проверяем предложения…');
   try{
     const result=await api('catalog',q);
     const homes=result?.homes;
     if(!Array.isArray(homes)||homes.some(h=>!h||!price(h.id)||!price(h.price)||!price(h.capacity)||
       typeof h.city!=='string'||typeof h.title!=='string'||!Array.isArray(h.periods)||
       h.periods.some(p=>!p||!p.start||!(p.start<p.finish))))throw SyntaxError();
     if(!homes.length){state('Пока нет опубликованных объектов','Здесь появится жильё после проверки.');return}
     el('cities').replaceChildren(...Array.from(new Set(homes.map(h=>h.city)),v=>new Option(v,v)));
     const rows=[];
     for(const h of homes){
       if(normalize(q.city)&&normalize(h.city)!==normalize(q.city))continue;
       if(q.pets==='yes'&&h.details?.pets!=='yes')continue;
       if(n&&(q.start<(h.today||today)||n<(h.minNights||1)))continue;
       if(+h.capacity<+q.people||n&&h.periods.some(p=>q.start<p.finish&&q.finish>p.start))continue;
       let total=n?0:+h.price;
       for(let i=0;i<n;i++){
         const key=new Date(Date.parse(q.start)+i*day).toISOString().slice(0,10);
         const rate=h.rates?.[key]??h.price;
         if(!price(rate))throw SyntaxError();
         total+=+rate;
       }
       rows.push({h,total});
     }
     if(!rows.length){state('Нет подходящих вариантов','Попробуйте изменить город, даты или число гостей.');return}
     state('Найдено вариантов — '+rows.length,n?'По стоимости за весь срок':'Укажите даты, чтобы увидеть стоимость за весь срок.');
     rows.sort((a,b)=>a.total-b.total||a.h.id-b.h.id).forEach(({h,total})=>render(h,total,n,q));
   }catch(error){
     state(error instanceof SyntaxError?'Сервер вернул нечитаемый ответ':'Нет связи с каталогом','Ваш выбор сохранён. Повторите проверку.',true);
   }
 }
 el('retry').onclick=load;
 load();
})();
