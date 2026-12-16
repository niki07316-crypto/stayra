(function(){
  var S=Stayra, D=StayraData, B=StayraBookings, esc=S.esc, $=function(i){return document.getElementById(i);};
  var q=new URLSearchParams(location.search), l=D.byId(q.get('id')), from=q.get('from'), to=q.get('to'), guests=Math.max(1,+q.get('guests')||1), room=q.get('room')||null;
  var n=(from&&to&&to>from)?S.nights(from,to):0;
  if(!l||!n){ $('bk-layout').hidden=true; var m=$('bk-missing'); m.hidden=false; m.innerHTML='<div class="card empty" style="margin-top:20px"><div class="ico">📅</div><h3>Не хватает данных для брони</h3><p>Выберите жильё и даты в поиске, и мы продолжим оформление.</p><a class="btn" href="search.html">Перейти к поиску</a></div>'; return; }
  var back='listing.html?id='+l.id+'&from='+from+'&to='+to+'&guests='+guests+(room?'&room='+room:'');
  $('back-l').href=back;
  var s=D.stay(l,room,n,guests), sp=S.split(s.total,l.host), rm=l.rooms?l.rooms.filter(function(r){return r.id===room;})[0]:null;
  $('bk-h1').textContent=l.instant?'Бронирование':'Запрос на бронь';
  $('bk-lead').textContent=l.instant?'Мгновенное бронирование: после предоплаты бронь сразу подтверждена.':'Хозяин ответит на запрос. После подтверждения вы внесёте предоплату.';
  $('bk-submit').textContent=l.instant?'Оплатить предоплату '+S.money(sp.prepay):'Отправить запрос';
  if(!l.instant) $('pay-block').innerHTML='<h2>Оплата</h2><p class="muted" style="margin-top:6px">Сейчас платить не нужно. После подтверждения хозяином вы внесёте предоплату '+S.money(sp.prepay)+' (СБП или карта).</p>';
  $('bk-sum').innerHTML='<div class="sum-photo" style="background-image:url('+l.img+')" role="img" aria-label="Фото жилья"></div>'+
    '<div><span class="chip chip-terra">'+D.TYPES[l.type]+'</span> '+(l.instant?'<span class="chip chip-ok">Мгновенная бронь</span>':'<span class="chip">По запросу</span>')+'<h3 style="margin-top:8px">'+esc(l.title)+'</h3><div class="muted" style="font-size:14px">'+esc(l.city)+' · '+esc(l.area)+'</div></div>'+
    '<div><b>'+S.range(from,to)+'</b><div class="muted" style="font-size:14px">'+S.count(n,['ночь','ночи','ночей'])+' · '+S.count(guests,['гость','гостя','гостей'])+(rm?' · '+esc(rm.name):'')+'</div></div>'+
    '<div class="bk-lines"><div class="ln"><span>Проживание</span><b>'+S.money(sp.total)+'</b></div><div class="ln big"><span>Предоплата сейчас ('+sp.pct+'%)</span><b>'+S.money(sp.prepay)+'</b></div><div class="ln rest"><span>Остаток хозяину при заезде</span><b>'+S.money(sp.rest)+'</b></div></div>'+
    '<p class="bk-note">Предоплата равна комиссии Stayra и входит в стоимость проживания. Сборов сверху нет. Итого за проживание: '+S.money(sp.total)+'.</p>';
  document.querySelectorAll('.method input').forEach(function(i){ i.addEventListener('change',function(){ document.querySelectorAll('.method').forEach(function(m){ m.classList.toggle('on',m.querySelector('input').checked); }); }); });
  function err(id,t){ $(id).textContent=t||''; return !!t; }
  $('bk-form').addEventListener('submit',function(e){
    e.preventDefault();
    var name=$('g-name').value.trim(), ph=$('g-phone').value.replace(/\D/g,''), em=$('g-email').value.trim(), bad=false;
    bad=err('e-name',name.split(/\s+/).length<2||name.length<5?'Укажите имя и фамилию.':'')||bad;
    bad=err('e-phone',ph.length<10?'Введите телефон полностью, не меньше 10 цифр.':'')||bad;
    bad=err('e-email',!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)?'Проверьте адрес почты.':'')||bad;
    bad=err('e-agree',!$('g-agree').checked?'Подтвердите согласие с правилами.':'')||bad;
    if(bad) return;
    var pm=document.querySelector('input[name=pm]:checked');
    var b=B.create({listing:l.id,room:room,from:from,to:to,guests:guests,total:sp.total,prepay:sp.prepay,rest:sp.rest,pct:sp.pct,instant:l.instant,method:pm?pm.value:'',guest:{name:name,phone:$('g-phone').value.trim(),email:em,note:$('g-note').value.trim()}});
    location.href='booking-status.html?b='+b.id;
  });
})();
