(()=>{
 const cities={'Москва':[524901,'moscow'],'Санкт-Петербург':[498817,'saint-petersburg'],'Казань':[551487,'kazan'],'Сочи':[491422,'sochi'],'Калининград':[554234,'kaliningrad'],'Нижний Новгород':[520555,'nizhny-novgorod']};
 // Public landmarks for fictional listings, never a private address.
 const nearby=[
 null,[55.7691,37.5959],[55.7608,37.5813],[55.915,36.86],[55.8211,37.6415],[55.7723,37.6788],
 [59.9562,30.3187],[59.9313,30.3546],[59.934,30.3061],[59.9443,30.3592],[59.9395,30.3287],
 [43.423,39.923],[43.676,40.205],[43.407,39.955],[43.578,39.719],[43.585,39.723],
 [55.795,49.106],[55.787,49.123],[55.801,49.115],[55.82,49.135],
 [54.707,20.511],[54.96,20.475],[54.716,20.532],[56.323,44.002],[56.327,44.012]
 ];
 const events=[
 {city:'Казань',start:'2027-05-01',end:'2027-05-03',name:'Казанский марафон',dates:'1–3 мая 2027',source:'https://kazan.run/'}
 ];
 const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+Stayra.esc(url)+'">'+title+' ↗</a>';
 window.areaGuide=(l,root)=>{
  const attrs=cities[l.city],point=l.publicStreetPoint||nearby[Number(l.id.slice(1))];
  if(!attrs||!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||Math.abs(point[0])>90||Math.abs(point[1])>180)return ()=>{};
  const [lat,lon]=point,xy=lon+','+lat;
  const query=new URLSearchParams({ll:xy,z:'16',pt:xy+',pm2rdm'});
  const pano=new URLSearchParams({ll:xy,z:'17','panorama[point]':xy});
  const weather='https://www.yr.no/en/content/2-'+attrs[0]+'/meteogram.svg';
  const map='https://yandex.ru/maps/?';
  root.innerHTML=`<h2>Расположение</h2><div class="area-guide">
   <strong>${Stayra.esc(l.city)} · ${Stayra.esc(l.area.split(' · ')[0])}</strong>
   <p>${l.publicStreetPoint?'Публичная точка улицы. Панорама показывает ближайшее место съёмки.':'Демо-объект. Показываем ориентир в районе, точного адреса нет.'}</p>
   <div class="area-actions"><button type="button" data-layer="map">Карта</button><button type="button" data-layer="pano">Панорама района</button><button type="button" data-layer="weather">Погода</button></div>
   <div class="area-view" hidden></div>
   <div class="area-links">${link(map+query,'Яндекс Карты')}${link('https://2gis.ru/geo/'+xy,'2ГИС')}${link('https://yandex.ru/pogoda/ru/'+attrs[1],'Яндекс Погода')}</div>
   <small>При открытии виджета браузер подключится к Яндекс Картам или Yr.</small>
   <div class="area-event"></div><div class="area-stock" role="status"></div>
  </div>`;
  const view=root.querySelector('.area-view'),buttons=root.querySelectorAll('[data-layer]');
  for(const btn of buttons){
   btn.setAttribute('aria-pressed','false');
   btn.onclick=()=>{
    const active=btn.getAttribute('aria-pressed')==='true';
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(!active&&b===btn)));
    view.replaceChildren();view.hidden=active;if(active)return;
    const mode=btn.dataset.layer;
    if(mode==='weather'){
     view.innerHTML='<p>Ближайшие три дня · '+link(weather,'Прогноз Yr / MET Norway и NRK')+'</p>';
     const img=new Image();img.referrerPolicy='no-referrer';img.alt='Прогноз погоды в городе '+l.city;
     img.onerror=()=>img.replaceWith('График недоступен. Откройте Яндекс Погоду.');img.src=weather;const rail=document.createElement('div');rail.className='weather-scroll';rail.tabIndex=0;rail.setAttribute('aria-label','Прокрутите график погоды');rail.append(img);view.append(rail);return
    }
    const params=mode==='map'?query:pano;
    const frame=document.createElement('iframe');frame.title=btn.textContent;frame.allowFullscreen=true;frame.referrerPolicy='no-referrer';
    frame.src='https://yandex.ru/map-widget/v1/?'+params;view.append(frame);
    const hint=document.createElement('p');hint.innerHTML=(mode==='pano'?'Если для точки нет съёмки, выберите соседнюю улицу. ':'')+link(map+params,'Открыть в Яндексе');view.append(hint)
   }
  }
  let previous='',controller;
  return ({from,to})=>{
   const key=from+'|'+to;if(previous===key)return;previous=key;controller?.abort();
   const event=root.querySelector('.area-event'),stock=root.querySelector('.area-stock');
   event.replaceChildren();stock.replaceChildren();
   if(!from||!to||from>=to)return;
   for(const item of events.filter(v=>v.city===l.city&&from<=v.end&&to>v.start)){
    event.innerHTML='<strong>'+item.dates+' · '+link(item.source,item.name)+'</strong><p>В поездку попадают дни мероприятия. Проверьте доступность жилья заранее.</p>'
   }
   if(location.protocol==='file:'||!navigator.onLine||from<Stayra.TODAY)return;
   controller=new AbortController();
   fetch('https://api.stayra.ru/',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'demand',city:l.city,start:from,finish:to})})
    .then(r=>r.ok?r.json():null).then(data=>{
     if(key!==previous||!data)return;
     const n=Number(data.total),free=Number(data.available);
     if(!Number.isSafeInteger(n)||!Number.isSafeInteger(free)||n<20||free<0||free>n||free/n>.2)return;
     stock.textContent='Мало свободных вариантов на эти даты. В «Простории» доступно '+free+' из '+n+' объектов города ('+(100*free/n).toLocaleString('ru',{maximumFractionDigits:1})+'%). Без учёта числа гостей.'
    }).catch(()=>{})
  }
 }
})();
