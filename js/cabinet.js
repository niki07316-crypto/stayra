(function(){
  var S=Stayra, esc=S.esc;
  var OBJECTS=[
    {id:'o1',title:'Светлая квартира у Маяковской',city:'Москва',host:'Анна Соколова',kind:'Квартира · 2 гостя · 1 спальня',place:'Тверской район · 6 мин до метро Маяковская',price:4200,rating:4.9,reviews:23,status:'pub'},
    {id:'o2',title:'Студия на Петроградке',city:'Санкт-Петербург',host:'Анна Соколова',kind:'Апартаменты · 2 гостя · студия',place:'Петроградская сторона · 4 мин до метро Горьковская',price:3100,rating:4.8,reviews:41,status:'pub'},
    {id:'o3',title:'Дом на берегу, Калининград',city:'Калининград',host:'Анна Соколова',kind:'Дом · 6 гостей · 3 спальни',place:'Побережье · 120 м до воды',price:6200,rating:5.0,reviews:7,status:'mod'},
    {id:'o4',title:'Апартаменты в Адлере, 400 м до моря',city:'Сочи',host:'Мария Орлова',kind:'Апартаменты · 4 гостя · 2 спальни',place:'Адлер · 400 м до моря',price:5400,rating:4.7,reviews:58,status:'pub'},
    {id:'o5',title:'Дом в Красной Поляне',city:'Сочи',host:'Мария Орлова',kind:'Дом · 8 гостей · 4 спальни',place:'Красная Поляна · 5 мин до подъёмника',price:9800,rating:4.9,reviews:19,status:'pub'},
    {id:'o6',title:'Лофт на Большой Покровской',city:'Нижний Новгород',host:'Мария Орлова',kind:'Квартира · 3 гостя · 1 спальня',place:'Центр · 2 мин до Большой Покровской',price:3400,rating:4.6,reviews:12,status:'hidden'},
    {id:'o7',title:'Квартира у улицы Баумана',city:'Казань',host:'Игорь Беляев',kind:'Квартира · 4 гостя · 2 спальни',place:'Центр · 5 мин до Кремля',price:2900,rating:4.8,reviews:34,status:'pub'},
    {id:'o8',title:'Комната в центре Казани',city:'Казань',host:'Денис Крылов',kind:'Комната · 2 гостя',place:'Вахитовский район · 8 мин до метро',price:1800,rating:4.5,reviews:9,status:'pub'},
    {id:'o9',title:'Квартира у Кафедрального собора',city:'Калининград',host:'Денис Крылов',kind:'Квартира · 3 гостя · 1 спальня',place:'остров Канта · 3 мин пешком до собора',price:2700,rating:4.7,reviews:16,status:'pub'}
  ];
  (function(){ var T=[['Хостел «Тёплый угол»','Москва','Хостел · койко-места',900],['Отель «Невский дом»','Санкт-Петербург','Отель · 24 номера',4800],['Хостел «Волна»','Сочи','Хостел · койко-места',1100],['Отель «Кремлёвский»','Казань','Отель · 18 номеров',4200],['Хостел «Балтика»','Калининград','Хостел · койко-места',950],['Отель «Стрелка»','Нижний Новгород','Отель · 12 номеров',3900],['Отель «Арбат Плаза»','Москва','Отель · 40 номеров',6500],['Хостел «Литейный»','Санкт-Петербург','Хостел · койко-места',1000],['Отель «Адлер Парк»','Сочи','Отель · 60 номеров',5200],['Хостел «Баумана»','Казань','Хостел · койко-места',850]];
    T.forEach(function(x,i){ OBJECTS.push({id:'h'+(i+1),title:x[0],city:x[1],host:'Ирина Лебедева',kind:x[2],place:'Центр города',price:x[3],rating:Number((4.4+(i%5)/10).toFixed(1)),reviews:20+i*7,status:'pub'}); }); })();
  /* Статус «Проверено» объекта берём из демо-каталога по названию (критерии статуса ещё открыты, здесь только демо-данные) */
  var VERIFIED_TITLES=['Светлая квартира у Маяковской','Дом в Подмосковье с баней','Студия на Петроградке','Отель «Невский дом»','Апартаменты в Адлере, 400 м до моря','Дом в Красной Поляне','Отель «Адлер Парк»','Комната в центре Казани','Отель «Кремлёвский»','Квартира у Кафедрального собора','Дом на берегу, Калининград','Отель «Стрелка»'];
  OBJECTS.forEach(function(o){ o.verified=VERIFIED_TITLES.indexOf(o.title)>-1; });
  var BOOKINGS=[
    {id:'b1',obj:'o1',guest:'Елена Миронова',from:'2026-12-13',to:'2026-12-17',guests:2,status:'staying'},
    {id:'b2',obj:'o1',guest:'Павел Громов',from:'2026-12-28',to:'2027-01-03',guests:2,status:'confirmed'},
    {id:'b3',obj:'o2',guest:'Ольга Седова',from:'2026-12-19',to:'2026-12-22',guests:1,status:'new'},
    {id:'b4',obj:'o2',guest:'Кирилл Фомин',from:'2027-01-09',to:'2027-01-12',guests:2,status:'awaiting'},
    {id:'b5',obj:'o4',guest:'Наталья Ким',from:'2026-12-20',to:'2026-12-27',guests:4,status:'confirmed'},
    {id:'b6',obj:'o5',guest:'Сергей Власов',from:'2027-01-02',to:'2027-01-09',guests:6,status:'confirmed'},
    {id:'b7',obj:'o5',guest:'Алина Ветрова',from:'2026-11-20',to:'2026-11-23',guests:5,status:'done'},
    {id:'b8',obj:'o7',guest:'Дмитрий Агеев',from:'2026-12-16',to:'2026-12-19',guests:3,status:'new'},
    {id:'b9',obj:'o7',guest:'Юлия Рогова',from:'2026-12-30',to:'2027-01-04',guests:4,status:'confirmed'},
    {id:'b10',obj:'o8',guest:'Максим Лис',from:'2026-12-18',to:'2026-12-20',guests:1,status:'cancelled'},
    {id:'b11',obj:'o9',guest:'Вера Нестерова',from:'2027-01-05',to:'2027-01-08',guests:2,status:'awaiting'},
    {id:'b12',obj:'o9',guest:'Артём Зуев',from:'2026-12-01',to:'2026-12-04',guests:2,status:'done'},
    {id:'b13',obj:'o2',guest:'Марина Одинцова',from:'2026-11-06',to:'2026-11-09',guests:2,status:'done'}
  ];
  var MESSAGES=[
    {obj:'o1',guest:'Елена Миронова',text:'Добрый день! Подскажите, можно ли оставить чемодан после выезда до вечера?',time:'11:24'},
    {obj:'o2',guest:'Ольга Седова',text:'Здравствуйте, возможен ли ранний заезд 19 декабря около 10 утра?',time:'вчера'},
    {obj:'o4',guest:'Наталья Ким',text:'Спасибо за подтверждение. Есть ли рядом парковка для одной машины?',time:'вчера'},
    {obj:'o7',guest:'Дмитрий Агеев',text:'Нужна детская кроватка, это возможно?',time:'13 дек'},
    {obj:'o5',guest:'Сергей Власов',text:'Привезём собаку, небольшая, 8 кг. Ничего страшного?',time:'12 дек'},
    {obj:'o9',guest:'Вера Нестерова',text:'Когда сможете ответить по датам 5–8 января?',time:'10 дек'}
  ];
  /* Названия статусов единые со страницей статуса брони (bookings.js): Запрошена, Подтверждена, Предоплачена, Заехал, Завершена, Отменена … */
  var STATUS={
    new:{t:'Запрошена',c:'chip-warn',note:'Гость ждёт ответа'},
    awaiting:{t:'Подтверждена',c:'chip-warn',note:'Хозяин согласился, ждём предоплату гостя'},
    confirmed:{t:'Предоплачена',c:'chip-ok',note:'Гость внёс предоплату'},
    staying:{t:'Заехал',c:'chip-terra',note:'Гость сейчас в жилье'},
    done:{t:'Завершена',c:'',note:'Бронь закрыта'},
    cancelled:{t:'Отменена',c:'chip-bad',note:'Бронь отменена'}
  };
  var OSTATUS={pub:['Опубликован','chip-ok'],mod:['На модерации','chip-warn'],hidden:['Скрыт','']};
  var objById={}; OBJECTS.forEach(function(o){objById[o.id]=o;});
  var state={tab:'objects',calObj:null,calMonth:{y:2026,m:11}};
  var saved=S.store.get('stayra.host',{name:'Анна Соколова',only:true});
  var $name=document.getElementById('host-name'), $only=document.getElementById('only-mine'), $panel=document.getElementById('cab-panel');
  $name.value=saved.name; $only.checked=!!saved.only;

  var Inbox=StayraInbox;
  var target=StayraBookings.get(new URLSearchParams(location.search).get('request'));
  var listing=target&&StayraData.byId(target.listing);
  if(listing&&location.hash==='#requests'){
    $name.value=listing.host; $only.checked=true;
    history.replaceState(null,'',location.pathname+'#requests');
    persist();
  }
  function initials(n){ return n.split(/\s+/).map(function(w){return w[0]||'';}).slice(0,2).join('').toUpperCase(); }
  function mineMatch(host){
    var n=$name.value.trim().toLowerCase();
    if(!$only.checked) return true;
    if(!n) return false;
    return host.toLowerCase().indexOf(n)!==-1;
  }
  function calc(b){
    var o=objById[b.obj], t=S.tariffOf(o.host).tariff, nn=S.nights(b.from,b.to), total=nn*o.price, fee=Math.round(total*t.rate);
    return {o:o,t:t,n:nn,total:total,fee:fee,rest:total-fee};
  }
  function data(){
    var objs=OBJECTS.filter(function(o){return mineMatch(o.host);});
    var ids={}; objs.forEach(function(o){ids[o.id]=1;});
    return {objs:objs,bookings:BOOKINGS.filter(function(b){return ids[b.obj];}),messages:MESSAGES.filter(function(m){return ids[m.obj];})};
  }
  function empty(ico,h,p,btn){
    return '<div class="card empty"><div class="ico">'+ico+'</div><h3>'+h+'</h3><p>'+p+'</p>'+(btn||'')+'</div>';
  }
  function emptyFilter(){
    var n=$name.value.trim();
    var p=n?'Для имени «'+esc(n)+'» в кабинете ничего нет. Проверьте написание или выключите «Только мои».':'Введите имя хозяина или выключите «Только мои», чтобы увидеть все объекты.';
    return empty('🔍','Ничего не найдено',p,'<button class="btn" type="button" data-action="show-all">Показать всех хозяев</button>');
  }
  function hostBadge(h){ return '<span class="host-badge"><span class="avatar">'+esc(initials(h))+'</span>'+esc(h)+'</span>'; }

  function renderHeader(d){
    var info=S.tariffOf($name.value), t=info.tariff, nm=$name.value.trim();
    var chip='<span class="chip chip-terra">Тариф «'+t.name+'» · '+t.pct+'%</span>'+(info.known?'<span class="chip">'+S.count(info.objects,['объект','объекта','объектов'])+'</span>':'')+(info.known&&info.verified?S.verifiedBadge():'');
    if(!info.known) chip+='<span class="chip">'+(nm?'Хозяин не найден, показан тариф по умолчанию':'Имя не указано')+'</span>';
    document.getElementById('host-tariff').innerHTML=chip;
    var ex=10000, fee=Math.round(ex*t.rate);
    document.getElementById('commission-banner').innerHTML=
      '<div><div class="big">'+t.pct+'%</div></div>'+
      '<p><b>Предоплата гостя равна комиссии Stayra.</b> По тарифу «'+t.name+'» с брони на '+S.money(ex)+' гость вносит '+S.money(fee)+' при бронировании, остальные '+S.money(ex-fee)+' платит вам напрямую при заезде. Сбора с гостя сверху нет. '+S.nextStep($name.value)+'</p>'+
      '<a class="btn btn-ghost btn-sm" href="#tariff" data-goto="tariff" style="margin-left:auto">Посмотреть условия тарифов</a>';
    document.querySelector('[data-count=objects]').textContent=d.objs.length;
    document.querySelector('[data-count=bookings]').textContent=d.bookings.length;
    document.querySelector('[data-count=messages]').textContent=d.messages.length;
  }

  function renderObjects(d){
    if(!d.objs.length) return $only.checked?emptyFilter():empty('🏠','Добавьте первое жильё','Фото, описание и цены займут несколько минут.','<button class="btn" type="button">Добавить объект</button>');
    return '<div class="obj-grid">'+d.objs.map(function(o){
      var st=OSTATUS[o.status], nb=BOOKINGS.filter(function(b){return b.obj===o.id&&b.status!=='cancelled'&&b.status!=='done';}).length, t=S.tariffOf(o.host).tariff;
      return '<article class="card obj" data-host="'+esc(o.host)+'">'+
        '<div class="top"><div><h3>'+esc(o.title)+'</h3><div class="meta">'+esc(o.city)+'</div></div><span style="display:flex;flex-direction:column;gap:6px;align-items:flex-end"><span class="chip '+st[1]+'">'+st[0]+'</span>'+(o.verified?S.verifiedBadge():'')+'</span></div>'+
        '<div class="meta">'+esc(o.kind)+'<br>'+esc(o.place)+'</div>'+
        '<div><span class="price">'+S.money(o.price)+'</span> <span class="muted">за ночь</span></div>'+
        '<div class="muted" style="font-size:14px">★ '+String(o.rating).replace('.',',')+' · '+S.count(o.reviews,['отзыв','отзыва','отзывов'])+' · активных броней: '+nb+'</div>'+
        '<div class="foot">'+hostBadge(o.host)+'<span class="chip chip-terra">'+t.name+' · '+t.pct+'%</span></div></article>';
    }).join('')+'</div>';
  }

  function renderBookings(d){
    if(!d.objs.length) return emptyFilter();
    if(!d.bookings.length) return empty('📅','Броней пока нет','Подтверждённые брони появятся здесь.','<button class="btn" type="button" data-goto="calendar">Проверить календарь</button>');
    var showHost=!$only.checked;
    var rows=d.bookings.slice().sort(function(a,b){return a.from<b.from?1:-1;}).map(function(b){
      var c=calc(b), st=STATUS[b.status], feeCell=b.status==='cancelled'?'<span class="muted">—</span>':'<b>'+S.money(c.fee)+'</b> <span class="muted">('+c.t.pct+'%)</span>';
      return '<tr data-host="'+esc(c.o.host)+'"><td data-label="Гость"><b>'+esc(b.guest)+'</b><div class="muted" style="font-size:13px">'+S.count(b.guests,['гость','гостя','гостей'])+'</div></td>'+
        '<td data-label="Объект">'+esc(c.o.title)+'<div class="muted" style="font-size:13px">'+esc(c.o.city)+'</div></td>'+
        '<td data-label="Даты" style="white-space:nowrap">'+S.range(b.from,b.to)+'<div class="muted" style="font-size:13px">'+S.count(c.n,['ночь','ночи','ночей'])+'</div></td>'+
        (showHost?'<td data-label="Хозяин">'+hostBadge(c.o.host)+'</td>':'')+
        '<td class="num" data-label="Проживание">'+S.money(c.total)+'</td><td class="num" data-label="Предоплата = комиссия">'+feeCell+'</td>'+
        '<td class="num" data-label="Остаток хозяину">'+(b.status==='cancelled'?'<span class="muted">—</span>':S.money(c.rest))+'</td>'+
        '<td data-label="Статус"><span class="chip '+st.c+'" title="'+esc(st.note)+'">'+st.t+'</span></td></tr>';
    }).join('');
    return '<div class="card"><div class="table-wrap"><table class="t stack"><thead><tr><th>Гость</th><th>Объект</th><th>Даты</th>'+(showHost?'<th>Хозяин</th>':'')+'<th class="num">Проживание</th><th class="num">Предоплата = комиссия</th><th class="num">Остаток хозяину</th><th>Статус</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'+
      '<p class="muted" style="margin:12px 6px;font-size:13px">Предоплата входит в стоимость проживания. Остаток гость платит хозяину напрямую.</p>';
  }

  function renderCalendar(d){
    if(!d.objs.length) return $only.checked?emptyFilter():empty('📅','Календарь появится после добавления жилья','Сначала добавьте объект.','<button class="btn" type="button">Добавить объект</button>');
    if(!state.calObj||!d.objs.some(function(o){return o.id===state.calObj;})) state.calObj=d.objs[0].id;
    var m=state.calMonth, first=new Date(m.y,m.m,1), days=new Date(m.y,m.m+1,0).getDate(), lead=(first.getDay()+6)%7;
    var names=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
    var title=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'][m.m]+' '+m.y;
    var bs=BOOKINGS.filter(function(b){return b.obj===state.calObj&&b.status!=='cancelled';});
    function iso(y,mo,da){ return y+'-'+String(mo+1).padStart(2,'0')+'-'+String(da).padStart(2,'0'); }
    var cells=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(function(x){return '<div class="dow">'+x+'</div>';}).join('');
    for(var i=0;i<lead;i++) cells+='<div class="day out"></div>';
    for(var dd=1;dd<=days;dd++){
      var key=iso(m.y,m.m,dd), hit=bs.filter(function(b){return key>=b.from&&key<b.to;})[0];
      cells+='<div class="day'+(hit?' busy':'')+(key===S.TODAY?' today':'')+'"><span>'+dd+'</span>'+(hit?'<small>'+esc(hit.guest.split(' ')[0])+'</small>':'')+'</div>';
    }
    var opts=d.objs.map(function(o){return '<option value="'+o.id+'"'+(o.id===state.calObj?' selected':'')+'>'+esc(o.title)+' · '+esc(o.city)+'</option>';}).join('');
    return '<div class="card card-pad"><div class="cal-tools"><select class="select" id="cal-obj" aria-label="Объект">'+opts+'</select>'+
      '<span style="margin-left:auto;display:flex;gap:8px;align-items:center"><button class="btn btn-ghost btn-sm" data-cal="-1" aria-label="Предыдущий месяц">←</button><span class="cal-title">'+title+'</span><button class="btn btn-ghost btn-sm" data-cal="1" aria-label="Следующий месяц">→</button></span></div>'+
      '<div class="cal">'+cells+'</div><div class="legend"><span><i></i>Занято</span><span><i class="t"></i>Сегодня, 15 '+names[11]+'</span></div></div>';
  }

  function renderMessages(d){
    if(!d.objs.length) return emptyFilter();
    if(!d.messages.length) return empty('💬','Сообщений нет','Гости пишут сюда с вопросами о датах и заселении.','<button class="btn btn-ghost" type="button" data-goto="bookings">Открыть брони</button>');
    return '<div class="card">'+d.messages.map(function(m){
      var o=objById[m.obj];
      return '<div class="msg" data-host="'+esc(o.host)+'"><span class="avatar">'+esc(initials(m.guest))+'</span><div class="body"><div class="line1"><span>'+esc(m.guest)+'</span><span class="muted" style="font-weight:600;font-size:13px">'+m.time+'</span></div>'+
        '<div class="muted" style="font-size:13px">'+esc(o.title)+' · '+hostBadge(o.host)+'</div><div class="text">'+esc(m.text)+'</div></div></div>';
    }).join('')+'</div>';
  }

  function renderTariff(){
    var info=S.tariffOf($name.value), cur=info.tariff, T=S.TARIFFS;
    var cards=['start','home','network'].map(function(k){
      var t=T[k];
      return '<div class="tariff'+(t.key===cur.key?' is-current':'')+'"><div style="display:flex;justify-content:space-between;align-items:center"><span class="name">'+t.name+'</span>'+(t.key===cur.key?'<span class="chip chip-terra">Ваш тариф</span>':'')+'</div><div class="pct">'+t.pct+'%</div><p class="muted">'+t.cond+'</p><p style="font-size:14px">Предоплата гостя = <b>'+t.pct+'%</b> от проживания</p></div>';
    }).join('');
    var ex=['start','home','network'].map(function(k){var t=T[k],f=10000*t.rate; return '<tr'+(t.key===cur.key?' style="background:var(--terra-tint)"':'')+'><td><b>'+t.name+', '+t.pct+'%</b></td><td class="num">'+S.money(f)+'</td><td class="num">'+S.money(10000-f)+'</td></tr>';}).join('');
    return '<div class="tariff-grid">'+cards+'</div>'+
      '<div class="two-col"><div class="card card-pad"><h2>Пример расчёта</h2><p class="muted" style="margin:6px 0 12px">Бронь на 10 000 ₽</p><div class="table-wrap"><table class="t"><thead><tr><th>Тариф</th><th class="num">Предоплата гостя (комиссия)</th><th class="num">Остаток хозяину</th></tr></thead><tbody>'+ex+'</tbody></table></div>'+
      '<p class="muted" style="font-size:13px;margin-top:10px">Пример показывает формулу и не является условиями оферты. Тариф определяется автоматически: «Старт» — 1 объект, «Дом» — от 3 объектов или статус «Проверено», «Сеть» — от 10 объектов.</p></div>'+
      '<div class="card card-pad"><h2>Рассчитать комиссию</h2><p class="muted" style="margin:6px 0 14px">Для вашего тарифа «'+cur.name+'»</p><div class="calc"><div class="field"><label for="calc-sum">Стоимость проживания, ₽</label><input class="input pill" id="calc-sum" type="number" min="0" step="100" value="24000"></div></div><div class="calc" style="margin-top:14px"><div class="out" id="calc-out"></div></div>'+
      '<h3 style="margin-top:22px">Как это работает</h3><ol class="steps"><li>Гость выбирает даты и вносит предоплату, равную комиссии Stayra.</li><li>Остальное гость платит вам напрямую при заезде.</li><li>Комиссия входит в стоимость проживания: гость не доплачивает сверху.</li></ol></div></div>';
  }
  function bindCalc(){
    var inp=document.getElementById('calc-sum'); if(!inp) return;
    var t=S.tariffOf($name.value).tariff;
    function up(){ var v=Math.max(0,+inp.value||0), f=Math.round(v*t.rate); document.getElementById('calc-out').innerHTML='<div><span class="muted">Предоплата ('+t.pct+'%)</span><b>'+S.money(f)+'</b></div><div><span class="muted">Остаток вам</span><b>'+S.money(v-f)+'</b></div>'; }
    inp.addEventListener('input',up); up();
  }

  function render(){
    var d=data(); renderHeader(d);
    document.getElementById('commission-banner').hidden=state.tab==='requests';
    var requests=Inbox.rows(mineMatch);
    var waiting=requests.filter(function(b){return b.status==='requested';}).length;
    updateWaiting(waiting);
    var shown, total, line='';
    if(state.tab==='objects'){ $panel.innerHTML=renderObjects(d); line=$only.checked?'Показано '+S.count(d.objs.length,['объект','объекта','объектов'])+' из '+OBJECTS.length:'Показаны все хозяева: '+S.count(OBJECTS.length,['объект','объекта','объектов']); }
    else if(state.tab==='requests'){
      $panel.innerHTML=Inbox.render(requests);
      line=waiting?'Ждут ответа · '+waiting+' · Сначала самые ранние':requests.length?'Все заявки обработаны':'Входящие заявки';
    }
    else if(state.tab==='bookings'){ $panel.innerHTML=renderBookings(d); line=$only.checked?'Показано '+S.count(d.bookings.length,['бронь','брони','броней'])+' из '+BOOKINGS.length:'Показаны все хозяева: '+S.count(BOOKINGS.length,['бронь','брони','броней']); }
    else if(state.tab==='calendar'){ $panel.innerHTML=renderCalendar(d); line=''; }
    else if(state.tab==='messages'){ $panel.innerHTML=renderMessages(d); line=$only.checked?'Показано '+S.count(d.messages.length,['диалог','диалога','диалогов'])+' из '+MESSAGES.length:''; }
    else { $panel.innerHTML=renderTariff(); line=''; bindCalc(); }
    document.getElementById('result-line').textContent=line;
    document.querySelectorAll('#cab-tabs .tab').forEach(function(b){ var on=b.dataset.tab===state.tab; b.classList.toggle('is-active',on); b.setAttribute('aria-selected',on); });
  }
  function updateWaiting(count){
    document.querySelector('[data-count=requests]').textContent=count;
    var badge=document.getElementById('request-alert');
    badge.hidden=!count || state.tab==='requests';
    badge.querySelector('span').textContent='Ждут ответа · '+S.count(count,['заявка','заявки','заявок']);
  }
  document.getElementById('request-alert').addEventListener('click',function(){
    setTab('requests');
    document.getElementById('cab-tab-requests').focus();
    document.getElementById('cab-tabs').scrollIntoView();
  });
  function setTab(t){ state.tab=t; if(location.hash!=='#'+t) history.replaceState(null,'','#'+t); render(); }
  function persist(){ S.store.set('stayra.host',{name:$name.value,only:$only.checked}); }

  document.getElementById('cab-tabs').addEventListener('click',function(e){ var b=e.target.closest('.tab'); if(b) setTab(b.dataset.tab); });
  document.addEventListener('click',function(e){
    var answer=e.target.closest('[data-answer]');
    if(answer){
      var id=answer.closest('[data-request]').dataset.request;
      if(answer.dataset.answer==='cancelled_host'&&!confirm('Отклонить заявку '+id+'? Гость увидит отмену.')) return;
      var result=Inbox.answer(id,answer.dataset.answer,mineMatch);
      render();
      document.getElementById('result-line').textContent=result;
      var focus=$panel.querySelector('[data-answer]:not(:disabled)')||$panel;
      focus.focus({preventScroll:true});
      return;
    }
    var g=e.target.closest('[data-goto]'); if(g){ e.preventDefault(); setTab(g.dataset.goto); return; }
    var a=e.target.closest('[data-action=show-all]'); if(a){ $only.checked=false; persist(); render(); return; }
    var c=e.target.closest('[data-cal]'); if(c){ var m=state.calMonth, nm=m.m+(+c.dataset.cal); state.calMonth={y:m.y+Math.floor(nm/12),m:((nm%12)+12)%12}; render(); }
  });
  document.addEventListener('change',function(e){ if(e.target.id==='cal-obj'){ state.calObj=e.target.value; render(); } });
  $name.addEventListener('input',function(){ persist(); render(); });
  $only.addEventListener('change',function(){ persist(); render(); });
  var h=location.hash.replace('#',''); if(['objects','requests','bookings','calendar','messages','tariff'].indexOf(h)>-1) state.tab=h;
  window.addEventListener('hashchange',function(){ var x=location.hash.replace('#',''); if(['objects','requests','bookings','calendar','messages','tariff'].indexOf(x)>-1){ state.tab=x; render(); } });
  window.addEventListener('storage',function(e){
    if(e.key!=='stayra.bookings'&&e.key!==null) return;
    if(state.tab==='requests') render();
    else updateWaiting(Inbox.rows(mineMatch).filter(function(b){return b.status==='requested';}).length);
  });
  window.addEventListener('pageshow',function(e){ if(e.persisted) render(); });
  render();
})();
