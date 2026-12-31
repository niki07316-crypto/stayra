(function(){
  const header=document.getElementById('site-nav');
  const current=header.dataset.screen;
  const pages=[
    ['index','house','Главная'],['search','map','Поиск и карта'],
    ['cities','compass','Города'],['trips','luggage','Мои поездки'],
    current==='cabinet'?['cabinet','layout-dashboard','Демо-кабинет']:['account','user','Профиль']
  ];
  const active=({listing:'search',booking:'search','booking-status':'trips'})[current]||current;
  const link=([key,icon,title],small=false)=>`<a href="${key}.html" ${active===key?'aria-current="page"':''}><i data-lucide="${icon}"></i>${small?({search:'Поиск',trips:'Поездки',cabinet:'Кабинет'})[key]||title:title}</a>`;
  header.innerHTML=`<div class="nav-inner">
    <a class="brand-home" href="index.html" aria-label="Простория — на главную"><svg aria-hidden="true" class="prostoria-mark" width="46" height="30" style="width:1.75em;height:1.1em;flex:none;margin-right:3px" viewBox="0 0 72 44"><path fill="#fff" d="M43 23V10l10-10 10 10v13Z"/><g fill="none" stroke="#ff345b" stroke-width="7"><path stroke-linecap="round" d="M29 26H67"/><circle cx="17" cy="26" r="13"/></g><circle cx="17" cy="26" r="3.5" fill="#fff"/></svg>Простория</a>
    <nav aria-label="Основная навигация">${pages.slice(1).map(p=>link(p)).join('')}</nav>
    <a class="fav-link" href="/search?favs=1&amp;people=1" aria-label="Избранное"><i data-lucide="heart"></i><span id="global-fav-badge" class="hidden"></span></a>
    <a class="let-link" href="hub.html#manage"><i data-lucide="plus"></i>Сдать жильё</a>
    <button id="user-menu-btn" aria-expanded="false" aria-controls="user-menu-dropdown" aria-label="Меню профиля"><i data-lucide="menu"></i><i data-lucide="user"></i></button>
    <div id="user-menu-dropdown" class="hidden">${pages.slice(0,4).map(p=>link(p)).join('')}${link(['account','user','Мой профиль'])}<a href="hub.html"><i data-lucide="house"></i>Жильё хозяев</a><a href="hub.html#messages"><i data-lucide="mail"></i>Сообщения</a><a href="hub.html#notices"><i data-lucide="bell"></i>Уведомления <span data-unread></span></a><a href="cabinet.html"><i data-lucide="layout-dashboard"></i>Демо-кабинет хозяина</a><a href="index.html#host-calc"><i data-lucide="calculator"></i>Доход от аренды</a></div>
  </div>`;
  header.insertAdjacentHTML('afterend','<nav id="mobile-nav" aria-label="Разделы">'+pages.map(p=>link(p,true)).join('')+'</nav>');
})();

(function(){
  function refreshIcons(){ if(window.lucide) window.lucide.createIcons(); }
  function getFavs(){
    if(window.Saved)return Saved.favorites();
    try { var list=JSON.parse(localStorage.getItem('stayra_favs') || '[]'); return Array.isArray(list)?list:[]; } catch(e){ return []; }
  }
  function updateGlobalFavBadge(){
    var b = document.getElementById('global-fav-badge');
    if(!b) return;
    var list = getFavs();
    b.textContent = list.length;
    if(list.length > 0){ b.classList.remove('hidden'); b.classList.add('flex'); }
    else { b.classList.add('hidden'); b.classList.remove('flex'); }
  }
  window.StayraUI = {
    getFavs: getFavs,
    isFav: function(id){ return getFavs().indexOf(String(id)) !== -1; },
    toggleFav: function(id){
      id = String(id);
      var list = getFavs();
      var idx = list.indexOf(id);
      var added = false;
      if(idx === -1){ list.push(id); added = true; }
      else { list.splice(idx, 1); }
      try { localStorage.setItem('stayra_favs', JSON.stringify(list)); } catch(e){}
      updateGlobalFavBadge();
      window.StayraUI.toast(added ? 'Сохранено в избранное ❤️' : 'Удалено из избранного');
      return added;
    },
    updateFavBadge: updateGlobalFavBadge,
    toast: function(msg){
      var wrap = document.getElementById('stayra-toasts');
      if(!wrap) return;
      var el = document.createElement('div');
      el.className = 'pointer-events-auto bg-slate-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-2xl shadow-xl border border-slate-700/80 flex items-center gap-2.5 animate-fade-up';
      el.textContent = msg;
      wrap.appendChild(el);
      setTimeout(function(){
        el.style.opacity = '0';
        el.style.transition = 'opacity .25s ease';
        setTimeout(function(){ el.remove(); }, 260);
      }, 3000);
    },
    refreshIcons: refreshIcons
  };

  var btn = document.getElementById('user-menu-btn');
  var dd = document.getElementById('user-menu-dropdown');
  if(btn && dd){
    btn.addEventListener('click', function(e){
      e.stopPropagation();
      var open = dd.classList.toggle('hidden');
      btn.setAttribute('aria-expanded', String(!open));
    });
    document.addEventListener('click', function(e){
      if(!e.target.closest('#user-menu-dropdown') && !e.target.closest('#user-menu-btn')){
        dd.classList.add('hidden');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }
  updateGlobalFavBadge();
  document.addEventListener('DOMContentLoaded', function(){
    updateGlobalFavBadge();
    refreshIcons();
  });
  refreshIcons();
})();
document.addEventListener('keydown',function(event){
  const button=document.getElementById('user-menu-btn');
  if(event.key==='Escape' && button.getAttribute('aria-expanded')==='true'){
    button.click();
    button.focus();
  }
});
window.addEventListener('pageshow',StayraUI.updateFavBadge);
window.addEventListener('storage',StayraUI.updateFavBadge);
