const localDay = date => new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,10);
function nextDay(iso){
  const day = new Date(iso);
  day.setUTCDate(day.getUTCDate()+1);
  return day.toISOString().slice(0,10);
}

const cityOptions = Object.entries(StayraData.CITY_IMG).map(([name,img])=>{
  const offers = StayraData.LISTINGS.filter(l=>l.city===name);
  const price = Math.min(...offers.map(l=>StayraData.offer(l,2)).filter(Boolean).map(o=>o.price));
  return {name,img,price:Stayra.money(price)};
});
function setGuestsOpen(open){
  document.getElementById('guests-dropdown').classList.toggle('hidden',!open);
  document.getElementById('guests-trigger').setAttribute('aria-expanded',String(open));
  if(open) citySuggestions.classList.add('hidden');
}
function showCities(){
  setGuestsOpen(false);
  const matches = cityOptions.filter(c=>c.name.toLowerCase().includes(cityInput.value.trim().toLowerCase()));
  citySuggestions.replaceChildren();
  matches.forEach(({name,price})=>{
    const option=document.createElement('button');
    option.type='button';
    option.textContent=name;
    const hint=document.createElement('small');
    hint.textContent='от '+price;
    option.append(hint);
    option.onclick=()=>selectCity(name);
    citySuggestions.append(option);
  });
  citySuggestions.classList.toggle('hidden',!matches.length);
}
const historyKey='stayra.recentSearches';
function savedTrips(){
  const data=Stayra.store.get(historyKey,[]);
  return Array.isArray(data)?data.filter(t=>t && typeof t.city==='string' && /^\d{4}-\d{2}-\d{2}$/.test(t.from) && typeof t.to==='string' && t.from>=localDay(new Date()) && Stayra.nights(t.from,t.to)>0 && t.guests>=1 && t.guests<=12).slice(0,3):[];
}
function searchLink(query){
  return 'search.html?'+new URLSearchParams(query);
}
function handleSearch(event){
  event.preventDefault();
  const query={city:cityInput.value.trim(),from:document.getElementById('checkin-date').value,
    to:document.getElementById('checkout-date').value,guests:state.adults+state.children};
  if(document.getElementById('flats-only').checked)query.type='flat';
  if(document.getElementById('instant-only').checked)query.instant=1;
  if(document.getElementById('verified-only').checked)query.verified=1;
  if(document.getElementById('pets-guest-toggle').checked)query.pets=1;
  Stayra.store.set(historyKey,[query,...savedTrips().filter(t=>searchLink(t)!==searchLink(query))].slice(0,3));
  location.assign(searchLink(query));
}
function renderRecent(){
  const recent=document.getElementById('recent-searches'), items=savedTrips();
  recent.hidden=!items.length;
  recent.textContent='Недавние поиски';
  for(const entry of items){
    const button=document.createElement('button');
    button.textContent=(entry.city||'Россия')+' · '+Stayra.range(entry.from,entry.to)+' · '+Stayra.count(entry.guests,['гость','гостя','гостей']);
    button.onclick=()=>location.assign(searchLink(entry));
    recent.append(button);
  }
  const clear=document.createElement('button');
  clear.textContent='Очистить';
  clear.onclick=()=>{Stayra.store.set(historyKey,[]);renderRecent();};
  recent.append(clear);
}
window.addEventListener('pageshow',renderRecent);
document.addEventListener('DOMContentLoaded',()=>{
  const form=document.getElementById('search-form');
  const routes=document.getElementById('route-list');
  for(const {name,img,price} of cityOptions){
    const button=document.createElement('button');
    button.innerHTML='<img alt="" src="img/'+img+'.jpg"><span>'+name+'<small>от '+price+' за ночь</small></span>';
    button.onclick=()=>{selectCity(name);form.requestSubmit();};
    routes.append(button);
  }
  cityInput.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'&&!citySuggestions.classList.contains('hidden')){
      e.preventDefault();citySuggestions.firstElementChild?.focus();
    }
  });
  form.addEventListener('focusin',e=>{
    if(!e.target.closest('.place'))citySuggestions.classList.add('hidden');
    if(!e.target.closest('.party'))setGuestsOpen(false);
  });
  for(const label of document.querySelectorAll('.choices label')){
    label.querySelector('input').addEventListener('change',renderListings);
  }
});
