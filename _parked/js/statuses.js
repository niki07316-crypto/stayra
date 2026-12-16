(function(){
  var B=StayraBookings, S=Stayra;
  document.getElementById('flow').innerHTML=['requested','confirmed','prepaid','checkedin','completed'].map(function(k,i){ return (i?'<span class="arrow">→</span>':'')+'<span class="chip '+B.BY[k].chip+'">'+B.BY[k].label+'</span>'; }).join('')+'<span class="arrow" style="margin-left:12px">или</span><span class="chip chip-bad">Отменена гостем</span><span class="chip chip-bad">Отменена хозяином</span><span class="chip chip-bad">Незаезд</span>';
  document.querySelector('#st-table tbody').innerHTML=B.STATUSES.map(function(s){ return '<tr><td data-label="Статус"><span class="chip '+s.chip+'">'+s.label+'</span></td><td data-label="Гость">'+S.esc(s.guest)+'</td><td data-label="Хозяин">'+S.esc(s.host)+'</td><td data-label="Предоплата">'+S.esc(s.money)+'</td></tr>'; }).join('');
})();
