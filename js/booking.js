(function(){
  var S=Stayra, D=StayraData, B=StayraBookings, esc=S.esc, $=function(i){return document.getElementById(i);};
  var q=new URLSearchParams(location.search), l=D.byId(q.get('id')), from=q.get('from'), to=q.get('to'), guests=q.has('guests')&&q.get('guests')!==''?+q.get('guests'):1, room=q.get('room')||null;
  var n=(from&&to&&to>from)?S.nights(from,to):0;
  function rangeBusy(f,t){ return StayraAvail.overlaps(l.id,f,t); }
  if(!l||!from||!to){ $('bk-layout').hidden=true; var m=$('bk-missing'); m.hidden=false; m.innerHTML='<div class="card empty" style="margin-top:20px"><div class="ico">📅</div><h3>Не хватает данных для брони</h3><p>Выберите жильё и даты в поиске, и мы продолжим оформление.</p><a class="btn" href="search.html">Перейти к поиску</a></div>'; return; }
  $('sample-help').hidden=false;
  $('sample-fill').addEventListener('click',function(){
    $('g-name').value='Анна Примерова';
    $('g-phone').value='+7 000 000-00-00';
    $('g-email').value='guest@example.invalid';
    ['name','phone','email'].forEach(function(key){err('e-'+key,'');});
    $('g-agree').focus();
  });
  var guestsRaw=guests; if(!(guests>=1)) guests=1; /* для расчёта; недопустимое число блокирует оформление ниже */
  var back='listing.html?id='+l.id+'&from='+from+'&to='+to+'&guests='+guests+(room?'&room='+room:'');
  $('back-l').href=back;
  var s, sp, rm=l.rooms?l.rooms.filter(function(r){return r.id===room;})[0]:null;
  $('bk-h1').textContent=l.instant?'Бронирование':'Запрос на бронь';
  $('bk-lead').textContent=l.instant?'Мгновенное бронирование: после предоплаты бронь сразу подтверждена.':'Хозяин ответит на запрос. После подтверждения вы внесёте предоплату.';
  var blocked=false, cap=rm?rm.guests:l.guests;
  $('bk-sum').innerHTML='<div class="sum-photo" style="background-image:url('+l.img+')" role="img" aria-label="Фото жилья"></div>'+
    '<div><span class="chip chip-terra">'+D.TYPES[l.type]+'</span> '+(l.instant?'<span class="chip chip-ok">Мгновенная бронь</span>':'<span class="chip">По запросу</span>')+'<h3 style="margin-top:8px">'+esc(l.title)+'</h3><div class="muted" style="font-size:14px">'+esc(l.city)+' · '+esc(l.area)+'</div></div>'+
    '<div class="bk-dates"><div class="field"><label for="bk-from">Заезд</label><input class="input pill" type="date" id="bk-from" min="'+S.TODAY+'" value="'+from+'"></div><div class="field"><label for="bk-to">Выезд</label><input class="input pill" type="date" id="bk-to" value="'+to+'"></div></div>'+
    '<div id="bk-dates-err" class="field-error" role="alert"></div>'+
    '<div id="bk-nights" class="muted" style="font-size:14px;margin-top:-8px"></div>'+
    '<div class="bk-lines" id="bk-sumlines"></div>'+
    '<p class="bk-note">Предоплата равна комиссии «Простории» и входит в стоимость проживания. Сборов сверху нет.</p>';
  function recalc(){
    var f=$('bk-from').value, t=$('bk-to').value, msg='';
    n=(f&&t&&t>f)?S.nights(f,t):0;
    if(!n) msg='Выберите даты: выезд должен быть позже заезда.';
    else if(f<S.TODAY) msg='Дата заезда уже прошла. Выберите дату начиная с сегодняшнего дня.';
    else if(rangeBusy(f,t)) msg='Эти даты уже заняли: на них есть подтверждённая бронь. Выберите другие.';
    else if(!(guestsRaw>=1)||Math.floor(guestsRaw)!==guestsRaw) msg='Укажите число гостей: не меньше 1.';
    else if(guestsRaw>cap) msg='Не больше '+S.count(cap,['гостя','гостей','гостей'])+(rm?' в варианте «'+esc(rm.name)+'»':'')+'. Вернитесь к карточке и уменьшите число гостей.';
    blocked=!!msg;
    $('bk-dates-err').textContent=msg;
    var btn=$('bk-submit'); btn.disabled=blocked; btn.style.opacity=blocked?'.5':''; btn.style.cursor=blocked?'not-allowed':'';
    if(n){ from=f; to=t; }
    s=D.stay(l,room,Math.max(n,1),guests); sp=S.split(s.total,l.host);
    $('bk-nights').textContent=n?(S.range(from,to)+' · '+S.count(n,['ночь','ночи','ночей'])+' · '+S.count(guests,['гость','гостя','гостей'])+(rm?' · '+rm.name:'')):'';
    $('bk-sumlines').innerHTML=blocked?'':'<div class="ln"><span>Проживание</span><b>'+S.money(sp.total)+'</b></div><div class="ln big"><span>Предоплата сейчас ('+sp.pct+'%)</span><b>'+S.money(sp.prepay)+'</b></div><div class="ln rest"><span>Остаток хозяину при заезде</span><b>'+S.money(sp.rest)+'</b></div>';
    btn.textContent=blocked?(l.instant?'Оплатить предоплату':'Отправить запрос'):(l.instant?'Оплатить предоплату '+S.money(sp.prepay):'Отправить запрос');
    if(!l.instant){ var pb=$('pay-block'); if(pb && !blocked) pb.innerHTML='<h2>Оплата</h2><p class="muted" style="margin-top:6px">Сейчас платить не нужно. После подтверждения хозяином вы внесёте предоплату '+S.money(sp.prepay)+' (СБП или карта).</p>'; }
    var p=new URLSearchParams({id:l.id,from:from,to:to,guests:guests}); if(room) p.set('room',room);
    try{ history.replaceState(null,'','?'+p.toString()); }catch(e){}
  }
  $('bk-from').addEventListener('change',recalc); $('bk-to').addEventListener('change',recalc);
  recalc();
  document.querySelectorAll('.method input').forEach(function(i){ i.addEventListener('change',function(){ document.querySelectorAll('.method').forEach(function(m){ m.classList.toggle('on',m.querySelector('input').checked); }); }); });
  function err(id,t){
    var field=$(id.replace('e-','g-'));
    $(id).textContent=t||'';
    field.setAttribute('aria-invalid',String(!!t));
    field.setAttribute('aria-describedby',id);
    return !!t;
  }
  $('bk-form').addEventListener('submit',function(e){
    e.preventDefault();
    var name=$('g-name').value.trim(), ph=$('g-phone').value.replace(/\D/g,''), em=$('g-email').value.trim(), bad=false;
    bad=err('e-name',name.split(/\s+/).length<2||name.length<5?'Укажите имя и фамилию.':'')||bad;
    bad=err('e-phone',ph.length<10?'Введите телефон полностью, не меньше 10 цифр.':'')||bad;
    bad=err('e-email',!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)?'Проверьте адрес почты.':'')||bad;
    bad=err('e-agree',!$('g-agree').checked?'Подтвердите согласие с правилами.':'')||bad;
    if(bad){ $('bk-form').querySelector('[aria-invalid=true]').focus(); return; }
    recalc();
    if(blocked) return;
    var pm=document.querySelector('input[name=pm]:checked');
    var b=B.create({listing:l.id,room:room,from:from,to:to,guests:guests,total:sp.total,prepay:sp.prepay,rest:sp.rest,pct:sp.pct,instant:l.instant,method:pm?pm.value:'',guest:{name:name,phone:$('g-phone').value.trim(),email:em,note:$('g-note').value.trim()}});
    location.href='booking-status.html?b='+b.id;
  });
})();
