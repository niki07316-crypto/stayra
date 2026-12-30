window.hubCore=({$,box,e,api,sync,render,ledgerLines,exportLedger,movementTable,getOpening,setOpening})=>{
async function call(action,data={}){
 if(!navigator.onLine)throw Object.assign(Error('Нет сети. Проверьте даты и цену после подключения.'),{status:503});
 const r=await fetch(api,{method:'POST',credentials:'include',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(15000)});
 const result=await r.json().catch(()=>{throw Error('Сервер вернул нечитаемый ответ. Повторите загрузку.')});
 if(action==='catalog' && r.ok && (!Array.isArray(result?.homes)||result.homes.some(h=>!h||!Number.isInteger(+h.id)||+h.id<1||typeof h.city!=='string'||!Array.isArray(h.periods))))throw Error('Некорректный ответ каталога. Повторите загрузку.');
 if(!r.ok)throw Object.assign(new Error((result?.error||'Ошибка сервера')+(/^[a-f0-9]{16}$/.test(result?.trace)?' · Код '+result.trace:'')),{status:r.status});
 sync(action,result);
 return result
}

const date=t=>new Date(t*1000).toLocaleString('ru',{dateStyle:'short',timeStyle:'short'});
const money=n=>Number(n).toLocaleString('ru')+'\u00a0₽';

const form=(action,h,fields,label,primary=false)=>`<form data-action="${action}" data-home="${Number(h?.id)||''}" data-version="${Number(h?.version)||0}">${fields}<button class="${primary?'primary':''}">${label}</button></form>`;
const field=(label,key,value='',type='text',opts='required')=>`<label>${label}<input type="${type}" name="${key}" value="${e(value??'')}" ${opts}></label>`;
const area=(label,key,n,value='')=>`<label>${label}<textarea name="${key}" maxlength="${n}" required>${e(value??'')}</textarea></label>`;
const range=(opts='required')=>'<div class="fields">'+field('Заезд','start','','date',opts)+field('Выезд','finish','','date',opts)+'</div>';
const hidden=(k,v)=>'<input type="hidden" name="'+k+'" value="'+e(v)+'">';

const shortDate=d=>new Date(d+'T00:00:00Z').toLocaleDateString('ru',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const nestedRoute=/^#(stays|incoming|messages)\/[1-9]\d*$/;
box.addEventListener('click',ev=>{
 const a=ev.target.closest('a[href^="#"]');
 if(!a||ev.defaultPrevented||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||
    !nestedRoute.test(a.hash)||a.hash===location.hash)return;
 const pos={route:location.hash,y:scrollY,inbox:$('.inbox')?.scrollTop||0,
   messages:$('#messages')?.scrollTop||0,link:a.hash,trip:a.closest('[data-trip]')?.dataset.trip};
 history.replaceState({...history.state,position:pos},'');
 setOpening({url:a.href,source:location.hash});
});
function routeChange(){
 if(getOpening()?.url===location.href)history.replaceState({parentRoute:getOpening().source},'');
 setOpening(null);
 render('',true)
}

const checkTitles={dispute:'Открыт спор',difference:'Суммы расходятся',hold:'Операция в обработке',pending:'Ожидает сверки',matched:'Сверено',empty:'Без операций'};
function statementPanel(o){
 const c=o.check;
 if(!c||!o.movements?.length)return '';
 const input=(title,key)=>field(title,key,'','text','required inputmode="decimal"');
 const log=c.log.map(x=>'<p>'+date(x.created)+' · '+e(x.actor)+' · '+(x.source==='bank'?'Банк':'ЮKassa')+' №'+e(x.proof)+'<br>'+money(x.gross/100)+' − '+money(x.cost/100)+' → '+money(x.net/100)+' · '+e(checkTitles[x.result])+'</p>').join('');
 return '<h4>'+e(checkTitles[c.state])+'</h4>'+log+
 (['hold','dispute'].includes(c.state)?'<p>Сверка приостановлена</p>':'<details><summary>Сверить с выпиской</summary><p>Все операции брони за весь срок с учётом возвратов. Запись в журнале не переводит деньги.</p>'+
 form('checkStatement',null,hidden('stay',o.stay)+hidden('stamp',c.stamp)+hidden('ref',o.movements[0].ref)+
 '<label>Источник<select name="source"><option value="bank">Банк</option><option value="provider">ЮKassa</option></select></label>'+
 field('Номер строки выписки без персональных данных','proof','','text','required pattern="[A-Za-z0-9\\-]{4,36}"')+
 input('Платёж за вычетом возвратов, ₽','gross')+input('Удержано, ₽','cost')+input('Зачислено, ₽','net'),'Записать результат')+'</details>');
}
function operatorView(list){
 box.innerHTML='<section class="panel"><h2>Сверка операций</h2><p>Даты по Москве. Проживание и залог исключены. Оформите чек или корректировку в «Мой налог» и передайте документ гостю. Отметка здесь только для учёта.</p><div class="fields">'+field('С','from','','date','')+field('По','to','','date','')+'</div><label>Документы<select id="receipt-filter"><option value="all">Все операции</option><option value="missing">Без отметки</option><option value="issue">Нужен чек</option><option value="correction">Нужна корректировка</option></select></label><label><input type="checkbox" id="unresolved"> Только нерешённые сверки</label><p role="status" id="net"></p><button id="finance-export">Скачать операции CSV</button></section><div id="statements"></div>';
 const day=t=>new Date((Number(t)+10800)*1000).toISOString().slice(0,10);
 const button=$('#finance-export'),net=$('#net'),cards=$('#statements');
 let version=0;
 const refresh=()=>{
  const turn=++version,from=$('[name=from]').value,to=$('[name=to]').value;
  const mode=$('#receipt-filter').value,open=$('#unresolved').checked;
  const filter=items=>items.filter(o=>o.production&&(!open||o.check?.state!=='matched'))
   .map(o=>({...o,movements:(o.movements||[]).filter(x=>(!from||day(x.at)>=from)&&(!to||day(x.at)<=to)&&
   (mode==='all'||(!x.receipt&&(mode==='missing'||(mode==='issue'?x.minor>0:x.minor<0)))))}))
   .filter(o=>o.movements.length);
  const rows=filter(list),ops=rows.flatMap(o=>o.movements);
  const sum=sign=>money(ops.reduce((n,x)=>n+Math.max(0,sign*x.minor),0)/100);
  net.textContent=from&&to&&to<from?'Проверьте порядок дат':rows.length?'По фильтру · поступления '+sum(1)+' · возвраты '+sum(-1)+' · итог '+money(ops.reduce((n,x)=>n+x.minor,0)/100)+' · без отметки '+ops.filter(x=>!x.receipt).length:'Нет операций по выбранным условиям';
  button.disabled=!rows.length;
  button.onclick=async()=>{
   button.disabled=true;
   try{
    const w=await call('workspace');
    if(!button.isConnected||turn!==version)return;
    if(!w.productionFinance||!Array.isArray(w.finance)){
     box.textContent='Доступ к финансовой панели закрыт.';return
    }
    const current=filter(w.finance);
    if(JSON.stringify(ledgerLines(rows))!==JSON.stringify(ledgerLines(current))){
     list=w.finance;refresh();net.textContent='Операции изменились. Проверьте обновлённый список и повторите выгрузку. '+net.textContent;return
    }
    exportLedger(current)
   }catch{if(button.isConnected&&turn===version)net.textContent='Не удалось проверить доступ. Файл не создан. Повторите при подключении.'}
   finally{if(button.isConnected&&turn===version)button.disabled=false}
  };
  cards.innerHTML=rows.map(o=>'<article class="panel" style="overflow-wrap:anywhere"><h3>Бронь №'+Number(o.stay)+'</h3>'+movementTable(o,true)+statementPanel({...o,movements:list.find(r=>r.stay===o.stay).movements})+'</article>').join('');
  if(mode!=='all')cards.querySelectorAll('.money-events').forEach(el=>el.open=true)
 };
 box.querySelectorAll('input,select').forEach(x=>x.onchange=refresh);
 refresh()
}
return {call,date,money,form,field,area,range,hidden,shortDate,nestedRoute,routeChange,operatorView};
};
