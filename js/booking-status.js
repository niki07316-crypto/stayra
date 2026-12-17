(function(){
  var S=Stayra, D=StayraData, B=StayraBookings, esc=S.esc, $=function(i){return document.getElementById(i);};
  var id=new URLSearchParams(location.search).get('b');
  function render(){
    var b=B.get(id), l=b&&D.byId(b.listing);
    if(!b||!l){ $('st-root').hidden=true; var m=$('st-missing'); m.hidden=false; m.innerHTML='<div class="card empty" style="margin-top:20px"><div class="ico">🧳</div><h3>Бронь не найдена</h3><p>Она могла быть создана в другом браузере. Откройте список поездок.</p><a class="btn" href="trips.html">Мои поездки</a></div>'; return; }
    var st=B.BY[b.status], paid=['prepaid','checkedin','completed'].indexOf(b.status)>-1, n=S.nights(b.from,b.to);
    $('st-h1').textContent='Бронь '+b.id;
    var chip=$('st-chip'); chip.textContent=st.label; chip.className='chip '+st.chip;
    $('st-text').textContent=st.guest;
    // действия гостя
    var act='';
    if(b.status==='confirmed') act+='<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b>Внесите предоплату '+S.money(b.prepay)+'</b><div class="muted" style="font-size:14px">Она равна комиссии «Простории» и входит в стоимость. Остаток '+S.money(b.rest)+' вы платите хозяину при заезде.</div></div><button class="btn" id="a-pay" type="button">Оплатить '+S.money(b.prepay)+'</button></div>';
    else if(b.status==='requested') act+='<b>Ждём ответа хозяина</b><div class="muted" style="font-size:14px">Предоплата не нужна, пока хозяин не подтвердит запрос.</div>';
    else if(b.status==='prepaid'||b.status==='checkedin') act+='<b>Остаток '+S.money(b.rest)+' вы платите хозяину при заезде.</b><div class="muted" style="font-size:14px">Предоплата '+S.money(b.prepay)+' уже внесена.</div>';
    else if(b.status==='completed') act+='<b>Поездка закончилась</b><div class="muted" style="font-size:14px">Отзыв можно оставить в разделе «Поездки».</div><a class="btn btn-sm" style="margin-top:10px" href="trips.html#completed">Перейти к отзыву</a>';
    else act+='<b>'+st.label+'</b><div class="muted" style="font-size:14px">'+esc(st.money)+'</div><a class="btn btn-sm" style="margin-top:10px" href="search.html?city='+encodeURIComponent(l.city)+'">Найти другое жильё</a>';
    if(B.NEXT[b.status].indexOf('cancelled_guest')>-1) act+='<div style="margin-top:14px;padding-top:14px;border-top:1px dashed var(--line);display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" id="a-cancel" type="button">Отменить бронь</button><span class="muted" style="font-size:13px;flex:1;min-width:200px">Вернём ли предоплату, зависит от правил отмены. Условия возврата уточняются.</span></div>';
    if(b.status==='requested') act+='<a id="host-request" class="btn btn-ghost btn-sm" style="margin-top:12px" href="cabinet.html?request='+encodeURIComponent(id)+'#requests">Демо · Ответить как хозяин →</a>';
    $('st-actions').innerHTML=act;
    // timeline
    $('st-timeline').innerHTML=b.history.map(function(h,i){
      var s=B.BY[h.s], last=i===b.history.length-1, bad=h.s.indexOf('cancelled')===0||h.s==='noshow';
      return '<li class="'+(bad?'bad':(last?'':'past'))+'"><span class="dot"></span><b>'+s.label+'</b><div class="when">'+esc(h.at)+(h.note?' · '+esc(h.note):'')+'</div>'+(last?'<div class="muted" style="font-size:14px;margin-top:2px">'+esc(s.money)+'</div>':'')+'</li>';
    }).join('');
    // demo
    $('st-demo').innerHTML=B.NEXT[b.status].length?B.NEXT[b.status].map(function(k){ return '<button class="btn btn-ghost btn-sm" type="button" data-to="'+k+'">'+B.BY[k].label+'</button>'; }).join(''):'<span class="muted">Дальше статусов нет</span>';
    // side
    var hh=S.findHost(l.host);
    $('st-side').innerHTML='<div class="sum-photo" style="aspect-ratio:16/8;border-radius:var(--r-card);background:url('+l.img+') center/cover"></div>'+
      '<div><h3>'+esc(l.title)+'</h3><div class="muted" style="font-size:14px">'+esc(l.city)+' · '+esc(l.area)+'</div></div>'+
      '<div><b>'+S.range(b.from,b.to)+'</b><div class="muted" style="font-size:14px">'+S.count(n,['ночь','ночи','ночей'])+' · '+S.count(b.guests,['гость','гостя','гостей'])+'</div></div>'+
      '<div class="bk-lines"><div class="ln"><span>Проживание</span><b>'+S.money(b.total)+'</b></div><div class="ln big"><span>Предоплата ('+b.pct+'%)</span><b>'+S.money(b.prepay)+'</b></div><div class="ln rest"><span>Остаток хозяину при заезде</span><b>'+S.money(b.rest)+'</b></div></div>'+
      '<div class="card card-pad" style="box-shadow:none;background:var(--cream)"><b>Хозяин: '+esc(l.host)+'</b><div style="margin-top:4px" id="host-contact">'+(paid?'Телефон: <b>'+esc(hh?hh.phone:'+7 900 000-00-00')+'</b>':'<span class="muted">Контакты откроются после предоплаты.</span>')+'</div></div>';
  }
  document.addEventListener('click',function(e){
    var t=e.target.closest('[data-to]'); if(t){ B.setStatus(id,t.dataset.to,'Демо'); render(); return; }
    if(e.target.id==='a-pay'){ B.setStatus(id,'prepaid','Предоплата внесена'); render(); return; }
    if(e.target.id==='a-cancel'){ if(confirm('Отменить бронь? Условия возврата предоплаты уточняются.')){ B.setStatus(id,'cancelled_guest','Гость отменил бронь'); render(); } }
  });
  window.addEventListener('storage',function(e){if(e.key==='stayra.bookings'||e.key===null) render();});
  window.addEventListener('pageshow',function(e){if(e.persisted) render();});
  render();
})();
