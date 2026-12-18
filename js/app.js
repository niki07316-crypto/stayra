/* Stayra — общие данные и помощники (без сборки, vanilla JS) */
(function(){
  // GitHub Pages обслуживает короткие пути. Файловые ссылки оставляем для локального запуска.
  if(location.hostname === 'stayra.ru'){
    function cleanPath(path){
      return path.replace(/^\/index\.html$/, '/')
        .replace(/^\/(search|cities|trips|account|hub|cabinet|booking|booking-status|listing)\.html$/, '/$1');
    }
    var path = cleanPath(location.pathname);
    if(path !== location.pathname){
      history.replaceState(history.state, '', path + location.search + location.hash);
    }
    function cleanLink(link){
      if(!link || link.origin !== location.origin) return;
      var next = cleanPath(link.pathname);
      if(next !== link.pathname) link.pathname = next;
    }
    document.addEventListener('DOMContentLoaded', function(){
      document.querySelectorAll('a[href]').forEach(cleanLink);
    });
    // Карточки поиска и брони могут появиться после загрузки страницы.
    document.addEventListener('pointerdown', function(e){ cleanLink(e.target.closest('a[href]')); }, true);
  }
  var TARIFFS = {
    start:{key:'start',name:'Старт',rate:0.10,pct:10,cond:'1 объект'},
    home:{key:'home',name:'Дом',rate:0.08,pct:8,cond:'от 3 объектов или статус «Проверено»'},
    network:{key:'network',name:'Сеть',rate:0.07,pct:7,cond:'от 10 объектов'}
  };
  /* Демо-хозяева. Число объектов и статус «Проверено» определяют тариф (правило из каркаса). Реальные данные придут из бэкенда. */
  var HOSTS = [
    {name:'Анна Соколова',objects:3,verified:false,phone:'+7 900 111-22-33'},
    {name:'Мария Орлова',objects:3,verified:false,phone:'+7 900 222-33-44'},
    {name:'Игорь Беляев',objects:1,verified:false,phone:'+7 900 333-44-55'},
    {name:'Денис Крылов',objects:2,verified:true,phone:'+7 900 444-55-66'},
    {name:'Ирина Лебедева',objects:10,verified:false,phone:'+7 900 555-66-77'}
  ];
  function tariffByCount(n,verified){ if(n>=10) return TARIFFS.network; if(n>=3||verified) return TARIFFS.home; return TARIFFS.start; }
  function findHost(name){
    var n=(name||'').trim().toLowerCase(); if(!n) return null;
    for(var i=0;i<HOSTS.length;i++){ if(HOSTS[i].name.toLowerCase()===n) return HOSTS[i]; }
    return null;
  }
  function tariffOf(hostName){
    var h=findHost(hostName);
    if(!h) return {tariff:TARIFFS.start,known:false,objects:1,verified:false};
    return {tariff:tariffByCount(h.objects,h.verified),known:true,host:h.name,objects:h.objects,verified:h.verified};
  }
  /* Подсказка «до следующего тарифа» (каркас, «Кабинет хозяина») */
  function nextStep(hostName){
    var i=tariffOf(hostName), n=i.objects, t=i.tariff.key;
    if(t==='start') return 'До тарифа «Дом» осталось '+count(3-n,['объект','объекта','объектов'])+' или статус «Проверено».';
    if(t==='home') return 'До тарифа «Сеть» осталось '+count(10-n,['объект','объекта','объектов'])+'.';
    return 'У вас самая низкая комиссия: 7%.';
  }
  /* Платёж по брони: предоплата равна комиссии тарифа хозяина, остаток платится хозяину при заезде, сбора сверху нет */
  function split(total,hostName){ var t=tariffOf(hostName).tariff, fee=Math.round(total*t.rate); return {total:total,prepay:fee,rest:total-fee,pct:t.pct,tariff:t}; }
  function plural(n,f){ var a=Math.abs(n)%100,b=a%10; if(a>10&&a<20) return f[2]; if(b>1&&b<5) return f[1]; if(b===1) return f[0]; return f[2]; }
  function count(n,f){ return n+'\u00a0'+plural(n,f); }
  function money(n){ return Math.round(n).toLocaleString('ru-RU').replace(/\u202f/g,'\u00a0')+'\u00a0₽'; }
  var MONTHS=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  function parse(s){ var p=s.split('-'); return new Date(+p[0],+p[1]-1,+p[2]); }
  function nights(a,b){ return Math.round((parse(b)-parse(a))/864e5); }
  function range(a,b){
    var x=parse(a),y=parse(b);
    if(x.getMonth()===y.getMonth()&&x.getFullYear()===y.getFullYear()) return x.getDate()+'–'+y.getDate()+' '+MONTHS[y.getMonth()]+' '+y.getFullYear();
    return x.getDate()+' '+MONTHS[x.getMonth()]+' – '+y.getDate()+' '+MONTHS[y.getMonth()]+' '+y.getFullYear();
  }
  function esc(s){ return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  var store={
    get:function(k,d){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } },
    set:function(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  };
  function verifiedBadge(){ return '<span class="badge-verified" title="Статус «Проверено»">Проверено</span>'; }
  window.Stayra={verifiedBadge:verifiedBadge,TARIFFS:TARIFFS,HOSTS:HOSTS,tariffOf:tariffOf,tariffByCount:tariffByCount,findHost:findHost,nextStep:nextStep,split:split,plural:plural,count:count,money:money,parse:parse,nights:nights,range:range,esc:esc,store:store,MONTHS:MONTHS,TODAY:new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)};
})();

if(location.origin==='https://stayra.ru'&&document.querySelector('[data-unread]')){
 const refreshCount=async()=>{
  if(document.hidden)return;
  try{
   const r=await fetch('https://api.stayra.ru/',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'badges'})});
   const {count}=await r.json();
   const menu=document.querySelector('button[aria-label^="Меню профиля"]');
   if(menu){
    menu.setAttribute('aria-label',count?'Меню профиля, непрочитанных уведомлений — '+Number(count):'Меню профиля');
    menu.classList.toggle('has-alerts',Number(count)>0)
   }
   document.querySelectorAll('[data-unread]').forEach(x=>x.textContent=Number(count)||'');
  }catch{}
 };
 refreshCount();setInterval(refreshCount,45000)
}
