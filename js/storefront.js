'use strict';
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

 const guides={
  krasnoyarsk:['Красноярск','Закат на Енисее','От Театральной площади спуститесь к Коммунальному мосту. Пройдите по набережной Енисея и встретьте закат у воды.','/img/krasnoyarsk.webp'],
  nn:['Нижний Новгород','Над Волгой и Окой','Начните у стен кремля. От памятника Чкалову полюбуйтесь Стрелкой, а затем спуститесь по Чкаловской лестнице на Нижне-Волжскую набережную.','/img/nn.jpg'],
  vladivostok:['Владивосток','Над Золотым Рогом','От площади Борцов Революции направляйтесь к Корабельной набережной. Остановитесь у причалов, чтобы рассмотреть Золотой мост над бухтой.','/img/vladivostok.webp'],
  kaliningrad:['Калининград','Остров Канта','От Рыбной деревни перейдите по Медовому мосту на остров Канта. Обойдите собор и прогуляйтесь по аллеям вдоль Преголи.','/img/kaliningrad.jpg'],
  volgograd:['Волгоград','Вечер на Волге','Пройдите по Аллее Героев до Центральной набережной. Спуститесь по широкой лестнице и прогуляйтесь вдоль Волги до речного вокзала.','/img/volgograd.webp'],
  kzn:['Казань','От Кремля к Казанке','Начните утро у мечети Кул-Шариф. Прогуляйтесь по Кремлёвской набережной, а на закате посмотрите на Кремль с другого берега Казанки.','/img/kazan.jpg'],
  sp:['Санкт-Петербург','Петербург у воды','От Исаакиевской площади выйдите к Неве. Пройдите вдоль набережной к Эрмитажу и сверните к Мойке, чтобы увидеть город с маленьких мостов.','/img/spb.jpg'],
  coast:['Сочи','К морю на выходные','Начните с прогулки у Морского вокзала. После обеда смените набережную на тенистые дорожки Дендрария.','/img/coast.webp'],
  moscow:['Москва','От Красной площади к реке','Посмотрите на купола собора Василия Блаженного и спуститесь к Зарядью. С Парящего моста открывается вид на Москву-реку и высотку на Котельнической набережной.','/img/moscow.jpg'],
  nsk:['Новосибирск','Прогулка вдоль Оби','От станции «Речной вокзал» спуститесь на Михайловскую набережную. Пройдите вдоль реки до парка «Городское начало» и найдите пролёт первого железнодорожного моста.','/img/novosibirsk.webp'],
  ekb:['Екатеринбург','Вечер у Городского пруда','Начните с Плотинки и пройдите по набережной Рабочей Молодёжи. На закате посмотрите, как в воде отражаются огни противоположного берега.','/img/ekaterinburg.webp']
 };

(()=>{
 const el=id=>document.getElementById(id);
 const form=el('search-form'), params=Prostoria.read();
 if(params.get('object')==='2294462'){params.delete('object');params.set('home','1');location.replace('/hub?'+params+'#catalog');return;}
 const {city,start,finish,people}=form.elements;
 if(document.documentElement.dataset.city){
  if(!params.has('city'))params.set('city',document.documentElement.dataset.city);
  if(location.search){location.replace('/search?'+params+location.hash);return}
 }
 const {low,high,kind}=form.elements;
 const collection=Saved.mode;
 if(collection){
  const hidden=document.createElement('input');hidden.type='hidden';hidden.name=collection;hidden.value='1';form.append(hidden);
  if(collection==='favs'&&/^\d+$/.test(params.get('folder'))){
   const f=hidden.cloneNode();f.name='folder';f.value=params.get('folder');form.append(f)
  }
  if(!el('next-search')){const link=document.createElement('a');link.href='/search';link.textContent='Весь каталог';el('saved-note').before(link)}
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
 if(form.elements.bedCount)form.elements.bedCount.value=params.get('bedCount')||'';
 if(form.elements.beds){form.elements.beds.value=params.get('beds')||'';form.elements.children.checked=params.get('children')==='yes'}
 if(form.elements.rooms)form.elements.rooms.value=params.get('rooms')||'';
 form.elements.pets.checked=params.get('pets')==='yes';
 const chips=el('active-comforts');
 const criteria={...labels,low:'От',high:'До',rooms:'Комнат',beds:'Спальных мест от',bedCount:'Кроватей от',kind:'Тип жилья',pets:'С питомцами',children:'С детьми'};
 function caption(key,q){
   if(['low','high'].includes(key))return criteria[key]+' '+Number(q[key]).toLocaleString('ru-RU')+' ₽ '+(q.start?'за срок':'за ночь');
   return criteria[key]+(q[key]==='yes'?'':': '+q[key]+(key==='rooms'&&q[key]==='4'?'+':''))
 }
 function without(key){
   const url=new URL(location.href);url.searchParams.delete(key);
   if(key==='children')url.searchParams.delete('kids');
   return url
 }
 function summaryFilters(q){
   if(!chips)return;
   chips.replaceChildren();
   for(const key of Object.keys(criteria)){
    if(!q[key])continue;
    const remove=document.createElement('button'),label=caption(key,q);
    remove.type='button';remove.textContent=label+' ×';
    remove.setAttribute('aria-label','Убрать фильтр «'+label+'»');
    remove.onclick=()=>location.assign(without(key));chips.append(remove)
   }
 }
 const locationFields=['region','district'];
 for(const key of locationFields){
  const value=params.get(key);
  if(!value)continue;
  const input=document.createElement('input');
  input.type='hidden';input.name=key;input.value=value;form.append(input)
 }
 function resetPlace(){
  for(const key of locationFields)form.elements[key]?.remove()
 }
 city.addEventListener('input',resetPlace);
 const picks=document.createElement('nav');
 picks.className='discover-links';picks.setAttribute('aria-label','Уточнить поиск');
 el('towns').after(picks);
 const memory=document.createElement('div');memory.className='search-memory';picks.after(memory);
 const savedKeys=['kids','city','region','district','start','finish','people','kind','low','high','pets','wifi','parking','kitchen','ac','washer','lift','rooms','beds','bedCount','children'];
 // Only public trip conditions cross between collections. Never copy the full URL.
 function choiceURL(mode,reset=false){
  const values=new URLSearchParams();
  if(mode)values.set(mode,'1');
  if(reset){
   values.set('people','1');
   if(mode==='favs'&&form.elements.folder)values.set('folder',form.elements.folder.value);
  }else{
   const data=new FormData(form);
   for(const k of savedKeys)if(data.get(k))values.set(k,data.get(k));
   if(!start.value||!finish.value||start.value<today||finish.value<=start.value){
    values.delete('start');values.delete('finish');
    if(start.value||finish.value||params.get('start')||params.get('finish')){
     values.delete('low');values.delete('high')
    }
   }
  }
  return '/search?'+values
 }
 document.addEventListener('journey-links',choiceLinks);
 function choiceLinks(){
  const tabs=document.querySelector('.choices');
  if(!tabs)return;
  for(const a of tabs.querySelectorAll('a')){
   const mode=a.dataset.viewMode;
   if(mode===collection)a.setAttribute('aria-current','page');
   a.href=choiceURL(mode)
  }
  for(const a of document.querySelectorAll('.journey a[href*="favs="],.journey-footer a[href*="favs="]'))a.href=choiceURL('favs');
 }
 if(el('next-search')){
  choiceLinks();
  document.addEventListener('DOMContentLoaded',choiceLinks);
  addEventListener('pageshow',choiceLinks);
  document.addEventListener('input',ev=>{if(ev.target.form===form)choiceLinks()});
 }
 function emptyChoices(){
  const fav=collection==='favs',has=Saved.list().length>0;
  const folder=fav&&el('folder-bar')?.querySelector('select')?.value;
  const title=has?'Нет совпадений':folder?'В папке пока пусто':fav?'Сохраните жильё на потом':'Здесь появятся просмотренные варианты';
  const detail=has?'Проверьте другие даты или снимите условия поиска. Список сохранится.':
   folder?'Добавьте жильё в эту папку из общего списка избранного.':
   fav?'Нажмите «Сохранить» на карточке жилья. Сюда можно вернуться без регистрации.':
   'Откройте карточку жилья в каталоге. Недавние просмотры доступны в этой вкладке.';
  state(title,detail);
  const panel=el('next-search');
  if(!panel)return;
  panel.hidden=false;
  const actions=add(panel,'div','');
  const link=(text,url)=>{const a=add(actions,'a',text);a.href=url};
  if(has)link('Снять условия поиска',choiceURL(collection,true));
  if(folder)link('Всё избранное',choiceURL('favs'));
  link('Перейти в каталог',choiceURL(''));
  if(!has&&!folder)link('Куда поехать','/cities');
 }
 function remember(){
  const data=new FormData(form),out=new URLSearchParams();
  for(const key of savedKeys)if(data.get(key))out.set(key,data.get(key));
  Saved.remember(out.toString())
 }
 function restoreLinks(){
  memory.replaceChildren();
  const last=Saved.last();
  if(last&&!collection&&!document.body.classList.contains('results')){
   const a=document.createElement('a');a.href='/search?'+last;
   const q=new URLSearchParams(last);
   if(q.get('start')&&q.get('start')<today){
    q.delete('start');q.delete('finish');q.delete('low');q.delete('high');a.href='/search?'+q+'&renew=1'
   }
   a.textContent=(q.has('start')?'Повторить поиск · ':a.href.includes('renew=1')?'Выбрать новые даты · ':'Повторить поиск · ')+(q.get('city')||'Россия')+' · '+(q.has('start')?q.get('start')+' — '+q.get('finish'):'любые даты')+' · гостей: '+(q.get('people')||1);
   memory.append(a)
  }
  if(last||Saved.hasRecent()){
   const b=document.createElement('button');b.type='button';b.textContent='Очистить историю';
   b.onclick=()=>{Saved.clearHistory();memory.replaceChildren();if(collection==='recent')load()};
   memory.append(b)
  }
 }
 Saved.ready.then(restoreLinks);
 if(params.has('renew')){
  const notice=document.createElement('p');notice.textContent='Прошлые даты истекли. Выберите новые даты и проверьте бюджет.';notice.role='status';form.before(notice)
 }
 const compare=el('compare'),chosen=new Map();
 function compareOptions(box){
  const entries=[...chosen.values()];
  if(!entries.length)return;
  const tools=add(box,'div','');tools.className='compare-tools';box.prepend(tools);
  const fields=add(tools,'details','');fields.className='by-attribute';
  add(fields,'summary','По параметрам');
  const q=new URL(entries[0].link).searchParams;
  const rows=[
   [q.get('start')?'За весь срок':'Базовая цена за ночь',x=>money(x.total)],
   ['Возвратный залог',x=>x.deposit==null?'Уточните':Number(x.deposit)===0?'Без залога':money(+x.deposit)],
   ['Спальных мест',x=>x.beds||'Не указано'],
   ['Гостей',x=>x.capacity],
   ...convenience.map(k=>[labels[k],x=>x.amenities?.includes(k)?'Есть':'Не указано'])
  ];
  for(const [name,value] of rows){
   const group=add(fields,'div','');add(group,'strong',name);
   for(const {item,link} of entries){
    const row=add(group,'p','');add(row,'a',item.title).href=link;add(row,'span',value(item))
   }
  }
  const preview=add(tools,'details','');
  add(preview,'summary','Предпросмотр подборки');
  add(preview,'p','Личный черновик. Никто другой его не видит.');
  if(q.get('start'))add(preview,'strong',[q.get('start'),q.get('finish')].map(v=>v.split('-').reverse().join('.')).join(' — '));
  const buttons=[];
  const message=add(preview,'p','');message.setAttribute('role','status');
  for(const {item} of entries){
   const btn=add(preview,'button','Вариант №'+item.id+' · '+money(item.total)+(q.get('start')?' за срок':' за ночь'));
   buttons.push(btn);btn.type='button';btn.setAttribute('aria-pressed','false');
   btn.onclick=()=>{
    for(const b of buttons)b.setAttribute('aria-pressed',String(b===btn));
    message.textContent='Мой выбор · №'+item.id+'. Выбор хранится до изменения подборки или закрытия страницы.'
   }
  }
  const check=add(tools,'button','Проверить цены и наличие');check.type='button';
  const notice=add(tools,'div','');notice.setAttribute('role','status');
  check.onclick=async()=>{
   check.disabled=true;notice.textContent='Проверяем предложения…';
   const data={ids:entries.map(x=>x.item.id).join(','),people:q.get('people')||'2'};
   for(const k of ['start','finish','pets','children'])if(q.get(k))data[k]=q.get(k);
   try{
    const reply=await api('search',data);
    if(!box.contains(tools))return;
    notice.replaceChildren();
    for(const {item,link} of entries){
     const current=reply.homes.find(x=>String(x.id)===String(item.id));
     const line=add(notice,'p',item.title+' · ');
     if(!current){line.append('Недоступно. Другие варианты остались в сравнении.');continue}
     const diff=current.total-item.total;
     const a=add(line,'a',money(current.total)+(diff?' · '+(diff>0?'дороже на ':'дешевле на ')+money(Math.abs(diff)):' · без изменений'));
     const url=new URL(link);url.searchParams.delete('prior');a.href=url.href;
    }
    add(notice,'small','Ниже — цены на момент добавления. Для бронирования откройте актуальный вариант выше.')
   }catch{notice.textContent='Не удалось обновить цены. Повторите проверку.'}
   finally{check.disabled=false}
  }
 }
 function compareHome(card,h,url){
  const button=document.createElement('button');button.type='button';button.className='compare-home';
  function refresh(){
   button.textContent=chosen.has(h.id)?'Убрать из сравнения':'Сравнить';
   button.setAttribute('aria-pressed',String(chosen.has(h.id)));
   compare.hidden=!chosen.size;compare.querySelector('summary').textContent='Сравнение · '+chosen.size+' из 3';
   const box=compare.querySelector('div');box.replaceChildren();
   for(const {item,link,toggle} of chosen.values()){
    const section=document.createElement('section'),a=document.createElement('a'),remove=document.createElement('button');
    a.textContent=item.title;a.href=link;section.append(a);
    const q=new URL(link).searchParams;
    if(q.get('start')){
     const fee=Math.round(item.total*9)/100;
     add(section,'p',[q.get('start'),q.get('finish')].map(v=>v.split('-').reverse().join('.')).join(' — '));
     add(section,'strong',money(item.total)+' за весь срок');
     add(section,'p','Расчёт при 9% · онлайн '+money(fee)+' · при заселении '+money(Math.round((item.total-fee)*100)/100));
     if(item.deposit!=null)add(section,'p','С учётом залога понадобится '+money(item.total+Number(item.deposit))+'. После полного возврата залога расходы составят '+money(item.total)+'.');
     if(item.cancelPolicy==='free-v1')add(section,'p','Без штрафа по '+new Date(Date.parse(q.get('start'))-day).toLocaleDateString('ru-RU',{timeZone:'UTC'})+' включительно, по времени жилья');
    }
    for(const text of [q.get('start')?'Точные условия — при бронировании':money(item.total)+' за ночь без дат',item.district||'Район не указан','Спальных мест · '+(item.beds||'уточнить'),'Кроватей · '+(item.bedCount||'уточнить'),item.cancelPolicy==='free-v1'?(q.get('start')?'':'Без штрафа до дня заезда'):'Отмену уточните у хозяина',deposit(item),'До '+item.capacity+' гостей', 'Удобства · '+(convenience.filter(k=>item.amenities?.includes(k)).map(k=>labels[k]).join(', ')||'уточнить'),q.get('children')==='yes'?'Можно с детьми':'Дети · уточнить условия',q.get('pets')==='yes'?'Можно с питомцами':'Питомцы · уточнить условия']){
     if(text)add(section,'p',text)
    }
    if(chosen.size>1)for(const k of convenience){
     const value=x=>x.amenities?.includes(k)?'Есть':'Не указано';
     if(new Set([...chosen.values()].map(x=>value(x.item))).size>1)add(section,'p',labels[k]+' · '+value(item)).className='feature-diff';
    }
    remove.type='button';remove.textContent='Убрать';remove.onclick=()=>toggle.click();section.append(remove);box.append(section)
   }
   compareOptions(box)
  }
  button.onclick=()=>{
   if(chosen.has(h.id))chosen.delete(h.id);
   else if(chosen.size===3){compare.open=true;compare.querySelector('summary').textContent='Выбрано 3 из 3 · уберите один вариант';compare.querySelector('summary').focus();return}
   else chosen.set(h.id,{item:h,link:url.href,toggle:button});
   refresh()
  };
  button.textContent='Сравнить';card.append(button)
 }
 function deposit(h){return h.deposit==null?'Залог уточните у хозяина':+h.deposit?'Залог отдельно · '+Number(h.deposit).toLocaleString('ru')+' ₽':'Без залога'}

function counted(n,one,few,many){
 const a=n%100,b=n%10;
 return n+' '+(a>=11&&a<=14?many:b===1?one:b>=2&&b<=4?few:many)
}
 function recommendations(result,q){
  picks.replaceChildren();
  if(collection)return;
  const facets=result.facets||{};
  function link(label,changes){
   const a=document.createElement('a'),fields=new URLSearchParams(q);
   for(const [key,value] of Object.entries(changes))value?fields.set(key,value):fields.delete(key);
   a.href='/search?'+fields;a.textContent=label;picks.append(a)
  }
  if(el('filters')&&!chips){
   if(q.children)link('С детьми ×',{children:'',kids:''});
   if(q.kind)link(q.kind+' ×',{kind:''});
   if(q.pets)link('С питомцами ×',{pets:''})
  }
  const place=document.documentElement.dataset.city?'Жильё в Казани':result.destination||q.city||'Россия',amount=counted(result.count,'объект','объекта','объектов');
  document.title=place+' · '+amount+' — Простория';
  const desc=document.querySelector('meta[name="description"]');
  if(desc)desc.content=place+' · '+amount+' по выбранным условиям. '+(q.start?'Стоимость за весь срок.':'Базовые цены за ночь.');
  if(el('destination'))el('destination').textContent=place;
  if(result.destination&&el('destination')&&!document.documentElement.dataset.city){
   el('destination').textContent=[result.destination,q.region,q.district].filter(Boolean).join(' · ');

  }
  for(const key of locationFields){
   if(q[key])link(q[key]+' ×',key==='region'?{region:'',district:''}:{district:''});
   else if(result.destination&&(key==='region'||q.region||facets.region?.length<=1))
    for(const v of facets[key]||[])link(v,{[key]:v})
  }
  if(!result.count){
   if(q.start||q.finish)link('Посмотреть без дат',{start:'',finish:''});
   if(q.start&&q.finish){
    const shift=value=>new Date(Date.parse(value)+7*day).toISOString().slice(0,10);
    if(Date.parse(q.finish)>Date.parse(q.start)&&q.finish<'9999-12-25')
     link('Проверить на неделю позже',{start:shift(q.start),finish:shift(q.finish)})
   }
   if(!q.start&&!q.finish&&q.city)link('Все направления',{city:'',region:'',district:''});
   return
  }
  if(!q.kind)for(const k of facets.kind||[]){
   if(k==='Квартира'||k==='Дом')link(k==='Дом'?'Дома':'Квартиры',{kind:k})
  }
  if(facets.group?.includes('four')&&Number(q.people)<4)link('Для семьи · от 4 мест',{people:'4'});
  if(facets.group?.includes('wifi')&&!q.wifi)link('Для работы · Wi-Fi',{wifi:'yes'})
 }
 function hiddenValue(key,value){
  let node=form.elements[key];
  if(!node){node=document.createElement('input');node.type='hidden';node.name=key;form.append(node)}
  if(node.type==='checkbox')node.checked=!!value;
  else if(value)node.value=value;
  else node.remove()
 }
 const kids=()=>Number(form.elements.kids?.value)||0;
 const children=params.get('kids');
 if(/^[1-9]\d?$/.test(children)&&+children<+people.value){
  hiddenValue('kids',children);hiddenValue('children','yes')
 }
 if(document.querySelector('.atlas')&&params.get('wifi')==='yes')hiddenValue('wifi','yes');
 if(params.get('children')==='yes')hiddenValue('children','yes');
 function setupParty(){
  const open=document.createElement('button');
  open.type='button';open.className='party-open';open.setAttribute('aria-haspopup','dialog');
  open.setAttribute('aria-label','Выбрать число гостей');open.textContent='⌄';
  const wrap=document.createElement('div');wrap.className='party-field';
  people.before(wrap);wrap.append(people,open);
  const dialog=document.createElement('dialog');dialog.className='party-sheet';
  dialog.setAttribute('aria-labelledby','party-title');
  dialog.innerHTML='<header><h2 id="party-title">Кто едет?</h2><button type="button" aria-label="Закрыть без изменений">×</button></header>'+
   ['Взрослые','Дети'].map((title,i)=>'<div class="party-row"><b>'+title+'</b><button aria-label="Уменьшить число '+(i?'детей':'взрослых')+'">−</button><output aria-live="polite"></output><button aria-label="Увеличить число '+(i?'детей':'взрослых')+'">+</button></div>').join('')+
   '<label><input type="checkbox"> С питомцами</label><p>Дети входят в общее число гостей. Подберём жильё с подходящими правилами.</p><button class="party-apply">Готово</button>';
  document.body.append(dialog);
  const pet=dialog.querySelector('input'),rows=[...dialog.querySelectorAll('.party-row')];
  let draft;
  function paint(){
   rows.forEach((row,i)=>{
    const [minus,plus]=row.querySelectorAll('button');
    row.querySelector('output').value=draft[i];
    minus.disabled=draft[i]<=1-i;
    plus.disabled=draft[0]+draft[1]>=50;
    if(document.activeElement===minus&&minus.disabled)plus.focus();
    if(document.activeElement===plus&&plus.disabled)minus.focus()
   })
  }
  rows.forEach((row,i)=>row.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{draft[i]+=j?1:-1;paint()}));
  open.onclick=()=>{
   draft=[Math.max(1,(people.validity.valid?+people.value:1)-kids()),kids()];
   pet.checked=form.elements.pets.checked;paint();dialog.showModal();
   rows[0].querySelector('button:not(:disabled)')?.focus()
  };
  dialog.querySelector('header button').onclick=()=>dialog.close();
  const summary=()=>{
   const withPet=form.elements.pets.checked;
   el('people').closest('.party').querySelector('label').textContent=kids()||withPet?(+people.value-kids())+' взр.'+(kids()?' · '+kids()+' дет.':'')+(withPet?' · питомцы':''):'Всего гостей'
  };
  people.addEventListener('input',()=>{
   if(kids()>=+people.value){hiddenValue('kids','');hiddenValue('children','')}
   summary()
  });
  form.elements.pets.addEventListener('change',summary);
  form.elements.children?.addEventListener('change',()=>{if(!form.elements.children.checked){hiddenValue('kids','');summary()}});
  dialog.querySelector('.party-apply').onclick=()=>{
   people.value=String(draft[0]+draft[1]);
   if(kids()||draft[1])hiddenValue('children',draft[1]?'yes':'');
   hiddenValue('kids',draft[1]||'');
   form.elements.pets.checked=pet.checked;
   for(const event of ['input','change'])people.dispatchEvent(new Event(event,{bubbles:true}));
   form.elements.pets.dispatchEvent(new Event('change',{bubbles:true}));
   dialog.close()
  };
  summary();dialog.onclose=()=>open.focus({preventScroll:true})
 }
 setupParty();
 const atlas=document.querySelector('.atlas');
 if(atlas){
  const plan=document.createElement('div');plan.className='week-plan';
  plan.innerHTML='<div class="plan-row"><button type="button" aria-expanded="false" aria-controls="weekends"><i data-lucide="calendar-days"></i>Выходные</button>'+
   ['С семьёй','Для работы','За городом'].map((name,i)=>'<button type="button" aria-pressed="false"><i data-lucide="'+['users','laptop','trees'][i]+'"></i>'+name+'</button>').join('')+
   '</div><div id="weekends" hidden><label>Заезд<select></select></label><label>Ночей<select></select></label><output aria-live="polite"></output><button type="button">Выбрать даты</button></div><div class="plan-note" aria-live="polite"></div>';
  atlas.before(plan);plan.after(memory);
  const [toggle,...modes]=plan.querySelectorAll('.plan-row button'),panel=el('weekends'),[friday,nights]=panel.querySelectorAll('select');
  const short=d=>new Date(d).toLocaleDateString('ru',{day:'numeric',month:'short',timeZone:'UTC'});
  const base=Date.parse(today),offset=(12-new Date(base).getUTCDay())%7;
  for(let n=0;n<6;n++){
   const t=base+(offset+7*n)*day;friday.add(new Option('Пт, '+short(t),t))
  }
  for(let i=1;i<=7;i++)nights.add(new Option(i,i,false,i===2));
  function preview(){
   const a=+friday.value,b=a+day*nights.value;
   panel.querySelector('output').textContent=short(a)+' — '+short(b);
   return [a,b]
  }
  friday.onchange=nights.onchange=preview;preview();
  toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))};
  panel.querySelector('button').onclick=()=>{
   [start.valueAsNumber,finish.valueAsNumber]=preview();
   for(const f of [start,finish])f.dispatchEvent(new Event('input',{bubbles:true}));
   toggle.lastChild.textContent=panel.querySelector('output').textContent;
   toggle.click();form.querySelector('.go').focus()
  };
  for(const f of [start,finish])f.addEventListener('input',()=>toggle.lastChild.textContent='Выходные');
  const rules=[['children','yes','Можно с детьми'],['wifi','yes','Wi-Fi'],['kind','Дом','Тип жилья — дом. Уточните расположение на карте']];
  function describe(){
   const lines=[];
   rules.forEach(([key,value,label],i)=>{
    const active=form.elements[key]?.value===value;
    modes[i].setAttribute('aria-pressed',String(active));if(active)lines.push(label)
   });
   plan.lastElementChild.textContent=lines.join(' · ')
  }
  modes.forEach((btn,i)=>btn.onclick=()=>{
   const [key,value]=rules[i],on=btn.getAttribute('aria-pressed')==='true';
   if(key==='kind'){
    if(!Array.from(kind.options).some(o=>o.value===value))kind.add(new Option(value,value));
    kind.value=on?'':value;kind.parentElement.hidden=false;kind.dispatchEvent(new Event('input',{bubbles:true}))
   }else{
    hiddenValue(key,on?'':value);
    if(on&&key==='children'){hiddenValue('kids','');people.dispatchEvent(new Event('input',{bubbles:true}))}
   }
   describe()
  });
  kind.addEventListener('change',describe);people.addEventListener('change',describe);describe()
 }
 function validate(){
   const first=start.valueAsNumber;
   const shift=n=>new Date(first+n*day).toISOString().slice(0,10);
   if(Number.isFinite(first)&&start.value>=today&&start.value<'9999-10-01'){
     finish.min=shift(1);finish.max=shift(90)
   }else{finish.min=today;finish.removeAttribute('max')}
   el('budget').textContent=start.value&&finish.value?'Бюджет за весь срок, ₽':'Бюджет за ночь, ₽';
   high.setCustomValidity(low.value&&high.value&&+low.value>+high.value?'Максимальная цена ниже минимальной':'');
   start.setCustomValidity(!start.value&&finish.value?'Выберите дату заезда':'');
   const n=(finish.valueAsNumber-start.valueAsNumber)/day;
   finish.setCustomValidity(start.value&&!finish.value?'Выберите дату выезда':n<=0?'Выезд должен быть позже заезда':n>90?'Выберите не более 90 ночей':'');
 }
 const errors=document.createElement('p');
 errors.dataset.tone='error';errors.id='search-error';errors.setAttribute('role','alert');form.after(errors);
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
   if(field.closest("#filters"))(field.closest("fieldset,label")||field).after(errors);
   else form.after(errors);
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
   if(feedback()){remember();return}
   if(invalid?.closest('.more-filters'))invalid.closest('.more-filters').open=true;
   event.preventDefault();
   const panel=invalid.closest('#filters');
   if(panel?.hidden)el('filter-toggle').click();
   const first=invalid;
   const jump=document.createElement('button');
   jump.type='button';jump.textContent='Исправить поле';
   jump.onclick=()=>first.focus();
   errors.append(' ',jump);
   invalid.focus();invalid.scrollIntoView({block:'center'});
 });
 // Only fixed categories. Never store input, labels, URL or account identifiers.
 let exitIssue=null;
 form.addEventListener('submit',()=>{
  if(!invalid){exitIssue=null;return}
  const name=['city','people','start','finish','low','high','rooms','bedCount'].includes(invalid.name)?invalid.name:'filter';
  const type=['valueMissing','badInput','rangeUnderflow','rangeOverflow','stepMismatch','customError'].find(k=>invalid.validity[k])||'invalid';
  exitIssue={name,type};
 });
 document.addEventListener('input',ev=>{if(ev.target.form===form)exitIssue=null});
 addEventListener('pagehide',()=>{
  if(!exitIssue)return;
  try{
   const key='prostoria.searchExits.v1',counts=JSON.parse(sessionStorage.getItem(key)||'{}');
   const group=exitIssue.name+'.'+exitIssue.type;
   counts[group]=(Number(counts[group])||0)+1;
   sessionStorage.setItem(key,JSON.stringify(counts))
  }catch{}
  exitIssue=null
 });
 form.noValidate=true;
 validate();
 async function suggestRemoval(q,payload,version,actions){
   const keys=['high','low','kind','rooms','beds','bedCount',...convenience,'pets'].filter(k=>q[k]);
   for(const k of keys.slice(0,3)){
    const probe={...payload};delete probe[k];
    try{
     const r=await api('search',probe);
     if(version!==generation||!actions.isConnected)return;
     if(!r.homes.length)continue;
     const button=add(actions,'button','Убрать «'+caption(k,q)+'» · '+counted(r.count,'вариант','варианта','вариантов'));
     button.type='button';button.onclick=()=>location.assign(without(k));
     actions.prepend(button);return
    }catch{return}
   }
 }
 function alternatives(q,cities,payload,version){
   const box=el('next-search');
   const guide=Object.values(guides).find(g=>norm(g[0])===norm(q.city||''));
   const absent=guide&&!cities.some(c=>norm(c)===norm(guide[0]));
   state(absent?'В этом городе пока нет объявлений':'Нет подходящих вариантов',
    absent?'Можно проверить другие города с теми же датами и числом гостей.':'Попробуйте изменить даты, бюджет или число гостей.');
   if(!box)return;
   if(absent)picks.replaceChildren();
   box.hidden=false;
   const actions=add(box,'div','');
   const tip=add(box,'div','');
   tip.className='route-tip';
   tip.hidden=!guide;
   const body=add(tip,'div','');
   if(guide){
    const pic=add(tip,'img','');
    pic.alt='';pic.src=guide[3];pic.onerror=()=>pic.remove();
    add(body,'small','Идея для поездки · '+guide[0]);
    add(body,'h3',guide[1]);
    add(body,'p',guide[2]);
   }

   const action=(title,fn)=>{
    const btn=add(actions,'button',title);btn.type='button';btn.onclick=fn;
   };
   const other=[...el('towns').querySelectorAll('a')].slice(1).filter(a=>norm(a.textContent)!==norm(q.city||''));
   const filtered=[...el('filters').querySelectorAll('input,select')].some(e=>e.type==='checkbox'?e.checked:e.value!=='');
   if(!absent&&filtered&&chips&&!bbox&&!collection&&el('examples').hidden)suggestRemoval(q,payload,version,actions);
   if(!absent&&filtered)action('Сбросить фильтры',()=>el('reset').click());
   if(!absent&&q.start){
    action('Изменить даты',()=>start.focus());
    if(!collection&&el('options')){
     el('options').hidden=false;el('order').closest('label').hidden=true;el('order-note').textContent='';
     flexible(payload,null,version)
    }
   }
   if(other.length===1)action('Проверить · '+other[0].textContent,()=>other[0].click());
   if(other.length>1)action('Все города',()=>el('towns').querySelector('a').click());
   action('Изменить город',()=>{city.focus();city.select()});
 }
 function state(title,detail='',retry=false){
   const box=el('next-search');
   if(box){box.hidden=true;box.replaceChildren()}
   if(el('place-index'))el('place-index').hidden=true;
   el('heading').textContent=title;
   el('message').textContent=detail;
   el('retry').hidden=!retry;
   el('message').dataset.tone=retry?'error':'';
   nearby.disconnect();el('cards').replaceChildren();
 }
 async function api(action,fields){
   if(!['search','photo'].includes(action))throw TypeError('Только чтение');
   const signal=action==='search'?controller.signal:null,request=new AbortController();
   const abort=()=>request.abort();
   signal?.addEventListener('abort',abort,{once:true});
   let timedOut=false;
   const timer=setTimeout(()=>{timedOut=true;abort()},15000);
   try{
    const response=await fetch('https://api.stayra.ru/',{
     method:'POST',credentials:'omit',redirect:'error',signal:request.signal,
     headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,action})});
    if(!response.ok){
     const result=await response.json().catch(()=>null);
     throw Object.assign(Error('network'),{status:response.status,trace:/^[a-f0-9]{16}$/.test(result?.trace)?' · Код '+result.trace:''})
    }
    const result=await response.json();
    if(action==='photo'){
     if(typeof result?.jpeg!=='string'||!result.jpeg)throw SyntaxError();
    }else{
     const homes=result?.homes;
     if(!Array.isArray(homes)||!Array.isArray(result.kinds)||!Array.isArray(result.cities)||
        !Number.isSafeInteger(result.count)||result.count<homes.length||homes.some(h=>!h||!price(h.id)||!(Number.isFinite(h.total)&&h.total>0)||!price(h.capacity)||
        typeof h.city!=='string'||typeof h.title!=='string'))throw SyntaxError();
    }
    return result
    }catch(error){
     if(timedOut)throw Object.assign(Error('timeout'),{timeout:true});
     throw error
   }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
 }
 const published=window.StayraData.LISTINGS;
 const points=Object.fromEntries(published.map(h=>[h.id,h.point]));
 window.samplePoints=points;
 function stayCost(h,q){
   const nights=q.start?(Date.parse(q.finish)-Date.parse(q.start))/day:1;
   return h.price*nights;
 }
 const money=n=>n.toLocaleString('ru')+' ₽';
 const add=(parent,tag,text)=>{const x=document.createElement(tag);x.textContent=text;parent.append(x);return x};
 function details(h,q,amount,opener){
   Saved.recent(h.id);
   const body=el('sample-body'),dialog=el('sample');
   body.replaceChildren();
   add(body,'h2',h.title).id='sample-name';
   add(body,'p',h.city+' · '+h.area+' · ЖК «Берег»');
   const img=add(body,'img',''),controls=add(body,'div','');
   controls.className='photo-controls';
   const prev=add(controls,'button','←'),caption=add(controls,'small',''),next=add(controls,'button','→');
   prev.ariaLabel='Предыдущее фото';next.ariaLabel='Следующее фото';caption.ariaLive='polite';
   let i=0;
   function photo(delta){
     i=(i+delta+h.photos.length)%h.photos.length;
     Object.assign(img,h.photos[i]);caption.textContent=(i+1)+' / '+h.photos.length+' · '+img.alt;
   }
   prev.onclick=()=>photo(-1);next.onclick=()=>photo(1);photo(0);
   dialog.onkeydown=e=>{if(e.key==='ArrowRight')photo(1);if(e.key==='ArrowLeft')photo(-1)};
   add(body,'strong',amount);
   if(q.start)add(body,'p',[q.start,q.finish].map(d=>new Date(d+'T12:00').toLocaleDateString('ru')).join(' — ')+' · Гостей — '+q.people);
   if(q.start)add(body,'p','Ночей — '+((Date.parse(q.finish)-Date.parse(q.start))/day));
   add(body,'p','Проверьте выбранные ночи в карточке. Если мгновенная бронь недоступна, можно написать хозяину.');
   const rules=add(body,'a','Тариф и порядок заселения');
   rules.href='/details#flat';rules.className='rate-link';
   const link=add(body,'a','Позвонить хозяину');
   link.href='tel:+79953672998';
   add(body,'h3','86 м² · 6 этаж из 8 · до 6 гостей');
   add(body,'p','Две отдельные спальни с двуспальными кроватями и гостиная с раскладным диваном. На балконе вид на Казанку. Рядом центр семьи «Казан» и набережная.');
   add(body,'p','Wi-Fi, кондиционеры, кухня с духовкой и СВЧ, стиральная машина, ванна и душевая, два санузла. Бельё и полотенца включены. В доме есть лифт.');
   add(body,'h3','Условия проживания');
   add(body,'p','Заезд с 14:00 по паспорту, выезд до 12:00. Курение и шумные вечеринки запрещены.');
   add(body,'p','Возвратный залог 3 000 ₽ оплачивается отдельно.');
   dialog.onclose=()=>opener.focus({preventScroll:true});dialog.showModal();dialog.scrollTop=0;
 }
 function inside(h,box){
   if(!box)return true;
   const [s,w,n,e]=box.split(',').map(Number),point=points[h.id];
   if(!point)return false;
   const [y,x]=point;
   return y>=s&&y<=n&&(w<e?x>=w&&x<=e:x>=w||x<=e);
 }
 let opened=false;
 const norm=v=>v.trim().replace(/\s+/gu,' ').toLowerCase().replaceAll('ё','е');
 function cityLinks(cities,q){
   const links=el('towns');links.replaceChildren();
   for(const name of ['',...cities]){
     const link=document.createElement('a');
     link.textContent=name||'Все города';
     if(norm(q.city||'')===norm(name))link.setAttribute('aria-current','page');
     const url=new URL('/search',location.href);
     url.search=new URLSearchParams({...q,city:name});url.searchParams.delete('region');url.searchParams.delete('district');
     url.hash='towns';link.href=url;
     link.onclick=event=>{
       if(event.ctrlKey||event.metaKey||event.shiftKey)return;
       event.preventDefault();city.value=name;resetPlace();validate();
       if(!feedback()){form.requestSubmit();return}if(form.reportValidity()){remember();url.search=new URLSearchParams(new FormData(form));location.assign(url)}
     };
     links.append(link);
   }
 }
 function showPublished(q){
   const query=norm(q.city||'');
   const exactCity=Array.from(el('cities').options).some(o=>norm(o.value)===query);
   const terms=query.split(' ');
   const matches=h=>exactCity?norm(h.city)===query:terms.every(word=>norm(h.city+' '+h.title+' '+h.area).includes(word));
   const rows=published.filter(h=>(!collection||Saved.list().includes(h.id))&&inside(h,q.bbox)&&(!q.rooms||h.rooms===+q.rooms)&&convenience.every(k=>!q[k]||h.amen.includes(k))&&matches(h)&&
     (!q.kind||StayraData.TYPES[h.type]===q.kind)&&(!q.pets||h.pets)&&h.guests>=+q.people&&
     (!q.low||stayCost(h,q)>=+q.low)&&(!q.high||stayCost(h,q)<=+q.high))
     .sort((a,b)=>a.price-b.price);
   const grid=el('samples');grid.replaceChildren();
   el('examples').hidden=!rows.length;
   for(const h of rows){
     const card=document.createElement('article');
     const value=stayCost(h,q);
     const amount=money(value)+(q.start?' за весь срок':' за ночь');
     Object.assign(add(card,'img',''),h.photos[0]);
     add(card,'h3',h.title);
     comforts(add(card,'p',h.city+' · '+h.area+' · 86 м² · до 6 гостей'),h.amen);
     add(card,'strong',amount);
     const open=add(card,'button','Фото и условия');
     open.onclick=()=>details(h,q,amount,open);
     card.dataset.sample=h.id;grid.append(card);card.append(Saved.button(h.id));
     if(params.get('object')===h.id.slice(1)&&!opened){opened=true;open.click()}

   }
 }
 const price=n=>Number.isSafeInteger(+n)&&+n>0;
 const light=navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||'');
 const pendingPhotos=new WeakMap();
 const nearby=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries)if(isIntersecting){
    nearby.unobserve(target);pendingPhotos.get(target)?.()
   }
 },{rootMargin:'180px'});
 function render(h,total,n,q){
   const card=document.createElement('article');
   function append(tag,text){
     const x=document.createElement(tag);x.textContent=text;card.append(x);return x;
   }
   if(h.photos?.length){
     const img=append('img','');img.alt='';img.width=800;img.height=500;img.style.height='auto';img.classList.add('loading-photo');
     const request=()=>api('photo',{photo:String(h.photos[0]),width:devicePixelRatio>1?'640':'320'}).then(r=>{
       if(r.jpeg){img.onload=()=>{img.classList.toggle('uncropped',img.naturalWidth/img.naturalHeight<1||img.naturalWidth/img.naturalHeight>2);img.classList.remove('loading-photo')};img.src='data:image/jpeg;base64,'+r.jpeg}
     }).catch(()=>{img.alt='Фото недоступно';img.classList.remove('loading-photo')});
     if(light){
      const show=append('button','Показать фото');
      show.type='button';show.onclick=()=>{show.remove();request()}
     }else{pendingPhotos.set(img,request);nearby.observe(img)}
   }
   append('h3',h.title);
   if(n)append('small',counted((Date.parse(q.finish)-Date.parse(q.start))/day,'ночь','ночи','ночей')+' · '+counted(+(q.people||1),'гость','гостя','гостей'));
   comforts(append('p',[h.city,h.region,h.district].filter(Boolean).join(' · ')+' · '+h.kind+' · До '+h.capacity+' чел.'),h.amenities);
   const basis={owner:'Право собственности',representative:'Полномочия представителя',lease:'Разрешение на сдачу по договору'}[h.proof?.basis];
   if(basis&&+h.proof.created>0)append('p','Проверено · '+basis+' · '+new Date(h.proof.created*1000).toLocaleDateString('ru'));
   if(h.discountPercent&&h.originalTotal>total){
     const label=document.createElement('small');label.className='comfort-summary';
     label.textContent='−'+h.discountPercent+'% за срок · экономия '+(h.originalTotal-total).toLocaleString('ru')+' ₽';
     card.querySelector('p').append(label)
   }
   if(h.extraNight)append('small','Включена доплата за гостей · '+money(h.extraNight)+' за ночь до скидки');
   card.dataset.price=total;
   if(h.stars>0)card.dataset.stars=h.stars;
   if(el('options')){
    const note=document.createElement('small');note.className='comfort-summary';
    note.textContent=(h.stars>0&&h.reviewCount>0?'★ '+Number(h.stars).toLocaleString('ru')+(h.reviewCount?' · отзывов '+Number(h.reviewCount):'')+' · ':'Пока без отзывов · ')+'Условия бронирования в карточке';
    card.querySelector('p').append(note)
   }
   append('strong',total.toLocaleString('ru')+(n?' ₽ за весь срок':' ₽ за ночь по базовой цене'));
   const pretty=document.documentElement.dataset.homes?.split(',').includes(String(h.id));
   const url=new URL(pretty?'/home-'+h.id:'/hub',location.href);
   url.search=new URLSearchParams({...q,home:h.id});if(q.pets)url.searchParams.set("animal","yes");if(pretty)url.searchParams.delete('home');else url.hash='catalog';
   const view=append('a','Посмотреть жильё');view.href=url;view.dataset.listingLink='';
   view.setAttribute('aria-label',h.title+' · '+card.querySelector('strong').textContent+' · Посмотреть жильё');
   view.onclick=()=>{window.pathStats?.choose(h.id);history.replaceState({...history.state,listing:String(h.id),listingTop:card.getBoundingClientRect().top,listingWidth:innerWidth},'')};
   if(compare){
    const small=document.createElement('small');small.className='comfort-summary';small.textContent=deposit(h);card.querySelector('p').append(small);
    compareHome(card,h,url)
   }
   card.dataset.location=[h.district,h.city].filter(Boolean).join(', ');
   card.style.contentVisibility='auto';card.style.containIntrinsicSize='auto 400px';card.dataset.home=h.id;if(Array.isArray(h.point)&&h.point.length===2&&h.point.every(Number.isFinite))card.dataset.point=h.point.map(v=>v.toFixed(2)).join(',');el('cards').append(card);card.append(Saved.button(h.id));Saved.folderMenu(card,h.id);Saved.historyButton(card,h.id);
 }
 let bbox=el('geo')?history.state?.bounds:null,controller;
 let generation=0,next=null,active;
 const more=el('more');
 function flexible(payload,home,key){
  const button=el('flex'),box=el('flex-list');
  if(!button)return;
  box.replaceChildren();button.disabled=false;
  button.hidden=!payload.start||!payload.finish||!!collection;
  button.textContent=home?'Сравнить даты':'Найти ближайшие даты';
  button.setAttribute('aria-expanded','false');
  const iso=n=>new Date(n).toISOString().slice(0,10);
  const first=Date.parse(payload.start),nights=(Date.parse(payload.finish)-first)/day;
  const stamp=v=>v.split('-').reverse().join('.');
  const childCount=kids();
  let run=0;
  button.onclick=()=>{
   run++;
   if(box.childElementCount){box.replaceChildren();button.setAttribute('aria-expanded','false');return}
   button.setAttribute('aria-expanded','true');
   add(box,'strong',home?home.title+' · '+money(home.total):'Ищем в пределах недели от заезда');
   add(box,'p','Ночей · '+nights+'. Сохраняем гостей и фильтры. Исходные даты не изменятся.');
   const tools=add(box,'div',''),out=add(box,'div','');
   tools.className='window-tools';
   const offsets=Array.from({length:14},(_,i)=>(i%2?1:-1)*(1+Math.floor(i/2)));
   const friday=(5-new Date(first).getUTCDay()+7)%7;
   const weekend=friday>=5?friday-7:friday;
   const month=[];
   for(let i=0;i<31;i++){
    const t=Date.parse(payload.start.slice(0,8)+'01')+i*day;
    if(iso(t).slice(0,7)===payload.start.slice(0,7)&&iso(t+nights*day-1).slice(0,7)===payload.start.slice(0,7))month.push((t-first)/day)
   }
   function tool(text,values,mode){
    const btn=add(tools,'button',text);btn.type='button';
    btn.onclick=async()=>{
     const ticket=++run,valid=()=>key===generation&&ticket===run&&navigator.onLine;
     for(const b of tools.children)b.setAttribute('aria-pressed',String(b===btn));
     out.replaceChildren();
     const status=add(out,'p','Проверяем даты…');
     if(mode==='month'){
      const stop=add(out,'button','Остановить поиск');stop.type='button';
      stop.onclick=()=>{run++;status.textContent='Поиск остановлен. Исходные даты сохранены.';stop.remove();btn.focus()};
     }
     const found=[];let failed=0;
     const dates=values.filter(i=>iso(first+i*day)>=today);
     for(const i of dates){
      if(!valid())return;
      const start=iso(first+i*day),finish=iso(first+(i+nights)*day);
      const data={...payload,start,finish};
      if(home)data.ids=String(home.id);
      try{
       const item=i===0&&home?home:(await api('search',data)).homes.find(x=>!home||x.id===home.id);
       if(!valid())return;
       if(item&&(!data.high||item.total<=+data.high)&&(!data.low||item.total>=+data.low))found.push({start,finish,item});
      }catch{if(!valid())return;failed++}
      status.textContent='Проверено дат заезда · '+(dates.indexOf(i)+1)+' из '+dates.length;
      if(mode==='near'&&found.length===3)break;
     }
     if(!valid())return;
     out.querySelector('button')?.remove();
     if(mode==='month')found.sort((a,b)=>a.item.total-b.item.total);
     status.textContent=(failed?'Часть дат не удалось проверить. ':'')+(found.length?
      mode==='month'?'Минимум среди проверенных дат · '+stamp(found[0].start).slice(3):'Варианты за весь срок':
      !dates.length?'Нет подходящих дат в этом периоде.':'Доступных вариантов по фильтрам не найдено.');
     for(const {start,finish,item} of found.slice(0,mode==='month'?1:3)){
      const pretty=document.documentElement.dataset.homes?.split(',').includes(String(item.id));
      const link=new URL(pretty?'/home-'+item.id:'/hub',location.href);
      link.search=new URLSearchParams({...payload,start,finish});
      if(!pretty){link.searchParams.set('home',item.id);link.hash='catalog'}
      if(childCount)link.searchParams.set('kids',childCount);
      if(payload.pets==='yes')link.searchParams.set('animal','yes');
      const a=add(out,'a',stamp(start)+' — '+stamp(finish));a.href=link;
      if(!home)add(a,'span',item.title);
      const delta=home?home.total-item.total:0;
      add(a,'strong',money(item.total)+(delta>0?' · дешевле на '+money(delta):delta<0?' · дороже на '+money(-delta):home?' · та же цена':''));
      if(item.originalTotal>item.total)add(a,'small','В цену уже включена скидка '+money(item.originalTotal-item.total));
     }
    };
    return btn
   }
   const initial=tool(home?'± 1 день':'До трёх вариантов',home?[-1,1]:offsets,'near');
   if(nights<=2)tool('Пт–вс · '+stamp(iso(first+weekend*day)),nights===2?[weekend]:[weekend,weekend+1],'weekend');
   if(home&&month.length)tool('Минимум за месяц',month,'month');
   initial.click()
  };
 }
 let known=[],timer,seq=0;
 const options=document.createElement('div');options.className='city-options';options.id='city-options';city.setAttribute('aria-controls',options.id);options.setAttribute('role','group');options.setAttribute('aria-label','Уточнить город');
 form.after(options);
 const normalizeCity=()=>{city.value=city.value.trim().replace(/\s+/gu,' ');const hit=known.find(k=>norm(k)===norm(city.value));if(hit)city.value=hit};
 function suggest(){
  clearTimeout(timer);const ticket=++seq;options.replaceChildren();
  const text=norm(city.value);if(!text)return;
  const matches=known.filter(k=>norm(k).includes(text));
  function display(list){
   options.replaceChildren();
   for(const [name,region] of list.slice(0,8)){
    const btn=document.createElement('button');btn.type='button';
    btn.textContent=[name,region].filter(Boolean).join(' · ');
    btn.onclick=()=>{
     city.value=name;resetPlace();if(region)hiddenValue('region',region);
     ++seq;options.replaceChildren();if(region)options.textContent='Выбран регион · '+region;
     start.focus()
    };options.append(btn)
   }
  }
  display(matches.map(name=>[name,'']));
  const name=matches.find(k=>norm(k)===text);
  if(name)timer=setTimeout(async()=>{
   try{
    const r=await api('search',{city:name,people:'1'});
    if(ticket!==seq)return;
    const regions=r.facets?.region?.filter(s=>typeof s==='string'&&s);
    if(regions?.length)display(regions.map(region=>[name,region]))
   }catch{}
  },300)
 }
 city.removeAttribute('list');city.addEventListener('input',suggest);
 city.addEventListener('keydown',e=>{
  if(e.key==='Escape'){++seq;options.replaceChildren()}
  if(e.key==='ArrowDown'&&options.firstElementChild){e.preventDefault();options.firstElementChild.focus()}
 });
 form.addEventListener('submit',normalizeCity,true);
 function inventory(cities,ok){
  known=[...new Set([...cities,...Object.values(guides).map(g=>g[0])])];
  if(document.activeElement===city&&!form.elements.region)suggest();
  for(const btn of document.querySelectorAll('[data-story]')){
   const name=guides[btn.dataset.story][0];
   const available=cities.some(k=>norm(k)===norm(name));
   let badge=btn.querySelector('.city-state');
   if(!badge){badge=document.createElement('span');badge.className='city-state';btn.append(badge)}
   badge.textContent=!ok?'Путеводитель':available?'Есть жильё':'Только гид';
   btn.dataset.inventory=!ok?'unknown':available?'yes':'no'
  }
 }
 function filters(result,q){
   inventory(result.cities,true);
   el('cities').replaceChildren(...result.cities.map(v=>new Option(v,v)));
   const current=kind.value;
   const options=new Set(result.kinds);
   if(current)options.add(current);
   kind.replaceChildren(new Option('Любой',''),...Array.from(options,v=>new Option(v,v)));
   kind.value=current;
   kind.parentElement.hidden=!options.size;
 }
 function disconnect(){
   generation++;
   controller?.abort();
   more.hidden=true;
   for(const id of ['examples','options','compare'])if(el(id))el(id).hidden=true;
   state('Поиск приостановлен','Когда связь восстановится, проверим цены и даты заново.');
 }
 addEventListener('offline',disconnect);
 addEventListener('online',()=>load());
 async function load(append=false){
   if(!navigator.onLine)return disconnect();
   controller?.abort();controller=new AbortController();
   const key=++generation;
   const q=append?active:Object.fromEntries(new FormData(form));
   if(!append&&bbox)q.bbox=bbox;
   const previous=el('cards').childElementCount;
   more.hidden=true;
   if(!append){
     if(compare){chosen.clear();compare.hidden=true;compare.open=false;compare.querySelector('div').replaceChildren()}
     if(el('options'))el('options').hidden=true;
     summaryFilters(q);picks.replaceChildren();active=q;next=null;el('examples').hidden=true;
     if(!form.checkValidity()||['start','finish'].some(k=>params.get(k)&&!q[k])){
       state('Проверьте параметры поиска','Укажите обе даты или оставьте обе пустыми. Проверьте диапазон цен.');return;
     }
     state('Проверяем предложения…');
   }else el('message').textContent='Загружаем следующие варианты…';
   try{
     const payload={...q};if(!payload.bedCount)delete payload.bedCount;if(!payload.beds)delete payload.beds;delete payload.kids;delete payload.folder;delete payload.favs;delete payload.recent;
     if(collection){
       if(!await Saved.ready)await Saved.sync();
       if(key!==generation)return;
       if(key!==generation)return;
       payload.ids=Saved.list().filter(x=>!x.startsWith('l')).join(',');
     }
     const result=await api('search',append?{...payload,cursor:next}:payload);
     if(key!==generation)return;
     const homes=result?.homes;
     if(!append){
       recommendations(result,q);
       const cities=[...new Set([...result.cities,...published.map(h=>h.city)])];
       cityLinks(cities,q);
       choiceLinks();
       filters({cities,kinds:[...new Set([...result.kinds,...published.map(h=>StayraData.TYPES[h.type])])]},q);
       showPublished(q);
     }
     if(!append&&!collection&&el('filters')&&!bbox)window.pathStats?.search(homes.length>0);
     if(collection&&!homes.length&&!append){
       if(el('examples').hidden&&el('next-search')&&!q.bbox){emptyChoices();return}
       state(collection==='favs'?'Избранное':'Недавно смотрели',el('examples').hidden?'Здесь пока нет доступных вариантов. Проверьте фильтры или откройте каталог.':'Доступность мгновенной брони указана в карточке.');return
     }
     if(q.bbox&&!homes.length&&el('examples').hidden){state('В этой области ничего не найдено','Расширьте карту или снимите ограничение.');return}
     if(!homes.length&&!el('examples').hidden){state('Найдено вариантов — '+el('samples').childElementCount,'Доступность мгновенной брони указана в карточке.');return}
     if(!homes.length&&!append){alternatives(q,result.cities.concat(published.map(h=>h.city)),payload,key);return}
     el('heading').textContent='Найдено вариантов — '+(result.count+el('samples').childElementCount);
     const seen=new Set(Array.from(el('cards').children,c=>c.dataset.home));
     for(const h of homes){
       const id=String(h.id);
       if(seen.has(id))continue;
       seen.add(id);render(h,+h.total,!!q.start,q)
     }
     const index=el('place-index');
     if(index){
      const links=Array.from(el('cards').children,card=>{
       const item=document.createElement('li'),link=document.createElement('a');
       link.textContent=card.querySelector('strong').textContent+' · '+(card.dataset.location||'Район не указан')+' — '+card.querySelector('h3').textContent;
       link.href=card.querySelector('a[data-listing-link]').href;
       link.onclick=()=>window.pathStats?.choose(card.dataset.home);
       item.append(link);return item
      });
      index.hidden=!links.length;
      index.querySelector('ul').replaceChildren(...links.sort((a,b)=>a.textContent.localeCompare(b.textContent,'ru')))
     }
     next=result.next;
     if(el('options')){
      el('options').hidden=false;
      el('order').closest('label').hidden=Number(result.count)<=1&&!next;
      el('order-note').textContent=next?'Сортировка среди загруженных вариантов':'Сортировка по всей выдаче';
      if(!append)flexible(payload,homes[0],key)
     }
     more.hidden=!next;
     const extra=el('samples').childElementCount,count=el('cards').childElementCount+extra;
     el('message').dataset.tone='';
     el('message').textContent=(q.start?'Цены за весь срок':'Базовые цены за ночь')+' · Показано '+count+' из '+(result.count+extra);
     const pressure=result.pressure;
     if(Number.isSafeInteger(pressure?.sample)&&Number.isSafeInteger(pressure.booked)&&pressure.sample>=30&&pressure.booked*5>=pressure.sample*4&&pressure.booked<=pressure.sample)
      el('message').textContent+=' · На часть этих дат или весь срок есть брони у '+Number(pressure.booked)+' из '+Number(pressure.sample)+' отдельных домов и квартир города в Простории.';
     if(!append||filling){
      const remembered=history.state?.listing;
      if(remembered&&homes.some(h=>String(h.id)===remembered))requestAnimationFrame(()=>{
       if(key!==generation)return;
       const card=[...el('cards').children].find(c=>c.dataset.home===remembered);
       if(!card)return;
       const {listingTop,listingWidth}=history.state||{};
       if(listingWidth===innerWidth&&Number.isFinite(listingTop))scrollBy(0,card.getBoundingClientRect().top-listingTop);
       else card.scrollIntoView({block:'center'})
      });
      queueMicrotask(fillSorted)
     }
     if(append&&!filling)el('cards').children[previous]?.querySelector('a')?.focus();
   }catch(error){
     if(key!==generation)return;
     if(error.status===409){state('Результаты изменились','Обновите поиск, чтобы увидеть актуальные цены.',true);return}
     if([401,403].includes(error.status)){state('Нет доступа к подборке','Проверьте вход в профиль.',true);return}
     if(error.status===400){state('Проверьте параметры поиска','Измените даты, тип жилья или бюджет.');return}
     if(append){more.hidden=false;el('message').textContent='Не удалось загрузить продолжение. Повторите попытку.';return}
     inventory([],false);cityLinks(published.map(h=>h.city),q);showPublished(q);
     state(error.timeout?'Каталог не ответил за 15 секунд':error instanceof SyntaxError?'Не удалось прочитать ответ каталога':navigator.onLine?'Нет связи с каталогом':'Нет подключения к интернету','Ваш выбор сохранён. Повторите проверку.'+(error.trace||''),true);
   }
 }
 document.addEventListener('map-search',event=>{
   bbox=event.detail;load();
 });
 let filling=false;
 function needsMore(){
  return el('order')&&(el('order').value!=='price'||(history.state?.listing&&![...el('cards').children].some(c=>c.dataset.home===history.state.listing)))
 }
 async function fillSorted(){
  if(filling||!needsMore())return;
  filling=true;
  try{
   while(next&&!more.hidden&&needsMore()){
    const cursor=next;await load(true);if(next===cursor)break
   }
  }finally{filling=false}
 }
 document.addEventListener('sort-all',fillSorted);
 more.onclick=()=>load(true);
 el('message').setAttribute('role','status');
 el('retry').setAttribute('aria-describedby','message');
 el('retry').onclick=async()=>{
  const title=el('heading');
  title.tabIndex=-1;title.focus({preventScroll:true});
  await load();
  if(document.activeElement===title&&!el('retry').hidden)el('retry').focus()
 };
 load();
})();

(()=>{
 window.lucide?.createIcons();
 const dialog=document.querySelector('#story');
 if(!dialog)return;
 const lazy=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   const img=entry.target;img.src=img.dataset.src;lazy.unobserve(img)
  }
 },{rootMargin:navigator.connection?.saveData?'0px':'180px'});
 document.querySelectorAll('[data-story] img[data-src]').forEach(img=>lazy.observe(img));
 const control=document.querySelector('.scene-nav');
 if(control){
  const hero=control.closest('.travel'), title=hero.querySelector('h1');
  const label=control.querySelector('span'), toggle=control.querySelector('.scene-toggle');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const slides=[
   ['Красноярск',null,title.innerHTML],
   ['Казань','kazan.jpg','Пора сменить<br><i>вид из окна</i>'],
   ['Нижний Новгород','nn.jpg','Две реки —<br><i>один закат</i>'],
   ['Владивосток','vladivostok.webp','Утро пахнет<br><i>морем</i>'],
   ['Калининград','kaliningrad.jpg','Время идёт<br><i>пешком</i>'],
   ['Волгоград','volgograd.webp','У Волги<br><i>свой свет</i>'],
   ['Москва','moscow.jpg','У города<br><i>свой ритм</i>'],
   ['Санкт-Петербург','spb.jpg','Белые ночи<br><i>для двоих</i>'],
   ['Новосибирск','novosibirsk.webp','Обь уносит<br><i>все заботы</i>'],
   ['Екатеринбург','ekaterinburg.webp','Вечер зажёг<br><i>огни Урала</i>']
  ];
  const save=navigator.connection?.saveData===true;
  let n=0,stopped=motion.matches||save||/^(slow-)?2g$/.test(navigator.connection?.effectiveType),visible=true,serial=0;
  const layers=new Map();
  function prepare(i){
   if(!i)return Promise.resolve(null);
   if(layers.has(i))return layers.get(i);
   const request=new Promise(resolve=>{
    const layer=document.createElement('div'),img=new Image();
    layer.className='view-bg';layer.setAttribute('aria-hidden','true');
    img.onload=()=>{
     layer.style.setProperty('--landscape','url("'+img.src+'")');
     hero.append(layer);resolve(layer)
    };
    img.onerror=()=>{layers.delete(i);resolve(false)};
    img.fetchPriority='low';img.src='/img/'+slides[i][1]
   });
   layers.set(i,request);return request
  }
  const destination=control.querySelector('.scene-city');
  destination.onclick=()=>{
   const key=Object.keys(guides).find(k=>guides[k][0]===slides[n][0]);
   document.querySelector('[data-story="'+key+'"]')?.click();
  };
  destination.onfocus=sync;
  destination.onblur=()=>queueMicrotask(sync);
  control.hidden=false;
  const bar=document.createElement('b');
  bar.setAttribute('aria-hidden','true');
  label.append(bar);
  const clock=bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:8000,fill:'both'});
  function sync(){
   toggle.classList.toggle('stopped',stopped);
   toggle.setAttribute('aria-label',stopped?'Запустить слайд-шоу':'Остановить слайд-шоу');
   label.setAttribute('aria-live',stopped?'polite':'off');
   if(stopped||document.hidden||document.activeElement===destination||dialog.open||!visible||hero.matches(':has(#search-form:focus-within,.city-options:focus-within)')||document.querySelector('.week-plan:focus-within,.party-sheet[open],.more-filters:focus-within'))clock.pause();
   else clock.play();
  }
  async function change(step,automatic=false){
   const ticket=++serial,i=(n+step+slides.length)%slides.length;
   clock.currentTime=0;sync();
   const layer=await prepare(i);
   if(ticket!==serial||layer===false||(automatic&&clock.playState==='paused'))return;
   n=i;
   if(layer)void layer.offsetWidth;
   hero.querySelectorAll('.view-bg').forEach(node=>node.classList.toggle('shown',node===layer));
   label.firstChild.data=slides[n][0];
   if(!motion.matches){
    const old=title.cloneNode(true);
    old.setAttribute('aria-hidden','true');
    old.style.cssText='position:absolute;margin:0;pointer-events:none;top:'+title.offsetTop+'px;left:'+title.offsetLeft+'px';
    title.after(old);
    old.animate([{opacity:1},{opacity:0}],320).onfinish=()=>old.remove();
    title.animate([{opacity:0},{opacity:1}],{duration:650,delay:260,fill:'backwards'});
   }
   title.innerHTML=slides[n][2];
  }
  clock.onfinish=()=>{if(clock.playState==='finished')change(1,true)};
  toggle.onclick=()=>{stopped=!stopped;sync()};
  control.querySelectorAll('button:not(.scene-toggle,.scene-city)').forEach((btn,j)=>btn.onclick=()=>change(j?1:-1));
  dialog.addEventListener('close',sync);
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',sync);
  document.querySelector('.party-sheet')?.addEventListener('close',sync);
  document.addEventListener('focusin',sync);
  document.addEventListener('focusout',()=>queueMicrotask(sync));
  motion.addEventListener('change',()=>{if(motion.matches){stopped=true;sync()}});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(hero);
  sync();
 }
 const form=document.querySelector('#search-form'),city=form.elements.city,more=document.querySelector('.more-filters');
 document.querySelectorAll('[data-story]').forEach(btn=>btn.onclick=()=>{
  window.pathStats?.guide?.();
  const [place,title,copy]=guides[btn.dataset.story];
  dialog.querySelector('img').src=guides[btn.dataset.story][3];
  dialog.querySelector('h2').textContent=title;
  dialog.querySelector('p').textContent=copy;
  const available=[...document.querySelectorAll('#towns a')].some(a=>a.textContent===place);
  const cta=dialog.querySelector('.choose');
  dialog.querySelector('small').textContent='Идея для поездки · '+place;
  cta.textContent=available?'Найти жильё':'Проверить жильё';
  cta.onclick=()=>{
   dialog.close();city.value=place;city.dispatchEvent(new Event('input',{bubbles:true}));form.requestSubmit()
  };
  dialog.querySelector('.area-trip')?.remove();
  const district={kzn:'Вахитовский',krasnoyarsk:'Центральный',nn:'Нижегородский',moscow:'Тверской',sp:'Адмиралтейский',nsk:'Октябрьский',ekb:'Ленинский',coast:'Центральный',vladivostok:'Ленинский',kaliningrad:'Московский',volgograd:'Центральный'}[btn.dataset.story];
  const area=document.createElement('div');area.className='area-trip';
  area.textContent='Район для поиска рядом с маршрутом. Точный адрес жилья уточняйте у хозяина.';
  const find=document.createElement('button');find.type='button';find.textContent='Поиск · '+district+' район →';
  find.onclick=()=>{
   dialog.close();city.value=place;city.dispatchEvent(new Event('input',{bubbles:true}));
   const input=document.createElement('input');input.type='hidden';input.name='district';input.value=district;form.append(input);
   form.requestSubmit()
  };
  area.append(find);cta.before(area);
  dialog.querySelector('small').textContent=place+(available?' · Есть жильё':btn.dataset.inventory==='no'?' · Пока только путеводитель':' · Путеводитель');
  cta.textContent=available?'Жильё по всему городу':'Проверить весь город';
  dialog.showModal();dialog.scrollTop=0
 });
 if(more){
  const fields=[...more.querySelectorAll('input,select')];
  const sync=()=>{const n=fields.filter(f=>f.type==='checkbox'?f.checked:f.value).length;
   more.querySelector('summary').textContent='Фильтры'+(n?' · '+n:'')};
  more.addEventListener('input',sync);sync();
  form.addEventListener('submit',()=>{if(more.querySelector('[aria-invalid=true]'))more.open=true},true);
  fields.forEach(f=>f.addEventListener('invalid',()=>more.open=true));
  new MutationObserver(()=>{if(more.querySelector('[aria-invalid=true]'))more.open=true;sync()}).observe(more.querySelector('.refine'),{attributes:true,childList:true,subtree:true})
 }
})();

})();
