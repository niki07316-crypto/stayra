(function(){
  var S=Stayra, D=StayraData, esc=S.esc;
  var $=function(id){return document.getElementById(id);};
  var state={type:'all',view:'list'};
  var heartSvg='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5 6.4 5c2 0 3.6 1.1 4.6 2.7h2C14 6.1 15.6 5 17.6 5 21 5 22.8 8.6 21.5 11.8 19.5 16.4 12 21 12 21z"/></svg>';
  var q=new URLSearchParams(location.search);
  $('s-city').value=q.get('city')||'';
  $('s-from').value=q.get('from')||'2027-01-04';
  $('s-to').value=q.get('to')||'2027-01-08';
  $('s-guests').value=q.get('guests')||2;
  if(q.get('type')&&D.TYPES[q.get('type')]) state.type=q.get('type');
  if(q.get('instant')==='1') $('f-instant').checked=true;
  if(q.get('view')==='map') state.view='map';
  if(q.get('price')) $('f-price').value=q.get('price');
  if(q.get('rating')) $('f-rating').value=q.get('rating');
  if(q.get('sort')) $('sort').value=q.get('sort');
  (q.get('amen')||'').split(',').forEach(function(a){ var i=document.querySelector('#f-amen input[value="'+a+'"]'); if(i) i.checked=true; });

  function dates(){
    var f=$('s-from').value, t=$('s-to').value, ok=f&&t&&t>f;
    return {from:f,to:t,ok:ok,n:ok?S.nights(f,t):0,guests:Math.max(1,+$('s-guests').value||1)};
  }
  function norm(s){ return (s||'').toLowerCase().replace(/ё/g,'е'); }
  function filtered(){
    var d=dates(), city=norm($('s-city').value.trim()), maxP=+$('f-price').value, minR=+$('f-rating').value;
    var am=[].slice.call(document.querySelectorAll('#f-amen input:checked')).map(function(i){return i.value;});
    var inst=$('f-instant').checked;
    return D.LISTINGS.filter(function(l){
      if(city && norm(l.city).indexOf(city)===-1 && norm(l.area).indexOf(city)===-1 && norm(l.title).indexOf(city)===-1) return false;
      if(state.type!=='all' && l.type!==state.type) return false;
      if(inst && !l.instant) return false;
      var p=l.rooms?Math.min.apply(null,l.rooms.map(function(r){return r.price;})):l.price;
      if(maxP<10000 && p>maxP) return false;
      if(minR && l.rating<minR) return false;
      if(am.some(function(a){return l.amen.indexOf(a)===-1;})) return false;
      if(!l.rooms && l.type!=='hotel' && l.guests<d.guests) return false;
      return true;
    });
  }
  function sorted(list){
    var s=$('sort').value, a=list.slice();
    function p(l){ return l.rooms?Math.min.apply(null,l.rooms.map(function(r){return r.price;})):l.price; }
    if(s==='price-asc') a.sort(function(x,y){return p(x)-p(y);});
    else if(s==='price-desc') a.sort(function(x,y){return p(y)-p(x);});
    else if(s==='rating') a.sort(function(x,y){return y.rating-x.rating;});
    else a.sort(function(x,y){return D.rankScore(y)-D.rankScore(x);});
    return a;
  }
  function priceBlock(l,d){
    var from=l.rooms?'от ':'';
    var first=l.rooms?l.rooms.slice().sort(function(a,b){return a.price-b.price;})[0].id:null;
    var s=D.stay(l,first,Math.max(1,d.n),d.guests), unit=s.unit, unitLabel=s.perPerson?'за место':'за ночь';
    if(!d.ok) return '<div><div class="total">'+from+S.money(unit)+'</div><div class="sub">'+unitLabel+'</div></div>';
    var sp=S.split(s.total,l.host);
    return '<div><div class="total">'+S.money(s.total)+'</div><div class="sub">'+from+S.money(unit)+' '+unitLabel+', '+S.count(d.n,['ночь','ночи','ночей'])+'</div></div><span class="pre" title="Предоплата равна комиссии и входит в стоимость">Предоплата '+S.money(sp.prepay)+'</span>';
  }
  function card(l,d){
    var link='listing.html?id='+l.id+'&from='+d.from+'&to='+d.to+'&guests='+d.guests;
    var badges='<span class="badge">'+D.TYPES[l.type]+'</span>'+(l.instant?'<span class="badge t">Мгновенная бронь</span>':'')+(l.verified?'<span class="badge">Проверено</span>':'');
    var am=l.amen.slice(0,3).map(function(a){return D.AMEN[a];}).join(' · ');
    return '<article class="card lcard" data-id="'+l.id+'"><div class="photo"><img src="'+l.img+'" alt="" onerror="this.remove()"><div class="badges">'+badges+'</div>'+
      '<button type="button" class="heart'+(D.favs.has(l.id)?' on':'')+'" data-fav="'+l.id+'" aria-label="В избранное" aria-pressed="'+D.favs.has(l.id)+'">'+heartSvg+'</button></div>'+
      '<div class="info"><h3><a href="'+link+'">'+esc(l.title)+'</a></h3><div class="area">'+esc(l.city)+' · '+esc(l.area)+'</div>'+
      '<div class="tags">'+D.TYPES[l.type]+(l.type==='hostel'||l.type==='hotel'?' · '+esc(l.beds):' · до '+S.count(l.guests,['гостя','гостей','гостей'])+' · '+esc(l.beds))+' · '+am+'</div>'+
      '<div class="tags">★ '+String(l.rating).replace('.',',')+' · '+S.count(l.reviews,['отзыв','отзыва','отзывов'])+'</div>'+
      '<div class="pricebox">'+priceBlock(l,d)+'</div></div></article>';
  }
  var MAPBG='<svg class="bg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#F1E6D2"/><path d="M-5 70 C 20 60, 35 85, 60 72 S 95 60, 105 68 L105 80 C 90 74, 70 90, 55 84 S 20 74,-5 82Z" fill="#DCE6E3"/><rect x="62" y="8" width="26" height="20" rx="6" fill="#D9E3C8"/><rect x="8" y="38" width="18" height="14" rx="6" fill="#D9E3C8"/><g stroke="#FFFCF6" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M0 30 L100 22"/><path d="M0 55 L100 48"/><path d="M30 0 L38 100"/><path d="M66 0 L60 100"/><path d="M0 90 L100 12"/></g></svg>';
  function renderMap(list){
    var city=$('s-city').value.trim(), cities={};
    list.forEach(function(l){ cities[l.city]=1; });
    var keys=Object.keys(cities), html=MAPBG;
    if(keys.length===1){
      html+=list.map(function(l){ var p=l.rooms?Math.min.apply(null,l.rooms.map(function(r){return r.price;})):l.price; return '<button type="button" class="pin" data-pin="'+l.id+'" style="left:'+l.x+'%;top:'+l.y+'%">'+(l.rooms?'от ':'')+S.money(p)+'</button>'; }).join('');
      html+='<div class="map-note">Макет карты: '+keys[0]+'. Метки стоят условно, реальная карта подключится с адресным справочником.</div>';
    } else if(keys.length>1){
      html+='<div class="map-hint"><div><b>Выберите город, чтобы увидеть жильё на карте</b><p class="muted" style="margin-top:6px">Сейчас в выдаче '+S.count(keys.length,['город','города','городов'])+'.</p></div></div>';
    } else html+='<div class="map-hint"><div><b>Нет жилья по этим условиям</b></div></div>';
    $('res-map').innerHTML=html;
  }
  function sync(){
    var p=new URLSearchParams(), d=dates();
    if($('s-city').value.trim()) p.set('city',$('s-city').value.trim());
    if(d.from) p.set('from',d.from); if(d.to) p.set('to',d.to); p.set('guests',d.guests);
    if(state.type!=='all') p.set('type',state.type);
    if($('f-instant').checked) p.set('instant','1');
    if(+$('f-price').value<10000) p.set('price',$('f-price').value);
    if(+$('f-rating').value) p.set('rating',$('f-rating').value);
    var am=[].slice.call(document.querySelectorAll('#f-amen input:checked')).map(function(i){return i.value;}); if(am.length) p.set('amen',am.join(','));
    if($('sort').value!=='rank') p.set('sort',$('sort').value);
    if(state.view==='map') p.set('view','map');
    try{ history.replaceState(null,'','?'+p.toString()); }catch(e){}
  }
  function render(){
    var d=dates(), err=$('s-error');
    err.textContent=(d.from&&d.to&&!d.ok)?'Дата выезда должна быть позже даты заезда.':'';
    $('f-price-val').textContent=+$('f-price').value>=10000?'любая':S.money($('f-price').value);
    var list=sorted(filtered());
    $('res-count').textContent=list.length?('Найдено: '+S.count(list.length,['вариант','варианта','вариантов'])):'Ничего не найдено';
    var box=$('res-list');
    if(!list.length){
      box.innerHTML='<div class="card empty" style="grid-column:1/-1"><div class="ico">🔍</div><h3>Ничего не нашлось</h3><p>Попробуйте убрать часть фильтров или выбрать другой город. Мы работаем по всей России, но в демо есть только шесть городов.</p><button class="btn" type="button" id="empty-reset">Сбросить фильтры</button></div>';
    } else box.innerHTML=list.map(function(l){return card(l,d);}).join('');
    renderMap(list);
    $('results').dataset.view=state.view;
    document.querySelectorAll('#view-tabs .tab').forEach(function(b){ var on=b.dataset.view===state.view; b.classList.toggle('is-active',on); b.setAttribute('aria-pressed',on); });
    document.querySelectorAll('#type-tabs .tab').forEach(function(b){ var on=b.dataset.type===state.type; b.classList.toggle('is-active',on); b.setAttribute('aria-pressed',on); });
    sync();
  }
  function resetFilters(){ state.type='all'; $('f-instant').checked=false; $('f-price').value=10000; $('f-rating').value=0; document.querySelectorAll('#f-amen input').forEach(function(i){i.checked=false;}); $('sort').value='rank'; render(); }
  $('search-form').addEventListener('submit',function(e){ e.preventDefault(); render(); });
  ['s-city','s-from','s-to','s-guests','f-instant','f-price','f-rating','sort'].forEach(function(id){ $(id).addEventListener(id==='s-city'||id==='f-price'?'input':'change',render); });
  document.getElementById('f-amen').addEventListener('change',render);
  $('f-reset').addEventListener('click',resetFilters);
  $('type-tabs').addEventListener('click',function(e){ var b=e.target.closest('.tab'); if(b){ state.type=b.dataset.type; render(); } });
  $('view-tabs').addEventListener('click',function(e){ var b=e.target.closest('.tab'); if(b){ state.view=b.dataset.view; render(); } });
  document.addEventListener('click',function(e){
    var h=e.target.closest('[data-fav]'); if(h){ e.preventDefault(); var on=D.favs.toggle(h.dataset.fav); h.classList.toggle('on',on); h.setAttribute('aria-pressed',on); return; }
    if(e.target.id==='empty-reset'){ $('s-city').value=''; resetFilters(); return; }
    var p=e.target.closest('[data-pin]'); if(p){
      document.querySelectorAll('.pin').forEach(function(x){x.classList.toggle('on',x===p);});
      document.querySelectorAll('.lcard').forEach(function(c){ c.classList.toggle('is-hot',c.dataset.id===p.dataset.pin); });
      var c=document.querySelector('.lcard[data-id="'+p.dataset.pin+'"]'); if(c&&c.scrollIntoView) c.scrollIntoView({block:'center',behavior:'smooth'});
    }
  });
  render();
})();
