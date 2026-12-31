(()=>{
// Recover once when a cached document references a newer script.
if(!window.Prostoria||!window.renderProperty){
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

 if(typeof window.hubCore!=='function'){
  const root=document.querySelector('#space')||document.body;
  const link=document.createElement('a');
  link.href='/hub?refresh=104'+location.hash;
  link.textContent='Обновить кабинет';
  const notice=document.querySelector('#feedback');
  if(notice)notice.textContent='Не удалось загрузить обновление. Проверьте подключение.';
  root.append(link);return
 }
const $=s=>document.querySelector(s), e=Stayra.esc, box=$('#space'), note=$('#feedback'), api='https://api.stayra.ru/';
function routeQuery(){
 const q=Prostoria.read(),id=document.querySelector('meta[name="listing-id"]')?.content;
 if(id)q.set('home',id);
 return q
}
const duty='<p class="duty">Новые заявки приходят только в кабинет. Проверяйте входящие, пока принимаете гостей.</p>';
const names={catalog:'Жильё',today:'Сегодня',stays:'Мои поездки',incoming:'Заявки гостей',messages:'Сообщения',notices:'Уведомления',help:'Помощь',manage:'Моё жильё',review:'Модерация',finance:'Финансы',claim:'Доступ модератора'};
const statuses={resting:'Пауза хозяина',paused:'Заявки приостановлены',draft:'Черновик',pending:'На проверке',returned:'На доработке',live:'Опубликовано',archived:'В архиве'};
let page,thread,epoch=0,busy=false,homes=[],last=0;
function tell(msg='',error=false){note.className=error?'error':'';note.dataset.tone=error?'error':String(msg).endsWith('…')?'pending':/^(Сохранено|Готово|Ночи открыты|Сообщение отправлено|Объявление сохранено)/i.test(msg)?'success':'info';note.textContent=msg;if(error)note.scrollIntoView({block:'nearest'})}
let serverDelta=Date.now()-performance.now();
const clockNow=()=>performance.now()+serverDelta;
const {call,date,money,form,field,area,range,hidden,shortDate,nestedRoute,routeChange,operatorView}=hubCore({
 $,box,e,api,render,ledgerLines,exportLedger,movementTable,getOpening:()=>opening,setOpening:x=>opening=x,
 sync(action,result){if(action==='workspace'&&Number.isInteger(result.serverTime))serverDelta=result.serverTime*1000-performance.now()}
});
function updateTimers(){
 for(const el of box.querySelectorAll('[data-deadline]')){
  const left=Math.max(0,Math.ceil((+el.dataset.deadline*1000-clockNow())/1000));
  el.setAttribute('role','timer');
  el.setAttribute('aria-live','off');
  let alert=el.nextElementSibling;
  if(!alert?.hasAttribute('data-warning')){
   alert=document.createElement('span');alert.dataset.warning='';alert.setAttribute('role','status');el.after(alert)
  }
  const warning=!left?'Резерв истёк. Проверьте статус.':left<=60?'До окончания резерва не больше минуты.':'';
  if(alert.textContent!==warning)alert.textContent=warning;
  el.textContent=left?'До окончания резерва · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Срок резерва вышел. Проверьте статус оплаты.';
  if(!left)el.closest('.license').querySelector('[data-action=payOnline]')?.remove()
 }
}
setInterval(updateTimers,1000);
function composition(h,people){
 const q=routeQuery(),kids=h.details?.children==='yes',animal=h.details?.pets==='yes';
 const count=kids?Math.min(+people-1,Math.max(0,parseInt(q.get('kids'),10)||0)):0;
 return '<fieldset class="composition"><legend>Кто едет</legend><label>Детей из '+Number(people)+' гостей<select name="kids">'+
 Array.from({length:kids?+people:1},(_,n)=>'<option '+(n===count?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
 '<label>Питомцы<select name="animal"><option value="no">Без питомцев</option>'+(animal?'<option value="yes" '+(q.get('animal')==='yes'?'selected':'')+'>С питомцами</option>':'')+'</select></label>'+
 '<small>Хотя бы один взрослый. '+(!kids&&+people>1?'Проживание с детьми не подтверждено. ':'')+(!animal?'Проживание с питомцами не подтверждено. ':'')+'Доплат за выбранный состав на сайте нет.</small></fieldset>'
}
function partyLabel(s){
 const p=s?.party;
 return p?'<p>Взрослых · '+Number(p.adults)+' · детей · '+Number(p.kids)+(p.animal==='yes'?' · с питомцами':' · без питомцев')+'</p>':''
}
function groupTrips(stays){
 const grid=box.querySelector('.grid-hub');
 if(!grid||!stays.length)return;
 const cards=new Map([...grid.querySelectorAll('[data-trip]')].map(c=>[c.dataset.trip,c]));
 for(const [key,title] of Object.entries({pending:'Ожидают ответа',current:'Сейчас',upcoming:'Предстоящие',past:'Завершённые',closed:'Отменённые и отклонённые'})){
  const group=stays.filter(r=>(r.group||({approved:'upcoming',pending:'pending'}[r.state]||'closed'))===key);
  if(!group.length)continue;
  const heading=document.createElement('h2');heading.className='trip-heading';heading.textContent=title+' · '+group.length;heading.id='group-'+key;grid.append(heading);
  group.sort((a,b)=>(key==='past'||key==='closed'?-1:1)*String(a.start).localeCompare(String(b.start)));
  for(const r of group){const card=cards.get(String(r.id));if(card)grid.append(card)}
 }
}
function refundText(r){
 const x=r.license;
 if(!x||!r.snapshot?.settlement?.licenseLive)return 'Возврат через сайт — 0 ₽. Расчёты с хозяином обсудите отдельно.';
 if(x.phase==='due')return 'Подтверждённых списаний нет. Возврат сейчас — 0 ₽. Если деньги поступят позже, сервер проверит платёж.';
 const left=x.phase==='paid'?Math.max(0,r.snapshot.settlement.feeMinor-(+x.refundedMinor||0)):0;
 return 'К возврату через сайт — '+money(left/100)+'. Залог и прямые платежи хозяину в эту сумму не входят.'
}
function privateReset(){
 epoch++;clearArrival();box.replaceChildren();note.textContent='';
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 document.querySelectorAll('.offer-check,.ics-preview').forEach(d=>d.remove());
 $('#sections')?.replaceChildren()
}
addEventListener('pagehide',privateReset);
addEventListener('storage',ev=>{if(ev.key==='prostoria.sessionChange'){privateReset();location.reload()}});

function failure(err){
 if(err.status===403&&!box.childElementCount){box.innerHTML='<section class="panel"><h2>Нет доступа</h2><a href="/account">Проверить профиль</a></section>';tell();return}
 if(err.status===409&&page==='review'){box.innerHTML='<button data-retry>Обновить очередь</button>'}
 if(err.status===401&&page==='manage'){location.replace('/account?next=manage');return}
 if(err.status===401){box.innerHTML='<section class="panel"><h2>Войдите в профиль</h2><p>Здесь доступны личные диалоги, уведомления и управление жильём.</p><a class="primary" href="/account?next='+page+'">Войти или зарегистрироваться</a></section>';tabs({});tell();return}
 tell(err.status||/[а-я]/i.test(err.message)?err.message:'Нет связи с сервером. Повторите попытку.',true);
 if(!box.childElementCount)box.innerHTML='<section class="panel"><h2>Сервис временно недоступен</h2><p>Не удалось обновить данные. Попробуйте ещё раз.</p><div class="line"><button data-retry>Повторить</button></div></section>'
}
const badge=n=>+n?'<span class="counter">'+Number(n)+'</span>':'';
function tabs(w){
 const host=w.mode==='host'||w.mine?.length||w.stays?.some(r=>+r.owner);
 if(w.mode)journeyMode(!!host);
 $('.section-rail').hidden=page==='catalog';
 document.querySelector('.host-tabs')?.remove();
 if(host&&['today','incoming','manage'].includes(page)){
  const quick=document.createElement('nav');
  quick.className='host-tabs';quick.setAttribute('aria-label','Разделы хозяина');
  for(const [key,label] of [['today','Сегодня'],['incoming','Заявки'],['manage','Объекты']]){
   const link=document.createElement('a');link.href='#'+key;link.textContent=label;
   if(key===page)link.setAttribute('aria-current','page');
   quick.append(link)
  }
  $('.section-rail').before(quick)
 }
 if(page==='catalog'){$('#sections').innerHTML='';return}
 const counts={stays:w.stays?.filter(r=>+r.owner===0&&['pending','approved'].includes(r.state)&&(!r.today||r.finish>=r.today)).length,finance:w.finance?.filter(x=>['reported','return_due','check_cancel'].includes(x.phase)).length,incoming:w.stays?.filter(r=>+r.owner&&r.state==='pending'&&(!r.expires||+r.expires*1000>clockNow())).length,messages:w.threads?.reduce((s,t)=>s+Number(t.unread),0),notices:w.unread,review:(w.queue?.filter(h=>h.status==='pending').length||0)+(w.reviewTasks?.length||0)};
 const nav=$('#sections');
 nav.innerHTML=journeySections(!!host,!!w.moderator,Array.isArray(w.finance),page,counts);
 window.lucide?.createIcons();
}
const rail=$('.rail-toggle');
function expandRail(open){
 rail.setAttribute('aria-expanded',String(open));
 rail.parentElement.classList.toggle('expanded',open);
}
for(const type of ['pointerdown','focusin'])document.addEventListener(type,event=>{
 if(rail.getAttribute('aria-expanded')==='true'&&!rail.parentElement.contains(event.target))expandRail(false)
});
rail.onclick=()=>expandRail(rail.getAttribute('aria-expanded')!=='true');
rail.parentElement.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&rail.getAttribute('aria-expanded')==='true'){expandRail(false);rail.focus()}
});
$('#sections').addEventListener('click',event=>{
 if(!event.target.closest('a')||!rail.offsetWidth)return;
 expandRail(false);rail.focus({preventScroll:true})
});

const states={pending:'Заявка на рассмотрении',approved:'Бронь подтверждена',cancelled:'Отмена',declined:'Заявка отклонена',expired:'Срок заявки истёк',changed:'Объявление изменилось'};
function stayLabel(r){
 if(r.state!=='approved')return states[r.state]||'Уточняем статус';
 if(!r.license||r.license.phase==='paid')return states.approved;
 return licenseNames[r.license.phase]||'Уточняем статус оплаты'
}
function routeHeading(){
 const item=/^[1-9]\d*$/.test(location.hash.split('/')[1]||'');
 const detail={stays:'Моя поездка',incoming:'Заявка гостя',messages:'Переписка',help:'Обращение'};
 const title=page==='catalog'&&routeQuery().has('home')?'Карточка жилья':item&&detail[page]||names[page];
 document.title=title+' — Простория';
 $('.intro h1').textContent=title
}
const quotes=new Map();
function breakdown(q){
 return '<details class="bill"><summary>Стоимость по ночам</summary>'+Object.entries(q).map(([d,n])=>'<div class="rule line">'+shortDate(d)+'<strong>'+money(n)+'</strong></div>').join('')+'</details>'
}
function stayPercent(h,n){
 const plan=h.details?.longStay;
 return plan&&n>=plan.nights?plan.percent:0;
}
const stayPrice=(sum,pct)=>Math.max(100,sum*(100-pct))/100;
function savings(pct,original,total){
 return pct&&original>total?'<p class="stay-saving">Длительное проживание · −'+Number(pct)+'%<br><del>'+money(original)+'</del> · экономия '+money(original-total)+'</p>':''
}
function minFor(h,a,b){
 let n=h.minNights||h.details?.minNights||1;
 for(const rule of h.details?.specialNights||[])if(a<rule.end&&b>rule.start)n=Math.max(n,rule.min);
 return n
}
function extraFor(h,people){
 const d=h.details||{};
 return Math.max(0,+people-(d.included||+people))*(d.perExtra||0)
}
function specialEditor(d){
 return '<fieldset class="special-days"><legend>Доплата за гостей</legend><p>Все гости, включая детей, учитываются в общем числе мест. Доплата за ночь входит в сумму до скидки. Чтобы отключить её, оставьте оба поля пустыми.</p><div class="fields">'+
 field('Гостей в базовой цене','included',d.included,'number','min="1" max="49"')+
 field('За каждого сверх лимита, ₽','perExtra',d.perExtra,'number','min="1" max="100000"')+'</div></fieldset>'+
 '<fieldset class="special-days"><legend>Особые даты</legend><p>Если хотя бы одна ночь попадает в период, применяется самый большой минимум. Дата окончания в период не входит.</p>'+
 [1,2].map(i=>{const x=d.specialNights?.[i-1]||{};return '<h4>Период '+i+'</h4><div class="fields">'+field('С','specialStart'+i,x.start,'date','')+field('До','specialEnd'+i,x.end,'date','')+field('Минимум ночей','specialMin'+i,x.min,'number','min="1" max="90"')+'</div>'}).join('')+'</fieldset>'
}
function changeHistory(h){
 return (h.changes||[]).map(r=>{
  const before=JSON.parse(r.before_json),after=JSON.parse(r.after_json);
  const amount=x=>x==null?'Базовый тариф':money(x);
  return '<details><summary>'+date(r.at)+' · хозяин №'+Number(r.actor)+' · '+(r.undo?'откат №'+Number(r.undo):'изменение №'+Number(r.id))+'</summary>'+
   Object.keys(before).sort().map(day=>'<p>'+shortDate(day)+' · '+amount(before[day])+' → '+amount(after[day])+'</p>').join('')+
   (r.undo?'':+r.reverted?'<small>Отменено</small>':form('undoRate',h,hidden('change',r.id),'Вернуть прежние тарифы'))+'</details>'
 }).join('')
}
function conflictPairs(h){
 const rows=[];
 for(const a of h.periods||[]){
  if(!a.source.startsWith('conflict')&&!a.source.startsWith('ics'))continue;
  for(const b of h.periods){
   if(b===a||b.source===a.source||b.finish<=a.start||b.start>=a.finish)continue;
   if(/^(ics|conflict)/.test(b.source)&&a.source>b.source)continue;
   rows.push('<p>'+e(originLabel(a))+' · канал '+Number(a.source.split(':')[1]||1)+' · '+shortDate(a.start)+' — '+shortDate(a.finish)+'<br>'+e(originLabel(b))+' · '+shortDate(b.start)+' — '+shortDate(b.finish)+'</p>')
  }
 }
 return rows.length?'<details class="day-note" open><summary>Пересечения · '+rows.length+'</summary><p>Брони сохранены. Сверьте обе записи перед изменением календаря.</p>'+rows.join('')+'</details>':''
}
function movementTable(r,operator=false){
 if(!r.movements?.length)return '';
 return '<details class="money-events"><summary>Операции · '+money(r.movements.reduce((s,x)=>s+x.minor,0)/100)+'</summary>'+r.movements.map(x=>{
  const positive=x.minor>0;
  return '<div class="day-note"><strong>'+(positive?'Плата за модуль':'Возврат')+' · '+money(x.minor/100)+'</strong><p>'+date(x.at)+' · платёж '+e(x.payment)+(positive?'':' · возврат '+e(x.ref))+'</p>'+
   '<p>'+(x.receipt?(positive?'Выдача чека':'Корректировка')+' отмечена вручную · '+date(x.receipt.created):'Подтверждения '+(positive?'чека':'корректировки')+' пока нет')+'</p>'+
   (operator&&!x.receipt?'<p>'+ (positive?'Чек за модуль · '+money(x.minor/100):'Корректировка по исходному платежу '+e(x.payment)+' · возврат '+money(-x.minor/100))+'</p>'+form('noteReceipt',null,hidden('stay',r.stay)+hidden('ref',x.ref)+field('Номер документа в «Мой налог»','document','','text','required pattern="[a-zA-Z0-9\\-]{6,48}" maxlength="48"')+'<label><input type="checkbox" name="verified" value="yes" required> Я оформил документ и сверил сумму</label>','Записать подтверждение'):'')+'</div>'
 }).join('')+'</details>'
}
function ledgerLines(list){
 return list.flatMap(r=>(r.movements||[]).map(x=>[Number(r.stay||r.id),x.payment,x.ref,x.minor,new Date(x.at*1000).toISOString(),x.receipt?.kind||'pending']))
}
function exportLedger(list){
 const header='Бронь;Платёж;Операция;Сумма в копейках;Время UTC;Чек';
 downloadText('prostoria-operations.csv',[header,...ledgerLines(list).map(x=>x.join(';'))].join('\r\n'),'text/csv')
}


function offer(h,start,finish,people,n){
 if(!n)return '<p>Для заявки выберите даты и гостей в поиске.</p>';
 if(n>90)return '<p>Заявка доступна на срок до 90 ночей.</p>';
 const quote={},pct=stayPercent(h,n);let total=0,gross=0;
 for(let i=0;i<n;i++){
  const d=new Date(Date.parse(start)+86400000*i).toISOString().slice(0,10);
  gross+=Number(h.rates?.[d]??h.price)+extraFor(h,people);
  const next=stayPrice(gross,pct);
  quote[d]=Math.round((next-total)*100)/100;total=next
 }
 quotes.set(+h.id,{quote,total:String(total),start,finish,people:String(people)});
 return `<div class="offer"><strong>Итого за ${counted(n,"ночь","ночи","ночей")} — ${money(total)}</strong><small>${shortDate(start)} — ${shortDate(finish)} · ${counted(+people,"гость","гостя","гостей")}</small>
 ${extraFor(h,people)?'<p>Включена доплата за гостей · '+money(extraFor(h,people))+' за ночь до скидки</p>':''}${savings(pct,gross,total)}
 ${h.licenseBps?splitLicense(Math.round(total*100),h.licenseBps):guestBudget(total,h.details?.deposit)}
 <details class="night-lines"><summary>Цена по ночам</summary>${Object.entries(quote).map(([d,v])=>'<p>'+shortDate(d)+' · '+money(v)+'</p>').join('')}</details>
 ${h.details?.cancelPolicy==='free-v1'?'<p>Без штрафа до начала '+shortDate(start)+' по местному времени жилья.</p>':''}
 ${!h.instantReady||!Object.keys(quote).every(day=>h.instantDates?.includes(day))?'<p>Мгновенная бронь на весь срок пока недоступна. Хозяин проверит даты вручную после вашего сообщения.</p>':'<p>Мгновенная бронь · 15 минут на оплату после резерва</p>'+form('reserve',h,composition(h,people)+field('Ранний заезд · по желанию','early',routeQuery().get('early')||'','time','')+'<small>По местному времени. Дождитесь отдельного ответа хозяина.</small>','Забронировать и оплатить',true)}</div>`
}
const licenseNames={request:'Заявка на рассмотрении',due:'Резерв · ожидает оплаты',reported:'Проверяем перевод',paid:'Оплата подтверждена',check_cancel:'Отмена · проверяем перевод',return_due:'Ожидается возврат',returned:'Возврат выполнен',void:'Резерв закрыт'};
function splitLicense(total,bps,fee=Prostoria.fee(total,bps)){
 return '<div class="license"><small>Учебная оплата · деньги не переводите</small><div>Простории за лицензию · '+bps/100+'% <b>'+money(fee/100)+'</b></div><div>Хозяину при заселении <b>'+money((total-fee)/100)+'</b></div><small>Оба платежа входят в итоговую цену.</small></div>'
}
function licForm(stay,step,label,inputs=''){
 return form('licenseAction',null,hidden('stay',stay)+hidden('step',step)+inputs,label,step!=='missing')
}
const uncheckedPayments=new Set();
// A redirect only marks a visit to the payment form. Financial state comes from workspace.
const bankVisits=new Set();
function bankVisit(id,value){
 const key='prostoria.checkout.'+id;
 if(value===true)bankVisits.add(key);
 if(value===false)bankVisits.delete(key);
 try{
  if(value===true)sessionStorage.setItem(key,'1');
  if(value===false)sessionStorage.removeItem(key);
  return sessionStorage.getItem(key)==='1'||bankVisits.has(key)
 }catch{return bankVisits.has(key)}
}
function paymentDestination(raw){
 if(typeof raw!=='string'||!/^https:\/\/(?:yoomoney\.ru|yookassa\.ru)\/[^\s\\]+$/.test(raw))throw Error('Неверный адрес оплаты');
 return new URL(raw).href
}
function paymentUncertain(stay){
 const id=String(stay);
 if(!/^[1-9]\d*$/.test(id))return tell('Откройте поездки и проверьте статус оплаты.',true);
 uncheckedPayments.add(id);
 if(location.hash!=='#stays/'+id){location.hash='stays/'+id;return}
 const trip=box.querySelector('[data-trip="'+id+'"]');
 trip?.querySelector('[data-action=payOnline]')?.remove();
 const message='Не удалось получить статус операции. Не платите повторно. Нажмите «Проверить оплату или возврат».';
 const advice=trip?.querySelector('.payment-advice');
 if(advice){advice.textContent=message;advice.setAttribute('role','alert')}
 tell(message,true)
}
function paymentAdvice(r){
 const x=r.license;
 const unclear=uncheckedPayments.has(String(r.id));
 if(x.phase==='due'&&!+r.owner&&!unclear&&bankVisit(r.id))return 'Подтверждения от банка пока нет. Если деньги списаны, не платите повторно. Проверьте статус здесь.';
 if(x.phase==='return_due'){
  const left=r.snapshot.settlement.feeMinor-(x.refundedMinor||0);
  return (r.state==='cancelled'?'Бронь отменена. ':'')+'Возврат за модуль ещё не подтверждён.'+(left>0?' Осталось вернуть · '+money(left/100)+'.':'')+' Залог и расчёты с хозяином учитываются отдельно.'
 }
 if(x.phase==='returned')return 'Сервис получил подтверждение возврата за модуль. Зачисление проверьте в банке. Залог возвращает его получатель.';
 if(x.phase==='void')return 'Резерв закрыт. Если после этого произошло списание, проверьте статус платежа и обратитесь в поддержку по номеру поездки.';
 if(x.phase==='due')return +r.owner?'Дождитесь подтверждения оплаты сервисом.':unclear?'Статус не получен. Не платите повторно. Нажмите «Проверить оплату или возврат».':'Если деньги уже списаны, проверьте статус перед повторной оплатой. Возврат на сайт не подтверждает платёж.';
 if(x.phase==='paid'&&x.refundedMinor>0&&x.refundedMinor<r.snapshot.settlement.feeMinor)return 'Выполнен частичный возврат. Остаток платы за модуль · '+money((r.snapshot.settlement.feeMinor-x.refundedMinor)/100);
 return ''
}
function licTrip(r){
 const x=r.license;
 if(!x)return '';
 const fee=money(r.snapshot.settlement.feeMinor/100);
 if(r.snapshot.settlement.licenseLive){
  let controls='';
  const t=r.snapshot.settlement;
  const consistent=[t.baseMinor,t.feeMinor,t.arrivalMinor].every(n=>Number.isSafeInteger(n)&&n>0)&&t.baseMinor===r.totalMinor&&t.arrivalMinor+t.feeMinor===t.baseMinor&&t.feeMinor===Math.floor((t.baseMinor*9+50)/100);
  if(!consistent&&x.phase==='due')controls='<p role="alert">Суммы заказа расходятся. Обновите поездку или обратитесь в поддержку.</p>';
  if(x.phase!=='due'&&!+r.owner)bankVisit(r.id,false);
  if(consistent&&!uncheckedPayments.has(String(r.id))&&x.phase==='due'&&!+r.owner&&r.state==='approved'&&x.due*1000>clockNow()){
   const pay=form('payOnline',null,hidden('stay',r.id),'Оплатить '+fee+' через ЮKassa',true);
   controls+=bankVisit(r.id)?'<details class="resume-bank"><summary>Закрыли форму без оплаты?</summary><p>Продолжайте только если списания нет и вы не подтверждали платёж в банке.</p>'+pay+'</details>':pay
  }
  if(['due','check_cancel','return_due','void'].includes(x.phase))controls+=form('paymentStatus',null,hidden('stay',r.id),'Проверить оплату или возврат');
  if(controls&&consistent&&x.phase==='due'&&!+r.owner)controls='<p>В стоимость '+money(t.baseMinor/100)+' уже входят 9% Простории. При заселении хозяину · '+money(t.arrivalMinor/100)+'. Залог отдельно, если предусмотрен.</p><small>Способ оплаты выберите на странице ЮKassa. Здесь данные карты вводить не нужно.</small>'+controls;
  const advice=paymentAdvice(r);
  const note=licenseNames[x.phase]||'Уточняем статус оплаты';
  return '<section class="license">'+(note===stayLabel(r)?'':'<strong>'+e(note)+'</strong>')+(x.phase==='due'?'<strong class="hold-time" data-deadline="'+Number(x.due)+'"></strong>':'')+'<p>Плата за модуль · '+fee+'</p>'+(x.refundedMinor?'<p>Возвращено гостю · '+money(x.refundedMinor/100)+'</p>':'')+(advice?'<p class="payment-advice">'+e(advice)+'</p>':'')+controls+'</section>';
 }
 let msg=licenseNames[x.phase],buttons='';
 if(x.phase==='due'){
  msg+=' до '+date(x.due);
  if(!+r.owner)buttons=licForm(r.id,'report','Сообщить о тестовом переводе '+fee)
 }
 if(x.phase==='reported')msg+='. Не повторяйте перевод.';
 if(x.phase==='paid')msg+=+r.owner?'. Сумму хозяину гость платит отдельно.':'. Учебный чек на '+fee+' · TEST-L'+r.id;
 if(['returned','return_due'].includes(x.phase))msg+=' · '+fee;
 return '<section class="license"><small>Тест · без списания</small><strong>'+e(msg)+'</strong>'+buttons+'<small>Условия приняты '+date(x.accepted)+' · '+e(r.snapshot.settlement.version)+'</small><button data-retry>Обновить статус</button></section>'
}
function finances(w){
 if(!Array.isArray(w.finance)){box.textContent='Раздел доступен только финансовому оператору.';return}
 if(w.productionFinance||w.finance.some(o=>o.production))return operatorView(w.finance);
 const list=w.finance, sum=fn=>list.reduce((s,o)=>s+(fn(o)?Number(o.fee):0),0);
 const income=sum(o=>o.received),refunds=sum(o=>o.returned),base=income-refunds;
 const rows=list.map(o=>{
  const id=+o.stay,review=['reported','check_cancel'].includes(o.phase);
  return '<article class="panel"><small>№'+id+' · '+e(o.version)+' · '+date(o.accepted)+'</small><h2>'+e(o.title)+'</h2><strong>'+e(licenseNames[o.phase])+'</strong>'+
  splitLicense(o.fee+o.arrival,Number(o.version.split('-').pop()),o.fee)+
  (review?licForm(id,'verify','Сверить перевод',field('Номер из учебной выписки','entry','','text','placeholder="TEST-1234" required maxlength="21"')+field('Фактически поступило, ₽','amount','','text','required inputmode="decimal"'))+licForm(id,'missing','Перевод не найден'):'')+
  (o.received?'<p>'+e(o.entry)+' · '+date(o.received)+'<br>Учебный чек TEST-L'+id+' · '+money(o.fee/100)+'</p>':'')+
  (o.phase==='return_due'?licForm(id,'refund','Подтвердить учебный возврат'):'')+
  (o.returned?'<p>Чек аннулирован · '+date(o.returned)+'</p>':'')+
  '<details><summary>История операции</summary>'+(o.history||[]).map(x=>'<p>'+date(x.created)+' · '+e(licenseNames[x.phase])+'</p>').join('')+'</details></article>'
 }).join('');
 box.innerHTML='<p class="duty">Учебный режим. Банк и ФНС не подключены. Используйте только вымышленные номера операций.</p><div class="license sums">'+
 [['Поступления',income],['Возвраты',refunds],['База НПД',base],['Оценка 4% до вычета',Math.round(base*4/100)]].map(([name,value])=>'<div>'+name+'<b>'+money(value/100)+'</b></div>').join('')+
 '</div><div class="line"><h2>Операции за всё время</h2><button data-retry>Обновить</button><button id="finance-export">Скачать CSV</button></div><div class="grid-hub">'+(rows||'<p>Лицензионных платежей пока нет.</p>')+'</div>'
 $('#finance-export').onclick=()=>{
  const header='Бронь;Тариф;Операция;Сумма в копейках;Время UTC;Тестовый чек';
  const lines=list.flatMap(o=>[['Поступление',o.received,o.fee],['Возврат',o.returned,-o.fee]].filter(x=>x[1]).map(([kind,t,amount])=>[o.stay,o.version,kind,amount,new Date(t*1000).toISOString(),'TEST-L'+o.stay].join(';')));
  downloadText('prostoria-demo.csv',[header,...lines].join('\r\n'),'text/csv')
 }
}
function paymentTerms(s,owner=false){
 const t=s?.settlement;
 if(t?.licenseLive)return '<div class="license"><div>Простории через ЮKassa · 9% <b>'+money(t.feeMinor/100)+'</b></div><div>Хозяину при заселении <b>'+money(t.arrivalMinor/100)+'</b></div><small>Обе суммы входят в итоговую стоимость.</small><details><summary>Условия лицензии</summary><p>'+e(t.body)+'</p></details></div>';
 if(t?.licenseDemo)return splitLicense(t.baseMinor,t.feeBps,t.feeMinor)+'<details><summary>Условия лицензии · '+e(t.version)+'</summary><p>'+e(t.body)+'</p></details>';
 if(!t)return '<p>Расчёт напрямую с хозяином. Онлайн-оплата недоступна.</p>';
 return '<p>Предоплата на сайте — '+money(t.advanceMinor/100)+'<br>Хозяину при заселении — '+money(t.arrivalMinor/100)+'</p>'+
 (owner?'<small>Комиссия сервиса — '+money(t.feeMinor/100)+' · '+Number(t.feeBps)/100+'% от '+money(t.baseMinor/100)+' · '+e(t.version)+'</small>':'')
}
function moveCompare(before,next){
 const delta=(next.totalMinor-before.totalMinor)/100;
 const period=s=>shortDate(s.start)+' — '+shortDate(s.finish);
 return '<small>Сейчас</small><p>'+period(before)+' · '+money(before.totalMinor/100)+'</p>'+
 '<small>После переноса</small><p><strong>'+period(next)+' · '+money(next.totalMinor/100)+'</strong></p>'+
 '<b>'+(delta===0?'Цена не меняется':(delta>0?'Дороже на ':'Дешевле на ')+money(Math.abs(delta)))+'</b>'+
 paymentTerms(next)+'<p>До согласования действуют прежние даты. Ранний заезд на новые даты согласуйте отдельно.</p>'
}
function confirmMove(q){
 const dialog=document.createElement('dialog');
 dialog.className='ics-preview offer-check';
 dialog.setAttribute('aria-labelledby','move-title');
 dialog.innerHTML='<form method="dialog"><h2 id="move-title" tabindex="-1" autofocus>Перенести поездку?</h2>'+
 moveCompare(q.before,q.snapshot)+publicDetails(q.snapshot.rules,q.snapshot.policyVersion)+
 '<footer><button value="cancel">Назад</button><button value="send">Запросить перенос</button></footer></form>';
 document.body.append(dialog);
 return new Promise(resolve=>{
  dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==='send')};
  dialog.showModal();
 });
}
function movePanel(r){
 if(r.state!=='approved')return '';
 const m=r.move,owner=+r.owner,h={id:r.home},key=hidden('stay',r.id);
 const history=m?'<p class="move-note">'+({accepted:'Даты изменены',rejected:'Хозяин отклонил перенос',withdrawn:'Запрос отозван',pending:'Запрос на перенос'}[m.status]||'Перенос')+' · '+shortDate(m.next.start)+' — '+shortDate(m.next.finish)+'</p>':'';
 if(r.group!=='upcoming')return m?.status==='pending'?'<p>Срок переноса истёк. Даты сохранены.</p>':history;
 if(m?.status==='pending'){
  const decide=(choice,title)=>form('moveDecision',h,key+hidden('move',m.id)+hidden('choice',choice)+
   (choice==='accepted'?'<label><input type="checkbox" name="checkedCalendar" value="yes" required> Я проверил новые даты во всех календарях</label>':''),title,choice==='accepted');
  return '<section class="move-box"><h3>'+(owner?'Гость просит перенести поездку':'Ждём ответа хозяина')+'</h3>'+
   moveCompare(m.before,m.next)+'<details><summary>Новые условия</summary>'+publicDetails(m.next.rules)+'</details>'+
   (owner?decide('accepted','Согласовать перенос')+decide('rejected','Отклонить перенос'):decide('withdrawn','Отозвать запрос'))+'</section>'
 }
 if(owner)return history;
 const opts='required min="'+e(r.today)+'"';
 return history+'<details class="move-box"><summary>Изменить даты</summary><p>Сначала сравните цены. Бронь изменится только после согласия хозяина. Для оплаченной брони сумма должна остаться прежней.</p>'+
 form('moveQuote',h,key+field('Новый заезд','start',r.start,'date',opts)+field('Новый выезд','finish',r.finish,'date',opts),'Сравнить стоимость')+'</details>'
}
function earlyRequest(r){
 const s=r.snapshot;
 if(!s?.early||!['pending','approved'].includes(r.state))return '';
 const time=e(s.early),regular=e(s.rules.arrival||'14:00');
 if(r.earlyAnswer==='yes')return '<p><b>Согласован ранний заезд в '+time+'</b> · местное время</p>';
 if(r.earlyAnswer==='no')return '<p>Ранний заезд отклонён. Заезд с '+regular+'.</p>';
 const reply=(answer,label)=>form('earlyAnswer',{id:r.home},hidden('stay',r.id)+hidden('answer',answer),label);
 return '<p>Запрос на заезд в '+time+' · без согласования заезд с '+regular+'</p>'+
 (+r.owner&&r.state==='approved'&&r.group==='upcoming'?'<div class="line">'+reply('yes','Разрешить в '+time)+reply('no','Оставить '+regular)+'</div>':'')
}
function checkQuote(s,terms,home){
 const nights=Object.keys(terms.quote),daily=s?.dailyMinor,t=s?.settlement;
 if(!daily||s.currency!=='RUB'||+s.home!==+home||s.start!==terms.start||s.finish!==terms.finish||+s.people!==+terms.people||
   !Number.isSafeInteger(s.totalMinor)||s.totalMinor<=0||Object.keys(daily).length!==nights.length||
   nights.some(d=>!Number.isSafeInteger(daily[d])||daily[d]<0)||
   nights.reduce((sum,d)=>sum+daily[d],0)!==s.totalMinor||
   !t||t.baseMinor!==s.totalMinor||![t.feeMinor,t.arrivalMinor].every(v=>Number.isSafeInteger(v)&&v>=0)||t.feeMinor+t.arrivalMinor!==s.totalMinor)
   throw Error('Расчёт не совпал с условиями поездки. Заявка не отправлена. Проверьте даты ещё раз.')
}
function ruleChanges(old={},rules={}){
 const changes=[];
 for(const [key,label] of Object.entries({arrival:'Заезд',departure:'Выезд',quiet:'Тишина',deposit:'Залог, ₽',minNights:'Минимум ночей',age:'Возраст',pets:'Питомцы',children:'Дети',smoking:'Курение',refundHours:'Возврат залога, ч'})){
  const show=x=>x==null?'не указано':({yes:'можно',no:'нельзя',unknown:'уточнить',outside:'на улице'})[x]||String(x);
  if(show(old[key])!==show(rules[key]))changes.push(label+' · '+show(old[key])+' → '+show(rules[key]))
 }
 return changes
}
function confirmOffer(terms,fresh,guest){
 const s=fresh.snapshot;
 const diff=Object.entries(s.dailyMinor).filter(([day,n])=>n!==Math.round(terms.quote[day]*100));
 const prior=routeQuery().get('prior');
 const changed=diff.length>0||(/^[1-9]\d{0,10}(?:\.\d{1,2})?$/.test(prior)&&Number(prior)!==s.totalMinor/100);
 const dialog=document.createElement('dialog');
 dialog.className='ics-preview offer-check';
 dialog.setAttribute('aria-labelledby','offer-title');
 dialog.innerHTML='<form method="dialog"><h2 id="offer-title" tabindex="-1" autofocus>'+(changed?'Стоимость изменилась':'Проверьте заявку')+'</h2>'+
 partyLabel(s)+'<p>Заявка от '+e(guest.nickname||'гостя')+' · '+e(guest.login||'')+'</p>'+
 '<p>'+shortDate(s.start)+' — '+shortDate(s.finish)+' · '+counted(Object.keys(s.dailyMinor).length,'ночь','ночи','ночей')+' · гостей — '+Number(s.people)+'</p>'+
 (changed?'<p>Было '+money(diff.length?terms.total:prior)+'</p>'+diff.map(([day,n])=>'<p>'+shortDate(day)+' · '+money(terms.quote[day])+' → '+money(n/100)+'</p>').join(''):'')+
 (s.extraNightMinor?'<p>Включена доплата за гостей · '+money(s.extraNightMinor/100)+' за ночь до скидки</p>':'')+savings(s.discountPercent,s.originalMinor/100,s.totalMinor/100)+
 '<details class="night-lines"><summary>Стоимость по ночам</summary>'+Object.entries(s.dailyMinor).map(([d,n])=>'<p>'+shortDate(d)+' · '+money(n/100)+'</p>').join('')+'</details>'+
 '<strong>Итого за весь срок · '+money(s.totalMinor/100)+'</strong>'+
 (s.rules?.deposit!=null?'<p class="offer-deposit">'+(+s.rules.deposit?'Залог отдельно · '+money(+s.rules.deposit)+' при заезде. '+(s.rules.receiver==='agent'?'Получает представитель. ':'Получает хозяин. ')+(s.rules.refundHours==null?'Уточните срок возврата.':+s.rules.refundHours?'Возврат в течение '+Number(s.rules.refundHours)+' ч после выезда.':'Возврат при выезде.'):'Без залога')+'</p>':'')+
 paymentTerms(s)+'<p><a href="/terms#rates" target="_blank" rel="noopener">Условия бронирования и возврата ↗</a></p>'+(s.early?'<p>Запрос на заезд в '+e(s.early)+'. Требуется отдельное согласие хозяина.</p>':'')+
 (s.settlement?.licenseLive?'<label class="lic-agree"><input type="checkbox" required name="acceptLicense"> Принимаю условия использования модуля и расчёт двух платежей.</label>':s.settlement?.licenseDemo?'<label class="lic-agree"><input type="checkbox" required name="acceptLicense"> Принимаю условия лицензии и обе суммы. Тестовый перевод в течение 15 минут после согласия хозяина.</label>':'<p>Отправляя заявку, вы соглашаетесь с расчётом напрямую при заселении. Даты закрепит хозяин при подтверждении.</p>')+
 '<label class="offer-note">Сообщение хозяину · по желанию<textarea rows="2" maxlength="1000" name="hostNote" placeholder="Например, приедем около 17:00"></textarea><small>После создания резерва текст отправится в чат до оплаты. Без контактов и платёжных данных.</small></label>'+
 '<small class=quote-clock role=timer></small>'+publicDetails(s.rules,s.policyVersion)+
 '<footer><button autofocus formnovalidate value="cancel">Назад</button><button value="send">'+(changed?'Принять цену и перейти к оплате':'Резерв на 15 минут и оплата')+'</button></footer></form>';
 document.body.append(dialog);
 return new Promise(resolve=>{
   const expires=fresh.expires*1000;
   const send=dialog.querySelector('[value=send]'),clock=dialog.querySelector('.quote-clock');
   let checking=false;
   function tick(){
    const left=Math.max(0,Math.floor((expires-clockNow())/1000));
    send.disabled=checking||!left;
    clock.textContent=checking?'Сверяем время…':left?'Расчёт действует ещё '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+'. Даты пока не закреплены.':'Расчёт истёк. Вернитесь назад и проверьте цену ещё раз.'
   }
   async function syncTime(){
    checking=true;tick();if(document.hidden)return;
    try{await call('workspace');checking=document.hidden;tick()}
    catch{clearInterval(timer);clock.textContent='Не удалось сверить время. Вернитесь и повторите расчёт.'}
   }
   const timer=setInterval(tick,1000);tick();
   document.addEventListener('visibilitychange',syncTime,{signal:modalSignal(dialog)});
   dialog.onclose=()=>{
    clearInterval(timer);
    const approved=dialog.returnValue==='send'&&!checking&&clockNow()<expires;
    if(approved)fresh.hostNote=dialog.querySelector('[name=hostNote]').value.trim();
    dialog.remove();resolve(approved)
   };
   dialog.showModal();
   dialog.scrollTop=0;
 });
}
function oldDemo(){
 const data={};
 for(const k of ['bookings','reviews','host']){
  const value=Stayra.store.get('stayra.'+k,null);
  if(value&&typeof value==='object'&&Object.keys(value).length)data[k]=value
 }
 return data
}
function demoArchive(){
 const source=oldDemo();
 return '<details class="panel"><summary>Личный архив демо-версии</summary><p>Данные этого браузера могли оставить другие люди. Загружайте только свои записи. Архив не создаёт броней и не меняет рейтинг. Исходные данные останутся в браузере.</p>'+
 (Object.keys(source).length?'<details><summary>Посмотреть перед загрузкой</summary><pre class="archive-text">'+e(JSON.stringify(source,null,2))+'</pre></details>'+form('archiveDemo',null,'','Сохранить копию в профиле'):'<p>На устройстве нет записей.</p>')+
 form('archiveList',null,'','Показать мои архивы')+'<section class="archives"></section></details>'
}
const criteria={clean:'Чистота',accuracy:'Соответствие описанию',comfort:'Комфорт'};
const flagReasons={abuse:'Оскорбление',contacts:'Личные данные',false:'Недостоверная информация'};
const score=n=>Number(n).toFixed(1).replace('.',',');
function mutualRating(r){
 if(r.group!=='past'||r.state!=='approved')return '';
 if(!+r.owner)return r.receivedScore?'<p>Оценка от хозяина · '+Number(r.receivedScore)+' из 5</p>':'';
 if(r.givenScore)return '<p>Вы оценили гостя · '+Number(r.givenScore)+' из 5</p>';
 if(!r.rateUntil)return '';
 return '<details><summary>Оценить гостя</summary><p>До '+date(r.rateUntil)+'. Оценку увидит только гость после встречного отзыва или через 14 дней после выезда.</p>'+
 form('rateGuest',null,hidden('stay',r.id)+'<label>Как прошло проживание?<select name="score" required><option value="">Выберите оценку</option>'+[5,4,3,2,1].map(n=>'<option value="'+n+'">'+n+' из 5</option>').join('')+'</select></label>','Сохранить оценку')+'</details>'
}
function guestFeedback(r){
 if(r.group!=='past'||r.state!=='approved')return '';
 if(r.stayCheck==='disputed')return '<p>Оценки доступны после разбора обращения по поездке.</p>';
 if(r.stayCheck==='invalid')return '<p>Проживание не подтверждено. Оценки недоступны.</p>';
 if(r.stayCheck==='confirm')return +r.owner?'<p>Ждём подтверждения выезда от гостя.</p>':
  form('confirmCheckout',null,hidden('stay',r.id)+'<p>Если вы жили здесь и уже выехали, подтвердите поездку, чтобы оставить отзыв.</p>','Подтвердить выезд');
 if(+r.owner){
  if(!r.review)return '';
  const history=r.review.history||[],pending=history[0]?.state==='pending';
  return '<details><summary>Отзыв гостя</summary><p class="copy">'+e(r.review.body)+'</p>'+
   (pending?'<p>Ответ на проверке</p>':form('replyReview',null,hidden('review',r.review.id)+area('Ответ без контактов и цифр','text',800),history.length?'Отправить новую версию':'Ответить гостю'))+
   (history.length?'<details><summary>История ответов</summary>'+history.map(x=>'<p>'+date(x.created)+' · '+({pending:'На проверке',published:'Опубликован',replaced:'Заменён',hidden:'Скрыт'})[x.state]+'</p><p class="copy">'+e(x.body)+'</p>').join('')+'</details>':'')+'</details>'
 }
 if(r.reviewed===undefined)return '';
 if(r.reviewed)return '<p>'+({waiting:'Проверено. Отзыв откроется после встречной оценки или через 14 дней после выезда.',pending:'Отзыв на проверке',published:'Отзыв опубликован',hidden:'Отзыв скрыт модератором'})[r.reviewed]+'</p>';
 const fields=Object.entries(criteria).map(([key,title])=>'<label>'+title+'<select name="'+key+'" required><option value="">Оцените от 1 до 5</option>'+[5,4,3,2,1].map(n=>'<option value="'+n+'">'+n+' из 5</option>').join('')+'</select></label>').join('');
 return '<details><summary>Оставить отзыв</summary><p>Один отзыв за поездку. После проверки опубликуем отзыв без имени, когда хозяин оценит вас или пройдут 14 дней после выезда.</p>'+
 form('feedback',null,hidden('stay',r.id)+fields+area('Ваши впечатления без контактов, ссылок и цифр','text',800),'Отправить на проверку',true)+'</details>'
}
function comments(h){
 if(!h.rating||!h.reviews?.length)return '<p>Отзывов после подтверждённых поездок пока нет.</p>';
 const avg=h.rating;
 return '<details class="reviews"><summary>★ '+score(avg.stars)+' из 5 · отзывов '+Number(avg.n)+'</summary><p>Оценки оставили гости после подтверждённого проживания. Общая оценка учитывает чистоту, соответствие описанию и комфорт.</p>'+
 Object.entries(criteria).map(([key,title])=>'<p>'+title+' · '+score(avg[key])+'</p>').join('')+
 h.reviews.map(r=>'<div class="rule"><strong>'+score((+r.clean + +r.accuracy + +r.comfort)/3)+' из 5</strong><p class="copy">'+e(r.body)+'</p>'+
 (r.response?'<b>Ответ хозяина</b><p class="copy">'+e(r.response)+'</p>':'')+
 '<details><summary>Пожаловаться</summary>'+form('flagReview',null,hidden('review',r.id)+'<label>Причина<select required name="reason"><option value="">Выберите</option>'+optionsFor(flagReasons)+'</select></label>','Отправить жалобу')+'</details></div>').join('')+'</details>'
}
function ratingQueue(items=[]){
 if(!items.length)return '';
 return '<h2>Проверка отзывов · '+items.length+'</h2><p>Проверьте текст на личные данные и оскорбления.</p><div class="grid-hub">'+items.map(g=>{
  const judge=(verdict,title,response)=>form('judgeReview',null,hidden('review',g.id)+hidden('verdict',verdict)+hidden('expected',g.state)+hidden('target',response?'reply':'review')+(response?hidden('response',response):''),title,verdict==='published');
  return '<article class="panel"><small>Отзыв №'+Number(g.id)+'</small><h3>'+e(g.title)+'</h3><p class="copy">'+e(g.body)+'</p>'+
   (g.response?'<b>Ответ хозяина</b><p class="copy">'+e(g.response.body)+'</p>'+judge('hidden','Скрыть ответ',g.response.id):'')+
   g.flags.map(f=>'<p>Жалоба · '+e(flagReasons[f.reason])+'</p>').join('')+
   (g.state==='pending'||g.flags.length?judge('published',g.state==='pending'?'Опубликовать отзыв':'Оставить отзыв')+judge('hidden','Скрыть отзыв'):'')+
   (g.draft?'<h3>Новая версия ответа</h3><p class="copy">'+e(g.draft.body)+'</p>'+judge('published','Опубликовать ответ',g.draft.id)+judge('hidden','Отклонить ответ',g.draft.id):'')+'</article>'
 }).join('')+'</div>'
}
const tripGroups={pending:'На рассмотрении',upcoming:'Предстоит',current:'Идёт сейчас',past:'Завершена',closed:'Закрыта'};
const sending=new WeakMap();
function clearArrival(){
 document.querySelectorAll('.arrival-info').forEach(el=>{el.textContent='';el.hidden=true});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearArrival()});
addEventListener('pagehide',clearArrival);
function housingReport(h,appeal=false){
 return '<details class="help-form"><summary>'+(appeal?'Обжаловать решение':'Пожаловаться на объявление')+'</summary><p>'+(appeal?'Укажите, с чем не согласны. Обращение увидит другой модератор.':'Обращение доступно после входа и не публикуется.')+' Не указывайте контакты, номера карт и документы.</p>'+form('report',h,hidden('topic',appeal?'appeal':'listing')+area(appeal?'Дополнительные сведения':'Что не соответствует описанию?','text',800),'Отправить в поддержку')+'</details>'
}
const topics={listing:'Жалоба на объявление',appeal:'Обжалование решения',keys:'Нет ключей',noShow:'Незаезд',issue:'Проблема на месте',transfer:'Просьба о переводе'};
const outcomes={fixed:'Проблема решена',unavailable:'Замены нет',unconfirmed:'Не удалось подтвердить'};
const optionsFor=items=>Object.entries(items).map(([v,title])=>'<option value="'+v+'">'+title+'</option>').join('');
const tripIssues={
 keys:['Нет ключей','keys','Напишите хозяину в переписке поездки. Укажите время приезда и что мешает попасть внутрь. Код от двери не присылайте.'],
 contact:['Хозяин не отвечает','keys','Укажите время заезда, когда вы написали или позвонили и удалось ли попасть в квартиру. Сообщения в поездке сохранятся.'],
 photos:['Не как на фото','issue','Перечислите отличия от фотографий в объявлении и когда вы их заметили. Сохраните фотографии без людей и документов у себя.'],
 refusal:['Отказ от заселения','issue','Уточните, кто отказался, по какой причине и переданы ли ключи. Обращение не отменяет бронь и не оформляет возврат.'],
 noShow:['Гость не приехал','noShow','Проверьте время заезда, договорённости в переписке и статус брони. Если гость отменил поездку заранее, выберите «Другая проблема» и укажите дату отмены.'],
 issue:['Другая проблема','issue','Опишите проблему и желаемое решение. Для спора о залоге укажите сумму.']
};
box.addEventListener('change',event=>{
 const pick=event.target;
 if(!pick.matches('[data-trip-issue]'))return;
 const hint=pick.form.querySelector('[data-trip-hint]');
 hint.textContent=tripIssues[pick.value]?.[2]||'';
 hint.hidden=!hint.textContent;
});
function helpForm(stay,tid){
 const topic=stay?hidden('stay',stay)+'<label>Что случилось<select name="topic" data-trip-issue required><option value="">Выберите тему</option>'+optionsFor(Object.fromEntries(Object.entries(tripIssues).map(([k,v])=>[k,v[0]])))+'</select></label><p data-trip-hint role="status" hidden></p>':hidden('thread',tid)+hidden('topic','transfer');
 return '<details class="help-form"><summary>'+(stay?'Помощь с поездкой №'+Number(stay):'Сообщить о просьбе перевести деньги')+'</summary>'+
 (stay?'<p>Ответ появится в разделе «Помощь». Обращение не меняет статус брони.</p>':'')+'<p>Обращение увидит поддержка. Не указывайте данные карт, пароли и коды доступа.</p>'+
 form('report',null,topic+area('Опишите ситуацию','text',stay?750:800),'Отправить обращение',true)+'</details>';
}
function tripLinks(r){
 const event=!+r.owner&&r.state==='approved'&&r.group!=='past'&&(!r.license||r.license.phase==='paid')&&+r.accessUntil>+r.arriveAt?
 '<button data-event="'+Number(r.id)+'" data-begin="'+Number(r.arriveAt)+'" data-end="'+Number(r.accessUntil)+'">В календарь · ICS</button>':'';
 const repeat=!+r.owner&&r.state==='approved'&&r.group==='past'?
  '<a class="primary repeat-trip" href="/hub?home='+Number(r.home)+'#catalog/repeat">Выбрать новые даты</a>':'';
 const cases=(r.myCases||[]).map(c=>'<a class="textlink" href="#help/'+Number(c.id)+'">'+
  e(topics[c.topic])+' · №'+Number(c.id)+' · '+({closed:'закрыто',active:'в работе',new:'зарегистрировано'})[c.status]+' →</a>').join('');
 return event||cases||repeat?'<div class="trip-links">'+event+repeat+cases+'</div>':''
}
function filters(items,labels,placeholder){
 if(!items.length)return;
 const bar=document.createElement('section');
 bar.className='panel hub-filter';
 bar.innerHTML='<input type="search" aria-label="'+placeholder+'" placeholder="'+placeholder+'"><select aria-label="Статус"><option value="">Все статусы</option>'+optionsFor(labels)+'</select><small role="status"></small>';
 const [q,status,out]=bar.children;
 const pick=document.createElement('select');
 if(page==='manage'&&items.length>1){
  pick.setAttribute('aria-label','Выберите жильё');pick.add(new Option('Все объекты',''));
  for(const [card] of items)pick.add(new Option(card.querySelector('h2,h3')?.textContent+' · №'+card.id.slice(5),card.id));
  bar.prepend(pick);pick.onchange=()=>{q.value=status.value='';update()}
 }
 function update(){
  const term=q.value.trim().toLowerCase().replace(/^№\s*/,'');
  let n=0;
  for(const [card,title,state] of items){
   card.hidden=!!(pick.value&&pick.value!==card.id)||!!(status.value&&state!==status.value)||!title.toLowerCase().includes(term);
   if(!card.hidden)n++
  }
  out.textContent=n?'Найдено · '+n:'Совпадений нет. Измените поиск или статус.'
 }
 q.oninput=status.onchange=update;box.prepend(bar);update()
}
function helpDesk(cases){
 box.innerHTML='<section class="stack"><div class="line"><a class="textlink" href="#stays">К поездкам</a><button data-refresh-help>Обновить</button></div>'+
 incidentGuide()+'<p>Для обращения откройте подтверждённую поездку или переписку. Ответ появится здесь и в уведомлениях.</p>'+
 (cases.map(c=>{
  const own=+c.own,fields=hidden('ticket',c.id);
  const state=c.closed?'Закрыто':c.taken?'В работе':'Зарегистрировано';
  const actions=own&&c.closed?'<details><summary>Открыть повторно</summary>'+form('reopenCase',null,fields+area('Что осталось решить?','text',800),'Отправить дополнение')+'</details>':own||c.closed?'':!c.taken?form('takeCase',null,fields,'Взять в работу',true):+c.assigned?
   form('closeCase',null,fields+'<label>Итог<select name="outcome" required><option value="">Выберите итог</option>'+optionsFor(outcomes)+'</select></label>'+area('Ответ автору','answer',800),'Ответить и закрыть',true):'<p>У другого оператора</p>';
  return `<article class="panel support-card" data-ticket="${+c.id}">
  <small class="tag">${state}</small> <small>${own?'Моё обращение':'Входящее'} №${+c.id}</small>
  <h2>${!c.closed&&['keys','noShow'].includes(c.topic)?'Срочно · ':''}${topics[c.topic]}</h2>
  ${c.history?.length?'<details><summary>История решений · '+c.history.length+'</summary>'+c.history.map(x=>'<p>'+date(x.created)+' · '+e(x.body)+'</p><p>'+date(x.closed)+' · '+e(outcomes[x.outcome])+' · '+e(x.answer)+'</p>').join('')+'</details>':''}<p>${e(c.title)} · объект №${+c.home}</p>
  <small>${c.stay?'Поездка №'+Number(c.stay):'Диалог №'+Number(c.thread)+(c.message?' · сообщение №'+Number(c.message):'')}</small>
  ${own&&c.stay?'<a class="textlink" href="#'+(c.tripPage==='incoming'?'incoming':'stays')+'/'+Number(c.stay)+'">Открыть бронь →</a>':''}
  ${!own&&c.payoutReason?'<p>'+({held:'Выплата заблокирована до решения всех обращений по брони.',review:'Нужна отдельная сверка. Выплата не разрешена.',disabled:'Выплаты отключены.'})[c.payoutReason]+'</p>':''}
  <p class="copy">${e(c.body)}</p>
  <small>Создано ${date(c.created)}${c.taken?' · В работе с '+date(c.taken):''}</small>
  ${c.closed?'<h3>'+outcomes[c.outcome]+'</h3><p class="copy">'+e(c.answer)+'</p><small>Закрыто '+date(c.closed)+'</small>':''}
  ${actions}${own?'':'<p><a class="textlink" href="#review">К модерации жилья</a></p>'}</article>`
 }).join('')||'<article class="panel">Обращений пока нет</article>')+'</section>';
 filters(cases.map(c=>[box.querySelector('[data-ticket="'+Number(c.id)+'"]'),c.id+' '+c.title,c.closed?'closed':'open']),{open:'Открытые',closed:'Архив решений'},'Номер обращения или жильё');
 const ticket=location.hash.split('/')[1];
 if(/^[1-9][0-9]*$/.test(ticket)){
  const card=box.querySelector('[data-ticket="'+ticket+'"]');
    if(card){card.tabIndex=-1;card.focus();card.scrollIntoView({block:'center'})}
  else tell('Обращение недоступно',true);
 }
}

const transferLabels={airport:'Из аэропорта',station:'С вокзала',none:'Не нужен'};
function occupancy(h,start,finish){
 const span=(Date.parse(finish)-Date.parse(start))/86400000;
 if(!Number.isInteger(span)||span<1||span>366)throw Error('Выберите период от 1 до 366 ночей.');
 const units=h.details?.units?.length||1;
 let sold=0,closed=0,held=0;
 for(let i=0;i<span;i++){
  const date=new Date(Date.parse(start)+i*86400000).toISOString().slice(0,10);
  const slots=h.periods.filter(p=>p.start<=date&&date<p.finish);
  for(let u=1;u<=units;u++){
   const rows=slots.filter(p=>!+p.unit||+p.unit===u);
   if(rows.some(p=>/^stay\d+$/.test(p.source)&&!p.hold))sold++;
   else if(rows.some(p=>!/^stay\d+$/.test(p.source)))closed++;
   else if(rows.some(p=>p.hold))held++
  }
 }
 const available=span*units-closed;
 return {sold,closed,held,available,rate:available?Math.round(sold*1000/available)/10:null}
}
function occupancyForm(h){
 const start=h.today||new Date().toISOString().slice(0,10);
 const end=new Date(Date.parse(start)+30*86400000).toISOString().slice(0,10);
 return '<details class="stay-report"><summary>Загрузка жилья</summary><p>Забронированные ночи делим на все ночи без закрытых дат. Выезд не включён. Для нескольких номеров считаем каждый отдельно.</p>'+
 form('occupancy',h,field('С','start',start,'date','required')+field('До','finish',end,'date','required'),'Рассчитать загрузку')+'<p role="status"></p></details>'
}
function extension(r){
 if(r.state!=='approved'||r.group==='past'||r.move?.status==='pending'||r.license&&r.license.phase!=='paid')return '';
 const min=new Date(Date.parse(r.finish)+86400000).toISOString().slice(0,10);
 return '<details><summary>Продлить проживание</summary><p>Дополнительные ночи с '+shortDate(r.finish)+' оформляются отдельной заявкой. Хозяин подтвердит возможность остаться в том же жилье. Скидка рассчитывается только за новый срок.</p>'+
 form('extendPreview',{id:r.home},hidden('stay',r.id)+field('Новый выезд','finish',min,'date','min="'+min+'" required'),'Проверить даты и цену')+'<div role="status"></div></details>'
}
async function previewExtra(f,data,key){
 const out=f.nextElementSibling;
 out.textContent='Проверяем календарь…';
 f.oninput=()=>out.replaceChildren();
 try{
  const w=await call('workspace');
  if(key!==epoch||data.finish!==f.elements.finish.value||data.start&&data.start!==f.elements.start.value)return;
  if(f.dataset.action==='occupancy'){
   const h=w.mine.find(h=>String(h.id)===data.home);
   if(!h)throw Error('Обновите список жилья');
   const a=occupancy(h,data.start,data.finish);
   out.textContent=(a.rate===null?'Нет доступных ночей':'Загрузка '+a.rate.toLocaleString('ru')+'% · занято '+a.sold+' из '+a.available)+' · закрыто '+a.closed+' · ждут оплаты '+a.held;
   return
  }
  const r=w.stays.find(x=>String(x.id)===data.stay&&String(x.home)===data.home&&!+x.owner);
  if(!r||!extension(r)||data.finish<=r.finish)throw Error('Проверьте актуальные даты поездки');
  const party=r.snapshot?.party||{};
  const params={home:data.home,start:r.finish,finish:data.finish,people:String(r.people),kids:String(party.kids||0),animal:party.animal||'no'};
  const {snapshot:s}=await call('quote',{...params,bookingMode:'instant-v1'});
  if(key!==epoch||data.finish!==f.elements.finish.value)return;
  out.innerHTML=savings(s.discountPercent,s.originalMinor/100,s.totalMinor/100)+'<p>Дополнительные ночи · '+money(s.totalMinor/100)+'</p><strong>Обе поездки · '+money((+r.totalMinor+s.totalMinor)/100)+'</strong><p>Исходная бронь сохранена. Перед отправкой проверьте условия и состав гостей.</p>';
  const a=document.createElement('a');a.className='textlink';a.href='/hub?'+new URLSearchParams(params)+'#catalog';a.textContent='Перейти к отдельной заявке';out.append(a)
 }catch(err){out.textContent=err.message}
}
function replyTemplates(){
 const f=box.querySelector('form[data-action="send"]');
 const menu=document.createElement('details');
 menu.innerHTML='<summary>Быстрые ответы</summary><small>Выберите текст, отредактируйте и нажмите «Отправить».</small>';
 for(const [label,text] of [['Ключи','Давайте согласуем передачу ключей. Какой способ и время вам удобны?'],['Задержка уборки','Подготовка жилья задерживается. Извините за ожидание. Сообщу здесь, когда можно будет заселиться.'],['Даты','Здравствуйте! Проверю доступность на выбранные даты и отвечу здесь.'],['Заезд','Подскажите, пожалуйста, во сколько планируете приехать?'],['Оплата','Пожалуйста, проверяйте сумму и статус оплаты в разделе «Поездки». Не переводите деньги по ссылкам в чате.']]){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.onclick=ev=>{ev.stopPropagation();const input=f.elements.text;
   const draft=(input.value?input.value+'\n':'')+text;
   if(draft.length>input.maxLength)return tell('Сократите сообщение, чтобы добавить ответ.',true);
   input.value=draft;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus()
  };menu.append(b)
 }
 f.before(menu)
}

function arrivalPlan(r){
 const rules=r.snapshot?.rules||{};
 const list=['Уточните у хозяина, какие документы понадобятся при заселении.'];
 if(rules.age)list.push('Минимальный возраст гостя · '+rules.age+' лет.');
 if(+rules.deposit>0)list.push('Подготовьте возвратный залог · '+money(+rules.deposit)+'.');
 if(rules.pets==='no')list.push('Проживание с питомцами не предусмотрено.');
 const request=+r.thread?form('send',null,hidden('thread',Number(r.thread))+hidden('arrivalStay',r.id)+
 '<div class="fields"><label>Приеду с<input type="time" required name="from"></label><label>До<input type="time" required name="until"></label></div><p>Местное время жилья. Если конец раньше начала, интервал заканчивается на следующий день. Дождитесь ответа хозяина в переписке.</p>','Отправить время хозяину'):'';
 return '<details class="arrival-plan"><summary>План заезда и выезда</summary><ol><li><b>Перед дорогой</b><ul>'+list.map(text=>'<li>'+e(text)+'</li>').join('')+'</ul></li><li><b>'+shortDate(r.start)+' · заезд '+(rules.arrival?'с '+e(rules.arrival):'по согласованию')+'</b>'+request+'</li><li><b>При входе</b><p>Проверьте замки, воду и состояние мебели. Отметьте повреждения в переписке с хозяином до распаковки вещей.</p></li><li><b>'+shortDate(r.finish)+' · выезд '+(rules.departure?'до '+e(rules.departure):'по согласованию')+'</b><p>Верните ключи'+(+rules.deposit>0?' и уточните возврат залога':'')+'.</p></li></ol></details>'
}
function tripExtras(r){
 if(+r.owner){
  if(r.state!=='approved'||r.group==='past'||r.license&&r.license.phase!=='paid')return '';
  const d=r.snapshot?.rules,valid=t=>typeof t==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t);
  if(!valid(d?.arrival)||!valid(d?.departure))return '';
  const draft='Здравствуйте! По условиям поездки заезд '+shortDate(r.start)+' с '+d.arrival+', выезд '+shortDate(r.finish)+' до '+d.departure+' по местному времени. Подскажите, когда вас ждать?';
  return '<details class="trip-extra"><summary>Подготовить ответ о заезде</summary><label>Черновик по условиям брони<textarea rows="5" maxlength="800">'+e(draft)+'</textarea></label><small>Проверьте текст и перенесите его в переписку. Ничего не отправлено.</small></details>'
 }
 const active=r.state==='approved',visible=active&&r.group!=='past';
 const vote=visible?'<p>Нужен ли вам трансфер к жилью? Это опрос. Заказа и оплаты нет. Ответ связан с бронью, перевозчику ничего не передаём.</p>'+
 form('transportInterest',null,hidden('stay',r.id)+'<label>Ваш ответ<select required name="answer"><option value="">Выберите</option>'+optionsFor(transferLabels)+'</select></label>',r.interest?'Изменить ответ':'Ответить'):'';
 const remove=r.interest?'<p>Ваш ответ · '+e(transferLabels[r.interest])+'</p>'+form('transportInterest',null,hidden('stay',r.id)+hidden('answer','remove'),'Удалить ответ'):'';
 const transport=visible||remove?'<details><summary>Трансфер · опрос</summary>'+remove+vote+'</details>':'';
 const business=active?'<details><summary>Для командировки</summary><p>Список документов от хозяина не подтверждён. Уточните в переписке, сможет ли он выдать договор и подтверждение оплаты проживания.</p><p>Скачайте черновик для согласования расходов. Это не счёт и не чек. Поля остаются в этой вкладке. Не вводите паспортные или банковские данные.</p>'+
 form('businessDraft',null,hidden('stay',r.id)+field('Путешественник','traveller','','text','required maxlength="90" autocomplete="off"')+field('Плательщик или организация','payer','','text','required maxlength="120" autocomplete="off"'),'Скачать черновик · TXT')+'</details>':'';
 return '<div class="trip-extra">'+(visible&&(!r.license||r.license.phase==='paid')?arrivalPlan(r):'')+extension(r)+business+transport+'</div>'
}
function transferSummary(w){
 if(!w.transferStats?.length)return '';
 return '<details class="panel"><summary>Интерес к трансферу</summary><p>Ответы по подтверждённым броням. Услуга не подключена.</p>'+w.transferStats.map(x=>'<p>'+e(transferLabels[x.answer])+' · '+Number(x.n)+'</p>').join('')+'</details>'
}
function downloadText(name,body,type='text/plain'){
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([type==='text/calendar'?'':'\ufeff',body],{type:type+';charset=utf-8'}));
 link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function businessDraft(r,data){
 if(!r||+r.owner||r.state!=='approved')throw Error('Обновите данные поездки');
 const traveller=data.traveller.trim(),payer=data.payer.trim();
 if(!traveller||!payer)throw Error('Заполните путешественника и плательщика');
 const t=r.snapshot?.settlement;
 const split=t?.licenseLive&&Number.isSafeInteger(t.feeMinor)&&Number.isSafeInteger(t.arrivalMinor)&&t.feeMinor+t.arrivalMinor===+r.totalMinor;
 const breakdown=split?'По условиям брони · Простории '+money(t.feeMinor/100)+' · хозяину '+money(t.arrivalMinor/100)+'\r\nСтатус платежа сервису · '+(r.license?.phase==='paid'&&!r.license.refundedMinor?'оплачен по данным сервиса':'требует сверки'):'Распределение сумм требует сверки';
 const text=['Простория · Черновик командировки','Для согласования расходов. Не подтверждает оплату.','Бронь №'+r.id,r.title,r.start+' — '+r.finish,'Путешественник — '+traveller,'Плательщик — '+payer,'Общая стоимость — '+money(r.totalMinor/100),breakdown,'Платёж хозяину сервис не проверяет. Запросите документы у каждого получателя.'].join('\r\n');
 downloadText('trip-'+Number(r.id)+'.txt',text)
}
function reportPanel(stays){
 const homes=new Map(stays.filter(r=>+r.owner===1&&+r.home>0).map(r=>[+r.home,r.title]));
 const choices=[...homes].map(([id,title])=>'<option value="'+id+'">№'+id+' · '+e(title)+'</option>').join('');
 return '<details class="panel stay-report"><summary>Финансы за период</summary><p>Обе даты включены. Вся сумма поездки относится к выбранному событию, даже если проживание захватывает два месяца.</p>'+
 form('periodReport',null,'<div class="fields"><label>Жильё<select name="property"><option value="">Все мои объекты</option>'+choices+'</select></label><label>Считать по<select name="basis"><option value="start">Дате заезда</option><option value="finish">Дате выезда</option></select></label>'+field('С','start','','date','required')+field('По включительно','finish','','date','required')+'</div>','Рассчитать')+'<section aria-live="polite"></section></details>'
}
function showReport(f,rows,data){
 const out=f.nextElementSibling;
 out.replaceChildren();
 f.oninput=()=>out.replaceChildren();
 const date=x=>/^\d{4}-\d{2}-\d{2}$/.test(x);
 if(!date(data.start)||!date(data.finish)||data.finish<data.start)throw Error('Проверьте даты отчёта');
 const basis=data.basis==='finish'?'finish':'start';
 let cancelled=0;
 const csv=[['Бронь','Заезд','Выезд','Статус','Стоимость действующих броней, коп.','Хозяину по расчёту, коп.','Оплачено за модуль, коп.','Возвращено за модуль, коп.','Ожидает возврата, коп.','Выплаты через сервис, коп.','Дата оплаты МСК','Дата возврата МСК','Объект','Отмена']];
 const stamp=t=>t?new Date((Number(t)+10800)*1000).toISOString().slice(0,19).replace('T',' '):'';
 let count=0,total=0,host=0,fees=0,refunds=0,pending=0,unknown=0;
 const seen=new Set();
 for(const r of rows){
  if(Number(r.owner)!==1||(data.property&&String(r.home)!==data.property)||r[basis]<data.start||r[basis]>data.finish)continue;
  const terms=r.snapshot?.settlement,l=r.license;
  if(terms?.licenseDemo)continue;
  const live=terms?.licenseLive===true;
  const active=r.state==='approved'&&(!l||l.phase==='paid');
  const cancel=r.state==='cancelled';
  if(cancel)cancelled++;
  if(!active&&!(live&&l?.received))continue;
  const id=Number(r.id),fee=live?terms.feeMinor:0;
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  if(!valid(id)||seen.has(id)||!date(r.start)||!date(r.finish)||!valid(r.totalMinor)||!valid(fee)||fee>r.totalMinor||
    (live&&(!l?.received||!['paid','return_due','returned'].includes(l.phase)||Boolean(l.returned)!==(l.phase==='returned')||
      (active&&r.hostMinor!==r.totalMinor-fee))))throw Error('Данные брони расходятся. Обновите отчёт или обратитесь в поддержку.');
  seen.add(id);
  const returned=live?(l.returned?fee:Number(l.refundedMinor??0)):0,due=live&&l.phase==='return_due'?fee-returned:0;
  if(!valid(returned)||returned>fee)throw Error('Сумма возврата требует проверки.');
  const amount=active?r.totalMinor:0,expected=active?r.hostMinor:0;
  if(active)count++;
  if(valid(expected))host+=expected;else unknown++;
  total+=amount;fees+=fee;refunds+=returned;pending+=due;
  csv.push([id,r.start,r.finish,(cancel?'Отмена · ':'')+(due?'Ожидает возврата':returned?(returned<fee?'Частичный возврат':'Возвращено'):active?'Подтверждено':'Оплата модуля'),amount,valid(expected)?expected:'',fee,returned,due,0,stamp(l?.received),stamp(l?.returned),Number(r.home),cancel?'Да':'Нет']);
 }
 if(!seen.size){out.textContent='За эти даты нет подтверждённых поездок или операций модуля. Отмен · '+cancelled;return}
 const line=(name,value)=>'<div>'+name+' · <strong>'+money(value/100)+'</strong></div>';
 out.innerHTML='<h3>'+(basis==='finish'?'По выездам':'По заездам')+' · '+count+'</h3><p>Отмен · '+cancelled+'. В CSV включены только подтверждённые поездки и операции модуля.</p>'+line('Стоимость проживания с учётом модуля',total)+
 line('Хозяину по расчёту',host)+(unknown?'<p>Без расчёта для хозяина · '+unknown+'</p>':'')+
 '<p>Гость рассчитывается с вами напрямую. Получение этих денег сервис не проверяет.</p>'+
 line('Выплаты хозяину через сервис',0)+'<h3>Модуль бронирования</h3>'+
 line('Оплачено гостями',fees)+line('Возвращено гостям',refunds)+line('Ожидает возврата',pending)+
 '<p>Возвраты относятся к плате за модуль. Залог в расчёт не входит.</p><button type="button">Скачать отчёт · CSV</button>';
 const table=document.createElement('table');
 table.className='stay-ledger';
 const labels=['Бронь','Заезд','Выезд','Статус','Хозяину','Возврат'];
 const head=table.createTHead().insertRow();
 for(const label of labels){const th=document.createElement('th');th.scope='col';th.textContent=label;head.append(th)}
 const body=table.createTBody();
 for(const row of csv.slice(1)){
  const tr=body.insertRow();
  [0,1,2,3,5,7].forEach((index,i)=>{
   const cell=tr.insertCell();cell.dataset.label=labels[i];
   cell.textContent=index===0?'№'+row[0]+' · объект '+row[12]:index<5?String(row[index]):row[index]===''?'—':money(row[index]/100)
  })
 }
 out.append(table);
 out.querySelector('button').onclick=()=>downloadText('stays-'+basis+'-'+(Number(data.property)||'all')+'-'+data.start+'-'+data.finish+'.csv',csv.map(row=>row.join(';')).join('\r\n'),'text/csv');
}
function englishTerms(d,version){
 const lines=[];
 if(d.arrival&&d.departure)lines.push('Check-in from '+d.arrival+' · check-out by '+d.departure+' (local time)');
 if(d.age!=null)lines.push(+d.age?'Minimum booking age · '+Number(d.age):'No additional age restriction');
 if(d.quiet)lines.push('Quiet hours · '+(d.quiet.toLowerCase()==='нет'?'none':d.quiet));
 if(d.smoking)lines.push('Smoking · '+({no:'not allowed',outside:'outside only',yes:'allowed'})[d.smoking]);
 if(d.children)lines.push('Children · '+({unknown:'ask the host',yes:'allowed',no:'not allowed'})[d.children]);
 if(d.pets)lines.push('Pets · '+({unknown:'ask the host',yes:'allowed',no:'not allowed'})[d.pets]);
 if(d.minNights)lines.push('Minimum stay · '+Number(d.minNights)+' night(s)');
 if(d.deposit!=null)lines.push(!+d.deposit?'No deposit':!d.receiver||d.refundHours==null?'Deposit details incomplete':'Refundable deposit · RUB '+Number(d.deposit)+' due to the '+(d.receiver==='agent'?'representative':'host')+' at check-in, separate from the room price. Returned '+(+d.refundHours?'within '+Number(d.refundHours)+' hours after check-out':'at check-out')+'.');
 if(d.cancelPolicy==='free-v1')lines.push('Cancellation v1 · no fee before the local check-in date.');
 if(!lines.length)return '';
 return '<details lang="en" class="translation"><summary>English · Перевод правил</summary><small>EN v1'+(version?' · '+e(version.slice(0,12)):'')+' · Reference translation. The Russian original applies. Host notes remain in Russian.</small>'+lines.map(x=>'<p>'+e(x)+'</p>').join('')+'</details>'
}

function overlap(w,r){
 const h=w.mine.find(x=>+x.id===+r.home);
 if(!h?.periods)return '<p>Проверьте доступность в календаре жилья.</p>';
 const others=w.stays.filter(x=>+x.owner&&x.home==r.home&&x.id!=r.id&&x.state==='pending'&&x.start<r.finish&&x.finish>r.start);
 const conflicts=h.periods.filter(x=>x.start<r.finish&&x.finish>r.start);
 return '<details '+(conflicts.length||others.length?'open':'')+'><summary>Календарь · '+(full(h,r.start,r.finish,r.people)?'есть конфликт':others.length?'есть другие заявки':'есть место')+'</summary>'+
 conflicts.map(x=>'<p>Занято · '+shortDate(x.start)+' — '+shortDate(x.finish)+'</p>').join('')+
 others.map(x=>'<p><a class="textlink" href="#incoming/'+Number(x.id)+'">Заявка №'+Number(x.id)+' · '+shortDate(x.start)+' — '+shortDate(x.finish)+'</a></p>').join('')+
 '<small>Сверьте даты с внешними календарями до подтверждения.</small></details>'
}
function localDeadline(r,now=clockNow()){
 const rules=r.snapshot?.rules,zone=rules?.zone;
 if(rules?.cancelPolicy!=='free-v1'||!Object.hasOwn(zones,zone))return 'Условия отмены указаны в поездке.';
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const part=k=>parts.find(p=>p.type===k).value;
 const past=[part('year'),part('month'),part('day')].join('-')>=r.start;
 return (past?'Срок бесплатной отмены закончился ':'Без штрафа до ')+r.start.split('-').reverse().join('.')+' в 00:00 · '+zones[zone]+'.'
}
function tripPriority(stays){
 const now=clockNow()/1000;
 const due=stays.filter(r=>r.state==='approved'&&r.license?.phase==='due'&&r.license.due>now)
 .sort((a,b)=>a.license.due-b.license.due)[0];
 const next=due||stays.filter(r=>r.state==='approved'&&['upcoming','current'].includes(r.group)&&(!r.license||r.license.phase==='paid'))
 .sort((a,b)=>a.arriveAt-b.arriveAt)[0];
 if(!next)return;
 const jump=document.createElement('button');
 jump.type='button';jump.className='trip-priority';
 jump.textContent=(due?'Проверить оплату до '+date(due.license.due):next.group==='current'?'Сейчас в поездке':'Ближайший заезд · '+shortDate(next.start))+' · '+next.title+' →';
 jump.onclick=()=>{
  const card=box.querySelector('[data-trip="'+Number(next.id)+'"]');
  if(card){card.tabIndex=-1;card.focus({preventScroll:true});card.scrollIntoView({block:'start'})}
 };
 box.prepend(jump)
}
function tripStep(r){
 const host=+r.owner,approved=r.state==='approved',phase=r.license?.phase;
 const step=phase==='return_due'?['Ожидается возврат','Возврат ещё не подтверждён','Проверьте статус операции ниже']:
 phase==='returned'?['Возврат подтверждён','Заявка закрыта','Сверьте сумму в истории операций']:
 r.state==='pending'?['Ответ хозяина',r.expires?'Срок ответа до '+date(r.expires):'Время ответа уточняйте в переписке',host?'Проверьте даты перед подтверждением':'Дождитесь решения в кабинете']:
 !approved?['Заявка закрыта','Даты больше не удерживаются этой заявкой','Откройте историю заявки']:
 phase==='due'?['Оплата гостем','Резерв до '+date(r.license.due),host?'Дождитесь подтверждения сервиса':'Проверьте сумму перед оплатой']:
 phase&&phase!=='paid'?['Статус расчётов',licenseNames[phase]||'Уточняется','Проверьте операции по поездке']:
 r.group==='past'?['Поездка завершена','Выезд '+shortDate(r.finish),'Проверьте историю и доступность отзыва']:
 r.group==='current'?['Проживание','Выезд '+shortDate(r.finish),'Обсудите выезд в переписке']:
 ['Подготовка к заезду','Заезд '+shortDate(r.start),host?'Согласуйте встречу с гостем':'Уточните время встречи с хозяином'];
 return '<div class="trip-step"><b>'+e(step[0])+'</b><span>'+e(step[1])+'</span><span>'+e(step[2])+'</span></div>'
}
function chatTrips(w,t){
 const rows=w.stays.filter(r=>+r.thread===+t.id);
 if(!rows.length)return '<p>Вопрос о жилье без привязки к поездке</p>';
 return '<nav class="chat-trips" aria-label="Поездки в диалоге">'+rows.map(r=>'<a href="#'+(+r.owner?'incoming':'stays')+'/'+Number(r.id)+'">№'+Number(r.id)+' · '+shortDate(r.start)+' — '+shortDate(r.finish)+' · '+e(stayLabel(r))+'</a>').join('')+'</nav>'
}
const inboxView={home:'',state:'',day:'',top:0};
function requestFilters(rows){
 if(!rows.length)return;
 const panel=document.createElement('section');
 panel.className='panel request-filters';
 const homes=new Map(rows.map(r=>[String(r.home),r.title]));
 const states=new Map(rows.map(r=>[r.state,({pending:'Ожидают ответа',approved:'Согласованы',cancelled:'Отменены',expired:'Истекли',declined:'Отклонены',changed:'Изменены'})[r.state]||stayLabel(r)]));
 panel.innerHTML='<label>Объект<select name="home"></select></label><label>Статус<select name="state"></select></label><label>Ночь проживания<input type="date" name="day"></label><button type="button">Сбросить</button><small role="status"></small>';
 const cards=[...box.querySelectorAll('[data-trip]')];
 const byId=new Map(rows.map(r=>[String(r.id),r]));
 const target=location.hash.split('/')[1];
 if(byId.has(target))Object.assign(inboxView,{home:'',day:'',state:'',top:0});
 for(const input of panel.querySelectorAll('select,input')){
  const key=input.name;
  if(key!=='day'){
   input.add(new Option('Все',''));
   for(const [id,title] of key==='home'?homes:states)input.add(new Option(key==='home'?title+' · №'+id:title,id))
  }
  input.value=inboxView[key];inboxView[key]=input.value;
  input.onchange=()=>{inboxView[key]=input.value;apply()}
 }
 function apply(){
  const {home,day,state}=inboxView;
  let n=0;
  for(const card of cards){
   const r=byId.get(card.dataset.trip);
   card.hidden=!!((home&&String(r.home)!==home)||(day&&(day<r.start||day>=r.finish))||(state&&state!==r.state));
   if(!card.hidden)n++
  }
  panel.querySelector('small').textContent=n?'Показано '+n+' из '+rows.length:'Нет заявок по этим условиям'
 }
 panel.querySelector('button').onclick=()=>{
  for(const f of panel.querySelectorAll('select,input'))inboxView[f.name]=f.value='';
  apply()
 };
 cards[0].parentElement.before(panel);apply()
}
function hostAmounts(r){
 const d=r.snapshot?.rules?.deposit;
 if(!Number.isSafeInteger(r.hostMinor)||!Number.isSafeInteger(r.totalMinor)||r.hostMinor<0||r.totalMinor<r.hostMinor)return '';
 return '<div class="host-sums"><b>К получению от гостя · '+money(r.hostMinor/100)+'</b><br>Простории · '+money((r.totalMinor-r.hostMinor)/100)+'<br>Возвратный залог отдельно · '+(d==null?'уточнить':money(+d))+'<br><small>Расчёт по условиям брони. Получение денег не подтверждено.</small></div>'
}
function reservations(w){
 const incoming=page==='incoming';
 const stays=(w.stays||[]).filter(r=>!!+r.owner===incoming);
 box.innerHTML=(incoming?duty+reportPanel(stays):(w.completedTrips?'<p>Завершённых поездок без открытых споров · '+Number(w.completedTrips)+'</p>':''))+'<div class="grid-hub">'+(stays.map(r=>{
  const owner=+r.owner,pending=r.state==='pending';

  const act=(state,label)=>form('decision',{id:r.home},hidden('stay',r.id)+hidden('bookedStart',r.start)+hidden('bookedFinish',r.finish)+hidden('state',state)+(state==='approved'?'<label><input required type="checkbox" name="checkedCalendar" value="yes"> Я вручную проверил эти даты во всех календарях</label>':''),label,state==='approved');
  return `<article class="panel trip" aria-labelledby="side-${+r.id} title-${+r.id}" data-trip="${+r.id}" ${r.license?'data-license':''}><div class="trip-side" id="side-${+r.id}">${owner?'Я хозяин · Приём гостей':'Я гость · Моя поездка'}</div><small class="tag ${r.state==='approved'&&(!r.license||r.license.phase==='paid')?'live':''}">${stayLabel(r)}</small> <small>${r.license&&r.license.phase!=='paid'?'':tripGroups[r.group]||''}</small>
  <small>${r.state==='approved'&&(!r.license||r.license.phase==='paid')?'Бронь':'Заявка'} №${+r.id}${owner&&r.unit?' · Единица №'+Number(r.unit):''}</small><h2 id="title-${+r.id}">${e(r.title)}</h2>
  <p>${shortDate(r.start)} — ${shortDate(r.finish)} · гости — ${+r.people}</p>
  ${['declined','expired','changed','cancelled'].includes(r.state)?'<p>К оплате ничего нет.</p>'+(owner?'':'<a class="textlink" href="/search?'+new URLSearchParams({start:r.start,finish:r.finish,people:r.people})+'">Найти другое жильё на те же даты →</a>'):`<strong class="list-price">${money(r.totalMinor==null?r.total:r.totalMinor/100)}</strong>${breakdown(JSON.parse(r.quote))}`}
  ${owner&&(pending||r.move?.status==='pending')?'<p><a class="textlink" href="/hub?resumeHome='+Number(r.home)+'&amp;fromRequest='+Number(r.id)+'#manage">Сверить календарь объекта →</a></p>':''}
  ${owner&&pending?overlap(w,r):''}
  ${owner&&(pending||r.state==='approved')&&r.hostMinor!=null?hostAmounts(r):''}
  ${tripStep(r)}
  ${r.state==='approved'&&r.group==='upcoming'&&r.snapshot?.rules?.cancelPolicy==='free-v1'?'<p class="cancel-limit">'+e(localDeadline(r))+'</p>':''}
  ${['cancelled','declined'].includes(r.state)&&r.history?.some(x=>x.state===r.state)?'<p>Решение · '+date(r.history.filter(x=>x.state===r.state).at(-1).created)+'</p>':''}
  ${partyLabel(r.snapshot)}
  ${earlyRequest(r)}
  ${!r.license||r.license.phase==='paid'&&!r.license.refundedMinor?movePanel(r):''}
  ${pending||r.state==='approved'?paymentTerms(r.snapshot,owner):''}
  ${licTrip(r)}${movementTable(r)}
  ${r.snapshot?savings(r.snapshot.discountPercent,r.snapshot.originalMinor/100,r.snapshot.totalMinor/100):''}
  ${r.snapshot?'<details><summary>Условия при отправке</summary>'+publicDetails(r.snapshot.rules,r.snapshot.policyVersion)+'</details>':''}
  ${r.state==='approved'?`<section class="trip-paper"><h2>Простория · Памятка о поездке</h2><p>${e(stayLabel(r))}</p><p>${e(r.start)} — ${e(r.finish)} · гостей — ${Number(r.people)}</p><p>Стоимость за весь срок · ${money(r.totalMinor==null?r.total:r.totalMinor/100)}</p><p>Заезд · ${e(r.snapshot?.rules?.arrival||'уточнить')} · выезд · ${e(r.snapshot?.rules?.departure||'уточнить')}</p><p>${e(localDeadline(r))}</p><small>Памятка не подтверждает оплату. Адрес и контакты доступны в личном кабинете по условиям поездки.</small></section><p>Гость и хозяин · диалог №${+r.thread}</p>
  <div class="line trip-tools"><button data-print-trip>Печать памятки</button><small>Без адреса, контактов и номера брони. Памятка не заменяет чек.</small>
  ${r.group!=='past'&&(!r.license||r.license.phase==='paid')?(r.accessFrom&&clockNow()<r.accessFrom*1000?'<small>Инструкции откроются '+date(r.accessFrom)+'</small>':'<button data-arrival>Как заселиться</button>'):''}</div>
  <p class="arrival-info" role="status" hidden></p>
  ${!owner&&r.group!=='past'?'<p class="arrival-backup">При слабой связи · <a class="textlink" href="tel:+79953672998">позвонить в поддержку Простории</a>. Не сообщайте коды доступа.</p>':''}`:''}
  ${r.history?.length?'<details class="events"><summary>История заявки</summary>'+r.history.map(x=>'<p>'+date(x.created)+' · '+(x.state==='approved'&&r.license?'Резерв открыт':states[x.state])+'</p>').join('')+(r.state==='expired'?'<p>'+date(r.expires)+' · Срок истёк</p>':'')+'</details>':''}
  ${pending?'<p>Срок ответа до '+date(r.expires)+' по вашему времени</p>':''}
  ${pending&&owner?'<p class="decision-guide">'+(r.license?'После согласия у гостя будет 15 минут на оплату. Бронь подтвердится после проверки платежа.':'После согласия даты займёт этот гость. Расчёт с гостем — напрямую.')+'</p>':''}
  <div class="line">${pending&&owner?act('approved',r.license?'Открыть резерв':'Подтвердить бронь')+act('declined','Отклонить'):pending||r.state==='approved'&&r.group==='upcoming'?act('cancelled',owner?'Отменить как хозяин':pending?'Отозвать заявку':'Отменить поездку'):''}
  <a class="textlink" href="#messages/${+r.thread}">Переписка →</a></div>${tripLinks(r)}${tripExtras(r)}${r.state==='approved'?helpForm(r.id):''}${mutualRating(r)}${guestFeedback(r)}</article>`
 }).join('')||(incoming?'<section class="panel"><h2>Пока нет заявок гостей</h2><a href="#manage">Моё жильё →</a></section>':'<section class="panel"><h2>Куда отправимся?</h2><p>Здесь появятся ваши поездки.</p><a class="textlink" href="/">Подобрать жильё →</a></section>'))+'</div>'+(w.archiveEnabled?demoArchive():'')
 if(ledgerLines(stays).length){
  const download=document.createElement('button');download.type='button';download.textContent='Операции по модулю · CSV за всё время';download.onclick=()=>exportLedger(stays);box.prepend(download)
 }
 if(incoming)requestFilters(stays);
 if(!incoming){
  groupTrips(stays);tripPriority(stays);
  const groups=[...box.querySelectorAll('.trip-heading')];
  if(groups.length>1){
   const jump=document.createElement('nav');jump.className='chat-trips';jump.setAttribute('aria-label','Разделы поездок');
   for(const heading of groups){
    const btn=document.createElement('button');btn.type='button';btn.textContent=heading.textContent;
    btn.onclick=()=>{heading.tabIndex=-1;heading.focus();heading.scrollIntoView({block:'center'})};jump.append(btn)
   }
   groups[0].parentElement.before(jump)
  }
 }
 updateTimers();
}
function pricing(h){
 const rates=Object.entries(h.rates||{}),groups=[];
 for(const [d,n] of rates){
  const prev=groups.at(-1),end=new Date(Date.parse(d)+86400000).toISOString().slice(0,10);
  if(prev&&prev.end===d&&prev.n===n)prev.end=end;
  else groups.push({d,end,n})
 }
 return `<details class="pricing"><summary>Цены по датам · ${rates.length}</summary><p>Базовая цена — ${money(h.price)}. Выезд не оплачивается. Отправленные заявки сохраняют прежнюю сумму.</p>
 ${groups.map(g=>'<div class="rule line">'+shortDate(g.d)+' → '+shortDate(g.end)+'<strong>'+money(g.n)+'</strong>'+form('resetRate',h,hidden('priceRevision',h.priceRevision||'')+hidden('start',g.d)+hidden('finish',g.end),'Сбросить')+'</div>').join('')}
 ${form('rate',h,weekRule({weekdays:['1','2','3','4','5','6','7']},'weekdays','Дни недели')+hidden('priceRevision',h.priceRevision||'')+range('required min="'+(h.today||Stayra.TODAY)+'"')+field('Цена за ночь, ₽','price',h.price,'number','required min="1" max="9999999"')+'<div class="rate-preview" role="status"></div>','Проверить и применить',true)}<details><summary>История цен</summary>${changeHistory(h)}<small>Сводка групповых изменений</small>${(h.rateLog||[]).map(r=>'<p>'+date(r.created)+' · '+e(r.first)+' → '+e(r.last)+' · '+String(r.mask).split('').map(d=>weekdays[d-1]).join(', ')+' · ночей '+Number(r.nights)+' · '+money(r.old)+' → '+money(r.new)+'</p>').join('')||'Изменений пока нет'}</details></details>`
}
async function encodePhoto(file){
 if(!file?.size||file.size>15000000||!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error('Выберите JPEG, WebP или PNG до 15 МБ');
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const magic=String.fromCharCode(...bytes);
 const matches={'image/jpeg':magic.startsWith('\xff\xd8\xff'),'image/png':magic.startsWith('\x89PNG\r\n\x1a\n'),'image/webp':magic.startsWith('RIFF')&&magic.slice(8)==='WEBP'};
 if(!matches[file.type])throw Error('Содержимое файла не соответствует формату фотографии');
 const image=await createImageBitmap(file,{imageOrientation:'from-image'}).catch(()=>{throw Error('Не удалось прочитать изображение')});
 if(image.width*image.height>50000000){image.close();throw Error('Уменьшите снимок до 50 мегапикселей')}
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 for(const edge of [1500,1200,900,640]){
  const scale=Math.min(1,edge/Math.max(image.width,image.height));
  canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const jpeg=canvas.toDataURL('image/jpeg',.84).split(',')[1];
  if(jpeg&&jpeg.length<465000){image.close();return jpeg}
 }
 image.close();throw Error('Выберите фотографию меньшего размера')
}
function photoFallback(img){
 if(img.dataset.fallback)return;
 img.dataset.fallback='1';img.alt='Фотография недоступна';img.src='/img/prostoria.svg'
}
document.addEventListener('error',event=>{
 if(event.target.matches?.('img[data-photo]'))photoFallback(event.target)
},true);
const roomPhotos=['','Гостиная','Кухня','Спальня','Комната с диваном','Балкон','Спальня · вид на окно','Ванная','Санузел','Прихожая','Кремль','Постирочная','Панорама Казанки'];
function photoName(g,id,index){
 return (g.dataset.home==='1'&&roomPhotos[Number(id)])||'Фото '+(index+1)
}
function enlarge(target){
 const photos=target.closest('.gallery').dataset.ids.split(',');
 let index=photos.indexOf(target.dataset.photo),touch;
 const modal=document.createElement('dialog');
 modal.className='viewer';modal.setAttribute('aria-label','Фотографии жилья');
 modal.innerHTML='<button autofocus aria-label="Закрыть фотографии">Закрыть</button><img alt=""><footer><button aria-label="Предыдущая фотография">‹</button><span aria-live="polite"></span><button aria-label="Следующая фотография">›</button></footer>';
 const image=modal.querySelector('img'),[close,prev,next]=modal.querySelectorAll('button');
 function step(delta){
  index=(index+delta+photos.length)%photos.length;
  image.dataset.photo=photos[index];image.dataset.caption=photoName(target.closest('.gallery'),photos[index],index);image.alt=image.dataset.caption;
  modal.querySelector('span').textContent=image.alt+' · '+(index+1)+' / '+photos.length;
  loadImage(image)
 }
 close.onclick=()=>modal.close();prev.onclick=()=>step(-1);next.onclick=()=>step(1);
 prev.hidden=next.hidden=photos.length===1;
 modal.onkeydown=ev=>{if(ev.key==='ArrowRight')step(1);if(ev.key==='ArrowLeft')step(-1)};
 image.addEventListener('touchstart',ev=>{touch=ev.touches.length===1?ev.touches[0].clientX:null},{passive:true});
 image.addEventListener('touchend',ev=>{if(touch!=null){const dx=ev.changedTouches[0].clientX-touch;if(Math.abs(dx)>50)step(dx<0?1:-1)}touch=null},{passive:true});
 modal.onclose=()=>{modal.remove();target.focus({preventScroll:true})};
 window.addEventListener('hashchange',()=>modal.close(),{once:true,signal:modalSignal(modal)});
 document.body.append(modal);modal.showModal();step(0)
}
function modalSignal(dialog){
 const controller=new AbortController();dialog.addEventListener('close',()=>controller.abort(),{once:true});return controller.signal
}
for(const type of ['click','keydown'])document.addEventListener(type,ev=>{
 if(ev.target.matches?.('.gallery img')&&(type==='click'||['Enter',' '].includes(ev.key))){ev.preventDefault();enlarge(ev.target)}
});

function gallery(h,detail=false){
 if(!h.photos?.length)return '';
 const previews=detail&&h.photos.length>=3&&!navigator.connection?.saveData&&!/2g/.test(navigator.connection?.effectiveType||'')&&matchMedia('(min-width:1050px)').matches
 ?'<div class="peek">'+h.photos.slice(1,3).map((id,j)=>'<img role="button" tabindex="0" alt="Фото '+(j+2)+'" aria-label="Увеличить фото '+(j+2)+'" data-photo="'+Number(id)+'">').join('')+'</div>':'';
 return `<div class="gallery" data-home="${Number(h.id)}" data-ids="${h.photos.map(Number).join(',')}"><img width="900" height="600" style="height:auto" decoding="async" tabindex="0" role="button" aria-label="Открыть фотографии" alt="${e(h.title)}" data-photo="${+h.photos[0]}">${previews}${h.photos.length>1?'<div class="line"><button type="button" data-step="-1" aria-label="Предыдущее фото">‹</button><span>1 / '+h.photos.length+'</span><button type="button" data-step="1" aria-label="Следующее фото">›</button></div>':''}</div>`
}
const photoLoader=new IntersectionObserver(entries=>{
 for(const x of entries)if(x.isIntersecting){photoLoader.unobserve(x.target);loadImage(x.target)}
});
async function loadImage(img,manual=false){
 if(!manual&&img.closest('.gallery')&&(navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||''))){
  if(img.parentElement.querySelector('[data-fetch-photo]'))return;
  const btn=document.createElement('button');btn.type='button';btn.dataset.fetchPhoto='';btn.textContent='Показать фотографию';
  btn.onclick=()=>{btn.remove();loadImage(img,true)};img.after(btn);return
 }
 delete img.dataset.fallback;const photo=img.dataset.photo;
 img.dataset.caption??=img.alt;img.alt=img.dataset.caption;
 img.removeAttribute('src');
 try{
  const result=await call('photo',{photo,...(img.closest('.thumbs,.similar-grid,.peek')?{width:devicePixelRatio>1?'640':'320'}:{})});
  if(img.dataset.photo===photo){
   img.onload=()=>{img.classList.toggle('uncropped',img.naturalWidth/img.naturalHeight<1||img.naturalWidth/img.naturalHeight>2);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)img.animate([{opacity:.55},{opacity:1}],{duration:160})};
   img.src='data:image/jpeg;base64,'+result.jpeg
  }
 }catch{if(img.dataset.photo===photo)photoFallback(img)}
}
new MutationObserver(records=>{
 for(const record of records)for(const el of record.addedNodes)if(el.nodeType===1){
  for(const image of el.querySelectorAll('img[data-photo]'))if(image.fetchPriority!=='high')photoLoader.observe(image)
 }
}).observe(box,{childList:true,subtree:true});
function shiftPhoto(gallery,step){
   const img=gallery.querySelector('img'),ids=gallery.dataset.ids.split(',');
   const i=(ids.indexOf(img.dataset.photo)+Number(step)+ids.length)%ids.length;
   gallery.querySelectorAll('.peek img').forEach((preview,j)=>{
    preview.dataset.photo=ids[(i+j+1)%ids.length];
    const label='Фото '+((i+j+1)%ids.length+1);
    preview.dataset.caption=label;preview.setAttribute('aria-label','Увеличить '+label);loadImage(preview)
   });
   img.dataset.photo=ids[i];img.dataset.caption=photoName(gallery,ids[i],i);
   gallery.nextElementSibling?.querySelectorAll('[data-frame]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.frame===i)));
   img.setAttribute('aria-label','Открыть фотографии · '+(i+1)+' из '+ids.length);gallery.querySelector('span').textContent=(i+1)+' / '+ids.length;return loadImage(img,true)
  }
function photoTabs(){
 const g=box.querySelector('#results .gallery');if(!g)return;
 const ids=g.dataset.ids.split(','),tabs=document.createElement('div');
 tabs.className='photo-tabs';tabs.setAttribute('aria-label','Перейти к фотографии');tabs.setAttribute('role','group');
 const img=g.querySelector('img');img.dataset.caption=photoName(g,ids[0],0);
 for(const [i,id] of ids.entries()){
  const b=document.createElement('button');b.type='button';b.dataset.frame=i;
  b.textContent=photoName(g,id,i);b.setAttribute('aria-pressed',String(i===0));
  b.onclick=()=>{
   const step=i-ids.indexOf(img.dataset.photo);
   if(!step){loadImage(img,true);return}
   shiftPhoto(g,step)
  };tabs.append(b)
 }
 g.after(tabs)
}
function uploads(h){
 const photos=h.photos||[];
 return `<details class="uploads"><summary>Фотографии · ${photos.length}</summary><p>Проверьте, что в кадре нет паспортов, банковских карт и других документов. Первая фотография будет обложкой. Изменения фотографий требуют повторной проверки.</p>
 <div class="thumbs">${photos.map((id,i)=>'<div><img alt="Фото '+(i+1)+'" data-photo="'+Number(id)+'">'+(i?form('cover',h,hidden('photo',id),'На обложку'):'<strong>Обложка</strong>')+(i>1?form('reorder',h,hidden('photo',id)+hidden('position',i),'Раньше'):'')+(i<photos.length-1?form('reorder',h,hidden('photo',id)+hidden('position',i+2),'Позже'):'')+form('erase',h,hidden('photo',id),'Удалить №'+(i+1))+'</div>').join('')}</div>
 ${photos.length<12?form('upload',h,'<label>JPEG, PNG или WebP до 15 МБ и 50 Мп. Длинная сторона до 1500 пикселей, метаданные исходника удаляются.<input type="file" name="file" accept="image/jpeg,image/png,image/webp" required></label>','Добавить фото',true):''}</details>`
}
function roomFacts(h){
 const d=h.details||{},known=new Set(d.amenities||[]);
 const facts=[['Комнаты',d.rooms],['Кровати',d.bedCount],['Спальные места',d.beds],['Максимум гостей',h.capacity]];
 const groups=[['Кухня',['kitchen']],['Работа и отдых',['wifi','ac']],['Быт',['washer']],['Вход и двор',['lift','parking']]];
 const absent=Object.keys(comforts).filter(k=>!known.has(k)).map(k=>comforts[k]);
 const missing=[['arrival','заезд'],['departure','выезд'],['age','возраст'],['quiet','тишину'],['pets','питомцев']].filter(([k])=>d[k]==null).map(x=>x[1]);
 return '<dl class="room-facts">'+facts.map(([name,value])=>'<div><dt>'+name+'</dt><dd>'+(Number(value)>0?Number(value):'Уточнить')+'</dd></div>').join('')+'</dl>'+
 (d.beds&&+d.beds<+h.capacity?'<p>Спальных мест указано меньше, чем гостей. Уточните у хозяина, как разместится ваша группа.</p>':'')+
 '<h3>Правила проживания</h3>'+publicDetails({...d,rooms:null,beds:null,bedCount:null,amenities:[]})+
 (missing.length?'<p>Уточните у хозяина: '+missing.join(', ')+'.</p>':'')+
 '<h3>Удобства и доступность</h3>'+groups.map(([label,keys])=>{
 const names=keys.filter(k=>known.has(k)).map(k=>comforts[k]);
 return names.length?'<p><b>'+label+'</b> · '+names.join(', ')+'</p>':''
 }).join('')+
 (absent.length?'<p>Нет сведений · '+absent.join(', ')+'</p>':'')+
 '<p>Ступени у входа и доступность для коляски уточните отдельно. Спросите про пандус, пороги, ширину дверей и лифт.</p>'+
 '<details class="trust-note"><summary>Что проверено</summary>'+(evidence(h)||'<p>Подтверждение полномочий не указано.</p>')+
 '<p>Отдельной отметки о проверке личности нет. Качество жилья оценивают гости после поездки.</p></details>'
}
function info(h,detail=false){
 return `${gallery(h,detail)}<small>${e(h.city)} · ${e(h.kind||'Жильё')} · мест — ${Number(h.capacity)||'—'}</small><h2>${detail?'О жилье':e(h.title)}</h2>${detail?'':evidence(h)}<p class="copy">${e(h.description||'')}</p>${detail?roomFacts(h):publicDetails(h.details)}<strong class="list-price">${money(h.price)} за ночь по базовой цене</strong>`
}
const normalizeCity=value=>value.trim().toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ');
function results({city='',capacity=1,start,finish,home}={}){
 if((start||finish)&&(!start||!finish||start>=finish))throw Error('Выберите заезд и более поздний выезд');
 const nights=(Date.parse(finish)-Date.parse(start))/86400000;
 $('#results').innerHTML=homes.filter(h=>(!home||String(h.id)===home)&&normalizeCity(h.city).includes(normalizeCity(city))&&h.capacity>=+capacity&&(!start||(start>=(h.today||Stayra.TODAY)&&!boundaryIssue(h,start,finish)&&nights>=minFor(h,start,finish)&&!full(h,start,finish,capacity)))).map(h=>`<article class="panel">${info(h)}${comments(h)}${offer(h,start,finish,capacity,nights)}<details><summary>Посмотреть календарь</summary>${monthWidget(h)}</details><a href="/hub?home=${Number(h.id)}&amp;ask=1#catalog">Написать хозяину</a></article>`).join('')||
 '<article class="panel"><h2>'+(homes.length?'Нет подходящих вариантов':'Пока нет опубликованных объектов')+'</h2><p>Здесь появится жильё после модерации.</p></article>'
}
function termsBlock(d={},version){
 const lines=[];
 if(d.arrival&&d.departure)lines.push('Заезд с '+d.arrival+' · выезд до '+d.departure+' по местному времени');
 if(d.minNights)lines.push('Минимальный срок · '+counted(+d.minNights,'ночь','ночи','ночей'));
 if(d.pets)lines.push('С питомцами · '+({unknown:'уточните у хозяина',yes:'можно',no:'нельзя'})[d.pets]);
 if(d.age!=null)lines.push(+d.age?'Возраст гостя при оформлении — от '+Number(d.age)+' лет':'Дополнительных возрастных ограничений нет');
 if(d.quiet)lines.push('Тихие часы — '+d.quiet);
 if(d.smoking)lines.push('Курение — '+({no:'запрещено',outside:'только на улице',yes:'разрешено'})[d.smoking]);
 if(d.deposit!=null)lines.push(!+d.deposit?'Без залога':(!d.receiver||d.refundHours==null)?'Укажите получателя и срок возврата залога':'Возвратный залог — '+money(d.deposit)+'. Принимает '+(d.receiver==='agent'?'представитель':'хозяин')+' при заезде. Возврат '+(+d.refundHours?'в течение '+Number(d.refundHours)+' ч после выезда':'при выезде')+'. В стоимость проживания не входит.');
 if(d.cancelPolicy==='free-v1')lines.push('Отмена · версия 1. До дня заезда по местному времени штраф 0 ₽.');
 return lines.map(line=>'<p>'+e(line)+'</p>').join('')+englishTerms(d,version)
}
const weekdays=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const forbidden=(d,key,day)=>d?.[key]?.includes(String(new Date(day+'T00:00:00Z').getUTCDay()||7));
function full(h,a,b,people=1){
 const periods=h.periods.filter(p=>a<p.finish&&b>p.start);
 if(!h.details?.units)return periods.length>0;
 if(periods.some(p=>!+p.unit))return true;
 return !h.details.units.some((cap,i)=>cap>=+people&&!periods.some(p=>+p.unit===i+1))
}
function boundaryIssue(h,a,b){
 if(forbidden(h.details,'noArrival',a))return 'В этот день недели нет заезда.';
 if(forbidden(h.details,'noDeparture',b))return 'В этот день недели нет выезда.';
 return '';
}
function weekRule(d,key,title){
 return '<fieldset class="comforts weekday"><legend>'+title+'</legend>'+weekdays.map((day,i)=>
 '<label><input type="checkbox" name="'+key+'" value="'+(i+1)+'" '+(d[key]?.includes(String(i+1))?'checked':'')+'>'+day+'</label>').join('')+'</fieldset>'
}
function nextDates(h,a,b,n,guests){
 const fallback='<p>Выберите доступные даты и число гостей.</p>';
 if(n>90)return '<p>Для одной заявки можно выбрать до 90 ночей. Сократите срок поездки.</p>';
 if(a&&b&&n<=0)return '<p>Выезд должен быть позже заезда.</p>';
 if(a&&b&&n>0&&n<minFor(h,a,b))return '<p>По выбранным датам минимум ночей — '+minFor(h,a,b)+'. Применяется самый длинный срок из совпавших правил.</p>';
 if(!Number.isInteger(n)||n<(h.minNights||1)||n>90||a<h.today||!/^\d{4}-\d{2}-\d{2}$/.test(a)||!/^\d{4}-\d{2}-\d{2}$/.test(b)||!Number.isInteger(+guests)||+guests<1||+guests>h.capacity)return fallback;
 const shift=(day,by)=>new Date(Date.parse(day)+86400000*by).toISOString().slice(0,10);
 if(shift(a,0)!==a||shift(b,0)!==b)return fallback;
 const why=boundaryIssue(h,a,b)||'Эти даты заняты.';
 const watch=boundaryIssue(h,a,b)?'':'<section data-watch-slot></section>';
 let start,finish;
 for(let offset=1;offset<=90;offset++){
  const x=shift(a,offset),y=shift(x,n);
  if(y>shift(h.today,1100))break;
  if(n<minFor(h,x,y)||boundaryIssue(h,x,y)||full(h,x,y,guests))continue;
  start=x;finish=y;break
 }
 if(!start)return '<p>'+why+' В следующие 90 дней нет заезда на такой же срок. Измените длительность поездки.</p>'+watch;
 let total=0;
 for(let i=0;i<n;i++)total+=Number(h.rates?.[shift(start,i)]??h.price)+extraFor(h,guests);
 total=stayPrice(total,stayPercent(h,n));
 return '<div class="offer" role="status"><p>'+why+' Ближайший свободный период на тот же срок</p><strong>'+shortDate(start)+' — '+shortDate(finish)+'</strong><p>'+money(total)+' за весь срок · гостей — '+Number(guests)+'</p><button class="primary" data-next-stay="'+start+'" data-end="'+finish+'">Выбрать эти даты</button></div>'+watch;
}
function neighborhood(h){
 const point=h.details?.point;
 const valid=Array.isArray(point)&&point.length===2&&point.every(Number.isFinite)&&Math.abs(point[0])<=85&&Math.abs(point[1])<=180;
 const city=h.city.trim();
 const cities=new Map([['Москва','moscow'],['Казань','kazan'],['Сочи','sochi'],['Санкт-Петербург','saint-petersburg'],['Нижний Новгород','nizhny-novgorod'],['Калининград','kaliningrad']]);
 const slug=cities.get(city);
 const link=(url,label,notice)=>'<a class="textlink" data-outside="'+e(notice)+'" target="_blank" rel="noopener noreferrer" href="'+e(url)+'">'+label+' ↗</a>';
 let region='<p>Хозяин пока не указал ориентир. Панорама недоступна.</p>';
 if(valid){
  const [lat,lon]=point.map(v=>v.toFixed(2));
  region='<p>'+link('https://yandex.ru/maps/?ll='+lon+'%2C'+lat+'&z=14','Открыть район в Яндекс Картах','Яндекс Карты получат примерные координаты района.')+' · '+link('https://2gis.ru/?m='+lon+'%2C'+lat+'%2F14','Район в 2ГИС','2ГИС получит примерные координаты района.')+'</p><small>Показан район без точного адреса. Панорама улицы может отсутствовать. Проверьте слой панорам на карте.</small>';
 }
 const date=new Intl.DateTimeFormat('ru-RU',{timeZone:zones[h.details?.zone]?h.details.zone:'Europe/Moscow',day:'numeric',month:'long'}).format(new Date());
 const weather=slug?'<p>'+link('https://yandex.ru/pogoda/ru/'+slug,'Почасовой прогноз на сегодня, '+date,'Яндекс Погода получит название города.')+'</p><small>Прогноз по городу на сегодня. Местное время и обновления показаны в Яндекс Погоде. Даты поездки не передаются.</small>':'<p>Для этого города нет прямой ссылки на прогноз. '+link('https://yandex.ru/pogoda/','Выбрать город в Яндекс Погоде','Откроется Яндекс Погода без данных о жилье.')+'</p>';
 return '<section class="neighborhood"><h3>Район и погода · '+e(city)+'</h3><p>'+e([h.details?.district,h.details?.region,city].filter(Boolean).join(' · '))+'</p>'+region+weather+'</section>'
}
box.addEventListener('click',ev=>{
 const a=ev.target.closest('a[data-outside]');
 if(a&&!confirm(a.dataset.outside+' Открыть в новой вкладке?'))ev.preventDefault()
});
async function similarHomes(h,q,section){
 const key=epoch;
 const fields={similar:String(h.id),people:q.get('people')||'1'};
 for(const k of ['start','finish','kind','low','high','pets','rooms','beds','bedCount','children','region','district','bbox',...Object.keys(comforts)])
  if(q.get(k))fields[k]=q.get(k);
 const dated=!!fields.start;
 if(dated!==!!fields.finish)return;
 section.hidden=false;section.textContent='Подбираем похожее жильё…';
 try{
  const result=await call('search',fields);
  if(key!==epoch||!section.isConnected)return;
  const seen=new Set([Number(h.id)]);
  const items=result.homes.filter(x=>{
   if(x.city!==h.city||x.kind!==h.kind||seen.has(+x.id)||x.status&&x.status!=='live'||+x.capacity<+fields.people)return false;
   seen.add(+x.id);return true
  });
  if(!items.length){section.remove();return}
  section.innerHTML='<h2>Похожее жильё · '+(items.some(x=>x.city!==h.city)?'разные города':e(h.city))+'</h2><p>'+
   (dated?shortDate(fields.start)+' — '+shortDate(fields.finish):'Базовая цена без выбора дат')+' · гостей — '+Number(fields.people)+'</p><div class="similar-grid"></div>';
  for(const item of items){
   const url=publicTrip(item,q);
   for(const k of ['kids','children','pets','animal'])if(q.has(k))url.set(k,q.get(k));
   const card=document.createElement('article');
   card.className='panel';
   card.innerHTML=gallery(item)+'<small>'+e(item.city)+'</small><h3><a href="/hub?'+e(url.toString())+'#catalog">'+e(item.title)+'</a></h3>'+
    '<p>'+e(item.kind)+' · до '+Number(item.capacity)+' гостей</p><strong>'+money(item.total)+(dated?' за весь срок':' за ночь')+'</strong>';
   if(item.discountPercent)card.insertAdjacentHTML('beforeend',savings(item.discountPercent,item.originalTotal,item.total));
   card.append(Saved.button(item.id));section.querySelector('.similar-grid').append(card)
  }
 }catch(err){
  if(key!==epoch||!section.isConnected)return;
  if([400,404].includes(err.status)){section.remove();return}
  section.innerHTML='<p>Не удалось загрузить похожее жильё.</p><button type="button">Повторить подбор</button>';
  section.querySelector('button').onclick=()=>similarHomes(h,q,section)
 }
}
const sleepTypes={single:'Односпальные кровати',double:'Двуспальные кровати',sofa:'Диваны',bunk:'Двухъярусные кровати',mixed:'Разные кровати'};
function sleepingRow(room,i){
 return '<div class="fields"><label>Комната '+(i+1)+'<select data-bed>'+Object.entries(sleepTypes).map(([v,label])=>'<option value="'+v+'" '+(v===room.type?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label>Мест<input type="number" data-places required min="1" max="50" value="'+Number(room.places||1)+'"></label></div>'
}
function roomEditor(d){
 return '<fieldset class="room-editor"><legend>Планировка</legend><label><input type="checkbox" data-plan '+(d.roomPlan?.length?'checked':'')+'> Указать кровати по комнатам</label><div data-rows>'+(d.roomPlan||[]).map(sleepingRow).join('')+'</div><small>Сумма мест по комнатам должна совпадать с числом спальных мест.</small></fieldset>'
}
box.addEventListener('change',ev=>{
 const f=ev.target.closest('form[data-action=edit]');
 if(!f||!ev.target.matches('[data-plan],[name=rooms]'))return;
 const rows=f.querySelector('[data-rows]'),n=f.querySelector('[data-plan]').checked?Math.min(50,Math.max(1,+f.elements.rooms.value)):0;
 while(rows.children.length>n)rows.lastElementChild.remove();
 for(let i=rows.children.length;i<n;i++)rows.insertAdjacentHTML('beforeend',sleepingRow({},i))
});
function publicTrip(h,q){return Prostoria.share(h.id,q)}
const tripPanelObserver=new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(!entry.target.isConnected){tripPanelObserver.unobserve(entry.target);continue}
  entry.target.closest('.detail-grid')?.querySelector('.trip-total')?.toggleAttribute('hidden',entry.isIntersecting)
 }
},{rootMargin:'-70px 0px -90px'});
function tripTools(h,q,invalid){
 const share=$('#share-trip'),message=$('#share-info');
 const point=h.details?.point;
 if(Array.isArray(point)&&point.length===2&&point.every(Number.isFinite)){
  const locate=document.createElement('button'),note=document.createElement('p');
  locate.type='button';locate.textContent='Расстояние от меня';note.role='status';
  note.textContent='Ориентир хозяина · примерно '+point.map(x=>x.toFixed(2)).join(', ')+'. Точный адрес скрыт.';
  box.querySelector('.neighborhood').append(locate,note);
  locate.onclick=()=>{
   const fallback=()=>{note.textContent='Не удалось определить местоположение. Ориентир хозяина · '+point.join(', ');locate.disabled=false};
   if(!navigator.geolocation)return fallback();
   locate.disabled=true;note.textContent='Определяем расстояние…';
   navigator.geolocation.getCurrentPosition(({coords:c})=>{
    const rad=Math.PI/180;
    const a=Math.sin((point[0]-c.latitude)*rad/2)**2+Math.cos(c.latitude*rad)*Math.cos(point[0]*rad)*Math.sin((point[1]-c.longitude)*rad/2)**2;
    const km=12742*Math.asin(Math.sqrt(Math.min(1,a)));
    note.textContent=(km<1?'Менее 1': 'Около '+Math.round(km))+' км по прямой от местоположения устройства до примерной точки хозяина. Расчёт на устройстве.';
    locate.disabled=false
   },fallback,{timeout:8000,maximumAge:60000})
  }
 }
 const safe=publicTrip(h,q);
 const modal=box.querySelector('.share-room'),include=modal.querySelector('input[type=checkbox]');
 modal.querySelector('.close-share').onclick=()=>modal.close();
 const copy=modal.querySelector('.copy-link'),urlField=modal.querySelector('[readonly]');
 const quote=invalid?null:quotes.get(+h.id);
 const period=quote?shortDate(quote.start)+' — '+shortDate(quote.finish)+' · '+counted(+quote.people,'гость','гостя','гостей'):'';
 modal.querySelector('h2').textContent=h.title;
 modal.querySelector('small').textContent=period;
 const clean=document.querySelector('meta[name="listing-id"]')?.content===String(h.id);
 function refreshLink(){
  const url=new URL(clean?'/home-'+h.id:'/hub',location.origin);
  if(!clean){url.searchParams.set('home',h.id);url.hash='catalog'}
  if(include.checked&&quote&&quotes.get(+h.id)===quote){
   for(const k of ['start','finish','people'])url.searchParams.set(k,quote[k]);
  }
  urlField.value=url.href;
  message.textContent='';
  copy.textContent='Скопировать ссылку';
 }
 share.onclick=()=>{
  include.checked=false;
  include.closest('label').hidden=!quote||quotes.get(+h.id)!==quote;
  refreshLink();modal.showModal()
 };
 include.onchange=refreshLink;
 urlField.onclick=()=>urlField.select();
 copy.onclick=async()=>{
  const text=urlField.value;
  try{
   await navigator.clipboard.writeText(text);
   if(text===urlField.value&&modal.open){message.textContent='Ссылка скопирована';copy.textContent='Скопировать ещё раз'}
  }catch{
   urlField.focus();urlField.select();message.textContent='Скопируйте выделенную ссылку вручную.'
  }
 };
 if(period){
  const info=document.createElement('span');
  info.className='room-period';
  info.textContent=period+' · '+money(quote.total)+' за весь срок';
  share.before(info)
 }
 const ask=$('#ask-host');
 const context=document.createElement('p');context.textContent=h.title+' · '+h.city;ask.querySelector('summary').after(context);
 const link=new URLSearchParams(safe);
 for(const k of ['kids','animal'])if(q.has(k))link.set(k,q.get(k));
 link.set('ask','1');link.set('city',h.city);
 ask.querySelector('a').href='/account?'+link;
 if(q.get('ask')==='1'){ask.open=true;ask.scrollIntoView({block:'center'})}
 if(!invalid){
  const button=document.createElement('button');button.type='button';button.className='trip-total';
  button.textContent=money(quotes.get(+h.id).total)+' за весь срок · К расчёту';
  button.onclick=()=>{
   const summary=$('#summary');summary.tabIndex=-1;
   summary.focus({preventScroll:true});summary.scrollIntoView({block:'start'})
  };
  box.querySelector('.detail-grid').append(button)
 }else if(!q.get('start')&&!q.get('finish')){
  const jump=document.createElement('button');
  jump.type='button';jump.className='trip-total select-dates';
  jump.textContent=money(h.price)+' за ночь · Выбрать даты';
  jump.onclick=()=>{
   const date=box.querySelector('[data-action=reprice] [name=start]');
   date.focus({preventScroll:true});date.scrollIntoView({block:'center'})
  };
  box.querySelector('.detail-grid').append(jump)
 }
 tripPanelObserver.disconnect();
 tripPanelObserver.observe(box.querySelector('.detail-grid>aside'))
}
function connectHost(state){
 const ask=$('#ask-host');if(!ask)return;
 const t=state.threads?.find(x=>+x.home===+ask.dataset.id&&x.partner==='Хозяин');
 const link=ask.querySelector('a');
 if(t){link.href='#messages/'+Number(t.id);link.textContent='Открыть переписку';return}
 link.hidden=true;ask.querySelector('form').hidden=false
}
function guestDate(b){
 const month=b.closest('.month'),h=calendars.get(+month.dataset.key),f=box.querySelector('[data-action=reprice]');
 if(!f)return;const a=f.elements.start,z=f.elements.finish,d=b.dataset.guestDay;
 if(!a.value||z.value||d<=a.value){a.value=d;z.value='';a.dispatchEvent(new Event('input',{bubbles:true}));month.querySelector('[data-guest-day="'+d+'"]')?.focus();return}
 z.value=d;z.dispatchEvent(new Event('input',{bubbles:true}));f.requestSubmit()
}

function previewStay(h,edit){
 const {start,finish,people}=edit.elements,a=start.value,b=finish.value,g=Number(people.value);
 const nights=(finish.valueAsNumber-start.valueAsNumber)/86400000;
 if(!people.validity.valid)return '<p>Выберите от 1 до '+Number(h.capacity)+' гостей.</p>';
 if(!a||!b)return '<p>'+(!a?'Выберите дату заезда.':'Выберите дату выезда.')+' Минимум ночей — '+(h.minNights||1)+', максимум — 90.</p>';
 if(a<h.today||nights<=0||nights>90||nights<minFor(h,a,b)||boundaryIssue(h,a,b)||full(h,a,b,g))return nextDates(h,a,b,nights,g);
 let gross=0;
 for(let i=0;i<nights;i++){
  const day=new Date(start.valueAsNumber+86400000*i).toISOString().slice(0,10);
  gross+=Number(h.rates?.[day]??h.price)+extraFor(h,g)
 }
 return '<p>Предварительно за '+counted(nights,'ночь','ночи','ночей')+' — <strong>'+money(stayPrice(gross,stayPercent(h,nights)))+'</strong>. Проверьте даты перед бронированием.</p>'
}
function listing(h,q){window.renderProperty(h,q,{previewStay,box,$,e,minFor,boundaryIssue,full,field,nextDates,offer,info,neighborhood,comments,housingReport,monthWidget,form,area,zones,tripTools,photoLoader,loadImage,similarHomes,quotes});photoTabs();window.pathStats?.open(h?.id)}
function catalog(){
 box.innerHTML='<section class="panel">'+form('filter',null,'<div class="fields">'+field('Город','city','','text','placeholder="Вся Россия"')+field('Гости','capacity',1,'number','required min="1" max="50"')+'</div>'+range(''),'Найти жильё',true)+'</section><p>Выберите даты для расчёта стоимости и отправки заявки. Не переводите предоплату напрямую.</p><div class="grid-hub" id="results"></div>';
 const query=routeQuery();
 if(query.has('home'))return listing(homes.find(h=>String(h.id)===query.get('home')),query);
 const fields=box.querySelector('form').elements;
 for(const key of ['start','finish','city','capacity']){
   const value=query.get(key==='capacity'?'people':key);
   if(value)fields[key].value=value;
 }
 if(!fields.city.form.checkValidity())return tell('Проверьте даты и число гостей',true);
 results({...Object.fromEntries(new FormData(fields.city.form)),home:query.get('home')})
}
const comforts={wifi:'Wi-Fi',kitchen:'Кухня',parking:'Парковка',ac:'Кондиционер',lift:'Лифт',washer:'Стиральная машина'};
const petLabels={unknown:'Нужно уточнить',yes:'Можно',no:'Нельзя'};
function publicDetails(d={},version){
 const lines=[
 ...(d.roomPlan||[]).map((r,i)=>'Комната '+(i+1)+' · '+sleepTypes[r.type]+' · мест '+r.places),
 ...[['noArrival','Без заезда'],['noDeparture','Без выезда']].map(([key,title])=>d[key]?.length&&title+' — '+d[key].map(x=>weekdays[x-1]).join(', ')),
 d.units?.length&&'Номеров — '+d.units.length+' · цена за один номер',
 d.perExtra&&'В базовой цене гостей · '+d.included+'. Каждый следующий гость, включая детей, — '+money(d.perExtra)+' за ночь до скидки',
 ...(d.specialNights||[]).map(x=>shortDate(x.start)+' — '+shortDate(x.end)+' (до выезда) · минимум ночей '+Number(x.min)),
 d.longStay&&'Скидка '+d.longStay.percent+'% от '+d.longStay.nights+' ночей',
 d.zone&&zones[d.zone],d.rooms&&'Комнат — '+d.rooms,d.areaM2&&d.areaM2+' м²',d.bedCount&&'Кроватей — '+d.bedCount,d.beds&&'Спальных мест — '+d.beds,
 d.children&&'С детьми — '+petLabels[d.children],
 ...(d.amenities||[]).map(k=>comforts[k])
 ].filter(Boolean);
 return (lines.length?'<p>'+e(lines.join(' · '))+'</p>':'') +termsBlock(d,version)+(d.rules?'<p class="copy">'+e(d.rules)+'</p>':'')
}
const zones={'Europe/Moscow':'Москва · UTC+3','Europe/Kaliningrad':'Калининград · UTC+2','Europe/Samara':'Самара · UTC+4','Asia/Yekaterinburg':'Екатеринбург · UTC+5','Asia/Omsk':'Омск · UTC+6','Asia/Krasnoyarsk':'Красноярск · UTC+7','Asia/Irkutsk':'Иркутск · UTC+8','Asia/Yakutsk':'Якутск · UTC+9','Asia/Vladivostok':'Владивосток · UTC+10','Asia/Magadan':'Магадан · UTC+11','Asia/Kamchatka':'Камчатка · UTC+12'};
document.addEventListener('visibilitychange',()=>{if(document.hidden)document.querySelectorAll('.home-wizard').forEach(f=>f.retryDraft?.())});
addEventListener('online',()=>document.querySelectorAll('.home-wizard').forEach(f=>f.retryDraft?.()));
function setupEditor(f,w){
 const {home,version}=f.dataset;
 const item=w.mine.find(h=>h.id==home)||{},h={...item,...item.proposal};
 const names=['Жильё','Описание и цена','Правила','Адрес','Фото и показ'];
 const pages=names.map(()=>document.createElement('section'));
 const nav=document.createElement('div');nav.className='wizard-tabs';
 const submit=f.lastElementChild;
 let index=0;
 for(const node of f.querySelectorAll(':scope > *')){
  if(node===submit)continue;
  if(node.querySelector('[name=capacity]'))index=1;
  if(node.textContent==='Правила проживания')index=2;
  if(node.textContent==='Только для хозяина')index=3;
  pages[index].append(node)
 }
 const tools=document.createElement('div');tools.className='line';
 const state=document.createElement('small');state.setAttribute('role','status');
 const check=document.createElement('details');check.className='quality';
 const make=(parent,label,fn)=>{
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b
 };
 f.replaceChildren(nav,check,...pages,tools,state,submit);
 f.classList.add('home-wizard');
 // Keep positional draft keys stable when moving the property type.
 const kind=f.elements.kind;
 pages[0].querySelector('h3').after(kind.closest('label'));
 const stepInputs=()=>{
  const keys=[...f.querySelectorAll('input,textarea,select')].filter(x=>x!==kind&&!x.hasAttribute('data-helper'));
  keys.splice(keys.indexOf(f.elements.district)+1,0,kind);
  return keys.sort((a,b)=>Number(!!a.closest('.special-days'))-Number(!!b.closest('.special-days')));
 };
 const draft=w.editNotes?.find(x=>+x.home===+home&&+x.version===+version);
 if(draft){
  try{
   const values=JSON.parse(draft.inputs);
   if(Array.isArray(values)){
    const restore=()=>{
     for(const [key,val] of values){
      const input=stepInputs()[key];
      if(!input||typeof val!=='string')continue;
      if(input.type==='checkbox')input.checked=val==='1';else input.value=val
     }
    };
    restore();f.querySelector('[data-plan]').dispatchEvent(new Event('change',{bubbles:true}));restore()
   }
  }catch{}
 }
 const parts=document.createElement('details');
 parts.innerHTML='<summary>Собрать точный адрес</summary><p>Только для закрытого раздела. Ввод здесь временный. Перенесите адрес в поле ниже перед сохранением.</p><div class="fields">'+['Улица','Дом и корпус','Квартира'].map(t=>'<label>'+t+'<input data-helper maxlength="80" autocomplete="off"></label>').join('')+'</div>';
 f.elements.address.closest('label').before(parts);
 const [street,house,flat]=parts.querySelectorAll('input');
 make(parts,'Заменить поле «Точный адрес»',()=>{
  for(const x of [street,house])if(!x.value.trim()){x.focus();return}
  const address=f.elements.address;
  address.value=[street.value.trim(),'д. '+house.value.trim(),flat.disabled||!flat.value.trim()?'':'кв. '+flat.value.trim()].filter(Boolean).join(', ');
  address.dispatchEvent(new Event('input',{bubbles:true}));address.focus()
 });
 const adapt=()=>{
  const separate=kind.value==='Дом';
  flat.disabled=flat.closest('label').hidden=separate;
  const lift=f.querySelector('[value="lift"]');
  lift.disabled=lift.closest('label').hidden=separate;
  f.querySelector('.unit-config').hidden=kind.value!=='Отель'
 };
 adapt();kind.addEventListener('change',adapt);
 const locate=make(pages[0],'Указать район на карте',async()=>{
  locate.disabled=true;
  try{
   if(!window.L)await new Promise((ok,fail)=>{
    const css=document.createElement('link'),lib=document.createElement('script');
    css.rel='stylesheet';css.href='/vendor/leaflet.css';lib.src='/vendor/leaflet.js';
    lib.onload=ok;lib.onerror=fail;document.head.append(css,lib)
   });
   const box=document.createElement('div'),hint=document.createElement('p');
   box.style.cssText='height:280px;isolation:isolate;width:100%';
   hint.textContent='Выберите ориентир рядом с домом. Можно также ввести координаты выше.';
   locate.after(hint,box);
   const {mapLat:lat,mapLon:lon}=f.elements;
   const point=[lat,lon].map(x=>Number(x.value.replace(',','.')));
   const set=lat.value&&lon.value&&Math.abs(point[0])<85&&Math.abs(point[1])<=180;
   const map=L.map(box,{scrollWheelZoom:false}).setView(set?point:[56,85],set?13:3);
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:17,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).on('tileerror',()=>hint.textContent='Часть карты недоступна. Координаты можно ввести вручную.').addTo(map);
   const dot=L.circleMarker(set?point:[0,0],{radius:9});
   for(const input of [lat,lon])input.addEventListener('input',e=>{if(e.isTrusted){dot.remove();hint.textContent='Указаны координаты вручную'}});
   const resize=new ResizeObserver(()=>{if(box.isConnected)map.invalidateSize();else resize.disconnect()});resize.observe(box);
   if(set)dot.addTo(map);
   map.on('click',({latlng})=>{
    lat.value=latlng.lat.toFixed(2);lon.value=latlng.wrap().lng.toFixed(2);
    dot.setLatLng([+lat.value,+lon.value]).addTo(map);
    hint.textContent='Ориентир для гостей · '+lat.value+', '+lon.value;
    lat.dispatchEvent(new Event('input',{bubbles:true}))
   });
   locate.hidden=true
  }catch{locate.disabled=false;locate.textContent='Повторить загрузку карты'}
 });
 const quality=()=>{
  for(const key of ['longNights','longPercent'])f.elements[key].required=!!(f.elements.longNights.value||f.elements.longPercent.value);
  for(const key of ['receiver','refundHours'])f.elements[key].required=+f.elements.deposit.value>0;
  for(const keys of [['included','perExtra'],['specialStart1','specialEnd1','specialMin1'],['specialStart2','specialEnd2','specialMin2']]){
   const used=keys.some(k=>f.elements[k].value);
   for(const k of keys)f.elements[k].required=used
  }
  f.elements.included.max=Math.max(0,+f.elements.capacity.value-1);
  for(const x of [f.elements.title,f.elements.description,f.elements.rules]){
   if(x)x.setCustomValidity(/@\w|(?:\+7|\b8)(?:[\s()–-]*\d){10}\b|(?:t\.me|wa\.me)\/|(?:переведите|оплатите|перевод|предоплата).{0,24}(?:карт|сбп|счёт)/iu.test(x.value)?'Уберите контакты и инструкции по оплате из открытого текста':'')
  }
  const bad=[...f.elements].filter(x=>x.willValidate&&!x.validity.valid);
  const optional=['region','district','areaM2','bedCount'].map(k=>f.elements[k]).filter(x=>x&&!x.value&&!bad.includes(x));
  check.innerHTML='<summary>Обязательные поля · '+bad.length+' &nbsp; Советы · '+optional.length+'</summary>';
  for(const [list,title] of [[bad,'Исправьте перед сохранением'],[optional,'Можно дополнить']]){
   if(!list.length)continue;
   const p=document.createElement('p');p.textContent=title;check.append(p);
   for(const input of list)make(check,input.closest('label')?.firstChild?.textContent?.trim()||input.name,()=>jump(input))
  }
 };
 function jump(input){
  show(pages.findIndex(p=>p.contains(input)));
  for(let d=input.closest('details');d;d=d.parentElement?.closest('details'))d.open=true;
  input.focus()
 }
 function show(i){
  index=Math.max(0,Math.min(4,i));
  pages.forEach((p,k)=>{p.hidden=k!==index;nav.children[k].setAttribute('aria-pressed',String(k===index))});
  prev.disabled=index===0;next.hidden=index===4;
  if(index===4){
   const values=new FormData(f),data=Object.fromEntries(values);
   const preview=pages[4];
   preview.innerHTML='<h3>Как увидит гость</h3><small>Предпросмотр · только для вас</small>'+info({photos:h.photos,title:data.title,description:data.description,city:data.city,price:+data.price,kind:data.kind,capacity:data.capacity,details:{included:+data.included,perExtra:+data.perExtra,specialNights:[1,2].map(i=>({start:data['specialStart'+i],end:data['specialEnd'+i],min:+data['specialMin'+i]})).filter(x=>x.start&&x.end&&x.min),arrival:data.arrival,departure:data.departure,deposit:+data.deposit,receiver:data.receiver,refundHours:+data.refundHours,quiet:data.quiet,age:+data.age,smoking:data.smoking,rules:data.rules,cancelPolicy:data.cancelPolicy,pets:data.pets,children:data.children,rooms:+data.rooms,beds:+data.beds,areaM2:+data.areaM2,bedCount:+data.bedCount,minNights:+data.minNights,zone:data.zone,noArrival:values.getAll('noArrival'),noDeparture:values.getAll('noDeparture'),longStay:data.longNights&&data.longPercent?{nights:+data.longNights,percent:+data.longPercent}:null,amenities:values.getAll('amenities')}})+'<p>После сохранения откроется раздел фотографий. Объявление отправляется на проверку отдельно.</p>';
   for(const img of preview.querySelectorAll('[data-photo]'))photoLoader.observe(img)
  }
  quality()
 }
 names.forEach((name,i)=>make(nav,(i+1)+' · '+name,()=>show(i)));
 const prev=make(tools,'Назад',()=>show(index-1)),next=make(tools,'Дальше',()=>show(index+1));
 const fingerprint=note=>note?JSON.stringify([+note.version,+note.step,JSON.parse(note.inputs)]):'';
 const lookup=data=>data.editNotes?.find(x=>+x.home===+home);
 let expected=fingerprint(lookup(w)),timer,dirty=false,serial=0,finished=false;
 const guarded=async task=>{
  const run=async()=>{
   if(!f.isConnected||finished)return;
   const fresh=await call('workspace');
   const obj=fresh.mine.find(x=>+x.id===+home);
   if(!f.isConnected||finished)return;
   if((home&&Number(obj?.proposal?.version??obj?.version)!==+version)||fingerprint(lookup(fresh))!==expected)
    throw Error('Черновик изменён в другой вкладке. Ваш ввод остался здесь. Скопируйте нужные правки и обновите страницу.');
   return task()
  };
  return navigator.locks?navigator.locks.request('prostoria-editor-'+home,run):run()
 };
 f.commitEdit=data=>{
  clearTimeout(timer);
  return guarded(async()=>{
   const result=await call('edit',data);
   finished=true;dirty=false;return result
  })
 };
 const save=make(tools,'Сохранить шаг',async()=>{
  if(save.disabled||!f.isConnected||finished)return;
  clearTimeout(timer);save.disabled=true;
  const revision=serial;
  try{
   state.textContent='Сохраняем…';
   await guarded(async()=>{
    const inputs=stepInputs().map((x,i)=>[i,x.type==='checkbox'?String(+x.checked):x.value]);
    const step=String(index+1);
    await call('saveStep',{home,version,inputs,step});
    expected=JSON.stringify([+version,+step,inputs]);
    dirty=revision!==serial;
    state.textContent=dirty?'Есть новые правки':'Шаг сохранён в аккаунте. Публичная карточка не менялась.'
   })
  }catch(err){
   state.textContent=navigator.onLine?err.message:'Нет сети. Оставьте вкладку открытой, повторим при подключении.'
  }finally{save.disabled=false;if(serial!==revision&&dirty)schedule()}
 });
 function schedule(){clearTimeout(timer);timer=setTimeout(()=>save.click(),2500)}
 f.addEventListener('input',()=>{serial++;dirty=true;state.textContent='Есть несохранённые изменения';quality();schedule()});
 f.hasPendingEdits=()=>dirty;
 f.retryDraft=()=>{if(dirty)save.click()};
 for(const b of f.closest('article')?.querySelectorAll('[data-correct]')||[]){
  b.onclick=()=>{
   if(b.dataset.correct==='photos'){
    const uploads=b.closest('article').querySelector('.uploads');
    if(uploads){uploads.open=true;(uploads.querySelector('input[type=file]')||uploads.querySelector('summary'))?.focus();return}
   }
   f.closest('details').open=true;
   const input=f.elements.namedItem(b.dataset.correct);
   if(input?.focus)jump(input);else show(0)
  }
 }
 f.addEventListener('invalid',ev=>{ev.preventDefault();if(!f.querySelector('[data-invalid]')){const x=ev.target;x.dataset.invalid='1';jump(x);state.textContent=x.validationMessage;queueMicrotask(()=>delete x.dataset.invalid)}},true);
 show(draft?draft.step-1:0);
 if(draft){state.textContent='Открыт сохранённый шаг';f.closest('details').open=true}
}
function originLabel(p){
 return p.hold?'Резерв до оплаты':p.source.startsWith('stay')?'Бронь №'+Number(p.source.slice(4)):p.source==='manual'?'Закрыто вручную':p.source.startsWith('conflict')?'Конфликт импорта':'Импорт iCal'
}
function rateCheck(f,data,output){
 const days=new FormData(f).getAll('weekdays');
 if(!days.length)throw Error('Выберите дни недели');
 data.weekdays=days.join('');
 const h=calendars.get(+data.home);
 let total=0,count=0;
 const rows=[];
 if(!h||Date.parse(data.finish)-Date.parse(data.start)>366*86400000)throw Error('Проверьте диапазон до 366 ночей');
 for(let t=Date.parse(data.start);t<Date.parse(data.finish);t+=86400000){
  const day=new Date(t);
  if(!days.includes(String(day.getUTCDay()||7)))continue;
  const iso=day.toISOString().slice(0,10),special=h.rates?.[iso];
  const before=Number(special??h.price);
  count++;total+=before;
  if(output)rows.push('<div class="rule line"><span>'+shortDate(iso)+' · '+(special?'особая':'база')+'</span><b>'+money(before)+' → '+money(+data.price)+'</b></div>')
 }
 if(!count)throw Error('В этом периоде нет выбранных дней');
 const excluded=(Date.parse(data.finish)-Date.parse(data.start))/86400000-count;
 const delta=count*Number(data.price)-total;
 if(output){
  output.innerHTML='<strong>Ночей · '+count+' · '+money(total)+' → '+money(count*+data.price)+'</strong><p>Пропущено ночей · '+excluded+'. Без доплат и скидок. Брони сохранят прежнюю цену.</p><details><summary>Расчёт по ночам</summary>'+rows.join('')+'</details>';
  return
 }
 const skip=weekdays.filter((_,i)=>!days.includes(String(i+1))).join(', ');
 return confirm(data.start+' → '+data.finish+' · '+days.map(x=>weekdays[x-1]).join(', ')+'\nНочей · '+count+'\nПропущено ночей · '+excluded+(excluded?' ('+skip+')':'')+'\nДата выезда не включена.\nСумма базовых тарифов без скидки за срок · '+money(total)+' → '+money(count*+data.price)+'\nИзменение · '+(delta>0?'+':'')+money(delta)+'\nСуществующие брони сохранят цену. Применить?')
}
function editor(h={}){
 const d=h.details||{},priv=h.private||{};
 const choice=(title,name,options,current)=>'<label>'+title+'<select name="'+name+'">'+
 Object.entries(options).map(([v,label])=>'<option value="'+v+'" '+(v===current?'selected':'')+'>'+label+'</option>').join('')+'</select></label>';
 const count=(label,key,value)=>field(label,key,value,'number','required min="1" max="50"');
 const note=(label,key,value,limit)=>'<label>'+label+'<textarea name="'+key+'" maxlength="'+limit+'">'+e(value||'')+'</textarea></label>';
 return form('edit',h,
 '<h3>Об объекте</h3>'+field('Название','title',h.title,'text','required maxlength="100"')+
 '<div class="fields">'+field('Город','city',h.city,'text','required maxlength="60"')+
 field('Регион','region',d.region||'','text','maxlength="60"')+field('Район','district',d.district||'','text','maxlength="60"')+
 choice('Тип жилья','kind',{'Квартира':'Квартира','Дом':'Дом','Комната':'Комната','Отель':'Отель'},h.kind)+'</div>'+
 '<small>Район на карте · необязательно. Укажите ориентир рядом с жильём. Координаты будут округлены до сотых и видны всем.</small><div class="fields">'+field('Широта','mapLat',d.point?.[0],'text','inputmode="decimal"')+field('Долгота','mapLon',d.point?.[1],'text','inputmode="decimal"')+'</div>'+
 '<div class="fields">'+field('Кроватей','bedCount',d.bedCount??'','number','min="1" max="50"')+field('Площадь, м²','areaM2',d.areaM2??'','number','min="1" max="10000"')+'</div>'+
 '<div class="fields">'+count('Комнат','rooms',d.rooms)+count('Спальных мест','beds',d.beds)+'</div>'+
 roomEditor(d)+
 '<div class="fields">'+count('Максимум гостей','capacity',h.capacity||2)+field('Цена за ночь, ₽','price',h.price,'number','required min="1" max="9999999"')+'</div>'+
 '<details class="unit-config" '+(d.units?'open':'')+'><summary>Несколько номеров в отеле</summary><p>Одна строка на отель. Укажите вместимость каждого номера по порядку через запятую, до 30 номеров. Общая цена за один номер. В поле «Максимум гостей» укажите наибольшую вместимость.</p>'+
 field('Вместимость номеров','unitList',(d.units||[]).join(', '),'text','placeholder="2, 2, 4" maxlength="120"')+'</details>'+
 '<fieldset class="stay-plan"><legend>Длительное проживание</legend><p>Скидка применяется ко всей поездке, включая особые цены по датам. Для отключения очистите оба поля.</p><div class="fields">'+
 field('От скольких ночей','longNights',d.longStay?.nights,'number','min="2" max="90" placeholder="Например, 7"')+
 field('Скидка, %','longPercent',d.longStay?.percent,'number','min="1" max="99" placeholder="Например, 10"')+'</div></fieldset>'+
 area('Описание без контактов и точного адреса','description',1200,h.description)+
 '<fieldset class="comforts"><legend>Удобства</legend>'+Object.entries(comforts).map(([key,title])=>
 '<label><input type="checkbox" name="amenities" value="'+key+'" '+(d.amenities?.includes(key)?'checked':'')+'>'+title+'</label>').join('')+'</fieldset>'+
 specialEditor(d)+'<h3>Правила проживания</h3><div class="fields">'+field('Заезд с','arrival',d.arrival,'time')+field('Выезд до','departure',d.departure,'time')+'</div><small>Местное время объекта</small>'+
 '<p>Отметьте дни недели, когда нельзя начинать или заканчивать поездку. Уже проживающие гости могут оставаться в эти дни.</p>'+
 weekRule(d,'noArrival','Без заезда')+weekRule(d,'noDeparture','Без выезда')+
 '<div class="fields">'+choice('Часовой пояс объекта','zone',zones,d.zone)+field('Минимум ночей','minNights',d.minNights||1,'number','required min="1" max="90"')+'</div>'+
 '<div class="fields">'+field('Возраст гостя от, лет (0 — без ограничения)','age',d.age,'number','required min="0" max="99"')+field('Тихие часы или «нет»','quiet',d.quiet,'text','required maxlength="100"')+'</div>'+
 choice('Курение','smoking',{no:'Запрещено',outside:'Только на улице',yes:'Разрешено'},d.smoking)+
 field('Залог при заезде, ₽ (0 — нет)','deposit',d.deposit,'number','required min="0" max="9999999"')+
 '<div class="fields">'+choice('Кто принимает залог','receiver',{'':'Без залога',host:'Хозяин',agent:'Представитель'},d.receiver)+field('Возврат через сколько часов после выезда (0 — сразу)','refundHours',d.refundHours,'number','min="0" max="720"')+'</div>'+
 '<label>Условия отмены<select name="cancelPolicy" required><option value="">Подтвердите условия</option><option value="free-v1" '+(d.cancelPolicy==='free-v1'?'selected':'')+'>Без штрафа до дня заезда · версия 1</option></select></label>'+
 choice('С детьми','children',petLabels,d.children||'unknown')+choice('С питомцами','pets',petLabels,d.pets)+note('Другие правила для гостей','rules',d.rules,500)+
 '<h3>Только для хозяина</h3><small>Эти сведения не попадут в объявление. Не указывайте коды замков.</small>'+
 note('Точный адрес','address',priv.address,300)+note('Порядок встречи','arrivalNote',priv.arrivalNote,300)+
 '<h3>Для подтверждённых гостей</h3><small>Покажем за сутки до заезда и до выезда. Не пишите коды замков. Изменения действуют для новых подтверждений.</small>'+
 note('Адрес для гостя','guestAddress',priv.guestAddress,300)+note('Как встретиться','guestArrival',priv.guestArrival,300),
 'Сохранить черновик',true)
}
const calendars=new Map();
function monthWidget(h,owner=false){
 calendars.set(+h.id,h);
 return '<div class="month" data-key="'+Number(h.id)+'" data-owner="'+Number(owner)+'"></div>'
}
function drawMonth(el,move=0){
 let month=Number(el.dataset.month||0)+move;
 if(el.dataset.owner==='0'&&!el.hasAttribute('data-month')){
  const date=box.querySelector('[data-action=reprice] [name=start]')?.value;
  const now=calendars.get(+el.dataset.key).today||Stayra.TODAY;
  if(date)month=Math.min(36,Math.max(0,(+date.slice(0,4)- +now.slice(0,4))*12+Number(date.slice(5,7))-Number(now.slice(5,7))))
 }
 el.dataset.month=month;
 const item=calendars.get(+el.dataset.key),today=item.today||Stayra.TODAY;
 const first=new Date(today+'T00:00:00Z');
 first.setUTCDate(1);first.setUTCMonth(first.getUTCMonth()+month);
 const title=first.toLocaleDateString('ru',{month:'long',year:'numeric',timeZone:'UTC'});
 const periods=item.periods||[], owner=el.dataset.owner==='1';
 const form=owner?el.parentElement.querySelector('[data-action=block]'):box.querySelector('[data-action=reprice]');
 const start=form?.elements.start.value,finish=form?.elements.finish.value;
 const guests=owner?1:Number(form?.elements.people?.value??1);
 const groupOK=Number.isInteger(guests)&&guests>=1&&guests<=item.capacity;
 const surcharge=!owner&&groupOK?extraFor(item,guests):0;
 let html='<div class="month-head"><button type="button" aria-label="Предыдущий месяц" data-move="-1" '+(month<=0?'disabled':'')+'>‹</button><strong aria-live="polite">'+title+'</strong><button type="button" aria-label="Следующий месяц" data-move="1" '+(month>=36?'disabled':'')+'>›</button></div><div class="days">';
 for(const label of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'])html+='<small>'+label+'</small>';
 html+='<span></span>'.repeat((first.getUTCDay()+6)%7);
 const key=first.getUTCMonth();
 while(first.getUTCMonth()===key){
  const day=first.toISOString().slice(0,10),num=first.getUTCDate();
  const taken=full(item,day,new Date(Date.parse(day)+86400000).toISOString().slice(0,10),groupOK?guests:1);
  const picked=start&&day>=start&&(finish?day<finish:day===start);
  const sources=owner?periods.filter(p=>p.start<=day&&p.finish>day):[];
  const cls=(taken?'taken':picked?'picked':'')+(sources.length?' mark-'+(sources.some(p=>p.hold)?'hold':sources.some(p=>p.source.startsWith('stay'))?'stay':sources[0].source==='manual'?'manual':'feed'):'');
  const price=Number(item.rates?.[day]??item.price)+surcharge;
  const restriction=[forbidden(item.details,'noArrival',day)&&'без заезда',forbidden(item.details,'noDeparture',day)&&'без выезда'].filter(Boolean).join(', ');
  const special=owner&&item.rates?.[day]!=null;
  const cell=num+(special?'<small aria-hidden="true">◆</small>':'')+(restriction?'<small class="boundary" title="'+restriction+'">•</small>':'')+(!taken&&day>=today?'<small class="night-price">'+price+'</small>':'');
  const spokenDate=new Date(day+'T00:00:00Z').toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const label=spokenDate+(owner?(special?' · особая цена':' · базовая цена'):'')+(day===start?' · заезд':'')+(day===finish?' · выезд':'')+' · '+money(price)+(sources.length?' · '+sources.map(originLabel).join(', '):'')+(taken?' занято':picked?' выбрано':' свободно')+(restriction?' · '+restriction:'');
  const endOnly=start&&!finish&&day>start;
  const leaving=!owner&&endOnly;
  const nights=leaving?(Date.parse(day)-Date.parse(start))/86400000:0;
  let reason='';
  if(!owner){
   if(day<today)reason='Эта дата уже прошла.';
   else if(!groupOK)reason='Проверьте число гостей. Максимум — '+item.capacity+'.';
   else if(leaving){
    const min=minFor(item,start,day);
    reason=nights<min?'Минимум ночей — '+min+'.':nights>90?'Максимум 90 ночей.':boundaryIssue(item,start,day)||
     (full(item,start,day,guests)?'Не все ночи доступны для вашей группы. Выберите другой срок.':'');
   }else if(taken)reason='Ночь недоступна для вашей группы.';
   else if(forbidden(item.details,'noArrival',day))reason='В этот день нет заезда.';
  }
  const allowed=!owner&&!reason;
  const only=leaving&&allowed&&(taken||forbidden(item.details,'noArrival',day));
  const departure=day===finish&&start&&finish>start;
  const edge=day===start?' arrival':departure?' departure':'';
  html+=owner?'<button type="button" data-day="'+day+'" class="'+cls+'" aria-label="'+label+'" '+(day<today?'disabled':'')+'>'+cell+'</button>':!form?'<span class="'+cls+'" aria-label="'+label+'">'+cell+'</span>':'<button type="button" data-guest-day="'+day+'" class="'+((only?'checkout':cls)+edge)+'" data-reason="'+e(reason)+'" aria-label="'+e((reason?spokenDate:departure?spokenDate+' · выбранный выезд':only?spokenDate+' · только выезд':label)+(reason?' · '+reason:''))+'" '+(allowed?'':'aria-disabled="true"')+'>'+ (only||departure?num+'<small>Выезд</small>':cell)+'</button>';
  first.setUTCDate(num+1)
 }
 const limitText=[['noArrival','без заезда'],['noDeparture','без выезда']].map(([k,t])=>item.details?.[k]?.length?t+' — '+item.details[k].map(x=>weekdays[x-1]).join(', '):'').filter(Boolean).join('. ');
 el.innerHTML=html+'</div>'+(limitText?'<p>• '+limitText+'</p>':'')+'<small>Зачёркнутые ночи заняты. '+(owner?(start&&!finish?'Укажите дату выезда.':'Выберите заезд и выезд.'):'Минимум ночей — '+(item.minNights||1)+'. Мгновенная бронь доступна только на открытые хозяином ночи. '+(start&&!finish?'Выберите выезд.':'Выберите заезд.'))+'</small>'
 if(owner&&start){
  const hint=document.createElement('p');hint.setAttribute('role','status');
  hint.textContent=finish&&finish>start?'Закрытие · '+start+' → '+finish+' · ночей '+((Date.parse(finish)-Date.parse(start))/86400000)+'. Выезд останется свободным для нового заезда при отсутствии других ограничений.':'Начало · '+start+'. Выберите конец периода.';
  el.append(hint)
 }
 if(!owner&&form){
  const summary=el.lastElementChild;
  summary.textContent='Цена за ночь в ₽ до скидки за срок'+(surcharge?' с доплатой за гостей':'')+'. Зачёркнутые ночи недоступны. Мгновенная бронь доступна только на открытые хозяином ночи.';
  const prompt=document.createElement('div');
  prompt.className='date-guide';
  const notice=document.createElement('span');
  notice.setAttribute('role','status');
  notice.textContent=!groupOK?'Проверьте число гостей.':!start?'Выберите заезд · минимум ночей — '+(item.minNights||1):
   !finish?'Заезд '+shortDate(start)+' · выберите выезд':shortDate(start)+' — '+shortDate(finish);
  prompt.append(notice);
  if(start||finish){
   const reset=document.createElement('button');
   reset.type='button';reset.textContent='Сбросить даты';
   reset.onclick=()=>{
    form.elements.start.value=form.elements.finish.value='';
    form.elements.start.dispatchEvent(new Event('input',{bubbles:true}));
    drawMonth(el);
    el.querySelector('[data-guest-day]:not([aria-disabled])')?.focus({preventScroll:true});
   };
   prompt.append(reset)
  }
  el.prepend(prompt)
 }
}
box.addEventListener('invalid',ev=>{
 const f=ev.target.form;
 if(!f||!f.matches('[data-action="reprice"],[data-action="reserve"]'))return;
 ev.preventDefault();
 if(f.dataset.checking)return;
 f.dataset.checking='1';
 queueMicrotask(()=>{
  delete f.dataset.checking;
  const fields=Array.from(f.elements).filter(x=>x.willValidate&&!x.validity.valid);
  f.querySelector('[data-issues]')?.remove();
  if(!fields.length)return;
  const group=document.createElement('div');
  group.dataset.issues='';group.setAttribute('role','alert');
  group.textContent='Проверьте заполнение полей';
  for(const field of fields){
   field.setAttribute('aria-invalid','true');
   const jump=document.createElement('button');jump.type='button';
   jump.textContent=(field.labels?.[0]?.firstChild?.textContent||'Поле')+' · '+field.validationMessage;
   jump.id='issue-'+f.dataset.action+'-'+field.name;
   field.setAttribute('aria-errormessage',jump.id);
   jump.onclick=()=>field.focus();group.append(jump);
   field.addEventListener('input',function clear(){
    if(!field.validity.valid)return;
    field.removeAttribute('aria-invalid');field.removeAttribute('aria-errormessage');field.removeEventListener('input',clear);
    jump.remove();
    if(!group.querySelector('button'))group.remove()
   })
  }
  f.prepend(group);fields[0].focus()
 })
},true);
box.addEventListener('keydown',ev=>{
 const day=ev.target.closest('[data-guest-day],[data-day]');
 if(!day||ev.altKey||ev.ctrlKey||ev.metaKey)return;
 const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:7,ArrowUp:-7}[ev.key];
 if(!step&&!['Home','End'].includes(ev.key))return;
 ev.preventDefault();
 const month=day.closest('.month'),value=day.dataset.guestDay||day.dataset.day;
 const dow=(new Date(value).getUTCDay()+6)%7;
 const shift=step??(ev.key==='Home'?-dow:6-dow);
 const target=new Date(Date.parse(value)+shift*86400000).toISOString().slice(0,10);
 const offset=target.slice(0,7)===value.slice(0,7)?0:Math.sign(shift);
 if(offset&&(Number(month.dataset.month)+offset<0||Number(month.dataset.month)+offset>36))return;
 if(offset)drawMonth(month,offset);
 const next=month.querySelector('[data-guest-day="'+target+'"],[data-day="'+target+'"]');
 if(next&&!next.disabled)next.focus();
 else if(offset){drawMonth(month,-offset);month.querySelector('[data-guest-day="'+value+'"],[data-day="'+value+'"]')?.focus()}
});
box.addEventListener('toggle',ev=>{
 const el=ev.target.querySelector(':scope > .month');
 if(el&&ev.target.open){if(el.dataset.owner==='0')delete el.dataset.month;drawMonth(el)}
},true);
box.addEventListener('input',ev=>{
 if(ev.target.closest('[data-action=reprice]')){
  const cal=box.querySelector('.calendar-link[open] .month');
  if(cal){
   if(ev.target.name==='start'&&ev.target.value)delete cal.dataset.month;
   drawMonth(cal)
  }
 }
 const rate=ev.target.closest('[data-action=rate]');
 if(rate){
  const out=rate.querySelector('.rate-preview');
  const data={home:rate.dataset.home,...Object.fromEntries(new FormData(rate))};
  out.replaceChildren();
  if(data.start&&data.finish&&rate.elements.price.validity.valid){
   if(data.finish<=data.start)out.textContent='Выезд должен быть позже заезда';
   else try{rateCheck(rate,data,out)}catch(err){out.textContent=err.message}
  }
 }
 const f=ev.target.closest('[data-action=block]');
 if(f)drawMonth(f.parentElement.querySelector('.month'))
});
function selectDay(el,b){
 const f=el.parentElement.querySelector('[data-action=block]');
 const a=f.elements.start,z=f.elements.finish,d=b.dataset.day;
 const sources=calendars.get(+el.dataset.key).periods.filter(p=>p.start<=d&&p.finish>d);
 el.querySelector('.day-note')?.remove();
 if(sources.length&&!(a.value&&!z.value&&d>a.value)){
  const note=document.createElement('div');note.className='day-note';note.setAttribute('role','status');
  note.innerHTML=sources.map(p=>'<p>'+e(originLabel(p))+' · '+e(p.start)+' → '+e(p.finish)+'</p>'+(p.source==='manual'?form('unblock',{id:el.dataset.key},hidden('start',p.start)+hidden('finish',p.finish),'Открыть весь период'):p.source.startsWith('stay')?'<a class="textlink" href="#incoming/'+Number(p.source.slice(4))+'">Открыть заявку</a>':'Измените источник и обновите календарь.')).join('');
  el.append(note);note.scrollIntoView({block:'nearest'});return
 }
 if(a.value&&!z.value&&d>a.value){
  if(calendars.get(+el.dataset.key).periods.some(p=>a.value<p.finish&&d>p.start)){
   tell('В этом периоде уже есть занятые ночи. Выберите более ранний выезд.',true);return
  }
  z.value=d
 }else{a.value=d;z.value=''}
 tell();drawMonth(el);el.querySelector('[data-day="'+d+'"]')?.focus({preventScroll:true})
}
function channelPanel(h){
 const channels=[...(h.channels||[])];
 if(h.periods.some(p=>['ics','conflict'].includes(p.source))&&!channels.some(x=>x.channel==='ics'))channels.push({channel:'ics',stale:true});
 const number=x=>x.split(':')[1]||'1';
 const select='<label>Канал<select name="channel">'+Array.from({length:9},(_,i)=>'<option value="'+(i?'ics:'+(i+1):'ics')+'">Канал '+(i+1)+'</option>').join('')+'</select></label>';
 const rows=channels.map(c=>{
  const id=hidden('channel',c.channel);
  return '<div class="sync-row"><b>Канал '+number(c.channel)+' · '+(+c.remote?'по ссылке':'файл')+'</b><p>Последняя успешная сверка · '+(+c.success?date(c.success):'ещё не было')+'</p>'+
   (c.stale?'<p class="error">'+(+c.failed?'Ошибка или конфликт. ':'Нет свежих данных. ')+'Сверьте даты перед подтверждением.</p>':'')+
   (+c.remote?form('refreshChannel',h,id,+c.due?'Повторить сверку':'В очереди · повторить'):'')+form('clear',h,id,'Отключить канал '+number(c.channel))+'</div>'
 }).join('');
 return '<h3 class="rule">Синхронизация iCal</h3><p>Каждый источник занимает отдельный канал. Сверка устаревает через 24 часа. Подтверждение заявок вручную.</p>'+
 (h.details?.units?'<p>Импорт и ручные блокировки закрывают все номера. Экспорт включает все занятые периоды.</p>':'')+
 rows+'<details><summary>Загрузить файл</summary><p>Поддерживаются даты и время с часовым поясом. Для событий на целые дни доступны ежедневные и еженедельные повторы с числом повторений COUNT. Исключения и сложные правила требуют выгрузки отдельными событиями. Для обновления выберите прежний канал.</p>'+
 form('import',h,select+'<input aria-label="Календарь ICS" type="file" name="file" accept=".ics" required>','Проверить файл')+'</details>'+
 '<details><summary>Добавить ссылку</summary><p>Прямая HTTPS-ссылка на ICS без перенаправлений. Поддерживаемые адреса — calendar.google.com, www.airbnb.com и www.booking.com. Автоматическое обновление по расписанию пока не подтверждено. Загружайте свежий файл и сверяйте даты вручную.</p>'+
 form('subscribe',h,select+'<label>Секретная ссылка iCal<input type="url" required autocomplete="off" name="url" maxlength="1800" placeholder="https://…"></label>','Поставить в очередь')+'</details>';
}
function calendar(h){
 const periods=h.periods||[];
 return `<details class="inventory-calendar"><summary>Календарь · ${periods.length}</summary>${conflictPairs(h)}${monthWidget(h,true)}<p>◆ Особая цена заменяет базовую на выбранную ночь. Доплата за гостей учитывается до скидки за срок. Выезд не входит в занятые даты. Минимум ночей — ${Number(h.minNights)||1}. Пояс — ${e(zones[h.zone]||'Москва')}.</p>${periods.map(p=>`<div class="rule line">${e(p.start)} → ${e(p.finish)} ${p.source.startsWith('conflict')?'<strong>Конфликт · сверьте бронь и загрузите исправленный файл</strong>':p.source.startsWith('ics')?'iCal · канал '+(p.source.split(':')[1]||'1'):p.source.startsWith('stay')?originLabel(p)+(h.details?.units?' · номер '+Number(p.unit):''):form('unblock',h,`<input type="hidden" name="start" value="${e(p.start)}"><input type="hidden" name="finish" value="${e(p.finish)}">`,'Открыть')}</div>`).join('')}
 ${h.status==='live'&&h.instantReady?`<section class="panel"><h3>Мгновенная бронь</h3><p>Откройте только проверенные ночи. Гости смогут оплатить без вашего ответа. Дата выезда не включается.</p><details><summary>Открыто ночей · ${h.instantDates.length}</summary><p>${h.instantDates.map(e).join(' · ')||'Пока только вопросы'}</p></details>
 ${form('instantOpen',h,range()+'<label><input type="checkbox" required name="checked" value="yes"> Я сверил все календари и разрешаю бронирование без согласования</label>','Открыть для мгновенной брони',true)}
 <details><summary>Убрать мгновенную оплату</summary><p>Существующие резервы сохранятся.</p>${form('instantClose',h,range(),'Оставить только вопросы')}</details></section>`:''}
 ${form('block',h,range(),'Закрыть даты')}
 ${channelPanel(h)}
 <p>Для подписки во внешнем календаре создайте ссылку. Все, у кого она есть, видят занятые даты.</p>
 <div class="line">${form('feed',h,'','Создать ссылку')}${form('revoke',h,'','Отозвать')}</div><div class="secret"></div></details>`
}
const grounds={owner:'Право собственности',representative:'Полномочия представителя',lease:'Разрешение на сдачу по договору'};
const events={pause:'Приём остановлен',recheck:'Повторная проверка',submit:'Отправлено на проверку',approve:'Публикация одобрена',return:'Возвращено на доработку',archive:'В архиве'};
function evidence(h){
 const basis=grounds[h.proof?.basis];
 return basis&&+h.proof.created>0?'<p class="evidence">Проверено · '+e(basis)+' · '+e(date(h.proof.created))+'</p>':'';
}
function trail(h){
 if(!h.history?.length)return '';
 return '<details class="trail"><summary>История проверки</summary><ol>'+h.history.map(r=>
 '<li><strong>'+e(events[r.event])+'</strong><br><small>Версия '+Number(r.revision)+' · '+e(date(r.created))+
 (r.actor?' · Участник №'+Number(r.actor):'')+'</small>'+
 (r.basis?'<p>'+e(grounds[r.basis]||'Документы не проверены')+'</p>':'')+(r.reason?'<p>'+e(r.reason)+'</p>':'')+'</li>').join('')+'</ol></details>';
}
function decisionForm(h){
 if(h.status==='paused')return form('recheck',h,area('Основание повторной проверки','reason',300),'Вернуть на проверку');
 const pause=h.status==='live'?'<details><summary>Остановить приём заявок</summary><p>Объект исчезнет из поиска. Подтверждённые поездки сохранятся. Для возврата нужна проверка.</p>'+form('pause',h,area('Причина для хозяина','reason',300),'Приостановить заявки')+'</details>':'';
 const approve=h.status==='pending'?form('approve',h,
 '<h3>Право на размещение</h3><p>Проверка полномочий добровольная. Выбирайте основание только после сверки документа. Без проверки значка не будет.</p><label>Основание проверки<select name="basis" required><option value="">Выберите основание</option>'+
 Object.entries({unverified:'Документы не проверены',...grounds}).map(([v,name])=>'<option value="'+v+'">'+name+'</option>').join('')+
 '</select></label><label class="attest"><input type="checkbox" required name="checked" value="yes">Я проверил описание и фотографии, а полномочия указал согласно результату проверки</label>',
 'Опубликовать',true):'';
 return pause+approve+'<details><summary>Вернуть на доработку</summary>'+
 form('return',h,'<label>Что требует доработки<select name="issueField" required><option value="">Выберите поле</option>'+optionsFor(issueFields)+'</select></label>'+area('Что исправить','reason',300)+'<small>Причину увидит хозяин. Не указывайте данные документов.</small>','Отправить замечание')+'</details>';
}
const issueFields={title:'Название',address:'Адрес',photos:'Фотографии',price:'Цена',capacity:'Вместимость',rules:'Правила',description:'Описание'};
function reviewInfo(h,staff){
 const warning=staff&&h.status==='pending'?
  '<p class="returned">'+(h.matches?.length?'Нужна ручная проверка · совпадает '+e(h.matches.join(', '))+'<br>':'')+
  (h.submitted?((clockNow()/1000-h.submitted>=86400?'Ожидает более суток · ':'Отправлено · ')+date(h.submitted)):'Дата отправки неизвестна')+'</p>':'';
 return warning+(h.issues||[]).map(x=>'<p class="returned"><strong>'+e(issueFields[x.field]||'Комментарий')+'</strong> · '+date(x.created)+'<br>'+e(x.reason)+(!staff&&Object.hasOwn(issueFields,x.field)?'<br><button type="button" data-correct="'+e(x.field)+'">Исправить · '+e(issueFields[x.field])+'</button>':'')+'</p>').join('')
}
function reviewQueue(w){
 if(!w.moderator){box.textContent='Доступ только для модератора';return}
 const group=(status,title)=>{
  const items=w.queue.flatMap(h=>h.proposal?[{...h,...h.proposal,proof:null},h]:[h]).filter(h=>h.status===status);
  if(status==='pending'){
   const risk=h=>Number(!!h.matches?.length)*2+Number(!h.submitted||clockNow()/1000-h.submitted>=86400);
   items.sort((a,b)=>risk(b)-risk(a)||(a.submitted||0)-(b.submitted||0)||a.id-b.id)
  }
  return '<section class="queue"><h2>'+title+' · '+items.length+'</h2>'+
   (items.length?'<div class="grid-hub">'+items.map(h=>card(h,true)).join('')+'</div>':'<p>Объявлений нет</p>')+'</section>';
 };
 box.innerHTML=(w.affectedTrips?.length?'<section class="panel"><h2>Поездки на приостановленных объектах</h2>'+w.affectedTrips.map(t=>'<p>Поездка №'+Number(t.id)+' · жильё №'+Number(t.home)+' · '+e(t.start)+' — '+e(t.finish)+'</p>').join('')+'</section>':'')+transferSummary(w)+ratingQueue(w.reviewTasks)+group('pending','Ожидают решения')+group('paused','На паузе')+group('live','Опубликованы');
}
function card(h,review){
 const edit=h.proposal?{...h,...h.proposal,proof:null}:h;
 const revision=h.proposal&&!review?'<section class="proposed"><strong>Правки · '+e(statuses[edit.status])+'</strong><p>До одобрения гости видят прежнюю версию.</p><p>'+e(edit.reason)+'</p><details><summary>Посмотреть правки</summary>'+info(edit)+'</details>'+(edit.status==='pending'?'':form('submit',edit,'<a href="/terms#host" target="_blank" rel="noopener">Правила для хозяина ↗</a>','Отправить правки' ,true))+'</section>':'';
 const pending=h.status==='pending',live=h.status==='live';
 return `<article class="panel" id="home-${+h.id}${h.revision?'-revision':''}"><small class="tag ${live?'live':''}">${statuses[h.status]||statuses.draft}</small> <small>${h.revision?'Правки к публикации':'Версия '+(+h.version||0)}</small>
 <h2>${e(h.title)}</h2><small>Объект №${+h.id}</small>
 ${!review&&h.status&&Array.isArray(h.periods)?occupancyForm(h):''}
 ${!review&&!live?'<p>Не показывается в поиске · '+e(statuses[h.status]||'Черновик')+'</p>':''}
 ${!review&&!live?[['Фотографии',edit.photos?.length],['Описание',edit.description],['Цена за ночь',+edit.price],['Время заезда',edit.details?.arrival],['Время выезда',edit.details?.departure]].filter(x=>!x[1]).map(x=>'<small>Добавьте · '+x[0]+'</small><br>').join(''):''}
 ${reviewInfo(h,review)}
 ${!review&&(['paused','returned'].includes(h.status)||h.proposal?.status==='returned'||h.issues?.length)?housingReport(h,true):''}
 ${h.reason&&!h.issues?.some(x=>x.reason===h.reason)?'<p class="returned"><strong>Комментарий модератора</strong><br>'+e(h.reason)+'</p>':''}
 <details class="preview" ${review?'open':''}><summary>Как увидит гость</summary>${info(h)}</details>
 ${trail(h)}
 ${review?decisionForm(h):h.status==='resting'?form('resume',h,'','Возобновить показ',true)+calendar(h):h.status==='paused'?'<p>Новые заявки недоступны до повторной проверки. Подтверждённые поездки сохранены.</p>'+calendar(h):
 `${revision}<div class="line">${live?form('rest',h,'','Поставить на паузу'):''}${h.version&&!live&&!pending?form('submit',h,'<a href="/terms#host" target="_blank" rel="noopener">Правила для хозяина ↗</a>','На проверку',true):''}${h.version&&!h.proposal&&h.status!=='archived'?form('archive',h,'','В архив'):''}</div><details><summary>Редактировать</summary><p>${live?'Правки проходят проверку отдельно.':'Сохранение вернёт объявление в черновики.'}</p>${editor(edit)}</details>${h.version?uploads(edit)+pricing(h):""}${calendar(h)}`}</article>`
}
function guestBudget(total,deposit){
 const cents=Math.round(total*100),fee=Prostoria.fee(cents,900);
 const row=(label,value)=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
 return '<section class="trip-budget"><h3>Когда и сколько платить</h3><dl>'+
 row('Простории при бронировании · 9%',money(fee/100))+
 row('Хозяину при заселении · 91%',money((cents-fee)/100))+
 row('Возвратный залог за поездку',deposit==null?'Уточните у хозяина':money(+deposit))+
 (Number(deposit)>0?row('Всего с залогом',money((cents+Math.round(+deposit*100))/100)):'')+
 '</dl>'+(Number(deposit)>0?'<p class="arrival-sum">При заселении с залогом <b>'+money((cents-fee+Math.round(+deposit*100))/100)+'</b></p>':'')+
 '<small>Плата за модуль уже входит в цену проживания. Залог вносится один раз. Расчёт предварительный.</small></section>'
}
function hostDigest(w){
 const now=+w.serverTime||Math.floor(clockNow()/1000);
 const trips=w.stays.filter(r=>+r.owner===1);
 const rows=[7,30].map(days=>{
  const since=now-days*86400;
  const count=state=>trips.filter(r=>(r.history||[]).some(ev=>ev.state===state&&+ev.created>=since&&+ev.created<=now)).length;
  return [count('pending'),count('approved'),count('cancelled')]
 });
 const labels=['Получено заявок','Согласовано хозяином','Отменено'];
 return '<section class="panel host-digest"><h2>Мои объекты</h2><table><caption>События за последние 7 и 30 дней</caption><thead><tr><th scope="col">Событие</th><th scope="col">7 дней</th><th scope="col">30 дней</th></tr></thead><tbody>'+
 labels.map((label,i)=>'<tr><th scope="row">'+label+'</th><td>'+rows[0][i]+'</td><td>'+rows[1][i]+'</td></tr>').join('')+
 '</tbody></table><small>Каждая заявка учитывается один раз в каждой строке по дате события. Согласование ещё не означает оплату.</small><p>В поиске · '+w.mine.filter(h=>h.status==='live').length+' из '+w.mine.length+'</p><a class="textlink" href="#incoming">К заявкам гостей →</a></section>'
}
function hostGuide(w){
 const ready=w.mine.some(h=>h.status==='live');
 const pending=(w.stays||[]).filter(r=>+r.owner===1&&r.state==='pending').sort((a,b)=>a.expires-b.expires)[0];
 return '<details class="panel host-guide" '+(!w.mine.length?'open':'')+'><summary>Как принять первого гостя</summary><ol>'+
 '<li><b>Добавьте жильё.</b> Укажите цену за ночь, правила, адрес и фотографии. Проверьте предпросмотр и отправьте объявление на проверку.</li>'+
 '<li><b>Закройте занятые ночи.</b> В календаре нужного объекта укажите заезд и выезд, затем нажмите «Закрыть даты». День выезда останется свободным.</li>'+
 '<li><b>Проверьте заявку.</b> Сверьте все календари, состав гостей и сумму. Подтверждайте только свободные даты. Проверьте статус брони после ответа.</li></ol>'+
 (pending?'<a class="textlink" href="#incoming/'+Number(pending.id)+'">Ответить по заявке №'+Number(pending.id)+' →</a>':ready?'<a class="textlink" href="#incoming">Заявки гостей →</a>':'<small>Публикация откроет приём заявок. Проверяйте уведомления в кабинете.</small>')+'</details>'
}
function incidentGuide(){
 return '<details class="panel host-guide"><summary>Что делать при сбое</summary><ol>'+
 '<li>При ошибке оплаты откройте <a class="textlink" href="#stays">поездку</a> и проверьте статус. Не платите повторно до сверки.</li>'+
 '<li>Если вы хозяин и даты неверны, откройте <a class="textlink" href="#manage">моё жильё</a>. «Поставить на паузу» скроет объект и закроет неподтверждённые заявки. Действующие брони сохранятся.</li>'+
 '<li>В подтверждённой поездке выберите «Помощь с поездкой». Для проблемы с объявлением откройте жалобу в карточке. Если сайт недоступен, используйте <a class="textlink" href="/details">контакты сервиса</a>.</li></ol>'+
 '<p>Укажите время, действие и код ошибки. Не отправляйте пароль, коды входа, данные карт, документы или код от двери.</p></details>'
}

function gapAdvice(h,periods,from){
 if(h.details?.units)return '';
 const rows=[],key='prostoria.hideAdvice.'+Number(h.id);
 for(let i=1;i<periods.length;i++){
  const prev=periods[i-1],next=periods[i],a=prev.finish,b=next.start;
  if(!a||!b||!from||a<from||Date.parse(b)-Date.parse(a)!==86400000||prev.hold||next.hold||
   ![prev,next].every(p=>/^stay\d+$/.test(p.source))||full(h,a,b))continue;
  const min=minFor(h,a,b),reason=boundaryIssue(h,a,b),price=Number(h.rates?.[a]??h.price);
  const title=shortDate(a)+' — '+shortDate(b);
  const rule=reason|| (min>1?'Действует минимум '+min+' ночей. Для этой ночи потребовалось бы отдельное исключение. Общий минимум не меняйте.':'Минимум ночей позволяет такой срок.');
  const amounts=[0,5,10].map(pct=>{
   const gross=Math.round(price*(100-pct)/100);
   return '<li>'+(pct?'Скидка '+pct+'%':'Без скидки')+' · '+money(gross)+' → хозяину '+money(Math.round(gross*91)/100)+'</li>'
  }).join('');
  rows.push('<section class="night-tip"><b>'+e(title)+'</b><p>'+e(rule)+'</p>'+
   (!reason&&Number.isSafeInteger(price)&&price>0?'<details><summary>Оценить свободную ночь</summary><p>Проверьте оба промежутка между выездом и следующим заездом. Укажите меньший из них и обычное время уборки.</p><div class="fields"><label>Есть минут<input type="number" min="0" max="1440" step="1" required data-buffer></label><label>Нужно минут<input type="number" min="1" max="1440" step="1" required data-clean></label></div><p role="status"></p><div hidden><ul>'+amounts+'</ul><small>Расчёт при ставке 9% до налогов и уборки. Без доплат за гостей. Спрос не прогнозируем. Календарь и цена не изменятся.</small></div></details>':'')+'</section>');
 }
 if(!rows.length)return '';
 let off=false;
 try{off=localStorage.getItem(key)==='1'}catch{}
 return '<section class="night-advice"><button type="button" aria-expanded="'+!off+'" data-advice="'+key+'">'+(off?'Показать':'Скрыть')+' советы по этой квартире</button><div '+(off?'hidden':'')+'><h3>Одна ночь между поездками</h3>'+rows.join('')+'</div></section>'
}
box.addEventListener('input',ev=>{
 const tip=ev.target.closest('.night-tip');if(!tip)return;
 const a=tip.querySelector('[data-buffer]'),b=tip.querySelector('[data-clean]');
 const valid=a.validity.valid&&b.validity.valid,ok=valid&&a.valueAsNumber>=b.valueAsNumber;
 const status=tip.querySelector('[role=status]');
 status.textContent=!valid?'Укажите время в целых минутах.':ok?'Времени на уборку хватает по вашим данным.':'Времени недостаточно. Оставьте ночь свободной для подготовки.';
 status.nextElementSibling.hidden=!ok
});
box.addEventListener('click',ev=>{
 const btn=ev.target.closest('[data-advice]');if(!btn)return;
 const content=btn.nextElementSibling;content.hidden=!content.hidden;
 btn.textContent=(content.hidden?'Показать':'Скрыть')+' советы по этой квартире';
 btn.setAttribute('aria-expanded',String(!content.hidden));
 try{localStorage.setItem(btn.dataset.advice,content.hidden?'1':'0')}catch{}
});
function dutyQueue(w,group,items,day){
 const rows=new Map(),add=(r,rank,text)=>{
  if(!rows.has(r.id))rows.set(r.id,{r,rank,tasks:[]});
  const row=rows.get(r.id);row.rank=Math.min(rank,row.rank);row.tasks.push(text)
 };
 const relevant=w.stays.filter(r=>+r.owner&&group.some(h=>+h.id===+r.home)&&
  (r.state==='pending'||r.state==='approved'&&['upcoming','current'].includes(r.group)));
 if(!day)for(const r of relevant){
  if(r.state==='pending')add(r,0,'Заявка · ответить до '+date(r.expires));
  if(r.move?.status==='pending')add(r,0,'Гость ожидает решения о переносе');
  if(r.license?.phase==='due')add(r,1,'Ожидается оплата гостя · проверьте статус перед передачей ключей');
  if(w.threads?.some(t=>+t.id===+r.thread&&+t.unread>0)&&relevant.filter(x=>+x.thread===+r.thread).length===1)add(r,2,'Есть непрочитанное сообщение');
 }
 for(const item of items){
  const at=item.type==='Заезд'?item.r.arriveAt:item.r.accessUntil;
  const clash=at&&items.some(other=>other!==item&&+at===+(other.type==='Заезд'?other.r.arriveAt:other.r.accessUntil));
  add(item.r,clash?0:3,item.type+' · '+item.time+' · '+item.zone+(clash?' · совпадение по времени, проверьте распределение задач':''))
 }
 if(!rows.size)return '';
 const ordered=[...rows.values()].sort((a,b)=>a.rank-b.rank||a.r.id-b.r.id);
 return '<details class="duty-list" open><summary>'+(day?'События на дату':'Что требует внимания')+' · поездок '+ordered.length+'</summary>'+
 ordered.map(({r,tasks})=>'<a class="shift-event" href="#incoming/'+Number(r.id)+'"><b>№'+Number(r.id)+' · '+e(r.title)+'</b>'+tasks.map(x=>'<span>'+e(x)+'</span>').join('')+'</a>').join('')+
 '<small>По текущим данным · '+ordered.reduce((n,x)=>n+x.tasks.length,0)+' пунктов. Перед завершением смены обновите страницу и проверьте непрочитанные диалоги.</small></details>'
}
function shiftAgenda(w){
 if(!w.mine.length)return;
 const prefs=history.state?.shift||{};
 const root=document.createElement('section');root.className='panel shift-agenda';
 root.innerHTML='<h2>План дня</h2><div class="fields"><label>Жильё<select name="unit"><option value="">Все объекты</option></select></label><label>Местная дата<input type="date" name="day"></label></div><button type="button">Сегодня по месту жилья</button><div role="status"></div>';
 const select=root.querySelector('select'),dateInput=root.querySelector('input'),out=root.lastElementChild;
 for(const h of w.mine)select.add(new Option(h.title+' · №'+Number(h.id),String(h.id)));
 if(w.mine.some(h=>String(h.id)===prefs.unit))select.value=prefs.unit;
 dateInput.value=prefs.day||'';
 function update(){
  const unit=select.value,day=dateInput.value;
  history.replaceState({...history.state,shift:{unit,day}},'');
  const group=w.mine.filter(h=>!unit||String(h.id)===unit);
  let expected=0,known=0;
  const items=[];
  for(const h of group){
   const target=day||h.today;
   if(!target)continue;
   for(const r of w.stays){
    if(!+r.owner||+r.home!==+h.id||r.state!=='approved'||r.license&&r.license.phase!=='paid')continue;
    const rules=r.snapshot?.rules||{};
    for(const [type,when,time,at] of [['Выезд',r.finish,rules.departure,r.accessUntil],['Заезд',r.start,rules.arrival,r.arriveAt]]){
     if(when!==target||at&&+at*1000<=clockNow())continue;
     if(type==='Заезд'&&Number.isSafeInteger(r.hostMinor)){expected+=r.hostMinor;known++}
     items.push({time:time||'—',r,type,zone:zones[rules.zone]||'Местное время'})
    }
   }
  }
  items.sort((a,b)=>a.time.localeCompare(b.time)||a.r.id-b.r.id);
  out.innerHTML=items.map(({r,type,time,zone})=>'<a class="shift-event" href="#incoming/'+Number(r.id)+'"><b>'+type+' · '+e(time)+'</b><span>'+e(r.title)+' · №'+Number(r.id)+'</span><small>'+e(zone)+'</small></a>').join('')||'<p>На этот день предстоящих заездов и выездов нет.</p>';
  const tasks=dutyQueue(w,group,items,day);if(tasks)out.innerHTML=tasks;
  if(known)out.innerHTML+='<p>К получению при заезде · <b>'+money(expected/100)+'</b></p><small>План по заездам с известной суммой. Прямой расчёт с гостем сервис не подтверждает.</small>';
  if(unit){
   const h=group[0],periods=[...(h.periods||[])].sort((a,b)=>a.start.localeCompare(b.start));
   let end='';const gaps=[];
   for(const p of periods){
    if(end&&end<p.start&&end>=(h.today||'')&&p.start>(day||h.today))gaps.push(shortDate(end)+' — '+shortDate(p.start));
    if(p.finish>end)end=p.finish
   }
   out.innerHTML+=gapAdvice(h,periods,day&&day>h.today?day:h.today);
   if(gaps.length&&!h.details?.units)out.innerHTML+='<h3>Между занятыми датами</h3><p>'+gaps.slice(0,3).map(e).join(' · ')+'</p><small>Промежутки в календаре. Проверьте ограничения заезда и минимальный срок.</small>';
   out.innerHTML+='<p><a class="textlink" href="/hub?resumeHome='+Number(h.id)+'#manage">Календарь объекта →</a></p>'
  }
 }
 select.onchange=dateInput.onchange=update;
 root.querySelector('button').onclick=()=>{dateInput.value='';update()};
 const end=document.createElement('button'),summary=document.createElement('div');
 end.type='button';end.textContent='Сводка к концу смены';
 summary.setAttribute('role','status');
 end.onclick=async()=>{
  const previous=epoch;end.disabled=true;summary.textContent='Проверяем все объекты…';
  try{
   const fresh=await call('workspace');
   if(previous!==epoch||!root.isConnected)return;
   const pending=fresh.stays.filter(r=>+r.owner&&(r.state==='pending'||r.move?.status==='pending')).length;
   const payments=fresh.stays.filter(r=>+r.owner&&r.state==='approved'&&r.license?.phase==='due').length;
   const messages=fresh.threads.filter(t=>t.partner==='Гость'&&+t.unread>0).length;
   const arrivals=fresh.stays.filter(r=>+r.owner&&r.state==='approved'&&r.start===r.today&&(!r.license||r.license.phase==='paid')&&r.arriveAt*1000>clockNow()).length;
   summary.textContent='Все объекты · '+new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})+'. Ждут решения: '+pending+'. Ожидают оплаты: '+payments+'. Диалоги с непрочитанными сообщениями: '+messages+'. Предстоящие заезды сегодня: '+arrivals+'.';
  }catch{summary.textContent='Не удалось обновить сводку. Проверьте подключение и повторите.'}
  finally{end.disabled=false}
 };
 root.append(end,summary);
 update();box.querySelector('.stack').prepend(root)
}
function today(w){
 const active=w.stays.filter(r=>r.state==='pending'||r.state==='approved'&&['upcoming','current'].includes(r.group));
 const rank=r=>+r.owner&&(r.state==='pending'||r.move?.status==='pending')?0:r.group==='current'?1:2;
 active.sort((a,b)=>rank(a)-rank(b)||(rank(a)===0?a.expires-b.expires:a.start.localeCompare(b.start))||a.id-b.id);
 const tile=r=>{
  const host=!!+r.owner,pending=r.state==='pending';
  return `<article class="panel"><small class="tag ${host?'live':''}">${host?'Я хозяин':'Моя поездка'}</small>
   <h2>${e(r.title)}</h2><p>${host?(pending?'Заявка гостя':'Бронь гостя'):'Моя поездка'} №${+r.id} · ${shortDate(r.start)} — ${shortDate(r.finish)}</p>
   <p>${pending?(host?'Ответить до ':'Ожидаем ответ до ')+date(r.expires)+' по вашему времени':stayLabel(r)}</p>
   <a class="textlink" href="#${host?'incoming':'stays'}/${+r.id}">${host&&r.move?.status==='pending'?'Рассмотреть перенос':pending&&host?'Рассмотреть заявку':host?'Открыть бронь':'Открыть поездку'} →</a></article>`
 };
 const events=[];
 for(const r of active.filter(x=>+x.owner)){
  if(r.state==='pending')events.push([r.start,'Новая заявка',r]);
  else{
   if(r.move?.status==='pending')events.push([r.start,'Запрос переноса',r]);
   if(r.group!=='current'&&(!r.license||r.license.phase==='paid'))events.push([r.start,'Заезд',r]);
   if(!r.license||r.license.phase==='paid')events.push([r.finish,'Выезд',r])
  }
 }
 const days=new Map();
 for(const [day,label,r] of events.sort((a,b)=>a[0].localeCompare(b[0]))){
  if(!days.has(day))days.set(day,[]);
  days.get(day).push('<div><h3>'+label+'</h3>'+tile(r)+'</div>')
 }
 const urgent=active.filter(r=>+r.owner&&(r.state==='pending'||r.move?.status==='pending'));
 const mine=active.filter(r=>!+r.owner);
 const questions=(w.threads||[]).filter(t=>t.partner==='Гость'&&+t.unread>0);
 const unread=questions.length?'<article class="panel"><h2>Непрочитанные сообщения гостей</h2>'+questions.map(t=>'<p><a class="textlink" href="#messages/'+Number(t.id)+'">'+e(t.title)+' · диалог №'+Number(t.id)+' · '+Number(t.unread)+'</a></p>').join('')+'</article>':'';
 const cards=(urgent.length?'<article class="panel"><h2>Требуют ответа</h2>'+urgent.map(r=>'<p><a class="textlink" href="#incoming/'+Number(r.id)+'">'+e(r.title)+' · '+(r.state==='pending'?date(r.expires):'перенос')+'</a></p>').join('')+'</article>':'')+
 [...days].map(([day,items])=>'<section><h2>'+shortDate(day)+'</h2><div class="grid-hub">'+items.join('')+'</div></section>').join('')+
 (mine.length?'<section><h2>Мои путешествия</h2><div class="grid-hub">'+mine.map(tile).join('')+'</div></section>':'');
 const draft=w.mine.some(h=>h.status==='draft');
 box.innerHTML='<div class="stack">'+(w.mode==='host'||w.mine.length?hostDigest(w):'')+unread+(cards||'<article class="panel"><h2>Нет активных поездок и заявок</h2><a class="textlink" href="/">Найти жильё →</a></article>')+
 (w.mode==='host'||w.mine.length?'<article class="panel"><h2>Моё жильё</h2><a class="textlink" href="#manage">'+(draft?'Продолжить объявление':w.mine.length?'Цены и календари':'Добавить жильё')+' →</a></article>':'')+'</div>'
 if(w.mode==='host'||w.mine.length){housekeeping(w,true);shiftAgenda(w)}
}
function counted(n,one,few,many){
 const a=n%100,b=n%10;
 return n+' '+(a>=11&&a<=14?many:b===1?one:b>=2&&b<=4?few:many)
}
function housekeeping(w,shift=false){
 const root=document.createElement('details');
 root.className='panel';
 root.innerHTML='<summary>Уборка и помощники</summary><p>Помощник видит номер объекта, время уборки и может отметить выполнение. Время местное. Показаны выезды за прошлую неделю и на 30 дней вперёд.</p><div data-crew></div><p role="status"></p><div data-invite></div><label>Код от хозяина<input autocomplete="off" maxlength="32"></label><button type="button" data-crew-op="crewJoin">Принять приглашение</button>';
 if(shift){
  root.querySelector('summary').textContent='Уборки · по местному времени';
  root.querySelectorAll('label,button,p:not([role])').forEach(el=>el.remove());
  box.querySelector('.host-digest').after(root);root.open=true
 }else box.prepend(root);
 const list=root.querySelector('[data-crew]'),status=root.querySelector('[role=status]'),invite=root.querySelector('[data-invite]'),input=root.querySelector('input');
 let rev=0,timer,previous='',working=false;
 async function load(){
  clearTimeout(timer);
  if(!root.open||!root.isConnected||document.hidden){list.replaceChildren();previous='';rev++;return}
  const turn=++rev;
  try{
   const {access,jobs}=await call('crewList');
   if(turn!==rev||!root.isConnected)return;
   const stamp=s=>s?s.replace(/(\d+)\.(\d+)\.(\d+)/,'$3-$2-$1'):'9999';
   const urgent=j=>{
    if(!j.ready||j.done||!j.before)return '';
    const home=w.mine.find(h=>+h.id===+j.home);
    if(!home)return '';
    const zone=home.details?.zone||home.zone;
    if(!zone)return '';
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(clockNow()).map(x=>[x.type,x.value]));
    const now=parts.year+'-'+parts.month+'-'+parts.day+' '+parts.hour+':'+parts.minute;
    return stamp(j.before)<=now?'Время заезда наступило. Уборка не отмечена.':stamp(j.before).slice(0,10)===now.slice(0,10)?'Заезд сегодня. Проверьте готовность.':''
   };
   jobs.sort((a,b)=>Number(a.done)-Number(b.done)||Number(b.ready)-Number(a.ready)||stamp(a.ready?a.before:a.after).localeCompare(stamp(b.ready?b.before:b.after)));
   const html=(shift?[]:w.mine).map(h=>{
    const role=access.find(x=>+x.home===+h.id)?.role;
    return '<p><b>№'+Number(h.id)+' · '+e(h.title)+'</b> · '+(role==='assigned'?'Есть помощник':role==='waiting'?'Ожидает принятия':'Без помощника')+'</p><button type="button" data-house="'+Number(h.id)+'" data-crew-op="'+(role?'crewRevoke':'crewInvite')+'">'+(role?'Отозвать доступ':'Создать приглашение')+'</button>'
   }).join('')+access.filter(x=>x.role==='helper').map(x=>'<p>Вы помогаете с уборкой · №'+Number(x.home)+'</p>').join('')+'<h3>График уборки</h3>'+(jobs.map(j=>(urgent(j)?'<p class="error" role="status">'+urgent(j)+'</p>':'')+'<p>№'+Number(j.home)+' · после '+e(j.after)+(j.before?' · следующий заезд '+e(j.before):' · следующий заезд не назначен')+'</p>'+(j.done?'<strong>Выполнено</strong>':j.ready?'<button type="button" data-crew-op="crewDone" data-job="'+e(j.job)+'">Уборка выполнена</button>':'<small>Ожидается выезд</small>')).join('')||'<p>Заданий пока нет</p>');
   if(previous!==html){list.innerHTML=html;previous=html}
   if(!access.some(x=>x.role==='waiting'&&String(x.home)===invite.dataset.home))invite.replaceChildren()
  }catch{if(turn===rev){list.textContent='Не удалось обновить график. Повторяем запрос…';previous=''}}
  if(turn===rev&&root.isConnected&&root.open)timer=setTimeout(load,10000)
 }
 root.ontoggle=()=>{if(!root.open){invite.replaceChildren();if(input)input.value='';status.textContent=''}load()};
 const refresh=()=>{if(root.isConnected)load();else document.removeEventListener('visibilitychange',refresh)};
 document.addEventListener('visibilitychange',refresh);
 root.onclick=async ev=>{
  const b=ev.target,op=b.dataset.crewOp;
  if(!op)return;
  ev.stopPropagation();if(working)return;
  if(op==='crewRevoke'&&!confirm('Отозвать доступ к уборке объекта №'+b.dataset.house+'?'))return;
  working=true;b.disabled=true;rev++;clearTimeout(timer);status.textContent='Сохраняем…';
  try{
   const r=await call(op,{home:b.dataset.house,job:b.dataset.job,code:op==='crewJoin'?input.value.trim():undefined});
   if(op==='crewJoin')input.value='';
   status.textContent=op==='crewRevoke'?'Доступ отозван':'Готово';
   if(r.code){invite.dataset.home=b.dataset.house;invite.innerHTML='<label>Одноразовый код для №'+Number(b.dataset.house)+' · действует сутки. Передайте помощнику лично. Введите в разделе «Моё жильё → Уборка и помощники».<input readonly value="'+e(r.code)+'"></label>';invite.querySelector('input').select()}
  }catch(err){status.textContent=err.message}
  finally{working=false;b.disabled=false;load()}
 }
}
document.addEventListener('click',ev=>{
 if(!ev.target.closest('.areas a[href]')||ev.ctrlKey||ev.metaKey||ev.shiftKey)return;
 const draft=Array.from(box.querySelectorAll('form[data-action=edit]')).find(f=>f.hasPendingEdits?.());
 if(draft&&!confirm('Черновик ещё не сохранён. Перейти в другой раздел и потерять последние изменения?')){
  ev.preventDefault();draft.retryDraft?.()
 }
},true);
function manage(w){
 box.innerHTML=(w.mode==='host'?'<details class="panel" '+(!w.mine.length?'open':'')+'><summary>＋ Добавить жильё</summary>'+editor()+'</details>':'<section class="panel"> <h2>Принимайте гостей</h2><p>В этом же аккаунте можно путешествовать и сдавать жильё. Объявление появится в поиске только после проверки.</p><button class="primary" data-enable-host>Подключить сдачу жилья</button></section>')+'<div class="grid-hub">'+w.mine.map(h=>card(h,false)).join('')+'</div>';
 for(const f of box.querySelectorAll("form[data-action=edit]"))setupEditor(f,w);
 housekeeping(w);
 const resume=new URL(location.href),target=resume.searchParams.get('resumeHome');
 if(target){
  const from=resume.searchParams.get('fromRequest');
  resume.searchParams.delete('fromRequest');
  resume.searchParams.delete('resumeHome');
  history.replaceState(history.state,'',resume);
  const card=/^[1-9]\d*$/.test(target)&&box.querySelector('#home-'+target);
  if(card)requestAnimationFrame(()=>{
   if(!card.isConnected)return;
   if(from&&w.stays.some(r=>+r.owner&&String(r.id)===from&&String(r.home)===target)){
    const calendar=card.querySelector('.inventory-calendar');
    if(calendar){
     calendar.open=true;
     const link=document.createElement('a');link.className='textlink';link.href='/hub#incoming/'+Number(from);
     link.textContent='← Вернуться к заявке №'+Number(from);calendar.before(link);
     link.focus({preventScroll:true});link.scrollIntoView({block:'center'});return
    }
   }
   card.tabIndex=-1;card.focus({preventScroll:true});card.scrollIntoView({block:'start'})
  })
 }
 if(w.mode==='host')box.insertAdjacentHTML('afterbegin',hostGuide(w));
 filters(w.mine.map(h=>[box.querySelector('#home-'+Number(h.id)),h.title+' '+h.id,h.status||'draft']),statuses,'Название или номер жилья')
}
function previewChanges(diff){
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');
  dialog.className='ics-preview';
  dialog.setAttribute('aria-labelledby','diff-title');
  const conflict=diff.conflicts.length>0;
  const heading=conflict?'Есть пересечение с бронью':'Изменения календаря';
  const sections=conflict?[['Спорные периоды',diff.conflicts]]:[['Добавятся',diff.added],['Исчезнут из импорта',diff.removed],['Снимется блокировка спора',diff.holds]];
  const warning=conflict?'Старый импорт и брони сохранятся. Спорные периоды закроются для новых заявок. Сверьте их с другой площадкой.':'Ручные блокировки и подтверждённые брони сохранятся. Выезд не входит в период.';
  dialog.innerHTML='<form method="dialog"><h2 id="diff-title">'+heading+'</h2><p>'+warning+'</p>'+
   sections.map(([title,items])=>'<h3>'+title+' · '+items.length+'</h3>'+items.map(x=>'<div>'+e(x)+'</div>').join('')).join('')+
   (!conflict&&diff.holds.length?'<label><input type="checkbox" required> Я сверил спорные даты с другой площадкой</label>':'')+
   '<footer><button value="cancel" formnovalidate autofocus>Отмена</button><button value="apply">'+(conflict?'Закрыть спорные даты':'Применить')+'</button></footer></form>';
  dialog.onclose=()=>{resolve(dialog.returnValue==='apply');dialog.remove()};
  document.body.append(dialog);dialog.showModal()
 })
}
function parseICS(raw,zone='Europe/Moscow'){
 const fail=()=>{throw Error('Не удалось безопасно прочитать даты или повтор. Прежняя занятость сохранена. Экспортируйте календарь с отдельными событиями.')};
 const lines=raw.replace(/\r?\n[ \t]/g,'').trim().split(/\r?\n/);
 if(lines.shift()?.toUpperCase()!=='BEGIN:VCALENDAR'||lines.pop()?.toUpperCase()!=='END:VCALENDAR')fail();
 const slots=[],dayMs=86400000;
 const shift=(d,n)=>new Date(Date.parse(d)+n*dayMs).toISOString().slice(0,10);
 const stamp=line=>{
  const m=line.match(/^DT(?:START|END)(?:;VALUE=(DATE|DATE-TIME)|;TZID=([^:;]+))?:(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z)?)?$/i);
  if(!m)fail();
  const day=m[3]+'-'+m[4]+'-'+m[5];
  if(!Number.isFinite(Date.parse(day))||shift(day,0)!==day)fail();
  if(!m[6]){if(m[2]||m[1]==='DATE-TIME')fail();return {day,type:'date'}}
  if(m[1]==='DATE'||m[6]>23||m[7]>59||m[8]>59||m[9]&&m[2])fail();
  const clock=m[6]+':'+m[7]+':'+m[8];
  const format=(timeZone,t)=>Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(t).map(x=>[x.type,x.value]));
  const source=m[9]?'UTC':m[2]||zone;
  const start=Date.parse(day+'T'+clock+'Z');
  const local=t=>{const x=format(source,t);return Date.UTC(+x.year,x.month-1,+x.day,+x.hour,+x.minute,+x.second)};
  let t=start;
  for(let i=0;i<3;i++)t+=start-local(t);
  if(local(t)!==start)fail();
  const x=format(zone,t);
  return {day:x.year+'-'+x.month+'-'+x.day,type:'time',t,clock}
 };
 let event=null;
 for(const line of lines){
  if(/^METHOD:CANCEL/i.test(line))throw Error('Получена отдельная отмена. Загрузите полный календарь для сверки. Занятые даты сохранены.');
  if(/^BEGIN:VEVENT$/i.test(line)){if(event)fail();event=[];continue}
  if(!/^END:VEVENT$/i.test(line)){if(event)event.push(line);continue}
  if(!event||event.some(x=>/^(RDATE|EXDATE|EXRULE|RECURRENCE-ID|BEGIN|END)[:;]/i.test(x)))fail();
  const one=k=>{const a=event.filter(x=>new RegExp('^'+k+'[:;]','i').test(x));if(a.length>1)fail();return a[0]||''};
  if(/^STATUS:CANCELLED$/i.test(one('STATUS'))||/^TRANSP:TRANSPARENT$/i.test(one('TRANSP'))){event=null;continue}
  const a=stamp(one('DTSTART')),b=stamp(one('DTEND')),rule=one('RRULE');
  if(a.type!==b.type||b.day<a.day||a.type==='time'&&b.t<=a.t||a.type==='date'&&b.day===a.day)fail();
  const uid=one('UID').slice(4)||a.day+'/'+b.day,revision=Number(one('SEQUENCE').slice(9)||0);
  let count=1,step=1;
  if(rule){
   if(a.type!=='date'||!/^RRULE:/i.test(rule))fail();
   const opts={};
   for(const pair of rule.slice(6).toUpperCase().split(';')){
    if(!/^(FREQ=(DAILY|WEEKLY)|(?:COUNT|INTERVAL)=[1-9]\d{0,2})$/.test(pair))fail();
    const [key,v]=pair.split('=');if(key in opts)fail();opts[key]=v
   }
   if(!opts.FREQ||!opts.COUNT)fail();
   count=+opts.COUNT;step=Number(opts.INTERVAL||1)*(opts.FREQ==='WEEKLY'?7:1)
  }
  if(count+slots.length>500)fail();
  for(let i=0;i<count;i++)slots.push({uid:i?uid+'#'+i:uid,revision,start:shift(a.day,step*i),finish:shift(b.day,step*i+(a.day===b.day?1:0))});
  event=null
 }
 if(event||!slots.length)fail();return slots
}
function inbox(w){
 return w.threads.map(t=>`<a class="thread" href="#messages/${+t.id}" ${thread==t.id?'aria-current="page"':''}><small>${t.partner==='Гость'?'Вы хозяин':'Вы гость'} · ${e(t.partner)} · №${+t.id} ${badge(t.unread)}</small>${e(t.title)}</a>`).join('')||'<p>Диалогов пока нет. <a class="textlink" href="#catalog">Найти жильё →</a></p>'
}
const tripRoutes=new Map(),closedTrips=new Set();
function alertLink(text){
 const id=String(text).match(/^(?:Бронь |Заявка )?№(\d+)\b/)?.[1];
 const ticket=String(text).match(/^(?:Обращение|Повторное обращение|Ответ по обращению|Новое обращение ·|Нет ключей ·) №(\d+)/)?.[1];
 if(ticket)return '<a class="textlink" href="#help/'+ticket+'">К обращению №'+ticket+'</a>';
 return tripRoutes.has(id)?'<a class="textlink" href="'+tripRoutes.get(id)+'">'+(closedTrips.has(id)?'Завершено · №':'Открыть №')+id+'</a>':''
}
function alertRows(alerts,pageSize=alerts.length){
 const groups=new Map();
 for(const a of alerts){
  const key=alertLink(a.body)||'Другие события';
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(a)
 }
 return [...groups].map(([key,rows])=>'<section class="panel"><h3>'+key+'</h3>'+rows.map(a=>`<article class="panel" data-notice="${+a.id}"><small>${date(a.created)} ${+a.seen?'':' · Новое'}</small><h3>${e(a.body)}</h3></article>`).join('')+'</section>').join('')+
 (pageSize===100?'<button data-alerts-before="'+Number(alerts.at(-1).id)+'">Показать более ранние</button>':'')
}
function watchControls(w){
 const slot=box.querySelector('[data-watch-slot]');
 if(!slot)return;
 const q=routeQuery();
 const home=q.get('home'),start=q.get('start'),finish=q.get('finish'),people=q.get('people')||'1';
 if(!home||w.mine?.some(h=>String(h.id)===home))return;
 const watch=w.watches?.find(x=>String(x.home)===home&&x.start===start&&x.finish===finish&&String(x.people)===people);
 slot.innerHTML=watch?'<p>Следим за датами · '+shortDate(start)+' — '+shortDate(finish)+'</p>'+form('dropWatch',null,hidden('watch',watch.id),'Отписаться'):
 form('watchDates',{id:home},hidden('start',start)+hidden('finish',finish)+hidden('people',people)+'<label class="attest"><input type="checkbox" required name="consent" value="yes">Получить одно уведомление в кабинете, если весь период освободится. Бронь автоматически не создаётся.</label>','Следить за датами')
}
function watchList(w){
 if(!w.watches?.length)return '';
 return '<section class="panel"><h2>Следим за датами</h2>'+w.watches.map(x=>'<div class="rule"><a class="textlink" href="/hub?'+e(new URLSearchParams({home:x.home,start:x.start,finish:x.finish,people:x.people}).toString())+'#catalog">'+e(x.title)+'</a><p>'+shortDate(x.start)+' — '+shortDate(x.finish)+' · гостей '+Number(x.people)+'</p>'+form('dropWatch',null,hidden('watch',x.id),'Отписаться')+'</div>').join('')+'</section>'
}
let noticeList=[];
function deadlineNotices(w){
 const pending=(w.stays||[]).filter(r=>+r.owner&&r.state==='pending'&&r.expires*1000>clockNow()).sort((a,b)=>a.expires-b.expires);
 return pending.length?'<section class="panel deadline-notices"><h2>Ожидают вашего ответа</h2>'+pending.map(r=>'<a class="shift-event" href="#incoming/'+Number(r.id)+'"><b>До '+date(r.expires)+' по вашему времени</b><span>'+e(r.title)+' · №'+Number(r.id)+'</span></a>').join('')+'</section>':''
}
function notices(w){
 noticeList=w.alerts;
 closedTrips.clear();for(const r of w.stays||[])if(['closed','past'].includes(r.group))closedTrips.add(String(r.id));
 tripRoutes.clear();for(const r of w.stays||[])tripRoutes.set(String(r.id),'#'+(+r.owner?'incoming':'stays')+'/'+Number(r.id));
 return '<div data-reply-queue>'+deadlineNotices(w)+'</div><details class="panel"><summary>Настройки связи</summary><p>Заявки, изменения поездок и ответы поддержки всегда видны в кабинете. Внешние рассылки отключены.</p>'+form('muteOffers',null,hidden('mute',w.muteOffers?'0':'1'),w.muteOffers?'Снять запрет на рекламные предложения':'Запретить рекламные предложения')+'</details>'+watchList(w)+(w.unread?form('ack',null,hidden('upto',w.alerts[0].id),'Отметить все прочитанными'):'')+'<div class="stack" data-events>'+(alertRows(w.alerts)||'<p>Новых событий пока нет</p>')+'</div>'
}
function showChat(data,older=false){
 const el=$('#messages'), rows=data.messages;
 if(!el||data.thread!=thread)return;
 const alert=$('.chat-layout .help-form');
 if(alert&&!alert.dataset.bank&&rows.some(m=>!+m.mine&&/(?:код|парол[ья]).{0,40}(?:смс|sms|банк|пуш|push)|(?:сообщ|продикт|пришли|назов|отправ|скинь).{0,35}код|cvv|cvc/iu.test(m.body))){
  alert.dataset.bank='1';
  const warning=document.createElement('p');warning.className='bank-alert';warning.role='alert';
  warning.textContent='Не сообщайте коды из СМС, пароли и данные карты. Для брони они собеседнику не нужны.';
  alert.before(warning)
 }
 if(alert&&!alert.dataset.warned&&rows.some(m=>!+m.mine&&/(перевед|скинь|отправьте|оплат|предоплат|задаток).{0,80}(карт|сбп|номер|ссылк|напрямую|счёт|счет)|в обход сайта/iu.test(m.body))){
  alert.dataset.warned='1';alert.open=true;
  const tip=document.createElement('p');tip.role='alert';tip.textContent='Возможна просьба об оплате вне сервиса. Не переходите по ссылкам и не сообщайте коды. Проверьте сумму в поездке. Если вас просят перевести деньги, отправьте обращение ниже.';
  alert.querySelector('summary').after(tip)
 }
 const html=rows.map(m=>`<article data-chat-message="${Number(m.id)}" class="${+m.mine?'mine':''}">${e(m.body)}<small>${date(m.created)} ${+m.mine&&+m.seen?' · Прочитано':''}</small></article>`).join('');
 const before=el.scrollHeight,near=before-el.clientHeight-el.scrollTop<65;
 if(older){el.insertAdjacentHTML('afterbegin',html);el.scrollTop+=el.scrollHeight-before}
 else{el.innerHTML=html;last=Number(rows.at(-1)?.id||0);if(near)el.scrollTop=el.scrollHeight}
 $('#older').hidden=rows.length<80;$('#older').dataset.before=rows[0]?.id||''
}
// Keep navigation metadata scoped to the current history entry. Never store messages or form values.
const backLink=document.createElement('a');
backLink.className='textlink';
backLink.hidden=true;
box.before(backLink);
let opening=null;
function setReturn(){
 const nested=nestedRoute.exec(location.hash);
 backLink.hidden=!nested;
 if(!nested)return;
 const parent=history.state?.parentRoute;
 const previous=parent?.slice(1).split('/')[0];
 const known=Object.hasOwn(names,previous);
 backLink.href=known?parent:'#'+nested[1];
 backLink.textContent='← '+names[known?previous:nested[1]];
 backLink.onclick=known?ev=>{
  if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return;
  ev.preventDefault();history.back()
 }:null;
}
function restorePosition(){
 const pos=history.state?.position;
 if(pos?.route===location.hash){
  const area=pos.trip?box.querySelector('[data-trip="'+Number(pos.trip)+'"]'):box;
  const link=[...(area?.querySelectorAll('a')||[])].find(a=>a.hash===pos.link);
  link?.focus({preventScroll:true});
  if($('.inbox'))$('.inbox').scrollTop=pos.inbox;
  if($('#messages'))$('#messages').scrollTop=pos.messages;
  window.scrollTo({top:pos.y,behavior:'instant'});
 }else if(thread){
  const chat=box.querySelector('.split section');
  if(chat){chat.tabIndex=-1;chat.focus({preventScroll:true});backLink.scrollIntoView({block:'start'})}
 }
}
async function render(message='',navigation=false){
 const key=++epoch;
 if(page==='incoming'&&box.querySelector('.request-filters'))inboxView.top=scrollY;
 [page,thread]=location.hash.slice(1).split('/');
 if(!page)page=({cabinet:'manage',trips:'stays','booking-status':'stays'})[location.pathname.slice(1).replace('.html','')];
 if(!Object.hasOwn(names,page))page='catalog';
 thread=page==='messages'&&/^\d+$/.test(thread)?thread:'';
 expandRail(false);
 setReturn();
 routeHeading();$('.intro .primary').hidden=page==='catalog';tabs({});box.innerHTML='';tell('Загрузка…');
 try{
  const requested=routeQuery().get('home');
  if(page==='catalog'&&requested!==null&&!/^[1-9][0-9]{0,8}$/.test(requested)){tell();listing(null);return}
  let w=page==='catalog'?await call('catalog',{home:routeQuery().get('home')||''}):await call('workspace');
  if(key!==epoch)return;
  const destination=location.hash.match(/^#stays\/([1-9]\d*)$/)?.[1];
  if(destination&&w.stays?.some(r=>!+r.owner&&String(r.id)===destination&&r.license?.phase==='due')){
   tell('Проверяем статус оплаты. Не оплачивайте повторно…');
   try{await call('paymentStatus',{stay:destination});w=await call('workspace');uncheckedPayments.delete(destination)}
   catch{uncheckedPayments.add(destination);message='Статус оплаты уточняется. Проверьте его в карточке поездки.'}
   if(key!==epoch)return
  }
  if(Array.isArray(w.stays))window.pathStats?.workspace(w);
  tabs(w);tell(message);
  if(page==='catalog'){
   homes=w.homes;catalog();
   const user=await call('me');
   if(key===epoch&&!user.user){
    const button=box.querySelector('[data-action=reserve] .primary');
    if(button){
     button.textContent='Войти и продолжить';
     const hint=document.createElement('small');
     hint.textContent='После входа проверьте сумму. Резерв на оплату действует 15 минут.';
     button.before(hint);
    }
   }
   if(key===epoch&&user.user){const state=await call('workspace');if(key===epoch){tabs(state);watchControls(state);connectHost(state)}}
  }
  if(page==='finance')finances(w);
  if(page==='manage')manage(w);
  if(page==='today')today(w);
  if(['stays','incoming'].includes(page)){
   reservations(w);
   const id=location.hash.split('/')[1];
   if(page==='incoming'&&!id&&inboxView.top)requestAnimationFrame(()=>{if(key===epoch)scrollTo(0,inboxView.top)});
   if(/^\d+$/.test(id)){
    const card=box.querySelector('[data-trip="'+id+'"]');
    if(card){card.tabIndex=-1;card.focus();card.scrollIntoView({block:'center'})}
   }
  }
  if(page==='claim')box.innerHTML=w.moderator?'<a href="#review">Перейти к модерации</a>':'<section class="panel">'+form('claim',null,field('Одноразовый код владельца','code','','password','required autocomplete="off"'),'Активировать')+'</section>';
  if(page==='review')reviewQueue(w);
  if(page==='help'){const result=await call('tickets');if(key===epoch)helpDesk(result.cases)}
  if(page==='notices')box.innerHTML='<div class="stack">'+notices(w)+'</div>';
  if(page==='messages'){
   const t=w.threads.find(t=>t.id==thread);
   box.innerHTML='<div class="split chat-layout '+(t?'thread-open':'thread-list')+'"><aside class="panel inbox">'+(inbox(w)||'<p>Пока нет диалогов</p>')+'</aside><section class="panel">'+(t?'<a class="chat-return textlink" href="#messages">← Все диалоги</a>'+`<h2>${e(t.title)}</h2><small>${t.partner==='Гость'?'Вы хозяин':'Вы гость'} · ${e(t.partner)} · №${+t.id}</small>${chatTrips(w,t)}<p>Не переводите предоплату по ссылке из чата или на личную карту.</p>${helpForm(null,t.id)}<button id="older" hidden>Ранее</button><div id="messages" role="log"></div>`+form('send',null,area('Ваш ответ','text',1000),'Отправить',true):'Выберите диалог')+'</section></div>';
   if(t?.partner==='Гость')replyTemplates();
   if(t&&backLink.hash==='#messages')backLink.hidden=true;
   if(t){const data=await call('chat',{thread});if(key===epoch){showChat(data);$('#messages').scrollTop=$('#messages').scrollHeight;t.unread=0;tabs(w);$('.inbox').innerHTML=inbox(w)}}
  }
  if(navigation&&key===epoch)restorePosition();
 }catch(err){if(key===epoch)failure(err)}
}
box.onclick=async ev=>{
 const b=ev.target.closest('.days button')||ev.target,key=epoch;
 try{
  if(b.dataset.event){
   const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
   const id=Number(b.dataset.event);
   const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Prostoria//Trips//RU','BEGIN:VEVENT','UID:stay-'+id+'@stayra.ru','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(b.dataset.begin*1000),'DTEND:'+stamp(b.dataset.end*1000),'SUMMARY:Простория · поездка','URL:https://stayra.ru/hub#stays/'+id,'END:VEVENT','END:VCALENDAR',''];
   downloadText('trip-'+id+'.ics',lines.join('\r\n'),'text/calendar');return
  }
  if(b.dataset.alertsBefore){
   b.disabled=true;
   try{
    const older=await call('olderAlerts',{before:b.dataset.alertsBefore});
    if(key!==epoch||!b.isConnected)return;
    noticeList=noticeList.concat(older.alerts);
    b.parentElement.innerHTML=alertRows(noticeList,older.alerts.length);
    const first=box.querySelector('[data-notice="'+Number(older.alerts[0]?.id)+'"]');
    b.remove();if(first){first.tabIndex=-1;first.focus()}else tell('Это все уведомления')
   }finally{b.disabled=false}
   return
  }
  if(b.matches('[data-enable-host]')){
   b.disabled=true;
   try{
    const {user}=await call('me');
    if(!user||key!==epoch)return render();
    await call('save',{nickname:user.nickname,mode:'host'});
    if(key===epoch)await render()
   }finally{b.disabled=false}
   return
  }
  if(b.dataset.nextStay){
   const edit=box.querySelector('[data-action=reprice]');
   edit.elements.start.value=b.dataset.nextStay;
   edit.elements.finish.value=b.dataset.end;
   edit.requestSubmit();return
  }
  if(b.matches('[data-print-trip]')){
   const sheet=b.closest('.trip').querySelector('.trip-paper').cloneNode(true);
   sheet.classList.add('paper-copy');document.body.append(sheet);
   try{window.print()}finally{sheet.remove()}
   return
  }
  if(b.matches('[data-arrival]')){
   const trip=b.closest('.trip'),out=trip.querySelector('.arrival-info');
   if(!out.hidden)return clearArrival();
   clearArrival();out.hidden=false;out.textContent='Проверяем доступ…';b.disabled=true;
   try{
    const {info,remaining}=await call('arrivalInfo',{stay:trip.dataset.trip});
    if(key!==epoch||document.hidden||out.hidden)return;
    const zoom=document.createElement('button');zoom.type='button';zoom.textContent='Увеличить инструкцию';zoom.setAttribute('aria-pressed','false');
    zoom.onclick=()=>{const big=out.classList.toggle('large-guide');zoom.textContent=big?'Обычный размер':'Увеличить инструкцию';zoom.setAttribute('aria-pressed',String(big))};
    out.classList.remove('large-guide');
    out.textContent=[info.guestAddress,info.guestArrival].filter(Boolean).join('\n')||'Попросите инструкцию у хозяина в переписке.';
    out.append(document.createElement('br'),zoom);
    setTimeout(()=>{if(out.contains(zoom)){out.textContent='';out.hidden=true}},Math.min(60000,remaining*1000))
   }catch(err){out.textContent=err.status?err.message:'Нет связи. Повторите запрос.'}
   finally{b.disabled=false}
   return
  }
  if(b.dataset.step)return shiftPhoto(b.closest('.gallery'),b.dataset.step);
  if(b.dataset.move){
   const el=b.closest('.month');drawMonth(el,+b.dataset.move);
   el.querySelector('[data-move="'+b.dataset.move+'"]').focus({preventScroll:true});return
  }
  if(b.dataset.guestDay){
   if(b.dataset.reason)b.closest('.month').querySelector('.date-guide span').textContent=shortDate(b.dataset.guestDay)+' · '+b.dataset.reason;
   else if(b.getAttribute('aria-disabled')!=='true')guestDate(b);
   return
  }
  if(b.dataset.day)return selectDay(b.closest('.month'),b);
  if(b.hasAttribute('data-retry')||b.hasAttribute('data-refresh-help'))return render();
  if(b.id==='older'){const data=await call('chat',{thread,before:b.dataset.before});if(key===epoch)showChat(data,true)}
  if(b.hasAttribute('data-copy')){const input=b.previousElementSibling;input.select();await navigator.clipboard.writeText(input.value);b.textContent='Скопировано'}
 }catch(err){if(key===epoch)failure(err)}
};
box.onsubmit=async ev=>{
 ev.preventDefault();if(busy)return;
 const f=ev.target,key=epoch,{action,home,version}=f.dataset;
 const data={home,version,...Object.fromEntries(new FormData(f))};
 if(action==='report'&&f.querySelector('[data-trip-issue]')){
  const entry=tripIssues[data.topic];
  if(!entry||!data.text.trim()){tell('Выберите тему и опишите ситуацию.',true);return}
  data.topic=entry[1];data.text=entry[0]+'. '+data.text.trim();
 }
 if(action==='edit'){
  const plan=[...f.querySelectorAll('[data-rows] .fields')].map(row=>({type:row.querySelector('select').value,places:+row.querySelector('input').value}));
  if(plan.length&&(plan.length!==+data.rooms||plan.reduce((sum,r)=>sum+r.places,0)!==+data.beds||+data.beds>+data.capacity)){tell('Проверьте число комнат, сумму спальных мест и вместимость.',true);return}
  data.roomPlan=JSON.stringify(plan);
  data.units=data.kind==='Отель'&&data.unitList.trim()?data.unitList.split(',').map(x=>x.trim()):[];
  delete data.unitList
 }
 if(action==='edit'&&!!data.longNights!==!!data.longPercent){
  tell('Заполните срок и процент скидки или очистите оба поля.',true);
  f.elements[data.longNights?'longPercent':'longNights'].focus();return
 }
 if(action==='edit')for(const name of ['amenities','noArrival','noDeparture'])data[name]=new FormData(f).getAll(name);
 busy=true;tell();const button=ev.submitter||f.querySelector('button');button.disabled=true;button.setAttribute('aria-busy','true');
 try{
  if(action==='occupancy'||action==='extendPreview'){await previewExtra(f,data,key);return}
  if(action==='businessDraft'||action==='periodReport'){
   if(action==='periodReport')f.nextElementSibling.replaceChildren();
   const current=await call('workspace');
   if(key!==epoch)return;
   if(action==='periodReport'&&(data.start!==f.elements.start.value||data.finish!==f.elements.finish.value||data.property!==f.elements.property.value||data.basis!==f.elements.basis.value))return;
   if(action==='businessDraft')businessDraft(current.stays.find(r=>String(r.id)===data.stay),data);
   else showReport(f,current.stays,data);
   return
  }
  if(action==='reprice'){
   if(data.start>=data.finish)throw Error('Выезд должен быть позже заезда');
   const url=new URL(location.href);
   for(const name of ['start','finish','people'])url.searchParams.set(name,data[name]);
   history.replaceState(null,'',url);
   quotes.clear();await render();box.querySelector("#summary button")?.focus();return
  }
  if(action==='filter'){homes=[];quotes.clear();$('#results').replaceChildren();const fresh=await call('catalog');if(key===epoch){homes=fresh.homes;results(data)}return}
  let op=action;
  if(op==='licenseAction'&&!confirm(({report:'Это учебная отметка. Реальный перевод не нужен.',verify:'Вы сверили сумму и номер тестового поступления?',missing:'В тестовой выписке нет операции?',refund:'Подтвердить полный учебный возврат и аннулировать учебный чек?'})[data.step]))return;
  if(op==='moveQuote'){
   if(data.finish<=data.start)throw Error('Выезд должен быть позже заезда');
   tell('Проверяем даты и стоимость…');
   const offer=await call(op,data);
   if(key!==epoch)return;
   tell();
   if(!await confirmMove(offer)||key!==epoch)return;
   op='moveRequest';data.revision=offer.revision;
  }
  if(op==='moveDecision'&&!confirm(({accepted:'Заменить даты и стоимость брони? Прежние даты освободятся.',rejected:'Отклонить перенос и сохранить бронь?',withdrawn:'Отозвать запрос и сохранить бронь?'})[data.choice]))return;

  if(op==='archiveDemo'){
   data.legacy=oldDemo();
   if(!confirm('Сохранить просмотренные данные в вашем личном архиве на сервере?'))return
  }
  if(op==='earlyAnswer'&&!confirm(data.answer==='yes'?'Свободно к этому часу? Разрешить ранний заезд без доплаты?':'Отказать в раннем заезде и оставить обычное время?'))return;
  if(op==='confirmCheckout'&&!confirm('Вы проживали в этом жилье и уже выехали?'))return;
  if(op==='feedback'&&!confirm('Отправить отзыв на проверку? После отправки изменить его нельзя.'))return;
  if(op==='reserve'){
   if(f.pendingOffer){
    const checked=await call('reservationResult',{offer:f.pendingOffer});
    if(checked.stay){window.pathStats?.sent(checked.stay,home);location.hash='stays';return}
    delete f.pendingOffer
   }
   const terms=quotes.get(+home);
   if(!terms)return;
   tell('Проверяем свободные ночи и стоимость…');
   let fresh;
   try{fresh=await call('quote',{bookingMode:'instant-v1',home,kids:data.kids,animal:data.animal,early:data.early,start:terms.start,finish:terms.finish,people:terms.people})}
   catch(err){
    if(err.status!==401||key!==epoch)throw err;
    const back=new URLSearchParams({home,city:homes.find(x=>+x.id===+home)?.city||'',prior:terms.total,kids:data.kids,animal:data.animal,early:data.early,start:terms.start,finish:terms.finish,people:terms.people});
    const item=homes.find(x=>+x.id===+home);
    try{
     if(item)sessionStorage.setItem('prostoria.tripPreview',JSON.stringify({
      at:Date.now(),home:String(home),title:item.title,city:item.city,start:terms.start,finish:terms.finish,
      people:terms.people,total:terms.total,deposit:item.details?.deposit
     }));
     else sessionStorage.removeItem('prostoria.tripPreview');
    }catch{}
    location.assign('/account?'+back);return
   }
   if(key!==epoch)return;
   tell();
   const s=fresh.snapshot;
   checkQuote(s,terms,home);
   if(+version!==+s.version){
    const changes=ruleChanges(homes.find(x=>+x.id===+home)?.details,s.rules);
    tell(['Хозяин изменил объявление.',...changes,'Обновите карточку и подтвердите условия заново.'].join(' '),true);
    const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Обновить условия';
    refresh.onclick=()=>location.reload();note.append(refresh);return
   }
   const [profile]=await Promise.all([call('me'),call('workspace')]);
   if(key!==epoch||!profile.user)throw Error('Сеанс завершён. Войдите заново.');
   if(!await confirmOffer(terms,fresh,profile.user)||key!==epoch)return;
   f.hostNote=fresh.hostNote;
   if(s.settlement?.licenseDemo||s.settlement?.licenseLive)data.acceptLicense=s.settlement.version;
   Object.assign(data,terms,{bookingMode:'instant-v1',offer:fresh.offer,total:String(s.totalMinor/100),
    quote:Object.fromEntries(Object.entries(s.dailyMinor).map(([d,n])=>[d,n/100]))})
  }
  if(op==='decision'&&data.state==='cancelled'){
   const trip=f.closest('.trip');
   const consequence=trip.querySelector('[data-print-trip]')?'Даты освободятся. Инструкции станут недоступны.':'Хозяин больше не сможет принять заявку.';
   const fresh=(await call('workspace')).stays.find(r=>String(r.id)===data.stay);
   if(key!==epoch)return;
   if(!fresh||fresh.start!==data.bookedStart||fresh.finish!==data.bookedFinish||!['approved','pending'].includes(fresh.state)||fresh.arriveAt*1000<=clockNow())throw Error('Условия изменились. Обновите поездку перед отменой.');
   const deadline=localDeadline(fresh);
   const recipient=fresh.snapshot?.settlement?.licenseLive?'Возврат онлайн-платежа — плательщику через ЮKassa.':'Прямые расчёты — с хозяином.';
   if(!confirm('Отменить №'+data.stay+' · '+fresh.title+'?\n'+fresh.start+' — '+fresh.finish+'\n'+consequence+'\n'+deadline+'\n'+recipient+'\n'+refundText(fresh)))return
  }
  if(op==='decision'&&data.state!=='cancelled'&&!confirm(({approved:f.closest('[data-license]')?'Согласовать указанную сумму при заселении и открыть резерв на 15 минут?':'Подтвердить бронь с расчётом напрямую при заселении? При нехватке мест другие заявки будут отклонены.',declined:'Отклонить заявку?',cancelled:'Подтвердить отмену?'})[data.state]))return;
  if(op==='upload'){tell('Подготавливаем фото…');data.jpeg=await encodePhoto(data.file);delete data.file;if(key!==epoch)return}
  if(op==='erase'&&!confirm('Удалить фото из редактируемой версии?'))return;
  if(op==='rest'&&!confirm('Скрыть «'+(f.closest('article')?.querySelector('h2')?.textContent||'объект')+'» из поиска и закрыть неподтверждённые заявки? Действующие брони, поездки гостей и блокировки сохранятся.'))return;
  if(op==='unblock'&&!confirm('Снять ручную блокировку за весь период '+data.start+' → '+data.finish+'? Доступные ночи снова появятся в поиске. Брони и ограничения других календарей сохранятся.'))return;
  if(op==='rate'&&!rateCheck(f,data))return;
  if(op==='undoRate'&&!confirm('Восстановить прежние тарифы за весь период? При последующих изменениях откат будет заблокирован.'))return;
  if(op==='resetRate'){op='rate';data.price=''}

  if(action==='send'){
   if(data.arrivalStay){
    if(data.from===data.until){tell('Укажите разное время начала и конца интервала.',true);return}
    data.text='Поездка №'+data.arrivalStay+'. Планирую приехать с '+data.from+' до '+data.until+(data.until<data.from?' следующего дня':'')+' по местному времени. Подтвердите, пожалуйста, возможность заезда.';
    delete data.from;delete data.until;delete data.arrivalStay
   }
   if(thread)data.thread=thread;
   if(sending.get(f)?.text!==data.text)sending.set(f,{text:data.text,id:crypto.randomUUID()});
   data.requestId=sending.get(f).id;
  }
  if(action==='subscribe'&&!confirm('Разрешить серверу регулярно читать занятые даты по указанной ссылке?'))return;
  if(action==='pause'&&!confirm('Остановить новые заявки и скрыть жильё из поиска?'))return;
  if(['approve','return','pause','recheck'].includes(action)){op='review';data.decision=action}
  if(action==='import'||action==='clear'){
   op='import';
   if(data.file?.size>2000000)throw Error('Файл больше 2 МБ');
   data.slots=data.file?parseICS(await data.file.text(),calendars.get(+home)?.zone):[];delete data.file;
   if(action==='clear'){if(!confirm('Отключить выбранный канал и снять только его блокировки?'))return;data.clear='yes'}
   const diff=await call('previewImport',data);
   if(key!==epoch||!await previewChanges(diff)||key!==epoch)return;
   data.token=diff.token;
   if(diff.holds.length&&!diff.conflicts.length)data.resolved='yes';
  }
  if(['revoke','feed'].includes(op)&&!confirm('Прежняя ссылка перестанет работать. Продолжить?'))return;
  if(op==='archive'&&!confirm('Убрать объект в архив?'))return;
  let res;
  try{res=op==='edit'&&f.commitEdit?await f.commitEdit(data):await call(op,data)}
  catch(err){
   if(op==='payOnline'){if(key===epoch)paymentUncertain(data.stay);return}
   if(op==='paymentStatus'&&f.closest('[data-trip]')?.querySelector('[data-action=payOnline]')){if(key===epoch)paymentUncertain(data.stay);return}
   if(op==='reserve'&&(!err.status||err.status>=500)){
    f.pendingOffer=data.offer;
    tell('Проверяем, сохранилась ли заявка…');
    try{res=await call('reservationResult',{offer:data.offer})}
    catch{throw Error('Статус заявки неизвестен. Откройте «Мои поездки» после подключения.')}
    if(!res.stay)throw Error('Заявка пока не найдена. Повторно проверьте поездки перед отправкой.')
   }else{
   if(err.status||key!==epoch||!['decision','send'].includes(op))throw err;
   tell(op==='send'?'Проверяем отправку сообщения…':'Проверяем, сохранилась ли заявка…');
   try{res=await call(op,data)}
   catch(retry){if(retry.status)throw retry;if(op==='send')throw Error('Нет ответа. Повторите отправку без изменения текста.');throw Error('Ответ не получен. Проверьте раздел «Заявки» перед повторной отправкой.')}
   }
  }
  if(key!==epoch)return;
  if(op==='report'){location.hash='help/'+Number(res.ticket);return}
  if(op==='archiveList'){
   $('.archives').innerHTML=res.archives.map(a=>'<pre class="archive-text">'+e(JSON.stringify(typeof a.payload==='string'?JSON.parse(a.payload):a.payload,null,2))+'</pre>').join('')||'<p>Архив пуст</p>';return
  }
  if(op==='archiveDemo'){tell('Копия сохранена');return}
  if(op==='instantOpen'||op==='instantClose'){await render(op==='instantOpen'?'Ночи открыты для мгновенной брони':'Мгновенная оплата отключена на выбранные даты');return}
  if(op==='reserve'&&res.stay&&data.bookingMode==='instant-v1'){
   window.pathStats?.sent(res.stay,home);
   if(f.hostNote){
    const text=f.hostNote;delete f.hostNote;
    const packet={home,text,requestId:'booking-note-'+String(res.stay).padStart(12,'0')};
    try{await call('send',packet)}
    catch{
     if(key!==epoch)return;
     alert('Резерв №'+Number(res.stay)+' создан. Доставку сообщения подтвердить не удалось. Проверьте чат после оплаты.')
    }
    if(key!==epoch)return
   }
   data.stay=String(res.stay);
   try{res=await call('payOnline',{stay:data.stay});op='payOnline'}
   catch{if(key===epoch)paymentUncertain(data.stay);return}
   if(key!==epoch)return
  }
  if(op==='payOnline'){
   if(res.url){
    try{const href=paymentDestination(res.url);bankVisit(data.stay,true);location.assign(href)}
    catch{paymentUncertain(data.stay)}
    return
   }
   if(location.hash!=='#stays/'+data.stay)location.hash='stays/'+data.stay;
   else await render();
   return
  }
  if(op==='paymentStatus'){
   uncheckedPayments.delete(String(data.stay));
   await render('Заявка №'+Number(data.stay)+' · '+(licenseNames[res.phase]||'Статус уточняется'));
   return
  }
  if(op==='reserve'){window.pathStats?.sent(res.stay,home);location.hash='stays';return}
  if(op==='feed'){
   const out=f.closest('details').querySelector('.secret');
   out.innerHTML='<p>Скопируйте сейчас. Повторно ссылка не показывается.</p><input readonly aria-label="Адрес iCal"><button data-copy>Скопировать</button>';
   out.querySelector('input').value=api+'?calendar='+res.secret;return
  }
  if(op==='send'){
   sending.delete(f);if(!thread){location.hash='messages/'+res.thread;return}
   if(f.elements.text.value===data.text)f.reset();showChat(res);$('#messages').scrollTop=$('#messages').scrollHeight;return
  }
  if(op==='review'){await render(({approve:'Объявление опубликовано',pause:'Приём заявок приостановлен',recheck:'Назначена повторная проверка'})[action]||'Замечание отправлено хозяину');return}
  if(op==='claim'){location.hash='review';return}
  await render(res.conflict?'Спорные даты закрыты. Сверьте их с другой площадкой.':({decision:'Заявка №'+Number(data.stay)+' · '+({approved:'Согласие сохранено',declined:'Отклонена',cancelled:'Отменена'}[data.state]||'Статус обновлён'),confirmCheckout:'Выезд подтверждён. Теперь можно оставить отзыв.',transportInterest:data.answer==='remove'?'Ответ удалён':'Ответ сохранён. Трансфер не заказан.',rateGuest:'Оценка сохранена',watchDates:'Подписка добавлена в уведомления',dropWatch:'Подписка отключена',feedback:'Отзыв отправлен на проверку',judgeReview:'Решение сохранено',replyReview:'Ответ отправлен на проверку',flagReview:'Жалоба отправлена модератору',moveRequest:'Запрос отправлен. Прежняя бронь действует.',moveDecision:data.choice==='accepted'?'Поездка перенесена':'Прежние даты сохранены',edit:'Черновик сохранён',submit:'Отправлено на проверку',review:'Решение сохранено',revoke:'Ссылка отозвана'})[op]||'Изменения сохранены');
  if(op==='decision'){
   const trip=box.querySelector('[data-trip="'+Number(data.stay)+'"]');
   if(trip&&!trip.hidden){
    trip.tabIndex=-1;trip.focus({preventScroll:true});trip.scrollIntoView({block:'start'})
   }else{note.tabIndex=-1;note.focus()}
   return
  }
  const card=$('#home-'+Number(home||res.home));
  if(card?.querySelector('.uploads')&&['reorder','cover','upload','erase','rate','undoRate','edit'].includes(op))card.querySelector(['rate','undoRate'].includes(op)?'.pricing':'.uploads').open=true;
  if(card&&['block','unblock','import','revoke','subscribe','refreshChannel'].includes(op))card.querySelector('.inventory-calendar').open=true;
  (card||note).scrollIntoView({block:'nearest'})
 }catch(err){if(key===epoch){
  if(action==='transportInterest'){
   let msg=f.querySelector('[role=status]');
   if(!msg){msg=document.createElement('p');msg.role='status';f.append(msg)}
   msg.textContent='Не удалось подтвердить ответ. Данные брони не изменились. Обновите поездки перед повтором.';return
  }
  failure(err);if(action==='upload'&&button.isConnected)button.textContent='Повторить загрузку'}}
 finally{busy=false;button.disabled=false;button.removeAttribute('aria-busy');if(!navigator.onLine)dispatchEvent(new Event('offline'))}
};
let polling=false;
async function refreshWorkspace(){
 if(document.hidden||busy||polling)return;
 if($('[data-retry]'))return render();
 if(page==='catalog'||!box.querySelector('form,.inbox,.stack,.grid-hub'))return;
 const key=epoch;polling=true;
 try{
  const w=await call('workspace');
  if(key!==epoch||busy)return;
  tabs(w);
  if(['incoming','stays'].includes(page))for(const el of box.querySelectorAll('.arrival-info:not([hidden])')){
   if(!w.stays.some(r=>r.id==el.closest('.trip').dataset.trip&&r.state==='approved'&&(!r.license||r.license.phase==='paid')&&(!r.accessFrom||r.accessFrom*1000<=clockNow()&&r.accessUntil*1000>clockNow())))clearArrival()
  }
  if(page==='today'&&!box.contains(document.activeElement)&&!box.querySelector('.night-tip details[open]'))today(w);
  if(['incoming','stays'].includes(page)&&!box.contains(document.activeElement)&&!box.querySelector('details[open]'))reservations(w);
  if(page==='notices'){
   const queue=box.querySelector('[data-reply-queue]');
   if(queue&&!queue.contains(document.activeElement)){
    const content=deadlineNotices(w);
    if(queue.innerHTML!==content)queue.innerHTML=content
   }
   const first=box.querySelector('[data-notice]');
   if(Number(first?.dataset.notice||0)!==Number(w.alerts[0]?.id||0)||w.alerts.some((a,i)=>+a.seen!==+noticeList[i]?.seen)){
    if(box.contains(document.activeElement)||box.querySelectorAll('[data-notice]').length>100){
     if(!box.querySelector('[data-refresh-help]'))box.insertAdjacentHTML('afterbegin','<button data-refresh-help>Обновить уведомления</button>');
    }else box.innerHTML='<div class="stack">'+notices(w)+'</div>';
   }
  }
  if(page==='messages'&&$('.inbox')){
   $('.inbox').innerHTML=inbox(w);
   const t=w.threads.find(t=>t.id==thread);
   if(thread&&!t)return render();
   if(t&&+t.lastId!==last){const data=await call('chat',{thread});if(key===epoch&&!busy&&+data.messages.at(-1)?.id>last){showChat(data);t.unread=0;tabs(w);$('.inbox').innerHTML=inbox(w);tabs(w)}}
  }
 }catch(err){if(key===epoch)failure(err)}finally{polling=false}
}
let calendarCheck=0;
async function checkGuestCalendar(){
 const edit=box.querySelector('[data-action=reprice]');
 if(document.hidden||page!=='catalog'||busy||!edit)return;
 const seq=++calendarCheck,key=epoch,id=routeQuery().get('home');
 if(!id)return;
 const valid=()=>seq===calendarCheck&&key===epoch&&edit.isConnected&&!busy;
 try{
  const fresh=await call('catalog',{home:id});
  if(!valid())return;
  const h=fresh.homes.find(x=>String(x.id)===id),old=calendars.get(+id);
  if(h&&JSON.stringify(h)===JSON.stringify(old))return;
  if(h&&old){
   Object.assign(old,h);
   const month=box.querySelector('.calendar-link .month');
   if(month)drawMonth(month);
  }
  edit.dispatchEvent(new Event('input',{bubbles:true}));
  $('#summary').textContent=h?'Условия изменились. Проверьте выбранные даты и новую цену.':'Жильё больше не доступно. Вернитесь к поиску.';
 }catch{
  if(!valid())return;
  edit.dispatchEvent(new Event('input',{bubbles:true}));
  $('#summary').textContent='Не удалось обновить календарь. Проверьте даты ещё раз.'
 }
}
document.addEventListener('visibilitychange',checkGuestCalendar);
setInterval(refreshWorkspace,15000);
addEventListener('online',refreshWorkspace);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshWorkspace()});
addEventListener('hashchange',routeChange);
addEventListener('pageshow',ev=>{if(ev.persisted)render('',true)});
render()
})();
