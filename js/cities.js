(function(){
  var S=Stayra, esc=S.esc;
  var CITIES=[
    {id:'moscow',name:'Москва',img:'img/moscow.jpg',n:1240,from:2800,line:'Квартиры и апартаменты рядом с метро, парками и главными улицами. Выбирайте район под поездку.',alt:'Собор Василия Блаженного в Москве'},
    {id:'spb',name:'Санкт-Петербург',img:'img/spb.jpg',n:980,from:2600,line:'От доходных домов у Невского до тихих улиц Петроградки. Остановитесь там, где хочется гулять.',alt:'Дворцовая площадь в Санкт-Петербурге'},
    {id:'sochi',name:'Сочи',img:'img/sochi.jpg',n:1530,from:3200,line:'Квартиры у набережной, апартаменты в Адлере и дома в Красной Поляне. На сезон и на пару дней.',alt:'Олимпийский парк и море в Сочи'},
    {id:'kazan',name:'Казань',img:'img/kazan.jpg',n:420,from:2100,line:'Квартиры у улицы Баумана, набережной Казанки и в новых кварталах. Лёгкий город для выходных.',alt:'Мечеть Кул-Шариф в Казанском кремле'},
    {id:'kaliningrad',name:'Калининград',img:'img/kaliningrad.jpg',n:265,from:2400,line:'Квартиры в городе, апартаменты у воды и дома на побережье. Для спокойной поездки в любое время года.',alt:'Кафедральный собор на острове Канта в Калининграде'},
    {id:'nn',name:'Нижний Новгород',img:'img/nn.jpg',n:310,from:1900,line:'Квартиры в центре, рядом с кремлём и Большой Покровской. Город, в котором приятно ходить пешком.',alt:'Стрелка и церковь Строгановых в Нижнем Новгороде'}
  ];
  var grid=document.getElementById('city-grid'), q=document.getElementById('city-q'), cnt=document.getElementById('city-count'), em=document.getElementById('city-empty');
  function norm(s){ return s.toLowerCase().replace(/ё/g,'е'); }
  function render(){
    var v=norm(q.value.trim());
    var list=CITIES.filter(function(c){ return !v||norm(c.name).indexOf(v)!==-1; });
    grid.innerHTML=list.map(function(c){
      return '<a class="card city" href="search.html?city='+encodeURIComponent(c.name)+'" data-city="'+c.id+'">'+
        '<div class="photo"><img src="'+c.img+'" alt="'+esc(c.alt)+'" onerror="this.remove()"><span class="badge">'+S.count(c.n,['объект','объекта','объектов'])+'</span></div>'+
        '<div class="info"><h2>'+esc(c.name)+'</h2><p class="line">'+esc(c.line)+'</p>'+
        '<div class="row"><span class="from">от <b>'+S.money(c.from)+'</b> за ночь</span><span class="go" aria-hidden="true">→</span></div></div></a>';
    }).join('');
    cnt.textContent=v?'Найдено: '+list.length:S.count(CITIES.length,['город','города','городов']);
    if(!list.length){ em.hidden=false; em.innerHTML='<div class="card empty"><div class="ico">🔍</div><h3>Такого города пока нет</h3><p>Проверьте написание. Мы запускаем новые города, и скоро их станет больше.</p><button class="btn" type="button" id="city-reset">Показать все города</button></div>'; document.getElementById('city-reset').onclick=function(){ q.value=''; render(); q.focus(); }; }
    else { em.hidden=true; em.innerHTML=''; }
  }
  q.addEventListener('input',render); render();
})();
