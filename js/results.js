(()=>{
 const $=id=>document.getElementById(id),form=$('search-form'),geo=$('geo'),status=$('map-status');
 const small=matchMedia('(max-width:950px)');
 $('destination').textContent=form.elements.city.value.trim().replace(/\s+/gu,' ')||'Жильё по всей России';
 const collection={favs:'Избранное',recent:'Недавно просмотренные'}[Saved.mode];
 if(collection)$('destination').textContent=collection;
 document.title=(collection||'Поиск жилья')+' — Простория';
 $('reset').onclick=()=>{form.elements.kids?.remove();form.elements.district?.remove();form.elements.region?.remove();for(const k of ['low','high','kind','rooms','beds','bedCount'])form.elements[k].value='';for(const el of $('filters').querySelectorAll('[type=checkbox]'))el.checked=false;form.dispatchEvent(new Event('input'));form.requestSubmit()};
 const order=$('order'),list=$('cards');
 const pending=document.createElement('div');pending.className='filter-preview';
 $('filters').querySelector('h2').after(pending);
 function counter(){
  pending.replaceChildren();
  const labels={kind:'Тип',low:'От',high:'До',rooms:'Комнат',beds:'Мест',bedCount:'Кроватей'};
  for(const field of $('filters').querySelectorAll('input,select')){
   const check=field.type==='checkbox';
   if(check?!field.checked:!field.value)continue;
   const chip=document.createElement('button');chip.type='button';
   chip.textContent=(check?field.labels[0].textContent.trim():(labels[field.name]||'')+' '+(field.selectedOptions?.[0]?.text||field.value)+(['low','high'].includes(field.name)?' ₽':''))+' ×';
   chip.onclick=()=>{
    if(check)field.checked=false;else field.value='';
    for(const name of ['input','change'])field.dispatchEvent(new Event(name,{bubbles:true}));
    field.focus()
   };
   pending.append(chip)
  }

  const n=[...$('filters').querySelectorAll('input,select')].filter(e=>e.type==='checkbox'?e.checked:e.value!=='').length;
  $('filters').querySelector('h2').textContent=$('filter-toggle').textContent='Фильтры'+(n?' · '+n:'')
 }
 document.addEventListener('input',counter);counter();
 function sortCards(){
  const key=order.value,rows=[...list.children],before=rows.slice();
  function value(c){return key==='rating'?(-Number(c.dataset.stars)||Infinity):Number(c.dataset[key]??Infinity)}
  rows.sort((a,b)=>value(a)-value(b)||a.dataset.price-b.dataset.price||a.dataset.home-b.dataset.home);
  if(rows.some((c,i)=>c!==before[i]))list.replaceChildren(...rows)
 }
 if(history.state?.ordering==='rating')order.value='rating';
 order.onchange=()=>{history.replaceState({...history.state,ordering:order.value},'');sortCards();document.dispatchEvent(new Event('sort-all'))};
 let map,layer,failed=false,summary='';
 let area=history.state?.bounds||null;
 $('clear-area').hidden=!area;
 const panel=document.createElement('div');panel.className='map-pick';panel.hidden=true;
 $('map').after(panel);
 const retry=document.createElement('button');retry.type='button';retry.hidden=true;retry.className='tile-retry';retry.textContent='Загрузить карту ещё раз';status.after(retry);
 function unavailable(){
  failed=true;retry.hidden=false;status.textContent='Карта загружена не полностью. Цены доступны в списке.'
 }
 function showPoint(items,marker,selected){
  panel.hidden=false;panel.replaceChildren();
  const head=document.createElement('strong');head.textContent=items.length>1?'В этом районе · '+items.length:'Выбранное жильё';panel.append(head);
  const close=document.createElement('button');close.type='button';close.textContent='Закрыть';close.onclick=()=>{panel.hidden=true;marker.getElement()?.focus({preventScroll:true})};panel.append(close);
  for(const card of items){
   const b=document.createElement('button');b.type='button';b.className='pick-item';
   b.textContent=card.querySelector('h3').textContent+' · '+card.querySelector('strong').textContent;
   b.setAttribute('aria-pressed',String(card===selected));
   b.onclick=()=>{
    select(card,marker);
    panel.querySelectorAll('.pick-item').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    history.replaceState({...history.state,listing:card.dataset.home},'');
    card.scrollIntoView({block:'center'});card.querySelector('a[data-listing-link]')?.focus({preventScroll:true})
   };panel.append(b)
  }
  if(small.matches)panel.scrollIntoView({block:'nearest'});
  panel.onkeydown=e=>{if(e.key==='Escape')close.click()};
  panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }

 function searchArea(bounds){
  area=bounds;history.replaceState({...history.state,bounds,listing:null},'');$('clear-area').hidden=!area;
  document.dispatchEvent(new CustomEvent('map-search',{detail:area}));
 }
 $('clear-area').onclick=()=>searchArea(null);
 $('find-area').onclick=()=>{
  const b=map.getBounds(),wrap=x=>((x+180)%360+360)%360-180;
  const wide=b.getEast()-b.getWest()>=360;
  searchArea([b.getSouth(),wide?-180:wrap(b.getWest()),b.getNorth(),wide?180:wrap(b.getEast())].map(x=>x.toFixed(7)).join(','));
 };
 function select(card,marker){
  document.querySelectorAll('.chosen').forEach(x=>x.classList.remove('chosen'));
  card.classList.add('chosen');marker.getElement()?.classList.add('chosen');marker.setZIndexOffset(1000);
 }
 let point=null,pin=null,ring=null;
 const radius=document.createElement('label');
 radius.hidden=true;radius.className='map-radius';
 radius.innerHTML='Радиус на карте <select><option value="500">500 м</option><option value="1000" selected>1 км</option><option value="3000">3 км</option><option value="5000">5 км</option></select>';
 $('point-info').after(radius);
 function drawRadius(){
  ring?.remove();ring=null;radius.hidden=!point;
  if(point)ring=L.circle(point,{radius:Number(radius.querySelector('select').value),interactive:false,color:'#963313',weight:2,fillOpacity:.08}).addTo(map);
 }
 radius.onchange=()=>{drawRadius();distances()};

 const tools=$('point-tools'),info=$('point-info'),choose=$('landmark');
 function selecting(on){
  tools.hidden=!on;choose.setAttribute('aria-pressed',String(on));
  $('map').classList.toggle('picking',on);
 }
 function distances(){
  for(const card of document.querySelectorAll('#cards article,#samples article')){
   card.querySelector('.straight-line')?.remove();
   delete card.dataset.distance;if(!point)continue;
   const xy=window.samplePoints?.[card.dataset.sample]||card.dataset.point?.split(',').map(Number);
   if(xy?.length!==2||!xy.every(Number.isFinite))continue;
   const metres=point.distanceTo(xy);card.dataset.distance=metres;
   const length=metres<1000?'менее 1 км':'около '+Math.round(metres).toLocaleString('ru')+' км';
   const line=document.createElement('small');line.className='straight-line';
   line.textContent=point.label+' · '+length+' по прямой';
   line.textContent+=' · до района, по карте OpenStreetMap'+(ring&&metres<=ring.getRadius()?' · в радиусе':' · за радиусом');
   card.querySelector('p')?.append(line)
  }
 }
 let geoRequest=0;
 $('near').onclick=()=>{
  if(!window.L){status.textContent='Дождитесь загрузки карты';return}
  const id=++geoRequest;
  info.hidden=false;info.textContent='Определяем местоположение…';
  const fallback=()=>{if(id===geoRequest)info.textContent='Местоположение недоступно. Выберите точку на карте или введите город вручную.'};
  if(!navigator.geolocation)return fallback();
  navigator.geolocation.getCurrentPosition(({coords})=>{
   if(id!==geoRequest)return;
   $('point-type').value='Моё место';
   place(L.latLng(coords.latitude,coords.longitude));
   order.value='distance';order.onchange()
  },fallback,{timeout:8000,maximumAge:60000})
 };
 function place(latlng){
  geoRequest++;
  order.querySelector('[value=distance]').disabled=!latlng;
  if(!latlng&&order.value==='distance')order.value='price';
  pin?.remove();pin=null;point=latlng?.wrap()||null;
  drawRadius();selecting(false);info.hidden=$('forget-point').hidden=!point;
  if(point){
   point.label=$('point-type').value;
   pin=L.circleMarker(point,{radius:10,color:'#fff',weight:3,fillColor:'#cd124a',fillOpacity:1,interactive:false,pane:'markerPane'}).addTo(map);
   pin.bindTooltip(point.label,{permanent:true,direction:'top',offset:[0,-10]});
   info.textContent='Вы выбрали «'+point.label+'». По прямой до приблизительной точки на карте. Круг служит ориентиром и не скрывает жильё. Карта OpenStreetMap. Время в пути не рассчитывается.';
  }
  distances();sortCards()
 }
 choose.onclick=()=>selecting(tools.hidden);
 $('point-center').onclick=()=>{place(map.getCenter());choose.focus()};
 $('forget-point').onclick=()=>{place(null);choose.focus()};
 geo.addEventListener('keydown',e=>{if(e.key==='Escape'&&!tools.hidden){geoRequest++;selecting(false);choose.focus()}});
 let loadingMap=false;
 function draw(){
  distances();sortCards();
  if(geo.hidden){for(const c of list.children)c.classList.toggle('chosen',c.dataset.home===history.state?.listing);return}
  if(!window.L){
   if(loadingMap||!document.querySelector('#cards article,#samples article'))return;
   loadingMap=true;
   status.textContent='Загружаем карту…';
   const lib=document.createElement('script');
   lib.src='/vendor/leaflet.js';
   lib.onload=()=>{if(window.L)draw();else lib.onerror()};
   lib.onerror=()=>{loadingMap=false;unavailable();retry.onclick=()=>{retry.hidden=true;failed=false;draw()}};
   document.head.append(lib);return
  }
  if(!map){
   map=L.map('map',{scrollWheelZoom:false,attributionControl:false}).setView([56,47],4);
   const link=document.createElement('a');
   link.target='_blank';link.rel='noopener noreferrer';link.textContent='Открыть район в Яндекс Картах ↗';
   link.style.cssText='display:block;padding:0 12px 12px;font-weight:600;font-size:14px;text-decoration:underline';
   geo.append(link);
   function updateLink(){
    const c=map.getCenter().wrap();
    link.href='https://yandex.ru/maps/?ll='+c.lng.toFixed(4)+'%2C'+c.lat.toFixed(4)+'&z='+Math.min(18,map.getZoom());
   }
   const saved=history.state?.mapView;
   if(saved){map.setView(saved.center,saved.zoom,{animate:false});map.userZoom=true}
   map.on('zoomend dragend',()=>{
    map.userZoom=true;
    const c=map.getCenter();
    history.replaceState({...history.state,mapView:{center:[c.lat,c.lng],zoom:map.getZoom()}},'')
   });map.on('moveend',updateLink);updateLink();
   $('find-area').disabled=choose.disabled=false;
   map.on('click',ev=>{if(!tools.hidden)place(ev.latlng)});
   L.control.attribution({prefix:false}).addTo(map);
   const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
   tiles.on('tileerror',unavailable);
   retry.onclick=()=>{failed=false;retry.hidden=true;status.textContent=summary;tiles.redraw()};
   tiles.addTo(map);layer=L.layerGroup().addTo(map);
  }
  map.invalidateSize();layer.clearLayers();panel.hidden=true;panel.replaceChildren();
  const bounds=[],groups=new Map(),cards=document.querySelectorAll('#cards article,#examples:not([hidden]) article');
  for(const card of cards){
   card.onpointermove=null;card.classList.remove('chosen');
   const xy=window.samplePoints[card.dataset.sample]||card.dataset.point?.split(',').map(Number);
   if(!xy||xy.length!==2||!xy.every(Number.isFinite))continue;
   const key=xy.join(',');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(card);bounds.push(xy);
  }
  for(const [key,items] of groups){
   const xy=key.split(',').map(Number),button=document.createElement('span');
   const cost=Math.min(...items.map(c=>Number(c.dataset.price)));
   button.textContent=(items.length>1?'от ':'')+cost.toLocaleString('ru')+' ₽'+(items.length>1?' · '+items.length:'');
   const marker=L.marker(xy,{autoPanOnFocus:false,title:items.map(x=>x.querySelector('h3').textContent).join(', '),icon:L.divIcon({className:'price-pin',html:button,iconSize:[100,34],iconAnchor:[50,17]})}).addTo(layer);
   const icon=marker.getElement();
   icon.dataset.homes=items.map(c=>c.dataset.home).join(',');
   icon.setAttribute('aria-label',button.textContent+($('budget').textContent.includes('весь срок')?' за весь срок':' за ночь')+' · район приблизительный · '+items.map(c=>c.querySelector('h3').textContent).join(', '));
   const previous=items.find(c=>c.dataset.home===history.state?.listing);
   if(previous)select(previous,marker);
   const activate=()=>{
    const card=items.find(c=>c.classList.contains('chosen'))||items[0];
    select(card,marker);history.replaceState({...history.state,listing:card.dataset.home},'');
    if(items.length>1||small.matches)showPoint(items,marker,card);
    else{card.scrollIntoView({block:'center'});card.querySelector('a[data-listing-link]')?.focus({preventScroll:true})}
   };
   icon.addEventListener('mousedown',ev=>{ev.preventDefault();ev.stopPropagation()});
   icon.addEventListener('click',ev=>{ev.stopPropagation();activate()});
   icon.addEventListener('keydown',ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();ev.stopPropagation();activate()}});
   for(const card of items){card.querySelector('button,a').onfocus=()=>select(card,marker);card.onpointermove=event=>{if(event.pointerType!=="mouse")return;select(card,marker);if(!map.getBounds().contains(xy))map.panTo(xy)};}
  }
  if(bounds.length&&!area&&!point&&!map.userZoom)map.fitBounds(bounds,{padding:[58,32],maxZoom:14,animate:false});
  summary=bounds.length?($('budget').textContent.includes('весь срок')?'За весь срок':'За ночь')+' · На карте '+bounds.length+' из '+cards.length+' · Район указан приблизительно':'Для этих вариантов нет координат';
  if(!failed)status.textContent=summary;
 }
 function toggle(id,control,show){
  $(id).hidden=!show;$(control).setAttribute('aria-expanded',String(show));
  if(id==='geo'){$('map-toggle').textContent=show?'Скрыть карту':'Показать карту';history.replaceState({...history.state,mapOpen:show},'');if(show)draw()}
 }
 $('map-toggle').onclick=()=>toggle('geo','map-toggle',geo.hidden);
 $('filter-toggle').onclick=()=>toggle('filters','filter-toggle',$('filters').hidden);
 function layout(){toggle('filters','filter-toggle',!small.matches);toggle('geo','map-toggle',!small.matches||history.state?.mapOpen===true||location.hash==='#geo')}
 small.onchange=layout;layout();
 const watcher=new MutationObserver(draw);
 for(const id of ['cards','samples','examples'])watcher.observe($(id),{childList:true,attributes:true,attributeFilter:['hidden']});
})();
