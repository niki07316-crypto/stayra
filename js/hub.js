(()=>{
const $=s=>document.querySelector(s), e=Stayra.esc, box=$('#space'), note=$('#feedback'), api='https://api.stayra.ru/';
const names={catalog:'Жильё хозяев',messages:'Сообщения',notices:'Уведомления',manage:'Мои объекты',review:'Модерация',claim:'Доступ модератора'};
const statuses={draft:'Черновик',pending:'На проверке',returned:'На доработке',live:'Опубликовано',archived:'В архиве'};
let page,thread,epoch=0,busy=false,homes=[],last=0;
function tell(msg='',error=false){note.className=error?'error':'';note.textContent=msg;if(error)note.scrollIntoView({block:'nearest'})}
async function call(action,data={}){
 const r=await fetch(api,{method:'POST',credentials:'include',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(15000)});
 const result=await r.json();
 if(!r.ok)throw Object.assign(new Error(result.error||'Ошибка сервера'),{status:r.status});
 return result
}
function failure(err){
 if(err.status===401){box.innerHTML='<section class="panel"><h2>Войдите в профиль</h2><p>Здесь доступны личные диалоги, уведомления и управление жильём.</p><a class="primary" href="account.html">Войти или зарегистрироваться</a></section>';tabs({});tell();return}
 tell(err.status||/[а-я]/i.test(err.message)?err.message:'Нет связи с сервером. Повторите попытку.',true);
 if(!box.childElementCount)box.innerHTML='<section class="panel"><h2>Сервис временно недоступен</h2><p>Для личного кабинета и объявлений хозяев нужно защищённое соединение с сервером.</p><div class="line"><button data-retry>Повторить</button><a class="textlink" href="search.html">Открыть демо-каталог →</a></div></section>'
}
const badge=n=>+n?'<span class="counter">'+Number(n)+'</span>':'';
function tabs(w){
 const counts={messages:w.threads?.reduce((s,t)=>s+Number(t.unread),0),notices:w.unread,review:w.queue?.filter(h=>h.status==='pending').length};
 $('#sections').innerHTML=Object.keys(names).filter(k=>k!=='claim'&&(k!=='review'||w.moderator)).map(k=>`<a href="#${k}" ${k===page?'aria-current="page"':''}>${names[k]} ${badge(counts[k])}</a>`).join('')
}
const date=t=>new Date(t*1000).toLocaleString('ru',{dateStyle:'short',timeStyle:'short'});
const money=n=>Number(n).toLocaleString('ru')+' ₽';
const form=(action,h,fields,label,primary=false)=>`<form data-action="${action}" data-home="${Number(h?.id)||''}" data-version="${Number(h?.version)||0}">${fields}<button class="${primary?'primary':''}">${label}</button></form>`;
const field=(label,key,value='',type='text',opts='required')=>`<label>${label}<input type="${type}" name="${key}" value="${e(value??'')}" ${opts}></label>`;
const area=(label,key,n,value='')=>`<label>${label}<textarea name="${key}" maxlength="${n}" required>${e(value??'')}</textarea></label>`;
const range=(opts='required')=>'<div class="fields">'+field('Заезд','start','','date',opts)+field('Выезд','finish','','date',opts)+'</div>';
function info(h){
 return `<small>${e(h.city)} · ${e(h.kind||'Жильё')} · мест — ${Number(h.capacity)||'—'}</small><h2>${e(h.title)}</h2><p class="copy">${e(h.description||'')}</p><strong class="list-price">${money(h.price)} за ночь</strong>`
}
function results({city='',capacity=1,start,finish}={}){
 if((start||finish)&&(!start||!finish||start>=finish))throw Error('Выберите заезд и более поздний выезд');
 const nights=(Date.parse(finish)-Date.parse(start))/86400000;
 $('#results').innerHTML=homes.filter(h=>h.city.toLowerCase().includes(city.trim().toLowerCase())&&h.capacity>=+capacity&&(!start||!h.periods.some(p=>start<p.finish&&finish>p.start))).map(h=>`<article class="panel">${info(h)}${nights?`<p>Итого за ${nights} ноч. — ${money(h.price*nights)}</p>`:''}<details><summary>Посмотреть календарь</summary>${monthWidget(h)}</details><details><summary>Написать хозяину</summary>${form('send',h,area('Сообщение','text',1000,start?`Здравствуйте! Можно остановиться с ${start} по ${finish}? Гостей — ${capacity}.`:''),'Отправить',true)}</details></article>`).join('')||
 '<article class="panel"><h2>'+(homes.length?'Нет подходящих вариантов':'Пока нет опубликованных объектов')+'</h2><p>Здесь появится жильё после модерации.</p><a class="textlink" href="search.html">Посмотреть демо-каталог →</a></article>'
}
function catalog(){
 box.innerHTML='<section class="panel">'+form('filter',null,'<div class="fields">'+field('Город','city','','text','placeholder="Вся Россия"')+field('Гости','capacity',1,'number','required min="1" max="50"')+'</div>'+range('min="'+Stayra.TODAY+'"'),'Найти жильё',true)+'</section><p>Даты уточняйте в переписке. Сообщение не создаёт бронь. Не переводите предоплату напрямую.</p><div class="grid-hub" id="results"></div>';results()
}
function editor(h={}){
 return form('edit',h,field('Название','title',h.title,'text','required maxlength="100"')+'<div class="fields">'+field('Город','city',h.city,'text','required maxlength="60"')+'<label>Тип жилья<select name="kind">'+['Квартира','Дом','Комната','Отель'].map(k=>'<option '+(h.kind===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'+field('Цена за ночь, ₽','price',h.price,'number','required min="1" max="9999999"')+field('Гостей до','capacity',h.capacity||2,'number','required min="1" max="50"')+'</div>'+area('Описание без контактов и точного адреса','description',1200,h.description),'Сохранить черновик',true)
}
const calendars=new Map();
function monthWidget(h,owner=false){
 calendars.set(+h.id,h.periods||[]);
 return '<div class="month" data-key="'+Number(h.id)+'" data-owner="'+Number(owner)+'"></div>'
}
function drawMonth(el,move=0){
 const month=Number(el.dataset.month||0)+move;
 el.dataset.month=month;
 const first=new Date(Stayra.TODAY+'T00:00:00Z');
 first.setUTCDate(1);first.setUTCMonth(first.getUTCMonth()+month);
 const title=first.toLocaleDateString('ru',{month:'long',year:'numeric',timeZone:'UTC'});
 const periods=calendars.get(+el.dataset.key)||[], owner=el.dataset.owner==='1';
 const form=el.parentElement.querySelector('[data-action=block]');
 const start=form?.elements.start.value,finish=form?.elements.finish.value;
 let html='<div class="month-head"><button type="button" aria-label="Предыдущий месяц" data-move="-1" '+(month<=0?'disabled':'')+'>‹</button><strong aria-live="polite">'+title+'</strong><button type="button" aria-label="Следующий месяц" data-move="1" '+(month>=36?'disabled':'')+'>›</button></div><div class="days">';
 for(const label of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'])html+='<small>'+label+'</small>';
 html+='<span></span>'.repeat((first.getUTCDay()+6)%7);
 const key=first.getUTCMonth();
 while(first.getUTCMonth()===key){
  const day=first.toISOString().slice(0,10),num=first.getUTCDate();
  const taken=periods.some(p=>p.start<=day&&p.finish>day);
  const picked=start&&day>=start&&(finish?day<finish:day===start);
  const cls=taken?'taken':picked?'picked':'';
  const label=day+(taken?' занято':picked?' выбрано':' свободно');
  const endOnly=start&&!finish&&day>start;
  html+=owner?'<button type="button" data-day="'+day+'" class="'+cls+'" aria-label="'+label+'" '+(day<Stayra.TODAY||taken&&!endOnly?'disabled':'')+'>'+num+'</button>':'<span class="'+cls+'" aria-label="'+label+'">'+num+'</span>';
  first.setUTCDate(num+1)
 }
 el.innerHTML=html+'</div><small>Зачёркнутые ночи заняты. '+(owner?(start&&!finish?'Укажите дату выезда.':'Выберите заезд и выезд.'):'Выезд возможен в первый занятый день.')+'</small>'
}
box.addEventListener('toggle',ev=>{
 const el=ev.target.querySelector(':scope > .month');
 if(el&&ev.target.open)drawMonth(el)
},true);
box.addEventListener('input',ev=>{
 const f=ev.target.closest('[data-action=block]');
 if(f)drawMonth(f.parentElement.querySelector('.month'))
});
function selectDay(el,b){
 const f=el.parentElement.querySelector('[data-action=block]');
 const a=f.elements.start,z=f.elements.finish,d=b.dataset.day;
 if(a.value&&!z.value&&d>a.value){
  if(calendars.get(+el.dataset.key).some(p=>a.value<p.finish&&d>p.start)){
   tell('В этом периоде уже есть занятые ночи. Выберите более ранний выезд.',true);return
  }
  z.value=d
 }else{a.value=d;z.value=''}
 tell();drawMonth(el);el.querySelector('[data-day="'+d+'"]')?.focus({preventScroll:true})
}
function calendar(h){
 const periods=h.periods||[];
 return `<details><summary>Календарь · ${periods.length}</summary>${monthWidget(h,true)}<p>Выезд не входит в занятые даты.</p>${periods.map(p=>`<div class="rule line">${e(p.start)} → ${e(p.finish)} ${p.source==='ics'?'iCal':form('unblock',h,`<input type="hidden" name="start" value="${e(p.start)}"><input type="hidden" name="finish" value="${e(p.finish)}">`,'Открыть')}</div>`).join('')}
 ${form('block',h,range(),'Закрыть даты')}
 <h3 class="rule">Синхронизация iCal</h3><p>Загрузите файл заново при изменениях. Только события на целые дни, без повторов. Ручные блокировки сохранятся.</p>
 ${form('import',h,'<input aria-label="Календарь ICS" type="file" name="file" accept=".ics" required>','Обновить из файла')}
 ${periods.some(p=>p.source==='ics')?form('clear',h,'','Очистить импорт'):''}
 <p>Для подписки во внешнем календаре создайте ссылку. Все, у кого она есть, видят занятые даты.</p>
 <div class="line">${form('feed',h,'','Создать ссылку')}${form('revoke',h,'','Отозвать')}</div><div class="secret"></div></details>`
}
function card(h,review){
 const pending=h.status==='pending',live=h.status==='live';
 return `<article class="panel" id="home-${+h.id}"><small class="tag ${live?'live':''}">${statuses[h.status]||statuses.draft}</small>${info(h)}
 ${review?(pending?form('approve',h,'','Опубликовать',true):'')+form('return',h,area('Что исправить','reason',300),'Вернуть на доработку'):
 `<p>${e(h.reason||'')}</p><div class="line">${h.version&&!live&&!pending?form('submit',h,'','На проверку',true):''}${h.version&&h.status!=='archived'?form('archive',h,'','В архив'):''}</div><details><summary>Редактировать</summary><p>Сохранение снимает объект с публикации или проверки.</p>${editor(h)}</details>${calendar(h)}`}</article>`
}
function manage(w){
 box.innerHTML=(w.mode==='host'?'<details class="panel" '+(!w.mine.length?'open':'')+'><summary>＋ Добавить жильё</summary>'+editor()+'</details>':'<section class="panel">Выберите роль хозяина и сохраните <a class="textlink" href="account.html">профиль →</a></section>')+'<div class="grid-hub">'+w.mine.map(h=>card(h,false)).join('')+'</div>'
}
function parseICS(raw){
 const s=raw.replace(/\r?\n[ \t]/g,'').trim().toUpperCase();
 const invalid=()=>{throw Error('Нужен корректный ICS с датами заезда и выезда, без времени и повторов')};
 if(!s.startsWith('BEGIN:VCALENDAR')||!s.endsWith('END:VCALENDAR'))invalid();
 const events=s.match(/^BEGIN:VEVENT\r?$[\s\S]*?^END:VEVENT\r?$/gm)||[];
 if(events.length!==(s.match(/BEGIN:VEVENT/g)||[]).length||events.length!==(s.match(/END:VEVENT/g)||[]).length)invalid();
 const slots=[];
 for(const event of events){
  if(/^(RRULE|RDATE|EXDATE|RECURRENCE-ID)[:;]/m.test(event))invalid();
  if(/^(STATUS:CANCELLED|TRANSP:TRANSPARENT)\r?$/m.test(event))continue;
  const day=k=>{
   const lines=event.split(/\r?\n/).filter(x=>x.startsWith(k));
   const m=lines[0]?.match(/^DT(?:START|END)(?:;VALUE=DATE)?:(\d{4})(\d{2})(\d{2})$/);
   if(!m||lines.length!==1)invalid();
   return m.slice(1).join('-')
  };
  slots.push({start:day('DTSTART'),finish:day('DTEND')})
 }
 if(!slots.length||slots.length>500)throw Error('В файле должно быть от 1 до 500 занятых периодов');
 return slots
}
function inbox(w){
 return w.threads.map(t=>`<a class="thread" href="#messages/${+t.id}" ${thread==t.id?'aria-current="page"':''}><small>${e(t.partner)} · №${+t.id} ${badge(t.unread)}</small>${e(t.title)}</a>`).join('')||'<p>Диалогов пока нет. <a class="textlink" href="#catalog">Найти жильё →</a></p>'
}
function notices(w){
 return (w.unread?form('ack',null,'<input type="hidden" name="upto" value="'+Number(w.alerts[0].id)+'">','Отметить все прочитанными'):'')+w.alerts.map(a=>`<article class="panel"><small>${date(a.created)} ${+a.seen?'':' · Новое'}</small><h3>${e(a.body)}</h3></article>`).join('')||'<p>Новых событий пока нет</p>'
}
function showChat(data,older=false){
 const el=$('#messages'), rows=data.messages;
 if(!el||data.thread!=thread)return;
 const html=rows.map(m=>`<article class="${+m.mine?'mine':''}">${e(m.body)}<small>${date(m.created)} ${+m.mine&&+m.seen?' · Прочитано':''}</small></article>`).join('');
 const before=el.scrollHeight,near=before-el.clientHeight-el.scrollTop<65;
 if(older){el.insertAdjacentHTML('afterbegin',html);el.scrollTop+=el.scrollHeight-before}
 else{el.innerHTML=html;last=Number(rows.at(-1)?.id||0);if(near)el.scrollTop=el.scrollHeight}
 $('#older').hidden=rows.length<80;$('#older').dataset.before=rows[0]?.id||''
}
async function render(message=''){
 const key=++epoch;
 [page,thread]=location.hash.slice(1).split('/');
 if(!Object.hasOwn(names,page))page='catalog';
 thread=page==='messages'&&/^\d+$/.test(thread)?thread:'';
 $('.intro h1').textContent=names[page];$('.intro .primary').hidden=page==='manage';tabs({});box.innerHTML='';tell('Загрузка…');
 try{
  const w=await call(page==='catalog'?'catalog':'workspace');
  if(key!==epoch)return;
  tabs(w);tell(message);
  if(page==='catalog'){
   homes=w.homes;catalog();
   const user=await call('me');
   if(key===epoch&&user.user){const state=await call('workspace');if(key===epoch)tabs(state)}
  }
  if(page==='manage')manage(w);
  if(page==='claim')box.innerHTML=w.moderator?'<a href="#review">Перейти к модерации</a>':'<section class="panel">'+form('claim',null,field('Одноразовый код владельца','code','','password','required autocomplete="off"'),'Активировать')+'</section>';
  if(page==='review')box.innerHTML=w.moderator?'<div class="grid-hub">'+(w.queue.map(h=>card(h,true)).join('')||'<p>Очередь пуста</p>')+'</div>':'Доступ только для модератора';
  if(page==='notices')box.innerHTML='<div class="stack">'+notices(w)+'</div>';
  if(page==='messages'){
   const t=w.threads.find(t=>t.id==thread);
   box.innerHTML='<div class="split"><aside class="panel inbox">'+inbox(w)+'</aside><section class="panel">'+(t?`<h2>${e(t.title)}</h2><small>${e(t.partner)} · №${+t.id}</small><button id="older" hidden>Ранее</button><div id="messages" role="log"></div>`+form('send',null,area('Ваш ответ','text',1000),'Отправить',true):'Выберите диалог')+'</section></div>';
   if(t){const data=await call('chat',{thread});if(key===epoch){showChat(data);$('#messages').scrollTop=$('#messages').scrollHeight;t.unread=0;tabs(w);$('.inbox').innerHTML=inbox(w)}}
  }
 }catch(err){if(key===epoch)failure(err)}
}
box.onclick=async ev=>{
 const b=ev.target,key=epoch;
 try{
  if(b.dataset.move){
   const el=b.closest('.month');drawMonth(el,+b.dataset.move);
   el.querySelector('[data-move="'+b.dataset.move+'"]').focus({preventScroll:true});return
  }
  if(b.dataset.day)return selectDay(b.closest('.month'),b);
  if(b.hasAttribute('data-retry'))return render();
  if(b.id==='older'){const data=await call('chat',{thread,before:b.dataset.before});if(key===epoch)showChat(data,true)}
  if(b.hasAttribute('data-copy')){const input=b.previousElementSibling;input.select();await navigator.clipboard.writeText(input.value);b.textContent='Скопировано'}
 }catch(err){if(key===epoch)failure(err)}
};
box.onsubmit=async ev=>{
 ev.preventDefault();if(busy)return;
 const f=ev.target,key=epoch,{action,home,version}=f.dataset;
 const data={home,version,...Object.fromEntries(new FormData(f))};
 busy=true;tell();const button=f.querySelector('button');button.disabled=true;
 try{
  if(action==='filter'){const fresh=await call('catalog');if(key===epoch){homes=fresh.homes;results(data)}return}
  let op=action;
  if(action==='send'&&thread)data.thread=thread;
  if(action==='approve'||action==='return'){op='review';data.decision=action}
  if(action==='import'||action==='clear'){
   op='import';
   if(data.file?.size>2000000)throw Error('Файл больше 2 МБ');
   data.slots=data.file?parseICS(await data.file.text()):[];delete data.file;
   if(!confirm('Заменить прошлый импорт? Новых периодов — '+data.slots.length))return
  }
  if(['revoke','feed'].includes(op)&&!confirm('Прежняя ссылка перестанет работать. Продолжить?'))return;
  if(op==='archive'&&!confirm('Убрать объект в архив?'))return;
  const res=await call(op,data);
  if(key!==epoch)return;
  if(op==='feed'){
   const out=f.closest('details').querySelector('.secret');
   out.innerHTML='<p>Скопируйте сейчас. Повторно ссылка не показывается.</p><input readonly aria-label="Адрес iCal"><button data-copy>Скопировать</button>';
   out.querySelector('input').value=api+'?calendar='+res.secret;return
  }
  if(op==='send'){
   if(!thread){location.hash='messages/'+res.thread;return}
   f.reset();showChat(res);$('#messages').scrollTop=$('#messages').scrollHeight;return
  }
  if(op==='claim'){location.hash='review';return}
  await render(({edit:'Черновик сохранён',submit:'Отправлено на проверку',review:'Решение сохранено',revoke:'Ссылка отозвана'})[op]||'Изменения сохранены');
  const card=$('#home-'+Number(home||res.home));
  if(card&&['block','unblock','import','revoke'].includes(op))card.querySelector('details:last-of-type').open=true;
  (card||note).scrollIntoView({block:'nearest'})
 }catch(err){if(key===epoch)failure(err)}
 finally{busy=false;button.disabled=false}
};
let polling=false;
setInterval(async()=>{
 if(document.hidden||busy||polling)return;
 if($('[data-retry]'))return render();
 if(page==='catalog'||!box.querySelector('form,.inbox,.stack,.grid-hub'))return;
 const key=epoch;polling=true;
 try{
  const w=await call('workspace');
  if(key!==epoch||busy)return;
  tabs(w);
  if(page==='notices'&&!box.contains(document.activeElement))box.innerHTML='<div class="stack">'+notices(w)+'</div>';
  if(page==='messages'&&$('.inbox')){
   $('.inbox').innerHTML=inbox(w);
   const t=w.threads.find(t=>t.id==thread);
   if(t&&+t.lastId!==last){const data=await call('chat',{thread});if(key===epoch&&!busy&&+data.messages.at(-1)?.id>last)showChat(data)}
  }
 }catch(err){if(key===epoch)failure(err)}finally{polling=false}
},15000);
addEventListener('hashchange',()=>render());
addEventListener('pageshow',ev=>{if(ev.persisted)render()});
render()
})();
