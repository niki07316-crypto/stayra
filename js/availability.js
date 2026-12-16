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
  function stored(){
    try{ var v=JSON.parse(localStorage.getItem('stayra.bookings')||'[]'); return Array.isArray(v)?v:[]; }catch(e){ return []; }
  }
  function holds(status){ return HOLDS.indexOf(status)>-1; }
  /* Интервалы [from, to): день выезда свободен для нового заезда */
  function ranges(listingId){
    var out=[];
    DEMO.concat(stored()).forEach(function(b){
      if(b.listing===listingId && holds(b.status) && b.from && b.to) out.push({from:b.from,to:b.to,status:b.status});
    });
    return out;
  }
  function isBusy(listingId,day){ return ranges(listingId).some(function(r){ return day>=r.from && day<r.to; }); }
  function overlaps(listingId,from,to){ if(!from||!to) return false; return ranges(listingId).some(function(r){ return from<r.to && to>r.from; }); }
  window.StayraAvail={HOLDS:HOLDS,DEMO:DEMO,ranges:ranges,isBusy:isBusy,overlaps:overlaps,holds:holds};
})();
