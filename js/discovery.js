(() => {
  const S=Stayra, D=StayraData, A=StayraAvail;
  const key='prostoria.recent.v1';
  const recent=document.getElementById('recent-homes');
  const current=document.getElementById('similar-homes') ?
    D.byId(new URLSearchParams(location.search).get('id')) : null;
  function historyIds(){
    const ids=S.store.get(key,[]);
    if(!Array.isArray(ids))return [];
    return [...new Set(ids.filter(id=>typeof id==='string' && D.byId(id)))].slice(0,12);
  }
  function card(home,query,amount,caption){
    const params=new URLSearchParams({id:home.id,...query});
    return `<a class="home-preview" href="listing.html?${params}" data-home="${home.id}">
      <img loading="lazy" src="${S.esc(home.img)}" alt="">
      <span class="preview-meta">${S.esc(home.city)} · ${D.TYPES[home.type]} <b>★ ${home.rating.toFixed(1)}</b></span>
      <strong>${S.esc(home.title)}</strong>
      <span class="preview-cost">${S.money(amount)} <small>${caption}</small></span></a>`;
  }
  function refreshHistory(){
    const homes=historyIds().filter(id=>id!==current?.id).map(D.byId);
    recent.hidden=!homes.length;
    recent.innerHTML=homes.length?`<div class="homes-heading"><h2>Недавно смотрели</h2>
      <button type="button" data-clear>Очистить историю</button></div>
      <p>Только в этом браузере · демо-цены за ночь для одного гостя</p>
      <div class="homes-row">${homes.map(h=>{
        const offer=D.offer(h,1);
        return offer?card(h,{guests:1,...(offer.room?{room:offer.room}:{})},offer.price,'за ночь'):'';
      }).join('')}</div>`:'';
  }
  if(current)S.store.set(key,[current.id,...historyIds().filter(id=>id!==current.id)].slice(0,12));
  recent.addEventListener('click',e=>{
    if(!e.target.closest('[data-clear]'))return;
    S.store.set(key,[]);
    refreshHistory();
  });
  window.addEventListener('pageshow',refreshHistory);
  window.addEventListener('storage',e=>{if(!e.key||e.key===key)refreshHistory();});
  refreshHistory();

  window.showSimilarHomes=({from,to,guests,room})=>{
    const section=document.getElementById('similar-homes');
    if(!section||!current)return;
    const nights=from && to && from>=S.TODAY && to>from ? S.nights(from,to) : 0;
    section.hidden=!(nights>0 && Number.isInteger(guests) && guests>0);
    if(section.hidden){section.replaceChildren();return;}
    const reference=D.stay(current,room,1,guests).total;
    const choices=[];
    for(const home of D.LISTINGS){
      if(home.id===current.id || home.city!==current.city || A.overlaps(home.id,from,to))continue;
      const offer=D.offer(home,guests);
      if(!offer)continue;
      const distance=Math.abs(offer.price-reference)/reference;
      const score=distance+(home.type===current.type?0:0.4);
      choices.push({home,offer,score});
    }
    choices.sort((a,b)=>a.score-b.score || b.home.rating-a.home.rating);
    const query={from,to,guests};
    const url=new URLSearchParams({city:current.city,...query});
    const rows=choices.slice(0,4).map(({home,offer})=>card(home,
      {...query,...(offer.room?{room:offer.room}:{})},offer.price*nights,
      'за '+S.count(nights,['ночь','ночи','ночей']))).join('');
    section.innerHTML=`<div class="homes-heading"><h2>Похожее жильё</h2>
      <a href="search.html?${url}">Все варианты в городе →</a></div>
      <p>${S.esc(current.city)} · ${S.range(from,to)} · ${S.count(guests,['гость','гостя','гостей'])} · демо</p>
      ${rows?'<div class="homes-row">'+rows+'</div>':'<p>В этом городе на выбранные даты нет других подходящих вариантов. Попробуйте изменить даты.</p>'}`;
  };
})();
