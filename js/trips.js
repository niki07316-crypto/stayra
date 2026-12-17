(function(){
  var S=Stayra, esc=S.esc;
  var examples=[
    {id:'t1',listing:'l1',st:'upcoming',title:'Светлая квартира у Маяковской',city:'Москва',img:'img/moscow.jpg',host:'Анна Соколова',price:4200,from:'2027-01-04',to:'2027-01-08',guests:2,label:'Предоплачена',lc:'chip-ok',note:'Предоплата внесена. Остаток вы платите хозяину напрямую при заезде.'},
    {id:'t2',listing:'l11',st:'upcoming',title:'Апартаменты в Адлере, 400 м до моря',city:'Сочи',img:'img/sochi.jpg',host:'Мария Орлова',price:5400,from:'2027-02-12',to:'2027-02-19',guests:3,label:'Подтверждена',lc:'chip-warn',note:'Хозяин согласился. Внесите предоплату, иначе даты освободятся. Срок оплаты уточняется.',pay:true},
    {id:'t3',listing:'l6',st:'completed',title:'Студия на Петроградке',city:'Санкт-Петербург',img:'img/spb.jpg',host:'Анна Соколова',price:3100,from:'2026-11-06',to:'2026-11-09',guests:2,label:'Завершена',lc:'',note:'Поездка закончилась. Расскажите, как всё прошло.'},
    {id:'t4',listing:'l16',st:'completed',title:'Квартира у улицы Баумана',city:'Казань',img:'img/kazan.jpg',host:'Игорь Беляев',price:2900,from:'2026-10-02',to:'2026-10-05',guests:2,label:'Завершена',lc:'',note:'Поездка закончилась. Расскажите, как всё прошло.'},
    {id:'t5',listing:'l23',st:'completed',title:'Лофт на Большой Покровской',city:'Нижний Новгород',img:'img/nn.jpg',host:'Мария Орлова',price:3400,from:'2026-09-12',to:'2026-09-14',guests:1,label:'Завершена',lc:'',note:'Поездка закончилась. Расскажите, как всё прошло.'},
    {id:'t6',listing:'l12',st:'cancelled',title:'Дом в Красной Поляне',city:'Сочи',img:'img/sochi.jpg',host:'Мария Орлова',price:9800,from:'2026-12-27',to:'2027-01-02',guests:6,label:'Отменена гостем',lc:'chip-bad',note:'Вы отменили бронь. Вернём ли предоплату, зависит от условий отмены.',cancelled:true}
  ];
  examples.forEach(function(t){
    var l=StayraData.byId(t.listing);
    if(l)t.img=l.img;
  });
  var TRIPS=[], B=StayraBookings;
  var showExamples=document.getElementById('trip-examples');
  showExamples.checked=S.store.get('stayra.showExamples',true);
  function refreshTrips(){
    var saved=B.all();
    TRIPS=(Array.isArray(saved)?saved:[]).map(function(b){
      if(!b||!/^B[A-Z0-9]+$/.test(b.id)) return null;
      var l=StayraData.byId(b.listing), status=B.BY[b.status];
      if(!l||!status||!status.tab) return null;
      return {id:b.id,bookingId:b.id,listing:l.id,st:status.tab,title:l.title,city:l.city,img:l.img,
        from:b.from,to:b.to,host:l.host,guests:b.guests,total:b.total,pct:b.pct,prepay:b.prepay,
        label:status.label,lc:status.chip,note:status.guest,pay:b.status==='confirmed',cancelled:status.tab==='cancelled'};
    }).filter(Boolean);
    if(showExamples.checked)TRIPS=TRIPS.concat(examples);
    render();
  }
  showExamples.addEventListener('change',function(){
    S.store.set('stayra.showExamples',showExamples.checked);refreshTrips();
  });
  window.addEventListener('storage',function(e){
    if(e.key==='stayra.bookings'||e.key===null)refreshTrips();
  });
  window.addEventListener('pageshow',function(e){if(e.persisted)refreshTrips();});
  var TABS=['upcoming','completed','cancelled'];
    var EMPTY={
    upcoming:['Поездок пока нет','Выберите город и даты, остальное найдём вместе.','Найти жильё','search.html'],
    completed:['Завершённых поездок пока нет','Здесь появятся места, где вы уже останавливались.','Найти жильё','search.html'],
    cancelled:['Отменённых броней нет','Если что-то отмените, бронь будет здесь.','Найти жильё','search.html']
  };
  var CRIT=[['clean','Чистота'],['location','Расположение'],['match','Соответствие описанию'],['comm','Общение с хозяином']];
  var MIN=30;
  var state={tab:'upcoming',trip:null};
  var reviews=S.store.get('stayra.reviews',{});
  var list=document.getElementById('trip-list');

  function starsStatic(n){ var s=''; for(var i=1;i<=5;i++) s+='<span class="'+(i<=Math.round(n)?'':'off')+'">★</span>'; return '<span class="stars-static" aria-label="Оценка '+n+' из 5">'+s+'</span>'; }
  function reviewHtml(r){
    return '<div class="review-box" data-review><div class="rhead">'+starsStatic(r.overall)+'<span>Ваш отзыв · '+r.overall+' из 5</span><span class="muted" style="font-weight:600;font-size:13px">'+esc(r.date)+'</span></div>'+
      '<div class="crit-list">'+CRIT.filter(function(c){return r.crit[c[0]];}).map(function(c){return '<span>'+c[1]+': <b>'+r.crit[c[0]]+'</b></span>';}).join('')+'</div>'+
      '<p>'+esc(r.text)+'</p></div>';
  }
  function card(t){
    var n=S.nights(t.from,t.to), total=t.total||n*t.price, ten=S.tariffOf(t.host).tariff, fee=t.prepay||Math.round(total*ten.rate), r=reviews[t.id];
    var pct=t.pct||ten.pct;
    var money=t.cancelled?'':'<div class="money"><div><span>Проживание, '+S.count(n,['ночь','ночи','ночей'])+'</span><b>'+S.money(total)+'</b></div><div><span>Предоплата = комиссия ('+pct+'%)</span><b>'+S.money(fee)+'</b></div><div><span>Остаток хозяину</span><b>'+S.money(total-fee)+'</b></div></div>';
    var actions='';
    if(t.bookingId) actions+='<a class="btn btn-ghost" href="booking-status.html?b='+t.bookingId+'">Статус брони</a>';
    /* Действия, которых ещё нет в «Поездках»: если бронь есть на странице статуса — ведём туда, иначе кнопка явно неактивна с пояснением */
    if(t.pay) actions+=t.bookingId?'<a class="btn" href="booking-status.html?b='+t.bookingId+'">Оплатить предоплату '+S.money(fee)+'</a>':'<button class="btn" type="button" disabled aria-disabled="true" style="opacity:.5;cursor:not-allowed" title="Оплата из «Поездок» пока недоступна">Оплатить предоплату '+S.money(fee)+'</button>';
    if(t.st==='upcoming'&&!t.bookingId) actions+='<button class="btn btn-ghost" type="button" disabled aria-disabled="true" style="opacity:.5;cursor:not-allowed" title="Чат с хозяином пока недоступен">Написать хозяину</button>';
    if(t.st==='completed'&&!r) actions+='<button class="btn" type="button" data-review="'+t.id+'">Оставить отзыв</button>';
    if(t.st==='completed'&&r) actions+='<button class="btn btn-ghost btn-sm" type="button" data-review="'+t.id+'">Изменить отзыв</button><span class="chip chip-ok">Отзыв отправлен</span>';
    if(t.st==='completed') actions+='<a class="btn btn-ghost" href="listing.html?id='+t.listing+'&guests='+t.guests+'&repeat='+t.id+'">Забронировать снова</a>';
    if(t.cancelled) actions+='<a class="btn btn-ghost" href="search.html?city='+encodeURIComponent(t.city)+'">Найти другое жильё</a>';
    if((t.pay&&!t.bookingId)||(t.st==='upcoming'&&!t.bookingId)) actions+='<p class="muted" style="font-size:13px;flex-basis:100%;margin:0">'+(t.pay&&!t.bookingId?'Оплата предоплаты из «Поездок» пока недоступна. ':'')+'Чат с хозяином пока недоступен.</p>';
    return '<article class="card trip" data-trip="'+t.id+'"><div class="photo"><img src="'+t.img+'" alt="" onerror="this.remove()"></div><div class="main">'+
      '<div class="head"><div><h2>'+esc(t.title)+'</h2><div class="meta">'+(t.bookingId?'№ '+esc(t.bookingId)+' · ':'Пример · ')+esc(t.city)+' · хозяин '+esc(t.host)+'</div></div><span class="chip '+t.lc+'">'+t.label+'</span></div>'+
      '<div><b>'+S.range(t.from,t.to)+'</b> <span class="muted">· '+S.count(t.guests,['гость','гостя','гостей'])+'</span></div>'+
      '<p class="muted" style="font-size:14px">'+esc(t.note)+'</p>'+money+
      (r?reviewHtml(r):'')+
      (actions?'<div class="actions">'+actions+'</div>':'')+'</div></article>';
  }
  function render(){
    TABS.forEach(function(k){ document.querySelector('[data-count='+k+']').textContent=TRIPS.filter(function(t){return t.st===k;}).length; });
    var items=TRIPS.filter(function(t){return t.st===state.tab;});
    if(!items.length){ var e=EMPTY[state.tab]; list.innerHTML='<div class="card empty"><div class="ico">🧳</div><h3>'+e[0]+'</h3><p>'+e[1]+'</p>'+(e[2]?'<a class="btn" href="'+e[3]+'">'+e[2]+'</a>':'')+'</div>'; }
    else list.innerHTML=items.map(card).join('');
    document.querySelectorAll('#trip-tabs .tab').forEach(function(b){ var on=b.dataset.tab===state.tab; b.classList.toggle('is-active',on); b.setAttribute('aria-selected',on); });
  }
  function setTab(t){ state.tab=t; history.replaceState(null,'','#'+t); render(); }
  document.getElementById('trip-tabs').addEventListener('click',function(e){ var b=e.target.closest('.tab'); if(b) setTab(b.dataset.tab); });
  var h=location.hash.replace('#',''); if(TABS.indexOf(h)>-1) state.tab=h;

  /* --- форма отзыва --- */
  var dlg=document.getElementById('review-dialog'), form=document.getElementById('review-form'), ok=document.getElementById('rv-success');
  var vals={};
  function drawStars(box){
    var name=box.dataset.name, v=vals[name]||0; box.innerHTML='';
    for(var i=1;i<=5;i++){ var b=document.createElement('button'); b.type='button'; b.textContent='★'; b.dataset.v=i; b.setAttribute('role','radio'); b.setAttribute('aria-checked',v===i); b.setAttribute('aria-label',i+' из 5'); if(i<=v) b.className='on'; box.appendChild(b); }
  }
  document.querySelectorAll('.stars[data-name]').forEach(function(box){
    box.addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b) return; vals[box.dataset.name]=+b.dataset.v; drawStars(box); if(box.dataset.name==='overall') document.getElementById('err-overall').textContent=''; });
    box.addEventListener('mouseover',function(e){ var b=e.target.closest('button'); if(!b) return; box.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on',+x.dataset.v<=+b.dataset.v); }); });
    box.addEventListener('mouseleave',function(){ drawStars(box); });
  });
  var $text=document.getElementById('rv-text'), $count=document.getElementById('rv-count'), $errT=document.getElementById('err-text');
  function updCount(){ var n=$text.value.trim().length; $count.textContent=n>=MIN?n+' симв.':'Ещё '+(MIN-n)+' симв. до минимума'; }
  $text.addEventListener('input',function(){ updCount(); if($text.value.trim().length>=MIN) $errT.textContent=''; });
  function open(id){
    var t=TRIPS.filter(function(x){return x.id===id;})[0]; state.trip=t;
    var r=reviews[id]; vals={}; if(r){ vals.overall=r.overall; for(var k in r.crit) vals[k]=r.crit[k]; }
    document.querySelectorAll('.stars[data-name]').forEach(drawStars);
    $text.value=r?r.text:''; updCount(); $errT.textContent=''; document.getElementById('err-overall').textContent='';
    document.getElementById('rv-sub').textContent=t.title+' · '+t.city+', '+S.range(t.from,t.to);
    form.hidden=false; ok.hidden=true;
    if(dlg.showModal) dlg.showModal(); else dlg.setAttribute('open','');
  }
  function close(){ if(dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  list.addEventListener('click',function(e){ var b=e.target.closest('[data-review]'); if(b&&b.dataset.review) open(b.dataset.review); });
  ['rv-close','rv-cancel','rv-done'].forEach(function(i){ document.getElementById(i).addEventListener('click',close); });
  dlg.addEventListener('click',function(e){ if(e.target===dlg) close(); });
  form.addEventListener('submit',function(e){
    e.preventDefault(); var bad=false, txt=$text.value.trim();
    if(!vals.overall){ document.getElementById('err-overall').textContent='Поставьте общую оценку от 1 до 5.'; bad=true; }
    if(txt.length<MIN){ $errT.textContent='Напишите хотя бы '+MIN+' символов: сейчас '+txt.length+'.'; bad=true; }
    if(bad) return;
    var crit={}; CRIT.forEach(function(c){ if(vals[c[0]]) crit[c[0]]=vals[c[0]]; });
    var d=new Date(), date=d.getDate()+' '+S.MONTHS[d.getMonth()]+' '+d.getFullYear();
    reviews[state.trip.id]={overall:vals.overall,crit:crit,text:txt,date:date,ts:Date.now()};
    S.store.set('stayra.reviews',reviews);
    form.hidden=true; ok.hidden=false; render();
  });
  document.getElementById('reset-demo').addEventListener('click',function(e){ e.preventDefault(); reviews={}; S.store.set('stayra.reviews',reviews); render(); });
  refreshTrips();
})();
