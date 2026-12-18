(function(){
  var S=Stayra, D=StayraData, esc=S.esc, $=function(i){return document.getElementById(i);};
  var q=new URLSearchParams(location.search), l=D.byId(q.get('id'));
  if(!l){ $('l-layout').hidden=true; var nf=$('l-notfound'); nf.hidden=false; nf.innerHTML='<div class="card empty" style="margin-top:20px"><div class="ico">🏠</div><h3>Жильё не найдено</h3><p>Возможно, ссылка устарела. Вернитесь к поиску и выберите вариант заново.</p><a class="btn" href="search.html">Перейти к поиску</a></div>'; return; }
  var st={from:q.get('from')||'2027-01-04',to:q.get('to')||'2027-01-08',guests:q.has('guests')&&q.get('guests')!==''&&isFinite(+q.get('guests'))?+q.get('guests'):2,room:q.get('room')||(l.rooms?l.rooms[0].id:null),month:null,picking:false};
  function validDay(value){
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().slice(0,10)===value;
  }
  function shift(day,n){
    const date=new Date(day+'T00:00:00Z');
    date.setUTCDate(date.getUTCDate()+n);
    return date.toISOString().slice(0,10);
  }
  if(!validDay(st.from)||(!q.has('from')&&st.from<S.TODAY))st.from=S.TODAY;
  if(!validDay(st.to)||(!q.has('to')&&st.to<=st.from))st.to=shift(st.from,4);
  if(l.rooms&&!l.rooms.some(r=>r.id===st.room))st.room=D.offer(l,st.guests)?.room||l.rooms[0].id;
  function showMonth(day){st.month={y:+day.slice(0,4),m:+day.slice(5,7)-1};}
  showMonth(st.from);
  if(q.get('undated')==='1'){st.from='';st.to='';showMonth(S.TODAY);}
  function nextStay(){
    const n=S.nights(st.from,st.to);
    if(!(n>0)||n>3650)return null;
    let start=st.from<S.TODAY?S.TODAY:st.from;
    const blocks=StayraAvail.ranges(l.id).sort((a,b)=>a.from.localeCompare(b.from));
    for(const block of blocks){
      if(start<block.to && shift(start,n)>block.from)start=block.to;
    }
    return {from:start,to:shift(start,n)};
  }
  function pad(n){return String(n).padStart(2,'0');}
  function iso(y,m,d){return y+'-'+pad(m+1)+'-'+pad(d);}
  function isBusy(k){ return StayraAvail.isBusy(l.id,k); }
  function rangeBusy(f,t){ return StayraAvail.overlaps(l.id,f,t); }
  var heartSvg='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.4 5c2 0 3.6 1.1 4.6 2.7h2C14 6.1 15.6 5 17.6 5 21 5 22.8 8.6 21.5 11.8 19.5 16.4 12 21 12 21z"/></svg>';
  document.title=l.title+' — Простория';
  var back=q.get('from')?'search.html?city='+encodeURIComponent(l.city)+'&from='+st.from+'&to='+st.to+'&guests='+st.guests:'search.html?city='+encodeURIComponent(l.city);
  if(document.referrer){
    var previous=new URL(document.referrer);
    if(previous.origin===location.origin && /^\/search(?:\.html)?$/.test(previous.pathname)){
      back='search.html'+previous.search;
    }
  }
  $('back-link').href=back;
  if(window.IntersectionObserver){
    new IntersectionObserver(function(entries){
      $('mobile-reserve').hidden=entries[0].isIntersecting;
    },{rootMargin:'-60px 0px -110px'}).observe($('book-box'));
  }

  $('gallery').innerHTML=['g1','g2','g3'].map(function(c,i){ return '<div class="'+c+'" style="background-image:url('+(l.photos[i]||l.img)+');background-position:'+['center','12% 30%','88% 70%'][i]+(i && !l.photos[i]?';background-size:240%':'')+'" role="img" aria-label="Фото жилья"></div>'; }).join('');
  $('gallery').querySelectorAll('div').forEach(function(tile,i){
    tile.setAttribute('role','button');tile.tabIndex=0;
    tile.setAttribute('aria-label','Открыть фото '+(i+1));
    tile.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();tile.click();}};
  });
  $('l-head').innerHTML='<div class="row"><span class="chip chip-terra">'+D.TYPES[l.type]+'</span>'+(l.instant?'<span class="chip chip-ok">Мгновенное бронирование</span>':'<span class="chip">Бронь по запросу</span>')+(l.verified?''+S.verifiedBadge()+'':'')+'</div>'+
    '<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start"><h1>'+esc(l.title)+'</h1></div>'+
    '<div class="muted">'+esc(l.city)+' · '+esc(l.area)+'</div>'+
    '<div style="font-weight:700">★ '+String(l.rating).replace('.',',')+' <span class="muted" style="font-weight:600">· '+S.count(l.reviews,['отзыв','отзыва','отзывов'])+' · '+(l.type==='hotel'||l.type==='hostel'?esc(l.beds):'до '+S.count(l.guests,['гостя','гостей','гостей'])+' · '+esc(l.beds))+'</span></div>';
  var desc={flat:'Уютная квартира с продуманной планировкой: всё нужное для проживания рядом, до транспорта и главных мест города можно дойти пешком.',house:'Дом для компании или семьи: свободная планировка, место для отдыха и парковка на участке.',room:'Отдельная комната в квартире хозяина. Общая кухня и ванная, тихий дом, удобный заезд.',hotel:'Номера разных категорий, круглосуточная стойка и возможность выбрать подходящий тип номера.',hostel:'Койко-места и отдельные комнаты в центре города. Общая кухня, шкафчики и тихие часы.'};
  $('sec-about').innerHTML='<h2>Об объекте</h2><p>'+desc[l.type]+'</p><p class="muted" style="margin-top:8px;font-size:13px">Демо-описание. В продукте текст собирается по единому шаблону с обязательными полями.</p>';
  $('sec-amen').innerHTML='<h2>Удобства</h2><div class="amen-grid">'+l.amen.map(function(a){return '<div><i></i>'+D.AMEN[a]+'</div>';}).join('')+'</div>';
  $('sec-rules').innerHTML='<h2>Правила</h2><div class="amen-grid"><div><i></i>Заезд после 14:00</div><div><i></i>Выезд до 12:00</div><div><i></i>Без вечеринок</div><div><i></i>Курение только на улице</div></div><p class="muted" style="margin-top:8px;font-size:13px">Демо-правила. Хозяин задаёт свои правила при добавлении объекта.</p>';
  var MAPBG='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#F1E6D2"/><path d="M-5 78 C 20 66, 35 92, 60 78 S 95 66, 105 74 L105 90 C 90 80, 70 98, 55 92 S 20 82,-5 90Z" fill="#DCE6E3"/><rect x="62" y="8" width="26" height="20" rx="6" fill="#D9E3C8"/><g stroke="#FFFCF6" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M0 30 L100 22"/><path d="M0 55 L100 48"/><path d="M30 0 L38 100"/><path d="M66 0 L60 100"/></g></svg>';
  $('sec-map').innerHTML='<h2>Расположение</h2><div class="mini-map">'+MAPBG+'<span class="pin on">'+esc(l.title)+'</span></div><p class="muted" style="margin-top:8px;font-size:13px">Макет карты. Точный адрес гость видит после предоплаты.</p>';
  /* отзывы */
  var crit=[['Чистота',0.1],['Расположение',0],['Соответствие описанию',-0.1],['Общение с хозяином',0.05]];
  var names=['Елена М.','Павел Г.','Наталья К.'], texts=['Всё как на фото, чисто и тепло. Хозяин ответил сразу и подсказал, где оставить вещи после выезда.','Удобное место, до центра недалеко. Заселились без проблем, остаток отдали хозяину на месте.','Хорошее соотношение цены и качества. Вернёмся ещё.'];
  $('sec-reviews').innerHTML='<h2>Отзывы</h2><div class="rating-big"><span class="n">'+String(l.rating).replace('.',',')+'</span><span class="muted">'+S.count(l.reviews,['отзыв','отзыва','отзывов'])+'. Отзыв можно оставить только после завершённой брони.</span></div>'+
    '<div class="crit-bars">'+crit.map(function(c){ var v=Math.min(5,Math.max(3,l.rating+c[1])); return '<div><div class="b"><span>'+c[0]+'</span><span>'+v.toFixed(1).replace('.',',')+'</span></div><div class="bar"><i style="width:'+(v/5*100)+'%"></i></div></div>'; }).join('')+'</div>'+
    names.map(function(n,i){ return '<div class="rev"><div class="who"><span class="avatar">'+n[0]+'</span><div>'+n+'<div class="muted" style="font-size:13px;font-weight:600">'+['ноябрь','октябрь','сентябрь'][i]+' 2026 · ★ '+(i===2?'4':'5')+'</div></div></div><p style="margin-top:8px">'+texts[i]+'</p></div>'; }).join('');
  var hostInfo=S.tariffOf(l.host), hh=S.findHost(l.host);
  $('sec-host').innerHTML='<h2>Хозяин</h2><div class="card host-card"><span class="avatar">'+esc(l.host.split(' ').map(function(w){return w[0];}).join(''))+'</span><div style="flex:1;min-width:200px"><b>'+esc(l.host)+'</b><div class="muted" style="font-size:14px">'+(hh?S.count(hh.objects,['объект','объекта','объектов'])+' в «Простории» · ':'')+'отвечает в среднем за '+l.resp+' мин</div></div>'+((hh&&hh.verified)?''+S.verifiedBadge()+'':'')+'</div><p class="muted" style="margin-top:8px;font-size:13px">Контакты хозяина откроются после предоплаты.</p>';
  $('sec-cancel').innerHTML='<h2>Политика отмены</h2><div class="card card-pad"><p>Условия возврата предоплаты уточняются и появятся здесь до запуска. Статус брони виден в разделе «Поездки» после бронирования.</p></div>';
  /* типы номеров */
  function renderRooms(){
    var sec=$('sec-rooms'); if(!l.rooms){ sec.hidden=true; return; } sec.hidden=false;
    sec.innerHTML='<h2>'+(l.type==='hotel'?'Типы номеров':'Места и комнаты')+'</h2><div class="rooms" role="radiogroup">'+l.rooms.map(function(r){
      return '<label class="room'+(r.id===st.room?' on':'')+'"><input type="radio" name="room" value="'+r.id+'"'+(r.id===st.room?' checked':'')+'><span class="meta"><b>'+esc(r.name)+'</b><br><span class="muted" style="font-size:13px">До '+S.count(r.guests,['гостя','гостей','гостей'])+' · осталось '+r.left+'</span></span><b>'+S.money(r.price)+'<span class="muted" style="font-weight:600;font-size:13px"> '+(r.perPerson?'за место':'за ночь')+'</span></b></label>';
    }).join('')+'</div>';
  }
  /* календарь */
  function renderCal(){
    var m=st.month, first=new Date(m.y,m.m,1), days=new Date(m.y,m.m+1,0).getDate(), lead=(first.getDay()+6)%7;
    var title=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'][m.m]+' '+m.y;
    var cells=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(function(x){return '<div class="dow">'+x+'</div>';}).join(''), i, k;
    for(i=0;i<lead;i++) cells+='<div class="day out"></div>';
    const unit=D.stay(l,st.room,1,st.guests).total;
    const nights=st.to>st.from && st.from ? S.nights(st.from,st.to) : 0;
    const conflict=nights && (st.from<S.TODAY || rangeBusy(st.from,st.to));
    const alternative=conflict && nextStay();
    const blocks=StayraAvail.ranges(l.id);
    for(let d=1;d<=days;d++){
      k=iso(m.y,m.m,d);
      const past=k<S.TODAY;
      const occupied=blocks.some(r=>k>=r.from&&k<r.to);
      const leaving=st.picking && k>st.from;
      const crosses=leaving && blocks.some(r=>st.from<r.to&&k>r.from);
      const disabled=past || (leaving ? crosses : occupied);
      const selected=k===st.from||k===st.to;
      const edge=occupied&&!disabled;
      const cls='day'+(disabled?' busy':edge?' checkout':'')+
        (selected?' sel':nights&&k>st.from&&k<st.to?' inr':'');
      const info=past?'прошло':crosses?'недоступно':edge?'выезд':occupied?'занято':S.money(unit);
      cells+='<button type="button" class="'+cls+'" data-day="'+k+'" aria-label="'+d+' '+S.MONTHS[m.m]+' '+m.y+', '+info+'" aria-pressed="'+selected+'"'+
        (disabled?' disabled aria-disabled="true"':'')+'><span>'+d+'</span><small>'+info+'</small></button>';
    }
    let message=st.picking?'Выберите дату выезда':!nights?'Выберите дату заезда':
      conflict?'Период недоступен':S.range(st.from,st.to)+' · '+S.money(unit*nights);
    $('sec-cal').innerHTML=`<h2>Календарь и цены</h2><div class="card card-pad cal-wrap">
      <div class="cal-tools" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <button class="btn btn-ghost btn-sm" data-cal="-1" type="button" aria-label="Предыдущий месяц">←</button>
        <span class="cal-title" aria-live="polite" style="font-weight:800">${title}</span>
        <button class="btn btn-ghost btn-sm" data-cal="1" type="button" aria-label="Следующий месяц">→</button></div>
      <div class="cal">${cells}</div>
      <div class="cal-info"><span role="status">${message}</span>
      ${alternative?`<button type="button" id="next-stay">Ближайшие свободные даты · ${S.range(alternative.from,alternative.to)}</button>`:''}
      <button type="button" id="clear-stay">Сбросить даты</button></div>
      <p class="muted" style="font-size:13px;margin-top:10px">Демо · ${S.money(unit)} за ночь. ${st.picking?'В первый занятый день можно выехать. Для другого заезда сбросьте даты.':'Выберите заезд и выезд. Зачёркнутые даты недоступны.'}</p></div>`;
  }
  function renderBox(){
    window.showSimilarHomes(st);
    if(Number.isInteger(st.guests) && st.guests>0){
      const url=new URL(location.href);
      for(const field of ['from','to','guests','room'])if(st[field])url.searchParams.set(field,st[field]);
      if(st.from && st.to && st.to>st.from)url.searchParams.delete('undated');
      else{
        url.searchParams.delete('from');
        url.searchParams.delete('to');
        url.searchParams.set('undated','1');
      }
      try{history.replaceState(history.state,'',url);}catch{}
    }
    var n=(st.from&&st.to&&st.to>st.from)?S.nights(st.from,st.to):0, box=$('book-box');
    var s=D.stay(l,st.room,Math.max(n,1),st.guests), sp=S.split(s.total,l.host);
    var err='';
    var room=l.rooms?l.rooms.filter(function(r){return r.id===st.room;})[0]:null;
    var cap=room?room.guests:l.guests, g=st.guests;
    if(!n) err=!st.from?'Выберите даты заезда и выезда для расчёта стоимости.':'Выберите даты: выезд должен быть позже заезда.';
    else if(st.from<S.TODAY) err='Дата заезда уже прошла. Выберите дату начиная с сегодняшнего дня.';
    else if(rangeBusy(st.from,st.to)) err='Эти даты уже заняли. Выберите другие.';
    else if(!(g>=1)||Math.floor(g)!==g) err='Укажите число гостей: не меньше 1.';
    else if(g>cap) err='Не больше '+S.count(cap,['гостя','гостей','гостей'])+(room?' в варианте «'+esc(room.name)+'»':'')+'. Уменьшите число гостей.';
    $('reserve-total').innerHTML=err?'Уточните даты и гостей':S.money(sp.total)+'<small>за '+S.count(n,['ночь','ночи','ночей'])+'</small>';
    var fromLbl=l.rooms?'от ':'';
    box.innerHTML='<div><span class="price">'+S.money(s.unit)+'</span> <span class="muted">'+(s.perPerson?'за место в ночь':'за ночь')+'</span></div>'+
      '<div class="dates"><div class="field"><label for="b-from">Заезд</label><input class="input pill" type="date" id="b-from" value="'+st.from+'"></div><div class="field"><label for="b-to">Выезд</label><input class="input pill" type="date" id="b-to" value="'+st.to+'"></div></div>'+
      '<div class="field"><label for="b-guests">Гости</label><input class="input pill" type="number" id="b-guests" min="1" max="'+cap+'" value="'+st.guests+'"></div>'+
      (err?'<div class="field-error" role="alert">'+err+'</div>':
      '<div class="bk-lines" id="bk-lines"><div class="ln"><span>Проживание, '+S.count(n,['ночь','ночи','ночей'])+(s.perPerson?' · '+S.count(st.guests,['место','места','мест']):'')+(room?' · '+esc(room.name):'')+'</span><b>'+S.money(sp.total)+'</b></div>'+
      '<div class="ln big"><span>Предоплата сейчас ('+sp.pct+'%)</span><b id="bk-prepay">'+S.money(sp.prepay)+'</b></div>'+
      '<div class="ln rest"><span>Остаток хозяину при заезде</span><b id="bk-rest">'+S.money(sp.rest)+'</b></div></div>'+
      '<div class="pay-two"><div class="now"><small>Платите сейчас</small><b>'+S.money(sp.prepay)+'</b></div><div><small>Платите хозяину при заезде</small><b>'+S.money(sp.rest)+'</b></div></div>')+
      '<button class="btn" type="button" id="book-go"'+(err?' disabled style="opacity:.5;cursor:not-allowed"':'')+'>'+(l.instant?'Забронировать':'Отправить запрос')+'</button>'+
      '<p class="bk-note">Предоплата равна комиссии «Простории» и входит в стоимость проживания. Сборов сверху нет. Контакты хозяина откроются после предоплаты.'+(l.instant?'':' Хозяин отвечает на запрос, после этого вы вносите предоплату.')+'</p>';
  }
  function renderAll(){ renderRooms(); renderCal(); renderBox(); }
  /* Первый клик по кнопке после правки поля не должен теряться: не даём полю потерять фокус на mousedown,
     иначе change перерисует блок и кнопка под курсором заменится до click. */
  document.addEventListener('mousedown',function(e){ if(e.target.closest&&e.target.closest('#book-go')) e.preventDefault(); });
  document.addEventListener('click',function(e){
    if(e.target.closest('#clear-stay')){
      st.from=''; st.to=''; st.picking=false; renderAll();
      $('sec-cal').querySelector('[data-day]:enabled')?.focus({preventScroll:true}); return;
    }
    if(e.target.closest('#next-stay')){
      const next=nextStay();
      if(next){Object.assign(st,next,{picking:false});showMonth(st.from);renderAll();}
      return;
    }
    var c=e.target.closest('[data-cal]'); if(c){ var m=st.month, nm=m.m+(+c.dataset.cal); st.month={y:m.y+Math.floor(nm/12),m:((nm%12)+12)%12}; renderCal(); document.querySelector('[data-cal="'+c.dataset.cal+'"]').focus({preventScroll:true}); return; }
    var d=e.target.closest('[data-day]'); if(d&&d.getAttribute('aria-disabled')!=='true'){
      var k=d.dataset.day;
      if(!st.picking||k<=st.from){ st.from=k; st.to=''; st.picking=true; }
      else { st.to=k; st.picking=false; }
      renderCal(); renderBox();
      document.querySelector('[data-day="'+k+'"]').focus({preventScroll:true}); return;
    }
    var go=e.target.closest('#book-go');
    if(go){
      if(go.disabled) return;
      /* если поле ещё в фокусе (клик без потери фокуса), берём его текущее значение */
      var gi=$('b-guests'); if(gi&&document.activeElement===gi){ st.guests=gi.value===''?0:+gi.value; renderBox(); go=$('book-go'); if(!go||go.disabled) return; }
      var p=new URLSearchParams({id:l.id,from:st.from,to:st.to,guests:st.guests}); if(st.room) p.set('room',st.room);
      location.href='booking.html?'+p.toString(); return;
    }
    var f=e.target.closest('#fav-btn'); if(f){ var on=D.favs.toggle(l.id); f.classList.toggle('on',on); f.setAttribute('aria-pressed',on); }
  });
  document.addEventListener('change',function(e){
    var t=e.target;
    if(t.id==='b-from'){ st.from=t.value; if(st.to&&st.to<=st.from) st.to=''; st.picking=!!st.from&&!st.to&&!isBusy(st.from); if(st.from) st.month={y:+st.from.slice(0,4),m:+st.from.slice(5,7)-1}; renderCal(); renderBox(); }
    else if(t.id==='b-to'){ st.to=t.value; st.picking=false; renderCal(); renderBox(); }
    else if(t.id==='b-guests'){ st.guests=t.value===''?0:+t.value; renderCal(); renderBox(); }
    else if(t.name==='room'){ st.room=t.value; renderAll(); }
  });
  window.addEventListener('storage',e=>{if(!e.key||e.key==='stayra.bookings')renderAll();});
  window.addEventListener('pageshow',e=>{if(e.persisted)renderAll();});
  renderAll();
  /* Повторная бронь из «Поездок»: понятное предзаполнение — число гостей из прошлой поездки, даты по умолчанию ближайшие свободные */
  if(q.get('repeat')){
    var rb=document.createElement('div'); rb.id='repeat-note'; rb.className='chip chip-terra'; rb.style.cssText='white-space:normal;margin-bottom:10px';
    rb.textContent='Повторная бронь: '+S.count(st.guests,['гость','гостя','гостей'])+', как в прошлой поездке. Выберите новые даты заезда и выезда.';
    var bb=$('book-box'); bb.parentNode.insertBefore(rb,bb);
  }
})();
