(()=>{
 const $=id=>document.getElementById(id),form=$('search-form'),geo=$('geo'),status=$('map-status');
 const small=matchMedia('(max-width:950px)');
 $('destination').textContent=form.elements.city.value.trim().replace(/\s+/gu,' ')||'Жильё по всей России';
 const collection={favs:'Избранное',recent:'Недавно просмотренные'}[Saved.mode];
 if(collection)$('destination').textContent=collection;
 document.title=(collection||'Поиск жилья')+' — Простория';
 $('reset').onclick=()=>{form.elements.kids?.remove();form.elements.district?.remove();form.elements.region?.remove();for(const k of ['low','high','kind','rooms','beds','bedCount'])form.elements[k].value='';for(const el of $('filters').querySelectorAll('[type=checkbox]'))el.checked=false;form.dispatchEvent(new Event('input'));form.requestSubmit()};
 const order=$('order'),list=$('cards');
 function counter(){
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
 order.onchange=()=>{sortCards();document.dispatchEvent(new Event('sort-all'))};
 let map,layer,failed=false,summary='';
 let area=null;
 function searchArea(bounds){
  area=bounds;$('clear-area').hidden=!area;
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
 let point=null,pin=null;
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
   line.title='До приблизительной точки на карте';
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
  selecting(false);info.hidden=$('forget-point').hidden=!point;
  if(point){
   point.label=$('point-type').value;
   pin=L.circleMarker(point,{radius:10,color:'#fff',weight:3,fillColor:'#cd124a',fillOpacity:1,interactive:false,pane:'markerPane'}).addTo(map);
   pin.bindTooltip(point.label,{permanent:true,direction:'top',offset:[0,-10]});
   info.textContent='Вы выбрали «'+point.label+'». По прямой до приблизительной точки на карте. Карта OpenStreetMap. Время в пути не рассчитывается.';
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
  if(geo.hidden)return;
  if(!window.L){
   if(loadingMap||!document.querySelector('#cards article,#samples article'))return;
   loadingMap=true;
   status.textContent='Загружаем карту…';
   const lib=document.createElement('script');
   lib.src='/vendor/leaflet.js';
   lib.onload=()=>{if(window.L)draw();else lib.onerror()};
   lib.onerror=()=>{status.textContent='Карта недоступна. Выберите жильё в списке.'};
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
   tiles.on('tileerror',()=>{failed=true;status.textContent='Часть карты недоступна. Список жилья работает.'});
   tiles.addTo(map);layer=L.layerGroup().addTo(map);
  }
  map.invalidateSize();layer.clearLayers();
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
   const price=items[0].querySelector('strong').textContent;button.textContent=price.includes(' ₽')?price.split(' ₽')[0]+' ₽'+(items.length>1?' · '+items.length:''):'По запросу';
   const marker=L.marker(xy,{autoPanOnFocus:false,title:items.map(x=>x.querySelector('h3').textContent).join(', '),icon:L.divIcon({className:'price-pin',html:button,iconSize:[100,34],iconAnchor:[50,17]})}).addTo(layer);
   let i=0;
   const activate=()=>{const card=items[i++%items.length];select(card,marker);
    if(items.length>1)status.textContent='В этой точке '+((i-1)%items.length+1)+' из '+items.length+'. Нажмите ещё раз для следующего варианта.';card.scrollIntoView({block:'center'});card.querySelector('button,a')?.focus({preventScroll:true})};
   const icon=marker.getElement();
   icon.addEventListener('mousedown',ev=>{ev.preventDefault();ev.stopPropagation()});
   icon.addEventListener('click',ev=>{ev.stopPropagation();activate()});
   icon.addEventListener('keydown',ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();ev.stopPropagation();activate()}});
   for(const card of items){card.querySelector('button,a').onfocus=()=>select(card,marker);card.onpointermove=event=>{if(event.pointerType!=="mouse")return;select(card,marker);if(!map.getBounds().contains(xy))map.panTo(xy)};}
  }
  if(bounds.length&&!area&&!point&&!map.userZoom)map.fitBounds(bounds,{padding:[58,32],maxZoom:14,animate:false});
  summary=bounds.length?'На карте '+bounds.length+' из '+cards.length+' · Район указан приблизительно':'Для этих вариантов нет координат';
  if(!failed)status.textContent=summary;
 }
 function toggle(id,control,show){
  $(id).hidden=!show;$(control).setAttribute('aria-expanded',String(show));
  if(id==='geo'){$('map-toggle').textContent=show?'Скрыть карту':'Показать карту';if(show)draw()}
 }
 $('map-toggle').onclick=()=>toggle('geo','map-toggle',geo.hidden);
 $('filter-toggle').onclick=()=>toggle('filters','filter-toggle',$('filters').hidden);
 function layout(){toggle('filters','filter-toggle',!small.matches);toggle('geo','map-toggle',!small.matches||location.hash==='#geo')}
 small.onchange=layout;layout();
 const watcher=new MutationObserver(draw);
 for(const id of ['cards','samples','examples'])watcher.observe($(id),{childList:true,attributes:true,attributeFilter:['hidden']});
})();
