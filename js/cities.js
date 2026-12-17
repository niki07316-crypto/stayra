(function(){
  var S=Stayra, esc=S.esc;
  var CITIES=[
    {id:'moscow',name:'Москва',img:'img/moscow.jpg',line:'Квартиры и апартаменты рядом с метро, парками и главными улицами. Выбирайте район под поездку.',alt:'Собор Василия Блаженного в Москве'},
    {id:'spb',name:'Санкт-Петербург',img:'img/spb.jpg',line:'От доходных домов у Невского до тихих улиц Петроградки. Остановитесь там, где хочется гулять.',alt:'Дворцовая площадь в Санкт-Петербурге'},
    {id:'sochi',name:'Сочи',img:'img/sochi.jpg',line:'Квартиры у набережной, апартаменты в Адлере и дома в Красной Поляне. На сезон и на пару дней.',alt:'Олимпийский парк и море в Сочи'},
    {id:'kazan',name:'Казань',img:'img/kazan.jpg',line:'Квартиры у улицы Баумана, набережной Казанки и в новых кварталах. Лёгкий город для выходных.',alt:'Мечеть Кул-Шариф в Казанском кремле'},
    {id:'kaliningrad',name:'Калининград',img:'img/kaliningrad.jpg',line:'Квартиры в городе, апартаменты у воды и дома на побережье. Для спокойной поездки в любое время года.',alt:'Кафедральный собор на острове Канта в Калининграде'},
    {id:'nn',name:'Нижний Новгород',img:'img/nn.jpg',line:'Квартиры в центре, рядом с кремлём и Большой Покровской. Город, в котором приятно ходить пешком.',alt:'Стрелка и церковь Строгановых в Нижнем Новгороде'}
  ];
  var grid=document.getElementById('city-grid'), q=document.getElementById('city-q'), cnt=document.getElementById('city-count'), em=document.getElementById('city-empty');
  function norm(s){ return s.toLowerCase().replace(/ё/g,'е'); }
  var arrival=document.getElementById('city-in'), departure=document.getElementById('city-out');
  var query=new URLSearchParams(location.search);
  arrival.min=S.TODAY;
  arrival.value=query.get('from')||'2027-01-04';
  departure.value=query.get('to')||'2027-01-08';
  q.value=query.get('q')||'';
  function render(){
    if(!arrival.value || arrival.value<S.TODAY) arrival.value=S.TODAY;
    departure.min=new Date(Date.parse(arrival.value)+86400000).toISOString().slice(0,10);
    if(!departure.value || departure.value<departure.min) departure.value=departure.min;
    var dates=new URLSearchParams({from:arrival.value,to:departure.value,guests:2});
    document.querySelectorAll('[data-city-map]').forEach(function(a){
      a.href='search.html?'+dates+'&map=1';
    });
    var here=new URLSearchParams();
    if(q.value) here.set('q',q.value);
    if(arrival.value!=='2027-01-04'||departure.value!=='2027-01-08'){
      here.set('from',arrival.value);here.set('to',departure.value);
    }
    if(location.protocol!=='file:') history.replaceState(null,'',location.pathname+(here.size?'?'+here:''));
    CITIES.forEach(function(c){
      var prices=StayraData.LISTINGS.filter(function(l){
        return l.city===c.name&&!StayraAvail.overlaps(l.id,arrival.value,departure.value);
      }).map(function(l){return StayraData.offer(l,2);}).filter(Boolean).map(function(item){return item.price;});
      c.n=prices.length;
      c.from=Math.min.apply(null,prices);
    });
    var v=norm(q.value.trim());
    var list=CITIES.filter(function(c){ return !v||norm(c.name).indexOf(v)!==-1; });
    grid.innerHTML=list.map(function(c){
      return '<a class="card city" href="search.html?city='+encodeURIComponent(c.name)+'&'+dates+'" data-city="'+c.id+'">'+
        '<div class="photo"><img src="'+c.img+'" alt="'+esc(c.alt)+'" onerror="this.remove()"><span class="badge">'+S.count(c.n,['объект','объекта','объектов'])+'</span></div>'+
        '<div class="info"><h2>'+esc(c.name)+'</h2><p class="line">'+esc(c.line)+'</p>'+
        '<div class="row"><span class="from">'+(c.n?'от <b>'+S.money(c.from)+'</b> за ночь':'Нет мест на эти даты')+'</span><span class="go" aria-hidden="true">→</span></div></div></a>';
    }).join('');
    cnt.textContent=v?'Найдено: '+list.length:S.count(CITIES.length,['город','города','городов']);
    if(!list.length){ em.hidden=false; em.innerHTML='<div class="card empty"><div class="ico">🔍</div><h3>Такого города пока нет</h3><p>Проверьте написание. Мы запускаем новые города, и скоро их станет больше.</p><button class="btn" type="button" id="city-reset">Показать все города</button></div>'; document.getElementById('city-reset').onclick=function(){ q.value=''; render(); q.focus(); }; }
    else { em.hidden=true; em.innerHTML=''; }
  }
  arrival.addEventListener('change',render);
  departure.addEventListener('change',render);
  q.addEventListener('input',render);
  window.addEventListener('pageshow',render);
  window.addEventListener('storage',function(e){if(e.key==='stayra.bookings')render();});
  render();
})();
