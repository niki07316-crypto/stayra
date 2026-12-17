/* Входящие из пути бронирования. Имена в демо — фильтр, не авторизация. */
(function(){
  var S=Stayra, B=StayraBookings, D=StayraData, esc=S.esc;
  function rows(matches){
    return B.all().filter(function(b){
      var l=D.byId(b.listing);
      return !b.instant && l && B.BY[b.status] && matches(l.host);
    });
  }
  function elapsed(start){
    var mins=Math.max(0,Math.floor((Date.now()-start)/60000));
    if(!mins) return 'Меньше минуты';
    return (mins>=60?Math.floor(mins/60)+' ч ':'')+mins%60+' мин';
  }
  function tick(){
    document.querySelectorAll('[data-wait]').forEach(function(el){
      var value=elapsed(+el.dataset.wait);
      if(el.textContent!==value) el.textContent=value;
    });
  }
  function card(b){
    var l=D.byId(b.listing), st=B.BY[b.status], pending=b.status==='requested';
    var busy=pending && StayraAvail.overlaps(b.listing,b.from,b.to);
    var timer=b.createdAt?'<b data-wait="'+Number(b.createdAt)+'">'+elapsed(b.createdAt)+'</b>':'Время неизвестно';
    var room=l.rooms&&l.rooms.find(function(r){return r.id===b.room;});
    var note=b.guest && b.guest.note;
    return '<article class="card rq" data-request="'+esc(b.id)+'">'+
      '<div class="rq-main"><img src="'+esc(l.img)+'" alt=""><div><div class="muted">'+esc(l.city)+' · '+esc(l.host)+'</div>'+
      '<h3>'+esc(l.title)+(room?' · '+esc(room.name):'')+'</h3><div>'+S.range(b.from,b.to)+' · '+S.count(b.guests,['гость','гостя','гостей'])+'</div></div></div>'+
      '<div class="rq-amount"><strong>'+S.money(b.total)+'</strong> за '+S.count(S.nights(b.from,b.to),['ночь','ночи','ночей'])+
      '<div>Предоплата '+S.money(b.prepay)+' · '+esc(b.pct)+'%</div><div>При заезде '+S.money(b.rest)+'</div></div>'+
      '<div class="rq-decision"><span class="chip '+st.chip+'">'+st.label+'</span>'+
      (pending?'<div class="rq-time">Ожидание · '+timer+'</div>'+
        (busy?'<p class="rq-error">Даты уже заняты</p>':'')+
        '<div class="rq-buttons"><button class="btn btn-sm" data-answer="confirmed" '+(busy?'disabled':'')+'>Принять</button>'+
        '<button class="btn btn-ghost btn-sm" data-answer="cancelled_host">Отклонить</button></div>':'<div>'+esc(st.host)+'</div>')+'</div>'+
      '<div class="rq-foot"><span>'+esc((b.guest&&b.guest.name)||'Гость')+(note?' · '+esc(note):'')+'</span>'+
      '<a href="booking-status.html?b='+encodeURIComponent(b.id)+'">Бронь '+esc(b.id)+' →</a></div></article>';
  }
  function render(list){
    var waiting=list.filter(function(b){return b.status==='requested';}).reverse();
    var history=list.filter(function(b){return b.status!=='requested';});
    var empty='<div class="card empty"><h3>Нет заявок без ответа</h3><p class="muted">Здесь появятся запросы гостей на ваши объекты.</p>'+
      (document.getElementById('only-mine').checked?'<button class="btn btn-ghost" data-action="show-all">Показать всех хозяев</button>':'<a class="btn btn-ghost" href="search.html">Перейти к поиску</a>')+'</div>';
    return (waiting.length?waiting.map(card).join(''):history.length?'':empty)+
      (history.length?'<h2 class="rq-history">История заявок</h2>'+history.map(card).join(''):'');
  }
  function answer(id,next,matches){
    var b=B.get(id), l=b&&D.byId(b.listing);
    if(!l||!matches(l.host)||b.status!=='requested'||b.instant) return 'Заявка уже изменилась. Проверьте статус.';
    if(next==='confirmed'&&StayraAvail.overlaps(l.id,b.from,b.to)) return 'Даты уже заняты. Выберите другую заявку.';
    if(next!=='confirmed'&&next!=='cancelled_host') return 'Неизвестное действие';
    var text=next==='confirmed'?'Хозяин подтвердил заявку':'Хозяин отклонил заявку';
    var saved=B.setStatus(id,next,text), check=B.get(id);
    return saved&&check&&check.status===next?text+' · '+id:'Не удалось сохранить ответ. Проверьте хранилище браузера.';
  }
  window.StayraInbox={rows:rows,render:render,answer:answer};
  setInterval(tick,10000);
})();
