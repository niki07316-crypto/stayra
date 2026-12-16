(function(){
  var S=Stayra, D=StayraData, esc=S.esc, grid=document.getElementById('fav-grid');
  var heart='<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.4 5c2 0 3.6 1.1 4.6 2.7h2C14 6.1 15.6 5 17.6 5 21 5 22.8 8.6 21.5 11.8 19.5 16.4 12 21 12 21z"/></svg>';
  function render(){
    var list=D.favs.get().map(D.byId).filter(Boolean);
    document.getElementById('fav-grid').style.display=list.length?'':'block';
    if(!list.length){ grid.innerHTML='<div class="card empty"><div class="ico">♡</div><h3>В избранном пусто</h3><p>Нажимайте на сердечко у жилья, которое понравилось, и мы сохраним его.</p><a class="btn" href="search.html">Перейти к поиску</a></div>'; return; }
    grid.innerHTML=list.map(function(l){
      var p=l.rooms?Math.min.apply(null,l.rooms.map(function(r){return r.price;})):l.price;
      return '<article class="card fav-card" data-id="'+l.id+'"><div class="photo"><img src="'+l.img+'" alt="" onerror="this.remove()"></div><button class="heart" type="button" data-unfav="'+l.id+'" aria-label="Убрать из избранного">'+heart+'</button><div class="info"><span class="muted" style="font-size:13px;font-weight:700">'+D.TYPES[l.type]+(l.instant?' · мгновенная бронь':'')+'</span><h3><a href="listing.html?id='+l.id+'">'+esc(l.title)+'</a></h3><div class="muted" style="font-size:14px">'+esc(l.city)+'</div><div><b>'+(l.rooms?'от ':'')+S.money(p)+'</b> <span class="muted">за ночь</span></div></div></article>';
    }).join('');
  }
  document.addEventListener('click',function(e){ var b=e.target.closest('[data-unfav]'); if(b){ D.favs.toggle(b.dataset.unfav); render(); } });
  render();
})();
