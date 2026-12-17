/* Stayra — занятость дат объекта.
   Даты держат брони со статусами «Подтверждена», «Предоплачена», «Заехал».
   «Запрошена» даты не держит (хозяин ещё не подтвердил).
   «Завершена», «Отменена гостем», «Отменена хозяином», «Незаезд» даты не блокируют.
   Источники: демо-брони ниже + брони, созданные через путь бронирования (localStorage stayra.bookings). */
(function(){
  var HOLDS=['confirmed','prepaid','checkedin'];
  /* Демо-брони по объектам. Статусы соответствуют модели в bookings.js. */
  var DEMO=[
    {listing:'l1',from:'2027-01-20',to:'2027-01-23',status:'confirmed'},
    {listing:'l1',from:'2027-02-10',to:'2027-02-13',status:'prepaid'},
    {listing:'l1',from:'2027-01-09',to:'2027-01-11',status:'cancelled_guest'},
    {listing:'l1',from:'2027-01-26',to:'2027-01-28',status:'noshow'},
    {listing:'l6',from:'2027-01-15',to:'2027-01-18',status:'prepaid'},
    {listing:'l6',from:'2027-02-03',to:'2027-02-06',status:'cancelled_host'},
    {listing:'l16',from:'2027-01-22',to:'2027-01-25',status:'confirmed'},
    {listing:'l16',from:'2027-02-05',to:'2027-02-08',status:'noshow'},
    {listing:'l12',from:'2027-01-18',to:'2027-01-22',status:'checkedin'},
    {listing:'l12',from:'2027-02-01',to:'2027-02-04',status:'cancelled_guest'},
    {listing:'l11',from:'2027-01-14',to:'2027-01-17',status:'prepaid'},
    {listing:'l8',from:'2027-01-25',to:'2027-01-28',status:'confirmed'},
    {listing:'l23',from:'2027-01-12',to:'2027-01-15',status:'prepaid'}
  ];
  /* Брони из кабинета хозяина (демо-данные cabinet.js, BOOKINGS). Статусы кабинета переведены в модель bookings.js:
     «Новый запрос» → requested, «Ждёт предоплаты гостя» → confirmed, «Подтверждена» (гость внёс предоплату) → prepaid,
     «Идёт проживание» → staying/checkedin, «Завершена» → completed, «Отменена» → cancelled_guest.
     Объекты кабинета сопоставлены с каталогом по названию (o1→l1, o2→l6, o4→l11, o5→l12, o7→l16, o8→l17, o9→l20). */
  var CABINET=[
    {listing:'l1',from:'2026-12-13',to:'2026-12-17',status:'checkedin',guest:'Елена Миронова'},
    {listing:'l1',from:'2026-12-28',to:'2027-01-03',status:'prepaid',guest:'Павел Громов'},
    {listing:'l6',from:'2026-12-19',to:'2026-12-22',status:'requested',guest:'Ольга Седова'},
    {listing:'l6',from:'2027-01-09',to:'2027-01-12',status:'confirmed',guest:'Кирилл Фомин'},
    {listing:'l11',from:'2026-12-20',to:'2026-12-27',status:'prepaid',guest:'Наталья Ким'},
    {listing:'l12',from:'2027-01-02',to:'2027-01-09',status:'prepaid',guest:'Сергей Власов'},
    {listing:'l12',from:'2026-11-20',to:'2026-11-23',status:'completed',guest:'Алина Ветрова'},
    {listing:'l16',from:'2026-12-16',to:'2026-12-19',status:'requested',guest:'Дмитрий Агеев'},
    {listing:'l16',from:'2026-12-30',to:'2027-01-04',status:'prepaid',guest:'Юлия Рогова'},
    {listing:'l17',from:'2026-12-18',to:'2026-12-20',status:'cancelled_guest',guest:'Максим Лис'},
    {listing:'l20',from:'2027-01-05',to:'2027-01-08',status:'confirmed',guest:'Вера Нестерова'},
    {listing:'l20',from:'2026-12-01',to:'2026-12-04',status:'completed',guest:'Артём Зуев'},
    {listing:'l6',from:'2026-11-06',to:'2026-11-09',status:'completed',guest:'Марина Одинцова'}
  ];
  // Демо-периоды общие для выдачи, календаря и формы бронирования.
  if(window.StayraData) StayraData.LISTINGS.forEach(function(l,i){
    function block(month,start,end){
      DEMO.push({listing:l.id,from:month+String(start).padStart(2,'0'),to:month+String(end).padStart(2,'0'),status:'confirmed'});
    }
    block('2026-12-',20+i%4,24+i%4);
    block('2027-01-',12+(i*3)%10,16+(i*3)%10);
    block('2027-02-',6+i%7,10+i%7);
  });
  function stored(){
    try{ var v=JSON.parse(localStorage.getItem('stayra.bookings')||'[]'); return Array.isArray(v)?v:[]; }catch(e){ return []; }
  }
  function holds(status){ return HOLDS.indexOf(status)>-1; }
  /* Интервалы [from, to): день выезда свободен для нового заезда */
  function ranges(listingId){
    var out=[];
    DEMO.concat(CABINET,stored()).forEach(function(b){
      if(b.listing===listingId && holds(b.status) && b.from && b.to) out.push({from:b.from,to:b.to,status:b.status});
    });
    return out;
  }
  function isBusy(listingId,day){ return ranges(listingId).some(function(r){ return day>=r.from && day<r.to; }); }
  function overlaps(listingId,from,to){ if(!from||!to) return false; return ranges(listingId).some(function(r){ return from<r.to && to>r.from; }); }
  window.StayraAvail={HOLDS:HOLDS,DEMO:DEMO,CABINET:CABINET,ranges:ranges,isBusy:isBusy,overlaps:overlaps,holds:holds};
})();
