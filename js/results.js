(()=>{
 const $=id=>document.getElementById(id),form=$('search-form'),geo=$('geo'),status=$('map-status');
 const points={l1:[55.77,37.596],l2:[55.763,37.592],l3:[55.91,36.86],l6:[59.965,30.31],l7:[59.933,30.35],l11:[43.43,39.92],l12:[43.68,40.2],l14:[43.58,39.72],l16:[55.79,49.116],l19:[55.77,49.13],l20:[54.706,20.512],l21:[54.73,20.49],l23:[56.32,44]};
 const small=matchMedia('(max-width:950px)');
 $('destination').textContent=form.elements.city.value||'Жильё по всей России';
 $('reset').onclick=()=>{for(const k of ['low','high','kind','rooms'])form.elements[k].value='';for(const el of $('filters').querySelectorAll('[type=checkbox]'))el.checked=false;form.dispatchEvent(new Event('input'));form.requestSubmit()};
 let map,layer,failed=false,summary='';
 function select(card,marker){
  document.querySelectorAll('.chosen').forEach(x=>x.classList.remove('chosen'));
  card.classList.add('chosen');marker.getElement()?.classList.add('chosen');marker.setZIndexOffset(1000);
 }
 function draw(){
  if(geo.hidden)return;
  if(!window.L){status.textContent='Карта недоступна. Выберите жильё в списке.';return}
  if(!map){
   map=L.map('map',{scrollWheelZoom:false,attributionControl:false}).setView([56,47],4);
   L.control.attribution({prefix:false}).addTo(map);
   const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
   tiles.on('tileerror',()=>{failed=true;status.textContent='Часть карты недоступна. Список жилья работает.'});
   tiles.addTo(map);layer=L.layerGroup().addTo(map);
  }
  map.invalidateSize();layer.clearLayers();
  const bounds=[],groups=new Map(),cards=document.querySelectorAll('#cards article,#examples:not([hidden]) article');
  for(const card of cards){
   card.onpointermove=null;card.classList.remove('chosen');
   const xy=points[card.dataset.sample]||card.dataset.point?.split(',').map(Number);
   if(!xy||xy.length!==2||!xy.every(Number.isFinite))continue;
   const key=xy.join(',');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(card);bounds.push(xy);
  }
  for(const [key,items] of groups){
   const xy=key.split(',').map(Number),button=document.createElement('span');
   button.textContent=(items.length>1?'от ':'')+items[0].querySelector('strong').textContent.split(' ₽')[0]+' ₽'+(items.length>1?' · '+items.length:'');
   const marker=L.marker(xy,{title:items.map(x=>x.querySelector('h3').textContent).join(', '),icon:L.divIcon({className:'price-pin',html:button,iconSize:[100,34],iconAnchor:[50,17]})}).addTo(layer);
   let i=0;
   marker.on('click',()=>{const card=items[i++%items.length];select(card,marker);card.scrollIntoView({block:'center'});card.querySelector('button,a')?.focus({preventScroll:true})});
   for(const card of items){card.querySelector('button,a').onfocus=()=>select(card,marker);card.onpointermove=event=>{if(event.pointerType!=="mouse")return;select(card,marker);if(!map.getBounds().contains(xy))map.panTo(xy)};}
  }
  if(bounds.length)map.fitBounds(bounds,{padding:[58,32],maxZoom:14,animate:false});
  summary=bounds.length?'На карте '+bounds.length+' из '+cards.length+' · Район указан приблизительно'+(cards[0]?.dataset.sample?' · Демо':''):'Для этих вариантов нет координат';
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
