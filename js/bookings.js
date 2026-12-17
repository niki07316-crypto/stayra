/* Простория — статусы броней и хранилище броней (демо). Правила возврата предоплаты пока не определены. */
(function(){
  var S=Stayra;
  var REFUND_TBD='Условия возврата уточняются (открытый вопрос 8)';
  var STATUSES=[
    {key:'requested',label:'Запрошена',chip:'chip-warn',tab:'upcoming',guest:'Запрос отправлен, ждём ответа хозяина. Контакты хозяина закрыты.',host:'Новая заявка в кабинете. Нужно ответить: подтвердить или отклонить.',money:'Предоплата не внесена.'},
    {key:'confirmed',label:'Подтверждена',chip:'chip-warn',tab:'upcoming',guest:'Хозяин согласился. Внесите предоплату, иначе даты освободятся. Срок оплаты уточняется.',host:'Даты закреплены за гостем, ждём предоплату.',money:'Предоплата ещё не внесена.'},
    {key:'prepaid',label:'Предоплачена',chip:'chip-ok',tab:'upcoming',guest:'Предоплата внесена, бронь оформлена. Контакты хозяина открыты.',host:'Гость внёс предоплату. Контакты гостя открыты, заезд по датам брони.',money:'Предоплата равна комиссии «Простории» и входит в стоимость проживания. Остаток гость платит хозяину при заезде.'},
    {key:'checkedin',label:'Заехал',chip:'chip-terra',tab:'upcoming',guest:'Вы в поездке. Если что-то нужно, напишите хозяину.',host:'Гость в вашем жилье.',money:'Остаток гость платит хозяину напрямую при заезде.'},
    {key:'completed',label:'Завершена',chip:'',tab:'completed',guest:'Поездка закончилась. Расскажите, как всё прошло.',host:'Гость выехал, бронь закрыта. Гость может оставить отзыв, вы можете оценить гостя.',money:'Бронь закрыта. Остаток хозяин получил от гостя напрямую.'},
    {key:'cancelled_guest',label:'Отменена гостем',chip:'chip-bad',tab:'cancelled',guest:'Вы отменили бронь.',host:'Гость отменил бронь, даты вернулись в календарь.',money:'Возврат предоплаты: '+REFUND_TBD+'.'},
    {key:'cancelled_host',label:'Отменена хозяином',chip:'chip-bad',tab:'cancelled',guest:'Хозяин отменил бронь. Поможем подобрать другое жильё.',host:'Вы отменили бронь, даты вернулись в календарь.',money:'Возврат предоплаты: '+REFUND_TBD+'.'},
    {key:'noshow',label:'Незаезд',chip:'chip-bad',tab:'cancelled',guest:'Заезд не состоялся.',host:'Гость не приехал, бронь закрыта.',money:'Предоплата при незаезде: '+REFUND_TBD+'.'}
  ];
  var BY={}; STATUSES.forEach(function(s){BY[s.key]=s;});
  /* Допустимые переходы (черновик) */
  var NEXT={requested:['confirmed','cancelled_guest','cancelled_host'],confirmed:['prepaid','cancelled_guest','cancelled_host'],prepaid:['checkedin','cancelled_guest','cancelled_host','noshow'],checkedin:['completed'],completed:[],cancelled_guest:[],cancelled_host:[],noshow:[]};
  var KEY='stayra.bookings';
  function all(){ return S.store.get(KEY,[]); }
  function get(id){ return all().filter(function(b){return b.id===id;})[0]||null; }
  function save(list){ S.store.set(KEY,list); }
  function stamp(){ var d=new Date(); return d.getDate()+' '+S.MONTHS[d.getMonth()]+', '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
  function create(o){
    var id='B'+Date.now().toString(36).toUpperCase().slice(-6);
    var b={id:id,createdAt:Date.now(),listing:o.listing,room:o.room,from:o.from,to:o.to,guests:o.guests,total:o.total,prepay:o.prepay,rest:o.rest,pct:o.pct,instant:o.instant,guest:o.guest,status:o.instant?'prepaid':'requested',history:[]};
    if(o.instant){ b.history.push({s:'confirmed',at:stamp(),note:'Мгновенное бронирование'}); }
    b.history.push({s:b.status,at:stamp(),note:o.instant?'Предоплата внесена ('+o.method+')':'Запрос отправлен хозяину'});
    var l=all(); l.unshift(b); save(l); return b;
  }
  function setStatus(id,s,note){
    var l=all(), b=l.filter(function(x){return x.id===id;})[0]; if(!b) return null;
    if(NEXT[b.status].indexOf(s)===-1) return null;
    if(s==='confirmed'&&window.StayraAvail&&StayraAvail.overlaps(b.listing,b.from,b.to)) return null;
    b.status=s; b.history.push({s:s,at:stamp(),note:note||''}); save(l); return b;
  }
  window.StayraBookings={STATUSES:STATUSES,BY:BY,NEXT:NEXT,all:all,get:get,create:create,setStatus:setStatus,REFUND_TBD:REFUND_TBD};
})();
